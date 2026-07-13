import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mapAshby, mapGreenhouse } from '@/lib/sources/music';
import { AI_COMPANIES } from '@/lib/sources/ai';
import { sources } from '@/lib/sources';

const ashbyFixture = JSON.parse(readFileSync('tests/fixtures/music-ashby.json', 'utf8'));
const ghFixture = JSON.parse(readFileSync('tests/fixtures/music-greenhouse.json', 'utf8'));

describe('ai source', () => {
  it('mappers honor the source override', () => {
    const jobs = mapAshby('X', 'x', ashbyFixture, 'ai');
    expect(jobs.length).toBeGreaterThan(0);
    expect(jobs.every((j) => j.source === 'ai')).toBe(true);
    const gh = mapGreenhouse('Y', 'y', ghFixture, 'ai');
    expect(gh.every((j) => j.source === 'ai')).toBe(true);
  });
  it('music mappers still default to music', () => {
    const jobs = mapAshby('X', 'x', ashbyFixture);
    expect(jobs.every((j) => j.source === 'music')).toBe(true);
  });
  it('registry includes ai; config has verified companies', () => {
    expect(sources.some((s) => s.name === 'ai')).toBe(true);
    expect(AI_COMPANIES.length).toBeGreaterThan(30);
    expect(AI_COMPANIES.some((c) => c.company === 'n8n')).toBe(true);
  });
});
