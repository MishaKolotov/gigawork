import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { extractJustjoinDetail } from '@/lib/sources/justjoin';

const fixture = JSON.parse(readFileSync('tests/fixtures/justjoin-detail.json', 'utf8'));

describe('extractJustjoinDetail', () => {
  it('extracts plain-text description from a real detail payload', () => {
    const text = extractJustjoinDetail(fixture);
    expect(text).toBeTruthy();
    // real words from the fixture body
    expect(text).toContain('Frontend Developer');
    expect(text).toContain('notice period');
    // HTML must be stripped
    expect(text).not.toContain('<p>');
    expect(text).not.toContain('</ul>');
    expect(text!.length).toBeLessThanOrEqual(4100);
  });

  it('includes skills when present in the payload', () => {
    const text = extractJustjoinDetail({
      ...fixture,
      requiredSkills: ['React', 'TypeScript'],
      niceToHaveSkills: [{ name: 'GraphQL' }],
    });
    expect(text).toContain('Skills: React, TypeScript');
    expect(text).toContain('Nice to have: GraphQL');
  });

  it('caps the output length', () => {
    const text = extractJustjoinDetail({ body: `<p>${'word '.repeat(3000)}</p>` });
    expect(text!.length).toBeLessThanOrEqual(4100);
  });

  it('returns null and never throws on garbage input', () => {
    expect(extractJustjoinDetail({})).toBeNull();
    expect(extractJustjoinDetail(null)).toBeNull();
    expect(extractJustjoinDetail(undefined)).toBeNull();
    expect(extractJustjoinDetail('nonsense')).toBeNull();
    expect(extractJustjoinDetail(42)).toBeNull();
    expect(extractJustjoinDetail({ body: 123, requiredSkills: 'oops' })).toBeNull();
    expect(extractJustjoinDetail({ body: '   ' })).toBeNull();
  });
});
