# Five runtimes whose behaviour can be read

In all five, starting a child agent is well supported and proving that it finished properly is weak. None has a lease that expires when a worker disappears.

| Runtime | Version read | Source |
|---|---|---|
| Codex | 0.180.0, December 23 | `cc8ab2ea` |
| OpenCode | 1.19.6, November 17 | `f4e363c8` |
| Goose | 1.44.0, July 23 | `876555f8` |
| Qwen Code | 0.29.1, November 29 | `07d45cb7` |
| Claude Code agent teams | Public documentation, read December 26 | Not source |

| Question | Codex | OpenCode | Goose | Qwen Code | Claude Code teams |
|---|---|---|---|---|---|
| Unit of work | Child agent in a tree | Child session | Delegated task | Teammate and task files | Teammate and shared task list |
| Where is live state? | In memory, with saved parent links | In memory, sessions saved | In memory | JSON files with locks | Lead session, with JSON inboxes |
| How does a result return? | Queued to the parent without starting a turn | Tool result, or injected later | The parent calls `load` | Mailbox | Idle notice with the final answer or error |
| Worker disappears | Parent link remains | Job lost on restart | Task cancelled | Tasks freed if the leader notices | Task may stay in progress |
| Exclusive claim? | No task claim found | One parent owns it | One parent owns it | Yes, under a file lock | Yes, under a file lock |

## Codex

- There are three generations of agent tools. At this version `multi_agent` is deprecated but on, `multi_agent_v2` is stable but off, and the message board is under development and off.
- When a child ends, its result is queued to the parent with `trigger_turn` set to false. If that delivery fails, the code records a debug message and a metric ([completion.rs, lines 122–147](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/agent/control/completion.rs#L122-L147)). The parent is not told.
- Third-generation workers must report success themselves. The runtime returns early instead of reporting for them (line 99). A worker that finishes without reporting looks the same as one that is still quiet.
- The V2 wait tool answers "Wait completed." when any mail arrives. That does not mean the awaited work is done.
- The board stores channels, threads, posts and subscriptions in SQLite, and rejects duplicate request IDs. I found no claim, lease or fence in it. It is a place to talk, not a place to own work.

## OpenCode

- A child session can be resumed by its task ID. Nesting is limited to depth 1 by default. Background work needs an experimental flag.
- The job registry's own comment is unusually candid: entries are "intentionally not durable", and restart recovery needs "a separate durable ownership slice rather than pretending this registry has those semantics" ([background-job.ts, line 114](https://github.com/sst/opencode/blob/v1.19.6/packages/core/src/background-job.ts#L114)).
- An error on the reply itself is reported as a failure. Otherwise success is judged from the reply's parts. If any tool part in the final message ended in error, the child is reported as failed. If the message has no text, the child is reported as complete with an empty string.
- Errors while delivering a background result are ignored (`task.ts`, line 253).

## Goose

- Background tasks live in memory and are cancelled at shutdown on a best-effort basis.
- If the event stream fails, the subagent handler logs the error and leaves the loop, then builds a final answer from whatever messages exist ([subagent_handler.rs, line 221](https://github.com/block/goose/blob/v1.44.0/crates/goose/src/agents/subagent_handler.rs#L221)). With no text, that answer is the sentence "No text content in last message". The parent can receive a crash as an ordinary result.

## Qwen Code

- Teammates claim tasks from JSON files under a lock. When a teammate reaches a final status, the team manager puts its tasks back.
- Locks go stale after five seconds. That protects a file write. It is not a limit on how long a teammate may hold a task.
- A separate Agent Board command has no expiry. In a live test with the 0.29.1 command line in an empty home folder:
  - Two simultaneous claims produced one winner and one refusal.
  - Twenty seconds after the winner went silent, a second worker could neither claim nor complete the task.
  - A different process using the winner's name completed it. The name is a label, not a credential.

## Claude Code agent teams

The documentation calls this experimental and off by default. It states the limits plainly: a teammate may fail to mark a task complete, which blocks the tasks that depend on it. Exiting and resuming leaves in-process teammates stopped. The lead cannot be replaced. An idle notice carries the final answer, or the error text if the turn ended on an API error, so the lead can tell the two apart.

## Against GG

GG's later loop returns `ErrNoFinalAnswer` when a turn ends without an answer. Codex, OpenCode and Claude Code do pass errors up to the parent. In what I read, none of the five treats an empty answer as a failure: Codex sends an empty result, OpenCode returns an empty string and Goose substitutes a sentence. GG also has the lease the others lack. It shares their weakest point: the [fault tests](fault-tests.md) show its worker misreading the outcome of a lost reply.

## Evidence limits

These are readings of source, not runs, except for the Qwen board. The conclusions about Codex, OpenCode and Goose errors follow from code paths that I did not trigger. Goose's version is five months old, and its main branch has moved on.
