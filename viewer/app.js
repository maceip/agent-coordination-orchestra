import {createOrbit} from './orbit.js'
import {phases,agents} from './story.js'
import {showNote} from './notes.js'
import reports from 'virtual:reports'

const $=id=>document.getElementById(id)
const paths={
  book:'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',compare:'M3 4h7v16H3z M14 4h7v16h-7z',
  up:'M6 18 18 6M7 6h11v11',prev:'M5 5v14M19 5 8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',
  play:'M6 4v16l13-8Z',pause:'M6 5h4v14H6z M14 5h4v14h-4z',
  orbit:'M20 6q6 8-2 12C9 23 0 12 4 6q5-6 13-1M16 1l2 5h-5 M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  reset:'M3 12a9 9 0 1 0 9-9 10 10 0 0 0-8 4M4 2v6h6',full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  close:'M5 5l14 14M19 5 5 19',back:'M20 12H4m7-7-7 7 7 7',
  left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
  contrast:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 3v18a9 9 0 0 0 0-18Z',
  drag:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3'
}
function icon(name){
  const solid=['pause','play'].includes(name)
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(solid?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const darkQuery=matchMedia('(prefers-color-scheme: dark)')
let playing=!reduce,rotating=!reduce,position=0,clock=0,angle=0,rate=1,selected=-1,hovered=-1,phase=-1,dirty=true
let orbit
const canvas=document.querySelector('canvas'),area=$('space'),reader=$('reader')
try{orbit=createOrbit(canvas)}catch(error){$('warning').hidden=false;console.error(error)}

const isDark=()=>{
  const forced=document.documentElement.dataset.theme
  return forced?forced==='dark':darkQuery.matches
}
const tintOf=a=>isDark()?a.darkColor:a.color
function syncTheme(){
  const dark=isDark()
  orbit?.setTheme(dark)
  labels.forEach((l,i)=>l.style.setProperty('--tint',tintOf(agents[i])))
  if(selected>=0)$('focus').style.setProperty('--tint',tintOf(agents[selected]))
  $('theme').title=dark?'Switch to light paper theme':'Switch to dark slate theme'
  $('theme').setAttribute('aria-label',$('theme').title)
  dirty=true
}
$('theme').onclick=()=>{
  document.documentElement.dataset.theme=isDark()?'light':'dark'
  syncTheme()
}
darkQuery.addEventListener('change',syncTheme)

const fmt=i=>String(i).padStart(2,'0')
for(let i=0;i<5;i++){
  const m=document.createElement('span')
  m.style.left=(i*20)+'%'
  $('marks').append(m)
}

const labels=agents.map((a,i)=>{
  const el=document.createElement('div')
  el.className='node';el.style.setProperty('--tint',tintOf(a))
  el.innerHTML='<button class="hit" aria-hidden="true" tabindex="-1"></button><button class="label"><b>'+a.name+'</b><small></small></button>'
  el.onclick=()=>focus(i===selected?-1:i)
  el.onpointerenter=()=>setHover(i)
  el.onpointerleave=()=>setHover(-1)
  if(orbit)$('labels').append(el)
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
  if(i>=0)expand(false)
  selected=i;dirty=true
  labels.forEach((l,j)=>{
    l.classList.toggle('chosen',i===j)
    l.classList.toggle('dim',i>=0&&i!==j)
    l.lastChild.setAttribute('aria-pressed',j===i)
  })
  $('story').hidden=i!==-1;$('focus').hidden=i===-1
  if(i<0)return
  const a=agents[i]
  $('focus').style.setProperty('--tint',tintOf(a))
  $('focus').innerHTML=
    '<div class="focusBar"><button class="eyebrow" id="back">'+icon('back')+'All teams</button>'+
    '<div class="focusPager"><button id="prevTeam" title="Previous team" aria-label="Previous team">'+icon('left')+'</button>'+
    '<button id="nextTeam" title="Next team" aria-label="Next team">'+icon('right')+'</button></div></div>'+
    '<h1>'+a.name+'</h1><div class="kicker">'+a.variant+'</div><h2></h2><p></p><p class="limit">'+a.limit+'</p><button id="evidence">How we know '+icon('up')+'</button>'
  $('back').onclick=()=>focus(-1)
  $('prevTeam').onclick=()=>focus((i+agents.length-1)%agents.length)
  $('nextTeam').onclick=()=>focus((i+1)%agents.length)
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
  if(selected<0)return
  const [title,text]=agents[selected].phases[phase]
  document.querySelectorAll('.track button').forEach((el,j)=>el.setAttribute('aria-current',phase===j))
  $('focus').querySelector('h2').textContent=fmt(phase+1)+' / '+title
  $('focus').querySelector('p').textContent=text
}
function display(){
  const p=Math.min(4,Math.floor(position/12))
  if(p!==phase){
    phase=p
    buttons.forEach((b,i)=>b.setAttribute('aria-current',phase===i))
    labels.forEach((l,i)=>l.querySelector('small').textContent=agents[i].phases[p][0])
    $('counter').textContent=fmt(p+1)+' / 05'
    updateFocus()
  }
  $('seek').value=position
  $('seek').style.setProperty('--progress',position/60*100+'%')
  $('elapsed').textContent=position<60?'00:'+fmt(Math.floor(position)):'01:00'
}
function jump(i){position=((i+5)%5)*12;display();dirty=true}
function play(state){
  playing=state
  $('play').innerHTML=icon(state?'pause':'play')
  $('play').setAttribute('aria-label',state?'Pause':'Play')
}
function rotate(state){rotating=state;$('rotate').setAttribute('aria-pressed',state)}
syncTheme()
play(playing);rotate(rotating);jump(0)
$('play').onclick=()=>play(!playing)
$('rotate').onclick=()=>rotate(!rotating)
$('prev').onclick=()=>jump(phase-1)
$('next').onclick=()=>jump(phase+1)
$('speed').onclick=()=>{rate=({1:1.5,1.5:2,2:.5,.5:1})[rate];$('speed').textContent=rate+'×'}
$('seek').oninput=e=>{position=+e.target.value;display();dirty=true}
$('reset').onclick=()=>{orbit?.reset();angle=0;dirty=true;focus(-1)}
function expand(state){
  document.body.classList.toggle('expanded',state)
  $('full').setAttribute('aria-pressed',state)
  $('full').title=state?'Show the story':'Enlarge the diagram'
  $('full').setAttribute('aria-label',$('full').title)
}
$('full').onclick=()=>expand(!document.body.classList.contains('expanded'))
expand(false)
if(!orbit)for(const id of ['rotate','reset','hint'])$(id).hidden=true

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
const context='The bug came from a research version of Jet Ski. Imagine giving the same bug report to each team separately. These examples come from reading the code. The clock sets the pace of the story.'
$('task').onclick=()=>modal('Why did the job close?',`
  <h3>Two ways to end up with a blank reply</h3>
  <p>In one case the model sent a blank reply. In the other it kept asking to use tools until it ran out of steps. The software treated both outcomes as success, so the helper could mark the job done without giving anyone an answer.</p>
  <h3>What the fix checks</h3>
  <p>The helper now needs a written answer to report success. If it runs out of steps, it reports an error and can leave a note about where it stopped.</p>
  <h3>How to test it</h3>
  <p>Try both failures again. In each case, check that the job stays open. Then have a second helper take over and check whether it can read the note. In a separate handoff test, the board saved the note but the new helper never saw it.</p>
  <p>${context}</p>
  <p><a href="https://github.com/maceip/agent-coordination-orchestra/blob/main/fault-tests.md" target="_blank" rel="noreferrer">Read the handoff test results</a></p>`)
function compare(p){
  modal('Compare teams','<p>'+context+' Select any team below to inspect it in the diagram.</p><div class="tabs">'+
    phases.map(([title],i)=>'<button data-compare="'+i+'" class="'+(p===i?'active':'')+'">'+title+'</button>').join('')+
    '</div><p>'+phases[p][1]+'</p>'+
    agents.map((a,i)=>'<button class="row" data-pick-team="'+i+'"><b style="color:'+tintOf(a)+'">'+a.name+'</b><div><strong>'+a.phases[p][0]+'</strong>'+a.phases[p][1]+'</div></button>').join(''))
  document.querySelectorAll('[data-compare]').forEach(el=>el.onclick=()=>{jump(+el.dataset.compare);compare(phase)})
  document.querySelectorAll('[data-pick-team]').forEach(el=>el.onclick=()=>{reader.close();focus(+el.dataset.pickTeam)})
}
function notes(i){
  const sources=[...agents,{name:'Google Edge',source:'google-edge'}]
  const file=sources[i].source+'.md'
  modal('Notes and sources','<p>Choose a team to see what we learned from its code. Google Edge shows what a single agent can do on its own.</p><div class="tabs">'+
    sources.map(({name},j)=>'<button data-source="'+j+'" class="'+(i===j?'active':'')+'">'+name+'</button>').join('')+
    '</div><section class="note"></section>')
  showNote($('article').querySelector('.note'),file,reports[file])
  document.querySelectorAll('[data-source]').forEach(el=>el.onclick=()=>notes(+el.dataset.source))
}
$('compare').onclick=()=>compare(phase)
$('sources').onclick=()=>notes(Math.max(selected,0))

document.addEventListener('keydown',e=>{
  if(reader.open||e.target.tagName==='INPUT')return
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();play(!playing)}
  if(e.key==='Escape'||e.key==='0'){expand(false);focus(-1)}
  if(e.key==='ArrowRight')jump(phase+1)
  if(e.key==='ArrowLeft')jump(phase-1)
  if(e.key>='1'&&e.key<='5')focus(+e.key-1)
  if((e.key==='r'||e.key==='R')&&!e.metaKey&&!e.ctrlKey){orbit?.reset();angle=0;dirty=true;focus(-1)}
  if((e.key==='f'||e.key==='F')&&!e.metaKey&&!e.ctrlKey)expand(!document.body.classList.contains('expanded'))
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

orbit?.resize(area.clientWidth,area.clientHeight)
new ResizeObserver(()=>{orbit?.resize(area.clientWidth,area.clientHeight);dirty=true}).observe(area)
let then=performance.now(),frames=0,slow=0,lastUI=0
function frame(now){
  requestAnimationFrame(frame)
  const ms=Math.max(0,now-then),dt=Math.min(.07,ms*.001);then=now
  if(reader.open||document.hidden)return
  if(playing){
    clock+=dt*rate;position=(position+dt*rate)%60
    if(rotating&&!drag)angle+=dt*rate*.053
    if(now-lastUI>50||phase!==Math.floor(position/12)){display();lastUI=now}
    if(ms>23)slow++
    if(++frames===100){if(slow>35)orbit?.tune();frames=slow=0}
  }
  if(playing||dirty){
    orbit?.render(clock,angle,position/12-phase,phase,selected,labels);dirty=false
  }
}
requestAnimationFrame(frame)
