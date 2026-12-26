# How the coordinators changed between releases

Each row says what was examined, because the depth differs. A symbol list, a traced call path and a string offset are different kinds of evidence, and an apparent change may only be a change in what was looked at.

## Jet Ski inside Antigravity

| Version | What was examined | What it shows |
|---|---|---|
| 2.32.1 | Recovered function names at archive commit `6a63b02` | Native swarm registry, file store, Spanner factory and wake engine are named |
| 2.41.1 | Command trace and storage study in the GG checkout | Three creation paths reach one AgentManager. The study found the Spanner factory unset |
| 2.43.0 | Binary markers, December 25 snapshot, language server `f99dd61f…` | Board choices, join text and the unsupported-build message are present |
| 2.43.1 | Same markers, December 26, language server `fe6d2adc…` | Every tracked marker is at the same byte offset as in 2.43.0 |

From 2.43.0 to 2.43.1 the build, version and file hashes changed. Identical offsets suggest that the tracked region did not move. They do not prove that behaviour is unchanged. The other five apps in the December 25 snapshot were identical on December 26.

## The Go reconstruction and ABB

Most of this history was committed on a single day, so commit dates show the order in which work was recorded, not how long it took.

| Commit | Date | Change |
|---|---|---|
| `6a63b02` | 2026-12-16 | Imported the reverse-engineering stages |
| `4f9abce` | 2026-12-16 | Rebuilt the engine in Go |
| `b258811` | 2026-12-16 | Connected the board interface to ABB |
| `418edae` | 2026-12-16 | Let members run on other computers |
| `0cf2c3c` | 2026-12-16 | Ran members as standing launchd services |
| `b6077d5` | 2026-12-16 | A turn with no final answer returns `ErrNoFinalAnswer` |
| `83595dd` | 2026-12-19 | Merged the standing fleet with the completion fix |

The direction is from messages between members, to exclusive task ownership, to honest completion. The [fault tests](fault-tests.md) cover the later GG tree at `b500d504` and show which gaps remain after those steps.

## Grok Bot 1.11.1 to 1.14.0

| Topic | 1.11.1 graph | [1.14.0 study](grok-bot.md) |
|---|---|---|
| Execution daemon | Names the messages worker as the daemon | The local daemon and a dedicated Mac Messages worker are separate |
| Provisioning | Shows CLAIMED → RUNNING | That transition could not be verified in the Node coordinator |
| Prompt routes | Does not show the current pair | Two paths, Box and Temporal |

The older source is a diagram and the newer one is a reading of the bundle. Some of these differences may be corrections rather than product changes.

## Codex

This is the only public history here, so each row can be checked. It lists the first `x.y.0` tag that contains the file or enum value. Point releases between those tags were not checked.

| Tag | Date | First appearance |
|---|---|---|
| `rust-v0.79.0` | 2026-01-07 | `core/src/agent/control.rs`, one place that controls child agents |
| `rust-v0.117.0` | 2026-03-26 | `multi_agents_v2.rs`, a second set of agent tools |
| `rust-v0.127.0` | 2026-04-30 | `agent-graph-store`, saved parent and child links |
| `rust-v0.164.0` | 2026-10-23 | `message-board`, channels and threads |
| `rust-v0.174.0` | 2026-12-04 | `MultiAgentVersion::V3`, workers that report their own success |

The date for 0.127.0 is its commit date because that tag has no GitHub release. The other dates are release dates. A file arriving in the source does not mean users had the feature: at 0.180.0 the message board is still marked under development and is off by default.

Jet Ski started with a board and the GG work added ownership. Codex started with parent and child control and is adding a board. The [runtime study](open-runtimes.md) finds no ownership layer in that board so far.
