import type { JobSource, RawJob } from '@/lib/jobs/types';

type Ats = 'greenhouse' | 'lever' | 'ashby';

export type AtsCompany = { company: string; ats: Ats; slug: string };
type Company = AtsCompany;

// Music / audio-tech companies whose ATS job boards we poll directly.
// Slugs are curl-verified against each ATS's public job-board endpoint.
export const MUSIC_COMPANIES: Company[] = [
  { company: 'ElevenLabs', ats: 'ashby', slug: 'elevenlabs' },
  { company: 'Deepgram', ats: 'ashby', slug: 'deepgram' },
  { company: 'Cartesia', ats: 'ashby', slug: 'cartesia' },
  { company: 'Suno', ats: 'ashby', slug: 'suno' },
  { company: 'Output', ats: 'ashby', slug: 'output' },
  { company: 'Voicemod', ats: 'ashby', slug: 'voicemod' },
  { company: 'Spotify', ats: 'lever', slug: 'spotify' },
  { company: 'Musixmatch', ats: 'lever', slug: 'musixmatch' },
  { company: 'SoundCloud', ats: 'greenhouse', slug: 'soundcloud71' },
  { company: 'Udio', ats: 'greenhouse', slug: 'udio' },
  { company: 'Splice', ats: 'greenhouse', slug: 'splice' },
  { company: 'DistroKid', ats: 'greenhouse', slug: 'distrokid' },
  { company: 'Yousician', ats: 'greenhouse', slug: 'yousician' },
  { company: 'AssemblyAI', ats: 'greenhouse', slug: 'assemblyai' },
  { company: 'Hume AI', ats: 'greenhouse', slug: 'humeai' },
  { company: 'Otter.ai', ats: 'greenhouse', slug: 'otterai' },
  { company: 'Descript', ats: 'greenhouse', slug: 'descript' },
  { company: 'Stability AI', ats: 'greenhouse', slug: 'stabilityai' },
];

function atsUrl(c: Company): string {
  switch (c.ats) {
    case 'greenhouse':
      return `https://boards-api.greenhouse.io/v1/boards/${c.slug}/jobs?content=true`;
    case 'lever':
      return `https://api.lever.co/v0/postings/${c.slug}?mode=json`;
    case 'ashby':
      return `https://api.ashbyhq.com/posting-api/job-board/${c.slug}?includeCompensation=true`;
  }
}

// Keep only engineering roles; drop recruiting/sales/design/ops/etc.
const ENG_TITLE = /(engineer|developer|fullstack|full.?stack|front.?end|back.?end|software|\bSWE\b|web)/i;

function stripHtml(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x2F;/g, '/')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDescription(title: string, body: unknown): string {
  return [title, stripHtml(body).slice(0, 1200)].filter(Boolean).join('. ');
}

function asStr(v: unknown): string | undefined {
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}

// --- Per-ATS pure mappers. Each is defensive: never throws, skips bad items.

export function mapGreenhouse(company: string, slug: string, payload: unknown, source = 'music'): RawJob[] {
  const items = Array.isArray((payload as any)?.jobs) ? (payload as any).jobs : [];
  const jobs: RawJob[] = [];
  for (const item of items) {
    try {
      const title = asStr(item?.title);
      const url = asStr(item?.absolute_url);
      if (!title || !url) continue;
      if (!ENG_TITLE.test(title)) continue;
      const id = item?.id;
      if (id == null) continue;
      const location = asStr(item?.location?.name);
      const remote = /remote/i.test(location ?? '');
      jobs.push({
        source,
        externalId: `${slug}-${String(id)}`,
        company,
        title,
        url,
        location,
        remote,
        b2b: false,
        description: buildDescription(title, item?.content),
      });
    } catch {
      // skip this item, keep going
    }
  }
  return jobs;
}

export function mapLever(company: string, slug: string, payload: unknown, source = 'music'): RawJob[] {
  const items = Array.isArray(payload) ? payload : [];
  const jobs: RawJob[] = [];
  for (const item of items) {
    try {
      const title = asStr(item?.text);
      const url = asStr(item?.hostedUrl);
      if (!title || !url) continue;
      if (!ENG_TITLE.test(title)) continue;
      const id = item?.id;
      if (id == null) continue;
      const location = asStr(item?.categories?.location);
      const commitment = item?.categories?.commitment;
      const remote =
        /remote/i.test(location ?? '') ||
        /remote/i.test(typeof commitment === 'string' ? commitment : '');
      jobs.push({
        source,
        externalId: `${slug}-${String(id)}`,
        company,
        title,
        url,
        location,
        remote,
        b2b: false,
        description: buildDescription(title, item?.descriptionPlain),
      });
    } catch {
      // skip this item, keep going
    }
  }
  return jobs;
}

export function mapAshby(company: string, slug: string, payload: unknown, source = 'music'): RawJob[] {
  const items = Array.isArray((payload as any)?.jobs) ? (payload as any).jobs : [];
  const jobs: RawJob[] = [];
  for (const item of items) {
    try {
      const title = asStr(item?.title);
      const url = asStr(item?.jobUrl);
      if (!title || !url) continue;
      if (!ENG_TITLE.test(title)) continue;
      const id = item?.id;
      if (id == null) continue;
      const location = asStr(item?.location);
      const remote = item?.isRemote === true || /remote/i.test(location ?? '');
      jobs.push({
        source,
        externalId: `${slug}-${String(id)}`,
        company,
        title,
        url,
        location,
        remote,
        b2b: false,
        description: buildDescription(title, item?.descriptionHtml ?? item?.descriptionPlain),
      });
    } catch {
      // skip this item, keep going
    }
  }
  return jobs;
}

export function mapMusic(c: Company, payload: unknown, source = 'music'): RawJob[] {
  switch (c.ats) {
    case 'greenhouse':
      return mapGreenhouse(c.company, c.slug, payload, source);
    case 'lever':
      return mapLever(c.company, c.slug, payload, source);
    case 'ashby':
      return mapAshby(c.company, c.slug, payload, source);
    default:
      return [];
  }
}

// Cap roles per company so a single noisy board (e.g. one role duplicated across
// dozens of cities) can't flood the feed.
const PER_COMPANY_CAP = 20;

async function fetchCompany(c: Company, source: string): Promise<RawJob[]> {
  const res = await fetch(atsUrl(c), { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`${source} ${c.company} ${res.status}`);
  return mapMusic(c, await res.json(), source).slice(0, PER_COMPANY_CAP);
}

/** Poll a list of ATS company boards in parallel; per-company failures are skipped. */
export async function fetchAtsCompanies(companies: AtsCompany[], source: string): Promise<RawJob[]> {
  const results = await Promise.allSettled(companies.map((c) => fetchCompany(c, source)));
  const jobs: RawJob[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled') jobs.push(...r.value);
  }
  return jobs;
}

export const musicSource: JobSource = {
  name: 'music',
  fetchJobs: () => fetchAtsCompanies(MUSIC_COMPANIES, 'music'),
};
