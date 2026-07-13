# Candidate Profile — <Your Name>

Single source of truth for the bot: fed into every AI call (job scoring, cover letters, CV tailoring). Written in English because target vacancies and cover letters are in English. Copy to `profile.md`, fill in, and keep it updated.

## Basics

- <Your title, e.g. Senior Backend Engineer (Go/Python)> — ~N years of experience.
- Based in <city, country>.
- Languages: English — <level>; <other languages>.
- Available from <date>.

## Hard constraints (non-negotiable — used as filters, not just scores)

- **Remote** required / hybrid OK in <city> — edit to your reality.
- **Contract (B2B) preferred / employment OK** — edit; this affects scoring notes, not the hard filter.
- **Must be workable from <your region>.** Roles restricted to other regions (e.g. US-only with US work authorization) are dropped by the eu/region gate — edit the `eu_status` description in `src/lib/ai/analyze.ts` to match your region.

## Preferences (affect vibe score, within the constraints above)

- Domains you love (get a vibe bonus): <e.g. dev-tools, fintech, gaming>.
- OPTIONAL dream-domain override: see the audio/music override example in `src/lib/ai/analyze.ts` (`vibe_score` description) — replace with your own dream domain or remove.
- Company types: <startups / enterprise / both>.

Target compensation: <range + currency + form (B2B rate / annual)>. Below <floor> — not interesting.

## Commercial experience (recent first)

- **<Company>** (<dates>): <role> — <stack, 2–3 lines of what you did>.
- **<Company>** (<dates>): ...

## Stack

- **Primary:** <languages, frameworks>
- **Also:** <secondary stack>
- **Testing / infra / extras:** <...>

## Pet projects (proof of skills)

- **<Project>** — <one line: what it is, stack>.

## Positioning notes (for cover letters / CV tailoring)

- Position as <how you want to be presented>.
- Lead with <your strongest selling points>.
- Cover letter tone: <warm/direct/formal>.
