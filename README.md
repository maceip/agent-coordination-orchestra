# How AI agents work together

[Explore Agentic Orchestration](https://maceip.github.io/agent-coordination-orchestra/) · [Open the family tree](https://maceip.github.io/agent-coordination-orchestra/family-tree.html)

The [research index](https://maceip.github.io/agent-coordination-orchestra/systems.html) maps 37 systems across four orbits. Choose a planet to see its family tree and the evidence behind each connection. The orbits group systems by topic.

## Six agents, one blank reply

A coding agent could mark a job done without writing an answer. In one case it had used up all its steps. In another it had simply returned a blank reply. Either way, the software told the rest of the team that the job was complete.

The [walkthrough](https://maceip.github.io/agent-coordination-orchestra/walkthrough.html) shows how six agents might investigate that bug. Pick a planet to see who could find the problem, who could change the code and how the answer would get back to you. Muse, the seventh planet, is inactive. The original bug came from [GG, a research project based on Antigravity](jet-ski-abb.md).

**The family tree** shows which tools share code, which ones run inside others and where developers borrowed ideas. Try Cursor to see its ties to Visual Studio Code and Grok. Pick a card to read the evidence.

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
