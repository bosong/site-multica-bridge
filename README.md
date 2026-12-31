# Site → Multica Bridge

**English** | [中文](./README.zh-CN.md)

Capture an issue from BugDone, Umeng APM, GitHub Issues, or any HTTPS page. Assign it to a Multica agent, follow the run, and reply from the same browser tab.

**[Install v3.1.7](https://raw.githubusercontent.com/bosong/site-multica-bridge/main/site-multica.user.js)** · [Quick start](#install-and-connect) · [Changelog](./CHANGELOG.md)

## Install and connect

1. Install [Tampermonkey](https://www.tampermonkey.net/) and the [userscript](https://raw.githubusercontent.com/bosong/site-multica-bridge/main/site-multica.user.js). The FastlaneTool Mac WebView also works with the native bridge.
2. Enable it in Tampermonkey and reload a matching page. Click the **Multica-AI** launcher.
3. In **Settings → Connection**, choose the official API or add a custom server, enter your API token, then click **Connect / refresh**. Your settings are saved automatically. The script reconnects on later visits to matching pages.
4. Select a workspace. You can save a default agent or pick one when you create the task. Project, label, and dates are optional.
5. In **Capture**, review the source, title, details, and attachments. Click **Next: Create task** to check the draft and choose **Create task**.
6. Open **AI tasks** and select the new card. If you changed sites, select **All sites** to find it.

If the launcher is hidden, press **Ctrl + Shift + M** on the page. The interface defaults to English. Change it at **Settings → Appearance → 语言/Language**. The choice applies immediately and is saved for future visits.

If you installed an older script under a different filename, install this version again to update the script URL. Avoid enabling both versions at once. A new installation may have separate userscript storage, in which case you must reenter the connection details or import exported site profiles. The current script retains legacy storage and BugDone duplicate markers where the host allows access.

## What is Multica?

[Multica](https://multica.ai) is a shared workspace for people and AI agents. An agent can take an issue, run tools, report a blocker, and return the result for review. You can use the hosted service or run your own deployment.

The bridge keeps the source link with the task and checks for duplicates before uploading attachments. It supports agents built on Claude Code, Codex, Cursor, GitHub Copilot, and other tools available in your workspace.

![How Multica and Site Multica Bridge work together](./assets/multica-introduction-en.svg)

- [Multica official website](https://multica.ai)
- [Multica source repository](https://github.com/multica-ai/multica)

## Prerequisites

- A reachable Multica deployment. The official API is `https://api.multica.ai`; a self-hosted server can be configured instead.
- A workspace with an available agent and a token that can create issues. To use the board, the token also needs access to task runs and comments.
- A browser with Tampermonkey, or the FastlaneTool Mac WebView with `FastlaneNativeNetwork` and `FastlaneNativeStorage` support.
- Authorization to access, process, and submit the source page data. Private systems must already be signed in, and their terms of use still apply.
- A review of the task content for tokens, cookies, secrets, and other sensitive data before it is sent to an AI agent.

For private repositories, private issue trackers, or a self-hosted Multica server, verify the current browser session, network permissions, CORS configuration, or native bridge access required by your deployment.

## Launcher visibility

By default, the launcher appears only on pages matched by an enabled site profile. For example, GitHub Issues pages match; repository code pages do not. Choose **Matching pages**, **All HTTPS pages**, or **Shortcut or menu only** in Settings. Press **Ctrl + Shift + M** to open the workspace temporarily; you can change this shortcut. Tampermonkey's menu can also open the workspace where supported.

Unconfigured pages do not automatically connect to the API or observe network responses. Profile and launcher changes apply to the current page immediately; reload other open tabs.

## Capture sources

| Source | Capture method | Notes |
| --- | --- | --- |
| BugDone | Observes declared BugAPI list and detail responses | Screenshots default to compressed images; optional processing status update after task creation |
| Umeng APM | Observes crash lists, details, logs, and stack trace responses | Stack trace TXT defaults to a summary; full content can be selected |
| GitHub Issues | Reads same-origin list and detail JSON | Confirms repository and issue number; keeps Markdown |
| Other configured sites | Matches pages, APIs, and fields using JSON rules | Can capture text and images from allowed origins |
| Text or blank profiles | Shows the launcher on matching pages | Captures only text actively selected by the user |
| Unconfigured HTTPS pages | Manual selection or entry | Does not observe network responses |

A configured site can also use **manual entry** without a captured issue. Tasks linked to a captured issue require its detail response so a list summary is not submitted as the full content. Umeng SPA navigation installs capture as routes change; late responses from previous pages are ignored.

In **Site profiles**, you can edit built-in rules or import and export JSON profiles, test mappings with sample responses, restore the previous version, and enable or disable profiles. Expanded observation rules are disabled until reviewed and enabled again. Profiles declare rules; they cannot run arbitrary page JavaScript or include tokens and cookies.

Profile references: [field guide](./doc/site-profile-guide.md), [BugDone](./doc/site-profiles/bugdone.json), [Umeng APM](./doc/site-profiles/umeng-apm-crash.json), [GitHub Issues](./doc/site-profiles/github-issues.json), [text template](./doc/site-profiles/example-text-page.json), [blank template](./doc/site-profiles/example-blank-page.json), [custom site template](./doc/site-profiles/example-issues.json), and [sample response](./doc/site-profiles/example-response.json).

## Preview

The board groups submissions across sites. Open a card to see what the agent tried, read its latest question, and send a follow-up. All previews use sample data.

| AI tasks across sites | Run details and replies |
| --- | --- |
| ![Four submissions with status filters and an unread question](./assets/board-list-en.png) | ![Run status, member avatars, and your own reply](./assets/board-detail-en.png) |

<details>
<summary>See activity, command details, Markdown replies, and the agent menu</summary>

| Task activity and handoff notes | Command input and output |
| --- | --- |
| ![Filter the activity log](./assets/board-activity-en.png) | ![Expand a command to inspect its output](./assets/board-steps-en.png) |

| Markdown tables and checklists | Choose a reply recipient |
| --- | --- |
| ![Session recovery test results rendered as a table and checklist](./assets/board-markdown-en.png) | ![Agent menu showing an image, emoji, and a fallback initial](./assets/agent-picker-en.png) |

</details>

<details>
<summary>See task creation, site profiles, and sidebar settings</summary>

![Review a draft, select an agent, and check attachments](./assets/ui-preview-en.png)

![Built-in capture rules and the site profile editor](./assets/site-profiles-preview-en.png)

![Sidebar settings beside a sample issue list](./assets/sidebar-preview-en.png)

</details>

## Creating tasks and following progress

The script checks local links and searches for an exact duplicate before preparing attachments and creating a task. If search results are uncertain, it stops instead of risking a duplicate. BugDone keeps its existing `[BugDone:<ID>]` marker. Other configured sites use stable source keys. Manual tasks have no business ID, so duplicate detection across devices is limited.

Captured and local attachments can be previewed and removed. Images and TXT files open in the preview; upload failures stop task creation. Umeng summary TXT includes up to two stacks with 40 lines each. If BugDone compression fails, the script asks you to select the original image instead of uploading it silently.

**Keep creating** clears the form after a successful submission.

### Track tasks across sites

**AI tasks** shows up to 100 locally recorded plugin submissions, including issues linked by duplicate detection. The board starts on the current site. Switch to **All sites** to see other submissions. Other workspace issues stay outside the board. Use the original server and workspace to refresh a task. Removing a card only removes the local record.

Filter by status and open a card to see the original issue, attachments, agent runs, public steps, and recent replies. The board prioritizes questions, failures, and blocked work. Opening a task marks new agent comments as read. Older discussions are available in Multica. Returning to the list preserves filters and scroll position.

A spinning ring appears beside **Running** in the filter, task card, detail header, and active run. Queued tasks do not animate.

The board refreshes in batches while visible. An active task checks for new steps roughly every three seconds in detail view. Idle details refresh about every 30 seconds. Polling pauses when you leave the board, hide the page, or close the panel.

### Read and reply to comments

Assignments and status changes appear in the conversation. Choose **Activity** to filter comments and events, including workflow handoff notes when available. Choose **Conversation** to return to your draft.

Expand the elapsed time or **Steps** above an agent reply, then open a step to see its text, command input, or output. Runs without a linked reply appear separately. The server controls access to tool details. Long values are marked when truncated. The script masks common credential patterns. Review logs for sensitive data before sharing.

**Screenshot** shows the system shortcut. Try `⌃⇧⌘4` on macOS, `Win + Shift + S` on Windows, `Ctrl + Shift + Show windows` on ChromeOS, or `PrtSc` on Linux. Copy the capture, then paste in the reply box with `⌘V` or `Ctrl + V`. Select the filename to preview it or × to remove it. Upload starts when you send your reply.

Task details render Markdown in agent and member replies, including headings, emphasis, lists, checklists, quotes, tables, links, inline code, and code blocks. Wide tables and long code scroll horizontally. Raw HTML stays visible as text. External images appear as links. [Preview Markdown replies](./assets/board-markdown-en.png)

Reply on the same issue, attach a file, paste a screenshot, or quote a page link, selected text, or a captured issue. Drafts stay separate for each task during the current page session. The reply menu defaults to the current agent. A direct reply to an agent comment defaults to its author. Choose another workspace agent to address that draft to them. The selection resets after a successful send. It leaves the issue assignee and default agent unchanged.

**Add to run** verifies the active agent and requires a compatible run and a text message without attachments or a parent comment. Multica determines whether a regular reply triggers more work. If delivery is uncertain, refresh and check the thread before sending again.

### Agent avatars and reply identity

Agent menus show the Multica avatar for each option and the selected agent when creating tasks, setting a default agent, or replying. Cards, runs, and agent comments use the same image or emoji. If an avatar is missing or fails to load, the first letter of the name appears. Opening the panel or switching to task creation, Settings, or the board checks for avatar changes if the cache is at least a minute old. Use the refresh button in the panel header for an immediate update. [Preview the agent menu](./assets/agent-picker-en.png)

With a personal access token, you post as the member who owns the token. The reply menu selects the recipient. Task details show each member’s name and avatar and mark your replies with **(you)**. The confirmation includes the member’s name when available.

Opening a discussion with member replies loads your profile and the current workspace’s member list. Display information stays in page memory. If a profile is unavailable, the board uses the name on the comment or the first six characters of the member ID.

## Capture and appearance settings

The main capture switch pauses automatic capture while keeping existing content and drafts. Individual site switches share their state with Site profiles. Choose default compressed or original images, summary or full logs, and whether new drafts include captured attachments automatically. Per-task choices remain available.

**Reset preferences** restores task defaults, capture format choices, layout, launcher position, and shortcut. It keeps server details, token, history, site profiles, capture switches, attachments, the current draft, and the language choice. If cached workspace options are unavailable, defaults are selected at the next connection.

Choose a floating panel or sidebar. The launcher can be dragged and its position is saved. The sidebar can shift the source page and configured detail containers; closing it restores the page layout. **Open Multica** attempts to launch the desktop app and falls back to [multica.ai](https://multica.ai). FastlaneTool must support forwarding the `multica://` protocol for the desktop handoff.

## Mac WebView and permissions

Without `GM_xmlhttpRequest`, the script uses `FastlaneNativeNetwork` when available. Without Tampermonkey storage, it uses `FastlaneNativeStorage`, then page local or session storage. Page storage is isolated by site; cross-site settings require shared Tampermonkey or native storage. Older native bridges may require updating before uploading local files larger than 1 MiB. Browser `fetch` remains subject to the API's CORS policy.

The userscript can run on HTTPS pages (`@match https://*/*`), but capture observes only the declared APIs of enabled, matching profiles. The script explicitly lists `api.multica.ai` and `static.multica.ai` for official avatar requests and redirects. Tampermonkey may still ask about other hosts covered by `@connect *`, including self-hosted servers and attachment domains. Do not put tokens, cookies, private issues, or logs in the repository, screenshots, or public issues.

## Development

Requires **Node.js 22.14.0 or newer**. The distributable is the single generated `site-multica.user.js` file. Edit `src/`, then build and commit both source and generated output.

```bash
npm ci
npm run build       # Generate the installable userscript
npm run dev         # Rebuild when source or package.json changes
npm test            # Build and run the test suite
npm run check       # Check syntax, metadata, and generated output
npm run test:watch  # Test the watcher separately
```

`package.json` is the version source. The release bundle has no runtime imports, CDN dependency, or `eval`. The build also creates the page-world bundle and test artifacts under `.generated/`. See the [architecture notes](./doc/architecture-v3.md) and [implementation plan](./doc/plans/2026-10-28-v3-modular-source.md).

To regenerate the seven preview pages with sample data, run `node scripts/render_readme_previews.mjs /tmp/bridge-en --en`. For Chinese, use a separate output directory and omit `--en`. The script uses the panel styles and board components without connecting to Multica. Capture each page at the viewport size listed in the script.

## License and use

Licensed under the [MIT License](./LICENSE). This is an independent third-party project with no official affiliation with Multica, BugDone, Umeng, or GitHub; their trademarks belong to their owners. The author recommends non-commercial use, while the license defines the granted rights.

Only process data you are authorized to use and follow applicable law and platform terms. Task content, logs, and attachments may be sent to the configured service and agents. Review sensitive data before submitting. The software is provided as is, without warranty; liability is limited as described by the MIT License and applicable law. For rights concerns, [open an issue](https://github.com/bosong/site-multica-bridge/issues) or contact the author.
