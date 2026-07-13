// Adaptive thinking is supported only on Opus 4.6+, Sonnet 4.6, and Fable 5.
// Haiku 4.5 and older models reject `thinking: { type: 'adaptive' }` with a 400.
const ADAPTIVE_THINKING = /(opus-4-(?:6|7|8|9)|sonnet-4-6|fable-5)/i;

export function supportsAdaptiveThinking(model: string): boolean {
  return ADAPTIVE_THINKING.test(model);
}

/** Returns the `thinking` param to spread into a request, or `{}` when unsupported. */
export function thinkingParam(model: string): { thinking: { type: 'adaptive' } } | Record<string, never> {
  return supportsAdaptiveThinking(model) ? { thinking: { type: 'adaptive' } } : {};
}
