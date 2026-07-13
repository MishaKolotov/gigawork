process.env.DATABASE_URL = 'postgres://u:p@h/db';
process.env.TELEGRAM_BOT_TOKEN = 't';
process.env.TELEGRAM_CHAT_ID = '1';
process.env.TELEGRAM_WEBHOOK_SECRET = 's';
process.env.CRON_SECRET = 'c';
process.env.ANTHROPIC_API_KEY = 'sk-test';

import { describe, it, expect, vi } from 'vitest';

const parseMock = vi.fn().mockResolvedValue({
  parsed_output: {
    summary: 'Analytics platform.',
    match_score: 85,
    match_reasons: 'Stack matches.',
    vibe_score: 70,
    red_flags: ['No salary range'],
    eu_status: 'eligible',
  },
});

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse: parseMock };
  },
}));

import { analyzeJob } from '@/lib/ai/analyze';

describe('analyzeJob', () => {
  it('returns parsed analysis and passes profile into system prompt', async () => {
    const result = await analyzeJob(
      { title: 'Senior Dev', company: 'Acme', rawText: 'React job', url: 'https://x' },
      'PROFILE TEXT',
    );
    expect(result.match_score).toBe(85);
    const callArgs = parseMock.mock.calls[0][0];
    expect(callArgs.system).toContain('PROFILE TEXT');
    expect(callArgs.model).toBe('claude-opus-4-8');
  });
});
