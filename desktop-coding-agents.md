# Six more desktop agents on this Mac

Cursor, Devin, MiniMax Code, Claude, ChatGPT and Gemini all ship code for subagents or parallel sessions. Three of them contain leases, and each lease protects something different: an event, a queued prompt or a folder. "Has leases" is therefore not one capability.

This is a static reading of installed files on December 26. The apps were not launched for this study, and no account, conversation or log was read. A string in a bundle shows that code ships. It does not show that a feature is switched on.

| App | Version | Shell | Clearest coordination evidence |
|---|---|---|---|
| Cursor | 3.25.9 | Electron | Project coordinator prompt, queued subagent completions, event leases |
| Devin | 3.17.27 | Electron, on the Windsurf bundle | Subagent lifecycle fields in its protocol, plus a bundled `devin` executable |
| MiniMax Code | 3.1.27 | Electron | A coordinator with a restricted tool list, claim leases on queued prompts |
| Claude | 20.3715.0 | Electron | Worktree leases per session |
| ChatGPT | 26.1218.42203 | Electron-derived, under the name Codex Framework | Bundled Codex CLI 0.180.0-alpha.5 |
| Gemini | 1.116.5.889 | Native, Apple frameworks | Displays subagent updates sent by a server interface |

## Cursor

- One code path selects a project coordinator prompt when the agent is a background agent, in agent mode, at a project root, not a named session and not using local prompting. A feature gate must also be on.
- One tool refuses to wait: "You should NOT wait for subagents to complete. End your turn instead; completions are queued, or do parallel work." The parent is meant to stop and be woken.
- `mailbox` here is an in-memory queue of actions for one conversation. It has a size limit and throws when full. It is not a message store shared between agents.
- `leasedIds` belongs to event delivery. A reader skips or stops at an event that another reader has leased, so that two readers do not both deliver it. It does not give a worker ownership of a task.
- Run states are running, backgrounded, success, error and aborted. That is a clear separation of outcome from activity.

## MiniMax Code

- A guard sits in front of tools for a "trusted coordinator". Tools outside its list are refused with the text: "This tool is not the coordinator's. To dispatch, continue or stop work, use your assignment tools". The limit is enforced in code as well as in the prompt.
- Queued prompts are claimed with an owner ID and a 30-second lease in a local database. Renewal fails if the owner differs or the lease has passed. This is the closest match to ABB's claim in the six apps, but the unit is a queued prompt in one session, not a task open to many workers.
- Cloud background jobs carry a `lease_token` through heartbeat and finish calls. If the finish call fails, the code logs a warning at that point. I did not find what happens to the job afterwards.

## Claude

The desktop app records which session holds a git worktree, who held it last, and whether it was being rewritten when interrupted. Before releasing a half-written worktree it checks for commits that no branch refers to. The lease protects files, not a unit of work. Claude Code's agent teams are covered in the [runtime study](open-runtimes.md).

## Devin

The protocol defines `subagent_started`, `subagent_paused`, `subagent_completed`, `subagentControl` and `numLiveSubagents` under the `cognition.ai` namespace. Pausing is a distinct event, which few of the other systems here have. A 237 MB `devin` executable ships beside the extension. A name search of it returned no coordination terms, so it adds nothing to these findings.

## ChatGPT

The app's identifier is `com.openai.codex`, and it bundles Codex CLI 0.180.0-alpha.5. Its interface code refers to `multi_agent_v2`, subagent threads and thread handoffs. The framework is not named Electron, but it contains `electron.asar` and `ELECTRON_RUN_AS_NODE`, and the app ships an `app.asar`. The public Codex source at 0.180.0 is the better guide to behaviour, though the bundled alpha may differ from it.

## Gemini

Swift types describe a subagent's ID, name, conversation and processing state, along with an experiment name for showing subagent thoughts. Those type names come from a server interface, which suggests that planning happens remotely and the app displays it. No local task ownership was found.

## Repeat this reading

`python3 inspect_desktop_agents.py` prints versions, SHA-256 values and marker positions. The [December 26 snapshot](2026-12-26-desktop-agents.json) matched a second run byte for byte.
