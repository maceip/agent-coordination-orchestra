import {createOrbit} from './orbit.js'
import {agents,topics,questions} from './story.js'
import {marks} from './worlds.js'
import {showNote} from './notes.js'
import tree from '../lineage/tree.json'
import icons from 'virtual:marks'
import reports from 'virtual:reports'

const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),area=$('space'),reader=$('reader')
const panel=$('focus'),sidebar=document.querySelector('aside')
const treeURL=document.querySelector('.tree').href
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let orbit,selected=-1,hovered=-1,dirty=true
try{orbit=createOrbit(canvas)}catch(error){
  $('warning').hidden=false
  $('hint').hidden=true
  console.warn(error)
}

function hover(i){
  hovered=i
  orbit?.setHovered(i)
  labels.forEach((l,j)=>l.classList.toggle('hovered',j===i))
  rows.forEach((r,j)=>r.classList.toggle('hovered',j===i))
  dirty=true
}
function interactive(el,i){
  el.style.setProperty('--tint',agents[i].color)
  el.onclick=()=>focus(i===selected?-1:i)
  el.onpointerenter=()=>hover(i)
  el.onpointerleave=()=>hover(-1)
  el.addEventListener('focusin',()=>hover(i))
  el.addEventListener('focusout',()=>hover(-1))
  return el
}
const labels=agents.map((a,i)=>{
  const el=document.createElement('div')
  el.className='node'
  el.innerHTML='<span class="hit"></span><button class="label">'+a.name+'</button>'
  if(orbit)$('labels').append(el)
  return interactive(el,i)
})
const rows=agents.filter(a=>!a.dead).map((a,i)=>{
  const row=document.createElement('button')
  row.className='profile'
  row.innerHTML='<span class="mark" aria-hidden="true">'+icons[marks[a.id]]+'</span>'+
    '<span><b>'+a.name+'</b><small></small></span><span class="chevron">›</span>'
  $('profiles').append(row)
  return interactive(row,i)
})
const buttons=topics.map((title,i)=>{
  const b=document.createElement('button')
  b.textContent=title
  b.onclick=()=>compare(i)
  $('topics').append(b)
  return b
})
function compare(i){
  $('question').textContent=questions[i]
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  rows.forEach((r,j)=>r.querySelector('small').textContent=agents[j].comparison[i])
}
compare(0)

function focus(i){
  const previous=selected
  selected=i
  hover(-1)
  labels.forEach((l,j)=>{
    l.classList.toggle('chosen',i===j)
    l.classList.toggle('dim',i>=0&&i!==j)
    l.lastChild.setAttribute('aria-pressed',j===i)
  })
  $('comparison').hidden=i!==-1
  panel.hidden=i===-1
  sidebar.scrollTop=0
  if(i<0){
    if(previous>=0)(rows[previous]??labels[previous].lastChild).focus({preventScroll:true})
    return
  }
  const a=agents[i]
  panel.style.setProperty('--tint',a.color)
  panel.innerHTML='<div class="focusBar"><button id="back">← Compare agents</button>'+
    '<button id="prev" aria-label="Previous planet">‹</button><button id="next" aria-label="Next planet">›</button></div>'+
    '<h1>'+a.name+'</h1>'
  $('back').onclick=()=>focus(-1)
  $('prev').onclick=()=>focus((i+agents.length-1)%agents.length)
  $('next').onclick=()=>focus((i+1)%agents.length)
  if(a.dead){
    panel.insertAdjacentHTML('beforeend','<p>Dead planet. Muse has no entry in the orchestration studies.</p>')
  }else{
    panel.insertAdjacentHTML('beforeend','<div class="version">'+a.version+'</div>'+
      '<h2>Coordination</h2><p>'+a.detail+'</p><p>'+a.limit+'</p>'+
      '<h2>Lineage</h2><div id="relations"></div>'+
      '<a class="tree" href="'+treeURL+'#'+a.id+'">View in family tree <span>↗</span></a>'+
      '<button id="evidence">Read the study</button>')
    for(const link of a.links){
      const other=tree.nodes.find(n=>n.id===(link.to===a.id?link.from:link.to))
      const item=document.createElement('details')
      item.innerHTML='<summary>'+other.name+' <small>'+tree.relations[link.kind]+'</small></summary>'
      const why=document.createElement('p')
      why.textContent=link.why
      item.append(why)
      $('relations').append(item)
    }
    if(!a.links.length)$('relations').textContent='No documented link to another system in the tree yet.'
    $('evidence').onclick=()=>{
      $('heading').textContent=a.name+' · Research notes'
      showNote($('article'),a.study,reports[a.study])
      reader.showModal()
      reader.scrollTop=0
    }
  }
  $('back').focus({preventScroll:true})
}
$('close').onclick=()=>reader.close()
reader.onclick=e=>{
  const r=reader.getBoundingClientRect()
  if(e.target===reader&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))reader.close()
}
document.addEventListener('keydown',e=>{
  if(reader.open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'||e.key==='0')focus(-1)
  if(selected>=0&&e.key==='ArrowRight')$('next')?.click()
  if(selected>=0&&e.key==='ArrowLeft')$('prev')?.click()
  if(e.key>='1'&&e.key<=String(agents.length))focus(+e.key-1)
})

let drag,angle=0,clock=0,boost=0
canvas.onpointerdown=e=>{
  if(e.button)return
  canvas.setPointerCapture(e.pointerId)
  drag=[e.clientX,e.clientY]
}
canvas.onpointermove=e=>{
  if(!drag||!orbit)return
  angle+=(e.clientX-drag[0])*.008
  orbit.tiltBy((e.clientY-drag[1])*.003)
  drag=[e.clientX,e.clientY]
  dirty=true
}
canvas.onlostpointercapture=()=>drag=null

// Either scroll direction adds angular speed. Let the research panel scroll
// normally, including on small screens, and leave pinch zoom to the browser.
window.addEventListener('wheel',e=>{
  if(reader.open||e.ctrlKey||!orbit)return
  const delta=Math.hypot(e.deltaX,e.deltaY)*(e.deltaMode===0?1:16)
  if(!delta)return
  if(reduce.matches){
    angle+=Math.min(.22,delta*.0015)
    dirty=true
  }else boost=Math.min(14,boost+Math.min(5,.9+delta*.033))
},{passive:true})
function resize(){
  orbit?.resize(area.clientWidth,area.clientHeight,labels)
  dirty=true
}
new ResizeObserver(resize).observe(area)
document.fonts.ready.then(resize)
canvas.addEventListener('webglcontextrestored',resize)
reduce.addEventListener('change',()=>{boost=0;dirty=true})
let then=performance.now()
function frame(now){
  requestAnimationFrame(frame)
  const dt=Math.min(.07,(now-then)*.001)
  then=now
  if(reader.open||document.hidden||!orbit)return
  if(!reduce.matches){
    if(!drag)clock+=dt*(1+boost)
    boost*=Math.exp(-dt*1.35)
  }
  if(!reduce.matches||dirty){
    orbit.render(clock,angle,selected,labels)
    dirty=false
  }
}
requestAnimationFrame(frame)
