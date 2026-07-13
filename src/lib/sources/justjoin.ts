import { z } from 'zod';
import type { JobSource, RawJob } from '@/lib/jobs/types';

const JUSTJOIN_URL =
  'https://api.justjoin.it/v2/user-panel/offers?categories[]=1&experienceLevels[]=senior&page=1&sortBy=published&orderBy=DESC&perPage=40';

const Offer = z.object({
  slug: z.string(),
  title: z.string(),
  companyName: z.string(),
  workplaceType: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  employmentTypes: z
    .array(
      z.object({
        from: z.number().nullable().optional(),
        to: z.number().nullable().optional(),
        currency: z.string().nullable().optional(),
        type: z.string().nullable().optional(),
        unit: z.string().nullable().optional(),
      }),
    )
    .nullable()
    .optional(),
  requiredSkills: z.array(z.string()).nullable().optional(),
  niceToHaveSkills: z.array(z.string()).nullable().optional(),
  experienceLevel: z.string().nullable().optional(),
});

export function mapJustjoin(payload: unknown): RawJob[] {
  const data = (payload as { data?: unknown[] })?.data ?? [];
  const jobs: RawJob[] = [];
  for (const item of data) {
    const parsed = Offer.safeParse(item);
    if (!parsed.success) continue;
    const o = parsed.data;
    const salary = (o.employmentTypes ?? [])
      .filter((e) => e.from || e.to)
      .map(
        (e) =>
          `${e.from ?? '?'}–${e.to ?? '?'} ${(e.currency ?? '').toUpperCase()}/${e.unit ?? 'month'} (${e.type ?? ''})`,
      )
      .join('; ');
    const description = [
      o.experienceLevel ? `Level: ${o.experienceLevel}` : '',
      o.requiredSkills?.length ? `Skills: ${o.requiredSkills.join(', ')}` : '',
      o.niceToHaveSkills?.length ? `Nice to have: ${o.niceToHaveSkills.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('. ');
    jobs.push({
      source: 'justjoin',
      externalId: o.slug,
      company: o.companyName,
      title: o.title,
      url: `https://justjoin.it/job-offer/${o.slug}`,
      salary: salary || undefined,
      location: [o.city, o.workplaceType].filter(Boolean).join(', ') || undefined,
      remote: o.workplaceType === 'remote',
      b2b: (o.employmentTypes ?? []).some((e) => (e.type ?? '').toLowerCase().includes('b2b')),
      description,
    });
  }
  return jobs;
}

// --- Offer detail enrichment ------------------------------------------------
// The list endpoint returns requiredSkills: null for most offers, so rawText is
// often just title/company/salary. The v1 detail endpoint carries the full offer
// body (HTML); we fetch it lazily before AI analysis when rawText is thin.

const DETAIL_URL = (slug: string) => `https://api.justjoin.it/v1/offers/${encodeURIComponent(slug)}`;
const DETAIL_MAX_CHARS = 4000;

function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(?:p|li|ul|ol|div|h[1-6]|tr|table)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function skillNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((s) => {
      if (typeof s === 'string') return s;
      if (s && typeof s === 'object' && typeof (s as { name?: unknown }).name === 'string') {
        return (s as { name: string }).name;
      }
      return '';
    })
    .filter(Boolean);
}

/** Pure mapper: detail payload → plain-text blob (≤4000 chars) or null. Never throws. */
export function extractJustjoinDetail(payload: unknown): string | null {
  try {
    if (!payload || typeof payload !== 'object') return null;
    const o = payload as Record<string, unknown>;
    const parts: string[] = [];
    const required = skillNames(o.requiredSkills);
    const nice = skillNames(o.niceToHaveSkills);
    if (required.length) parts.push(`Skills: ${required.join(', ')}`);
    if (nice.length) parts.push(`Nice to have: ${nice.join(', ')}`);
    if (typeof o.body === 'string' && o.body.trim()) parts.push(htmlToText(o.body));
    const text = parts.join('\n').trim();
    return text ? text.slice(0, DETAIL_MAX_CHARS) : null;
  } catch {
    return null;
  }
}

/** Fetch offer detail and return its description text, or null on ANY failure. Never throws. */
export async function fetchJustjoinDetail(slug: string): Promise<string | null> {
  try {
    const res = await fetch(DETAIL_URL(slug), {
      headers: { Version: '2', 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return null;
    return extractJustjoinDetail(await res.json());
  } catch {
    return null;
  }
}

export const justjoinSource: JobSource = {
  name: 'justjoin',
  async fetchJobs() {
    const res = await fetch(JUSTJOIN_URL, {
      headers: { Version: '2', 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) throw new Error(`justjoin ${res.status}`);
    return mapJustjoin(await res.json());
  },
};
