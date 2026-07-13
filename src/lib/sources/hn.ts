import type { JobSource, RawJob } from '@/lib/jobs/types';

const HN_SEARCH_URL =
  'https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&query=Who%20is%20hiring&hitsPerPage=5';
const HN_ITEM_URL = (id: string | number) =>
  `https://hn.algolia.com/api/v1/items/${id}`;

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&#x2F;/g, '/')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// First http(s) link from an href attribute, else from the decoded text.
function firstUrl(rawHtml: string, plain: string): string | undefined {
  const href = rawHtml.match(/href="([^"]+)"/i);
  if (href) {
    const decoded = href[1].replace(/&#x2F;/g, '/').replace(/&amp;/g, '&');
    if (/^https?:\/\//i.test(decoded)) return decoded;
  }
  const inText = plain.match(/https?:\/\/[^\s|)]+/i);
  return inText ? inText[0] : undefined;
}

const SEP_RE = /\s*\|\s*|\s+[–—]\s+|\s+-\s+/;

export function mapHn(payload: unknown): RawJob[] {
  const root = (payload ?? {}) as Record<string, unknown>;
  const children = Array.isArray(root.children) ? root.children : [];
  const jobs: RawJob[] = [];

  for (const raw of children) {
    if (!raw || typeof raw !== 'object') continue;
    const child = raw as Record<string, unknown>;
    const text = typeof child.text === 'string' ? child.text : '';
    if (!text || text.length < 40) continue;

    const id = child.id;
    if (id == null) continue;

    const full = stripHtml(text);
    if (full.length < 40) continue;

    // Header line = text up to the first paragraph break (HN uses <p>).
    const firstPara = stripHtml(text.split(/<p>/i)[0] || text);
    const headerSource = firstPara.length >= 3 ? firstPara : full;

    const segments = headerSource
      .split(SEP_RE)
      .map((s) => s.trim())
      .filter(Boolean);

    const company = segments[0];
    if (!company) continue;
    const title = segments[1] || 'See posting';

    const remote = /\bremote\b/i.test(full);
    const b2b = /\b(contract|contractor|freelance|b2b|c2c|temp)\b/i.test(full);

    // Heuristic location: a segment that looks location-ish (after role).
    let location: string | undefined;
    for (const seg of segments.slice(2)) {
      if (/remote|onsite|on-site|hybrid|\b[A-Z][a-z]+,?\s/.test(seg) && seg.length <= 60) {
        location = seg;
        break;
      }
    }

    const url =
      firstUrl(text, full) ?? `https://news.ycombinator.com/item?id=${id}`;

    const description = full.slice(0, 1200);

    jobs.push({
      source: 'hn',
      externalId: String(id),
      company,
      title,
      url,
      salary: undefined,
      location,
      remote,
      b2b,
      description,
    });
  }
  return jobs;
}

async function findLatestThreadId(): Promise<string | undefined> {
  const res = await fetch(HN_SEARCH_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) throw new Error(`hn search ${res.status}`);
  const data = (await res.json()) as { hits?: Array<{ objectID: string; title?: string; created_at_i?: number }> };
  const hits = (data.hits ?? [])
    .filter((h) => /who is hiring/i.test(h.title ?? ''))
    .sort((a, b) => (b.created_at_i ?? 0) - (a.created_at_i ?? 0));
  return hits[0]?.objectID;
}

export const hnSource: JobSource = {
  name: 'hn',
  async fetchJobs() {
    const storyId = await findLatestThreadId();
    if (!storyId) return [];
    const res = await fetch(HN_ITEM_URL(storyId), {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) throw new Error(`hn item ${res.status}`);
    return mapHn(await res.json());
  },
};
