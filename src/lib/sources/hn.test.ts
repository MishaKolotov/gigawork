import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapHn } from '@/lib/sources/hn';

const fixture = JSON.parse(readFileSync('tests/fixtures/hn.json', 'utf8'));

describe('mapHn', () => {
  it('maps thread children to RawJob', () => {
    const jobs = mapHn(fixture);
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs[0];
    expect(j.source).toBe('hn');
    expect(j.externalId).toBeTruthy();
    expect(j.company).toBeTruthy();
    expect(j.title).toBeTruthy();
    expect(j.url).toMatch(/^https?:\/\//);
    expect(typeof j.remote).toBe('boolean');
    expect(typeof j.b2b).toBe('boolean');
  });
  it('falls back to a news.ycombinator.com url when no link in post', () => {
    const jobs = mapHn({
      children: [{ id: 999, author: 'x', text: 'Acme Corp | Senior Engineer | Remote | contract work available here' }],
    });
    expect(jobs.length).toBe(1);
    expect(jobs[0].url).toContain('news.ycombinator.com');
    expect(jobs[0].company).toBe('Acme Corp');
    expect(jobs[0].b2b).toBe(true);
  });
  it('marks b2b only when contract keywords present', () => {
    const jobs = mapHn({
      children: [{ id: 1, author: 'x', text: 'FullTimeCo | React Engineer | Remote | full-time permanent role here only' }],
    });
    expect(jobs.length).toBe(1);
    expect(jobs[0].b2b).toBe(false);
  });
  it('never throws on partial/garbage data', () => {
    expect(() => mapHn({ children: [{}, null, { id: 2, text: 'short' }] })).not.toThrow();
    expect(() => mapHn(null)).not.toThrow();
    expect(() => mapHn({})).not.toThrow();
  });
});
