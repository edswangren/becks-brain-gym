---
paths:
  - "src/components/**"
  - "src/config/**"
  - "src/index.css"
  - "src/App.tsx"
  - "index.html"
  - "public/**"
---

# UI, copy, and theme

## Copy

- Every kid-facing string lives in `src/config/brand.ts`. That includes labels, aria-labels, empty states, and pluralized phrases (written as functions, e.g. `heroWorkouts: (n) => ...`). Components hold no literal copy.
- Voice: a gym buddy. Problems are reps, a session is a set, strands are stations, a best score is a PR, hints are spots, and Volt, a comic-book kid hero with a lightning-bolt cowlick, is the mascot. A little comic-book flavor (KA-POW!, ZAP!) fits. Wrong-answer messages are always kind. Never tease about a score.
- Reading level is 3rd to 4th grade. Short words, and no sarcasm that a 9-year-old could read as mean.
- The public-repo rule applies to copy too: first name, nickname, school, Titans, and navy and silver only. The gold accent is a lightning-bolt color, not a school color.
- Message arrays (`greetings`, `correctMessages`, ...) must stay non-empty; `src/__tests__/brand.test.ts` checks this.

## Color and type

- Use tokens only. Add or change colors in `:root` in `src/index.css`, expose them in `@theme inline`, and use the generated utilities (`bg-brand-accent`, `text-ink-muted`). Components have no hex values and no Tailwind palette colors (`blue-600`).
- Tailwind v4 needs literal class names. For per-strand styling, add to `src/config/strand-styles.ts`. Don't build `` `text-strand-${id}` ``.
- Contrast is WCAG AA: 4.5:1 for body text, 3:1 for large text and UI borders. Gold (`--brand-accent`) is a fill only. Text on white uses `--brand-accent-ink`, and text on gold uses `--brand-on-accent`. Each `--strand-N` has `-ink` (text on white) and `-on` (text on the plate). Check new pairs with a contrast calculator before committing.
- Volt's colors are the `--mascot-*` tokens. `public/favicon.svg` hardcodes the same values, so change both together.
- The type scale is kid-sized. `text-sm` is 16px, and nothing smaller is used for reading text.

## Layout and interaction

- Mobile first. Beck mostly uses a phone or tablet. Design at 375px wide, then add `sm:` and up.
- Tap targets are at least 44px (`min-h-11`, or `min-h-12` for primary buttons). Whole rows and cards are the link, not just a small "Go".
- Every interactive element has a visible focus style (the `--focus-ring` tokens) and works by keyboard. Multiple-choice answers take A–D keys.
- Motion uses the keyframes in `index.css`. Every animation must be disabled under `prefers-reduced-motion`. The global rule handles CSS animations; for JS-driven motion, check `matchMedia('(prefers-reduced-motion: reduce)')`.
- Screens must print cleanly. Hide chrome with `no-print`. Worksheets (`PrintWorksheet.tsx`) print in black and white.

## Routing and dates

- Routes are in `src/App.tsx` under `createHashRouter`. Link with router paths (`to="/practice/4.2A"`), never with `/becks-brain-gym/` or `#/` written out. Public assets referenced from code use `import.meta.env.BASE_URL`.
- Components that need today's date read the clock once (`useState(() => new Date())`) and pass `today` to the pure functions in `src/data/pacing.ts`.

## Verify

Run `npm run lint` and `npm run build`, then look at the change at 375px and at desktop width in the dev server or through `npm run e2e`. Check a keyboard-only pass on anything interactive.
