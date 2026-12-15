# What is maximal?

maximal is a local app for macOS, Windows, and Linux that brings the models in your **GitHub Copilot** subscription to **Claude Code**, **Claude Desktop**, **OpenAI Codex**, **Pi**, and software you build yourself.

It also gives you one place to watch live sessions, understand token and estimated-cost usage, create spending rules, define reusable model setups, and connect external tools such as Microsoft **Work IQ** and the built-in **FigJam** agent.

## What you need

- **An active GitHub Copilot plan** (Individual, Business, or Enterprise).
- **macOS on Apple Silicon**, **Windows 10/11 64-bit**, or **Linux** (Debian 13, Ubuntu 24.04, or Ubuntu 26.04).
- At least one app or API client you want to route through maximal.
- Optional: a Microsoft 365 work or school account with Microsoft 365 Copilot for Work IQ, or the Figma desktop app for the FigJam agent.

## How setup works

1. **[Install maximal](./install.md).** Download the desktop app on macOS or Windows, or install it from maximal’s apt repository on Linux.
2. **[Connect GitHub Copilot](./connect-copilot.md).** Reuse a GitHub CLI login or sign in with a short browser code.
3. **[Connect your tools](./connect-your-tools.md).** Turn on Claude Code, Claude Desktop, or Codex; connect Pi; and add the connectors you want.
4. **[Choose models or create Modelfiles](./models-and-modelfiles.md).** Use the live Copilot catalog as-is, map common aliases, or give a model your own stable name and settings.
5. **[Watch usage and set rules](./usage-and-settings.md).** See active sessions and provider allowances, then add warnings or hard limits if you want them.

The first time a client sends a request through maximal, a one-time notification confirms that it is connected.

---

## What maximal provides

- **One local API:** Anthropic Messages, OpenAI Responses, Chat Completions, embeddings, image generation and editing, and decision capabilities are served from `127.0.0.1:4141` as the selected Copilot models support them.
- **Reversible integrations:** maximal changes only the app configuration it owns and restores it when you disconnect.
- **A current model catalog:** connected apps receive model capabilities, context windows, reasoning levels, and estimated prices in the shape they understand.
- **Modelfiles:** Ollama-format files can name a Copilot model, set effort and context, add system instructions and examples, and expose aliases to every app.
- **Live visibility:** the Dashboard shows provider quotas, token flow, cache state, active sessions, connector calls, and historical usage without recording prompt contents.
- **Spending rules:** warn, ask, pause, or refuse matching requests using scopes, schedules, model filters, and your recorded usage.
- **Native notifications:** background problems and requests for attention can surface through your operating system’s notifications as well as in-app status.
- **Built-in connectors and tools:** Work IQ, the FigJam agent, and maximal’s own Settings API guide run locally under per-app and per-tool permissions.

Behind the scenes, maximal translates each local request into the API GitHub Copilot exposes for the selected model. Your GitHub and Microsoft sign-ins stay with maximal rather than being copied into connected apps.
