# Daily Learning Hub content sync

`src/data/learningHub/dailyLessons.json` contains the dated lesson content added after Lesson 13. The site derives its latest lesson, title, count, and interaction from this file. No layout code or existing learning records need to be modified for an ordinary daily update.

Each array entry has `lesson` (integer, next number), `date` (`YYYY-MM-DD`, Beijing date of the lesson), `title` (Chinese topic), and `words` (exactly five distinct words within this lesson). Each word has `word`, `pronunciation`, `meaning`, `core`, `body` (plain Markdown instructional text), and `motion` (`mode`, `prompt`, `frames`, and `insight`; optional `presentation` is either `interactive` or `static`). Interactive scenes require `action` and 2–5 changing frames; static diagrams can use 1–5 frames and omit `action`. Choose whichever form makes the meaning clearest. The site displays static diagrams immediately, without forced clicks. The `bars` mode uses label strings ending in `:0` through `:100` as illustrative units; other modes use plain labels. Repeated vocabulary across different lessons is allowed and retains a separate lesson-scoped progress ID. Motion content is freshly authored for the specific lesson and not a copy of the original interactive widget.

Append only complete lessons, chronologically, once per date; don't rewrite previously assigned lesson numbers or words, change the localStorage key, or copy private conversation URLs or unrelated user data into this public repository. If the full teaching text is unavailable, wait for it rather than inventing a source lesson.

Validate before pushing:

```sh
node scripts/validate-daily-lessons.mjs
pnpm exec vitest run src/__tests__/learningHubRouting.spec.ts
pnpm run build
```

Daily sync is orchestrated by the owner's assistant, separately from the daily ChatGPT English lesson task. The repository does not contain account credentials or require an external LLM API key. A normal content update changes only `dailyLessons.json`. Vercel automatically deploys from `main`.
