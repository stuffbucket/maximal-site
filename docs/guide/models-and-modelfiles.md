# Models and Modelfiles

maximal keeps the models your GitHub Copilot plan offers in one catalog, then makes that catalog available to every connected app. **Modelfiles** let you give those models stable names and settings of your own.

## Browse and choose models

Open **Settings → Models** to see the current catalog. maximal groups models by kind—chat, decision, embedding, image, and other—and shows each model’s context window, output limit, capabilities, and reasoning support.

The catalog refreshes from GitHub Copilot. Connected apps such as Claude Code, Claude Desktop, Codex, and Pi receive the models in the format they understand.

Under **Anthropic Messages model settings**, you can also choose:

- **Haiku alias** — the model used when an Anthropic-style app asks for Haiku, including background work.
- **Sonnet alias** — the model used when an app asks for Sonnet.
- **Auto permission checks** — the model Claude Code uses for decisions in Auto permission mode.

Leave any of these on **Automatic** to let maximal choose a compatible model.

### More than chat

When your Copilot plan exposes them, maximal also serves:

- **GPT-6 Luna Decisions** (`gpt-6-luna-decisions`) on `/v1/decisions`, including the `decide` tool maximal can add to Claude Code.
- **Microsoft Decision 1** (`microsoft-decision-1`) through SystemOne on `/v1/systemone`, including the `classify` tool.
- **GPT Image 2.5 Flare** (`gpt-image-2.5-flare`) for image generation and editing through OpenAI-compatible routes and Claude Code tools. Generated files are saved privately and returned by path rather than pasted into the conversation as base64.
- **Embeddings** through the compatible local API route.

The first billed image-tool call asks for approval, and billed model operations participate in your Rules. Availability follows the models and capabilities GitHub Copilot reports for the active account.

### How reasoning effort is chosen

For an ordinary model requested through maximal&rsquo;s Anthropic Messages endpoint, maximal chooses effort in this order:

1. the effort the app sends, such as Claude Code&rsquo;s `/effort` choice;
2. otherwise, maximal&rsquo;s per-model `modelReasoningEfforts` setting;
3. otherwise, `medium`.

It then moves that choice to the nearest level the selected model supports. If two levels are equally close, it uses the lower one. Claude models do not accept `none` or `minimal`, so those become `low`. Codex already sends effort through its OpenAI-style route and maximal passes it through.

A Modelfile that sets `PARAMETER reasoning_effort` is an explicit model setup, so its value replaces the app&rsquo;s effort whenever the app requests that Modelfile name or alias.

---

## Create a model setup with a Modelfile

A Modelfile is an Ollama-compatible text file with a `.Modelfile` extension. Its file name becomes a model name that all of your connected apps can request.

For example, save this as `fast-review.Modelfile`:

```text
FROM gpt-5.4
PARAMETER reasoning_effort low
PARAMETER num_ctx 200k
SYSTEM Review the change directly. Keep the answer concise.
```

Apps can then select `fast-review` as a model. maximal sends the request to `gpt-5.4` with the context, effort, and system instruction from the file.

In the current release, `FROM` must name a Copilot **chat** model. Decision, System One, image, embedding, local-provider, and plugin-served models cannot be used as a Modelfile source yet.

Modelfiles live in maximal’s `models` folder:

| Platform | Folder |
| --- | --- |
| macOS and Linux | `~/.local/share/maximal/models` |
| Windows | `%APPDATA%\maximal\models` |
| Custom app directory | `$COPILOT_API_HOME/models` |

maximal creates and watches the folder. Adding, editing, or removing a file takes effect without restarting maximal; a new conversation or model-list refresh also rereads it.

### Useful instructions

- `FROM <model id>` — the Copilot chat model to run; required once.
- `ALIAS <name>` — another name the Modelfile should answer to; repeat as needed.
- `SYSTEM <text>` — text placed before the app’s system prompt.
- `MESSAGE system|user|assistant <text>` — example or setup turns placed before the app’s conversation.
- `PARAMETER reasoning_effort <level>` — `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, or `max`.
- `PARAMETER num_ctx <tokens>` — the requested context window, such as `200k` or `1m`.
- `PARAMETER num_predict <tokens>` — the output-token limit.
- Sampling parameters including `temperature`, `top_p`, `top_k`, `seed`, and `stop` where the selected model and API support them.
- `PARAMETER on_unsupported warn|drop|error` — whether maximal warns, silently omits, or refuses settings the selected route cannot apply. The default is `warn`.

See the [complete Modelfile reference](https://github.com/stuffbucket/maximal/blob/main/docs/modelfiles.md) for the full Ollama grammar, parameter ranges, aliases, context-window selection, and route-specific behavior.

---

## Check and manage Modelfiles

The **Modelfiles** table on **Settings → Models** shows every file, its `FROM` model, and one of four states:

- **Active** — ready to use.
- **Invalid** — the file has a syntax or value error; open it to see the line and reason.
- **Conflict** — two files claim the same name or alias, or the file name is already a real catalog model.
- **Unavailable** — the `FROM` model is missing, is not a chat model, or cannot provide the requested context window.

Open a row to see the file’s names, source model, path, settings, and any setting maximal had to switch off. The toggle moves the file into or out of `models/disabled/`; maximal never deletes it. Use **Show in files** to open the folder and edit Modelfiles in any text editor.

A Modelfile’s settings apply only when an app requests that Modelfile’s name or alias. Requests for ordinary catalog models are left unchanged.
