import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapJustjoin } from '@/lib/sources/justjoin';

const fixture = JSON.parse(readFileSync('tests/fixtures/justjoin.json', 'utf8'));

describe('mapJustjoin', () => {
  it('maps offers to RawJob', () => {
    const jobs = mapJustjoin(fixture);
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs[0];
    expect(j.source).toBe('justjoin');
    expect(j.externalId).toBeTruthy();
    expect(j.company).toBeTruthy();
    expect(j.title).toBeTruthy();
    expect(j.url).toContain('justjoin.it');
    expect(typeof j.b2b).toBe('boolean');
  });
  it('never throws on partial data', () => {
    expect(() => mapJustjoin({ data: [{}] })).not.toThrow();
  });
});
