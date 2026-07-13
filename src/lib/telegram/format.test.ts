import { describe, it, expect } from 'vitest';
import { formatJobCard, buildKeyboard, vibeBadge, isDreamMatch } from '@/lib/telegram/format';

const job = {
  id: 7, company: 'Acme & Co', title: 'Senior <Frontend> Dev', url: 'https://x.dev/1',
  salary: '25 000–30 000 PLN', location: 'Remote', summary: 'Платформа аналитики.',
  matchScore: 87, vibeScore: 70, matchReasons: 'Стек совпадает', redFlags: '["Нет вилки"]',
};

describe('formatJobCard', () => {
  it('escapes HTML and includes scores', () => {
    const text = formatJobCard(job);
    expect(text).toContain('&lt;Frontend&gt;');
    expect(text).toContain('Acme &amp; Co');
    expect(text).toContain('87');
    expect(text).toContain('⚠️');
  });
  it('omits AI block when no scores', () => {
    const text = formatJobCard({ ...job, matchScore: null, vibeScore: null, summary: null, redFlags: null });
    expect(text).not.toContain('Match');
  });
  it('shows top vibe badge for vibe >= 80 as the first line', () => {
    const text = formatJobCard({ ...job, matchScore: 60, vibeScore: 85 });
    expect(text.startsWith('🔥🔥🔥 <b>ТОП ПО ВАЙБУ</b>')).toBe(true);
  });
  it('shows strong vibe badge for vibe 65-79', () => {
    const text = formatJobCard({ ...job, matchScore: 60, vibeScore: 70 });
    expect(text.startsWith('🔥 <b>Сильный вайб</b>')).toBe(true);
  });
  it('no badge for low vibe', () => {
    const text = formatJobCard({ ...job, matchScore: 60, vibeScore: 50 });
    expect(text).not.toContain('🔥');
  });
  it('shows DREAM MATCH line for matchScore >= 85', () => {
    const text = formatJobCard({ ...job, matchScore: 90, vibeScore: 50 });
    expect(text).toContain('🚨🔥 <b>DREAM MATCH</b> 🔥🚨');
  });
  it('shows DREAM MATCH line for vibeScore >= 90', () => {
    const text = formatJobCard({ ...job, matchScore: 60, vibeScore: 95 });
    expect(text).toContain('🚨🔥 <b>DREAM MATCH</b> 🔥🚨');
  });
  it('no DREAM MATCH line for 70/70', () => {
    const text = formatJobCard({ ...job, matchScore: 70, vibeScore: 70 });
    expect(text).not.toContain('DREAM MATCH');
  });
  it('DREAM MATCH line precedes the vibe badge when both apply', () => {
    const text = formatJobCard({ ...job, matchScore: 90, vibeScore: 95 });
    const lines = text.split('\n');
    expect(lines[0]).toBe('🚨🔥 <b>DREAM MATCH</b> 🔥🚨');
    expect(lines[1]).toContain('ТОП ПО ВАЙБУ');
  });
});

describe('isDreamMatch', () => {
  it('true when matchScore >= 85', () => {
    expect(isDreamMatch(85, null)).toBe(true);
    expect(isDreamMatch(90, 10)).toBe(true);
  });
  it('true when vibeScore >= 90', () => {
    expect(isDreamMatch(null, 90)).toBe(true);
    expect(isDreamMatch(10, 95)).toBe(true);
  });
  it('false below both bars or when scores missing', () => {
    expect(isDreamMatch(84, 89)).toBe(false);
    expect(isDreamMatch(70, 70)).toBe(false);
    expect(isDreamMatch(null, null)).toBe(false);
    expect(isDreamMatch(undefined, undefined)).toBe(false);
  });
});

describe('vibeBadge', () => {
  it('tiers by score', () => {
    expect(vibeBadge(90)).toContain('ТОП ПО ВАЙБУ');
    expect(vibeBadge(70)).toContain('Сильный вайб');
    expect(vibeBadge(40)).toBe('');
    expect(vibeBadge(null)).toBe('');
  });
});

describe('buildKeyboard', () => {
  it('contains tailor, applied and hide callbacks', () => {
    const kb = buildKeyboard(7, 'https://x.dev/1');
    const flat = JSON.stringify(kb);
    expect(flat).toContain('tailor:7');
    expect(flat).toContain('applied:7');
    expect(flat).toContain('hide:7');
    expect(flat).toContain('https://x.dev/1');
  });
});
