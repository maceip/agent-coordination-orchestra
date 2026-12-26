# Can a swarm work without a coordinator?

Agensh shows that up to 1,024 agents can make progress on a large programming task without one. It does not show that leaderless is cheaper or better than coordinated, because its published runs do not include a coordinated team as a control. It also replaced the coordinator with a lot of shared machinery.

## How Agensh works

[Agensh](https://github.com/microsoft/Agensh) comes from Microsoft Research ([paper](https://arxiv.org/abs/2609.26781), September 2026). I read the paper and the source at `b1b4a11e` (December 15, release 1.5). Every worker runs the same loop: gather context, claim a sub-task, act, verify, merge.

| Job a coordinator would do | What does it in Agensh |
|---|---|
| Divide the work | Each worker proposes its own sub-task |
| Prevent overlap | A worker posts a `CLAIM`. Overlaps are settled by direct message |
| Hold shared knowledge | A board of typed notes such as FACT, OBSERVED, FAIL and PATCH_SUMMARY |
| Integrate | Workers merge through a Git server and resolve their own conflicts |
| Keep people moving | Timers for the deadline, idle workers and unpublished work |

**A claim here is an announcement.** In `core/board-service/shared_lessons.py` a claim is a note that expires after an hour by default. I found no check that refuses a second claim on the same work. An optional skill, off by default, ends a worker whose claim largely repeats another's.

The project does use a real lease, with a token and an expiry, in one place: `pending_leases` stops two processes from draining the same agent's notices. It chose exclusivity for message delivery and persuasion for work.

## Published results

Five hardest ProgramBench tasks, six hours, GPT-5.6-sol at high effort:

| Agents | Mean test-pass rate | Pandoc only |
|---|---|---|
| 1 | 19.31% | 33.89% |
| 8 | 20.68% | not listed here |
| 32 | 26.52% | not listed here |
| 128 | 28.78% | 50.94% |
| 1,024 | not reported | 55.06% |

- These runs had equal wall time, not equal computing. 128 agents used up to 128 times the agent-hours for about 1.5 times the pass rate.
- Eight agents barely beat one. The gain came at larger sizes.
- Release 1.5 corrects the comparison by giving each setup 96 agent-hours: one agent for 96 hours, or 16 for six. The project reports that 16 agents improve both the cost and the time frontier. The README gives this as charts. Exact figures I saw in a secondary article could not be confirmed, so they are left out.

## The strongest contrary evidence

"[Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296)" (Google Research, DeepMind and MIT, version 3, April 2026) compared a single agent with four team designs over 260 configurations and six benchmarks.

| Finding | Detail |
|---|---|
| Best case | +80.8% on financial reasoning, with a coordinator. Decentralized reached +74.5% |
| Worst case | −70.0% on sequential planning with independent agents. Every team design lost at least 39% |
| When one agent is already good | Above about 45% success alone, adding agents tended to hurt |
| Error amplification | 17.2× independent, 7.8× decentralized, 5.1× hybrid, 4.4× centralized |
| Token overhead | 58% independent, 263% decentralized, 285% centralized, 515% hybrid |

The amplification numbers are often quoted alone. The paper adds that once other measures are controlled for, error amplification has no statistically significant effect on performance. Its model explains a modest share of the variance (cross-validated R² of 0.373). Early versions covered 180 configurations, so older summaries differ.

Decentralized and centralized teams had similar overhead. In this study the shape of the task mattered more than whether there was a leader.

## Compared with the systems here

| | Coordinator | Exclusive work | If a worker dies | If the leader dies |
|---|---|---|---|---|
| [Jet Ski swarm](jet-ski-original.md) | Yes | Not established | The coordinator must notice | Not established |
| [GG with ABB](jet-ski-abb.md) | Posts tasks, need not stay | Yes, by lease and fence | Lease expires, successor takes over | Workers finish, the result waits |
| Agensh | No | No | Claim expires, others may pick it up | No leader to lose |

GG with ABB sits between the other two. Its lead can vanish mid-task without harm, as the [fault tests](fault-tests.md) confirm, yet each task still has one owner. A pull-based board with exclusive claims is already most of a leaderless swarm. What it lacks is workers that create their own tasks and check each other.

## Evidence limits

No swarm was run here. The Agensh numbers are the authors' own, on tasks chosen for being hard. Claim behaviour comes from reading the source, and I may have missed a check elsewhere in it.
