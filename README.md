# Beck's Brain Gym

A math gym for Beck, a 4th grader at River Place Elementary (Leander ISD). Go Titans! It practices every Texas Grade 4 math standard (TEKS) with randomized problems, and keeps track of what's getting strong and what needs a spot.

**Live:** https://edswangren.github.io/becks-brain-gym/

## Features

- **Stations and reps.** Pick a strand ("station"), pick a topic, and do a set of 10 randomized reps at Warm-Up, Workout, or Beast Mode difficulty.
- **Instant feedback.** Every problem has an optional hint ("Need a spot?") and a worked "How it works" explanation after answering.
- **STAAR-style problems.** Multiple choice with tap-to-answer buttons, wrong answers built from common mistakes, and figures drawn in the app: number lines, fraction models, protractors, dot plots, money, and more.
- **What's happening in class.** The home screen shows the unit Beck's class is on (estimated from Leander ISD's unit plan and calendar), with quick-start buttons, and topics are tagged "In class now" and "Coming up".
- **Progress that sticks.** Workout log, personal records, streaks, and a "Spot Me" list of the trickiest problems. Everything is saved in the browser; there are no accounts and no server.
- **Printable worksheets.** Any topic, any level, with an answer key.
- **Made for small hands.** Built for phones first, with big tap targets, readable type, and reduced motion respected.

## TEKS coverage

All 46 Grade 4 student expectations have problems, with 219 templates across three difficulty levels.

| Station | Strand | TEKS | Templates (easy / medium / hard) |
|---|---|---|---|
| Number Crunch | Number & Operations | 4.2, 4.3, 4.4 | 112 (32 / 40 / 40) |
| Pattern Press | Algebraic Reasoning | 4.5 | 24 (7 / 7 / 10) |
| Shape Up | Geometry & Measurement | 4.6, 4.7, 4.8 | 56 (17 / 18 / 21) |
| Graph Gains | Data Analysis | 4.9 | 12 (4 / 4 / 4) |
| Money Muscles | Personal Financial Literacy | 4.10 | 15 (5 / 5 / 5) |

Curriculum sources, the district pacing calendar, and STAAR notes are in [docs/curriculum.md](docs/curriculum.md).

## Run it locally

Use Node 22 or later.

```bash
npm install
npm run dev        # http://localhost:5173/becks-brain-gym/
npm test           # unit tests (Vitest)
npm run e2e        # end-to-end tests (Playwright); first time: npx playwright install
npm run lint
npm run build      # type-check and production build to dist/
```

## Deploy

Every push to `main` runs [the deploy workflow](.github/workflows/deploy.yml). It installs dependencies, runs the unit tests, builds, and publishes to GitHub Pages. A failing test stops the deploy. The end-to-end suite runs locally before pushing.

The app is served from `/becks-brain-gym/`, so `base` in `vite.config.ts` must match the repo name. It uses hash URLs (`#/practice/4.3D`) because GitHub Pages can't route single-page apps.

Built with React, TypeScript, Vite, and Tailwind CSS. Sibling of Max's grade 6–7 app.
