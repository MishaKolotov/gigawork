import { z } from 'zod';
import type { JobSource, RawJob } from '@/lib/jobs/types';

const REMOTEOK_URL = 'https://remoteok.com/api';

// id can be a number or string; require position + company so the
// legal/metadata element and empty/null items are skipped.
const Job = z.object({
  id: z.union([z.number(), z.string()]).optional(),
  slug: z.string().optional(),
  company: z.string().min(1),
  position: z.string().min(1),
  tags: z.array(z.string()).optional(),
  url: z.string().optional(),
  location: z.string().optional(),
  salary_min: z.number().optional(),
  salary_max: z.number().optional(),
  description: z.string().optional(),
});

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mapRemoteok(payload: unknown): RawJob[] {
  const items = Array.isArray(payload) ? payload : [];
  const jobs: RawJob[] = [];
  for (const item of items) {
    const parsed = Job.safeParse(item);
    if (!parsed.success) continue;
    const j = parsed.data;

    const externalId = String(j.id ?? j.slug);

    const rawUrl = j.url ?? `/remote-jobs/${j.slug ?? j.id}`;
    // RemoteOK sometimes returns the domain mixed-case ("remoteOK.com");
    // lowercase it so the URL reliably contains "remoteok.com".
    const url = (rawUrl.startsWith('http') ? rawUrl : `https://remoteok.com${rawUrl}`).replace(
      /remoteok\.com/gi,
      'remoteok.com',
    );

    const salary =
      j.salary_min != null && j.salary_min > 0
        ? `$${j.salary_min}–${j.salary_max ?? '?'} USD`
        : undefined;

    const description = [
      j.position,
      (j.tags ?? []).join(', '),
      stripHtml(j.description ?? '').slice(0, 1000),
    ]
      .filter(Boolean)
      .join('. ');

    jobs.push({
      source: 'remoteok',
      externalId,
      company: j.company,
      title: j.position,
      url,
      salary,
      location: j.location || undefined,
      remote: true,
      b2b: true,
      description,
    });
  }
  return jobs;
}

export const remoteokSource: JobSource = {
  name: 'remoteok',
  async fetchJobs() {
    const res = await fetch(REMOTEOK_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) throw new Error(`remoteok ${res.status}`);
    return mapRemoteok(await res.json());
  },
};
