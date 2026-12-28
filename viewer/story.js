// Display order and the three comparison columns. Product identities, sources
// and evidence for each relationship come from the research tree.
import tree from '../lineage/tree.json' with {type:'json'}

export const topics=['Delegation','Messages','Lineage']
export const questions=['Who directs the work?','How do agents communicate?','What connects these tools?']
const profiles=[
  {
    id:'antigravity',color:'#72ddc0',version:'Google · JetSki',
    comparison:['A lead assigns work to named helpers','Mentions on a shared board wake helpers','Shares Codeium components with Windsurf'],
    detail:'In team mode, each helper has its own conversation. The lead can call a waiting helper back by name, then combine the results into one reply.',
    limit:'The command trace covers one team mode. Other modes can start helpers differently.'
  },{
    id:'grok-bot',color:'#c4b8ff',version:'Desktop app · 1.14.0',
    comparison:['The desktop routes requests to a service','The app restores missed events after reconnecting','Shares Anysphere packages with Cursor'],
    detail:'The desktop tracks agents, shows their tasks and supervises tools on the computer. It can confirm that a request arrived before the agent responds.',
    limit:'The desktop code leaves open who chooses the workers or judges their answers.'
  },{
    id:'claude-duet',color:'#ffa274',version:'Duet for Mac · 1.261217',
    comparison:['A lead works with helpers and a linked Mac','The chat shows helper messages and tool approvals','No documented link yet'],
    detail:'The Mac app shows a lead’s reply alongside helper activity. A linked device can run tools, and the user can approve requests to use them.',
    limit:'The app shows which device ran a tool. It does not establish where the team assigns work.'
  },{
    id:'perplexity',color:'#7cd9ea',version:'Mac app · 26.51.1',
    comparison:['The main agent starts a local helper','The app tracks result delivery separately','No documented link yet'],
    detail:'A helper on the Mac can call a model, use a tool and send the result back to the model. It can shorten a long conversation while keeping its goal.',
    limit:'Completion and delivery have separate records. The study could not confirm whether failed deliveries retry after a restart.'
  },{
    id:'deepseek',color:'#8ebaff',version:'DeepSeek Harness · 0.4.0-rc.1',
    comparison:['Teammates claim tasks on a shared board','Teammates message one another by name','Uses Pi’s model library'],
    detail:'With the optional board enabled, one teammate at a time can own a task. A direct message can wake a teammate that has gone idle.',
    limit:'A silent worker keeps its claim until the lead reassigns it.'
  },{
    id:'step-code',color:'#f4cc91',version:'StepFun · Step Code',
    comparison:['One script assigns work to parallel helpers','Workers reply to the script, never to peers','Built on Pi, with ideas from Codex and Claude Code'],
    detail:'A workflow can launch up to 1,000 workers over a run. Only one declared writer can edit at a time. The script passes results between workers.',
    limit:'The limit applies across a run. At most 16 workflow agents run at once, and the processor count can lower that limit.'
  }
]
export const agents=profiles.map(profile=>{
  const node=tree.nodes.find(n=>n.id===profile.id)
  const links=tree.links.filter(l=>l.to===node.id||l.from===node.id)
  return {...profile,name:node.name,study:node.study,links}
})
agents.push({id:'muse',name:'Muse',dead:true,color:'#b9bfd0'})
