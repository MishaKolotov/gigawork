import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { env } from '@/lib/env';
import { thinkingParam } from './thinking';

export const AnalysisSchema = z.object({
  summary: z.string().describe('IN RUSSIAN. 2-3 sentences: what the company does, what the product is'),
  match_score: z.number().describe('0-100: how well requirements match the candidate stack'),
  match_reasons: z.string().describe('IN RUSSIAN. One short sentence: why it fits / what is missing'),
  vibe_score: z.number().describe('0-100: company domain/type fit vs candidate preferences. OVERRIDE 1 (highest): if the company is connected in ANY way — even indirectly — to audio, music, sound, recording, instruments, streaming audio, podcasts, or live events, set this to at least 90. OVERRIDE 2 (geography): otherwise, prefer English-speaking/international markets — roles in or hiring from English-speaking countries (UK, USA, Ireland, Canada, Australia) or pan-European/worldwide remote get a +15–20 bonus; Poland-only roles (Polish company hiring only in Poland) get a −15 penalty (acceptable but lower priority, never excluded). Otherwise score normally.'),
  red_flags: z.array(z.string()).describe('IN RUSSIAN. Red flags: no salary range, legacy stack, vague description, body leasing'),
  eu_status: z.enum(['eligible', 'uncertain', 'no']).describe('Can a Poland/Europe-based candidate take this role? "eligible" = open to Europe / EU / EMEA / worldwide / anywhere / a European country, OR on-site/hybrid in a European country (EU / UK / EEA — relocation feasible). "no" = clearly impossible from Europe: on-site/hybrid in a NON-European country, explicit US-only / "US-based" / US work-authorization required / US-timezone-required. "uncertain" = US-centric or "Remote US" WITH NO explicit rule barring Europeans — the company might hire an EU contractor (via EOR) or be open to relocation; worth surfacing so the candidate can ask. Default genuinely-ambiguous US-remote to "uncertain" (show it), NOT "no".'),
});

export type Analysis = z.infer<typeof AnalysisSchema>;

export type AnalyzableJob = { title: string; company: string; rawText: string; url: string };

export async function analyzeJob(job: AnalyzableJob, profile: string): Promise<Analysis> {
  const client = new Anthropic({ apiKey: env().ANTHROPIC_API_KEY });
  const model = env().ANTHROPIC_MODEL;
  const response = await client.messages.parse({
    model,
    max_tokens: 16000,
    ...thinkingParam(model),
    system: `You analyze job postings for one specific candidate. Be honest and calibrated: a 90+ match is rare. Judge only from the posting text; do not invent facts. Write the human-readable fields (summary, match_reasons, red_flags) in RUSSIAN — the candidate reads them in his Telegram feed. Keep proper nouns (company, product, tech names) as-is; scores stay numeric. The candidate is based in POLAND (Europe). Judge eu_status per its description. When eu_status is "uncertain", ADD a red_flag in Russian like "⚠️ EU-доступность под вопросом — уточни, берут ли из Европы / EU-контрактора" so the card warns him.\n\n<candidate_profile>\n${profile}\n</candidate_profile>`,
    messages: [
      {
        role: 'user',
        content: `Analyze this job posting for the candidate.\n\n<posting>\nTitle: ${job.title}\nCompany: ${job.company}\nURL: ${job.url}\n\n${job.rawText}\n</posting>`,
      },
    ],
    output_config: { format: zodOutputFormat(AnalysisSchema) },
  });
  const parsed = response.parsed_output;
  if (!parsed) throw new Error('analysis parse failed');
  return parsed;
}
