import { NextRequest, NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { env } from '@/lib/env';
import { getJob, blockCompany, setSetting, updateJob } from '@/lib/jobs/repo';
import { buildStats } from '@/lib/jobs/stats';
import { tailorResume } from '@/lib/ai/resume';
import { loadBaseCv } from '@/lib/cv/base';
import { renderCvPdf, renderCoverLetterPdf } from '@/lib/pdf/render';
import { sendMessage, answerCallbackQuery, sendDocument } from '@/lib/telegram/api';

export const runtime = 'nodejs';
export const maxDuration = 300;
export const dynamic = 'force-dynamic';

type Update = {
  callback_query?: {
    id: string;
    data?: string;
    message?: { message_id: number };
  };
  message?: { text?: string };
};

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}


async function tailorAndReply(jobId: number, replyTo?: number) {
  const job = await getJob(jobId);
  if (!job) return;
  try {
    const app = await tailorResume(
      { title: job.title, company: job.company, rawText: job.rawText, url: job.url },
      loadBaseCv(),
    );
    const contactLine = [app.cv.location, app.cv.email, app.cv.phone, app.cv.linkedin, app.cv.github]
      .filter(Boolean)
      .join(' · ');
    const cvPdf = await renderCvPdf(app.cv);
    const coverLetterPdf = await renderCoverLetterPdf({
      name: app.cv.name,
      contactLine,
      body: app.coverLetter,
    });
    // Recruiter-facing filenames stay canonical (candidate name); the company
    // lives in the Telegram caption so the user can tell the kits apart.
    const safeName = app.cv.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'candidate';
    await sendDocument(cvPdf, `CV_${safeName}.pdf`, {
      caption: `📄 CV → ${job.company} (${job.title})`,
      replyTo,
    });
    await sendDocument(coverLetterPdf, `CoverLetter_${safeName}.pdf`, {
      caption: `✍️ Cover letter → ${job.company}`,
      replyTo,
    });
  } catch (e) {
    await sendMessage(`⚠️ Не удалось собрать отклик: ${escapeHtml(String(e))}`, { replyTo });
  }
}

export async function POST(req: NextRequest) {
  if (req.headers.get('x-telegram-bot-api-secret-token') !== env().TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const update = (await req.json()) as Update;

  const cb = update.callback_query;
  if (cb?.data) {
    const [action, idStr] = cb.data.split(':');
    const jobId = Number(idStr);
    if (action === 'hide' && jobId) {
      const job = await getJob(jobId);
      if (job) await blockCompany(job.company);
      await answerCallbackQuery(cb.id, `Компания скрыта: ${job?.company ?? '?'}`);
    } else if (action === 'applied' && jobId) {
      await updateJob(jobId, { status: 'applied' });
      await answerCallbackQuery(cb.id, '✅ Записал: откликнулся');
    } else if (action === 'tailor' && jobId) {
      await answerCallbackQuery(cb.id, '✍️ Генерирую PDF, ~минута…');
      waitUntil(tailorAndReply(jobId, cb.message?.message_id));
    } else {
      await answerCallbackQuery(cb.id);
    }
    return NextResponse.json({ ok: true });
  }

  const text = update.message?.text?.trim();
  if (text === '/pause') {
    await setSetting('paused', 'true');
    await sendMessage('⏸ Пауза. /resume — продолжить.');
  } else if (text === '/resume') {
    await setSetting('paused', 'false');
    await sendMessage('▶️ Поехали дальше.');
  } else if (text?.startsWith('/threshold')) {
    const n = Number(text.split(/\s+/)[1]);
    if (Number.isFinite(n) && n >= 0 && n <= 100) {
      await setSetting('threshold', String(n));
      await sendMessage(`🎚 Порог: ${n}`);
    } else {
      await sendMessage('Использование: /threshold 60');
    }
  } else if (text === '/stats') {
    await sendMessage(await buildStats());
  } else if (text === '/start' || text === '/help') {
    await sendMessage('GigaWork: /stats /pause /resume /threshold N');
  }
  return NextResponse.json({ ok: true });
}
