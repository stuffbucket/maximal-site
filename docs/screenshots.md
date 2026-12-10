# Screenshot integrity

The site captures Maximal's real Settings and Dashboard UI against Maximal's synthetic UI harness. It never needs a signed-in app profile, usage database, connector account, or developer home directory.

## Source of truth

- `.github/screenshot-source.json` names the repository and ref to track. Use `main` for its moving HEAD, a tag for a release line, or a full commit SHA to pin captures.
- Maximal owns UI state and sample data in `scripts/ui-harness-fixtures.ts`.
- `scripts/gen-screenshots.mjs` selects named harness scenarios; it does not maintain replacement Settings API payloads.
- `public/screenshots/manifest.json` records the exact resolved commit, scenario, route, viewport, and safety policy for every committed capture.
- Storybook remains useful for isolated component states. Full-page site captures come from the integrated UI harness.

## Safety boundary

The generator:

1. starts Maximal and Chromium with temporary home, app-data, Claude, Codex, Pi, and Maximal directories;
2. passes neither inherited credentials nor API tokens into those processes;
3. allows browser requests only to the loopback harness, replacing the fixture GitHub avatar with an inline SVG and blocking every other external request;
4. normalizes the harness's clock-relative dashboard labels to fixed synthetic examples;
5. scans visible text and attributes in every frame for unapproved emails, home-directory names, production-shaped tokens, and sensitive values inherited by the calling shell;
6. writes deterministic provenance alongside the PNGs.

The fixture vocabulary uses public sample identities (`octocat`, `hubot`, `monalisa`), reserved/sample organizations, and explicit placeholder paths such as `/Users/you`. Do not add production logs, databases, screenshots, uploaded files, or copied session content to a scenario.

## Run locally

Build Maximal's UI first, then point the generator at that checkout:

```sh
bun --cwd ../maximal install --frozen-lockfile
bun run --cwd ../maximal build:ui
MAXIMAL_DIR=../maximal pnpm run screenshots
```

A full run rewrites `public/screenshots/manifest.json`. `SHOTS_ONLY=apps.png,models.png` captures a subset without replacing the full manifest.

## CI behavior

`.github/workflows/screenshots.yml` runs in three ways:

- manually, optionally overriding the configured ref and committing regenerated assets;
- on pull requests that touch screenshot generation, its source pointer, or committed captures;
- daily against the repository and ref in `.github/screenshot-source.json`.

Pull requests replay the exact SHA recorded in the committed manifest, so a moving source branch cannot make an in-flight site PR flaky. Daily runs resolve the configured ref and record that SHA in the Actions summary. A source-SHA change alone is not screenshot drift; the run fails only when rendered images, dimensions, scenarios, or safety/generator provenance change. The generated artifact is uploaded before that comparison so the image diff remains available for review.
