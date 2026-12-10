const APPROVED_IDENTITIES = new Set([
  "alex.rivera@contoso.com",
  "hubot@github.com",
  "monalisa@github.com",
  "octocat@github.com",
]);

const APPROVED_USER_NAMES = new Set(["alex", "you"]);
const APPROVED_EMAIL_DOMAINS = new Set(["example.com", "example.invalid", "example.test"]);

const SECRET_PATTERNS = [
  ["GitHub token", /\b(?:github_pat_[A-Za-z0-9_]{12,}|gh[pousr]_[A-Za-z0-9_]{20,})\b/g],
  ["OpenAI or Anthropic key", /\bsk-(?:ant-)?[A-Za-z0-9_-]{16,}\b/g],
  ["Slack token", /\bxox[baprs]-[A-Za-z0-9-]{12,}\b/g],
  ["AWS access key", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
  ["Maximal non-demo key", /\bmxl_(?!demo_)[A-Za-z0-9_-]{12,}\b/g],
];

function unique(values) {
  return [...new Set(values)];
}

/** Values inherited by the screenshot process that must never reach the page. */
export function sensitiveEnvironmentValues(env = process.env) {
  const named = [];
  for (const [name, value] of Object.entries(env)) {
    if (!value || value.length < 4) continue;
    if (
      /(?:TOKEN|SECRET|PASSWORD|CREDENTIAL|PRIVATE|API[_-]?KEY)/i.test(name)
      || ["HOME", "USER", "LOGNAME", "USERPROFILE"].includes(name)
    ) {
      named.push({ name, value });
    }
  }
  return named;
}

/**
 * Fail closed when rendered screenshot text contains a real-looking identity,
 * home directory, credential, or a sensitive value inherited by the caller.
 */
export function assertPublicScreenshotText(
  text,
  { source = "screenshot", sensitiveValues = [] } = {},
) {
  const value = String(text ?? "");
  const problems = [];

  for (const match of value.matchAll(/\b[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})\b/gi)) {
    const email = match[0].toLowerCase();
    const domain = match[1].toLowerCase();
    if (!APPROVED_IDENTITIES.has(email) && !APPROVED_EMAIL_DOMAINS.has(domain)) {
      problems.push(`unapproved email address in ${source}`);
    }
  }

  const homePatterns = [
    /\/Users\/([^/\s"'<>]+)/g,
    /\/home\/([^/\s"'<>]+)/g,
    /[A-Za-z]:\\Users\\([^\\\s"'<>]+)/g,
  ];
  for (const pattern of homePatterns) {
    for (const match of value.matchAll(pattern)) {
      if (!APPROVED_USER_NAMES.has(match[1].toLowerCase())) {
        problems.push(`unapproved home-directory name in ${source}`);
      }
    }
  }

  for (const [label, pattern] of SECRET_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(value)) problems.push(`${label} in ${source}`);
  }

  for (const item of sensitiveValues) {
    if (item.value.length >= 4 && value.includes(item.value)) {
      problems.push(`value inherited from ${item.name} in ${source}`);
    }
  }

  const found = unique(problems);
  if (found.length) {
    throw new Error(`Screenshot safety check failed:\n- ${found.join("\n- ")}`);
  }
}

/** Minimal environment for the mock harness and browser process. */
export function isolatedScreenshotEnvironment(sandboxDir, env = process.env) {
  const path = env.PATH;
  if (!path) throw new Error("PATH is required to launch the screenshot harness.");

  return {
    PATH: path,
    HOME: sandboxDir,
    USERPROFILE: sandboxDir,
    XDG_CONFIG_HOME: `${sandboxDir}/.config`,
    XDG_DATA_HOME: `${sandboxDir}/.local/share`,
    XDG_CACHE_HOME: `${sandboxDir}/.cache`,
    APPDATA: `${sandboxDir}/AppData/Roaming`,
    LOCALAPPDATA: `${sandboxDir}/AppData/Local`,
    CLAUDE_CONFIG_DIR: `${sandboxDir}/.claude`,
    CODEX_HOME: `${sandboxDir}/.codex`,
    PI_CODING_AGENT_DIR: `${sandboxDir}/.pi/agent`,
    COPILOT_API_HOME: `${sandboxDir}/.local/share/maximal`,
    TMPDIR: `${sandboxDir}/tmp`,
    TEMP: `${sandboxDir}/tmp`,
    TMP: `${sandboxDir}/tmp`,
    LANG: env.LANG ?? "C.UTF-8",
    LC_ALL: env.LC_ALL ?? "C.UTF-8",
    CI: env.CI ?? "1",
    NO_COLOR: "1",
  };
}
