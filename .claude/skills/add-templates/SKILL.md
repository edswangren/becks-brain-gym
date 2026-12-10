---
name: add-templates
description: Add, fix, or improve randomized problem templates for a Grade 4 TEKS code (e.g. 4.3D), then review real generated samples before calling it done. Use when Beck needs more practice on a topic, a problem is wrong or confusing, a parent reports a bad question, or a TEKS code has thin coverage.
when_to_use: "Triggers: 'add problems for 4.x', 'this question is wrong', 'make 4.x harder/easier', 'more variety in fractions', a screenshot of a bad problem."
argument-hint: "[TEKS code, e.g. 4.3D] [what to add or fix]"
---

# Add or fix problem templates

Target: $ARGUMENTS

The authoring rules are in `.claude/rules/templates.md`, which loads when you open a template file. Follow them. This skill is the procedure.

## 1. Understand the target

1. Look up the code in `src/data/teks-catalog.ts` for its title, its description, and its strand id.
2. Check `docs/curriculum.md`: is it a readiness standard, which STAAR item types apply, and what is on the reference sheet. Readiness standards get at least 2 templates per difficulty. Others get at least 1.
3. Open the file: `src/templates/strand-N/teks-4.X.ts`. 4.2–4.4 are in strand-1, 4.5 in strand-2, 4.6–4.8 in strand-3, 4.9 in strand-4, and 4.10 in strand-5. Read the existing templates for the code and the export array at the bottom. Note which factory the file uses (`tpl`, `T`, `makeTemplate`) and which helper module it imports.
4. Dump current samples (step 4 command) to see what exists before changing it.
5. For a reported bad problem, find the generator from the template title or the question wording (`grep -n "some phrase" src/templates -r`). Reproduce it with the dump before fixing it.

## 2. Write or change the generator

- Write one generator function per variant, returning the file's problem shape. Construct valid numbers directly; don't loop until lucky.
- Difficulty ladder:
  - Easy: one step, friendly numbers, a figure when it helps.
  - Medium: the grade-level form STAAR uses.
  - Hard: two steps, a multi-step word problem, or a STAAR-style item (a figure plus choices whose distractors model mistakes).
- For multiple choice, build the distractors from named mistakes (see the rules file) and use the file's MC builder.
- Add a figure only with an existing `src/utils/svg*.ts` builder unless none fits. A new builder needs a test in `src/__tests__/svg*.test.ts`.
- Register it in the file's exported array with a new, unique, descriptive id. Never rename or reuse a shipped id: weak spots are stored by id.
- New template files only: import and spread the array in `src/templates/registry.ts`. Existing files are already wired.

## 3. Tests

```bash
npx vitest run src/__tests__/templates.test.ts   # harness: runs every template automatically
npx vitest run -t "4.3"                           # everything mentioning the code
```

- The harness needs no edits. If it fails, fix the template.
- When the math has an edge case the harness can't see, add checks to the matching `src/__tests__/teks-*.test.ts` file (or a new one). Examples: an answer that must be a whole number, a remainder that must be nonzero, distractors that must differ from the answer by a place value. Generate 100 or more times in a loop and assert on the values, as `teks-4.4-4.5.test.ts` does.

## 4. Sample-dump review (required)

Tests prove the answers are self-consistent, not that the problems are good. Read real output:

```bash
D=$(mktemp -d) && sed "s|'../../../src/|'$PWD/src/|" .claude/skills/add-templates/dump-samples.ts > "$D/dump.test.ts" \
  && TEKS=4.3D N=8 npx vitest run --root "$D"
# then read $TMPDIR/bbg-samples-4.3D.txt (or set OUT=/path/file.txt)
```

Read every sample and check each item:

- [ ] The answer is mathematically right. Work at least three by hand, including one hard one.
- [ ] Each stem reads clearly to a 9-year-old, asks one question, and ends with the question.
- [ ] Multiple choice: each distractor is a plausible mistake, none is also correct, and the stem doesn't list the options.
- [ ] The hint nudges toward the method and never contains the answer.
- [ ] `checkWork` shows the real numbers and ends at the answer.
- [ ] The figure's text and `aria-label` don't give away the answer.
- [ ] There's enough variety: 8 samples aren't near-duplicates, and easy is really easier than hard.
- [ ] Numbers are formatted right: commas at 1,000 or more, `$` amounts with cents, `°` on angles.
- [ ] The context is realistic (prices, counts, times), and names come from the file's list.

## 5. See it in the app

Figures and long stems need a visual check on a phone-sized screen.

```bash
npm run e2e -- e2e/practice-all.spec.ts -g "4.3D"   # each template once at every level, on the phone: figures fit, no overflow, answers accepted
```

Values are random and each template plays once per run, so run it two or three times for a new template. If you fixed a template listed in the spec's known-issues map, remove its entry. For a look by eye, run `npm run dev` and open `http://localhost:5173/becks-brain-gym/#/practice/4.3D?d=hard` at 375px wide. Also check the printed worksheet at `#/print/4.3D?d=hard&n=20`.

## 6. Finish

```bash
npm test && npm run lint && npm run build && npm run e2e
```

Report to the parent: the codes touched, the templates added or changed per difficulty, two or three example problems pasted from the dump, and anything you were unsure about. Don't commit or push unless asked. Shipping goes through `/deploy`.
