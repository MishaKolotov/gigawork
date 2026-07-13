type CardJob = {
  id: number; company: string; title: string; url: string;
  salary?: string | null; location?: string | null; summary?: string | null;
  matchScore?: number | null; vibeScore?: number | null;
  matchReasons?: string | null; redFlags?: string | null;
};

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Visual badge for high-vibe (company-fit) roles, shown at the top of the card. */
export function vibeBadge(vibeScore?: number | null): string {
  if (vibeScore == null) return '';
  if (vibeScore >= 80) return '🔥🔥🔥 <b>ТОП ПО ВАЙБУ</b>';
  if (vibeScore >= 65) return '🔥 <b>Сильный вайб</b>';
  return '';
}

/** Exceptional roles: near-perfect skills match or an off-the-charts vibe. */
export function isDreamMatch(matchScore?: number | null, vibeScore?: number | null): boolean {
  return (matchScore ?? 0) >= 85 || (vibeScore ?? 0) >= 90;
}

export function formatJobCard(j: CardJob): string {
  const lines: string[] = [];
  if (isDreamMatch(j.matchScore, j.vibeScore)) lines.push('🚨🔥 <b>DREAM MATCH</b> 🔥🚨');
  const badge = vibeBadge(j.vibeScore);
  if (badge) lines.push(badge);
  lines.push(`<b>${esc(j.title)}</b> — ${esc(j.company)}`);
  if (j.location) lines.push(`📍 ${esc(j.location)}`);
  if (j.salary) lines.push(`💰 ${esc(j.salary)}`);
  if (j.summary) lines.push(`\n📋 ${esc(j.summary)}`);
  if (j.matchScore != null) {
    lines.push(`\n🎯 Match ${j.matchScore}${j.matchReasons ? `: ${esc(j.matchReasons)}` : ''}`);
  }
  if (j.vibeScore != null) lines.push(`✨ Vibe ${j.vibeScore}`);
  let flags: string[] = [];
  if (j.redFlags) {
    try {
      flags = JSON.parse(j.redFlags) as string[];
    } catch {
      flags = [];
    }
  }
  for (const f of flags) lines.push(`⚠️ ${esc(f)}`);
  return lines.join('\n');
}

export function buildKeyboard(jobId: number, url: string) {
  return {
    inline_keyboard: [
      [{ text: '✍️ Cover letter + CV', callback_data: `tailor:${jobId}` }],
      [
        { text: '✅ Откликнулся', callback_data: `applied:${jobId}` },
        { text: '👎 Скрыть компанию', callback_data: `hide:${jobId}` },
      ],
      [{ text: '🔗 Вакансия', url }],
    ],
  };
}
