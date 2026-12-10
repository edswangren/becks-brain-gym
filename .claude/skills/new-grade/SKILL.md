---
name: new-grade
description: Add the next grade (grade 5 for the 2027–28 school year) to Beck's Brain Gym, keeping grade 4 available as review and keeping Beck's saved progress. Use when Beck moves up a grade or the parent asks for grade 5 content.
when_to_use: "Triggers: 'Beck starts 5th grade', 'add grade 5', 'next school year', summer before a new grade."
argument-hint: "[grade number, default 5]"
---

# Add a grade

Grade: $ARGUMENTS (default 5)

This is a multi-phase project. Run it in plan mode, and settle the design with the parent before writing code.

## Phase 1: research

1. Get the TEKS from 19 TAC §111.7 (Grade 5), https://www.law.cornell.edu/regulations/texas/19-Tex-Admin-Code-SS-111-7. Grade 5 groups roughly as:
   - Number & Operations: 5.2 and 5.3
   - Algebraic Reasoning: 5.4
   - Geometry & Measurement: 5.5–5.8
   - Data Analysis: 5.9
   - Personal Financial Literacy: 5.10

   Confirm every student expectation from the source.
2. Find the readiness standards, the assessed curriculum, and the test format for that year. Texas replaces STAAR with the SST starting in 2027–28, so check the current TEA pages.
3. Get the Leander ISD grade 5 pacing (Amplify Desmos Math goes district-wide in 2027–28; see `docs/curriculum.md`). Ask the parent first; see `/update-pacing`.
4. Read the sibling app's in-progress multi-grade pattern in `../tx-teks-tutoring` (Max's app, grades 6 and 7):
   - `src/data/teks-catalog.ts`: the `Grade` type, `SUPPORTED_GRADES`, `grade` on each strand, `getStrand(grade, id)`, `getStrandsByGrade`, `getGradeForCode`, `parseGrade`
   - `src/templates/registry.ts`: imports from `grade-6/` and `grade-7/`, and `hasTemplatesForGrade`
   - `src/App.tsx`: the `/g/:grade/...` routes, plus `RootRedirect` and `LegacyRedirect` for old un-prefixed bookmarks
   - `src/hooks/useGrade.ts`, `src/utils/grade-storage.ts`, `src/components/GradeSelector.tsx`
   - That work may be uncommitted (`git -C ../tx-teks-tutoring status`). Read it as a reference, don't copy it blindly. It has no `bbg-` prefix, and its strands carry colors that this app keeps in `strand-styles.ts`.
5. Write up findings for the parent: the grade 5 catalog, its pacing, and the proposed structure.

## Phase 2: design (ask, don't assume)

Questions to settle with the parent:

- Does grade 4 stay as a review grade, or get replaced? The default recommendation is to keep it, since 4th-grade gaps show up in 5th.
- Which grade opens by default? The recommendation is the current grade, remembered per device under `storageKey('selected-grade')`, which gives `bbg-selected-grade`.
- Where does the grade switch go (header or Landing), and what does it say (`brand.ts`)?
- Does the "class now" card show only for the current grade? It should, because pacing tracks only Beck's current class.
- Do station names and strand colors stay the same across grades?
- Do `siteName`, `gradeLabel`, and `pacing.eyebrowBeforeYear` change?

Facts that shape the design:

- Saved progress is keyed by TEKS code (`4.3D` vs `5.3D`); the workout log and weak spots by TEKS code and template id (grade 4 ids all start with `4.`). Codes and ids never collide across grades, so the existing `bbg-progress` and `bbg-sessions` data carries over with no migration. Don't change their keys or shape. If a shape change is unavoidable, bump `version` and migrate in `load()`.
- Strand ids 1–5 repeat in every grade. Anything that looks up a strand by id alone (`TopicList`, `strand-styles`, `brand.stations`, the harness's catalog test) needs the grade too.
- Old links like `#/practice/4.2A` must keep working. Redirect them to `#/g/4/practice/4.2A`, taking the grade from the code prefix.
- `pacing.ts` only describes Beck's current grade. Replace its data for the new year rather than keeping two calendars.

## Phase 3: implement

1. Catalog: add `Grade`, add `grade` to strands, add the grade 5 strands, and add helpers. Keep the grade 4 data unchanged.
2. Templates: move `src/templates/strand-*` to `src/templates/grade-4/strand-*` with `git mv`, fix the imports, and create `grade-5/strand-*/teks-5.X.ts` files that export `teks5XTemplates`. Wire them in `registry.ts`. Update the template rule's `paths:` globs in `.claude/rules/templates.md` if needed (they use `src/templates/**`, so they still match).
3. Routes: `/g/:grade/...`, `RootRedirect`, and `LegacyRedirect`, still under `createHashRouter`.
4. UI: a grade switch, grade-aware Landing, TopicList, WeakSpots, and SessionHistory, with all copy in `brand.ts`.
5. Pacing: replace the data via `/update-pacing` (section B) for the new grade.
6. Content: write templates per `/add-templates`, starting with readiness standards and the first modules in the pacing calendar. Every code needs an easy template before it shows as ready.
7. Docs: update `docs/curriculum.md` (grade 5 sections), `README.md` (coverage table), and `CLAUDE.md` wherever it says "Grade 4" or `strand-N/teks-4.X.ts`.

## Phase 4: test

- Generalize `src/__tests__/templates.test.ts`. The "five Grade 4 strands" catalog test becomes per grade. The rest of the harness already loops over every registered template.
- Add unit tests for grade parsing, redirects (grade from the code prefix), and the stored-grade fallback.
- E2E: update the route paths in `e2e/`. Add flows for switching grades, an old bookmark redirect, and grade 4 progress still showing after the upgrade (seed `bbg-progress` in localStorage before load).
- `npm test`, `npm run lint`, `npm run build`, and `npm run e2e` all pass. Then use `/deploy` when the parent asks.
