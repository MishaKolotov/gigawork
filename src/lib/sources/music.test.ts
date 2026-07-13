import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapGreenhouse, mapLever, mapAshby, mapMusic, MUSIC_COMPANIES } from '@/lib/sources/music';

const greenhouse = JSON.parse(readFileSync('tests/fixtures/music-greenhouse.json', 'utf8'));
const lever = JSON.parse(readFileSync('tests/fixtures/music-lever.json', 'utf8'));
const ashby = JSON.parse(readFileSync('tests/fixtures/music-ashby.json', 'utf8'));

describe('mapGreenhouse', () => {
  const jobs = mapGreenhouse('Splice', 'splice', greenhouse);

  it('maps eng roles to RawJob with music source and our company label', () => {
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs[0];
    expect(j.source).toBe('music');
    expect(j.company).toBe('Splice');
    expect(j.title).toBeTruthy();
    expect(j.url).toContain('http');
    expect(j.externalId.startsWith('splice-')).toBe(true);
    expect(j.b2b).toBe(false);
  });

  it('eng-title prefilter keeps engineers and drops non-eng (AP Specialist)', () => {
    const titles = jobs.map((j) => j.title);
    expect(titles.some((t) => /Product Engineer/i.test(t))).toBe(true);
    expect(titles.some((t) => /Specialist/i.test(t))).toBe(false);
  });

  it('keeps stack keywords from the JD within the bounded description', () => {
    const eng = jobs.find((j) => /Product Engineer/i.test(j.title));
    expect(eng).toBeTruthy();
    expect(/react|typescript|node/i.test(eng!.description)).toBe(true);
  });
});

describe('mapLever', () => {
  const jobs = mapLever('Spotify', 'spotify', lever);

  it('maps eng roles to RawJob; honors remote=false for on-site postings', () => {
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs[0];
    expect(j.source).toBe('music');
    expect(j.company).toBe('Spotify');
    expect(j.url).toContain('http');
    expect(j.externalId.startsWith('spotify-')).toBe(true);
    expect(j.b2b).toBe(false);
    // Spotify fixture roles are office-based, no "remote" in location/commitment
    expect(j.remote).toBe(false);
  });

  it('eng-title prefilter drops sales/finance roles', () => {
    const titles = jobs.map((j) => j.title);
    expect(titles.some((t) => /Full Stack Engineer/i.test(t))).toBe(true);
    expect(titles.some((t) => /Accounts Payable|Associate Director/i.test(t))).toBe(false);
  });
});

describe('mapAshby', () => {
  const jobs = mapAshby('ElevenLabs', 'elevenlabs', ashby);

  it('maps eng roles to RawJob and respects isRemote', () => {
    expect(jobs.length).toBeGreaterThan(0);
    const j = jobs.find((x) => /Full-Stack Engineer$/i.test(x.title));
    expect(j).toBeTruthy();
    expect(j!.source).toBe('music');
    expect(j!.company).toBe('ElevenLabs');
    expect(j!.url).toContain('http');
    expect(j!.externalId.startsWith('elevenlabs-')).toBe(true);
    expect(j!.remote).toBe(true);
    expect(j!.b2b).toBe(false);
  });

  it('eng-title prefilter drops recruiter/finance/people-ops roles', () => {
    const titles = jobs.map((j) => j.title);
    expect(titles.some((t) => /Full-Stack Engineer/i.test(t))).toBe(true);
    expect(titles.some((t) => /Technical Recruiter|Finance & Strategy|People Operations/i.test(t))).toBe(
      false,
    );
  });
});

describe('mapMusic dispatch', () => {
  it('dispatches by ats and returns music jobs', () => {
    const c = MUSIC_COMPANIES.find((x) => x.slug === 'elevenlabs')!;
    const jobs = mapMusic(c, ashby);
    expect(jobs.every((j) => j.source === 'music' && j.company === 'ElevenLabs')).toBe(true);
  });
});

describe('defensive: never throws on garbage', () => {
  it('handles empty / malformed payloads', () => {
    for (const fn of [mapGreenhouse, mapAshby]) {
      expect(fn('X', 'x', {})).toEqual([]);
      expect(fn('X', 'x', null)).toEqual([]);
      expect(fn('X', 'x', { jobs: [null, {}, { title: 123 }, 'garbage'] })).toEqual([]);
    }
    expect(mapLever('X', 'x', null)).toEqual([]);
    expect(mapLever('X', 'x', [null, {}, { text: 1 }, 'garbage'])).toEqual([]);
    expect(() => mapLever('X', 'x', {} as unknown)).not.toThrow();
  });

  it('skips eng items missing a url', () => {
    const out = mapGreenhouse('X', 'x', { jobs: [{ id: 1, title: 'Software Engineer' }] });
    expect(out).toEqual([]);
  });
});
