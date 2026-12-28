import {createOrbit} from './orbit.js'
import {phases,agents} from './story.js'
import {showNote} from './notes.js'
import reports from 'virtual:reports'

const $=id=>document.getElementById(id)
const paths={
  up:'M6 18 18 6M7 6h11v11',
  close:'M5 5l14 14M19 5 5 19',back:'M20 12H4m7-7-7 7 7 7',
  left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
  drag:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3'
}
function icon(name){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))

const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let clock=0,angle=0,selected=-1,hovered=-1,phase=-1,dirty=true
let orbit
const canvas=document.querySelector('canvas'),area=$('space'),reader=$('reader')
try{orbit=createOrbit(canvas)}catch(error){$('warning').hidden=false;console.error(error)}

const fmt=i=>String(i).padStart(2,'0')
const labels=agents.map((a,i)=>{
  const el=document.createElement('div')
  el.className='node';el.style.setProperty('--tint',a.darkColor)
  el.innerHTML='<button class="hit" aria-hidden="true" tabindex="-1"></button><button class="label"><b>'+a.name+'</b><small></small></button>'
  el.onclick=()=>focus(i===selected?-1:i)
  el.onpointerenter=()=>setHover(i)
  el.onpointerleave=()=>setHover(-1)
  if(orbit)$('labels').append(el)
  else $('warning').append(el)
  return el
})
function setHover(i){
  if(hovered===i)return
  hovered=i
  orbit?.setHovered(i)
  labels.forEach((l,j)=>l.classList.toggle('hovered',j===i))
  canvas.classList.toggle('over',i>=0)
  dirty=true
}

const buttons=phases.map(([title,text],i)=>{
  const btn=document.createElement('button')
  btn.className='step';btn.setAttribute('aria-label',title)
  btn.innerHTML='<strong>'+fmt(i+1)+'</strong><span class="txt">'+title+'<small>'+text+'</small></span>'
  btn.onclick=()=>jump(i)
  $('steps').append(btn);return btn
})

function focus(i){
  selected=i;dirty=true
  labels.forEach((l,j)=>{
    l.classList.toggle('chosen',i===j)
    l.classList.toggle('dim',i>=0&&i!==j)
    l.lastChild.setAttribute('aria-pressed',j===i)
  })
  $('story').hidden=i!==-1;$('focus').hidden=i===-1
  if(i<0)return
  const a=agents[i]
  $('focus').style.setProperty('--tint',a.darkColor)
  $('focus').innerHTML=
    '<div class="focusBar"><button class="eyebrow" id="back">'+icon('back')+'All agents</button>'+
    '<div class="focusPager"><button id="prevTeam" title="Previous agent" aria-label="Previous agent">'+icon('left')+'</button>'+
    '<button id="nextTeam" title="Next agent" aria-label="Next agent">'+icon('right')+'</button></div></div>'+
    '<h1>'+a.name+'</h1>'+
    (a.dead?'<div class="kicker">Dead planet</div><h2>No signal</h2><p>Muse stays silent through all five steps.</p>':
      '<div class="kicker">'+a.variant+'</div><h2></h2><p></p><p class="limit">'+a.limit+'</p><button id="evidence">How we know '+icon('up')+'</button>')
  $('back').onclick=()=>focus(-1)
  $('prevTeam').onclick=()=>focus((i+agents.length-1)%agents.length)
  $('nextTeam').onclick=()=>focus((i+1)%agents.length)
  if(a.dead)return
  $('evidence').onclick=()=>notes(i)
  const track=document.createElement('div')
  track.className='track'
  a.phases.forEach(([title],j)=>{
    const step=document.createElement('button')
    step.title=title
    step.setAttribute('aria-label',title)
    step.textContent=fmt(j+1)
    step.onclick=()=>jump(j)
    track.append(step)
  })
  $('focus').querySelector('h2').before(track)
  updateFocus()
}
function updateFocus(){
  if(selected<0||agents[selected].dead)return
  const [title,text]=agents[selected].phases[phase]
  document.querySelectorAll('.track button').forEach((el,j)=>el.setAttribute('aria-current',phase===j))
  $('focus').querySelector('h2').textContent=fmt(phase+1)+' / '+title
  $('focus').querySelector('p').textContent=text
}
function jump(i){
  phase=(i+phases.length)%phases.length
  buttons.forEach((b,j)=>b.setAttribute('aria-current',phase===j))
  labels.forEach((l,j)=>l.querySelector('small').textContent=agents[j].dead?'Dead planet':agents[j].phases[phase][0])
  $('counter').textContent=fmt(phase+1)+' / 05'
  updateFocus()
  dirty=true
}
jump(0)
if(!orbit)$('hint').hidden=true

function modal(title,html){
  $('heading').textContent=title;$('article').innerHTML=html
  if(!reader.open)reader.showModal()
  reader.scrollTop=0
}
$('close').onclick=()=>reader.close()
reader.onclick=e=>{
  const r=reader.getBoundingClientRect()
  if(e.target===reader&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))reader.close()
}
function notes(i){
  const sources=[...agents.filter(a=>a.source),{name:'Google Edge',source:'google-edge'}]
  const file=sources[i].source+'.md'
  modal('Notes and sources','<p>Choose a team to see what we learned from its code. Google Edge shows what a single agent can do on its own.</p><div class="tabs">'+
    sources.map(({name},j)=>'<button data-source="'+j+'" class="'+(i===j?'active':'')+'">'+name+'</button>').join('')+
    '</div><section class="note"></section>')
  showNote($('article').querySelector('.note'),file,reports[file])
  document.querySelectorAll('[data-source]').forEach(el=>el.onclick=()=>notes(+el.dataset.source))
}
document.addEventListener('keydown',e=>{
  if(reader.open||e.target.tagName==='INPUT')return
  if(e.key==='Escape'||e.key==='0')focus(-1)
  if(e.key==='ArrowRight')jump(phase+1)
  if(e.key==='ArrowLeft')jump(phase-1)
  if(e.key>='1'&&e.key<=String(agents.length))focus(+e.key-1)
})

let drag,moved=false
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];moved=false}
canvas.onpointermove=e=>{
  if(!orbit)return
  if(!drag){
    setHover(orbit.hitAt(e.clientX,e.clientY))
    return
  }
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
  if(Math.hypot(dx,dy)>3)moved=true
  angle+=dx*.008
  orbit.tiltBy(dy*.003)
  drag=[e.clientX,e.clientY];dirty=true
}
canvas.onpointerup=e=>{
  if(drag&&!moved&&orbit){
    const hit=orbit.hitAt(e.clientX,e.clientY)
    if(hit>=0)focus(hit===selected?-1:hit)
  }
  drag=null
}
canvas.onpointerleave=()=>{if(!drag)setHover(-1)}
canvas.onlostpointercapture=()=>drag=null
canvas.onwheel=e=>{e.preventDefault();orbit?.adjustZoom(Math.exp(-e.deltaY*.001));dirty=true}

function resize(){
  orbit?.resize(area.clientWidth,area.clientHeight)
  dirty=true
}
new ResizeObserver(resize).observe(area)
canvas.addEventListener('webglcontextrestored',resize)
let then=performance.now()
function frame(now){
  requestAnimationFrame(frame)
  const dt=Math.min(.07,(now-then)*.001)
  then=now
  if(reader.open||document.hidden||!orbit)return
  if(!reduce.matches)clock+=dt
  if(!reduce.matches||dirty){
    orbit.render(clock,angle,selected,labels)
    dirty=false
  }
}
requestAnimationFrame(frame)
