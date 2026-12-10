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

import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  assertPublicScreenshotText,
  isolatedScreenshotEnvironment,
  sensitiveEnvironmentValues,
} from "./screenshot-safety.mjs";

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
const SENSITIVE_VALUES = sensitiveEnvironmentValues();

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

async function installNetworkPolicy(page) {
  await page.route("**/*", (route) => {
    const requestUrl = route.request().url();
    const url = new URL(requestUrl);
    if (["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
      return route.continue();
    }
    if (/^https:\/\/github\.com\/.*\.png(?:\?.*)?$/.test(requestUrl)) {
      return route.fulfill({
        status: 200,
        contentType: "image/svg+xml",
        body: OCTOCAT_AVATAR_BODY,
      });
    }
    console.error(`✗ blocked external screenshot request: ${url.origin}${url.pathname}`);
    return route.abort("blockedbyclient");
  });
}

async function openSurface(page, { scenario, urlPath, tabHash, theme = "dark" }) {
  await setScenario(scenario);
  await installNetworkPolicy(page);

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

async function assertFrameSafe(frame) {
  const rendered = await frame.evaluate(() => {
    const visible = (element) => {
      const style = getComputedStyle(element);
      return element.getClientRects().length > 0
        && style.display !== "none"
        && style.visibility !== "hidden";
    };
    const attributes = [];
    for (const element of document.querySelectorAll("*")) {
      if (!visible(element)) continue;
      for (const name of [
        "alt",
        "aria-label",
        "href",
        "placeholder",
        "src",
        "title",
        "value",
      ]) {
        const value = element.getAttribute(name);
        if (value) attributes.push(`${name}=${value}`);
      }
    }
    return {
      text: document.body?.innerText ?? "",
      attributes: attributes.join("\n"),
    };
  });

  const source = new URL(frame.url()).pathname || "document";
  assertPublicScreenshotText(`${rendered.text}\n${rendered.attributes}`, {
    source,
    sensitiveValues: SENSITIVE_VALUES,
  });
}

async function assertPageSafe(page) {
  for (const frame of page.frames()) await assertFrameSafe(frame);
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
async function replaceVisibleText(context, pattern, replacement) {
  return context.evaluate(
    ({ source, replacement }) => {
      const pattern = new RegExp(source);
      const visible = (element) => {
        const style = getComputedStyle(element);
        return element.getClientRects().length > 0
          && style.display !== "none"
          && style.visibility !== "hidden";
      };
      const matches = [...document.querySelectorAll("*")].filter((element) =>
        visible(element) && pattern.test(element.textContent?.trim() ?? ""),
      );
      const target = matches.find((element) =>
        ![...element.children].some(
          (child) => visible(child) && pattern.test(child.textContent?.trim() ?? ""),
        ),
      );
      if (target) target.textContent = replacement;
      return Boolean(target);
    },
    { source: pattern.source, replacement },
  );
}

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
  // The harness intentionally computes relative dates from the current clock.
  // The range lives in the shell; the provider reset lives in the dashboard frame.
  const range = await replaceVisibleText(
    page,
    /^(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat), \d{1,2} (?:AM|PM) – (?:Sun|Mon|Tue|Wed|Thu|Fri|Sat), \d{1,2} (?:AM|PM)$/,
    "Wed, 12 AM – Thu, 12 AM",
  );
  const reset = await replaceVisibleText(
    frame,
    /^Resets [A-Z][a-z]{2} \d{1,2}$/,
    "Resets Jan 1",
  );
  if (!range || !reset) {
    throw new Error("Could not normalize the visible dashboard date labels.");
  }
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
  },

  // 4. Landing: Models, the whole catalog
  {
    name: "models.png",
    outDir: OUT_LANDING,
    viewport: { width: COLUMN_WIDTH, height: 4000 },
    scenario: "modelfiles-twins",
    urlPath: "/ui/settings/",
    tabHash: "models",
    section: "models",
    fit: true,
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

function gitHead(directory) {
  const result = spawnSync("git", ["-C", directory, "rev-parse", "HEAD"], {
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`Could not read the git revision for ${directory}.`);
  }
  return result.stdout.trim();
}

function writeScreenshotManifest(shots) {
  const generator = readFileSync(fileURLToPath(import.meta.url));
  const safetyPolicy = readFileSync(resolve(HERE, "screenshot-safety.mjs"));
  const manifest = {
    schema: 1,
    maximal: {
      repository: "stuffbucket/maximal",
      sha: gitHead(MAXIMAL_DIR),
    },
    generator: {
      sha256: createHash("sha256").update(generator).digest("hex"),
      safetySha256: createHash("sha256").update(safetyPolicy).digest("hex"),
    },
    safety: {
      backend: "mock-ui-harness",
      environment: "temporary-user-directories",
      fixtureSource: "maximal/scripts/ui-harness-fixtures.ts",
      network: "loopback-only",
      preflight: "visible-dom-and-attributes",
    },
    captures: shots.map((shot) => ({
      file: relative(SITE_ROOT, resolve(shot.outDir, shot.name)),
      scenario: shot.scenario,
      path: shot.urlPath,
      hash: shot.tabHash ?? null,
      section: shot.section ?? null,
      viewport: shot.viewport,
      output: shot.output,
      deviceScaleFactor: 2,
      theme: "dark",
      reducedMotion: true,
    })),
  };
  const outPath = resolve(OUT_LANDING, "manifest.json");
  writeFileSync(outPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`✓ wrote ${relative(SITE_ROOT, outPath)} (Maximal ${manifest.maximal.sha.slice(0, 8)})`);
}

async function main() {
  const sandboxDir = mkdtempSync(resolve(tmpdir(), "maximal-site-screenshots-"));
  for (const path of [
    ".cache",
    ".claude",
    ".codex",
    ".config",
    ".local/share/maximal",
    ".pi/agent",
    "AppData/Local",
    "AppData/Roaming",
    "tmp",
  ]) {
    mkdirSync(resolve(sandboxDir, path), { recursive: true });
  }
  const isolatedEnv = isolatedScreenshotEnvironment(sandboxDir);

  console.log(`→ Starting Maximal UI harness from ${MAXIMAL_DIR} on port ${HARNESS_PORT}...`);
  const harness = spawn(
    "bun",
    ["scripts/ui-harness.ts", "--port", String(HARNESS_PORT)],
    {
      cwd: MAXIMAL_DIR,
      env: isolatedEnv,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  const harnessExited = new Promise((resolveExit) => harness.once("exit", resolveExit));

  harness.stderr.on("data", (chunk) => {
    process.stderr.write(chunk);
  });

  try {
    await waitForHarness();
    const browser = await chromium.launch({ env: isolatedEnv });
    // SHOTS_ONLY=app-dashboard.png,apps.png captures a subset without replacing
    // the full provenance manifest.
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
        await assertPageSafe(page);
        const outPath = resolve(shot.outDir, shot.name);
        const clip = shot.fit ? await contentClip(page) : undefined;
        await page.screenshot({ path: outPath, clip });
        const size = clip ?? shot.viewport;
        shot.output = { width: size.width * 2, height: size.height * 2 };
        console.log(
          `✓ wrote ${outPath.replace(SITE_ROOT + "/", "")} (${size.width * 2}×${size.height * 2} @2x)`,
        );
        await context.close();
      }
      if (!only.length) writeScreenshotManifest(shots);
    } finally {
      await browser.close();
    }
  } finally {
    harness.kill("SIGTERM");
    await Promise.race([
      harnessExited,
      new Promise((resolveTimeout) => setTimeout(resolveTimeout, 2_000)),
    ]);
    rmSync(sandboxDir, { recursive: true, force: true });
  }
}

await main();
