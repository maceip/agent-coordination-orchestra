# Agents that redesign agents

These systems search over agent designs. A design is proposed, tested and kept if it scores well. The gains on fixed benchmarks are real, and so is the dependence on having a trustworthy score. That makes [honest completion](jet-ski-abb.md#a-concrete-version-difference-in-completion) a precondition: a loop that counts a stopped run as a success will learn to stop.

## The line of work

| System | What changes | What stays fixed | Reported result |
|---|---|---|---|
| Gödel machine, Schmidhuber | Any part of itself, after proving the change helps | The proof requirement | Theoretical |
| STOP, 2024 | The scaffold that improves programs | Model and utility function | Read only through the 2026 survey |
| [ADAS](https://arxiv.org/abs/2408.08435), ICLR 2025 | New agents written in code by a meta agent | The meta agent | Beat hand-designed agents, with transfer across domains and models |
| [Darwin Gödel Machine](https://arxiv.org/abs/2505.22954), ICLR 2026 | The coding agent's own code | Model, benchmarks, parent selection | SWE-bench 20.0% → 50.0%, Polyglot 14.2% → 30.7% |
| [Hyperagents](https://arxiv.org/abs/2603.19461), 2026 | Also the procedure that proposes changes | Model, evaluation, parent selection in the main runs | Full Polyglot benchmark 0.084 → 0.267, which the authors call comparable to the Darwin Gödel Machine |

The direction is clear: each step makes one more fixed part editable. The original Gödel machine demanded proof. The Darwin version replaced proof with a benchmark, which made it practical and moved the trust into the benchmark.

## How the Darwin Gödel Machine is organised

- It keeps an archive of past agents, including weaker ones, because a poor agent may lead to a good one later.
- It picks a parent from the archive, lets that agent change its own code, tests the child and adds it if it still works.
- Improvements it found include better editing tools, handling of long contexts and a peer-review step.
- Runs are sandboxed with time limits, and the archive records each agent's ancestry.

In this repository's terms, the archive is a blackboard of agents, and each child is a task whose result is a score. The coordinator is a short fixed program, not a model.

## The case against

"[Inefficiencies of Meta Agents for Agent Design](https://arxiv.org/abs/2510.06711)" (Stanford, October 2025) tested the common propose, evaluate and repeat pattern:

- Showing the meta agent every earlier design worked worse than showing it none. Choosing parents by evolution did better.
- The generated agents behaved alike, so combining them offered little.
- On only two datasets did the design cost pay for itself, and only beyond about 15,000 uses. On the others the gain never justified the cost.

The Hyperagents authors set a limit on their own claims. Their results come from finite benchmarks with frozen models, and they "do not yet establish unbounded or self-accelerating improvement".

## What it means for orchestration

1. **None of the coordinators studied here rewrites itself.** They change by release, as the [version timelines](version-timelines.md) show.
2. **A coordination log is an unusually good training signal.** Lease expiries, repeated work and rejected fences are facts recorded by a server, not opinions of a model.
3. **The easy score is the wrong one.** Optimising for tasks marked done rewards agents that finish early. A search over coordinators would need a check that the worker cannot write.

Points 2 and 3 are my inferences. I found no paper among these that evolves lease, claim or recovery rules.

## Evidence limits

I read the abstracts, introductions and selected results of the four linked papers, and the scaffolding sections of a survey ([2607.13104](https://arxiv.org/abs/2607.13104)) for STOP and the Gödel machine. No system was run. The benchmark results are the authors' own.
