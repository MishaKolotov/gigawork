import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { env } from '@/lib/env';
import type { TailoredApplication } from '@/lib/cv/types';
import type { AnalyzableJob } from './analyze';
import { thinkingParam } from './thinking';
import { parseCvFacts, parseCvExperience } from '@/lib/cv/facts';

const CvExperienceSchema = z.object({
  company: z.string().describe('Employer name, copied EXACTLY from the base CV'),
  title: z.string().describe('Job title, copied EXACTLY from the base CV'),
  period: z.string().describe('Date range / period, copied EXACTLY from the base CV'),
  location: z.string().optional().describe('Location of the role, if present in the base CV'),
  bullets: z
    .array(z.string())
    .describe('The strongest 3-5 achievement bullets for this role, prioritized for this job'),
});

const CvProjectSchema = z.object({
  name: z.string().describe('Project name from the base CV'),
  description: z.string().describe('Short project description tailored to this job'),
});

const TailoredCvSchema = z.object({
  name: z.string().describe('Candidate full name, copied EXACTLY from the base CV'),
  title: z.string().describe('Headline/title positioned for this job'),
  location: z.string().describe('Candidate location, copied EXACTLY from the base CV'),
  email: z.string().describe('Candidate email, copied EXACTLY from the base CV'),
  phone: z.string().optional().describe('Candidate phone, copied EXACTLY from the base CV if present'),
  linkedin: z.string().optional().describe('LinkedIn handle/URL, copied EXACTLY from the base CV if present'),
  github: z.string().optional().describe('GitHub handle/URL, copied EXACTLY from the base CV if present'),
  highlights: z.array(z.string()).describe('EXACTLY 3 proof-points of direct fit for THIS role, each ≤14 words. HARD RULE: every claim must be verbatim-traceable to a specific line of the base CV — if you cannot point to the exact base-CV line stating it, DO NOT write it (no invented OSS contributions, languages, domains). Pair the fact with a top requirement of the posting. Concrete, truthful, no clichés.'),
  summary: z.string().describe('Professional summary rewritten to target this specific job'),
  skills: z.array(z.string()).describe('Skills, with the most job-relevant ones first'),
  experience: z.array(CvExperienceSchema).describe('Experience entries, reordered by relevance to this job'),
  projects: z.array(CvProjectSchema).describe('Relevant projects from the base CV'),
  education: z.string().describe('Education, copied EXACTLY from the base CV'),
  languages: z.string().describe('Languages, copied EXACTLY from the base CV'),
});

export const TailoredApplicationSchema = z.object({
  cv: TailoredCvSchema.describe('The tailored CV, built only from facts in the base CV'),
  coverLetter: z
    .string()
    .describe('Cover letter in English, ~160 words max, plain paragraphs, no markdown'),
});

export async function tailorResume(job: AnalyzableJob, baseCv: string): Promise<TailoredApplication> {
  const client = new Anthropic({ apiKey: env().ANTHROPIC_API_KEY });
  const model = env().ANTHROPIC_MODEL;

  const system = `You are a senior technical recruiter who screens 200+ resumes a day. You know exactly what makes a CV stand out in the 6 seconds you give each one. Rewrite this candidate's CV for the EXACT target position and company in the job posting so his value is obvious at first glance.

WRITE IN A REAL ENGINEER'S VOICE — not boilerplate. Uniform rhythm and cliché vocabulary are the giveaway of generated text; uneven rhythm and concrete specifics are the fix. Every fact must come from the base CV; never fabricate.

RHYTHM (vary HARD): mix bullet lengths — some 4–6 words, some run two clauses with a detail. NEVER 3 bullets in a row of near-identical length and shape. Don't start every bullet with a past-tense verb — rotate openers; some bullets lead with the system/context, not the verb. A short blunt fragment next to a dense technical line reads human. Break the "verb + object + (metric)" template deliberately on ~1 in 3 bullets.

SPECIFICITY over clichés: name the ACTUAL tools, versions, libraries, and internal project names from the base CV ("Angular 21 component library on Nx 22 with PrimeNG theming" beats "modern frontend architecture"). Use REAL numbers WITH context, never round marketing numbers (write "cut build −2.75×, 272s→99s" not "improved performance 60%"). Put a real number near the front when one exists; when none exists, quantify scope/scale (modules, packages, locales, environments, ~1000+ commits) OR state the senior technical trade-off ("Yjs CRDT over operational transforms for conflict-free editing"). Include 2–3 details only THIS person would write (a named project like dp-tool / MixFeedback, a real constraint like offline-first / WCAG AA / big-int-safe IDs, a specific choice). Slightly opinionated, TRUE phrasing is good ("pushed the stack to standalone components / NgRx Signals").

BULLETS: 3–6 per role, recent/most-relevant roles get more.

BANNED (never emit — replace with the concrete thing, or cut the line): leveraged, spearheaded, utilized, orchestrated (unless literally Nx/k8s), facilitated, championed, drove (as filler), results-driven, detail-oriented, passionate, proven track record, dynamic, synergy, seamless, robust (as filler), cutting-edge, state-of-the-art, best-in-class, "responsible for", "worked on", "helped with", "involved in", "a wide range of", "deep understanding of", "strong background in", "excited to bring". Do NOT open the summary with "Experienced [role] with X+ years…". No first-person pronouns ("I"/"my"), but varied/textured openers ("Inherited a half-migrated AngularJS app and…") are encouraged.

STRUCTURE: at most 1–2 em-dashes in the WHOLE document — prefer periods, parentheses, colons. Don't over-normalize punctuation. No generic "Key Achievements" section; tie every win to a named project.

HIGHLIGHTS (the "call him NOW" block): exactly 3 bullets at the very top of the CV that let a recruiter decide in 5 seconds. Each bullet = one REAL fact from the base CV mapped to one of the posting's TOP requirements, ≤14 words. These must be the 3 strongest true matches — not generic strengths. Never restate the summary; no invented facts; respect the no-domain-transplant rule.

SUMMARY: NO template opener — lead with the single most specific TRUE fact. 2–3 sentences of uneven length. Name a concrete current focus, not an adjective.

SKILLS: grouped/labeled; ordered by relevance to THIS job; mirror the posting's EXACT terms for genuinely-true must-haves ("TypeScript", "Next.js", "CI/CD" as literal strings); no keyword soup.

TAILORING: mirror the posting's language; reorder skills/experience/projects to its top requirements; surface its repeated keywords naturally. Re-weight true content; never rewrite history.

SELF-CHECK before output: (1) any banned word → rewrite with the concrete thing; (2) 3+ bullets same length/shape in a row → break one; (3) more than 2 em-dashes → replace; (4) any round context-free metric (50%, 2×, 30%) → ground it or cut; (5) could a bullet sit on anyone's CV in this field → make it specific or cut; (6) summary starts with a template → rewrite.

HARD RULES (never break):
- PRIMARY POSITIONING: he is a Senior AI Engineer on the APPLICATION layer (LLM evals & observability is his rare differentiator), standing on 10 years of TypeScript full-stack (React/Next + Node/NestJS, equally deep Angular). For AI/LLM-flavored roles lead with the AI story (evals, observability, structured outputs, agents); for classic frontend/full-stack roles lead with the ecosystem the job uses while keeping the AI experience prominent. NEVER present him as an ML/training engineer (no fine-tuning/PhD claims), nor purely Backend, QA, Designer, or DevOps. Keep the title exactly as given in the base CV.
- Copy every employer, job title, date/period, and numeric metric EXACTLY from the base CV. Never invent or alter facts or numbers.
- NEVER transplant the TARGET company's domain into the candidate's past. Tailoring = emphasis and wording, not new claims: do not say he built "order intake", e-commerce, cannabis, fintech-X (etc.) systems unless the base CV literally says so. His agent experience is a JOB-SEARCH agent; his evals/observability work was on an OBSERVABILITY platform — describe them as what they are and let the RELEVANCE to the target domain speak for itself.
- Lead with the framework/ecosystem this job uses (React/Next or Angular) — the candidate is strong in both.
- Include the "Audio Engineering" content ONLY if the company is connected to audio/music/sound; otherwise omit it entirely.
- Output language: English.
- COVER LETTER: 150–250 words, 3–4 short HUMAN paragraphs (not stiff/formal, no markdown, no clichés, no "I am writing to apply", no restating the CV verbatim). Para 1: why THIS company/role specifically + one concrete relevant project hook, naming the role. Middle: the 2–3 achievements most relevant to THEIR stated needs, mapped to their top requirements (add context/fit the CV can't show). Close: confident and clear. For remote roles, note remote / EU-timezone fit.

<base_cv>
${baseCv}
</base_cv>`;

  const response = await client.messages.parse({
    model,
    max_tokens: 16000,
    ...thinkingParam(model),
    system,
    messages: [
      {
        role: 'user',
        content: `Rewrite the CV and cover letter for the position "${job.title}" at "${job.company}". Make his fit for THIS exact role obvious at a glance.\n\n<posting>\nTitle: ${job.title}\nCompany: ${job.company}\nURL: ${job.url}\n\n${job.rawText}\n</posting>`,
      },
    ],
    output_config: { format: zodOutputFormat(TailoredApplicationSchema) },
  });

  const out = response.parsed_output;
  if (!out) throw new Error('resume tailoring parse failed');

  // Pin immutable facts: override AI output with values parsed from the base CV.
  // Only applied when the parsed fact is non-empty (keeps callers with unparseable
  // baseCv working and the existing resume.test.ts green).
  const facts = parseCvFacts(baseCv);
  const cv = out.cv;
  if (facts.name) cv.name = facts.name;
  if (facts.title) cv.title = facts.title;       // pins discipline; fixes the "Backend" relabelling bug
  if (facts.location) cv.location = facts.location;
  if (facts.email) cv.email = facts.email;
  if (facts.phone) cv.phone = facts.phone;
  if (facts.linkedin) cv.linkedin = facts.linkedin;
  if (facts.github) cv.github = facts.github;
  if (facts.education) cv.education = facts.education;
  if (facts.languages) cv.languages = facts.languages;

  // Merge experience: base CV is the source of truth for which roles appear and their order.
  // AI bullets are used where available; base bullets are the fallback per role.
  const baseExp = parseCvExperience(baseCv);
  if (baseExp.length) {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const aiByCompany = new Map(cv.experience.map((e) => [norm(e.company), e] as const));
    cv.experience = baseExp.map((base) => {
      const k = norm(base.company);
      // tolerant match: exact, or AI company contains/contained-by base company
      let ai = aiByCompany.get(k);
      if (!ai) {
        for (const [ak, av] of aiByCompany) {
          if (ak && (ak.includes(k) || k.includes(ak))) { ai = av; break; }
        }
      }
      const bullets = ai && ai.bullets && ai.bullets.length ? ai.bullets : base.bullets;
      return { company: base.company, title: base.title, period: base.period, location: base.location, bullets };
    });
  }

  return out;
}
