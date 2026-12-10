# How maximal works

maximal is a local control plane between your apps and GitHub Copilot. It translates APIs, manages only the configuration you authorize, and keeps usage, model, connector, and rule decisions on your computer.

## What you do

1. **Keep maximal running.** On macOS or Windows it can stay in the menu bar or system tray; on Linux the service runs in your desktop session.
2. **Sign in once with GitHub.** maximal uses the Copilot plan on the active account.
3. **Connect the apps and harnesses you use.** Turn on Claude Code, Claude Desktop, or Codex; connect Pi; or create a named API key for another client.
4. **Choose models and connectors.** Use the live catalog, define Modelfiles, and allow Work IQ, FigJam, or maximal’s own tools only where you want them.
5. **Use your tools normally.** maximal records request metadata and usage, applies your model setup and rules, and forwards the request to Copilot.

---

## Local APIs and model routing

maximal listens only on your computer, normally at `http://127.0.0.1:4141`:

- Anthropic-style apps use the Messages API at the root address.
- OpenAI-style apps use `/v1` for Responses, Chat Completions, embeddings, images, and model lists.
- MCP clients use connector endpoints under the same local origin.
- `/healthz`, `/readyz`, and `/health` expose process, readiness, and compatibility checks for local tooling.

The model catalog says which native transport and capabilities each Copilot model supports. maximal chooses the compatible upstream path, translates request and streaming response shapes where necessary, and keeps the model id and limits your client expects.

A Modelfile name is resolved before ordinary model mappings. Its `FROM`, aliases, context window, effort, prompt, examples, and supported parameters apply only to requests that select that name; ordinary catalog requests are untouched.

## Reversible app configuration

Each integration owns the smallest practical piece of the app’s settings:

- Claude Code, Claude Desktop, and Codex receive a local address and a dedicated key.
- Pi receives one `maximal` provider in its standard `models.json`.
- Named API connections receive independent keys and permission rows.

maximal records enough original state to restore what it changed. It preserves unrelated edits and refuses to guess when a file or managed block has changed in a way that cannot be restored safely.

## Connectors, plugins, and permissions

Work IQ and FigJam run as in-process plugins rather than separate MCP broker processes. They can provide local MCP tools to supported apps while maximal applies two permission layers:

1. **App permission** decides whether an app or named connection may use the connector at all.
2. **Tool permission** decides whether each tool is allowed, asks every time, or is blocked.

Maximal’s own `maximal_api` tool follows the same app-level gate. Connector sign-ins remain encrypted in maximal’s data directory, with sealing keys in the operating system credential store; clients receive tools, not those credentials.

## Sessions, usage, and rules

maximal records request metadata, token counts, model, client, session, provider, connector activity, and estimated AI-credit cost. It does not need prompt or response contents to build the Dashboard, Sessions, and Rules views.

A request that matches a rule is provisionally counted before it runs, so concurrent requests cannot all pass the same remaining limit. The final usage then reconciles that reservation. Depending on the rule, maximal can warn, ask, pause a session, or refuse the request until the rule resets or you change it.

Provider allowance windows remain separate: they are fetched from GitHub and shown beside maximal’s own locally enforced rules.
