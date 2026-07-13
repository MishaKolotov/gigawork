import { describe, it, expect } from 'vitest';
import { passesFilter } from '@/lib/jobs/filter';
import type { RawJob } from '@/lib/jobs/types';

const base: RawJob = {
  source: 'test', externalId: '1', company: 'Acme', title: '',
  url: 'https://x', remote: true, b2b: true, description: '',
};

describe('passesFilter', () => {
  it('accepts senior react roles', () => {
    expect(passesFilter({ ...base, title: 'Senior Frontend Developer', description: 'React, Next.js, TypeScript' })).toBe(true);
  });
  it('accepts angular roles', () => {
    expect(passesFilter({ ...base, title: 'Angular Developer', description: 'Angular 18, RxJS' })).toBe(true);
  });
  it('accepts fullstack node roles', () => {
    expect(passesFilter({ ...base, title: 'Fullstack Engineer', description: 'NestJS + React' })).toBe(true);
  });
  it('rejects junior roles', () => {
    expect(passesFilter({ ...base, title: 'Junior React Developer', description: 'React' })).toBe(false);
  });
  it('rejects QA roles', () => {
    expect(passesFilter({ ...base, title: 'QA Automation Engineer', description: 'Playwright, React app' })).toBe(false);
  });
  it('rejects unrelated stacks', () => {
    expect(passesFilter({ ...base, title: 'Java Developer', description: 'Spring Boot' })).toBe(false);
  });
  it('does not reject JavaScript because of the word java', () => {
    expect(passesFilter({ ...base, title: 'JavaScript Developer', description: 'React' })).toBe(true);
  });
  it('rejects non-remote roles', () => {
    expect(passesFilter({ ...base, remote: false, title: 'Senior React Developer', description: 'React', b2b: true })).toBe(false);
  });
  it('accepts non-B2B remote roles (B2B is a preference, not a gate)', () => {
    expect(passesFilter({ ...base, b2b: false, title: 'Senior React Developer', description: 'React', remote: true })).toBe(true);
  });

  it('accepts a music role even when non-remote and non-B2B (dream-tier exemption)', () => {
    expect(
      passesFilter({
        ...base,
        source: 'music',
        remote: false,
        b2b: false,
        title: 'Senior Fullstack Engineer',
        description: 'React, TypeScript, Node',
      }),
    ).toBe(true);
  });

  it('still rejects a music role with an excluded title (junior/QA)', () => {
    expect(
      passesFilter({ ...base, source: 'music', remote: false, b2b: false, title: 'Junior React Developer', description: 'React' }),
    ).toBe(false);
    expect(
      passesFilter({ ...base, source: 'music', remote: true, b2b: false, title: 'QA Engineer', description: 'React' }),
    ).toBe(false);
  });

  it('still requires a matching stack for music roles', () => {
    expect(
      passesFilter({ ...base, source: 'music', remote: false, b2b: false, title: 'Embedded C Engineer', description: 'C, assembly' }),
    ).toBe(false);
  });

  it('still rejects non-music non-remote roles', () => {
    expect(
      passesFilter({ ...base, source: 'remoteok', remote: false, b2b: true, title: 'Senior React Developer', description: 'React' }),
    ).toBe(false);
  });
});

describe('AI-role matching', () => {
  const aiBase = {
    source: 'remotive', externalId: 'x', company: 'Acme AI', url: 'https://x',
    remote: true, b2b: false,
  };
  it('accepts LLM/AI engineer roles without classic stack words', () => {
    expect(passesFilter({ ...aiBase, title: 'Senior AI Engineer', description: 'LLM evals, agents, observability' })).toBe(true);
    expect(passesFilter({ ...aiBase, title: 'Software Engineer, GenAI', description: 'generative AI product' })).toBe(true);
  });
  it('still rejects unrelated roles', () => {
    expect(passesFilter({ ...aiBase, title: 'Data Analyst', description: 'SQL, Tableau' })).toBe(false);
  });
});
