import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { sources } from '@/lib/sources';
import { passesFilter } from '@/lib/jobs/filter';
import {
  insertJobs, getJobsByStatus, updateJob, isBlocked, isPaused, getThreshold,
} from '@/lib/jobs/repo';
import { analyzeJob } from '@/lib/ai/analyze';
import { fetchJustjoinDetail } from '@/lib/sources/justjoin';
import { loadProfile } from '@/lib/profile';
import { sendMessage } from '@/lib/telegram/api';
import { formatJobCard, buildKeyboard } from '@/lib/telegram/format';
import type { RawJob } from '@/lib/jobs/types';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

// Per-run caps. Sized so a single morning run clears the overnight backlog
// (≥30 cards). Haiku analysis is fast/cheap, so 30 analyses + ~30 sends fit
// comfortably within maxDuration.
const MAX_ANALYZE_PER_RUN = 30;
const MAX_SEND_PER_RUN = 40;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${env().CRON_SECRET}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  // 1. Сбор — падение одного источника не валит остальные
  const settled = await Promise.allSettled(sources.map((s) => s.fetchJobs()));
  const errors: string[] = [];
  const raw: RawJob[] = [];
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') raw.push(...r.value);
    else errors.push(`${sources[i].name}: ${String(r.reason)}`);
  });

  // 2. Фильтр + 3. дедуп (unique-индексы в БД + in-memory)
  const inserted = await insertJobs(raw.filter(passesFilter));

  // 4. AI-анализ
  const hasAI = !!env().ANTHROPIC_API_KEY;
  let analyzed = 0;
  for (const job of await getJobsByStatus('new', MAX_ANALYZE_PER_RUN)) {
    if (await isBlocked(job.company)) {
      await updateJob(job.id, { status: 'hidden' });
      continue;
    }
    if (!hasAI) {
      await updateJob(job.id, { status: 'analyzed' });
      continue;
    }
    try {
      // justjoin's list endpoint often omits skills/description → thin rawText.
      // Enrich from the offer-detail endpoint; a failed fetch (null) silently
      // proceeds with the thin text — enrichment must never break the pipeline.
      let jobForAnalysis = job;
      if (job.source === 'justjoin' && (job.rawText?.length ?? 0) < 400) {
        const detail = await fetchJustjoinDetail(job.externalId);
        if (detail) {
          const enriched = `${job.rawText}\n\n${detail}`;
          await updateJob(job.id, { rawText: enriched });
          jobForAnalysis = { ...job, rawText: enriched };
        }
      }
      const a = await analyzeJob(jobForAnalysis, loadProfile());
      // EU gate: only clearly-impossible-from-Europe roles are skipped. "uncertain"
      // (US-remote that might hire EU/contractor) is still shown, flagged via red_flags.
      const sendable = a.eu_status !== 'no';
      await updateJob(job.id, {
        status: sendable ? 'analyzed' : 'skipped',
        summary: a.summary,
        matchScore: Math.round(a.match_score),
        vibeScore: Math.round(a.vibe_score),
        matchReasons: a.match_reasons,
        redFlags: JSON.stringify(a.red_flags),
      });
      if (sendable) analyzed++;
    } catch (e) {
      errors.push(`analyze job ${job.id}: ${String(e)}`);
      // остаётся в status=new — ретрай на следующем запуске
    }
  }

  // 5. Отправка
  let sent = 0;
  if (!(await isPaused())) {
    const threshold = await getThreshold();
    // Poland is the candidate's second-priority market: Polish boards need a higher bar
    const POLISH_SOURCES = new Set(['justjoin', 'nofluffjobs']);
    for (const job of await getJobsByStatus('analyzed', MAX_SEND_PER_RUN)) {
      const score = Math.max(job.matchScore ?? 100, job.vibeScore ?? 100);
      const effectiveThreshold = POLISH_SOURCES.has(job.source) ? threshold + 15 : threshold;
      if (hasAI && score < effectiveThreshold) {
        await updateJob(job.id, { status: 'skipped' });
        continue;
      }
      try {
        if (sent > 0) await sleep(600); // pace sends so Telegram doesn't throttle the batch
        const msgId = await sendMessage(formatJobCard(job), {
          replyMarkup: buildKeyboard(job.id, job.url),
        });
        await updateJob(job.id, { status: 'sent', tgMessageId: msgId });
        sent++;
      } catch (e) {
        errors.push(`send job ${job.id}: ${String(e)}`);
      }
    }
  }

  return NextResponse.json({ fetched: raw.length, inserted, analyzed, sent, errors });
}
