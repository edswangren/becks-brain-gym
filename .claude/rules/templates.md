---
paths:
  - "src/templates/**"
  - "src/utils/**"
---

# Problem templates and figure helpers

`src/templates/types.ts` defines the contract. `docs/curriculum.md` has the readiness standards, STAAR item formats, and the reference sheet; match the real test's style.

## What the harness enforces (`src/__tests__/templates.test.ts`)

Fix the template, never the harness.

- `teksCode` exists in `src/data/teks-catalog.ts`, and `strand` equals that code's strand id (4.2–4.4 → 1, 4.5 → 2, 4.6–4.8 → 3, 4.9 → 4, 4.10 → 5). Core codes are the exception (below).
- Every code with templates has at least one `easy` template. Easy is the default level.
- Ids are unique across the app. Progress and weak spots are keyed by code, not id, but don't rename shipped ids or codes anyway.

## Core skills (Grade 3 foundations)

- Codes and the Grade 4 codes each one `powers` are in `src/data/core-skills.ts`; sources in `docs/curriculum.md`.
- Templates live in `src/templates/core/` (grouped by topic: `number.ts`, `multiply.ts`, `fractions.ts`, `measure-data.ts`) and use `strand: CORE_STRAND_ID` (0).
- Easy and medium only; no `hard`. Each core skill needs at least 2 easy and 1 medium template (the "Core skills catalog" block in the harness checks this). Easy ones also serve as stretch reps at the start of Grade 4 Warm-Up sets, so they must stand alone.
- Wording: write them like any other rep. Never say "3rd grade", "Grade 3", "review", "last year", or show a 3.x code in any text.
- Every generated problem's `answerFormat` equals the template's `answerFormat`. Use the file's factory (`tpl(...)`, `T(...)`, `makeTemplate(...)`), which stamps it.
- 50 generations each: no `NaN`, `undefined`, `null`, `Infinity`, or `[object Object]` in any text; `correctAnswer` and every `acceptableAnswers` entry pass `checkAnswer`; any `figureSvg` is well-formed XML.

## Answers

- Pick the format that matches what Beck would type: `integer`, `decimal`, `fraction` (accepts `3/4`, `1 3/4`, `7/4`, and equal values), `money` (accepts `$12.50` or `12.5`), `multiple-choice`, `expression`, `inequality`, `coordinate`. The input hint for each format is in `brand.answerFormatHints`.
- `fraction` accepts any equal value. If the question asks for simplest form or a specific denominator, use `multiple-choice` or say "Write the fraction with denominator 100". Don't rely on the validator to reject equivalent forms.
- `acceptableAnswers` holds exact alternate spellings (case- and space-insensitive), e.g. `45/360` when the answer is `1/8`. Never add a value a distractor also has.
- Format numbers the way the test does: commas in whole numbers of 1,000 or more, money as `$12.05`. Use the formatting helpers (`fmtNum`, `withCommas`, `fmtMoney`, `formatMoney`).

## Multiple choice (`choices`)

- 3 or 4 options in most cases (the harness allows 2 to 5), shuffled, unique ignoring case and spaces. `correctAnswer` is the correct option's exact text, not a letter.
- Don't list the options in `questionText`; the UI renders `choices` as buttons A–D.
- Use the file's builder: `multipleChoice` (strand3-helpers, place-value), `mcProblem` (computation-helpers), `makeChoices` (fraction-helpers), `panelChoice` for lettered figure panels. They throw on duplicates.
- Distractors model real mistakes, the way STAAR's do: added instead of multiplied, perimeter for area, off by one place value, misread scale, remainder ignored, numerator and denominator swapped. No random filler numbers. `pickDistractors(correct, candidates, n, valid)` takes candidates in order and drops collisions.

## Text and reading level

- Reading level is about 3rd to 4th grade. Short sentences, one question per stem, and the question last. The stem renders at 2xl bold on a phone, so keep it to two or three short sentences.
- Plain text with Unicode `×`, `÷`, `−`, `°`. Templates don't use `questionLatex`. If set, it replaces `questionText` entirely.
- Names: use the file's list (`KID_NAMES`, `NAMES`, `kid()`). Beck and Volt may appear; no other real people.
- Contexts an Austin-area 4th grader knows: school, sports, bake sales, field trips, pets, allowance. Keep prices and quantities realistic.

## `hint` and `checkWork`

- `hint` is a nudge toward the method ("A full turn is 360°. How many degrees is one part?"). It never states the answer or the final number.
- `checkWork` is the worked solution shown after answering. It's short, shows the actual numbers, and ends at the answer.
- Both are written to Beck in second person or plain imperatives. No "simply" or "obviously".

## Figures (`figureSvg`)

- Build them with the `src/utils/svg*.ts` builders. Add a new builder only when none fits, and put a test for it in `src/__tests__/svg*.test.ts`.
- No answer leaks. The figure, its `aria-label`, and any label in it can't show the value being asked for. Pass `ariaLabel` when the default would reveal it. Never add a `<title>`; browsers show it as a tooltip.
- Lines and text use `currentColor`; fills use `var(--figure-fill, ...)`. No hardcoded theme colors, since figures also print in black and white.
- Builders throw `RangeError` on bad input (`figAssert`, `check`, `assert`) so template bugs fail tests. Escape text with `escapeXml` or `escXml`.
- Keep figures 360px wide or less, with text at 12px or more, so they're readable on a phone.

## Randomness

- Generators run thousands of times in tests. Loops that retry a random draw (`for (;;)`, `retry()`) must be able to succeed on most draws. Prefer constructing valid values directly.
- Don't let easy problems collapse into a handful of repeats, and don't let a "hard" variant sometimes come out trivially easy.
- Each strand file has its own helper module (`place-value.ts`, `fraction-helpers.ts`, `computation-helpers.ts`, `strand3-helpers.ts`). Reuse the one your file already imports rather than adding another copy of `pick` or `shuffle`.
