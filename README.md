# How AI agents work together

[Explore Agentic Orchestration](https://maceip.github.io/agent-coordination-orchestra/) · [Open the family tree](https://maceip.github.io/agent-coordination-orchestra/family-tree.html)

## How do the agents divide work?

The [interactive comparison](https://maceip.github.io/agent-coordination-orchestra/) shows how six tools delegate tasks, exchange messages and build on earlier work. In StepCode, for example, workers report to a script. In DeepSeek Harness, teammates can contact one another by name and claim tasks on a shared board. [Read the comparison](step-code-deepseek-harness.md).

The [research index](https://maceip.github.io/agent-coordination-orchestra/systems.html) groups 37 systems by topic. Select one to see its family tree and the evidence behind each connection.

**The family tree** shows which tools share code, which ones run inside others and where developers borrowed ideas. Try Cursor to see its ties to Visual Studio Code and Grok. Pick a card to read the evidence.

## Which agents can coordinate with one another?

Open **Browse the swarm directory** below the six profiles. The [directory data](viewer/swarm-catalog.js) covers all 37 systems in the research index and 67 additional entries reviewed on December 28, 2026. A row describes a particular product, extension, orchestrator, framework or experiment. One brand can appear in several roles.

| Evidence | Entries | Example |
|---|---:|---|
| Agents exchange findings through messages or a common channel | 23 | [Qoder CLI](https://docs.qoder.com/cli/agent-teams) can wake an idle teammate with a message. |
| Workers coordinate through a shared task board or claims | 6 | [Hermes](https://github.com/NousResearch/hermes-agent/blob/main/apps/docs/content/en/user-guide/features/kanban.md) records handoffs in a database. |
| A lead assigns or follows up on work | 18 | [Autohand](https://github.com/autohandai/code-cli/blob/main/docs/teams.md) routes all messages through the lead. |
| Parallel work under one request | 29 | [Amp](https://ampcode.com/docs/models-and-subagents) isolates workers from one another. |
| Related mechanisms outside the count | 20 | [OpenAI Swarm](https://github.com/openai/swarm) transfers control between agents. |
| Evidence still missing for that specific mode or build | 8 | The [Grok Bot client](grok-bot.md) shows activity but leaves server scheduling unclear. |

The default view includes the first two rows. A lead can participate in either. For a leaderless example, see [Agensh](leaderless-swarms.md). The survey compares documented behavior, including optional and experimental modes. The [fault tests](fault-tests.md) cover only GG with ABB. The wider list has no common benchmark.

## When two helpers do the same job

In [one experiment](fault-tests.md), a helper added a line to a file and then froze. A second helper took over and added the line again. When the first helper came back, the task board refused its late answer. The file still had two lines.

Across 27 runs, the board never accepted an outdated answer. The work itself happened twice in five of the eight failure scenarios. The tests used small programs so the same failure could be repeated without a language model.

[How to run the tests](fault-lab/README.md) · [Results from all 27 runs](fault-lab/2026-12-26-results.json)

## Inside the apps

| App or project | What happens when you ask for help? |
|---|---|
| [Google Antigravity (JetSki)](jet-ski-original.md) | A lead agent can split the work, call helpers back by name and write one reply for the team. |
| [GG research project](jet-ski-abb.md) | A helper takes a job for a limited time. If it stops checking in, another helper can take over. |
| [Grok Bot](grok-bot.md) | The desktop app checks whether your request arrived. If the connection drops, it can recover the conversation. |
| [Claude](claude-duet.md) | The app shows messages from helpers and can ask permission to use a linked Mac. |
| [Perplexity](perplexity.md) | A helper can finish its work before the main agent gets the answer. The app keeps a record of each event. |
| [Google AI Edge Gallery and Eloquent](google-edge.md) | One app lets a single agent use several skills. The other turns speech into text and can polish the transcript. |

## Other questions the studies cover

| Question | What the researchers or the code show |
|---|---|
| [How far back do these ideas go?](history.md) | By 1980, programs could share guesses on a board or bid for jobs. |
| [How have Antigravity and Codex changed?](version-timelines.md) | Antigravity started with a message board. Codex started with one agent directing helpers and added a board later. |
| [Who owns a job after a service accepts it?](protocols.md) | Two common ways of tracking requests leave that decision to the software doing the work. |
| [What do six other desktop apps share?](desktop-coding-agents.md) | Cursor reserves an event for one worker, MiniMax Code reserves a queued request and Claude reserves a folder. |
| [What if a helper disappears?](open-runtimes.md) | In five systems, the study found no timer that automatically returns an abandoned job to the team. |
| [Can helpers talk to each other?](step-code-deepseek-harness.md) | Step Code routes replies through a script. DeepSeek Harness lets helpers message each other directly. |
| [Does a team need a leader?](leaderless-swarms.md) | Up to 1,024 agents chose their own work in Agensh experiments. Two could still pick the same job. |
| [Can an agent improve its own code?](self-improving-agents.md) | Agents have raised their scores on coding tests by rewriting parts of themselves. The tests determine which changes count as improvements. |

## Evidence and updates

Most desktop studies examine files installed on a Mac. Those files can show what an app includes. They rarely tell us which features a particular account uses or how a remote service makes decisions. The [research log](LOG.md) identifies the versions, the tests and the differences between the original Antigravity evidence and later research code.

The [family tree guide](lineage/README.md) explains how a daily check compares versions of ten products. The [viewer guide](viewer/README.md) covers controls, offline use and publishing. Each push to `main` rebuilds the site.

To compare the installed Mac apps with the [December 25 inventory](2026-12-25-bundles.json), run this command from the repository root in Bash or Zsh.

```sh
diff -u 2026-12-25-bundles.json <(python3 inspect_bundles.py)
```

The [inspection script](inspect_bundles.py) reads app files and uses Apple’s `otool`. It leaves the apps closed and skips account and conversation data. A missing name may mean a developer renamed it. Check the surrounding code before drawing conclusions, save a dated copy of the results and add your findings to the log.
