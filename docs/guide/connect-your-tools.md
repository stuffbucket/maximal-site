# Connect your tools

Open **Settings → Integrations** to route coding apps through your GitHub Copilot plan, connect Pi’s model catalog, and give supported apps tools from Microsoft Work IQ or FigJam.

## 1. Turn on Claude Code, Claude Desktop, or Codex

Under **Apps**, maximal shows the supported tools it finds on your computer:

![maximal’s Integrations tab listing Claude Code, Claude, Codex CLI, Copilot CLI, ChatGPT, and Pi with their current connection status](../../public/screenshots/apps.png)

- **Claude Code** — switch it **On**, then start a new Claude Code session.
- **Claude Desktop** — switch it **On**, quit and reopen Claude, then use Cowork and the model picker normally.
- **Codex** — switch it **On** to configure both the Codex CLI and Codex Desktop. Restart Codex and start a new session so it reloads the setting.

If a tool is not installed, its row offers the official instructions or a copyable install command. On Windows, maximal can install Claude Code through WinGet after asking you first.

Turning an integration off restores the settings maximal took ownership of. If an app already has a custom gateway, maximal does not silently overwrite it. Claude Desktop can list its config-library profiles and offer an explicit **Take over** when the current gateway can be preserved safely; unsupported or unreadable conflicts stay untouched and explain what must be cleared first.

---

## 2. Connect Pi

Pi uses its standard custom-provider file rather than a proxy-specific extension.

1. Under **Harnesses**, open **Pi** and click **Connect**.
2. Review the agent directory. The default is `~/.pi/agent`, or the directory in `PI_CODING_AGENT_DIR`.
3. Confirm the connection, then open `/model` in Pi and choose a model.

maximal adds and owns only the `maximal` provider in Pi’s `models.json`. It keeps that provider’s models, capabilities, context limits, reasoning levels, and estimated prices current while preserving Pi’s default model, other providers, comments, and unrelated edits. Disconnecting restores the provider that was there before, or removes the one maximal created.

Pi keeps the cached catalog while maximal is closed, but inference still needs maximal running. Older Pi versions may need a restart after connecting; current versions reload when you open `/model`.

---

## 3. Turn on Microsoft Work IQ

Microsoft **Work IQ** lets an AI app look up context from your Microsoft 365 account—mail, meetings, chats, files, and people. It is built into maximal, so there is no separate Work IQ program to install.

You need a Microsoft 365 work or school account with a Microsoft 365 Copilot licence, and your organization must approve the Work IQ app.

1. Under **Connectors**, open **Work IQ** and switch it **On**.
2. Review and **Accept terms**.
3. Click **Sign in**, finish Microsoft’s browser sign-in within five minutes, and return to maximal.
4. Under **App permissions**, allow the apps or named connections that should receive Work IQ. Claude Code must already be on under **Apps**.
5. Start a new session in an app after adding the connector.

maximal keeps the Microsoft sign-in encrypted, with its key in Keychain on macOS, Credential Manager on Windows, or your desktop keyring on Linux. The sign-in is separate from GitHub Copilot and is never handed to your apps. Turning Work IQ off removes its tools but keeps the sign-in and permission choices.

### Choose access and tool permissions

Connector access has two layers:

- **App permissions** — **Allow**, **Ask**, or **Block** the whole connector for each supported app or named API connection.
- **Tool permissions** — set each Work IQ tool, or a group of tools, to **Allowed**, **Asks**, or **Blocked**.

Read-only Work IQ tools are allowed by default, delete is blocked, and other tools ask. With **Asks**, Claude Code asks inside its own permission flow; clients that support MCP elicitation show maximal’s question. A client that cannot ask receives a refusal explaining where to allow the tool. Blocked tools stay visible but marked as off, so an assistant can tell you why it cannot call one.

Changes apply immediately. Work IQ offers only the tools your Microsoft 365 organization allows.

---

## 4. Set up the FigJam agent

The built-in **FigJam** connector puts an AI panel inside a FigJam board and can let a local coding agent drive that board through the same tools.

1. Under **Connectors**, open **FigJam**, switch it **On**, and click **Set up the Figma plugin**.
2. maximal writes a development plugin and shows the path to its `manifest.json`.
3. In the Figma desktop app, choose **Plugins → Development → Import plugin from manifest…** and select that file.
4. Run **Maximal Agent (dev)** on a FigJam board. In the panel’s Settings, turn on **Let Claude Code drive this board** if you want local agent access.
5. Approve the pairing request from maximal’s Integrations page, notification, menu bar, or system tray. Only approve the panel and board you expected.

The panel calls models through maximal. A paired coding agent can read and change the board, so every new panel asks before it connects. The pairing survives maximal restarts; if the preferred bridge port is busy, maximal chooses another and keeps the panel routed through its own local address.

---

## 5. Connect another app or script

For `opencode`, your own app, or another compatible client:

1. Under **Integrations → API keys**, click **+ Add a connection** and name it. A named key stays stable across maximal restarts.
2. Use the local address shown under **Endpoint**:
   - Anthropic Messages: `http://127.0.0.1:4141`
   - OpenAI-compatible routes: `http://127.0.0.1:4141/v1`
3. If the app supports MCP, add the endpoint shown on a connector’s page and choose that named connection under **App permissions**.

The temporary key displayed beside the endpoint can change when maximal restarts, so use a named connection for saved configuration.

## Command-line equivalents

If you installed the CLI, you can inspect or change integrations without opening Settings:

```sh
maximal app list
maximal app claude-code --enable
maximal app claude-desktop --enable
maximal app codex --enable
maximal app pi --enable
```

`maximal app <name> --disable` restores or removes the routing maximal owns. Use `maximal setup` to test the local connection and `maximal debug` for a secret-safe diagnostic summary.

## Maximal’s own tools

For Claude Code and Claude Desktop, maximal can register a local MCP server named `maximal`. Its `maximal_api` tool is a read-only guide to maximal’s Settings API, including the schemas an agent needs to inspect current settings or manage supported resources such as Modelfiles through HTTP. Under **Connectors → Maximal’s own tools**, choose which supported apps and named connections can see it. Automatic registration for Codex and Copilot CLI is not available yet.
