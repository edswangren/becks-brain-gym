# Beck's Brain Gym

4th-grade Texas TEKS math practice for Beckham ("Beck") at River Place Elementary (Leander ISD). Sibling of Max's app in `../tx-teks-tutoring`.

The repo is public. The only personal details allowed in code, copy, commits, or docs are the ones already approved: first name and nickname (Beckham, Beck), school (River Place Elementary, Leander ISD), mascot (Titans), and colors (navy and silver). No last name, teacher names, photos, addresses, real scores, or other details the parent mentions in chat.

## Commands

```bash
npm run dev                                   # http://localhost:5173/becks-brain-gym/ (base path required)
npm test                                      # all unit tests (vitest run), a few seconds
npx vitest run src/__tests__/pacing.test.ts   # one file
npx vitest run -t "4.7"                       # tests whose name contains 4.7
npm run lint                                  # eslint
npm run build                                 # tsc -b && vite build -> dist/ (also the typecheck)
npm run preview                               # serve dist/ at http://localhost:4173/becks-brain-gym/
npm run e2e                                   # Playwright, both projects (desktop Chromium, iPhone WebKit), about 1.5 min
npm run e2e -- e2e/landing.spec.ts --project=desktop-chromium   # one spec, one browser
npm run e2e:headed                            # watch it run; e2e:ui and e2e:report also exist
npx playwright install chromium webkit        # once per machine, if browsers are missing
```

## Learning model

Same as Max's app: each TEKS student expectation (e.g. 4.3D) has randomized problem templates at three difficulties (kid-facing: Warm-Up, Workout, Beast Mode; easy is the default). A set is 10 reps. Progress, the workout log, and weak spots (per code, by error rate) live in localStorage. Any topic prints as a worksheet with an answer key (`#/print/4.3D?d=easy&n=20`). On top of that, the "class now" card and topic badges follow the Leander ISD pacing (Amplify Desmos Math Texas units, estimated dates) so Beck can warm up on what his class is doing.

Beck is behind, so "Core Strength" (`#/core`) quietly rebuilds 17 Grade 3 skills ("Core" moves, Warm-Up and Workout only) that feed the Grade 4 readiness standards. Warm-Up sets on a Grade 4 code open with 1–3 stretch reps from the core moves under it, and the finish screen's "Next move" climbs core → Grade 4 Warm-Up → Workout → Beast Mode, or drops back to the weakest core move. Details: `docs/curriculum.md`.

Beck likes collecting, so the Trophy Case turns sets into medals (per code and level), Core badges, effort trophies (showing up, not accuracy; nothing can be lost), and station "Champ" trophies. The finish screen shows what a set just unlocked.

## Where to change things

- Kid-facing copy: `src/config/brand.ts` only. Components read strings from `brand`, including the pacing card copy and per-module blurbs.
- Colors: CSS tokens in `:root` of `src/index.css`; Tailwind utilities come from them (`bg-brand-primary`, `text-strand-3-ink`). Strand classes are mapped in `src/config/strand-styles.ts`.
- Mascot: Volt, an original comic-book kid hero, `src/components/Mascot.tsx`, colored by `--mascot-*` tokens. `public/favicon.svg` is a hand-copied head with hardcoded colors; update both together.
- Templates: `src/templates/strand-N/teks-4.X.ts`, each exporting `teks4XTemplates`, all wired in `src/templates/registry.ts`. Figures come from `src/utils/svg*.ts`.
- Catalog: `src/data/teks-catalog.ts` (`readiness: true` marks the "★ Big lift" standards). Pacing calendar: `src/data/pacing.ts`.
- Core skills: `src/data/core-skills.ts` (codes, titles, and the Grade 4 codes each `powers`); templates in `src/templates/core/`, wired in the same registry. Stretch reps: `src/data/stretch.ts`. Next move: `src/data/next-step.ts`.
- Trophy Case (`#/trophies`): rules in `src/data/trophies.ts` (pure; derived from the workout log), copy in `brand.trophies`, art in `src/components/TrophyIcon.tsx`. Medals: 8+ on a set; bronze/silver/gold = Warm-Up/Workout/Beast Mode, one slot per level a code has templates for. `bbg-trophies` stores only the ids Beck has seen (for "New!" tags and the tab dot), so changing a rule re-derives everything and never strips history, but renaming a trophy id re-marks it new.
- Curriculum facts (TEKS source, readiness standards, core skills, STAAR item formats and reference sheet, where the pacing dates came from): `docs/curriculum.md`. Read it before writing problems or changing pacing.

## Gotchas

- localStorage: every key goes through `storageKey()` and gets the `bbg-` prefix (`bbg-progress`, `bbg-sessions`). Renaming a key, changing the prefix, or changing a stored shape without a migration in the store's `load()` wipes Beck's progress. The stores carry `version: 1`; bump it and migrate. Progress and weak spots are keyed by code (Grade 4 or core), so renaming one orphans history.
- Weak spots hold codes, not template ids. Despite its name, `Mistake.templateId` stores the missed rep's code; `getWeakSpots` counts `session.reps` per code and falls back to `mistakes` for older sessions. Stretch reps are recorded under their core code (`recordReps`, `reps`), not the set's code.
- Core codes (3.x) use strand `CORE_STRAND_ID` (0) and must never be shown to Beck as "3.x" or called "3rd grade", "Grade 3", or "review". The UI shows a "Core" chip instead (`brand.core.chip`).
- Dates: everything in `pacing.ts` is a pure function of a `today: Date` argument and compares local `YYYY-MM-DD` strings. Never read the clock there. Components read it once (`useState(() => new Date())`) and pass it down. Unit tests build fixed dates (`new Date(2026, 11, 9, 12)`); E2E pins the browser clock with Playwright's `page.clock`. `pacing.test.ts` hardcodes the current school year's dates, so it changes with the calendar.
- GitHub Pages: the site lives under `/becks-brain-gym/`, so `vite.config.ts` has `base: '/becks-brain-gym/'`; it must match the repo name. The app uses `createHashRouter` on purpose. Pages has no SPA fallback, so `BrowserRouter` deep links would 404. Links use router paths (`/practice/4.2A`); never hardcode the base path.
- Tailwind v4 only sees literal class names. Build them from a lookup like `strand-styles.ts`, not `` `bg-strand-${id}` ``.
- `npm run build` runs `tsc -b` with `noUnusedLocals`; an unused import fails the build (and CI) even when tests pass.
- Unit tests are only `src/**/*.test.{ts,tsx}` (the `test.include` in `vite.config.ts`). Playwright specs live in `e2e/`. E2E builds its own bundle with `--mode test` into `dist-e2e/` and serves it on port 4317 (`E2E_PORT=4337 npm run e2e` if another session holds it). In that mode only, `PracticeSession` exposes the answer as `data-test-*` attributes, deals templates round-robin instead of at random, and skips stretch reps when a spec calls `noStretch(page)` (e2e/fixtures.ts). Keep all three behind `import.meta.env.MODE === 'test'`.

## Testing

- `src/__tests__/templates.test.ts` covers every registered template on its own: 50 generations each, the correct answer passes `checkAnswer`, the multiple-choice contract, well-formed SVG, `strand`/`teksCode` matching the catalog, and an easy template for every code. New templates need no harness edits. Put template-specific checks in a `teks-*.test.ts` file.
- `e2e/practice-all.spec.ts` plays every registered template once, on the phone project only: figures fit, no sideways scroll, no leaked text, and the right answer is accepted. It also covers new templates automatically. Its known-issues list holds template ids the content work still owes fixes; remove an entry when you fix that template.
- Playwright projects: `desktop-chromium` and `mobile-webkit` (iPhone 13). Everything except `practice-all` and `tap-targets` (phone only) runs on both; keyboard tests are desktop only.
- Before pushing, all four pass: `npm test`, `npm run lint`, `npm run build`, `npm run e2e`.
- CI (`.github/workflows/deploy.yml`) runs `npm ci`, `npx vitest run`, and `npm run build` on every push to `main`. A failure blocks the deploy. E2E runs only locally.
- Check UI changes yourself in a browser at phone width (375px) and desktop. Don't ask the parent to verify.

## Workflow

- The parent's flow is implement, then test (unit and E2E), then push. Never push untested work.
- Pushing to `main` deploys to https://edswangren.github.io/becks-brain-gym/, which Beck uses. Use `/deploy` for it.

## Skills and rules

- `/add-templates`: add or fix templates for a TEKS code, with a sample-dump review.
- `/update-pacing`: new school year, or Beck's class is ahead of or behind the calendar.
- `/deploy`: verify, commit, push, and check the deploy. Run it only when asked.
- `/new-grade`: add grade 5 next year.
- `.claude/rules/templates.md` loads for `src/templates/**` and `src/utils/**`. `.claude/rules/ui-and-copy.md` loads for components, config, and `index.css`.

<!-- Maintainer: keep this file under ~100 lines. Facts readable from the code don't belong here; put procedures in skills and file-specific rules in .claude/rules/. -->
