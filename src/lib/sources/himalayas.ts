import { z } from 'zod';
import type { JobSource, RawJob } from '@/lib/jobs/types';

const HIMALAYAS_URL = 'https://himalayas.app/jobs/api?limit=50';

const Job = z.object({
  title: z.string().min(1),
  companyName: z.string().min(1),
  guid: z.string().optional(),
  applicationLink: z.string().optional(),
  locationRestrictions: z.array(z.string()).optional(),
  minSalary: z.number().optional(),
  maxSalary: z.number().optional(),
  currency: z.string().optional(),
  description: z.string().optional(),
  categories: z.array(z.string()).optional(),
});

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&#x2F;/g, '/')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Return a himalayas.app URL. guid/applicationLink are usually full
// himalayas.app job-page links; fall back to the home domain otherwise.
function himalayasUrl(guid?: string, applicationLink?: string): string {
  for (const candidate of [guid, applicationLink]) {
    if (!candidate) continue;
    if (candidate.includes('himalayas.app')) return candidate;
    if (candidate.startsWith('/')) return `https://himalayas.app${candidate}`;
  }
  return 'https://himalayas.app';
}

export function mapHimalayas(payload: unknown): RawJob[] {
  const root = (payload ?? {}) as Record<string, unknown>;
  const items = Array.isArray(root.jobs) ? root.jobs : [];
  const jobs: RawJob[] = [];
  for (const item of items) {
    const parsed = Job.safeParse(item);
    if (!parsed.success) continue;
    const j = parsed.data;

    const externalId = String(j.guid || j.applicationLink || j.title);
    const url = himalayasUrl(j.guid, j.applicationLink);

    const location =
      j.locationRestrictions && j.locationRestrictions.length
        ? j.locationRestrictions.join(', ')
        : undefined;

    let salary: string | undefined;
    if (j.minSalary != null && j.minSalary > 0) {
      const sym = j.currency === 'USD' ? '$' : `${j.currency ?? ''}`;
      salary = `${sym}${j.minSalary}–${j.maxSalary ?? '?'}`;
    }

    const description = [
      j.title,
      (j.categories ?? []).join(', '),
      stripHtml(j.description ?? ''),
    ]
      .filter(Boolean)
      .join('. ')
      .slice(0, 1000);

    jobs.push({
      source: 'himalayas',
      externalId,
      company: j.companyName,
      title: j.title,
      url,
      salary,
      location,
      remote: true,
      b2b: true,
      description,
    });
  }
  return jobs;
}

export const himalayasSource: JobSource = {
  name: 'himalayas',
  async fetchJobs() {
    const res = await fetch(HIMALAYAS_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) throw new Error(`himalayas ${res.status}`);
    return mapHimalayas(await res.json());
  },
};
