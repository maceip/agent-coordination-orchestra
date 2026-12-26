# What happens when parts of a GG team fail

Task ownership held in every fault tried: no late worker replaced a successor's result, and no task was lost. Recovery around it was weaker. Work was often done twice, checkpoints did not reach the next worker, and some of the worker's log lines gave a wrong account of what had happened.

These are live tests of the later GG member runtime (`b500d504`) against a real ABB server (`fc312b2`), run on this Mac on December 26. Nine scenarios ran three times each. All 27 runs completed, and each scenario ended the same way every time.

**No model was involved.** Each worker's job was to post a checkpoint, append one line to a file and wait. The tests measure ownership and recovery. They say nothing about the quality of an agent's work.

| What was broken | Final result | Times the work ran | Observed |
|---|---|---|---|
| Nothing | Correct | 1 | |
| Worker killed mid-task | Successor's | 2 | Taken over after 2.67 to 2.68 s |
| Worker frozen past its lease, then resumed | Successor's | 2 | The late result was rejected |
| Server's reply to "done" lost | Correct | 1 | Worker logged that it had failed |
| One lease renewal lost | Successor's | 2 | A healthy run was cancelled |
| Server's reply to "claim" lost | Correct | 1 | Nobody worked for about 2.99 s |
| Board killed and restarted on the same file | Successor's | 2 | The task survived, the first run was cancelled |
| Lead process killed | Correct | 1 | A restarted lead read the result |
| Two processes sharing one saved identity | Second one's | 2 | The older claim was rejected |

The lease was three seconds, so waits are roughly one lease. GG's default is five minutes, and waits there would be longer in proportion. That is an inference and was not timed.

## Four gaps in the client

Paths are under `orchestrator/cortex/core/native_swarm` at `b500d504`.

1. **A successor does not see the checkpoints.** The first worker's note was on the board, but the second worker's job received only the ID, title and body. `Client.Claim` discards the notes in the server's reply, and `member.Task` has no field for them. The log line "a successor takes it with the checkpoints" (`member/member.go:241`) is not true of this runtime.
2. **One lost renewal ends good work.** `renewLoop` treats any error as a lost lease. A single dropped request cancelled a run whose lease was still valid. The task then sat claimed for about two seconds until the lease ran out.
3. **A finished task can be logged as failed.** After a lost reply to "done", the worker retries, is refused because the task is already done, and logs that the lease "returns it to the pool" (`member/member.go:339`). The board said done. ABB accepts an `idem` key that would let the retry return the first answer. `Client.Done` does not send one.
4. **One rejection code is not recognised.** `IsFenceLost` checks only for `not_holder` (`board/abbstore/client.go:58`). A worker with an outdated fence gets `stale_fence`, so it retries and logs the same wrong message. The board still refused it.

Gaps 3 and 4 affected only the log. The board's record was right each time.

## What a fence cannot do

The work ran twice in five of the eight fault scenarios, and the fence worked in all of them. It decides whose result counts. It cannot undo an email, a payment or a pushed commit made by the first worker. An outside action needs its own duplicate protection, for example a key built from the task ID.

## A second board for comparison

Qwen Code's Agent Board was tested with a claim followed by 20 seconds of silence. No other worker could take the task over. ABB's successor was working within one lease. Details are in the [runtime study](open-runtimes.md#qwen-code).

## Limits

- One computer, local network, one task at a time. No partitions, clock changes, disk faults or load.
- The board was killed between writes. A kill in the middle of a write was not attempted.
- Three runs show that an outcome repeats. They do not give a failure rate.
- Jet Ski, Grok Bot and the other desktop apps were not tested.

The [harness and its instructions](fault-lab/README.md) and the [raw results](fault-lab/2026-12-26-results.json) are in this repository. GG and ABB were tested from exported copies, and neither checkout was changed.
