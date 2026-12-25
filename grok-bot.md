# Grok Bot 1.14.0 · what the Node agent coordinator owns

**Bundle** `com.anysphere.sand` · **Stack** Electron 43.8.9, Chromium, Node.js, React, native Mac helpers · **Method** static inspection of the installed ASAR and executable metadata on December 25.

## Conclusion

The strongest evidence points to a desktop process that routes requests, maintains the desktop's view of agents and supervises local execution. It knows about multiple agents, subagent activity, team selection, tasks, approvals and transcripts. The visible code does not establish that it selects workers, plans the decomposition of a request or adjudicates their answers. A remote system could own those decisions.

The distinction matters when comparing it to Jet Ski. The matching unit for a Grok coordinator is a combination of client transport, event projection and local execution supervision. The matching unit for a Jet Ski swarm coordinator is the role accountable for the shared objective.

## Process map

```mermaid
flowchart TD
  Main[Electron main] -->|utilityProcess.fork| C[Node agent coordinator]
  Main <-->|control and main data ports| C
  UI[React renderer via preload] <-->|renderer data port| C
  UI -->|Temporal send and status via cursor RPC| S[GrokBotService]
  C <-->|Box commands and SSE| B[Box gateway]
  C <-->|server transcript and activity| S
  C -->|supervisor heartbeat and refresh| L[Local execution daemon]
  L --> M[Machine runtime]
  L --> W[Messages integration worker]
```

Arrows summarize logical routes. The Temporal arrow shows the renderer's choice of RPC. It does not assert an unmediated renderer network socket. The diagram does not specify which server processes run inference.

## From launch to a visible response

1. **Bootstrap.** In `dist/electron-main/main-app.cjs` the service name is `sand-node-agent-coordinator`. Electron forks a utility process, constructs three message channels and transfers their endpoints along with process configuration. The other endpoints serve control, renderer data and main-process data. Main can attach a replacement renderer port. Process exit closes the ports.
2. **Composition.** `dist/node-agent-coordinator/entry.cjs` loads `main.cjs`. Its startup function validates bootstrap, binds separate frame handlers, installs crash handlers, and starts the execution supervisor, gateway transport and server-side transcript consumer. Protocol violations drive fault shutdown. Lifecycle control and user requests travel on different channels.
3. **Roster.** A background listAgents request seeds the view. Live snapshots and upserts can arrive during that request. A freshness check marks whether the seed is still current. The ordered roster logic checks replica identity, epoch and increasing sequence. It also distinguishes complete snapshots from individual updates. A delayed response cannot be assumed to reflect the latest selection.
4. **Route by agent.** The harness map distinguishes `box`, `temporal` and unsupported values. Roster changes, deletions and restored routing affect the map. A team switch resets cached selections, activity and routing and can hold commands until the new selection is ready.
5. **Send and acknowledge.** The renderer chooses the command family below. A successful acknowledgement concerns submission. The transcript echo and eventual turn outcome are separate events.
6. **Project activity.** The coordinator handles agent upserts, task changes, running-subagent flags, subagent activity, automations, transcript tails and turn failure. The UI can request a transcript window and receive batched updates. Serving a newly attached client includes current link and activity information.
7. **Recover.** A stalled Box stream triggers a liveness probe. A failed probe aborts the stream. Connection generations prevent obsolete connection attempts from becoming authoritative. The coordinator can refresh the roster and local connection after transport recovery. Recovery of a view is independent of reassignment of an unfinished task.

## Two prompt paths verified in the renderer

| Agent harness | New submission | Check acceptance | Additional evidence |
|---|---|---|---|
| Box | `box:sendPrompt` | `box:promptAcceptanceStatus` | Gateway send uses an HTTP POST. The event reader requests text/event-stream. |
| Temporal | `cursor:aiserver.v1.GrokBotService/SendGrokBotUserMessage` | `cursor:aiserver.v1.GrokBotService/GetGrokBotSendStatus` | The coordinator explicitly refuses to send Temporal prompts through the Box command path. |

“Temporal” is a literal harness identifier. It is insufficient evidence to identify a specific workflow product or its server internals.

**Example failure.** A Box send can time out after the gateway has already accepted the message. In the inspected send-accept path, a retry requires a client nonce and additional eligibility checks. A pre-dispatch failure and an uncertain post-dispatch result are treated differently. In the latter case the code requires prior evidence of deduplication for that endpoint and guards against moving the retry to another base URL. A second attempt is allowed under these conditions. Creation has its own nonce and retry logic. This is evidence of duplicate protection, without an end-to-end guarantee of exactly-once execution.

## Local execution and supervision

- The coordinator refreshes local execution connection state, touches the supervisor heartbeat, handles pause transitions and reports failed recovery. Paths for the update lease and account-generation state appear in this logic. The lease concerns the desktop runtime. It does not demonstrate a claim on a unit of agent work.
- `dist/local-exec-daemon/main.cjs` loads the separate `local-exec-machine-runtime.cjs`. The package contains shell and file operation types, tool permission handling, desktop MCP calls and a native computer-use helper named CUGrokBotService.
- `messages-worker.cjs` contains Mac Messages-specific code, including iMessage and chat database references. It is one integration worker. The daemon entry point is elsewhere.
- The package declares agent, agent-store, transcript, summarization, local-exec and MCP packages. A package dependency or an enum for MessageSubagent is weaker evidence than a call site that actually chooses a worker. I found read and projection paths for subagents. I did not establish a local swarm scheduling loop.

## Version and evidence map

The [earlier graph](../Downloads/Grok_Bot_orchestration_graph.html) identifies itself as **1.11.1**. The installed **1.14.0** still has the coordinator and daemon split. I could not verify the older graph's CLAIMED → RUNNING transition as coordinator logic in this build. The current renderer's two prompt paths and the separate machine runtime are material details missing from that diagram.

The installed [ASAR](file:///Applications/Grok%20Bot.app/Contents/Resources/app.asar) is under /Applications, outside the home directory. Locate these markers within each decoded archive member. Positions below are approximate character positions in the inspected minified strings, not archive byte positions.

| Member below dist | Search anchor | Position or purpose |
|---|---|---|
| electron-main/main-app.cjs | sand-node-agent-coordinator | 3,091,858 · service and three ports |
| electron-main/main-app.cjs | utilityProcess.fork | 3,195,620 · coordinator fork wiring |
| node-agent-coordinator/main.cjs | noteRoster | 702,284 region · harness map |
| node-agent-coordinator/main.cjs | createAgentWithRetry | 806,754 · creation replay guards |
| node-agent-coordinator/main.cjs | async sendPrompt | 809,162 · send eligibility |
| node-agent-coordinator/main.cjs | async streamEvents | 814,748 · event reader and watchdog |
| node-agent-coordinator/main.cjs | uses the cursor: wire directly | 884,931 region · Temporal guard |
| node-agent-coordinator/main.cjs | supervisorHeartbeatPath | 917,700 region · supervision |
| node-agent-coordinator/main.cjs | async function Ipe | 937,289 · process composition through end of file |
| renderer/assets/index.eager-platform-0-BvQ2Smtg.js | SendGrokBotUserMessage | 578,857 region · paired send and status choices |
| local-exec-daemon/main.cjs | local-exec-machine-runtime.cjs, messages-worker.cjs | runtime loading and worker wiring |

No application code was executed. No remote service, tool result, approval decision or restart was exercised.
