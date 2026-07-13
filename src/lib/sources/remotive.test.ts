import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapRemotive } from '@/lib/sources/remotive';

const fixture = JSON.parse(readFileSync('tests/fixtures/remotive.json', 'utf8'));

describe('mapRemotive', () => {
  it('maps jobs to RawJob', () => {
    const jobs = mapRemotive(fixture);
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs[0];
    expect(j.source).toBe('remotive');
    expect(j.externalId).toBeTruthy();
    expect(j.company).toBeTruthy();
    expect(j.title).toBeTruthy();
    expect(j.url).toContain('remotive.com');
    expect(typeof j.remote).toBe('boolean');
    expect(typeof j.b2b).toBe('boolean');
    expect(j.remote).toBe(true);
    expect(j.b2b).toBe(true);
  });
  it('never throws on partial/garbage data', () => {
    expect(() => mapRemotive({ jobs: [{}, null, { id: 1 }] })).not.toThrow();
    expect(() => mapRemotive(null)).not.toThrow();
    expect(() => mapRemotive({})).not.toThrow();
  });
});
