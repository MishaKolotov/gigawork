process.env.DATABASE_URL = 'postgres://u:p@h/db';
process.env.TELEGRAM_BOT_TOKEN = 't';
process.env.TELEGRAM_CHAT_ID = '1';
process.env.TELEGRAM_WEBHOOK_SECRET = 's';
process.env.CRON_SECRET = 'c';
process.env.ANTHROPIC_API_KEY = 'sk-test';
process.env.ANTHROPIC_MODEL = 'claude-haiku-4-5';

import { describe, it, expect, vi } from 'vitest';

const parsed = {
  cv: {
    name: 'Mikhail Kolatau', title: 'Senior Frontend Engineer', location: 'Warsaw, Poland',
    email: 'a@b.com', phone: '+48', linkedin: 'li/x',
    highlights: ['LLM evals in production', 'TS full-stack 10y', 'Agents end-to-end'], summary: 'Tailored summary.', skills: ['React', 'TypeScript'],
    experience: [{ company: 'Lumigo', title: 'Senior Lead FE', period: 'Dec 2024 – Oct 2025', location: 'Remote', bullets: ['Drove acquisition.'] }],
    projects: [{ name: 'GigaWork', description: 'AI bot.' }],
    education: 'BSUIR 2018', languages: 'EN, PL, RU',
  },
  coverLetter: 'Dear Team, ...',
};
const parseMock = vi.fn().mockResolvedValue({ parsed_output: parsed });
vi.mock('@anthropic-ai/sdk', () => ({ default: class { messages = { parse: parseMock }; } }));

import { tailorResume } from '@/lib/ai/resume';

// Mini parseable base CV used in the fact-pinning test
const MINI_BASE_CV = `## Contact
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

## Education
**B.Sc. in Quantum Electronics Engineering** — BSUIR, Minsk · 2018
`;

// Full 3-role base CV for the merge completeness test
const THREE_ROLE_BASE_CV = `## Contact
- **Name:** Mikhail Kolatau
- **Title:** Senior Frontend / Full-stack Engineer
- **Location:** Warsaw, Poland
- **Email:** mishakolotov1@gmail.com
- **Phone:** +48 516 596 468
- **LinkedIn:** linkedin.com/in/mikhail-kolatau

## Core Skills
- **Languages (spoken):** English — Full Professional; Polish — A2; Russian — native

## Work History

### Pynea — Frontend Engineer (Senior/Lead-level contributions)
*Feb 2026 – Mar 2026 · Remote · contract*
Enterprise HR-tech SaaS.
- Led full Settings module redesign.
- Built interview-scheduling system.

### Oreamnos — Frontend Engineer (Angular)
*May 2026 – Present · Remote · contract*
Enterprise GRC platform.
- Built a full document-management tool.
- Implemented real-time collaborative editing.

### Lumigo — Senior Lead Frontend Engineer
*Dec 2024 – Oct 2025 · Remote*
Cloud observability.
- Upgraded the app Angular 16 → 20.
- Drove it to acquisition.

## Education
**B.Sc. in Quantum Electronics Engineering** — BSUIR, Minsk · 2018
`;

describe('tailorResume', () => {
  it('returns the tailored application and feeds base CV + job into the request', async () => {
    const res = await tailorResume(
      { title: 'Senior React Dev', company: 'Acme', rawText: 'React, Next.js', url: 'https://x' },
      'BASE CV CONTENT',
    );
    expect(res.cv.name).toBe('Mikhail Kolatau');
    expect(res.coverLetter).toContain('Dear Team');
    const args = parseMock.mock.calls[0][0];
    expect(args.model).toBe('claude-haiku-4-5');
    // Haiku must NOT get adaptive thinking
    expect(args.thinking).toBeUndefined();
    const blob = JSON.stringify(args);
    expect(blob).toContain('BASE CV CONTENT');
    expect(blob).toContain('Acme');
  });

  it('pins identity/contact facts and drops invented employers from AI output', async () => {
    // AI returns wrong title, wrong email, and one invented company
    parseMock.mockResolvedValueOnce({
      parsed_output: {
        cv: {
          name: 'Mikhail Kolatau',
          title: 'Senior Backend Engineer',      // AI hallucination — must be overridden
          location: 'Warsaw, Poland',
          email: 'wrong@example.com',            // AI hallucination — must be overridden
          phone: '+00 000 000 000',
          linkedin: 'li/wrong',
          summary: 'Backend-focused summary.',
          skills: ['Node.js'],
          experience: [
            { company: 'Fake Corp', title: 'Backend Dev', period: '2020–2022', bullets: ['Did stuff.'] },
            { company: 'Lumigo', title: 'Senior Lead FE', period: 'Dec 2024 – Oct 2025', bullets: ['Real work.'] },
          ],
          projects: [],
          education: 'Wrong Uni 2020',
          languages: 'EN',
        },
        coverLetter: 'Dear Hiring Manager, ...',
      },
    });

    const res = await tailorResume(
      { title: 'Backend Dev', company: 'SomeBackendCo', rawText: 'Node.js backend', url: 'https://y' },
      MINI_BASE_CV,
    );

    // Title must be pinned to base CV value — never "Backend Engineer"
    expect(res.cv.title).toBe('Senior Frontend / Full-stack Engineer');
    // Email must be pinned to real email
    expect(res.cv.email).toBe('mishakolotov1@gmail.com');
    // Real employer kept
    expect(res.cv.experience.some((e) => e.company === 'Lumigo')).toBe(true);
    // Invented employer dropped
    expect(res.cv.experience.some((e) => e.company === 'Fake Corp')).toBe(false);
  });

  it('guarantees all base CV roles are present even when AI drops some', async () => {
    // AI returns ONLY Lumigo — it dropped Pynea and Oreamnos
    parseMock.mockResolvedValueOnce({
      parsed_output: {
        cv: {
          name: 'Mikhail Kolatau',
          title: 'Senior Frontend / Full-stack Engineer',
          location: 'Warsaw, Poland',
          email: 'mishakolotov1@gmail.com',
          phone: '+48 516 596 468',
          linkedin: 'linkedin.com/in/mikhail-kolatau',
          highlights: ['LLM evals in production', 'TS full-stack 10y', 'Agents end-to-end'], summary: 'Tailored summary.',
          skills: ['React', 'TypeScript'],
          experience: [
            {
              company: 'Lumigo',
              title: 'Senior Lead Frontend Engineer',
              period: 'Dec 2024 – Oct 2025',
              location: 'Remote',
              bullets: ['AI-specific Lumigo bullet from the model.'],
            },
          ],
          projects: [],
          education: 'B.Sc. in Quantum Electronics Engineering — BSUIR, Minsk · 2018',
          languages: 'English — Full Professional; Polish — A2; Russian — native',
        },
        coverLetter: 'Dear Team.',
      },
    });

    const res = await tailorResume(
      { title: 'Senior React Dev', company: 'FooBar', rawText: 'React job', url: 'https://z' },
      THREE_ROLE_BASE_CV,
    );

    // All three roles must be present despite AI only returning Lumigo
    expect(res.cv.experience).toHaveLength(3);
    const companies = res.cv.experience.map((e) => e.company);
    expect(companies).toEqual(['Pynea', 'Oreamnos', 'Lumigo']);

    // Lumigo entry should use the AI's tailored bullet
    const lumigo = res.cv.experience.find((e) => e.company === 'Lumigo')!;
    expect(lumigo.bullets.some((b) => b.includes('AI-specific Lumigo bullet'))).toBe(true);

    // Pynea and Oreamnos must be present with their base bullets
    const pynea = res.cv.experience.find((e) => e.company === 'Pynea')!;
    expect(pynea).toBeDefined();
    expect(pynea.bullets.some((b) => b.includes('Settings module'))).toBe(true);

    const oreamnos = res.cv.experience.find((e) => e.company === 'Oreamnos')!;
    expect(oreamnos).toBeDefined();
    expect(oreamnos.bullets.some((b) => b.includes('document-management'))).toBe(true);
  });
});
