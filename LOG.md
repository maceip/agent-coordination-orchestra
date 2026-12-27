# Agent coordination research log

## 2026-12-25 · 01 · Identify both Jet Ski lineages

Ryan's reference names are preserved below. Neither literal path existed at inspection. No folders were moved or aliased. The source checkouts were read in place.

| Reference | Local evidence used | Boundary |
|---|---|---|
| `~/GG/jetski-priv` | `~/Downloads/gg-research/jet-ski-private-archive`, origin repository `maceip/jetski-priv`, baseline `6a63b0275c819da14c59d232e2832198a73dc1ee` | The initial 2.32.1 extraction contains stages 01–11. Use its original symbols for the unmodified design. |
| `~/GG/jet-ski` | `~/Downloads/gg-research/jet-ski`, origin repository `maceip/gg`, branch `archive/jetski-re-wip`, commit `a15d848043feacd5418bf0d2c7493107dfabbc8c` | Public bulletin board research in `13-reconstituted`. The older extraction materials also travel with this export. |
| GG continuation | `~/Downloads/gg`, branch `task/armory-onedir-release`, commit `b500d504d982e16d0a99cb242fffd1c97af59ade` | Later Go tree at `orchestrator`, plus the 2.41.1 command trace and the December 17 storage study. |

The private archive's current main tip is `83595dd`. Its history includes the reconstruction at `4f9abce`, ABB at `b258811`, remote members at `418edae`, the migration note at `6f4b559` and completion changes at `b6077d5`. Treating that entire directory as original would incorrectly attribute ABB behavior to Google. The archive's MIGRATED.md points to an earlier Downloads/GG layout.

The original includes a remote Spanner board interface. The available Mac evidence establishes the interface and a local backend. It does not establish a successful Spanner-backed run. The separate ABB implementation supplies its own network service and semantics.

## Recording conventions

Append dated observations for new builds. Keep the product version, source snapshot, exact mechanism, owner of state, recovery path and evidence limits together. Distinguish direct local inspection, earlier reports, code-level inferences and live observations. Keep prior versions visible when behavior changes. Store only technical metadata and findings here. Exclude credentials, environment files, private task content, transcripts, board data and copies of proprietary application code.

## 2026-12-25 · 02 · Jet Ski storage and completion

- [Original](jet-ski-original.md) separates 2.32.1 symbols, 2.41.1 traced creation paths and 2.43.0 binary markers. All 13 matching local anchors under the Antigravity brain directory selected local storage. Only aggregate backend and db-presence metadata was examined. The earlier devbox report also describes local storage on that host.
- [ABB](jet-ski-abb.md) documents independent message cursors and task ownership, fencing, leases, release, cancellation and settlement. The archived export and later GG continuation differ on step exhaustion. The former can return nil error without a final answer. The latter introduces ErrNoFinalAnswer. Neither is evidence for how Google's original handles that case.

## 2026-12-25 · 03 · Desktop routing and execution

- [Grok Bot 1.14.0](grok-bot.md) has three coordinator ports, agent-specific Box and Temporal prompt routes, an event stream, retry checks and a separate local daemon. The older 1.11.1 graph identifies a messages worker as the daemon and implies a provisioning transition. The new bundle puts Mac Messages in a dedicated worker and provides no clear evidence of that transition in the Node coordinator.
- [Perplexity 26.51.1](perplexity.md) contains local inference and tool runners, an objective-preserving context checkpoint, a parent-aware result interface and separate run and delivery records. Its launch agent was packaged but absent from the queried launchd GUI domain.
- [Claude Duet 1.261217](claude-duet.md) links Apple's native frameworks. Channel lead state, user-facing coordinator settings, linked Mac support, artifacts and computer-use services are distinguishable. Scheduling authority remains unresolved.
- [Google AI Edge Gallery and Eloquent](google-edge.md) share inference components. Gallery contains agent-loop and skill-loading markers, 11 bundled skills and a downloaded Gemma model. Eloquent contains dictation and polishing stages.

## 2026-12-25 · 04 · Reproducibility

The [six-bundle snapshot](2026-12-25-bundles.json) matched a second run byte for byte. Of the original five apps, only Grok Bot links the Electron framework. Antigravity was included as a sixth reference. The inspector captures selected files and marker positions. It does not collect desktop activity, application data or network traffic. No live agent runs or remote backend tests were performed. The source checkouts and installed apps were left unchanged.

## 2026-12-26 · 05 · Wider scope

Eight studies were added. Earlier reports and the December 25 snapshot are unchanged, and the README gained one section. Agent Orbit does not include the new studies.

- [History](history.md) uses the 1980 Hearsay-II and Contract Net papers and the 2026 Agent Board paper. KQML, FIPA, Linda, BB1 and OTP are known here only through that last paper.
- [Timelines](version-timelines.md) records Antigravity 2.43.1. Its version and hashes changed from 2.43.0, and every tracked marker kept its offset. The other five apps matched the December 25 snapshot.
- [Protocols](protocols.md) compares A2A 1.0.0, MCP SEP-2663 and ABB from their documents and code. No gateway was built.
- [Leaderless swarms](leaderless-swarms.md) and [self-improving agents](self-improving-agents.md) report the authors' own results. Nothing was reproduced.

## 2026-12-26 · 06 · Six desktop apps and five runtimes

- [Desktop agents](desktop-coding-agents.md) is a static reading of Cursor 3.25.9, Devin 3.17.27, MiniMax Code 3.1.27, Claude 20.3715.0, ChatGPT 26.1218.42203 and Gemini 1.116.5.889. The [snapshot](2026-12-26-desktop-agents.json) matched a second run. No app was launched for the study.
- An early search of Devin's bundled executable hit its time limit and returned nothing. That was first recorded as an absence, in commit `66715e0`. A complete search found the lead and sidekick design, and the study was corrected. An empty search result needs proof that the search finished.
- [Runtimes](open-runtimes.md) reads Codex 0.180.0, OpenCode 1.19.6, Goose 1.44.0 and Qwen Code 0.29.1 at pinned commits, plus the Claude Code agent teams documentation. Only Qwen's Agent Board was run.

## 2026-12-26 · 07 · Live fault tests

[Nine scenarios](fault-tests.md) ran three times each against GG `b500d504` and ABB `fc312b2`, using a deterministic job and no model. Ownership held every time. Four gaps were found in the GG client: checkpoints are not passed to a successor, one lost renewal cancels a healthy run, a finished task can be logged as failed, and `stale_fence` is not recognised. These are findings only. Neither checkout was changed. The [harness](fault-lab/README.md) was rebuilt from its written instructions and gave the same outcomes.

## 2026-12-26 · 08 · Family tree and build monitor

- The [family tree](lineage/README.md) links 32 systems through 23 relations. Each relation states its evidence and is marked as shared code, inclusion or ideas. Contract Net, Perplexity, Gemini, Google AI Edge Gallery and Claude Duet stand alone because no link was found.
- Ten installed products are now disassembled and compared build by build. Older builds were recorded for Codex from npm, and for Grok and Claude Code from this Mac. The other seven start at the build installed today.
- Grok 2.0.25 adds twelve ownership source files that none of the three earlier builds contain. This is a static reading. Whether the leases work as their names suggest was not tested.
- Claude Code changes can be counted but not tied to a feature. Grok Bot is compared as JavaScript, not machine code.
- The first topic rules filed unrelated files, such as `code_fence.rs`, under ownership. The rules were corrected and every build was recorded again before publication here.
- Rehearsals in a throwaway clone covered a new build, a repeat, a failed page rebuild, unrelated staged work and two runs at once. They found two faults, both fixed: the page did not rebuild from another folder, and the commit step tried to add an ignored file.
- A daily job, `com.agent-orchestration.lineage`, was installed on this Mac. Earlier reports were not edited.

## 2026-12-26 · 09 · Family tree layout

The tree page was reworked after looking at the tree view in [TreeMonk](https://treemonk.eu/de/), a genealogy program. It now has a light and a dark scheme that follow the system, stepped connectors, search, pan and zoom, branches that fold, and a view of one family alone. The design was rebuilt here; no TreeMonk code or images were used. The systems, links and evidence are unchanged.

## 2026-12-26 · 10 · Step Code and DeepSeek Harness

- [The study](step-code-deepseek-harness.md) maps the swarm design of Step Code at `ed1d6c0a` and DeepSeek Harness 0.4.0-rc.1 at `a27af8b2`, from source and project documents. Neither was installed or run with a model.
- DeepSeek's task board was run from its own source with a stand-in session store. One of two simultaneous claims won, and late results were refused after the lead moved the task. There is no expiry, so a silent worker keeps its task.
- Step Code's read-only guard for reviewers was run alone. It blocked file tools and plain redirects but allowed `sed -i`, `rm`, `git checkout` and a Python one-liner that writes.
- The family tree gained both systems and six links, for 34 systems and 29 links. Some cards moved down to make room. No earlier link or text changed.
- Neither product is on this Mac, so the daily build check does not cover them. Earlier reports were not edited.
