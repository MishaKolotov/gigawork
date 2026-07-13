import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapNofluff } from '@/lib/sources/nofluffjobs';

const fixture = JSON.parse(readFileSync('tests/fixtures/nofluffjobs.json', 'utf8'));

describe('mapNofluff', () => {
  it('maps postings to RawJob', () => {
    const jobs = mapNofluff(fixture);
    expect(jobs.length).toBeGreaterThan(0);
    expect(jobs[0].source).toBe('nofluffjobs');
    expect(jobs[0].url).toContain('nofluffjobs.com');
    expect(jobs[0].externalId).toBeTruthy();
    expect(jobs[0].company).toBeTruthy();
    expect(jobs[0].title).toBeTruthy();
    expect(typeof jobs[0].b2b).toBe('boolean');
  });

  it('extracts salary, location and description signals from real fixture', () => {
    const jobs = mapNofluff(fixture);
    const withSalary = jobs.find((j) => j.salary);
    expect(withSalary?.salary).toMatch(/PLN/);
    const withLocation = jobs.find((j) => j.location);
    expect(withLocation).toBeTruthy();
    expect(jobs.some((j) => j.description.includes('Senior'))).toBe(true);
  });

  it('marks fully remote postings as remote', () => {
    const jobs = mapNofluff({
      postings: [
        {
          id: 'x',
          url: 'x',
          title: 'T',
          name: 'C',
          location: { fullyRemote: true, places: [] },
        },
      ],
    });
    expect(jobs[0].remote).toBe(true);
  });

  it('never throws on partial data', () => {
    expect(() => mapNofluff({ postings: [{}] })).not.toThrow();
    expect(() => mapNofluff({})).not.toThrow();
    expect(() => mapNofluff(null)).not.toThrow();
    expect(() => mapNofluff('garbage')).not.toThrow();
  });
});
