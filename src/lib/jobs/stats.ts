import { and, count, eq, gte } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { jobs } from '@/lib/db/schema';
import { esc } from '@/lib/telegram/format';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

async function countSince(status: string, since: Date): Promise<number> {
  const [row] = await db()
    .select({ n: count() })
    .from(jobs)
    .where(and(eq(jobs.status, status), gte(jobs.createdAt, since)));
  return row?.n ?? 0;
}

/** Сводка по воронке для /stats. HTML-safe (title/company экранируются). */
export async function buildStats(): Promise<string> {
  const byStatus = await db()
    .select({ status: jobs.status, n: count() })
    .from(jobs)
    .groupBy(jobs.status);
  const counts: Record<string, number> = {};
  for (const r of byStatus) counts[r.status] = r.n;
  const total = byStatus.reduce((sum, r) => sum + r.n, 0);
  const pending = (counts.new ?? 0) + (counts.analyzed ?? 0);

  // created_at — приближение для «отправлено за 7 дней», этого достаточно
  const weekAgo = new Date(Date.now() - WEEK_MS);
  const sentWeek = await countSince('sent', weekAgo);
  const appliedWeek = await countSince('applied', weekAgo);

  const lines = [
    '📊 <b>Статистика GigaWork</b>',
    '',
    `Всего вакансий: ${total}`,
    `📨 Отправлено: ${counts.sent ?? 0}`,
    `✅ Откликнулся: ${counts.applied ?? 0}`,
    `⏭ Пропущено: ${counts.skipped ?? 0}`,
    `🙈 Скрыто: ${counts.hidden ?? 0}`,
    `⏳ В очереди: ${pending}`,
    '',
    `За 7 дней: отправлено ${sentWeek}, откликов ${appliedWeek}`,
  ];

  // Топ-5 отправленных без отклика: выборка ограничена, сортировка в JS —
  // на таких объёмах этого достаточно
  const sent = await db().select().from(jobs).where(eq(jobs.status, 'sent')).limit(100);
  const best = (j: { matchScore: number | null; vibeScore: number | null }) =>
    Math.max(j.matchScore ?? 0, j.vibeScore ?? 0);
  const top = sent.sort((a, b) => best(b) - best(a)).slice(0, 5);
  if (top.length > 0) {
    lines.push('', '🎯 <b>Ждут отклика:</b>');
    for (const j of top) {
      lines.push(`[${j.matchScore ?? '—'}/${j.vibeScore ?? '—'}] ${esc(j.title)} — ${esc(j.company)}`);
      lines.push(esc(j.url));
    }
  }

  return lines.join('\n');
}
