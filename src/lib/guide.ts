// Canonical order, titles, and one-line descriptions for the user guide at /guide.
// The Markdown source lives in docs/guide/*.md (see src/content.config.ts).
// Keep in sync with docs/guide/README.md.
export const GUIDE_NAV = [
  {
    slug: "overview",
    title: "What is maximal?",
    blurb: "What maximal does, what it requires, and how the pieces fit together.",
  },
  {
    slug: "install",
    title: "Install maximal",
    blurb: "Install on macOS, Windows, or Linux.",
  },
  {
    slug: "connect-copilot",
    title: "Connect GitHub Copilot",
    blurb: "Sign in with a GitHub CLI account or a device code, and switch accounts.",
  },
  {
    slug: "connect-your-tools",
    title: "Connect your tools",
    blurb: "Connect Claude Code, Claude Desktop, Codex, Pi, Work IQ, FigJam, and custom clients.",
  },
  {
    slug: "models-and-modelfiles",
    title: "Models and Modelfiles",
    blurb: "Browse the live catalog and create reusable model names and settings.",
  },
  {
    slug: "usage-and-settings",
    title: "Usage, rules, and settings",
    blurb: "Understand sessions and usage, then add spending rules and configure the app.",
  },
  {
    slug: "how-it-works",
    title: "How maximal works",
    blurb: "How local APIs, reversible integrations, plugins, and enforcement fit together.",
  },
  {
    slug: "troubleshooting",
    title: "Troubleshooting and FAQ",
    blurb: "Fixes for common integrations, connectors, models, rules, and authentication issues.",
  },
] as const;

export function guideTitle(slug: string): string {
  return GUIDE_NAV.find((n) => n.slug === slug)?.title ?? slug;
}
