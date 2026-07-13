import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapHimalayas } from '@/lib/sources/himalayas';

const fixture = JSON.parse(readFileSync('tests/fixtures/himalayas.json', 'utf8'));

describe('mapHimalayas', () => {
  it('maps jobs to RawJob', () => {
    const jobs = mapHimalayas(fixture);
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs[0];
    expect(j.source).toBe('himalayas');
    expect(j.externalId).toBeTruthy();
    expect(j.company).toBeTruthy();
    expect(j.title).toBeTruthy();
    expect(j.url).toContain('himalayas.app');
    expect(typeof j.remote).toBe('boolean');
    expect(typeof j.b2b).toBe('boolean');
    expect(j.remote).toBe(true);
    expect(j.b2b).toBe(true);
  });
  it('never throws on partial/garbage data', () => {
    expect(() => mapHimalayas({ jobs: [{}, null, { title: 'x' }] })).not.toThrow();
    expect(() => mapHimalayas(null)).not.toThrow();
    expect(() => mapHimalayas({})).not.toThrow();
  });
});
