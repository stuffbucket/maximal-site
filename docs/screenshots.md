# Screenshot integrity

The site captures Maximal's real Settings and Dashboard UI against Maximal's synthetic UI harness. It never needs a signed-in app profile, usage database, connector account, or developer home directory.

## Source of truth

- Maximal owns UI state and sample data in `scripts/ui-harness-fixtures.ts`.
- `scripts/gen-screenshots.mjs` selects named harness scenarios; it does not maintain replacement Settings API payloads.
- `public/screenshots/manifest.json` records the exact Maximal commit, scenario, route, viewport, and safety policy for every committed capture.
- Storybook remains useful for isolated component states. Full-page site captures come from the integrated UI harness.

## Safety boundary

The generator:

1. starts Maximal and Chromium with temporary home, app-data, Claude, Codex, Pi, and Maximal directories;
2. passes neither inherited credentials nor API tokens into those processes;
3. allows browser requests only to the loopback harness, replacing the fixture GitHub avatar with an inline SVG and blocking every other external request;
4. scans visible text and attributes in every frame for unapproved emails, home-directory names, production-shaped tokens, and sensitive values inherited by the calling shell;
5. writes deterministic provenance alongside the PNGs.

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

`.github/workflows/screenshots.yml` runs in four ways:

- manually, optionally committing regenerated assets;
- on pull requests that touch screenshot generation or committed captures;
- weekly against Maximal `main` to detect drift;
- on a `maximal-ui-updated` repository dispatch carrying `client_payload.maximal_sha`.

Pull requests replay the exact Maximal SHA recorded in the committed manifest, so an unrelated Maximal merge cannot make an in-flight site PR flaky. Weekly runs use Maximal `main`, and dispatches use the SHA in their payload. Each fails when regeneration changes a committed screenshot or its provenance. The generated artifact is uploaded before that comparison so the image diff remains available for review.
