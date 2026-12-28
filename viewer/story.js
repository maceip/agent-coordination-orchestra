// The bug was real. The six ways to investigate it are illustrations.
export const phases = [
  ['Report the bug', 'You ask an agent to fix a bug. The job says “done” but the reply is blank.'],
  ['Repeat the failure', 'Try an empty reply. Then let the agent keep using tools until it runs out of steps.'],
  ['Require an answer', 'Before closing the job, check that the agent actually wrote an answer.'],
  ['Try a handoff', 'Stop the first agent halfway through. Can another pick up the job and see what’s left?'],
  ['Check the result', 'Read the answer and check the work. Even a detailed reply can be wrong.']
]
export const agents = [
  {name:'Antigravity',variant:'Google · JetSki',darkColor:'#53b5ab',source:'jet-ski-original',id:'antigravity',
   phases:[
     ['Split the job','A lead agent could ask one helper to reproduce the blank reply and another to find the code that closed the job.'],
     ['Call a helper','The lead can mention a helper on a shared board. If the helper is waiting, that message can wake it up.'],
     ['Share the edit','One helper could change the check for a blank answer. Another could follow the error back to the code that updates the job.'],
     ['Ask for a test','The lead could ask a third helper to try both failures again. The board tracks what the helper has read. The lead still needs the test results.'],
     ['Write one reply','The lead collects the helpers’ answers and tells you which tests passed and what the team still needs to check.']
   ],limit:'The research notes call Antigravity “JetSki”. This example follows its team mode.'},
  {name:'Grok Bot',variant:'Desktop app · 1.14.0',darkColor:'#969ce8',source:'grok-bot',id:'grok-bot',
   phases:[
     ['Send the report','The desktop app sends your bug report to a service and checks whether it arrived. At this point the app may have no answer yet.'],
     ['Watch the work','You could check the list of active helpers and read their messages to see who tried sending a blank reply.'],
     ['Request an edit','A helper could ask the app to change a file on your computer. The app checks whether it has permission to make that edit.'],
     ['Reconnect','If updates stop arriving, the app checks the connection and can fetch the conversation again. Look for the test results in that history.'],
     ['Read the chat','The app can display the answer or a failure message. A receipt for your original request tells you only that it arrived.']
   ],limit:'The desktop code shows how Grok Bot recovers lost updates. It leaves open who assigns the work.'},
  {name:'Claude',variant:'Mac app · 1.261217',darkColor:'#e38f62',source:'claude-duet',id:'claude-duet',
   phases:[
     ['Start a chat','You could describe the blank reply in a conversation with a lead agent. The Mac app lets you choose which model takes that role.'],
     ['Follow helpers','The conversation can show a helper’s messages and when it runs code. You could look there for the first attempt to reproduce the bug.'],
     ['Approve a tool','If a helper needs to use a tool on a linked Mac, Claude can show an approval request. You can decide whether to let it proceed.'],
     ['Watch a test','The chat can show activity from a test run on a linked Mac. The device name tells you where the test ran. It can’t tell you who requested it.'],
     ['Read the reply','You could compare the lead’s summary with the helpers’ messages. If the summary says both tests passed, look for a result for each one.']
   ],limit:'The Mac app can show team activity. Its files leave open where the lead makes decisions.'},
  {name:'Perplexity',variant:'Mac app · 26.51.1',darkColor:'#60ba8a',source:'perplexity',id:'perplexity',
   phases:[
     ['Start a helper','The main agent can ask a helper on your Mac to investigate. A privacy check can stop the request before work begins.'],
     ['Trace the bug','The helper can ask a model what to check next, use a tool to inspect a file, then send what it found back to the model.'],
     ['Ask to edit','The helper could propose a change to the line that closes the job. The app handles permission to use the editing tool separately.'],
     ['Keep the goal','A long test log can crowd out the original request. The helper can shorten its notes while keeping the goal of the investigation.'],
     ['Deliver the fix','The app keeps separate records for finishing a job and delivering its answer. A helper could finish the repair and still leave the main agent waiting.']
   ],limit:'The app can record a delivery failure. We couldn’t tell whether it retries after a restart.'},
  {name:'Deep Seek Agent',variant:'DeepSeek Harness · shared board',darkColor:'#8ec9ff',source:'step-code-deepseek-harness',id:'deepseek',
   phases:[
     ['Claim a task','The lead could post two tasks on a shared board. One teammate takes the blank reply and another takes the step limit. Each task has one owner.'],
     ['Trace the reply','A teammate could send the lead an empty result. The harness can finish the job with a note saying the agent left no closing message.'],
     ['Check the result','The lead could ask a reviewer to distinguish that note from an actual answer before accepting a repair.'],
     ['Move the task','If a teammate stops responding, its claim stays on the board. The lead has to move the task to another teammate.'],
     ['Compare results','The lead can ask both teammates for their test output by name and compare it with the original failures.']
   ],limit:'The example uses the optional shared board in DeepSeek Harness.'},
  {name:'StepCode',variant:'StepFun · scripted workflow',darkColor:'#f6d59c',source:'step-code-deepseek-harness',id:'step-code',
   phases:[
     ['Write a script','The parent can write a workflow that gives each failure case to a different worker. Each sends its results back to the script.'],
     ['Retry once','A worker that returns an empty answer gets one more try. A second empty answer counts as a failure.'],
     ['Assign the edit','The script could give one worker permission to edit the completion check. The workflow allows one declared writer at a time.'],
     ['Pass the result','Workers cannot message one another. The script can pass the first worker’s report to a second worker as part of its next task.'],
     ['Run both tests','The parent could run the two checks in parallel and read both results before responding.']
   ],limit:'This example follows the scripted workflow in Step Code.'},
  {name:'Muse',id:'muse',dead:true,darkColor:'#b9bfd0'}
]
