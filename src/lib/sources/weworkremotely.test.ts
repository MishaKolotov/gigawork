import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapWwr } from '@/lib/sources/weworkremotely';

const xml = readFileSync('tests/fixtures/weworkremotely.xml', 'utf8');

describe('mapWwr', () => {
  it('maps RSS items to RawJob', () => {
    const jobs = mapWwr(xml);
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs[0];
    expect(j.source).toBe('weworkremotely');
    expect(j.externalId).toBeTruthy();
    expect(j.title).toBeTruthy();
    expect(j.company).toBeTruthy();
    expect(j.url).toContain('weworkremotely.com');
    expect(j.remote).toBe(true);
    expect(j.b2b).toBe(true);
  });
  it('never throws on empty/garbage', () => {
    expect(() => mapWwr('')).not.toThrow();
    expect(() => mapWwr('<rss></rss>')).not.toThrow();
    expect(mapWwr('')).toEqual([]);
  });
});
