import type { RawJob } from './types';

const STACK = [
  /react/i, /next\.?js/i, /angular/i, /\bnode(\.js)?\b/i, /nest\.?js/i,
  /typescript/i, /full[\s-]?stack/i, /front[\s-]?end/i, /javascript/i,
  // AI-application roles (his primary positioning): LLM/GenAI product work.
  /\bLLM\b/i, /generative\s?ai|\bgenai\b/i, /\bAI\s+(engineer|developer)\b/i,
];

const EXCLUDE_TITLE = [
  /junior/i, /intern(ship)?\b/i, /\bQA\b/i, /\bSDET\b/i, /test(er|ing)/i,
  /wordpress/i, /\bphp\b/i, /\.net\b/i, /\bc#/i, /\bjava\b(?!\s*script)/i,
  /python/i, /android/i, /\bios\b/i, /flutter/i, /\bvue\b/i, /designer/i,
];

export function passesFilter(job: RawJob): boolean {
  // B2B is a PREFERENCE, not a hard gate: full-time-remote roles often hire EU
  // contractors (Deel/EOR) or will do B2B if asked, so we keep them. We only
  // require the role to be remote (except the music tier, which is exempt — the
  // candidate would take FTE or relocate within the EU for it). EU-accessibility
  // is judged later by the AI eu_status field.
  const requireRemote = job.source !== 'music';
  if (requireRemote && !job.remote) return false;
  if (EXCLUDE_TITLE.some((re) => re.test(job.title))) return false;
  const text = `${job.title} ${job.description}`;
  return STACK.some((re) => re.test(text));
}
