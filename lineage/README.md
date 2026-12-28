# How the family tree is built and kept current

The [family tree](https://maceip.github.io/agent-coordination-orchestra/family-tree.html) shows where each agent system came from. For ten installed products it also shows how the orchestration code changed from one build to the next, found by disassembling each build and comparing it with the one before.

## What is recorded so far

| Product | Builds | Source of older builds |
|---|---|---|
| Codex | 0.79.0, 0.117.0, 0.128.0, 0.164.0, 0.174.0, 0.180.0 | OpenAI's npm packages |
| Grok command line | 1.0.62, 1.0.97, 1.0.116, 2.0.25 | Already on this Mac |
| Claude Code | 2.1.354, 2.1.355, 2.1.356, 2.1.358 | Already on this Mac |
| Antigravity, its command line, Grok Bot, Perplexity, Gemini, Google AI Edge Gallery, Claude Duet | The installed build | None found, so history starts here |

## First findings

- **Grok 2.0.25 added leases.** Twelve ownership source files are new, including `session_lease.rs` and `lease/take_back.rs`. The three earlier builds have none of the twelve. The release also adds an agent journal and a background agent host, and 21 workflow and goal files from 1.0.116 are missing. They may have been replaced or renamed.
- **Grok contains Cursor code.** Every build has a component named `xai-grok-cursor-worker`, and 2.0.25 adds `anysphere-auth`. Grok Bot ships Cursor's `@anysphere` packages. This shows shared code. It does not show the business arrangement behind it.
- **Antigravity still carries Codeium names.** Its engine has packages named `codeium_common_pb` and a line of Windsurf's prompt.
- **Codex went from 6 named orchestration parts to 102** between January and December 2026.

## How a build is read

1. The arm64 code is split into functions. Go programs keep a table of function names, which is used when present. Compiled JavaScript has no table, so it is split where each function saves its return address.
2. Every instruction is decoded far enough to resolve calls and the addresses of text and data. That links a function to the source file names and labels it uses.
3. Each function gets a fingerprint that ignores addresses. A function that only moved keeps its fingerprint.
4. Source files and functions are filed under six topics, such as ownership or messages, by the patterns in [targets.json](targets.json).

Only names, sizes and fingerprints are stored. No code is copied into this repository.

## What the numbers can and cannot show

- **New** and **missing** refer to names that running code refers to. A missing name may have been renamed, merged or optimised away.
- **Changed** means the machine code differs. A compiler or library update can cause that with no change in behaviour.
- **Claude Code** can be compared function by function, but its compiled form hides which text a function uses. Its changes cannot be tied to a feature.
- **Grok Bot** ships its coordinator as JavaScript. Its script is compared directly, since there is no machine code to disassemble.
- If a new build has none of the expected names, it is reported as unreadable and is not recorded. If most names vanish at once, the page says the layout probably changed and lists no removals.
- A build that is installed and replaced between two checks is never seen.

## Updating

`lineage/update.sh` checks all ten products. When a build is new it records it, rebuilds the page and commits the record. Pushing the commit to `main` updates the live tree. To build an offline copy after a fresh clone, follow the [viewer build instructions](../viewer/README.md#development). When nothing changed it writes nothing to the repository. The result of the last check is in `lineage/last-check.json`, which is not tracked.

A daily job named `com.agent-orchestration.lineage` runs the script at 09:00, or at the next wake. To stop it:

```sh
launchctl bootout gui/$(id -u)/com.agent-orchestration.lineage
rm ~/Library/LaunchAgents/com.agent-orchestration.lineage.plist
```

New links in the tree are not added automatically. An update can show that code changed, but where an idea came from needs a person to judge. Each link in [tree.json](tree.json) states its evidence. `lineage/lineage verify` confirms that evidence found in an installed file is still there.

[update-prompt.md](update-prompt.md) is a prompt for an agent that does this judging: it explains new builds, adds links that have evidence and writes the log entry.

To add an older build by hand, use `lineage/lineage add PRODUCT VERSION FILE DATE`, oldest first and before any newer build is recorded.
