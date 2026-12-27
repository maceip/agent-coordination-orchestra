# Step Code and DeepSeek Harness

These two open projects build swarms in opposite ways. Step Code runs many workers under one script, and the workers cannot talk to each other. DeepSeek Harness runs a small group that shares a task board and can message anyone in the group. DeepSeek's board has real exclusive ownership, but a worker that goes silent keeps its task until the lead moves it.

| Project | Version read | Source |
|---|---|---|
| Step Code, by StepFun | No release tag, December 22 | [`ed1d6c0a`](https://github.com/stepfun-ai/Step-Code/tree/ed1d6c0a8b6323ec6b0053acafe8b02e1b7e7239) |
| DeepSeek Harness, by DeepSeek | 0.4.0-rc.1, December 26 | [`a27af8b2`](https://github.com/deepseek-ai/deepseek-harness/tree/a27af8b2726eccfcbdbffc1c79b5100248bb81bc) |

## Swarm map

| Question | Step Code | DeepSeek Harness |
|---|---|---|
| Who decides what happens next? | The parent agent, or a JavaScript workflow it writes | The lead, with members claiming tasks themselves |
| How many workers? | Up to 1,000 agents in one workflow run or 1,000 tasks in one parallel call | 8 active children in a tree by default, no fixed upper limit |
| How many at once? | Workflows: 16, or two fewer than the processor count if that is lower. Parallel calls: 8 by default | The same 8. A ninth is refused, not queued |
| Can workers start workers? | No, one level only | One level by default. The limit is a setting |
| Can workers talk to each other? | No. Only the parent can reply, and only to a single background worker | Yes, by name, to anyone in the same tree. A message wakes an idle worker or restores a stored one |
| Shared task board? | No. The checklist belongs to one session and its `owner` field is a label | Yes, up to 256 tasks with dependencies, off until switched on |
| Exclusive claim? | Not needed for assigned work. Only one declared writer at a time in a workflow | Yes, by revision check |
| Worker goes silent | Failed after 30 minutes without output, and background turns have a one-hour limit by default. Workflow agents are stopped after 30 minutes | It keeps its task. No expiry |
| Program restarts | Background workers are lost. A workflow can be run again and reuses finished calls | Tasks and stored children survive. Unfinished tasks keep their old owner |
| Empty answer | Retried once, then reported as a failure | Reported as finished, with "It left no closing message." |
| Two workers edit one file | Optional separate git worktree for each worker | Shared folder. Overlapping plans produce a warning, not a block |
| Other companies' agents | Any agent configured through the Agent Client Protocol | Codex, Claude Code and Agent Client Protocol agents, one task each with no follow-up |

## Step Code

- **Three ways to delegate.** One call can run a single worker, a parallel batch or a chain that passes each result to the next. A background call returns at once and wakes the parent when it ends. At most eight background calls run per session.
- **Workflows are the swarm.** `agent()`, `parallel()`, `pipeline()` and `iterate()` run inside a sandboxed script. A run stops accepting calls [after 1,000 agents](https://github.com/stepfun-ai/Step-Code/blob/ed1d6c0a/packages/coding-agent/src/features/workflow/runtime.ts#L381). The user must opt in, but that is guidance to the model, not a barrier in code.
- **It slows down when the provider pushes back.** A rate limit cuts the number of simultaneous workers by a quarter. Four successes in a row add one back. Workflows and parallel calls in one process share this limit.
- **A failed worker does not stop the others.** `parallel()` returns nothing for that worker, and the whole run is marked `partial_failed`, not completed.
- **`iterate()` separates building from checking.** A planner, one developer and a reviewer repeat until the reviewer reports 95% coverage of the specification, or three rounds in a row bring no gain. The design is credited to the paper [Harness-of-Harness](https://arxiv.org/abs/2609.01481). The coverage figure is the reviewer model's own number, so the loop is only as reliable as that judgement.
- **The reviewer's read-only rule has gaps.** I ran the [guard function](https://github.com/stepfun-ai/Step-Code/blob/ed1d6c0a/packages/coding-agent/src/features/workflow/tool-profile.ts#L157-L235) alone against a read-only folder. It blocked the file tools, `>`, `cp` and `tee`. It allowed `sed -i`, `rm`, `git checkout` and a Python one-liner that writes. The source calls its shell check "intentionally conservative" and leaves normal command checks to the child.
- **The one-writer rule covers declared writers only.** A second worker that declares a writable folder is [refused](https://github.com/stepfun-ai/Step-Code/blob/ed1d6c0a/packages/coding-agent/src/features/workflow/runtime.ts#L450-L457). A worker that declares none has no such limit.

## DeepSeek Harness

- **A team is a tree of subagents.** The root is the lead. There is no separate member list. Team mode adds only the task board and its instructions, and is off by default.
- **Every task change needs the current revision number.** The [claim code](https://github.com/deepseek-ai/deepseek-harness/blob/a27af8b2/packages/team/agent-team/src/task-board.ts#L118-L233) allows only a ready, unowned task to be claimed. Only the owner or the lead can finish or release it, and only the lead can hand it to someone else.
- **The board does not wake anyone.** A finished task does not start the task that was waiting for it. Someone has to send a message.
- **Results can miss their reader.** When a child ends, its parent gets a notice that says whether it finished, failed, was stopped or declined. If the parent is no longer loaded, [no notice is sent](https://github.com/deepseek-ai/deepseek-harness/blob/a27af8b2/packages/subagent/subagent/src/manager.ts#L1345-L1369). The child can still be found in the parent's saved list.
- **One process only.** The project's own notes say that two processes would need a durable mailbox and leases, that a crash can lose an accepted message, and that automatic release of tasks is undecided.
- **It grew quickly.** Subagents appeared on June 21, the team runtime on August 14, and teams were merged into ordinary subagents by an October 15 design note.

### Board test

I ran the project's own board and journal code with a stand-in for the session store. No model or full program was involved, and nothing was written to disk.

| Action | Result |
|---|---|
| Two workers claim at the same moment | One wins. The other gets `TEAM_TASK_STALE_REVISION` |
| Another worker claims it 3 seconds after the winner goes silent | Refused, already claimed |
| Another worker completes it | Refused, not authorized |
| The lead reassigns it | Accepted |
| The first worker then completes it, with the old or the new revision | Refused both times |
| A worker claims a task whose dependency is unfinished | Refused, blocked |

The three-second wait is short. The conclusion that no expiry exists comes from the code, which has no timer, and from the project's list of limitations.

## Against the systems already studied

- **ABB and GG** also refuse a late result, but there a lease expires and another worker can take over without help. DeepSeek has the refusal without the expiry.
- **Qwen Code's board** let another process finish a task by using the winner's name. DeepSeek checks the calling agent itself, inside one process.
- **The [five runtimes](open-runtimes.md)** all pass an empty answer on without calling it a failure. Step Code is the first one read here that does call it a failure.
- **Agensh** claims expire but do not exclude. DeepSeek claims exclude but do not expire. Step Code avoids the question by assigning every piece of work.

## Where they come from

- Step Code states that it is [derived from Pi](https://github.com/stepfun-ai/Step-Code/blob/ed1d6c0a/THIRD_PARTY_NOTICES.md). It also adapts tool search and two skills from ZCode, which is not in the family tree.
- Its workflow switch is described in the source as ["mirroring Claude Code's opt-in surface"](https://github.com/stepfun-ai/Step-Code/blob/ed1d6c0a/packages/coding-agent/src/features/workflow/ultraloop-opt-in.ts#L2), and its delegation advice as ["adapted from Codex's spawn_agent guidance"](https://github.com/stepfun-ai/Step-Code/blob/ed1d6c0a/packages/coding-agent/src/features/subagent/tool-description.ts#L5-L6).
- DeepSeek Harness uses Pi's model library in its base installation. Its optional packages run the real Codex and Claude Code programs as children.

## Evidence limits

Apart from the board and guard tests, this is a reading of source and project documents. Neither product was installed, signed in to or run with a model. Speed, cost and answer quality were not measured. Both projects change quickly, and DeepSeek calls its own a developer preview.
