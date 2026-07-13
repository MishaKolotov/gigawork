import { describe, it, expect } from 'vitest';
import { parseEnv } from '@/lib/env';

const valid = {
  DATABASE_URL: 'postgres://u:p@h/db',
  TELEGRAM_BOT_TOKEN: '123:abc',
  TELEGRAM_CHAT_ID: '42',
  TELEGRAM_WEBHOOK_SECRET: 'secret',
  CRON_SECRET: 'cron-secret',
};

describe('parseEnv', () => {
  it('parses valid env, AI key optional', () => {
    const env = parseEnv(valid);
    expect(env.TELEGRAM_CHAT_ID).toBe('42');
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
    expect(env.ANTHROPIC_MODEL).toBe('claude-opus-4-8');
  });

  it('throws on missing bot token', () => {
    const { TELEGRAM_BOT_TOKEN: _, ...rest } = valid;
    expect(() => parseEnv(rest)).toThrow();
  });
});
