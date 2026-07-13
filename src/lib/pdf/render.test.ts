import { describe, it, expect } from 'vitest';
import { renderCvPdf, renderCoverLetterPdf } from '@/lib/pdf/render';
import type { TailoredCv } from '@/lib/cv/types';

const cv: TailoredCv = {
  name: 'Mikhail Kolatau', title: 'Senior Frontend / Full-stack Engineer',
  location: 'Warsaw, Poland', email: 'a@b.com', phone: '+48 500 000 000',
  linkedin: 'linkedin.com/in/x',
  summary: 'Senior engineer with 10 years across Angular and React.',
  skills: ['TypeScript', 'React', 'Next.js', 'Angular', 'NestJS', 'Playwright'],
  experience: [
    { company: 'Lumigo', title: 'Senior Lead Frontend Engineer', period: 'Dec 2024 – Oct 2025', location: 'Remote',
      bullets: ['Drove the product to acquisition.', 'Upgraded Angular 16 → 20.'] },
  ],
  projects: [{ name: 'GigaWork', description: 'AI job-search Telegram bot.' }],
  education: 'B.Sc. Quantum Electronics — BSUIR, 2018',
  languages: 'English (fluent), Polish (A2), Russian (native)',
};

async function asBytes(p: Promise<Uint8Array>) { return p; }

describe('renderCvPdf', () => {
  it('produces a non-trivial PDF', async () => {
    const buf = await asBytes(renderCvPdf(cv));
    expect(buf.length).toBeGreaterThan(1000);
    // PDF magic header %PDF
    expect(Buffer.from(buf.subarray(0, 4)).toString('latin1')).toBe('%PDF');
  });
});

describe('renderCoverLetterPdf', () => {
  it('produces a non-trivial PDF', async () => {
    const buf = await asBytes(renderCoverLetterPdf({
      name: cv.name, contactLine: 'Warsaw · a@b.com · +48 500 000 000',
      body: 'Dear Hiring Team,\n\nI am excited to apply...\n\nBest regards,\nMikhail',
    }));
    expect(buf.length).toBeGreaterThan(800);
    expect(Buffer.from(buf.subarray(0, 4)).toString('latin1')).toBe('%PDF');
  });
});
