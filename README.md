# GigaWork — AI Job-Search Agent (Telegram)

A personal, self-hosted job-search agent. It polls job boards and company ATS feeds around the clock, scores every posting against **your** profile with an LLM, sends the good ones to your Telegram as scored cards — and, on a button press, generates a **tailored CV + cover letter as PDFs** for that exact vacancy, built from a fact-pinned corpus of your real career history.

Built with Next.js + Vercel (serverless), Neon Postgres + Drizzle, the Anthropic API (structured outputs), and the Telegram Bot API. Developed largely by orchestrating coding agents with TDD (85+ tests).

## What it does

```
cron (every 15 min)
  → fetch 9 sources in parallel  (Polish boards, worldwide remote boards,
    HN "Who is hiring", music-company ATS boards, AI-company ATS boards)
  → cheap keyword prefilter (stack match, seniority, remote)
  → dedupe (Postgres unique keys, cross-board company+title normalization)
  → LLM analysis per new job (structured output):
      summary · match_score · vibe_score · red_flags · region-eligibility gate
  → Telegram cards with score badges (🔥 tiers, 🚨 DREAM MATCH)
      buttons: ✍️ tailored CV+cover-letter PDFs · ✅ applied · 👎 hide company
  → /stats: your application funnel
```

### The CV tailoring is the interesting part

- A hand-maintained `cv-base.md` is the **single source of truth**: employers, dates, titles, metrics.
- The LLM rewrites summary/bullets per job following recruiter best-practices (XYZ bullets, kill-list of clichés, human-voice rules — see `docs/`).
- **Anti-fabrication guardrails in code:** identity/contacts/education are parsed from the base and pinned over the LLM output; the work-history list, order and dates come from the base (the model can only re-word bullets); a no-domain-transplant rule prevents the model from claiming the target company's domain as your experience.
- Output: single-column ATS-safe PDF (`@react-pdf/renderer`), with a "fit highlights" block on top.

### Sources (all public endpoints, no scraping hacks)

justjoin.it · nofluffjobs · RemoteOK · WeWorkRemotely (RSS) · Remotive · Himalayas · Hacker News "Who is hiring" (Algolia) · ~18 music/audio companies + ~40 AI companies polled directly via their Greenhouse/Lever/Ashby job-board APIs (curl-verified slugs in `src/lib/sources/music.ts` / `ai.ts` — edit the lists to target the companies **you** care about).

## Setup

See **[SETUP.md](SETUP.md)**. Short version: create a Telegram bot (BotFather), a free Neon Postgres, an Anthropic API key; copy `profile.example.md` → `profile.md` and `cv-base.example.md` → `cv-base.md` and fill them in; deploy to Vercel; register the webhook; point a cron pinger at `/api/cron/fetch`.

> ⚠️ Your `profile.md` / `cv-base.md` contain personal data. Keep your instance in a **private** repo/copy — don't push them to a public fork.

## Stack

Next.js 16 (App Router, serverless on Vercel) · TypeScript · Neon Postgres + Drizzle ORM · Anthropic API (`messages.parse`, structured outputs, Haiku by default — ~$3–5/mo) · Telegram Bot API · `@react-pdf/renderer` · Vitest (85+ tests, fixture-driven fetchers).

## License

MIT
