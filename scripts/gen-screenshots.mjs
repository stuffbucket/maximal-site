#!/usr/bin/env node
/**
 * Generate the full set of PII-safe UI screenshots for maximal-site from
 * stuffbucket/maximal's built-in UI harness (`scripts/ui-harness.ts`).
 *
 * Designed to run either:
 *   1. Locally against a sibling or cloned `maximal` repo (or inside Docker via
 *      `scripts/screenshots-docker.sh`); or
 *   2. In GitHub Actions via `.github/workflows/screenshots.yml` (`workflow_dispatch`).
 *
 * Every screenshot uses synthetic fixture data (octocat, monalisa, hubot,
 * /Users/you/... and /Users/alex/...) and hides the `#__harness` floating
 * switcher pill before capturing.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = resolve(HERE, "..");
const MAXIMAL_DIR = resolve(
  process.env.MAXIMAL_DIR ?? resolve(SITE_ROOT, "../maximal"),
);

const require = createRequire(import.meta.url);
const playwrightPkg = (() => {
  for (const name of ["playwright", "playwright-core"]) {
    try {
      return require(name);
    } catch {
      // try next
    }
  }
  for (const base of [
    resolve(MAXIMAL_DIR, "node_modules"),
    resolve(MAXIMAL_DIR, "node_modules/.bun/node_modules"),
    "/app/node_modules",
    "/tmp/pw-runner/node_modules",
    "/tmp/clean-home/node_modules",
  ]) {
    for (const name of ["playwright", "playwright-core"]) {
      try {
        return require(resolve(base, name));
      } catch {
        // try next
      }
    }
  }
  throw new Error("Could not resolve 'playwright' or 'playwright-core'.");
})();
const { chromium } = playwrightPkg;
const HARNESS_PORT = Number(process.env.HARNESS_PORT ?? 4789);
const BASE_URL = `http://127.0.0.1:${HARNESS_PORT}`;

const OUT_LANDING = resolve(SITE_ROOT, "public/screenshots");
const OUT_GUIDE = resolve(SITE_ROOT, "public/screenshots/guide");

mkdirSync(OUT_LANDING, { recursive: true });
mkdirSync(OUT_GUIDE, { recursive: true });

if (!existsSync(resolve(MAXIMAL_DIR, "scripts/ui-harness.ts"))) {
  console.error(
    `✗ Could not find stuffbucket/maximal at ${MAXIMAL_DIR}.\n` +
      `  Set MAXIMAL_DIR=/path/to/maximal or clone it next to maximal-site.`,
  );
  process.exit(1);
}

/**
 * Wait for the harness HTTP server to answer on /__harness/scenarios.
 */
async function waitForHarness(timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_URL}/__harness/scenarios`);
      if (res.ok) return;
    } catch {
      // still starting
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for UI harness on ${BASE_URL}`);
}

/**
 * Switch the harness's active scenario and override any PII-sensitive or
 * version-stale fields in the DOM before capture.
 */
async function setScenario(id) {
  const res = await fetch(`${BASE_URL}/__harness/scenario`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) {
    throw new Error(`Failed to switch scenario to ${id}: HTTP ${res.status}`);
  }
}

/**
 * Common page preparation: hide the `#__harness` control pill, block external
 * avatar requests with a clean inline SVG octocat avatar so captures work
 * offline/in isolated containers without external network dependency, and wait
 * for fonts.
 */
const OCTOCAT_AVATAR_BODY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="64" fill="#1f2933"/>
  <circle cx="64" cy="50" r="22" fill="#7fc1d2"/>
  <path d="M26 112c6-22 22-34 38-34s32 12 38 34" fill="#7fc1d2"/>
</svg>`;

async function openSurface(page, { scenario, urlPath, tabHash, theme = "dark", customRoutes }) {
  await setScenario(scenario);

  // Stub external GitHub avatar fetches with a deterministic local SVG so the
  // container needs no internet access and never leaks external state.
  await page.route(/github\.com\/.*\.png/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: OCTOCAT_AVATAR_BODY,
    }),
  );

  if (customRoutes) {
    await customRoutes(page);
  }

  // Pre-seed localStorage so the unified window opens the requested tab without
  // the first-run unauthenticated override hijacking non-Account tabs.
  const targetUrl = `${BASE_URL}${urlPath}${tabHash ? `#${tabHash}` : ""}`;
  // Note: /settings/api/events is a persistent SSE stream, so waitUntil: "load"
  // (not "networkidle") is required.
  await page.goto(targetUrl, { waitUntil: "load" });

  await page.evaluate(
    ({ desiredTheme }) => {
      document.documentElement.dataset.theme = desiredTheme;
    },
    { desiredTheme: theme },
  );

  await page.addStyleTag({
    content: `
      #__harness { display: none !important; }
    `,
  });

  if (tabHash) {
    await page.evaluate((hash) => {
      window.location.hash = `#${hash}`;
    }, tabHash);
  }

  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(500);
}

/**
 * Settings captures are COLUMN_WIDTH wide: the window's 640px content column
 * (`--content-max`) plus the pane's 32px padding each side, so the image
 * carries no empty pane to the right of the content.
 */
const COLUMN_WIDTH = 704;
const PANE_PADDING = 32;

/**
 * Show only one section of the current tab. The window's own hash scroll can
 * run before data loads and capture an adjacent section; hiding the rest avoids
 * that and keeps each image focused.
 */
async function isolateSection(page, id) {
  await page.addStyleTag({
    content: `[data-section]:not([data-section="${id}"]) { display: none !important; }`,
  });
  await page.evaluate(() => document.getElementById("pane")?.scrollTo(0, 0));
  await page.waitForTimeout(150);
}

/** Crop the capture just below the visible section's content. */
async function contentClip(page) {
  const { bottom, titles } = await page.evaluate(() => {
    const visible = [...document.querySelectorAll("[data-section]")].filter(
      (el) => el.getClientRects().length > 0,
    );
    return {
      bottom: Math.max(...visible.map((el) => el.getBoundingClientRect().bottom)),
      titles: visible.map((el) => el.querySelector("h1, h2, h3")?.textContent.trim()),
    };
  });
  console.log(`  · cropped to: ${titles.join(", ")}`);
  const vp = page.viewportSize();
  return {
    x: 0,
    y: 0,
    width: vp.width,
    height: Math.min(vp.height, Math.ceil(bottom + PANE_PADDING)),
  };
}

/**
 * Screenshot specifications:
 * - Landing screenshots (`public/screenshots/*.png`)
 * - Guide screenshots (`public/screenshots/guide/*.png`)
 */
const APPS_CONNECTED = {
  apps: [
    {
      id: "claude-code",
      name: "Claude Code",
      kind: "config",
      enabled: true,
      status: "ready",
      installs: [{ path: "/Users/you/.local/bin/claude", version: "2.1.195", source: "local-bin" }],
      install: null,
      conflict: null,
    },
    {
      id: "claude-desktop",
      name: "Claude Desktop",
      kind: "config",
      enabled: true,
      status: "ready",
      installs: [{ path: "/Applications/Claude.app", version: "1.2.0", source: "unknown" }],
      install: null,
      conflict: null,
    },
    {
      id: "codex",
      name: "Codex",
      kind: "config",
      enabled: true,
      status: "ready",
      installs: [
        {
          kind: "cli",
          path: "/Users/you/.local/bin/codex",
          version: null,
          source: "local-bin",
        },
        {
          kind: "desktop",
          path: "/Applications/Codex.app",
          version: null,
          source: "unknown",
        },
      ],
      install: null,
      conflict: null,
    },
    {
      id: "pi",
      name: "Pi",
      kind: "config",
      enabled: true,
      status: "ready",
      installs: [
        {
          kind: "cli",
          path: "/Users/you/.local/bin/pi",
          version: "0.52.9",
          source: "local-bin",
        },
      ],
      install: null,
      config_directory: "/Users/you/.pi/agent",
      conflict: null,
    },
    {
      id: "copilot-cli",
      name: "Copilot CLI",
      kind: "coming-soon",
      enabled: false,
      status: "coming-soon",
      installs: [],
      install: null,
      conflict: null,
    },
  ],
};

const COPILOT_CATALOG = JSON.parse(
  readFileSync(resolve(SITE_ROOT, "public/models/copilot.json"), "utf8"),
);

/** The Models section's fixture. The public editorial catalog contains chat
 * models; the operation models below come from Maximal's own UI harness so the
 * capture preserves the real chat / decisions / embeddings / image groups. */
const CHAT_MODELS = [...COPILOT_CATALOG.models]
  .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
  .map((m) => ({
    id: m.id,
    name: m.name,
    vendor: m.vendor,
    family: m.family ?? m.id,
    type: "chat",
    preview: false,
    context_window_tokens: m.limits?.contextTokens ?? null,
    max_output_tokens: m.limits?.outputTokens ?? null,
    capabilities: {
      vision: Boolean(m.capabilities?.vision),
      tool_calls: Boolean(m.capabilities?.toolCalls),
      streaming: true,
      reasoning: Boolean(m.capabilities?.reasoning),
    },
  }));

const OPERATION_MODELS = [
  ["gpt-6-luna-decisions", "GPT-6 Luna Decisions", "OpenAI", "decisions"],
  ["microsoft-decision-1", "Microsoft Decision 1", "Microsoft", "decisions"],
  ["text-embedding-3-small", "Embedding V3 small", "Azure OpenAI", "embeddings"],
  ["gpt-image-2.5-flare", "GPT Image 2.5 Flare", "OpenAI", "image"],
].map(([id, name, vendor, type]) => ({
  id,
  name,
  vendor,
  family: id,
  type,
  preview: false,
  context_window_tokens: null,
  max_output_tokens: null,
  capabilities: {
    vision: false,
    tool_calls: false,
    streaming: false,
    reasoning: false,
  },
}));

const autoOption = (id) => CHAT_MODELS.find((model) => model.id === id);
const automatic = (effective, reason) => ({
  configured: null,
  effective,
  source: "automatic",
  status: "ready",
  reason,
});
const REFRESHED_MODELS = {
  count: CHAT_MODELS.length + OPERATION_MODELS.length,
  models: [...CHAT_MODELS, ...OPERATION_MODELS],
  claude_code_auto: {
    applied: true,
    options: CHAT_MODELS.map(({ id, name, vendor, preview }) => ({ id, name, vendor, preview })),
    classifier_options: CHAT_MODELS
      .filter((model) => model.capabilities.tool_calls)
      .map(({ id, name, vendor, preview }) => ({ id, name, vendor, preview })),
    fast: automatic(autoOption("claude-haiku-5.5")?.id ?? CHAT_MODELS[0].id, "haiku"),
    capable: automatic(autoOption("claude-sonnet-5.5")?.id ?? CHAT_MODELS[0].id, "sonnet"),
    classifier: automatic(autoOption("gpt-6.1-sol")?.id ?? CHAT_MODELS[0].id, "gpt"),
  },
};

const MODELFILES = {
  folder: "/Users/you/.local/share/maximal/models",
  files: [
    {
      name: "fast-review",
      file: "/Users/you/.local/share/maximal/models/fast-review.Modelfile",
      disabled: false,
      text: "FROM gpt-5.4\\nPARAMETER reasoning_effort low\\nPARAMETER num_ctx 200k\\n",
      state: "active",
      policy: "warn",
      from: "gpt-5.4",
      aliases: ["review"],
      warnings: [],
    },
    {
      name: "opus-long",
      file: "/Users/you/.local/share/maximal/models/disabled/opus-long.Modelfile",
      disabled: true,
      text: "FROM claude-opus-5.5\\nPARAMETER num_ctx 1m\\n",
      state: "disabled",
      policy: "warn",
      from: "claude-opus-5.5",
      aliases: [],
    },
  ],
};

const routeModels = async (page) => {
  await page.route("**/settings/api/models", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ...REFRESHED_MODELS, loaded_at: new Date().toISOString() }),
    }),
  );
  await page.route("**/settings/api/modelfiles**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MODELFILES),
    }),
  );
};

/** Open the Dashboard tab on "1 day" (the replay's totals are today-so-far
 *  figures) and return its frame once rendered. */
async function openDashboard(page) {
  const frameEl = await page.waitForSelector("[data-dashboard-frame]");
  const frame = await frameEl.contentFrame();
  await frame.waitForSelector("#content-area h2", { timeout: 10_000 });
  await frame.addStyleTag({ content: "#__harness { display: none !important; }" });
  const dayBtn = await page.$('[data-dashboard-period="day"]');
  if (dayBtn) await dayBtn.click();
  await page.waitForTimeout(400);
  return { frameEl, frame };
}

const SHOTS = [
  // 1. Guide: the Dashboard tab, complete
  {
    name: "app-dashboard.png",
    outDir: OUT_LANDING,
    viewport: { width: 1000, height: 720 },
    scenario: "connector-activity",
    urlPath: "/ui/settings/",
    tabHash: "dashboard",
    afterLoad: openDashboard,
  },

  // 2. Landing: Step 2 — Account sign-in (unauthenticated + gh reuse roster)
  {
    name: "account-signin.png",
    outDir: OUT_LANDING,
    viewport: { width: 1000, height: 640 },
    scenario: "signed-out",
    urlPath: "/ui/settings/",
    tabHash: "account",
  },

  // 3. Landing: Integrations -> Apps and Harnesses (including Pi)
  {
    name: "apps.png",
    outDir: OUT_LANDING,
    viewport: { width: COLUMN_WIDTH, height: 1400 },
    scenario: "signed-in",
    urlPath: "/ui/settings/",
    tabHash: "integrations",
    section: "apps",
    fit: true,
    customRoutes: async (page) => {
      await page.route("**/settings/api/apps", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(APPS_CONNECTED),
        }),
      );
    },
  },

  // 4. Landing: Models, the whole catalog
  {
    name: "models.png",
    outDir: OUT_LANDING,
    viewport: { width: COLUMN_WIDTH, height: 4000 },
    scenario: "signed-in",
    urlPath: "/ui/settings/",
    tabHash: "models",
    section: "models",
    fit: true,
    customRoutes: routeModels,
  },

  // 5. Guide: Account connected + multi-account switcher ("Switch to")
  {
    name: "account-connected.png",
    outDir: OUT_GUIDE,
    viewport: { width: 960, height: 640 },
    scenario: "signed-in",
    urlPath: "/ui/settings/",
    tabHash: "account",
  },

  // 6. Guide: Appearance tab (Always show in Dock / taskbar toggle)
  {
    name: "appearance.png",
    outDir: OUT_GUIDE,
    viewport: { width: 960, height: 480 },
    scenario: "signed-in",
    urlPath: "/ui/settings/",
    tabHash: "appearance",
  },
];

async function main() {
  console.log(`→ Starting Maximal UI harness from ${MAXIMAL_DIR} on port ${HARNESS_PORT}...`);
  const harness = spawn(
    "bun",
    ["scripts/ui-harness.ts", "--port", String(HARNESS_PORT)],
    {
      cwd: MAXIMAL_DIR,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  harness.stderr.on("data", (chunk) => {
    process.stderr.write(chunk);
  });

  try {
    await waitForHarness();
    const browser = await chromium.launch();
    // SHOTS_ONLY=app-dashboard.png,apps.png captures a subset.
    const only = (process.env.SHOTS_ONLY ?? "").split(",").filter(Boolean);
    const shots = only.length ? SHOTS.filter((s) => only.includes(s.name)) : SHOTS;
    try {
      for (const shot of shots) {
        const context = await browser.newContext({
          viewport: shot.viewport,
          deviceScaleFactor: 2,
          colorScheme: "dark",
          reducedMotion: "reduce",
        });
        const page = await context.newPage();
        await openSurface(page, shot);
        if (shot.section) {
          await isolateSection(page, shot.section);
        }
        if (shot.afterLoad) {
          await shot.afterLoad(page);
        }
        const outPath = resolve(shot.outDir, shot.name);
        const clip = shot.fit ? await contentClip(page) : undefined;
        await page.screenshot({ path: outPath, clip });
        const size = clip ?? shot.viewport;
        console.log(
          `✓ wrote ${outPath.replace(SITE_ROOT + "/", "")} (${size.width * 2}×${size.height * 2} @2x)`,
        );
        await context.close();
      }
    } finally {
      await browser.close();
    }
  } finally {
    harness.kill("SIGTERM");
  }
}

await main();
