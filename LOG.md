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
