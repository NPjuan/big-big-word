# Daily Learning Hub content sync

Each lesson is a standalone UTF-8 JSON file in `src/data/learningHub/lessons/YYYY/MM/DD.json`, for example `lessons/2026/12/31.json`. The date is the Beijing date of the original lesson. Vite discovers all date files automatically; no manual index or application changes are needed. File names, lesson numbers and word IDs remain stable.

Each file contains one object with `lesson` (continuous integer), `date` (ISO YYYY-MM-DD, matching path), `title` (Chinese topic), `source` (`daily` for all new lessons), and `words` (exactly five distinct headwords within each lesson). Historical lessons 1–12 are marked `historical`; the reconstructed lesson 13 is marked `supplement`.

Each word contains `word`, `pronunciation`, `meaning`, `core`, `body` (plain Markdown instructional content), and `motion` (`mode`, `prompt`, `frames`, `insight`; optional `presentation` is `interactive` or `static`). Interactive scenes require `action` and 2–5 changing frames; static scenes can use 1–5 frames and omit action. Choose the form that teaches meaning best; no forced clicks. For bars, use label strings ending in :0 through :100.

Write readable Markdown, e.g. paragraphs, headings, lists, tables, and emphasis. To create a clear root formula, write each root heading, its meaning paragraph, a standalone `## +` heading, the next root heading, its meaning, and optionally a result line containing →. The renderer groups the formula into a compact diagram. Do not copy source widget placeholders such as "Current value unavailable", raw slider metadata, private conversation URLs, executable HTML or personal data. Retain real teaching text; if a lesson is unavailable, wait rather than inventing it.

Add only complete new chronological date files, never overwrite existing lessons or renumber words. Duplicate headwords across different days are allowed. The app automatically derives the latest lesson, the calendar, total count, and the stable per-lesson progress IDs. Existing localStorage remains unchanged.

Before pushing a newly added file, validate the full date directory and run tests and build:

```sh
node scripts/validate-daily-lessons.mjs
pnpm exec vitest run src/__tests__/learningHubRouting.spec.ts
pnpm run build
```

Routine sync changes only new date JSON files. Create the new file on main via an atomic, non-force commit, verify the contents and Vercel statuses, and check the live site. The separately scheduled ChatGPT lesson remains the sole source of teaching text. No credentials or private chat links are stored in the repo.
