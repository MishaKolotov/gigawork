# CV best-practices (baked into the tailoring prompt)

Cross-checked from recruiter/career sources (2024–2026): Google XYZ method, r/EngineeringResumes tenets, TealHQ, Resume Worded, ATS-formatting guides, recruiter blogs. The generation logic in `src/lib/ai/resume.ts` follows these literally; the PDF renderer (`src/lib/pdf/render.tsx`) is single-column, real-text, ATS-safe by construction.

## Structure & order
- Reverse-chronological, single-column. No sidebars/tables/graphics (ATS-safe).
- Order: Name+contact → Summary → Skills → Experience → Education → Projects.
- Skills above Experience for senior IC (instant stack match).
- Contact line includes remote/timezone + work-authorization (pre-answers a recruiter filter).

## Summary
- 2–4 lines, no first-person, no objective statement.
- Lead with seniority + title + years + domain, then 2–3 signature strengths + one headline outcome, targeted to the exact role.

## Bullets — XYZ formula
- Action verb + what you built/changed + quantified result + (briefly) how/tech. Impact first, task last.
- Real metrics where they exist; otherwise quantify scope/scale OR encode the senior technical decision/trade-off (the senior differentiator). Never fabricate.
- 3–6 bullets/role, ≤2 lines each; recent roles get more. Unique action verb per bullet.

## Quantify
- Prefer %, time, money, scale; show before→after deltas. At least one number per role; honest estimates/ranges OK, never invented.

## Wording
- Strong verbs (Built, Led, Architected, Shipped, Scaled, Migrated, Reduced, Drove, Owned…).
- Kill-list: "responsible for", "worked on", "helped with", "involved in", "team player", "passionate", "results-driven", "self-starter", "detail-oriented", "various", "etc.", "synergy", "guru/ninja/rockstar". Active voice, past tense, no pronouns.

## Skills
- Grouped/labeled categories; ordered by JD relevance; mirror the JD's exact terms; only defensible skills; no bars/ratings.

## Length
- 1–2 pages (≈1 page / 5 yrs); recent 2–3 roles full, older roles taper to 1–2 lines.

## ATS
- Single column, standard headings, system font 10–12pt, consistent dates, text-selectable PDF, mirror JD keywords (literal strings).

## Tailoring
- Mirror the posting's language; reorder skills/experience/projects to its top requirements; surface repeated keywords across summary/skills/experience. Re-weight true content, never rewrite history.

## Cover letter
- 150–250 words, 3–4 short human paragraphs. Para 1: why this company/role + a concrete project hook, name the role. Middle: 2–3 achievements mapped to their needs (context the CV can't show). Confident close. Note remote/timezone fit. No clichés, no "I am writing to apply", no CV restatement.

## Common rejection causes
- Task lists with no impact/numbers; missing senior judgment (trade-offs); buzzword/objective summary; two-column/graphic templates that fail ATS; same scope as a junior (no ownership/mentoring); >2 pages; generic/untailored.
