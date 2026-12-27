# Agent orchestration on this Mac

[Open Agent Orbit in 3D](https://maceip.github.io/agent-coordination-orchestra/) · [Open the family tree](https://maceip.github.io/agent-coordination-orchestra/family-tree.html) · [How the tree stays current](lineage/README.md) · [Viewer controls and build](viewer/README.md)

[Research log](LOG.md) · [December 25 evidence](2026-12-25-bundles.json) · [Read-only inspector](inspect_bundles.py)

**The most important distinction is who decides the next action.** The original Jet Ski swarm coordinator owns the outcome of a conversation and directs peers. The GG bulletin board can transfer a task to another member. Grok Bot's visible Node coordinator runs the desktop side of submission, state synchronization and recovery. Perplexity ships a local subagent runtime with a model and tool loop plus a separate result delivery ledger.

## App stacks

| Installed application | Electron | Stack | Coordination evidence |
|---|---|---|---|
| [Claude Duet 1.261217](claude-duet.md) | No | AppKit, SwiftUI, WebKit and JavaScriptCore | Coordinator model settings, channel engine, linked Mac hosting, XPC computer use and artifact host |
| [Eloquent 1.6.3](google-edge.md) | No | Flutter, Dart, native Mac APIs, LiteRT-LM | Speech processing and text generation stages |
| [Perplexity 26.51.1](perplexity.md) | No | SwiftUI, AppKit, Rust, Comet Chromium and WebKit | Local subagent sessions, tool approvals, compaction, daemon bridge and result ledger |
| [Google AI Edge Gallery 0.3.0](google-edge.md) | No | SwiftUI, AppKit, LiteRT-LM and WebKit | On-device agent loop and skill loading |
| [Grok Bot 1.14.0](grok-bot.md) | Yes | Electron 43.8.9, Node.js, React and native helpers | Utility process, two prompt routes, event streams and local execution supervision |
| [Antigravity 2.43.0](jet-ski-original.md) · separate reference | Yes | Electron desktop and separate Go language server | Current binary corroborates original Jet Ski board, wake and backend symbols |

Only Grok Bot among the five requested apps embeds Electron. The additional Antigravity reference makes the separation between a desktop shell and a coordination runtime particularly clear.

## Grok Bot versus both Jet Ski lineages

| Question | [Original Jet Ski](jet-ski-original.md) | [GG with ABB](jet-ski-abb.md) | [Grok Bot desktop](grok-bot.md) |
|---|---|---|---|
| What does the coordinator own? | Briefing, division of work, membership and synthesis in native swarm mode | Manager creates records and assignments. A remote member owns a claim for a limited time. | Routing, synchronized desktop state, transport health and local execution supervision |
| Which identity matters? | Conversation, named member, creator and channel | Hub agent ID, board actor, task ID, active fence | Account and team, agent, harness, session, client nonce and replica position |
| What initiates work? | A coordinator brief, explicit message or board mention | Member creation or a matching task claim | Renderer command routed to Box or Temporal |
| How does state advance? | Board sequence and per-member read, nudge and park positions | Channel cursors, event acknowledgement and task state | Roster epoch and sequence, transcript tail, activity and task updates |
| What survives interruption? | Local board records and conversation state, subject to host behavior | Saved member identity and shared task records. A replacement can take an expired claim. | Client can reattach, reconnect and refresh its view. Remote computation continuity was not tested. |
| What does a heartbeat protect? | Wake and park concern who has unread work. No universal task lease established. | Renewal preserves the active claim on a task. | Stream probes test connectivity. Supervisor heartbeat concerns local daemon health. |
| What counts as complete? | The coordinator integrates work and replies to the human | A current holder submits a result. Archived and later turn loops differ on missing final answers. | Acceptance, transcript echo and final turn outcome are distinguishable. Backend adjudication is unknown. |
| What is the remote boundary? | Spanner board interface with remote join. Enabled service unverified. | ABB client and service with their own task contract | Gateway and server RPCs with a separate local tool runtime |

### Four events that are easy to conflate

1. **Submission accepted.** Grok's prompt acceptance checks address whether the request landed. The agent may still be working.
2. **Worker still owns work.** ABB's fence distinguishes the current claimant from a stale one. That does not measure answer quality.
3. **Computation ended.** GG's later turn loop distinguishes a final answer from reaching its step limit. Perplexity has separate diagnostics for cancellation, failure, timeout and completion.
4. **Parent received the result.** Perplexity exposes a separate delivered-result store. Grok surfaces state through a client transcript. A disconnected viewer can miss a result even when a run succeeded.

### What changes when a component disappears?

| Scenario | Evidence-backed interpretation |
|---|---|
| Grok renderer reloads | The coordinator can receive a replacement data port and send current state. This is a desktop recovery mechanism. |
| Grok gateway fails during send | The Box path accounts for uncertain delivery with a nonce, endpoint-specific retry guards and acceptance checks. |
| Jet Ski native worker parks | Its board read position and wake logic govern future attention. A parked worker may be reused. |
| ABB member loses a lease | The member cancels its run and the previous fence can no longer authorize completion. A successor may need to recompute. |
| Perplexity cannot durably record delivery | Its binary has separate persistence diagnostics for the run and delivery records. Replay behavior after restart is unknown. |
| Claude Duet shows activity from a linked Mac | Device hosting and channel activity have explicit client types. This does not identify where planning occurred. |

## Wider studies · December 26

| Study | Main finding |
|---|---|
| [Coordination history](history.md) | Bidding, shared boards and explicit halting existed by 1980. Leases and fences fill a gap those designs left |
| [Version timelines](version-timelines.md) | Jet Ski began with a board and GG added ownership. Codex began with parent and child control and is adding a board |
| [Protocols](protocols.md) | A2A and MCP Tasks track accepted work. Neither decides which worker owns it |
| [Six more desktop agents](desktop-coding-agents.md) | Three contain leases, protecting an event, a queued prompt and a folder |
| [Five readable runtimes](open-runtimes.md) | None has a lease that expires when a worker disappears |
| [Step Code and DeepSeek Harness](step-code-deepseek-harness.md) | Step Code scripts up to 1,000 workers that cannot talk. DeepSeek shares a task board with real claims that never expire |
| [Leaderless swarms](leaderless-swarms.md) | Agensh works without a coordinator, but its claims are announcements, not locks |
| [Self-improving agents](self-improving-agents.md) | Gains depend on a score the agent cannot fake |
| [Fault tests](fault-tests.md) | GG and ABB never accepted a late result in 27 runs. Work was often repeated and checkpoints did not reach the successor |

## How to read and update the log

The original baseline is the early private extraction. The later private archive tip already contains local modifications. The checkout mapping and exact revisions are in [LOG.md](LOG.md). The five app entries are static studies. The reports identify earlier field observations separately.

Run `python3 inspect_bundles.py` from this folder to print a fresh JSON inventory. The inspector reads installed bundle files and uses otool. It does not launch the apps, contact their servers, inspect credentials or read conversation data. It records SHA-256 values, framework linkage and first matching byte positions. A null offset means the literal was absent from the specified file. A changed marker can reflect a renamed file, minification or implementation change.

To compare the installed builds to this snapshot, run the following in a shell that supports process substitution.

```sh
cd ~/agent-orchestration
diff -u 2026-12-25-bundles.json <(python3 inspect_bundles.py)
```

For a new review, preserve earlier evidence, inspect changed call sites, save a dated snapshot and append the findings to the log. A daily job on this Mac checks ten installed products for new builds, as described in [the family tree guide](lineage/README.md). Pushing to `main` rebuilds both viewers and publishes them to GitHub Pages.
