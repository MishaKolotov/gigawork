import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapRemoteok } from '@/lib/sources/remoteok';

const fixture = JSON.parse(readFileSync('tests/fixtures/remoteok.json', 'utf8'));

describe('mapRemoteok', () => {
  it('maps jobs to RawJob, skipping the legal metadata element', () => {
    const jobs = mapRemoteok(fixture);
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs[0];
    expect(j.source).toBe('remoteok');
    expect(j.externalId).toBeTruthy();
    expect(j.company).toBeTruthy();
    expect(j.title).toBeTruthy();
    expect(j.url).toContain('remoteok.com');
    expect(j.remote).toBe(true);
    expect(j.b2b).toBe(true);
  });
  it('never throws on partial/garbage data', () => {
    expect(() => mapRemoteok([{}, { legal: 'x' }, null])).not.toThrow();
  });
});
