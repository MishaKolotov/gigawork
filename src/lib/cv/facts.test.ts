import { describe, it, expect } from 'vitest';
import { parseCvFacts, parseCvExperience } from '@/lib/cv/facts';

const SAMPLE = `# Base CV

## Contact
- **Name:** Mikhail Kolatau
- **Title:** Senior Frontend / Full-stack Engineer
- **Location:** Warsaw, Poland
- **Email:** mishakolotov1@gmail.com
- **Phone:** +48 516 596 468
- **LinkedIn:** linkedin.com/in/mikhail-kolatau

## Core Skills
- **Languages (spoken):** English — Full Professional; Polish — A2; Russian — native

## Work History
### Lumigo — Senior Lead Frontend Engineer
*Dec 2024 – Oct 2025*
bullet
### Strateg Group — Full Stack Developer
*2016 – 2020*

## Education
**B.Sc. in Quantum Electronics Engineering** — BSUIR, Minsk · 2018
`;

describe('parseCvFacts', () => {
  it('extracts identity and contact facts', () => {
    const f = parseCvFacts(SAMPLE);
    expect(f.name).toBe('Mikhail Kolatau');
    expect(f.title).toBe('Senior Frontend / Full-stack Engineer');
    expect(f.email).toBe('mishakolotov1@gmail.com');
    expect(f.phone).toBe('+48 516 596 468');
    expect(f.linkedin).toBe('linkedin.com/in/mikhail-kolatau');
    expect(f.languages).toContain('English');
    expect(f.education).toContain('Quantum Electronics');
  });

  it('extracts work-history company names', () => {
    const f = parseCvFacts(SAMPLE);
    expect(f.companies).toContain('Lumigo');
    expect(f.companies).toContain('Strateg Group');
  });

  it('does not throw on empty/garbage input', () => {
    expect(() => parseCvFacts('')).not.toThrow();
    expect(parseCvFacts('').name).toBe('');
  });
});

// ── parseCvExperience ────────────────────────────────────────────────────────

const EXPERIENCE_SAMPLE = `## Work History

### Pynea — Frontend Engineer (Senior/Lead-level contributions)
*Feb 2026 – Mar 2026 · Remote · contract*
Enterprise HR-tech SaaS — Next.js 15 intro paragraph.
- Led full Settings module redesign.
- Built interview-scheduling system.

### Oreamnos — Frontend Engineer (Angular)
*May 2026 – Present · Remote · contract*
Enterprise GRC platform intro paragraph.
- Built a full document-management tool.
- Implemented real-time collaborative editing.

### Lumigo — Senior Lead Frontend Engineer
*Dec 2024 – Oct 2025 · Remote*
Cloud observability intro paragraph.
- Upgraded the app Angular 16 → 20.
- Drove it to acquisition.

## Education
B.Sc. in Quantum Electronics Engineering
`;

describe('parseCvExperience', () => {
  it('returns 3 entries in document order', () => {
    const entries = parseCvExperience(EXPERIENCE_SAMPLE);
    expect(entries).toHaveLength(3);
    expect(entries[0].company).toBe('Pynea');
    expect(entries[1].company).toBe('Oreamnos');
    expect(entries[2].company).toBe('Lumigo');
  });

  it('parses Oreamnos company, title, period and location correctly', () => {
    const entries = parseCvExperience(EXPERIENCE_SAMPLE);
    expect(entries[1].company).toBe('Oreamnos');
    expect(entries[1].title).toContain('Frontend Engineer');
    expect(entries[1].period).toBe('May 2026 – Present');
    expect(entries[1].location).toBe('Remote');
  });

  it('bullets do not include the intro paragraph and has correct count', () => {
    const entries = parseCvExperience(EXPERIENCE_SAMPLE);
    expect(entries[0].bullets).toHaveLength(2);
    expect(entries[0].bullets.some((b) => b.includes('Next.js 15 intro'))).toBe(false);
  });

  it('returns [] and does not throw on empty input', () => {
    expect(() => parseCvExperience('')).not.toThrow();
    expect(parseCvExperience('')).toEqual([]);
  });
});
