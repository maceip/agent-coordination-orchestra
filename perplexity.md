# Perplexity 26.51.1 (196) · local execution and result delivery

**Stack** Native SwiftUI and AppKit, Rust via UniFFI, embedded Comet Chromium and WebKit. Electron was absent. The [framework directory](file:///Applications/Perplexity.app/Contents/Frameworks/) contains 164 top-level frameworks. That number is a packaging count, not the number of agents or processes.

## Strongest evidence of a local subagent

The local subagent framework contains a runtime, session manager, model-turn runner, inference executor, tool-call runner, context compactor and final-result instruction. Diagnostics distinguish started, completed, failed, cancelled, timed out and privacy refused. The daemon bridge contains start and cancel actions, progress and result records, approval types and persistence failures for a run ledger and delivered results. This goes beyond a UI that displays agent status.

### Ownership by component

| Component | Concrete evidence in this installation | What it establishes |
|---|---|---|
| LocalComputerCore | Links LocalSubagentCore, LocalInferenceCore and ComputerRuntimeKit. Embedded names include XplatAcceptedTurnCompletion, XplatAcceptedTurnCleanup, XplatRuntimeGeneration, InferenceRecovery and Approvals. | The app has an integration point for turn lifetime, inference and local delegation. |
| LocalSubagentCore | LocalSubagentManager, LocalSubagentSession, LocalSubagentResourceMonitor, BuiltInLocalSubagentEngine and LocalAgentRuntime | Local session and resource management exist. No concurrency ceiling was confirmed. |
| LocalSubagentCore | LocalAgentModelTurnRunner, LocalAgentModelTurnExecutor, LocalAgentInferenceAttemptExecutor, LocalAgentToolCallRunner and LocalAgentToolCallExecutor | Model turns, inference attempts and tool calls are separate execution concepts. |
| LocalSubagentCore | LocalAgentContextCompactor, LocalAgentContextCheckpoint, progress reporter and session logger | Continuation and progress have separate representations. A diagnostic describes retaining the objective outside the checkpoint. |
| DaemonConnectionsCore | Links LocalSubagentCore. DaemonXPCTransport, DaemonXPCClient, HTTPLocalSubagentService, StartLocalSubagentAction and CancelLocalSubagentAction | There are app and daemon message types plus HTTP service integration. The exact route for each request was not traced live. |
| DaemonConnectionsCore | LocalSubagentToolApprovalRequest, approval decision, response validator, missing-parent and completion-conflict errors | Approvals, parent identity and result validation have explicit representations. |
| DaemonConnectionsCore | SubagentRunLedger, SubagentAppDeliveredStore and separate persistence-error diagnostics | Run state and result delivery are recorded independently. Crash-safe exactly-once delivery remains unproven. |
| ComputerRuntimeKitFFI | Rust paths for execution manager heartbeat and lifecycle, worker and SSE connector, local_subagent grants, privacy, session, provider and HTTP service | A Rust execution layer has explicit local-subagent support. Swift and Rust references alone cannot establish that every request passes through both. |

### Likely lifecycle from the linked components

1. A parent initiates local work. The app can receive a start action, identify a subagent session and check privacy or approval requirements.
2. The runtime can attempt inference, parse tool requests, call approved tools and report progress. Turn and tool execution have separate runners.
3. When context becomes too large, the compaction components can summarize earlier material. The continuation instructions distinguish evidence from unresolved tool outcomes. The checkpoint concerns model context. It does not show that another machine owns the same task.
4. Completion, cancellation, failure, timeout and privacy refusal have distinct diagnostics. A final result can be validated and delivery tracked separately. A completion conflict or missing parent can therefore be represented without calling the original computation a success.

This order is an interpretation of the components. No captured IPC trace establishes the precise sequencing, which backend is selected by default, how a duplicate result is reconciled or whether a parent retries after a restart.

## Desktop, service and model processes

- The [launch agent](file:///Applications/Perplexity.app/Contents/Library/LaunchAgents/ai.perplexity.perplexityd.plist) declares a Mach service named `ai.perplexity.perplexityd`, a bundled `perplexityd` executable and KeepAlive on unsuccessful exit. The current user's launchd GUI domain did not contain this service when queried. The plist is evidence of a launch option.
- The helper bundle also contains `pplx`, `perplexity-device`, `asi`, `asi_exec`, `dotslash` and `rg`. Its default tool manifest points to Node 26.15.1, Git 2.56.1 and Zed Remote Server 1.27.0 download descriptors. The app bundles `uv` and `comet-native-host` separately.
- Comet Dev Framework 157.0.8103.762 has Chromium renderer, GPU and Aperitif helpers. ComputerTerminalGhostty contains terminal support. Neither a browser renderer nor a terminal process identifies the agent deciding the next step.
- LocalInferenceCore includes HomebrewLlamaDeployer, LlamaCppInferenceServer, PythonMLXRuntimeManager, PythonMLXInferenceServer, MLXLM and MLXVLM parameters, API readiness probes and managed server lifecycle code. A host llama-server exists under Homebrew. This does not show that Perplexity launched it.
- ComputerRuntimeKitFFI also contains ONNX Runtime implementation paths and Rust modules for llama.cpp, vLLM via uv, inference routing and engine supervision. These are implementation options. Their availability on a particular model or Mac was not tested.

## Remote sessions

The Rust framework contains remote stream, resume, thread, snapshot, reservation and lease modules. It also names a session reducer, live thread feed, snapshot flush and a run monitor. The local session modules cover held follow-ups, connector snapshots and lifecycle. A remote-session lease may protect a different object from an ABB task fence. No public shared board, channel wake protocol or interchangeable worker claim was established in Perplexity.

**Comparison.** Perplexity is the closest installed desktop comparison for GG's execution and completion layers. Grok Bot provides a clearer inspectable example of desktop routing and reconnect behavior. The level of evidence differs because Grok shipped readable JavaScript call sites while the Perplexity analysis uses compiled metadata, imports and diagnostics.
