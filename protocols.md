# A2A and MCP Tasks compared with ABB

A2A and MCP Tasks describe how a caller follows work that a server has already accepted. ABB describes how interchangeable workers decide who owns the work. They address different layers. Neither public protocol replaces a lease and a fence, and ABB does not replace agent discovery or streaming.

Versions read: [A2A](https://github.com/a2aproject/A2A) 1.0.0 specification at `bdd9c9ed`, [MCP SEP-2663](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/seps/2663-tasks-extension.md) at `aa5ff743` with status Final, and ABB at `fc312b2`.

| Question | A2A 1.0.0 | MCP Tasks extension | ABB |
|---|---|---|---|
| Who creates the task? | The agent that receives a message | The server alone decides whether a call becomes a task | Any member with permission |
| Who may do the work? | The agent that was addressed | The server that was called | Any member that wins the claim |
| States | submitted, working, input-required, auth-required, completed, failed, canceled, rejected | working, input_required, completed, failed, cancelled | open, claimed, blocked, done |
| Exclusive ownership? | No such concept found | No such concept found | Lease of 1 to 3,600 seconds and an increasing fence |
| What does the time limit mean? | Not a work limit | `ttlMs` is how long the task may be kept | The holder loses the task unless it renews |
| Safe retry of a write? | Sending a message MAY be idempotent through `messageId` | Get and update act on a task ID. Creation has no equivalent key that I found | Optional `idem` key on every write except invites |
| How does the caller hear? | Polling, streaming or a webhook that may deliver twice | Polling with `tasks/get` | An event cursor that the reader acknowledges |
| Cancellation | A request, idempotent | Acknowledged only. The work may still finish | The holder's fence stops working |

## Three differences that cause mistakes

**Completed does not mean succeeded.** MCP's `completed` explicitly includes tool calls that returned `isError: true`. The `failed` state is for protocol errors. A client that reads only the status will report a failed tool call as a success. This is the same mistake as the [step-limit bug](jet-ski-abb.md#a-concrete-version-difference-in-completion) in the archived Go loop, now possible at the protocol level.

**A TTL is not a lease.** `ttlMs` bounds how long a record may be retained. It says nothing about whether a worker is alive. ABB's `ttl_s` has a similar name and a different job.

**At-least-once delivery is the caller's problem.** A2A tells clients to process notifications idempotently because duplicates may occur. Its message deduplication is optional for the agent, so a caller cannot rely on it without checking the agent.

## Where they would meet

A gateway could expose an ABB board as an A2A agent or MCP server. The protocol task would be the caller's view, and the ABB claim would stay internal. When a lease expired, the caller would still see `working` while a successor started. Neither protocol has a state for "restarted by someone else", so the caller could not tell that external actions may have happened twice. This is a design inference. No gateway was built or tested.

## Evidence limits

This compares documents, plus ABB's code. "No such concept found" means that searching the A2A specification and the SEP for lease, fence and ownership found no such mechanism. Implementations may add their own. MCP's extension currently covers only `tools/call`.
