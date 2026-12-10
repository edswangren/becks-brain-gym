---
name: deploy
description: Verify everything (unit tests, lint, build, E2E), commit, and push to main, which deploys Beck's Brain Gym to GitHub Pages. Then watch the Actions run and check the live site. Use only when the parent asks to ship, deploy, publish, or push.
disable-model-invocation: true
argument-hint: "[optional commit message]"
allowed-tools:
  - Bash(npm test)
  - Bash(npm run *)
  - Bash(npx vitest *)
  - Bash(npx playwright *)
  - Bash(git status *)
  - Bash(git diff *)
  - Bash(git log *)
  - Bash(git add *)
  - Bash(git commit *)
  - Bash(git push *)
  - Bash(gh run *)
  - Bash(curl *)
---

# Ship

Message hint: $ARGUMENTS

The parent's flow is implement, then test, then push. This skill is the last two steps. If any check fails, stop, fix it (or report it), and rerun from the top. Never push red.

## 1. Look at what is going out

```bash
git status
git diff --stat
git log --oneline -5
```

- The branch is `main`. This repo ships straight from `main`; there are no PRs.
- Public repo check: skim the diff for anything beyond the approved details (first name and nickname, school, Armadillos, blue and yellow). That means last names, teacher names, real scores, and anything pasted from the parent's messages. Stop and ask if you find any.
- Nothing generated gets committed: `dist/`, `dist-e2e/`, `playwright-report/`, `test-results/`, `.claude/settings.local.json`, `CLAUDE.local.md`. `.gitignore` covers them; check that `git status` agrees.

## 2. Verify

```bash
npm test
npm run lint
npm run build
npm run e2e
```

- All four must pass. `npm run e2e` builds its own bundle and starts a preview server; no dev server is needed.
- If Playwright says browsers are missing, run `npx playwright install chromium webkit` once, then rerun it.
- On an E2E failure, open the report with `npm run e2e:report`, or read `test-results/` for traces and screenshots.

## 3. Commit

- Stage files by name (`git add <paths>`). Don't use `git add -A` blindly.
- Write a short, imperative subject (for example, "Add 4.3D benchmark-fraction templates"), plus a body only if the why isn't obvious.

## 4. Push

```bash
git push origin main
```

First push ever (the GitHub repo or `origin` doesn't exist yet): confirm with the parent before creating a public repo, then:

```bash
gh repo create edswangren/becks-brain-gym --public --source . --remote origin
gh api -X POST repos/edswangren/becks-brain-gym/pages -f build_type=workflow   # Pages source = GitHub Actions
git push -u origin main
```

If the first deploy fails because Pages wasn't enabled yet, enable it as above and rerun with `gh workflow run deploy.yml`.

## 5. Watch the deploy

```bash
gh run list --workflow deploy.yml --limit 1
gh run watch <run-id> --exit-status
```

- The build job runs `npm ci`, `npx vitest run`, and `npm run build`. The deploy job publishes `dist/`.
- On failure, read `gh run view <run-id> --log-failed`. The usual causes are a `tsc` error that local tests didn't hit (run `npm run build`), a lockfile out of sync with `package.json` (run `npm install` and commit `package-lock.json`), or a Node version mismatch (CI uses Node 22).

## 6. Check the live site

```bash
curl -sSf -o /dev/null -w '%{http_code}\n' https://edswangren.github.io/becks-brain-gym/
curl -sS https://edswangren.github.io/becks-brain-gym/ | grep -o '/becks-brain-gym/assets/[^"]*\.js'
```

- Expect a 200, and an asset path under `/becks-brain-gym/assets/` that matches `dist/index.html` from your local build. Pages can serve the old page for a few minutes, so retry before worrying.
- A blank page with 404s on `/assets/...` means the Vite `base` doesn't match the repo name.
- For a UI change, open `https://edswangren.github.io/becks-brain-gym/#/` in a browser at phone width and check the changed screen.

## 7. Report

In a few lines: the commit SHA and subject, the Actions run URL and its result, and that the live site serves the new build.
