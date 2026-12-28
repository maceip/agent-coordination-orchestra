import {mountSolar} from './solar.js'
import {showNote} from './notes.js'
import tree from '../lineage/tree.json'
import changes from '../lineage/changes.json'
import builds from 'virtual:builds'
import reports from 'virtual:reports'

const $=s=>document.querySelector(s)
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
const svgEl=(tag,attrs={})=>{
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v)
  return e
}
const W=216,H=58,GX=104,GY=74,LANE=14
const byId=Object.fromEntries(tree.nodes.map(n=>[n.id,n]))
const view=$('#tree'),canvas=$('#canvas'),panel=$('#panel'),buttons={},twigs={}
const day=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})
const count=(n,one,many=one+'s')=>n.toLocaleString('en-US')+' '+(n===1?one:many)
const historyOf=n=>n.target?builds[n.target]??[]:[]
const line=(d,kind)=>svgEl('path',{d,class:kind})
const folded=new Set()
let chosen=null,only=null,filterKind=null,hovered=null,place={},size=[0,0],shown=[],paths=[]
let zoom=1,panX=0,panY=0

const darkQuery=matchMedia('(prefers-color-scheme: dark)')
const isDark=()=>{
  const forced=document.documentElement.dataset.theme
  return forced?forced==='dark':darkQuery.matches
}
function syncThemeButton(){
  const dark=isDark()
  $('#theme').title=dark?'Switch to light paper theme':'Switch to dark slate theme'
  $('#theme').setAttribute('aria-label',$('#theme').title)
}
$('#theme').onclick=()=>{
  document.documentElement.dataset.theme=isDark()?'light':'dark'
  syncThemeButton()
}
darkQuery.addEventListener('change',syncThemeButton)
syncThemeButton()

// Build SVG arrowhead markers using <polygon> (not <path>, preserving path count).
function markerDefs(){
  const defs=svgEl('defs')
  for(const kind of Object.keys(tree.relations)){
    const m=svgEl('marker',{
      id:'arr-'+kind,viewBox:'0 0 8 8',refX:'7',refY:'4',
      markerWidth:'6',markerHeight:'6',orient:'auto',markerUnits:'strokeWidth'
    })
    m.append(svgEl('polygon',{points:'0,1 8,4 0,7',fill:`var(--${kind})`}))
    defs.append(m)
  }
  return defs
}

canvas.style.cssText=`--w:${W}px;--h:${H}px`
for(const n of [...tree.nodes].sort((a,b)=>a.col-b.col||a.row-b.row)){
  const b=make('button',{className:'node'},make('b',{textContent:n.name}))
  const last=historyOf(n).at(-1),note=last?last.version:n.when
  if(note)b.append(make('span',{textContent:note}))
  b.dataset.id=n.id
  b.onclick=()=>pick(chosen===n.id?null:n.id)
  b.ondblclick=e=>{
    e.stopPropagation()
    if(tree.links.some(l=>l.from===n.id||l.to===n.id)){chosen=n.id;show(n.id)}
  }
  b.onpointerenter=()=>{if(!chosen){hovered=n.id;mark()}}
  b.onpointerleave=()=>{if(hovered===n.id){hovered=null;mark()}}
  b.onfocus=()=>{if(b.matches(':focus-visible'))bring(n.id)}
  buttons[n.id]=b;canvas.append(b)
  if(tree.links.some(l=>l.from===n.id)){
    const t=make('button',{className:'twig'})
    t.dataset.fold=n.id
    t.onclick=()=>{folded.has(n.id)?folded.delete(n.id):folded.add(n.id);draw()}
    twigs[n.id]=t;canvas.append(t)
  }
}

// Everything the chosen system descends from, and everything descended from it.
function family(id){
  const nodes=new Set([id]),links=new Set()
  for(const [near,far] of [['to','from'],['from','to']]){
    const queue=[id],seen=new Set(queue)
    while(queue.length){
      const now=queue.pop()
      for(const l of tree.links)if(l[near]===now){
        links.add(l);nodes.add(l[far])
        if(!seen.has(l[far])){seen.add(l[far]);queue.push(l[far])}
      }
    }
  }
  return {nodes,links}
}
// A system stays in view while at least one of its parents is open.
function visible(){
  const within=only?family(only):{nodes:new Set(tree.nodes.map(n=>n.id)),links:new Set(tree.links)}
  const nodes=new Set
  for(const n of [...tree.nodes].sort((a,b)=>a.col-b.col)){
    if(!within.nodes.has(n.id))continue
    const up=[...within.links].filter(l=>l.to===n.id)
    if(!up.length||up.some(l=>nodes.has(l.from)&&!folded.has(l.from)))nodes.add(n.id)
  }
  return {nodes,links:[...within.links].filter(l=>nodes.has(l.from)&&nodes.has(l.to)&&!folded.has(l.from)),all:[...within.links]}
}
// Close the gaps left by hidden systems, keeping the order and one row of space.
function arrange(ids){
  const list=[...ids].map(id=>byId[id]).sort((a,b)=>a.row-b.row),left=Math.min(...list.map(n=>n.col))
  const full=list.length===tree.nodes.length,used={},pos={}
  let row=0,before=list[0].row
  for(const r of [...new Set(list.map(n=>n.row))]){
    const here=list.filter(n=>n.row===r)
    row=full?r:Math.max(row+Math.min(r-before,.5),...here.map(n=>(used[n.col]??-1)+1))
    for(const n of here){pos[n.id]=[(n.col-left)*(W+GX),row*GY];used[n.col]=row}
    before=r
  }
  return pos
}
// Right-angled connectors. Links of one kind from one system share a trunk, and
// trunks that would run over each other get their own lane between the columns.
function connect(links){
  const mid=id=>place[id][1],groups={}
  for(const l of links)(groups[l.from+' '+l.kind]??=[]).push(l)
  const trunks=Object.values(groups).map(g=>({g,from:g[0].from,x:place[g[0].from][0]+W,aim:g.reduce((s,l)=>s+mid(l.to),0)/g.length}))
  const port=(id,list,item)=>place[id][1]+H*(list.indexOf(item)+1)/(list.length+1)
  const lanes={}
  for(const t of trunks){
    const mine=trunks.filter(o=>o.from===t.from).sort((a,b)=>a.aim-b.aim)
    t.y=port(t.from,mine,t)
    t.ends=t.g.map(l=>[l,port(l.to,links.filter(o=>o.to===l.to).sort((a,b)=>mid(a.from)-mid(b.from)),l)])
    t.low=Math.min(t.y,...t.ends.map(e=>e[1]));t.high=Math.max(t.y,...t.ends.map(e=>e[1]))
  }
  for(const t of trunks.sort((a,b)=>(a.high-a.low)-(b.high-b.low))){
    const rows=lanes[t.x]??=[]
    let i=0;while(rows[i]?.some(o=>o.low<t.high+10&&o.high>t.low-10))i++
    ;(rows[i]??=[]).push(t);t.lane=i
  }
  return trunks.flatMap(t=>t.ends.map(([l,y])=>{
    const x=t.x+GX-24-t.lane*LANE,end=t.x+GX,r=Math.min(9,Math.abs(y-t.y)/2),s=Math.sign(y-t.y)
    const d=r<1?`M${t.x} ${t.y}H${end}`:`M${t.x} ${t.y}H${x-r}Q${x} ${t.y} ${x} ${t.y+s*r}V${y-s*r}Q${x} ${y} ${x+r} ${y}H${end}`
    return [l,line(d,l.kind)]
  }))
}
function draw(){
  const v=visible()
  shown=[...v.nodes];place=arrange(v.nodes)
  size=[Math.max(...shown.map(id=>place[id][0]))+W,Math.max(...shown.map(id=>place[id][1]))+H]
  canvas.style.width=size[0]+'px';canvas.style.height=size[1]+'px'
  for(const [id,b] of Object.entries(buttons)){
    b.hidden=!v.nodes.has(id)
    if(!b.hidden){b.style.left=place[id][0]+'px';b.style.top=place[id][1]+'px'}
    const t=twigs[id];if(!t)continue
    t.hidden=b.hidden||!v.all.some(l=>l.from===id)
    if(t.hidden)continue
    t.style.left=place[id][0]+W-12+'px';t.style.top=place[id][1]+H/2-12+'px'
    t.setAttribute('aria-expanded',!folded.has(id))
    t.setAttribute('aria-label',(folded.has(id)?'Show':'Hide')+' branches from '+byId[id].name)
  }
  paths=connect(v.links)
  canvas.firstElementChild.replaceChildren(markerDefs(),...paths.map(p=>p[1]))
  $('#whole').hidden=!only
  mark()
}
function mark(){
  const f=chosen?family(chosen):{nodes:new Set,links:new Set}
  const p=!chosen&&hovered?family(hovered):{nodes:new Set,links:new Set}
  const matchingNodes=new Set()
  if(filterKind){
    for(const [l] of paths)if(l.kind===filterKind){matchingNodes.add(l.from);matchingNodes.add(l.to)}
  }
  canvas.classList.toggle('picked',!!chosen)
  canvas.classList.toggle('peeking',!chosen&&!!hovered)
  canvas.classList.toggle('filtering',!chosen&&!hovered&&!!filterKind)
  for(const [id,b] of Object.entries(buttons)){
    b.classList.toggle('on',f.nodes.has(id))
    b.classList.toggle('peek',p.nodes.has(id))
    b.classList.toggle('match',matchingNodes.has(id))
    b.setAttribute('aria-pressed',id===chosen)
  }
  for(const [l,el] of paths){
    el.classList.toggle('on',f.links.has(l))
    el.classList.toggle('peek',p.links.has(l))
    el.classList.toggle('match',filterKind===l.kind)
  }
}

// Pan and zoom.
const move=()=>{
  // Keep some of the tree in view however far it is dragged.
  panX=Math.min(view.clientWidth-80,Math.max(80-size[0]*zoom,panX))
  panY=Math.min(view.clientHeight-80,Math.max(80-size[1]*zoom,panY))
  canvas.style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`
  $('#zoomPct').textContent=Math.round(zoom*100)+'%'
}
function scale(by,x=view.clientWidth/2,y=view.clientHeight/2){
  const next=Math.min(2,Math.max(.2,zoom*by))
  panX=x-(x-panX)*next/zoom;panY=y-(y-panY)*next/zoom;zoom=next;move()
}
function fit(least=.2){
  const top=only?72:24,w=view.clientWidth-48,h=view.clientHeight-top-72
  zoom=Math.max(least,Math.min(1,w/size[0],h/size[1]))
  panX=Math.max(24,(view.clientWidth-size[0]*zoom)/2);panY=Math.max(top,top+(h-size[1]*zoom)/2);move()
}
function bring(id){
  const [x,y]=place[id],l=x*zoom+panX,t=y*zoom+panY
  panX+=Math.max(0,24-l)-Math.max(0,l+(W+16)*zoom-view.clientWidth+24)
  panY+=Math.max(0,24-t)-Math.max(0,t+H*zoom-view.clientHeight+84);move()
}
view.addEventListener('wheel',e=>{
  e.preventDefault()
  const box=view.getBoundingClientRect()
  if(e.ctrlKey||e.metaKey)scale(Math.exp(-e.deltaY*.01),e.clientX-box.left,e.clientY-box.top)
  else{panX-=e.deltaX;panY-=e.deltaY;move()}
},{passive:false})
view.addEventListener('dblclick',e=>{
  if(!e.target.closest('.node,.twig,.float'))fit()
})
const fingers=new Map();let dragged=false
view.addEventListener('pointerdown',e=>{
  if(!fingers.size)dragged=false
  if(e.target.closest('.float')||e.button)return
  fingers.set(e.pointerId,[e.clientX,e.clientY])
})
addEventListener('pointermove',e=>{
  const was=fingers.get(e.pointerId);if(!was)return
  const dx=e.clientX-was[0],dy=e.clientY-was[1]
  if(!dragged&&Math.hypot(dx,dy)<5)return
  dragged=true;view.classList.add('drag')
  const other=[...fingers].find(([k])=>k!==e.pointerId)?.[1]
  if(other){
    const box=view.getBoundingClientRect(),far=p=>Math.hypot(p[0]-other[0],p[1]-other[1])
    scale(far([e.clientX,e.clientY])/Math.max(1,far(was)),other[0]-box.left,other[1]-box.top)
  }else{panX+=dx;panY+=dy;move()}
  fingers.set(e.pointerId,[e.clientX,e.clientY])
})
for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>{fingers.delete(e.pointerId);if(!fingers.size)view.classList.remove('drag')})
// The click that ends a drag must not also choose a system.
view.addEventListener('click',e=>{if(dragged&&e.detail){e.stopPropagation();e.preventDefault()}dragged=false},true)
$('#in').onclick=()=>scale(1.25)
$('#out').onclick=()=>scale(.8)
$('#fit').onclick=()=>fit()
$('#open').onclick=()=>{folded.clear();draw();fit()}
$('#fold').onclick=()=>{Object.keys(twigs).forEach(id=>folded.add(id));draw();fit()}
$('#whole').onclick=()=>show(null)
function show(id){only=id;folded.clear();draw();fit(id?.2:.8);if(chosen){describe(byId[chosen]);bring(chosen)}}

function pick(id,reach){
  chosen=id;hovered=null
  if(id&&!shown.includes(id)){
    // Leave a family that lacks this system, and open any branch that hides it.
    if(only&&!family(only).nodes.has(id))only=null
    folded.clear();draw()
  }else mark()
  if(id){describe(byId[id]);if(reach)bring(id)}else recent()
  panel.scrollTop=0
}
const go=id=>make('button',{textContent:byId[id].name,onclick:()=>pick(id,true)})
const sampleLine=kind=>{
  const s=svgEl('svg',{'aria-hidden':'true',viewBox:'0 0 24 8'})
  s.append(line('M0 4H24',kind))
  return s
}
function relations(title,links,end){
  if(!links.length)return
  panel.append(make('h3',{textContent:title}),make('ul',{},...links.map(l=>{
    const btn=go(l[end])
    const li=make('li',{},btn,' ',sampleLine(l.kind),make('div',{textContent:l.why}))
    if(l.url)li.append(make('a',{href:l.url,target:'_blank',rel:'noreferrer',textContent:'View the source'}))
    return li
  })))
}
function list(title,items){
  return make('details',{},make('summary',{textContent:title}),...items.map(i=>make('code',{textContent:i})))
}
function buildEntry(c,withName){
  const box=make('div',{className:'build'})
  const owner=tree.nodes.find(n=>n.target===c.product)
  const title=make('h4')
  if(withName)title.append(go(owner.id),' ')
  title.append(c.from+' to '+c.to)
  box.append(title,make('p',{textContent:c.released?'Released '+day(c.released)+'.':'First recorded on '+day(c.seen)+'.'}))
  const p=[]
  if(c.same_functions_percent!=null){
    p.push(c.same_functions_percent+'% of the '+count(c.functions_after,'function')+' in this version match the previous version.')
  }
  if(c.problem)p.push(c.problem)
  else if(c.same_functions_percent!=null&&!c.areas.length)p.push('The comparison can’t tell which features changed.')
  if(p.length)box.append(make('p',{textContent:p.join(' ')}))
  if(c.same_functions_percent!=null){
    const bar=make('div',{className:'meter','aria-hidden':'true'},make('i',{style:`width:${Math.max(0,Math.min(100,c.same_functions_percent))}%`}))
    box.append(bar)
  }
  if(c.areas.length){
    const t=make('table',{},make('tr',{},...['Area of code','New','Changed','Missing'].map(h=>make('th',{textContent:h}))))
    for(const a of c.areas)t.append(make('tr',{},...[a.area,a.added.length,a.changed,a.removed.length].map(v=>make('td',{textContent:v}))))
    box.append(t)
    const added=c.areas.flatMap(a=>a.added),gone=c.areas.flatMap(a=>a.removed)
    if(added.length)box.append(list('Show '+count(added.length,'new name'),added))
    if(gone.length)box.append(list('Show '+count(gone.length,'missing name'),gone))
  }
  return box
}
function describe(n){
  panel.replaceChildren(make('h2',{textContent:n.name}),make('p',{textContent:n.text}))
  if(n.study in reports)panel.append(make('button',{className:'act',id:'study',textContent:'How we know',onclick:()=>read(n)}))
  if(tree.links.some(l=>l.from===n.id||l.to===n.id)&&only!==n.id)
    panel.append(make('button',{className:'act',id:'focus',textContent:'Show this branch',onclick:()=>show(n.id)}))
  relations('What it draws on',tree.links.filter(l=>l.to===n.id),'from')
  relations('Where it shows up',tree.links.filter(l=>l.from===n.id),'to')
  const h=historyOf(n)
  if(!h.length)return
  panel.append(make('h3',{textContent:'Version history'}))
  const own=changes.filter(c=>c.product===n.target).reverse()
  own.forEach(c=>panel.append(buildEntry(c)))
  const first=h[0]
  const how=first.method==='script'?'We can compare the app’s JavaScript directly.':'We counted '+count(first.functions,'function')+' in this version.'
  panel.append(make('div',{className:'build'},make('h4',{textContent:first.version}),make('p',{textContent:'First version on record. '+how+(own.length?'':' We need a second version to see what changed.')})))
}
function recent(){
  panel.replaceChildren(
    make('h2',{textContent:'What do these agents share?'}),
    make('p',{textContent:'Read from left to right. Hover to trace a branch, select a card to inspect it, or double-click a card to isolate its family.'}),
    make('ul',{},...[
      ['cursor',' and Windsurf share the same starting point, the Visual Studio Code editor.'],
      ['chatgpt',' includes its own copy of Codex.'],
      ['agentboard',' borrows an idea from a 1980 speech recognition system.']
    ].map(([id,text])=>make('li',{},go(id),text))),
    make('h3',{textContent:'What changed between versions?'}),
    make('p',{textContent:'These counts track files and functions in the code. A missing name might mean someone renamed a file. Select a product for its full history.'})
  )
  const when=c=>c.released??c.seen
  const latest=[...new Map(changes.map(c=>[c.product,c])).values()].sort((a,b)=>when(b).localeCompare(when(a)))
  latest.forEach(c=>panel.append(buildEntry(c,true)))
}
const reader=$('#reader')
function read(n){
  reader.querySelector('h2').textContent=n.name
  showNote(reader.querySelector('.note'),n.study,reports[n.study])
  reader.showModal();reader.scrollTop=0
}
$('#close').onclick=()=>reader.close()
reader.onclick=e=>{
  const r=reader.getBoundingClientRect()
  if(e.target===reader&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))reader.close()
}
$('#recent').onclick=()=>pick(null)

const search=$('#search'),results=$('#results')
function setFilter(kind){
  filterKind=filterKind===kind?null:kind
  const foot=$('#legend')
  foot.classList.toggle('has-filter',!!filterKind)
  for(const el of foot.querySelectorAll('span'))el.setAttribute('aria-pressed',el.dataset.kind===filterKind)
  mark()
}

addEventListener('keydown',e=>{
  if(reader.open)return
  if(e.target===search)return
  if(atlas.active){
    if(e.key==='/'){e.preventDefault();search.focus()}
    return
  }
  if(e.key==='Escape'){
    if(filterKind)setFilter(null)
    if(only)show(null)
    pick(null)
  }else if(e.key==='/'){
    e.preventDefault();search.focus()
  }else if(e.key==='+'||e.key==='='){
    scale(1.25)
  }else if(e.key==='-'){
    scale(.8)
  }else if(e.key==='0'){
    fit()
  }else if(chosen&&e.key==='ArrowRight'){
    const next=tree.links.find(l=>l.from===chosen)
    if(next){e.preventDefault();pick(next.to,true)}
  }else if(chosen&&e.key==='ArrowLeft'){
    const prev=tree.links.find(l=>l.to===chosen)
    if(prev){e.preventDefault();pick(prev.from,true)}
  }
})

let at=0
function look(){
  const q=search.value.trim().toLowerCase()
  results.hidden=!q;at=0
  if(!q)return
  const named=tree.nodes.filter(n=>(n.name+' '+(n.alias??'')).toLowerCase().includes(q))
  const found=[...named,...tree.nodes.filter(n=>!named.includes(n)&&n.text.toLowerCase().includes(q))]
  results.replaceChildren(...found.map(n=>make('button',{textContent:n.name,onclick:()=>{search.value='';look();if(atlas.active)atlas.select(n.id);else pick(n.id,true)}})))
  if(!found.length)results.append(make('p',{textContent:'No matches. Try a name like Codex.'}))
  results.firstElementChild.classList.add('at')
}
search.oninput=look
search.onkeydown=e=>{
  const all=[...results.querySelectorAll('button')]
  if(e.key==='Escape'){e.stopPropagation();search.value='';look()}
  if(results.hidden||!all.length)return
  if(e.key==='Enter')all[at].click()
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();all[at].classList.remove('at')
    at=(at+(e.key==='ArrowDown'?1:all.length-1))%all.length
    all[at].classList.add('at');all[at].scrollIntoView({block:'nearest'})
  }
}
addEventListener('pointerdown',e=>{if(!e.target.closest('#find'))results.hidden=true})

for(const [kind,label] of Object.entries(tree.relations)){
  const s=svgEl('svg')
  s.append(line('M0 4H38',kind))
  const item=make('span',{role:'button',tabIndex:0,title:'Filter by '+label.toLowerCase()},s,label)
  item.dataset.kind=kind
  item.setAttribute('aria-pressed','false')
  item.onclick=()=>setFilter(kind)
  item.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setFilter(kind)}}
  $('#legend').append(item)
}
draw();fit(.8);recent()
const atlas=mountSolar({byId,targets:buttons,openTree(id){
  only=null;folded.clear();setFilter(null);pick(null);draw()
  fit(id ? .8 : .2)
  if(id)pick(id,true)
}})
addEventListener('resize',()=>{if(!atlas.active){fit(.8);if(chosen)bring(chosen)}})
