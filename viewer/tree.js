import tree from '../lineage/tree.json'
import changes from '../lineage/changes.json'
import builds from 'virtual:builds'
import reports from 'virtual:reports'

const $=s=>document.querySelector(s)
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
const W=212,H=58,GX=88,GY=70
const byId=Object.fromEntries(tree.nodes.map(n=>[n.id,n]))
const canvas=$('#canvas'),panel=$('#panel'),buttons={},paths=[]
const day=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})
const count=(n,one,many=one+'s')=>n.toLocaleString('en-US')+' '+(n===1?one:many)
const at=n=>[n.col*(W+GX),n.row*GY]
const historyOf=n=>n.target?builds[n.target]??[]:[]

canvas.style.cssText=`width:${Math.max(...tree.nodes.map(n=>at(n)[0]))+W}px;height:${Math.max(...tree.nodes.map(n=>at(n)[1]))+H}px;--w:${W}px;--h:${H}px`
const line=(d,kind)=>{
  const p=document.createElementNS('http://www.w3.org/2000/svg','path')
  p.setAttribute('d',d);p.setAttribute('class',kind);return p
}
for(const l of tree.links){
  const [x1,y1]=at(byId[l.from]),[x2,y2]=at(byId[l.to])
  // Neighbours in one column join top to bottom. All others run left to right.
  const d=x1===x2?`M${x1+W/2} ${y1+(y2>y1?H:0)}V${y2+(y2>y1?0:H)}`
    :`M${x1+W} ${y1+H/2}C${x1+W+GX*.55} ${y1+H/2} ${x2-GX*.55} ${y2+H/2} ${x2} ${y2+H/2}`
  const p=line(d,l.kind);paths.push([l,p]);canvas.firstElementChild.append(p)
}
for(const n of [...tree.nodes].sort((a,b)=>a.col-b.col||a.row-b.row)){
  const b=make('button',{className:'node'},make('b',{textContent:n.name}))
  const last=historyOf(n).at(-1),note=last?last.version:n.when
  if(note)b.append(make('span',{textContent:note}))
  const [x,y]=at(n)
  b.style.left=x+'px';b.style.top=y+'px';b.dataset.id=n.id
  b.onclick=()=>pick(b.getAttribute('aria-pressed')==='true'?null:n.id)
  buttons[n.id]=b;canvas.append(b)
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
function pick(id,scroll){
  const f=id?family(id):{nodes:new Set,links:new Set}
  canvas.classList.toggle('picked',!!id)
  for(const [k,b] of Object.entries(buttons)){b.classList.toggle('on',f.nodes.has(k));b.setAttribute('aria-pressed',k===id)}
  for(const [l,p] of paths)p.classList.toggle('on',f.links.has(l))
  if(id){describe(byId[id]);if(scroll)buttons[id].scrollIntoView({block:'nearest',inline:'nearest'})}else recent()
  panel.scrollTop=0
}
const go=id=>make('button',{textContent:byId[id].name,onclick:()=>pick(id,true)})
function relations(title,links,end){
  if(!links.length)return
  panel.append(make('h3',{textContent:title}),make('ul',{},...links.map(l=>{
    const li=make('li',{},go(l[end]),make('div',{textContent:tree.relations[l.kind]+'. '+l.why}))
    if(l.url)li.append(make('a',{href:l.url,target:'_blank',rel:'noreferrer',textContent:'Open source'}))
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
  box.append(title,make('p',{textContent:c.released?'Released '+day(c.released)+'.':'First seen here '+day(c.seen)+'.'}))
  const p=[]
  if(c.same_functions_percent!=null)p.push(c.same_functions_percent+'% of its '+count(c.functions_after,'function')+' match the build before.')
  if(c.problem)p.push(c.problem)
  else if(c.same_functions_percent!=null&&!c.areas.length)p.push('These changes cannot be tied to a feature.')
  if(p.length)box.append(make('p',{textContent:p.join(' ')}))
  if(c.areas.length){
    const t=make('table',{},make('tr',{},...['Source files or functions','New','Changed','Missing'].map(h=>make('th',{textContent:h}))))
    for(const a of c.areas)t.append(make('tr',{},...[a.area,a.added.length,a.changed,a.removed.length].map(v=>make('td',{textContent:v}))))
    box.append(t)
    const added=c.areas.flatMap(a=>a.added),gone=c.areas.flatMap(a=>a.removed)
    if(added.length)box.append(list('Show '+count(added.length,'new name'),added))
    if(gone.length)box.append(list('Show '+count(gone.length,'name')+' missing',gone))
  }
  return box
}
function describe(n){
  panel.replaceChildren(make('h2',{textContent:n.name}),make('p',{textContent:n.text}))
  if(reports[n.study])panel.append(make('button',{className:'act',id:'study',textContent:'Read the study',onclick:()=>read(n.study)}))
  relations('Comes from',tree.links.filter(l=>l.to===n.id),'from')
  relations('Leads to',tree.links.filter(l=>l.from===n.id),'to')
  const h=historyOf(n)
  if(!h.length)return
  panel.append(make('h3',{textContent:'Builds'}))
  const own=changes.filter(c=>c.product===n.target).reverse()
  own.forEach(c=>panel.append(buildEntry(c)))
  const first=h[0]
  const how=first.method==='script'?'It ships as readable JavaScript, so its script was compared and there was no machine code to disassemble.':count(first.functions,'function')+' disassembled.'
  panel.append(make('div',{className:'build'},make('h4',{textContent:first.version}),make('p',{textContent:'First build on record. '+how+(own.length?'':' A comparison will appear here after the next update.')})))
}
function recent(){
  panel.replaceChildren(make('h2',{textContent:'Recent changes'}),make('p',{textContent:'The latest change in each product, found by disassembling its newest build and comparing it with the one before. Choose a system in the tree to see its ancestors and full history.'}))
  const when=c=>c.released??c.seen
  const latest=[...new Map(changes.map(c=>[c.product,c])).values()].sort((a,b)=>when(b).localeCompare(when(a)))
  latest.forEach(c=>panel.append(buildEntry(c,true)))
}
const reader=$('#reader')
function read(file){
  const text=reports[file]
  reader.querySelector('h2').textContent=text.match(/^# (.+)/m)[1]
  reader.querySelector('pre').textContent=text.replace(/^# .+\n+/,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/^#+ /gm,'').replaceAll('**','').replaceAll('`','')
  reader.showModal();reader.scrollTop=0
}
$('#close').onclick=()=>reader.close()
$('#recent').onclick=()=>pick(null)
addEventListener('keydown',e=>{if(e.key==='Escape'&&!reader.open)pick(null)})
for(const [kind,label] of Object.entries(tree.relations)){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg')
  s.append(line('M0 4H38',kind));$('#legend').append(make('span',{},s,label))
}
pick(null)
