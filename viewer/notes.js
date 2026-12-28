// Both viewers use the same short explanations. The original reports stay
// available on GitHub and travel with the standalone files for offline reading.
export const notes = {
  'jet-ski-original.md': [
    'Who writes the reply when several agents help?',
    'In one mode of Google’s Antigravity, a lead agent splits up the work and writes the reply you see. Each helper gets a name, a conversation, and a spot on a shared message board.',
    'Imagine a reviewer is sitting there waiting while a different helper is editing a file. The editor can mention the reviewer on the board. The system tracks what the reviewer has read, so it can wake the reviewer when there’s news.',
    'The lead goes through the helpers’ work and picks what ends up in the final answer. The board tracks the conversations, but the lead is still on the hook for the shared goal.'
  ],
  'jet-ski-abb.md': [
    'How a blank reply counted as success',
    'A research project called GG rebuilt parts of Antigravity and connected them to the Agent Bulletin Board. A helper claims a job on the board and checks in to keep it. If the helper disappears, another can take over.',
    'The board could tell who owned a job, but it relied on that helper to say when the work was done. In an early version the helper could run out of steps and report success without a final answer.',
    'The fix requires an answer before the helper can report success. After an error the helper can record where it stopped and give up the job. A separate set of tests found a gap in that handoff. The next helper got the job but missed the note.'
  ],
  'grok-bot.md': [
    'What happens if the chat goes quiet?',
    'Grok Bot stores a local copy of the conversation on your computer. If updates stop, the desktop app can check the connection, reconnect and fill in missing messages.',
    'Say you fired off a request right as the connection dropped. The app can check if that request actually landed, but you still need the reply to know what the agent did with it.',
    'The desktop files also show how the app handles requests to use tools on your machine. They leave open how the remote service divides work among helpers.'
  ],
  'claude-duet.md': [
    'What does a linked Mac do?',
    'Claude shows the lead agent’s reply, the messages coming back from helpers and signs that code is running. It also has controls for pairing a Mac and asking permission to use it.',
    'A helper might need a file on that Mac, which gives it a place to work. Seeing a second device in the conversation doesn’t tell you much about how many helpers are involved.',
    'The study looked at the Duet app on a Mac. It could spot the controls for using tools, but it couldn’t tell which computer picks the helpers or decides when they’re done.'
  ],
  'perplexity.md': [
    'Where did the answer go?',
    'Perplexity can kick off a helper on a Mac, have it ask for permission to use tools, and track where things stand. The helper can also compress a long conversation while holding onto the original goal.',
    'Perplexity records what the helper finished separately from what it sent back.',
    'If something goes missing, you’ve got two places to look. Did the helper finish the job? Did the answer get through? The study didn’t test whether restarting the app delivers an answer that got stuck.'
  ],
  'google-edge.md': [
    'Does every tool need its own agent?',
    'Google AI Edge Gallery lets one agent use skills on the device. The copy examined here included eleven, from drawing a map to reading calendar events.',
    'Eloquent takes a different approach to dictation. One part turns speech into text and another can polish the transcript. Each has a specific job in the same process.',
    'Neither app showed a team of independent helpers taking assignments. That’s why they appear here as examples of how a single app can do several things.'
  ],
  'fault-tests.md': [
    'When two helpers do the same job',
    'A test gave a helper a simple job. Leave a progress note, add a line to a file and wait. In one trial the helper froze long enough for a replacement to take over. When the original helper came back, the board refused its late answer.',
    'The file still had two new lines. Both helpers had done the work, even though only one could submit the result. The replacement also missed the progress note that the first helper left on the board.',
    'Across 27 runs the board never accepted an outdated answer. Work happened twice in five of the eight failure scenarios. These tests used small programs on one computer, with no language model involved.'
  ],
  'desktop-coding-agents.md': [
    'What can two agents use at once?',
    'Consider two helpers trying to edit the same project. Claude desktop can give each conversation its own working folder. That way, each helper can edit a separate copy.',
    'Cursor and MiniMax Code also reserve things for one worker at a time. Cursor does it for an event the app needs to handle. MiniMax Code gives a worker 30 seconds to hold a request from the queue.',
    'A folder, an event and a request are three different things to reserve. To see which features each app includes, the study examined files from six desktop apps. It didn’t test which settings were on for any particular user.'
  ],
  'lineage/README.md': [
    'How to spot a change between versions',
    'Take Grok’s command line tool. In version 2.0.25, twelve new file names concern who can take over a session. None appeared in the three earlier versions examined here.',
    'For most apps, the comparison looks at the instructions inside each function and ignores changes in where the computer stores them. It also looks for names that connect a function to a feature. For Grok Bot, the study could compare readable code directly.',
    'A name can disappear when someone renames a file. A new compiler can change the instructions without changing what the app does. The counts give you clues about where to look next.'
  ],
  'open-runtimes.md': [
    'What if a helper disappears?',
    'In the version of OpenCode examined here, a saved conversation can survive a restart while the list of running jobs disappears. In Codex, a helper can send an answer back without waking the agent that asked for it.',
    'Claude Code teams and Qwen Code keep shared task lists. A helper can take a job, then go silent while the list still shows the job in progress. Someone may have to notice the gap and step in.',
    'The comparison covers four codebases and the public instructions for Claude Code teams. None of the five showed a timer that automatically frees a job when its helper goes silent.'
  ],
  'step-code-deepseek-harness.md': [
    'Who picks the next job?',
    'Step Code lets a script spin up to 1,000 helpers during a run. Each one sends its answer back to the script, but helpers can’t talk to each other or start their own helpers.',
    'DeepSeek Harness lets teammates talk directly and pick work from a shared board. In a test, two helpers tried to take the same job at once. Only one got it.',
    'What happens if the winner just vanishes? The board holds that helper’s name on the job until the lead moves it. When the lead does, the board refuses a late answer from the first helper.'
  ],
  'leaderless-swarms.md': [
    'How do 1,024 agents work without a boss?',
    'In Microsoft Research’s Agensh experiments, workers chose their own tasks. Each posted a note about what it planned to do, checked its work and combined its edits with everyone else’s.',
    'Two workers could still choose the same job. The note warns others that someone is working on it, then expires after an hour by default. Workers can settle overlaps by messaging each other.',
    'The researchers showed that teams this large could make progress. They didn’t run a matching team with a lead, so the results leave the cost of each approach open.'
  ],
  'history.md': [
    'How did programs share work in 1980?',
    'Hearsay-II tried to recognize speech. Different programs wrote guesses about what they heard on a shared board. One part of the system picked which guess to follow up. Another decided when a sentence was good enough to use.',
    'Contract Net let a program advertise a job and choose among bids from other computers. If the winner failed, the program could advertise the work again.',
    'Both ideas show up in discussions of agents today. The tree draws a line only where there’s evidence for a particular connection, such as a paper crediting an earlier design.'
  ],
  'self-improving-agents.md': [
    'Who decides whether a rewrite is better?',
    'The original Gödel machine was a proposal for a program that could change itself if it could prove the change would help. The Darwin Gödel Machine takes a candidate version and tries it on coding problems instead.',
    'It keeps older versions around. Even a version with a low score can be a starting point for a better one. Hyperagents goes a step further by letting the system rewrite how it comes up with changes.',
    'The choice of test matters. Imagine a test that gives credit whenever a job closes. A program could improve its score simply by closing jobs early.'
  ]
}

export function showNote(container,file,report){
  const [title,...paragraphs]=notes[file] ?? [file]
  const add=(tag,text,parent=container)=>{
    const el=document.createElement(tag)
    el.textContent=text
    parent.append(el)
    return el
  }
  container.replaceChildren()
  add('h3',title)
  for(const text of paragraphs)add('p',text)
  if(report){
    const details=add('details','')
    add('summary','Technical report',details)
    add('pre',report.replace(/^# .+\n+/,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/^#+ /gm,'').replaceAll('**','').replaceAll('`',''),details)
  }
  const link=add('a','Read the full study on GitHub')
  link.href='https://github.com/maceip/agent-coordination-orchestra/blob/main/'+file
  link.target='_blank'
  link.rel='noreferrer'
}
