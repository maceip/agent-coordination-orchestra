// The task is grounded in GG b6077d5. The phases are questions for the
// viewer, not a reconstruction of any vendor's execution trace.
export const phases = [
  ['Submit the task', 'Trace how an unfinished model turn can mark a distributed task as done.'],
  ['Isolate the fault', 'Check the two failure paths in RunTurn — empty responses and repeated tool calls at the step limit.'],
  ['Change the turn loop', 'Require a nonempty answer. Return ErrNoFinalAnswer if the model reaches its step limit.'],
  ['Test recovery', 'Check that an unfinished turn leaves a checkpoint and releases its task for another worker.'],
  ['Review the result', 'Verify the engine and member tests together. Distinguish a delivered message from a completed task.']
]
export const agents = [
  {name:'Jet Ski',variant:'Original · Native swarm',color:'#53e7ff',source:'jet-ski-original',kind:'icosa',
   phases:[
     ['Coordinator brief','The coordinator would split the bug report into the turn-loop check and the worker handoff check.'],
     ['Board mentions','A board post can address a named worker. Mentions and unread positions determine which conversation wakes.'],
     ['Worker conversation','A worker can take ownership of the engine change while another inspects how the caller handles the error.'],
     ['Verifier handoff','A separate verifier role can review the two regression cases. A board read only proves the message was seen.'],
     ['Coordinator reply','The coordinator integrates worker replies and reports remaining gaps to the user.']
   ], limit:'The original has a remote Spanner join interface. All 13 inspected Mac anchors selected local storage.'},
  {name:'Grok Bot',variant:'1.14.0 · Electron + Node.js',color:'#b298ff',source:'grok-bot',kind:'knot',
   phases:[
     ['Prompt routing','The renderer selects Box or Temporal for the agent. Each route has a separate submission and acceptance check.'],
     ['Agent activity','The Node coordinator tracks the roster, transcript and subagent activity. The backend’s choice of investigator is unknown.'],
     ['Local tool request','The execution daemon has machine tools for file and shell requests. An edit would depend on the tool request and its permissions.'],
     ['Stream recovery','A stalled Box event stream triggers a probe. Reconnecting to a transcript cannot establish whether a regression test passed.'],
     ['Transcript update','The client projects transcript and failure events. An accepted send alone says nothing about whether the fix worked.']
   ],limit:'The client exposes routing and recovery. Server-side planning and worker assignment remain unverified.'},
  {name:'Claude Duet',variant:'1.261217 · SwiftUI + AppKit',color:'#ff9969',source:'claude-duet',kind:'sun',
   phases:[
     ['Coordinator session','The native client presents coordinator model settings, sessions and channel state for the request.'],
     ['Helper activity','The channel engine represents agent messages, activity and code-run frames. Who delegates the investigation is unresolved.'],
     ['Host tools','The app contains a custom tool router and approval views. The Mac can host approved interactions separately from the chat.'],
     ['Session events','The client has code-run and raw session event interfaces that could surface the test run. A linked Mac is a device, not proof of a separate worker.'],
     ['Channel reply','The UI can present a coordinator reply alongside helper activity. The completion decision is outside the verified client evidence.']
   ],limit:'Native XPC computer use and a separate WebKit artifact host are visible. The location of the planning loop is unknown.'},
  {name:'Perplexity',variant:'26.51.1 · Swift + Rust',color:'#54f2bd',source:'perplexity',kind:'prism',
   phases:[
     ['Subagent session','A parent can request local work. The app has an explicit local subagent session and privacy checks.'],
     ['Model turn','A local model-turn runner and inference executor can examine the engine and the member’s completion condition.'],
     ['Tool approval','Tool calls have a separate runner and approval types. A local subagent could request a change to the turn loop.'],
     ['Context checkpoint','The context compactor can retain the objective across long test output. This checkpoint preserves context, not ownership of a board task.'],
     ['Result delivery','The daemon bridge distinguishes the run ledger from results delivered to the parent. Computation and delivery can fail independently.']
   ],limit:'Compiled components support this interpretation. The precise IPC sequence and replay guarantees are unverified.'},
  {name:'Jet Ski ABB',variant:'GG · Bulletin board',color:'#ff80ce',source:'jet-ski-abb',kind:'layers',
   phases:[
     ['Task creation','GG’s manager can turn a subagent brief into a transferable bulletin-board task with its own ID.'],
     ['Fenced claim','A member claims work with a lease. Its fence identifies the current holder while it investigates the caller.'],
     ['Member turn','The holder runs the assigned task and renews its lease. The later GG change makes an exhausted turn return an error.'],
     ['Checkpoint & release','A failed turn can leave a note and release its claim. A stale holder cannot settle the task after the fence changes.'],
     ['Fenced result','The current holder submits its result. The archived export could confuse step exhaustion with success. GG fixed that boundary in b6077d5.']
   ],limit:'ABB is the modified research backend. Its task leases and completion rules are separate from the original Spanner interface.'}
]
