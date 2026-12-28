// Track membership is editorial. Only tree.json supplies relationships.
const tracks = [
  ['Coordination', 'contract linda hearsay agentboard abb agensh gg', '#68d7c3'],
  ['Research & devices', 'godel adas stop dgm hyper ai-edge-gallery eloquent claude-duet', '#efb373'],
  ['Editors & apps', 'vscode cursor windsurf devin antigravity grok-bot chatgpt claude-app perplexity gemini-app', '#bbb0ff'],
  ['Coding tools', 'codex claude-code deepseek geminicli qwen goose pi opencode minimax step-code grok-cli antigravity-cli', '#80bcff']
]
export const bands=tracks.map(([title,ids,color])=>({title,ids:ids.split(' '),color}))
export const marks={
  vscode:'microsoft',cursor:'cursor',windsurf:'windsurf',devin:'devin',antigravity:'antigravity',
  'grok-bot':'grokbot',chatgpt:'openai','claude-app':'claude',perplexity:'perplexity',
  'gemini-app':'gemini',codex:'codex','claude-code':'claudecode',deepseek:'deepseek',geminicli:'geminicli',
  qwen:'qwen',goose:'goose',pi:'pi',opencode:'opencode',minimax:'minimax','step-code':'stepfun',
  'grok-cli':'grok','antigravity-cli':'antigravity','claude-duet':'anthropic','ai-edge-gallery':'google'
}
export const initials={
  godel:'G',adas:'AD',stop:'ST',dgm:'DG',hyper:'H',eloquent:'E',
  contract:'CN',linda:'L',hearsay:'H₂',agentboard:'AB',abb:'ABB',agensh:'A',gg:'GG'
}
export const worlds=bands.flatMap(({ids},ring)=>ids.map((id,i)=>({
  id,ring,angle:2*Math.PI*(i+.27+ring*.17)/ids.length
})))
// Orthographic projection of concentric circular orbits. Scale the same plane
// for every orbit so that even a conjunction leaves room between neighbours.
export function layout(width,height){
  const rx=Math.min(width*.436,height*.69),ry=Math.min(height*.425,rx*.88)
  const step=ry/4.65
  const star=Math.min(156,step*1.78),rim=Math.min(7,step*.24)
  return {rx,ry,step,cx:width/2,cy:height/2,star,rim}
}
export function position({ring,angle},t,{rx,ry,step,cx,cy},offset=0){
  const radius=1.65+ring
  const a=angle+offset+t*.13/Math.pow(radius,1.5)
  const depth=Math.sin(a)
  return {x:cx+rx*radius/4.65*Math.cos(a),y:cy+step*radius*depth,
    diameter:Math.min(108,step*.91)*(.95+.05*depth),depth}
}
