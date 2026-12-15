# Usage, rules, and settings

maximal keeps setup, model choices, live activity, and spending controls in one window.

Across the top bar you can switch between four views:

- **Settings** — accounts, integrations, models, appearance, and system tools.
- **Dashboard** — GitHub Copilot allowances, live sessions, token flow, and historical usage.
- **Sessions** — the sessions and connector activity currently passing through maximal.
- **Rules** — limits, activity reports, and controls for what maximal may spend.

Use `⌘D` on macOS or `Ctrl+D` on Windows to open the Dashboard, and `⌘,` or `Ctrl+,` to return to Settings. The globe menu switches maximal between 12 languages.

---

## Dashboard

The Dashboard combines the allowances GitHub reports with what maximal records locally:

![maximal’s Dashboard showing Copilot quotas, live token flow, and usage by model](../../public/screenshots/app-dashboard.png)

- **Usage Quotas** — the share of each GitHub Copilot allowance used, what remains, and when it resets. GitHub’s figures can lag behind recent requests.
- **Live sessions** — each active app session’s token rate, cache state, context use, and recent activity. Connector tool calls appear as activity but do not count as model tokens.
- **Token Usage** — input, output, cache, request, and estimated-cost totals over one day, seven days, 30 days, or the available range.
- **By Model** — the same activity grouped by the model that actually served it.
- **Event details** — individual recorded requests, with secrets and prompt contents excluded.

The Dashboard is observational: it shows what happened. Use **Rules** when you want maximal to warn or stop requests.

---

## Rules

Rules put limits around the AI credits or estimated cost that maximal records. They can apply to everything, one app or API key, one connector or capability, one provider, or a reusable model filter.

A rule can:

- warn at a percentage you choose;
- refuse requests when its amount is reached;
- ask before going over;
- pause matching sessions until you clear or raise it;
- count spend or tokens;
- apply only while your computer is idle or locked;
- reset with a provider allowance, daily, weekly, on a rolling window, every set number of hours, or never.

Rules are stored in AI credits. Under **Rules → Settings**, choose whether amounts are displayed as credits or estimated US dollars, turn enforcement off without deleting your rules, and refresh the allowance windows GitHub reports.

The built-in editor covers the common cases: spend rules for everything, one client key, one plugin, or one provider; provider/daily/weekly/lifetime resets; and warn-only or refuse actions. Token and request caps, model filters, rolling or every-N-hour windows, away-only conditions, ask/pause actions, presets, and import/export are also supported by the Rules API and configuration even where the standard form does not expose every field yet.

### Understand a rule before saving it

- **What if** replays a draft rule over your own recorded activity and shows when it would have warned, reached its limit, or refused requests.
- **Create rules from sessions** finds representative or expensive sessions and proposes limits for the app, model, or workload behind them.
- Open an existing rule to see its timeline, periods crossed, warnings, and requests it refused.
- **Activity** groups any time range by model, connector, client key, provider, hour, or day, and can export the complete statement as CSV.
- Rules can be exported and imported, including reusable model filters.

Provider allowances and maximal’s rules are deliberately separate: the provider reports account-level allowance windows; maximal enforces only the rules you create from the activity it records.

---

## Settings reference

### Account

Sign in to GitHub Copilot and switch between saved GitHub accounts.

![maximal’s Account tab showing a connected GitHub Copilot account and the Switch to account list](../../public/screenshots/guide/account-connected.png)

- Reuse an existing GitHub CLI login or sign in with a browser code.
- Switch between saved personal and work accounts.
- See Copilot connection, quota, billing, and terms notices with links to resolve them.

### Integrations

Connect apps, harnesses, and connectors, then manage local API access:

- **Apps** — one-click routing for Claude Code, Claude Desktop, and Codex.
- **Harnesses** — connect Pi while preserving its other providers and default model.
- **Connectors** — set up Work IQ and FigJam, choose per-app access, and set each connector tool to **Allowed**, **Asks**, or **Blocked**.
- **Maximal’s own tools** — choose which supported apps receive `maximal_api`, a read-only guide to maximal’s Settings API.
- **Endpoint** — maximal’s local Anthropic- and OpenAI-compatible addresses.
- **API keys** — create stable, named keys for `opencode`, scripts, and other manually configured clients.

See [Connect your tools](./connect-your-tools.md) for setup steps.

### Models

Browse chat, decision, embedding, image, and other models from the current Copilot catalog; choose the Haiku, Sonnet, and Claude Code Auto aliases; and inspect or enable Modelfiles.

See [Models and Modelfiles](./models-and-modelfiles.md).

### Appearance

- **Always show in Dock / taskbar** — keep maximal visible there after its window closes, or use only the menu bar/system tray icon.
- **Theme** — follow your system light or dark mode.
- **Notifications** — allow or mute native operating-system notifications from maximal. When notifications are muted, in-app attention states and tray/menu-bar indicators still work.

### System

- **Version and updates** — check the installed version and review or install an available update.
- **Diagnostics** — copy a secret-safe summary of your version and configuration for a bug report.
- **Logs** — open the request log folder in Finder or Explorer.
- **Open Config** — show maximal’s configuration in your file manager.
- **Restart proxy** — restart the local service when troubleshooting.
- **Uninstall** — remove maximal’s service and restore app settings it owns; deleting saved configuration and secrets is a separate explicit choice.
