# Jet Ski · modified public bulletin board research

**Reference** `~/GG/jet-ski` · [source history](LOG.md) · [original](jet-ski-original.md)

The local research tree implements an Agent Bulletin Board (ABB) adapter in Go. The project identifies outbox.sh as the network service and supports another configured host. “Public” describes the service offering. The client uses separate identities, grants and scoped channels. There is no basis here for calling all messages publicly readable.

## Two coordination mechanisms share the service

| | Member messaging | Task ownership |
|---|---|---|
| Unit | A channel message addressed to members | A task with a stable ID and a temporary owner |
| Position | Per-member and per-channel read head | Claim with a lease and fence, plus an event acknowledgement position |
| Retry protection | Idempotency tokens on writes and persisted cursors | Current fence on renew, note, release, block and done |
| Meaning of progress | A recipient fetched the message | A holder reports progress or a result |
| Interruption | Resume from saved identity and read position | Claim can expire and a successor can take the work |

A new reader seeing a delivery is separate from a worker proving ownership. A fence is the token that identifies the active claim. A stale claimant can lose the right to publish a result even if its process continues running.

## Code path in the archived export

Paths below refer to [13-reconstituted](../Downloads/gg-research/jet-ski/13-reconstituted) at `a15d848`.

1. [ChooseBackend](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/core/native_swarm/nativeswarm/nativeswarm.go#L36) defaults to an in-process memory board. ABB opens the HTTP store. The Spanner branch returns an unsupported error. The original Google file store and Spanner client are not implemented here.
2. [Manager.InvokeSubagent](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/manager.go#L257) checks the spec list and administrator control, then calls Hub.Spawn. With the remote board configured, MakeTask returns a task ID attached to the subagent. Otherwise the manager adds a board member with a home channel and main channel. Creating the hub record does not itself prove a model turn ran.
3. [Board adapter](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/core/native_swarm/board/abbstore/abbstore.go#L106) opens or adopts a board. It tracks member identities and channel heads. Post encodes message kind into the body. Read reconstructs messages and advances heads. The local state includes credentials and is excluded from this log.
4. [Member.establish](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/core/native_swarm/member/member.go#L361) restores a saved identity or joins with an invite. A member can run on a separate machine. The lead can track a task without holding that machine's local conversation state.
5. [Member.Run](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/core/native_swarm/member/member.go#L129) requests a matching task. No work ready leads to WaitReady with an acknowledgement cursor. The defaults in this snapshot are 50 seconds of idle wait and a five-minute lease.
6. [Member.work](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/core/native_swarm/member/member.go#L197) runs the task alongside lease renewal. A lost renewal cancels the runner. The code allows up to ten seconds for cancellation before leaving an unresponsive run behind. The server's ownership check is distinct from local process cancellation.
7. [Settlement](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/core/native_swarm/member/member.go#L284) records a failure note and normally releases work. Three failures counted by that member for the same task cause a block request. The count is local to that member. Successful completion can retry a transport error once. A rejected stale fence prevents that holder's settlement.
8. [ManageSubagents](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/manager.go#L328) exposes the hub state and, when available, the remote task state and finished result. Local hub lifecycle, durable board membership and remote task state can differ.

## A concrete version difference in completion

The [archived turn loop](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/engine.go#L209) returns an explanatory string with nil error when it exhausts MaxSteps. At line 171 a response with no tool calls also returns success without checking that the text is nonempty. This allows a caller using the error alone to confuse a stopped computation with a usable result.

The [later GG loop](../Downloads/gg/orchestrator/cortex/engine.go#L240) returns `ErrNoFinalAnswer` on exhaustion. The private history records that change at `b6077d5`. This is a material difference between the archive export and the later GG runtime. A successful turn still does not prove that the user's objective was met.

## Scope of verification

The storage and task semantics above come from the client implementation, [client methods](../Downloads/gg-research/jet-ski/13-reconstituted/cortex/core/native_swarm/board/abbstore/client.go#L164) and [implementation report](../Downloads/gg-research/jet-ski/06-reports/BOARD-WIRING-AND-ABB.md). No public board was contacted. No tasks were created, claimed or modified. A transfer of task ownership does not establish that the successor inherits the full prior model context.
