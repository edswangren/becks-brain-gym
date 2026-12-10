---
name: update-pacing
description: Update the class pacing calendar (src/data/pacing.ts and docs/curriculum.md) so the app's "This week in class" card and topic badges match what Beck's class is actually doing. Use for a new school year, or when the parent says the class is ahead of, behind, or different from the calendar.
when_to_use: "Triggers: 'new school year', 'Beck's class is on fractions now', 'they skipped/finished module X', 'the app says the wrong unit', 'update the calendar', July or August setup."
argument-hint: "[what the class is doing now, or 'new year 2027-28']"
---

# Update pacing

Input: $ARGUMENTS

`src/data/pacing.ts` drives the Landing "class now" card (current module, quick-start buttons, "Up next") and the "In class now" and "Coming up" badges on topic rows. The rules for picking the current module are in the comment at the top of `pacing.ts`; read them first. `docs/curriculum.md` is the human-readable copy of the same table, plus where the dates came from. Keep the two in sync.

## Get the facts from the parent first

The district pacing guide is behind a login, so the parent is the best source. Ask before searching the web:

- What is the class working on right now? A homework topic, a module number, or a photo description is enough.
- About when did it start, and is anything known about what's next?
- For a new year: the first and last days, the break dates, and any teacher newsletter dates.

One quick search for the public Leander ISD academic calendar (https://www.leanderisd.org/calendar) is fine for first and last days and breaks. Don't launch a broad research effort. Don't put teacher names or other private details in the repo; "per class newsletter" is enough as a source note.

## A. The class is ahead or behind (same school year)

Goal: on today's date (and the next few weeks), `getCurrentModule(today)` returns the module the class is really in.

1. Map what the parent described to a module by its TEKS (the `teks` list on each module in `pacing.ts`).
2. Edit dates in `pacingModules`:
   - Set the current module's `start` on or before today and its `end` at the parent's best guess. If there's no guess, keep the module's original length.
   - Shift every later module by the same number of days, keeping their lengths. Use the parent's dates where known.
   - Neighbors may share one boundary day; on that day the newer module wins. Don't create overlaps longer than that.
   - The array must stay in chronological order. `getNextModule` is simply the next array entry. If the teacher reorders modules, reorder the array but keep each module's `id`, since the blurbs in `brand.pacing.moduleBlurbs` are keyed by id.
   - Every module must sit inside `schoolYear.firstDay`..`lastDay`. A break inside a module is fine.
3. Add a pacing test that pins today: `expect(cur(d(Y, M, D))).toBe(<module id>)` in `src/__tests__/pacing.test.ts`. Fix any existing date cases the shift broke by updating their expected values. Don't delete the rule coverage: shared day, break, gap, before year, after year.
4. In the `docs/curriculum.md` table, update the dates and add one line under it: `Adjusted YYYY-MM-DD: class started <topic> around <date> (per parent).`

## B. New school year

Beck moves up a grade each year. If the new year is a new grade (grade 5 in 2027–28), do `/new-grade` first; it creates the new catalog and pacing. Then use this section to fill in the dates.

1. In `docs/curriculum.md`, update the "Researched" date and the re-verify note. Texas replaces STAAR with the SST starting in 2027–28, so check the test format section too. Then fill in the pacing table and the calendar list.
2. In `src/data/pacing.ts`:
   - Set `schoolYear` (`label`, `firstDay`, `lastDay`, `breaks`). A new kind of break means extending the `BreakId` union and adding its copy in `brand.pacing.eyebrowBreak`.
   - Set `pacingModules` (`id`, official `title`, kid-friendly `kidTitle`, `start`, `end`, and `teks` written with `teks('4.6A–D', ...)` range notation).
   - Update the header comment's year and examples.
3. In `src/config/brand.ts`, set `pacing.moduleBlurbs` (one short kid line per module id) and `pacing.eyebrowBeforeYear`.
4. Rewrite the date-based cases in `src/__tests__/pacing.test.ts` for the new calendar. Keep one test per rule: a mid-module day, each shared boundary day, first and last module days, each break, the gap between modules, before the first day, after the last module (it stays current), after the last day (null), and the ending-soon window. Update the hardcoded `firstDay`, `lastDay`, and module TEKS assertions.
5. `e2e/landing.spec.ts` pins dates from the old calendar with `page.clock.setFixedTime(...)` and expects specific modules and badges. Move those dates into the new year.

## Verify

```bash
npx vitest run src/__tests__/pacing.test.ts
npm test && npm run lint && npm run build
npm run e2e -- e2e/landing.spec.ts
```

Then check it in the browser. `npm run dev` uses the real clock, so today's Landing card should show the module the parent described, and topic rows should show the badges. For other dates, add a case to `e2e/landing.spec.ts`, which pins the clock with Playwright's `page.clock`, or temporarily pass a fixed `today` in `Landing.tsx` and revert it afterward.

Report to the parent: the module the app now shows for today, what comes next and about when, and the source of each date. Ship with `/deploy` when asked.
