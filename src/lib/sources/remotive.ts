import { z } from 'zod';
import type { JobSource, RawJob } from '@/lib/jobs/types';

const REMOTIVE_URL =
  'https://remotive.com/api/remote-jobs?category=software-dev&limit=50';

const Job = z.object({
  id: z.union([z.number(), z.string()]),
  url: z.string().min(1),
  title: z.string().min(1),
  company_name: z.string().min(1),
  candidate_required_location: z.string().optional(),
  salary: z.string().optional(),
  description: z.string().optional(),
  job_type: z.string().optional(),
  tags: z.array(z.string()).optional(),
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

export function mapRemotive(payload: unknown): RawJob[] {
  const root = (payload ?? {}) as Record<string, unknown>;
  const items = Array.isArray(root.jobs) ? root.jobs : [];
  const jobs: RawJob[] = [];
  for (const item of items) {
    const parsed = Job.safeParse(item);
    if (!parsed.success) continue;
    const j = parsed.data;

    const description = [
      j.title,
      (j.tags ?? []).join(', '),
      stripHtml(j.description ?? ''),
    ]
      .filter(Boolean)
      .join('. ')
      .slice(0, 1000);

    jobs.push({
      source: 'remotive',
      externalId: String(j.id),
      company: j.company_name,
      title: j.title,
      url: j.url,
      salary: j.salary || undefined,
      location: j.candidate_required_location || undefined,
      remote: true,
      b2b: true,
      description,
    });
  }
  return jobs;
}

export const remotiveSource: JobSource = {
  name: 'remotive',
  async fetchJobs() {
    const res = await fetch(REMOTIVE_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) throw new Error(`remotive ${res.status}`);
    return mapRemotive(await res.json());
  },
};
