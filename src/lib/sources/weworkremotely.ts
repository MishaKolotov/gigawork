import { XMLParser } from 'fast-xml-parser';
import type { JobSource, RawJob } from '@/lib/jobs/types';

const WWR_URL = 'https://weworkremotely.com/categories/remote-programming-jobs.rss';

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// fast-xml-parser yields a string for simple text nodes, or an object with
// '#text' when attributes are present; normalize either shape to a string.
function asText(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'object' && '#text' in (value as Record<string, unknown>)) {
    return asText((value as Record<string, unknown>)['#text']);
  }
  return '';
}

export function mapWwr(xml: string): RawJob[] {
  let parsed: unknown;
  try {
    parsed = new XMLParser({ ignoreAttributes: false }).parse(xml);
  } catch {
    return [];
  }

  const channel = (parsed as Record<string, any> | undefined)?.rss?.channel;
  const rawItems = channel?.item;
  const items: any[] = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

  const jobs: RawJob[] = [];
  for (const item of items) {
    const rawTitle = asText(item?.title).trim();
    const link = asText(item?.link).trim();

    // Skip items missing both title and link (garbage/empty).
    if (!rawTitle && !link) continue;

    // Title is usually "Company: Role". Split on the FIRST ": ".
    let company = 'WeWorkRemotely';
    let title = rawTitle;
    const sep = rawTitle.indexOf(': ');
    if (sep !== -1) {
      const left = rawTitle.slice(0, sep).trim();
      const right = rawTitle.slice(sep + 2).trim();
      if (left) company = left;
      title = right || rawTitle;
    }

    const guid = asText(item?.guid).trim();
    const externalId = guid || link;

    let url = link;
    if (url && !url.includes('weworkremotely.com')) {
      url = `https://weworkremotely.com${url.startsWith('/') ? '' : '/'}${url}`;
    }
    if (!url) url = `https://weworkremotely.com${externalId.startsWith('/') ? '' : '/'}${externalId}`;

    const region = asText(item?.region).trim();

    const description = [title, stripHtml(asText(item?.description)).slice(0, 1000)]
      .filter(Boolean)
      .join('. ');

    jobs.push({
      source: 'weworkremotely',
      externalId,
      company,
      title,
      url,
      salary: undefined,
      location: region || undefined,
      remote: true,
      b2b: true,
      description,
    });
  }
  return jobs;
}

export const wwrSource: JobSource = {
  name: 'weworkremotely',
  async fetchJobs() {
    const res = await fetch(WWR_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) throw new Error(`weworkremotely ${res.status}`);
    return mapWwr(await res.text());
  },
};
