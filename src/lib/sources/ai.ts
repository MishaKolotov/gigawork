import type { JobSource } from '@/lib/jobs/types';
import { fetchAtsCompanies, type AtsCompany } from './music';

// AI / LLM-product companies polled directly via their public ATS boards.
// Slugs curl-verified 2026-07-01. EU/remote-friendly subset + globally-remote
// boards; US-onsite-only companies are intentionally excluded (they'd never
// pass the EU gate and would only burn analysis budget).
// The candidate's primary positioning is Senior AI Engineer (LLM evals &
// observability) — this is his highest-pay track.
export const AI_COMPANIES: AtsCompany[] = [
  // Top tier: EU-remote roles seen live (n8n explicitly lists Poland!)
  { company: 'n8n', ats: 'ashby', slug: 'n8n' },
  { company: 'Langfuse', ats: 'ashby', slug: 'langfuse' },
  { company: 'Linear', ats: 'ashby', slug: 'linear' },
  { company: 'Grafana Labs', ats: 'greenhouse', slug: 'grafanalabs' },
  { company: 'Synthesia', ats: 'ashby', slug: 'synthesia' },
  { company: 'Resend', ats: 'ashby', slug: 'resend' },
  { company: 'Arize AI', ats: 'greenhouse', slug: 'arizeai' },
  { company: 'Cohere', ats: 'ashby', slug: 'cohere' },
  { company: 'Mistral AI', ats: 'lever', slug: 'mistral' },
  { company: 'PostHog', ats: 'ashby', slug: 'posthog' },
  { company: 'Nebius', ats: 'greenhouse', slug: 'nebius' },
  { company: 'Qdrant', ats: 'ashby', slug: 'qdrant.tech' },
  { company: 'Poolside', ats: 'ashby', slug: 'poolside' },
  { company: 'Writer', ats: 'ashby', slug: 'writer' },
  { company: 'tldraw', ats: 'ashby', slug: 'tldraw' },
  { company: 'Elastic', ats: 'greenhouse', slug: 'elastic' },
  // EU companies/offices (surface when they post remote roles)
  { company: 'Lovable', ats: 'ashby', slug: 'lovable' },
  { company: 'Dust', ats: 'ashby', slug: 'dust' },
  { company: 'Granola', ats: 'ashby', slug: 'granola' },
  { company: 'E2B', ats: 'ashby', slug: 'e2b' },
  { company: 'DeepL', ats: 'ashby', slug: 'deepl' },
  { company: 'Aleph Alpha', ats: 'ashby', slug: 'alephalpha' },
  { company: 'Perplexity', ats: 'ashby', slug: 'perplexity' },
  { company: 'Modal', ats: 'ashby', slug: 'modal' },
  { company: 'Together AI', ats: 'greenhouse', slug: 'togetherai' },
  { company: 'Sierra', ats: 'ashby', slug: 'sierra' },
  { company: 'Sentry', ats: 'ashby', slug: 'sentry' },
  { company: 'Datadog', ats: 'greenhouse', slug: 'datadog' },
  { company: 'Weaviate', ats: 'ashby', slug: 'weaviate' },
  { company: 'Notion', ats: 'ashby', slug: 'notion' },
  { company: 'Vercel', ats: 'greenhouse', slug: 'vercel' },
  { company: 'Anthropic', ats: 'greenhouse', slug: 'anthropic' },
  { company: 'OpenAI', ats: 'ashby', slug: 'openai' },
  { company: 'Anysphere (Cursor)', ats: 'ashby', slug: 'cursor' },
  { company: 'LangChain', ats: 'ashby', slug: 'langchain' },
  { company: 'StackBlitz (Bolt)', ats: 'greenhouse', slug: 'stackblitz' },
  // Globally-remote boards
  { company: 'Supabase', ats: 'ashby', slug: 'supabase' },
  { company: 'Railway', ats: 'ashby', slug: 'railway' },
  // Valid-but-currently-empty boards, cheap to keep polling
  { company: 'Clerk', ats: 'ashby', slug: 'clerk' },
  { company: 'Raycast', ats: 'ashby', slug: 'raycast' },
];

export const aiSource: JobSource = {
  name: 'ai',
  fetchJobs: () => fetchAtsCompanies(AI_COMPANIES, 'ai'),
};
