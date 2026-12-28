// Display order and the three comparison columns. Product identities, sources
// and evidence for each relationship come from the research tree.
import tree from '../lineage/tree.json' with {type:'json'}

export const topics=['Delegation','Messages','Lineage']
export const questions=['Who’s directing the work?','How do agents talk to each other?','What ties these tools together?']
const profiles=[
  {
    id:'antigravity',color:'#72ddc0',version:'Google · JetSki',
    comparison:['A lead hands off tasks to named helpers','Mentions on the shared board wake helpers','Shares Codeium components with Windsurf'],
    detail:'In team mode, each helper gets its own conversation. The lead can pull a waiting helper back in by name and merge the results into one reply.',
    limit:'We traced one team mode. Other modes may start helpers differently.'
  },{
    id:'grok-bot',color:'#c4b8ff',version:'Desktop app · 1.14.0',
    comparison:['The desktop sends requests to a service','The app pulls in missed events once it reconnects','Grok Bot and Cursor ship some of the same Anysphere packages'],
    detail:'The desktop keeps track of the agents, shows what they’re working on and supervises the tools on the computer. It can confirm that a request came in before the agent responds.',
    limit:'The desktop code doesn’t say who picks the workers or grades their answers.'
  },{
    id:'claude-duet',color:'#ffa274',version:'Duet for Mac · 1.261217',
    comparison:['A lead works with helpers and a linked Mac','The chat shows helper messages and tool approvals','No documented link yet'],
    detail:'Claude shows the lead’s reply alongside messages from helpers. A linked Mac can run tools with your approval.',
    limit:'The app tells you which device ran a tool. It doesn’t tell you where the team assigns work.'
  },{
    id:'perplexity',color:'#7cd9ea',version:'Mac app · 26.51.1',
    comparison:['The main agent spins up a local helper','The app tracks result delivery separately','No documented link yet'],
    detail:'A helper on the Mac can call a model, use a tool, and send the result back to the model. It can also shorten a long conversation while keeping its goal.',
    limit:'Completion and delivery live in separate records. The study didn’t confirm whether failed deliveries retry after a restart.'
  },{
    id:'deepseek',color:'#8ebaff',version:'DeepSeek Harness · 0.4.0-rc.1',
    comparison:['Teammates claim tasks on a shared board','Teammates message each other by name','Uses Pi’s model library'],
    detail:'With the optional board turned on, only one teammate at a time can own a task. A direct message can wake a teammate that’s gone idle.',
    limit:'A silent worker holds onto its claim until the lead reassigns it.'
  },{
    id:'step-code',color:'#f4cc91',version:'StepFun · Step Code',
    comparison:['One script dispatches work to parallel helpers','Workers only reply to the script','Built on Pi, with ideas from Codex and Claude Code'],
    detail:'A script can start up to 1,000 workers over a run. It passes results between workers. Only one declared writer can edit at a time.',
    limit:'The 1,000 is for the whole run. At most 16 workflow agents run at once, and the processor count can bring that number down.'
  }
]
export const agents=profiles.map(profile=>{
  const node=tree.nodes.find(n=>n.id===profile.id)
  const links=tree.links.filter(l=>l.to===node.id||l.from===node.id)
  return {...profile,name:node.name,study:node.study,links}
})
agents.push({id:'muse',name:'Muse',dead:true,color:'#b9bfd0'})
