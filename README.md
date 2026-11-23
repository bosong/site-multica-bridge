# Site → Multica Bridge

**English** | [中文](./README.zh-CN.md)

A userscript that turns website issues and selected page content into Multica agent tasks. It supports BugDone, Umeng APM, GitHub Issues, and manual capture on HTTPS pages. It runs in Tampermonkey and FastlaneTool Mac WebView with its native bridge.

## What is Multica?

[Multica](https://multica.ai) is a workspace for humans and AI agents to work as one team. You can assign an issue to an AI agent as you would assign it to a colleague; the agent picks up the task, executes it, reports progress and blockers, and hands the result back for review. Multica is source-available, self-hostable, and works with agents built on Claude Code, Codex, Cursor, GitHub Copilot, and other coding tools.

This userscript connects the missing step between discovering an issue in BugDone, Umeng APM, GitHub Issues, or another web page and letting an AI agent start work. It captures the context, checks for duplicates, creates the task through the Multica API, and assigns it to the selected agent.

![How Multica and Site Multica Bridge work together](./assets/multica-introduction-en.svg)

- [Multica official website](https://multica.ai)
- [Multica source repository](https://github.com/multica-ai/multica)

## Prerequisites

- A reachable Multica deployment. The official API is `https://api.multica.ai`; a self-hosted server can be configured instead.
- A Multica API token permitted to create workspace issues, plus the workspace you intend to use. Projects, agents, labels, and dates are optional depending on your setup.
- A browser with Tampermonkey, or the FastlaneTool Mac WebView with `FastlaneNativeNetwork` and `FastlaneNativeStorage` support.
- Authorization to access, process, and submit the source page data. Private systems must already be signed in, and their terms of use still apply.
- A review of the task content for tokens, cookies, secrets, and other sensitive data before it is sent to an AI agent.

For private repositories, private issue trackers, or a self-hosted Multica server, verify the current browser session, network permissions, CORS configuration, or native bridge access required by your deployment.

## Preview

![Workspace and site profiles](./assets/site-profiles-preview-en.png)

The workspace has five tabs: Capture, Create task, History, Settings, and Site profiles. The preview images use sample data.

![Task creation](./assets/ui-preview-en.png)

![Sidebar and settings](./assets/sidebar-preview-en.png)

## Install and connect

1. [Install the latest userscript](https://raw.githubusercontent.com/bosong/site-multica-bridge/main/site-multica.user.js). See the [changelog](./CHANGELOG.md) for updates.
2. Enable it in Tampermonkey and reload a matching page. Click the **Multica-AI** launcher.
3. In **Settings → Connection**, choose the official API or add a custom server, enter your API token, then click **Connect / refresh**. Your settings are saved automatically. The script reconnects on later visits to matching pages.
4. Select a default workspace, project, agent, and optional label. Project, label, and dates may be left blank.
5. In **Capture**, review the source, title, details, and attachments. Click **Next: Create task** to check and submit the final values.

The interface defaults to English. Change it at **Settings → Appearance → 语言/Language**. The choice applies immediately and is saved for future visits.

If you installed an older script under a different filename, install this version again to update the script URL. Avoid enabling both versions at once. A new installation may have separate userscript storage, in which case you must reenter the connection details or import exported site profiles. The current script retains legacy storage and BugDone duplicate markers where the host allows access.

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

## Creating tasks and viewing history

The script checks local links and searches for an exact duplicate before preparing attachments and creating a task. If search results are uncertain, it stops instead of risking a duplicate. BugDone keeps its existing `[BugDone:<ID>]` marker. Other configured sites use stable source keys. Manual tasks have no business ID, so duplicate detection across devices is limited.

Captured and local attachments can be previewed and removed. Images and TXT files open in the preview; upload failures stop task creation. Umeng summary TXT includes up to two stacks with 40 lines each. If BugDone compression fails, the script asks you to select the original image instead of uploading it silently.

**History** keeps up to 100 local submissions. Filter by site, refresh Multica status, or open the source detail page. Removing a history record does not delete the Multica task. To query tasks from another API or workspace, switch to that connection. **Keep creating** clears the form after a successful submission.

## Capture and appearance settings

The main capture switch pauses automatic capture while keeping existing content and drafts. Individual site switches share their state with Site profiles. Choose default compressed or original images, summary or full logs, and whether new drafts include captured attachments automatically. Per-task choices remain available.

**Reset preferences** restores task defaults, capture format choices, layout, launcher position, and shortcut. It keeps server details, token, history, site profiles, capture switches, attachments, the current draft, and the language choice. If cached workspace options are unavailable, defaults are selected at the next connection.

Choose a floating panel or sidebar. The launcher can be dragged and its position is saved. The sidebar can shift the source page and configured detail containers; closing it restores the page layout. **Open Multica** attempts to launch the desktop app and falls back to [multica.ai](https://multica.ai). FastlaneTool must support forwarding the `multica://` protocol for the desktop handoff.

## Mac WebView and permissions

Without `GM_xmlhttpRequest`, the script uses `FastlaneNativeNetwork` when available. Without Tampermonkey storage, it uses `FastlaneNativeStorage`, then page local or session storage. Page storage is isolated by site; cross-site settings require shared Tampermonkey or native storage. Older native bridges may require updating before uploading local files larger than 1 MiB. Browser `fetch` remains subject to the API's CORS policy.

The userscript can run on HTTPS pages (`@match https://*/*`), but capture observes only the declared APIs of enabled, matching profiles. `@connect *` allows user-configured servers and attachment domains; profile validation still restricts actual reads. Do not put tokens, cookies, private issues, or logs in the repository, screenshots, or public issues.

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

## License and use

Licensed under the [MIT License](./LICENSE). This is an independent third-party project with no official affiliation with Multica, BugDone, Umeng, or GitHub; their trademarks belong to their owners. The author recommends non-commercial use, while the license defines the granted rights.

Only process data you are authorized to use and follow applicable law and platform terms. Task content, logs, and attachments may be sent to the configured service and agents. Review sensitive data before submitting. The software is provided as is, without warranty; liability is limited as described by the MIT License and applicable law. For rights concerns, [open an issue](https://github.com/bosong/site-multica-bridge/issues) or contact the author.
