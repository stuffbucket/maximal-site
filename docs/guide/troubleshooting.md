# Troubleshooting and FAQ

Quick fixes for the most common snags, followed by a short section for manual and CLI setups.

## Quick checklist

1. **maximal is open:** check for maximal in your menu bar or system tray, or in your Dock or taskbar.
2. **You are signed in:** open the **Account** tab and make sure it says **Connected** next to your GitHub username.
3. **Your app switch is on:** open the **Integrations** tab and check that **Claude Code**, **Claude Desktop**, or **Codex** is switched **On** under **Apps**.

## &ldquo;I&rsquo;m signed in, but my tool gets errors&rdquo;

- **Check the Account tab:** if GitHub Copilot turns a request away (for example, if your account doesn&rsquo;t have an active Copilot plan, or needs updated terms or billing), maximal shows a banner on the **Account** tab with a link to fix it on GitHub.
- **Check your Copilot quota:** click the chart icon in the top-right corner (`⌘D` or `Ctrl+D`) and check **Usage Quotas** to see if your *Premium Interactions* quota is used up for the month.

## I didn&rsquo;t see a background warning

maximal now raises native notifications for background issues that used to be easy to miss (for example connector outages, pairing requests, or sign-in and routing problems).

- Open **Settings → Appearance** and make sure **Notifications** is on.
- If you&rsquo;re on macOS and notifications are denied or quiet, use **Open notification settings** from maximal and allow alerts for maximal.
- If notifications are off, blocked, or unavailable, check **Integrations** and **Rules** directly for status callouts and attention items.

## Codex isn&rsquo;t using maximal after flipping its switch

- **Restart Codex and start a new session:** after turning **Codex** on or off in **Integrations → Apps**, quit and reopen Codex (CLI or Desktop) and start a new local session so it picks up the change.
- **If the Codex card says &ldquo;Manual cleanup required&rdquo;:** open `~/.codex/config.toml`, remove the section between `# >>> maximal codex routing v1:` and `# <<< maximal codex routing`, then switch **Codex** on again.

## &ldquo;Enabling this app was refused&rdquo;

If an app already has its own custom gateway settings configured, maximal won&rsquo;t overwrite them. The card in **Integrations → Apps** tells you which setting conflicted so you can clear it in that tool first, then flip the switch on again.

## Work IQ won&rsquo;t connect

Open **Integrations → Connectors → Work IQ**. The status explains what&rsquo;s wrong; fix the cause, then click **Try again**:

- **&ldquo;Your organization has not approved Work IQ&rdquo;** or **&ldquo;Your account is not assigned&rdquo;** — your Microsoft Entra admin needs to approve Work IQ for your organization or assign you to it.
- **&ldquo;Your account is not licensed for Work IQ&rdquo;** — ask your Microsoft 365 admin for a license that includes Work IQ (Microsoft 365 Copilot).
- **Sign-in timed out** — finish signing in within 5 minutes of clicking **Sign in**.
- **Sign-in needs local port 12798** — another program is using that port. Quit it, then try again.

## Work IQ&rsquo;s tools don&rsquo;t show up in Claude Code

- **Check App permissions:** on the Work IQ page, make sure **Claude Code** is allowed under **App permissions**, and that **Claude Code** is switched on under **Apps**.
- **Start a new Claude Code session:** Claude Code picks up Work IQ in sessions started after you turn it on.
- **If the page says Claude Code already has its own Work IQ:** maximal doesn&rsquo;t add a second one. Remove the other Work IQ server or plugin from Claude Code to use maximal&rsquo;s.

## A Work IQ tool is refused

- **&ldquo;turned off in Maximal&rdquo;** — the tool is **Blocked**. Change it under **Tool permissions** on the Work IQ page.
- **&ldquo;needs your approval for each call, and this app can&rsquo;t ask for it&rdquo;** — the tool is set to **Asks**, and the app you&rsquo;re using (like Codex) can&rsquo;t ask you. Set it to **Allowed**, or use Claude Code, which asks you itself.

## &ldquo;Sign-in won&rsquo;t be saved&rdquo;

maximal keeps your Work IQ sign-in encrypted with a key in your system&rsquo;s credential store. If the store doesn&rsquo;t respond, you stay signed in only until maximal restarts. On Linux, install a keyring (`sudo apt install gnome-keyring libsecret-1-0`) and restart maximal; see [Install](./install.md#install-on-linux).

## Pi won&rsquo;t connect or update its models

- **Open the Pi row:** under **Integrations → Harnesses**, open Pi to see the exact file and problem.
- **Check the agent directory:** it must be Pi&rsquo;s agent directory (`~/.pi/agent` or `PI_CODING_AGENT_DIR`), not the folder containing the Pi executable.
- **Existing `maximal` provider:** choose the explicit adoption option if you want maximal to manage a provider you created yourself.
- **Invalid configuration:** maximal refuses malformed JSON, duplicate keys, symlink files, and provider structures it cannot preserve safely. Repair `models.json` or choose another agent directory under **Advanced**.
- **Manual cleanup required:** another tool or profile changed maximal&rsquo;s owned provider or restoration marker. maximal preserves the file rather than overwriting it; review that entry before reconnecting.
- **Models look stale:** open `/model` in Pi. Restart an older Pi version if it does not reload the file.

## A Modelfile doesn&rsquo;t appear as a model

Open **Settings → Models → Modelfiles** and check its status:

- **Invalid** names the first syntax or value error and its line.
- **Conflict** means another file claims the same name or `ALIAS`, or the file name is a real catalog model id. Rename or remove the duplicate claim.
- **Unavailable** means `FROM` is not a current Copilot chat model, or `num_ctx` asks for a context window maximal cannot provide.
- **Disabled** files live in `models/disabled/`; switch the row on to move it back.

File names end in `.Modelfile`, begin with a letter or digit, and use only letters, digits, `_`, `.`, and `-`. See [Models and Modelfiles](./models-and-modelfiles.md).

## A rule did not stop a request

- Open **Rules → Settings** and make sure **Enforce rules** is on.
- Check that the rule applies to the request&rsquo;s app or API key, provider, connector, capability, and model filter.
- A **Warn only** rule reports the threshold but never refuses a request.
- An **away-only** rule applies only while your computer is idle or locked.
- Provider quota cards and maximal rules are separate: GitHub&rsquo;s reported allowance does not create a rule automatically.
- If usage history is off, maximal cannot count spend toward a rule.

Open the rule&rsquo;s timeline to see which periods and requests matched it. **What if** can replay a draft over recorded usage before you save it.

## A FigJam panel won&rsquo;t connect

- Make sure **FigJam** is on under **Integrations → Connectors** and run **Set up the Figma plugin** again after updating maximal.
- In the Figma desktop app, import the `manifest.json` path maximal shows and run the matching **Maximal Agent (dev)** plugin on a FigJam board.
- Review the pairing request in Integrations or from the menu bar/system tray. **Not now** leaves it waiting; **Deny** refuses that request.
- If a panel was built for another maximal profile, import this profile&rsquo;s manifest instead.
- If the preferred bridge port is occupied, use the actual port shown on the FigJam page; maximal normally selects the next free port automatically.

## Maximal&rsquo;s own tools are missing from an app

Open **Integrations → Connectors → Maximal&rsquo;s own tools** and allow that app or named connection. The app integration must already be on, and you may need to start a new app session before its `maximal` MCP server appears.

## Frequently asked questions

**Do I need an Anthropic or OpenAI API key?**
No. maximal uses the models included in your GitHub Copilot subscription.

**Which tools have a one-click switch?**
**Claude Code**, **Claude Desktop**, and **OpenAI Codex (CLI and Desktop)** have switches under **Integrations → Apps**. **Pi** has a managed connection under **Harnesses** because maximal provisions its standard provider file rather than routing it with the same switch.

**Which apps can use Work IQ?**
maximal can add Work IQ to **Claude Code** and **Claude Desktop** after you allow each one under **App permissions**. Claude Code receives a `maximal-workiq` entry; Claude Desktop receives Work IQ through maximal&rsquo;s aggregate managed MCP entry. Other MCP clients can use the endpoint shown on the Work IQ page with a named maximal API connection.

**I used Work IQ in maximal 0.5. What changed?**
Work IQ is now built in under **Integrations → Connectors**, with nothing else to install. The old broker-managed entries and Requests panel are gone. Open Work IQ to accept the terms, sign in, and choose each app&rsquo;s access under **App permissions**; allowed connectors are projected into Claude Code or Claude Desktop through maximal&rsquo;s current connector endpoints.

**Do Rules change my GitHub Copilot plan or billing?**
No. Rules are local controls enforced by maximal. GitHub still owns your plan, allowance, and billing; maximal shows the windows GitHub reports and counts matching requests against only the rules you create.

**Can I give a model my own name and defaults?**
Yes. Create a `.Modelfile` with `FROM` and the settings you want. Its file name and any `ALIAS` lines appear in every compatible model list; see [Models and Modelfiles](./models-and-modelfiles.md).

**Does signing out of maximal log me out of GitHub?**
No. Signing out or removing an account in **Account** only removes maximal&rsquo;s saved login.

**How do I hide maximal from my Dock or taskbar?**
Open the **Appearance** tab and turn off **Always show in Dock / taskbar**. maximal will stay in your menu bar or system tray when its window is closed.

---

## Want to know a bit more?

- **Connecting manual tools (`opencode`, scripts) across restarts:** the default key shown in **Integrations → Endpoint** changes when maximal restarts. For any tool you configure by hand, click **+ Add a connection** under **Integrations → API keys** to create a named key that never changes.
- **GitHub Enterprise (`*.ghe.com`):** if your company uses a custom GitHub Enterprise Cloud data-residency URL, set `COPILOT_API_ENTERPRISE_URL` in your environment before signing in.
- **CLI diagnostics:** if you installed the command-line tool, run `maximal setup` to test your connection or `maximal debug` to print a secret-safe diagnostic summary.
