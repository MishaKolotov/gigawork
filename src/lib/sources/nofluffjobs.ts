import { z } from 'zod';
import type { JobSource, RawJob } from '@/lib/jobs/types';

const NOFLUFF_URL =
  'https://nofluffjobs.com/api/search/posting?pageSize=40&salaryCurrency=PLN&salaryPeriod=month&region=pl';

// The API ANDs multiple requirements together (react+angular = 3 results),
// so we query each technology separately and dedupe by id.
// Note: the API only recognizes exact tokens — "node.js" works, "node" is silently dropped.
const REQUIREMENTS = ['react', 'angular', 'node.js'];

const searchBody = (requirement: string) => ({
  criteriaSearch: { requirement: [requirement], seniority: ['senior'] },
  page: 1,
});

const Posting = z.object({
  id: z.string(),
  url: z.string().optional(),
  title: z.string(),
  name: z.string(), // company
  location: z
    .object({
      fullyRemote: z.boolean().optional(),
      places: z
        .array(z.object({ city: z.string().nullable().optional() }).passthrough())
        .optional(),
    })
    .passthrough()
    .optional(),
  salary: z
    .object({
      from: z.number().optional(),
      to: z.number().optional(),
      currency: z.string().optional(),
      type: z.string().optional(),
    })
    .passthrough()
    .optional(),
  seniority: z.array(z.string()).optional(),
  technology: z.string().optional(),
  category: z.string().optional(),
  tiles: z
    .object({
      values: z
        .array(z.object({ value: z.string(), type: z.string() }).passthrough())
        .optional(),
    })
    .passthrough()
    .optional(),
});

export function mapNofluff(payload: unknown): RawJob[] {
  const postings = (payload as { postings?: unknown[] } | null)?.postings;
  if (!Array.isArray(postings)) return [];
  const jobs: RawJob[] = [];
  for (const item of postings) {
    const parsed = Posting.safeParse(item);
    if (!parsed.success) continue;
    const p = parsed.data;

    const b2b = (p.salary?.type ?? '').toLowerCase().includes('b2b');

    const cities = [
      ...new Set(
        (p.location?.places ?? [])
          .map((pl) => pl.city)
          .filter((c): c is string => Boolean(c)),
      ),
    ];
    const remote = p.location?.fullyRemote === true || cities.includes('Remote');

    const salary =
      p.salary?.from != null
        ? `${p.salary.from}–${p.salary.to ?? '?'} ${p.salary.currency ?? 'PLN'}${
            p.salary.type ? ` (${p.salary.type})` : ''
          }`
        : undefined;

    const requirements = (p.tiles?.values ?? [])
      .filter((t) => t.type === 'requirement')
      .map((t) => t.value);
    const description = [
      p.seniority?.length ? `Level: ${p.seniority.join(', ')}` : '',
      p.category ? `Category: ${p.category}` : '',
      requirements.length
        ? `Skills: ${requirements.join(', ')}`
        : p.technology
          ? `Skills: ${p.technology}`
          : '',
    ]
      .filter(Boolean)
      .join('. ');

    jobs.push({
      source: 'nofluffjobs',
      externalId: p.id,
      company: p.name,
      title: p.title,
      url: `https://nofluffjobs.com/pl/job/${p.url ?? p.id}`,
      salary,
      location: cities.join(', ') || undefined,
      remote,
      b2b,
      description,
    });
  }
  return jobs;
}

export const nofluffSource: JobSource = {
  name: 'nofluffjobs',
  async fetchJobs() {
    const seen = new Set<string>();
    const jobs: RawJob[] = [];
    for (const requirement of REQUIREMENTS) {
      const res = await fetch(NOFLUFF_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify(searchBody(requirement)),
      });
      if (!res.ok) throw new Error(`nofluffjobs ${res.status}`);
      for (const job of mapNofluff(await res.json())) {
        if (seen.has(job.externalId)) continue;
        seen.add(job.externalId);
        jobs.push(job);
      }
    }
    return jobs;
  },
};
