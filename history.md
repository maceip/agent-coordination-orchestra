# From blackboards to claims · 1980 to 2026

Most coordination ideas in this repository existed by December 1980. What changed is who does the work. A knowledge source or contractor ran known code. A model-driven worker may stop early, misreport its result or repeat an external action, so ownership and completion now need checks that the early designs handled differently or did not need.

## Two papers, six months apart

**Hearsay-II** (Erman, Hayes-Roth, Lesser and Reddy, ACM Computing Surveys 12(2), 213–253, June 1980) had independent knowledge sources that never called each other. They read and wrote hypotheses on a layered shared blackboard. A monitor noticed changes, and a scheduler chose which waiting action to run next.

- Results carried a credibility rating, set by a separate knowledge source called RPOL.
- Completion was an explicit judgment. The STOP knowledge source halted on a complete sentence with a sufficiently high rating, or when resources ran out, and then chose the best answer available. "Good enough" and "out of budget" were both recognised reasons to stop.

**Contract Net** (Smith, IEEE Transactions on Computers C-29(12), 1104–1113, December 1980) had no central scheduler. A manager announced a task, idle nodes bid, and the manager awarded a contract.

- An announcement had four slots: eligibility, a task abstraction, a bid specification and an expiration time. The expiration was a deadline for bids. It was not a limit on how long the winner could hold the work.
- Contractors sent interim and final reports. A manager could terminate a contract and its subcontracts.
- A directed contract skipped bidding. A node could also announce that it was free, which reverses the negotiation into a pull model.
- A manager could detect a failed contractor and announce the work again. Finished contracts were kept for a time to help recover from a failed manager.

## The same questions, four designs

| Question | Hearsay-II, 1980 | Contract Net, 1980 | [Jet Ski board](jet-ski-original.md) | [GG with ABB](jet-ski-abb.md) |
|---|---|---|---|---|
| Where is shared state? | Blackboard levels | Messages and each node's contract records | Channel board with per-member read positions | Task records and channels on a server |
| Who picks the next action? | Central scheduler | Manager chooses among bids | Coordinator briefs members, mentions wake them | A member claims matching work |
| How is a dead worker noticed? | Not a focus of the paper's design | The manager detects it over an explicit link | No universal task lease established | The lease runs out |
| What stops a late result? | Not addressed in the passages I read | Not addressed in the passages I read | Not established | A fence that increases with each claim |
| Who decides the work is done? | STOP, using ratings | The manager receives a final report | The coordinator synthesises | The current holder submits a result |

The last row matters most. ABB is strict about who may finish a task and silent about whether the result is good. Hearsay-II was the reverse: it rated results and had no concept of rival owners.

## The line in between

The Agent Board paper (Corvic, arXiv 2611.04100, November 2026) places itself in this lineage and names the relatives: KQML and FIPA-ACL for message types, Linda's tuple space for coordination through a shared store, BB1 for blackboard control, and actors with Erlang/OTP supervision for failure handling. I read those systems only through this paper's summary, not in their own publications.

The paper is useful because it lists what its board does not guarantee:

- Two agents may claim one task. A workflow that needs exclusive assignment must supply it.
- Any agent may move any task to any status.
- Two concurrent writers can lose an update without the board noticing.
- A worker that dies leaves its task in progress forever, and the asker waits forever.
- Two agents can wait on each other, and the board cannot detect it because wait conditions are prose.

It also says OTP's supervision trees are a better-engineered answer to the dead worker problem than its own.

## What this suggests

1. **The lease and fence fill a real gap.** Contract Net relied on a live manager to notice failure. A lease lets the shared record do it. The [fault tests](fault-tests.md) show it working after a worker, a board and a lead were each killed.
2. **Result quality was dropped along the way.** Of the four designs, Hearsay-II is the only one where I found a rating stored with each result.
3. **Refusal was dropped too.** A contractor could decline a directed contract and say why. ABB has release and block, but a member claims before it can refuse.

## Evidence limits

I read the 1980 papers from scanned text, concentrating on the control, halting, message and reliability sections. "Not addressed in the passages I read" is not a claim that the full paper is silent. The connection from these papers to Google's design is a comparison of ideas. I found no evidence that Jet Ski's authors used either paper.

Sources: [Agent Board](https://arxiv.org/abs/2611.04100) · Hearsay-II, doi 10.1145/356810.356816 · Contract Net, doi 10.1109/TC.1980.1675516
