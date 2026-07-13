import { describe, it, expect } from 'vitest';
import { supportsAdaptiveThinking, thinkingParam } from '@/lib/ai/thinking';

describe('supportsAdaptiveThinking', () => {
  it('true for opus 4.6+/sonnet 4.6/fable', () => {
    expect(supportsAdaptiveThinking('claude-opus-4-8')).toBe(true);
    expect(supportsAdaptiveThinking('claude-sonnet-4-6')).toBe(true);
    expect(supportsAdaptiveThinking('claude-fable-5')).toBe(true);
  });
  it('false for haiku 4.5 and older', () => {
    expect(supportsAdaptiveThinking('claude-haiku-4-5')).toBe(false);
    expect(supportsAdaptiveThinking('claude-sonnet-4-5')).toBe(false);
  });
});

describe('thinkingParam', () => {
  it('includes adaptive thinking for supported models', () => {
    expect(thinkingParam('claude-opus-4-8')).toEqual({ thinking: { type: 'adaptive' } });
  });
  it('omits thinking for haiku', () => {
    expect(thinkingParam('claude-haiku-4-5')).toEqual({});
  });
});
