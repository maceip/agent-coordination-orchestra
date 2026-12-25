# Jet Ski · original extraction and the Spanner interface

**Reference** `~/GG/jetski-priv` · [source history](LOG.md) · [modified board](jet-ski-abb.md)

## Which evidence belongs to Google?

The earliest private snapshot contains recovered function names and analysis of the Antigravity 2.32.1 Go language server. I checked the symbol list directly at commit `6a63b02`. The current archive contains additional code written later. The reconstruction's Go bodies and tests cannot establish the exact implementation in Google's service.

The later [command trace](../Downloads/gg/06-reports/ORCHESTRATION-COMMAND-TRACE.md) covers Antigravity 2.41.1. It ties three creation paths to the same AgentManager interface using call sites. This is stronger evidence of control flow than a package name alone. The following describes that trace, with the older extraction and installed 2.43.0 checked separately.

## Who decides what happens next?

| Path | Decision maker | Identity and state | How work resumes | Retirement |
|---|---|---|---|---|
| Teamwork | Model dispatching named subagents | Conversation lineage in a file-backed subagent hub, conversation messages and handoff artifacts | Explicit dispatch or messages to a recipient | Generic kill can cascade down the hierarchy. Some roles retire at handoff. |
| Native swarm | Coordinator owns the user outcome. Members make progress through board interactions. | Named member mapped to a conversation, creator, role, channels, desired state, model and read positions | Mentions, unread board heads and the wake engine | Kill targets a member. Its helpers can remain alive. |
| Dynamic workflow | Python controller | Agent handles, phase, workflow step and typed results | Script awaits a result, runs branches in parallel or advances a pipeline | Cancellation and lifetime follow the workflow and retained handles. |

All three can create conversations. Only the native swarm trace establishes the roster, board and wake cycle. A shared document or conversation message alone does not establish membership. The 2.41.1 report's sections 2–7 and [role study](../Downloads/gg/06-reports/WORKER-ROLES-AND-RULES.md) describe the differences.

## One native swarm assignment

1. **Open or create.** The registry resolves a board reference and anchor. Backend selection is separate from the model's worker brief. The coordinator manages membership and directs the final response to the human.
2. **Create a conversation.** The shared agent manager starts a board-aware worker with a name, role and relationship to the member that added it. Membership and the individual conversation have separate identities.
3. **Dispatch.** A post resolves its channel and mentions. The trace connects post to wake-engine Flush. The board keeps a sequenced record with sender and request ID. A member can be addressed after finishing an earlier turn.
4. **Read and park.** A read advances the member's seen position through MarkSeen. A waiting worker enters Park. Last-read, last-nudged and last-blocked positions distinguish what was read, what prompted a wake and what prevented parking. A live process and an active model turn are different states.
5. **Integrate.** The coordinator interprets replies, handles gaps and composes the response. A verifier is a role described in recovered instructions. Its use is not guaranteed by the transport.
6. **Retire.** Coordinator and creator authorities constrain who can remove whom. Killing a native member does not imply a recursive kill of every helper. The generic hub uses different lineage semantics.

The original 2.32.1 function list includes `LocalAgentManager.CreateAgent`, `nativeswarm.chooseBackend`, `Registry.SpannerBackend`, filestore Post and writeCursors, and wake Engine.Park and ParkOnStop. These names corroborate the boundaries. They do not prove every later 2.41.1 behavior existed in the earlier release.

## Remote Spanner board and observed storage

| Question | Finding | Evidence level |
|---|---|---|
| Does the original recognize a remote board? | Yes. A Spanner backend selector, board reference and conversation join language exist. The design allows joining a swarm on a remote board. | Recovered symbols and current binary strings |
| Can this Mac build actually create a Spanner board? | Unverified. The binary also carries an unsupported-build error. Those two strings can coexist in one client. | Static, no live creation |
| What did the earlier remote devbox run use? | Its anchor reportedly selected local files on the remote host. Host placement and board storage are independent. | [December 17 closeout](../Downloads/gg/ANTIGRAVITY-SWARM-SPANNER-CLOSEOUT.md), earlier observation |
| What is present on this Mac? | On December 25, all 13 matching swarm anchors selected local storage and none contained a populated db field. These anchors can span releases. | Direct aggregate of backend fields only |
| What is Google's physical schema? | Unknown. The adjacent inferred SQL is a hypothesis. | No schema verification |

The current **2.43.0** language server SHA-256 is `f99dd61feaf00864f1a22759ff58969b4b9329b81f28ceaef5b24665b5b8fa30`. It includes the choices auto, spanner and local, the join description, the unsupported-build message, filestore paths and wake symbols. Searches for the standard Go Spanner module, Google Spanner v1 namespace and Spanner service hostname returned no matches. An indirect service or a differently configured build remains possible.

The earlier storage report describes `swarm.json` as the anchor, `members.json` as roster and cursor state, `board.jsonl` as the ordered message stream and an optional plan. Message request IDs support duplicate suppression. A per-member position tracks readership. These serve different purposes from the lease on a transferable work item in ABB.

**Evidence that would settle live Spanner use** would include an authorized run with an explicit Spanner anchor and successful cross-host observation of the same board. No such run was performed for this entry.
