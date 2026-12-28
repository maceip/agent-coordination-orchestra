import {bands,worlds,marks,initials,layout,position} from './worlds.js'
import {createSpace,sky} from './surface.js'
import icons from 'virtual:marks'

export function mountSolar({byId,openTree,targets}){
  const $=s=>document.querySelector(s)
  const stage=$('#sky'),atlas=$('#atlas'),inspect=$('#inspect'),directory=$('#directory')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let active=false,geometry,offset=0,drag,preview=null
  const planets=new Map(),entries=new Map(),rings=[]
  let space,origin,selected=worlds.findIndex(w=>w.id==='antigravity')
  const select=id=>{if(active)transition(id)}
  function previewWorld(id){
    preview=id
    if(id)selected=worlds.findIndex(w=>w.id===id)
    const world=worlds[selected],node=byId[world.id]
    inspect.querySelector('strong').textContent=node.name
    inspect.querySelector('small').textContent=bands[world.ring].title+(world.id==='antigravity'?' · JetSki':'')
    inspect.onclick=()=>select(world.id)
    if(id&&space&&active&&geometry)space.render(selected,offset)
    for(const [key,p] of planets){
      p.classList.toggle('hot',id===key)
      entries.get(key).classList.toggle('hot',id===key)
    }
    const info=$('#caption')
    info.textContent=id?byId[id].name:'Choose a planet to trace its family'
  }
  function wire(el,id){
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')previewWorld(id)})
    el.onfocus=()=>previewWorld(id)
    el.onblur=el.onpointerleave=()=>{if(preview===id)previewWorld(null)}
    el.onclick=()=>select(id)
  }
  for(const band of bands){
    const ring=document.createElement('div')
    ring.className='ring'
    ring.style.setProperty('--track-color',band.color)
    rings.push(ring)
    stage.append(ring)
    const heading=document.createElement('h3')
    heading.textContent=band.title
    heading.style.setProperty('--track-color',band.color)
    directory.append(heading)
    for(const id of band.ids){
      const entry=document.createElement('button')
      entry.textContent=byId[id].name
      wire(entry,id)
      entries.set(id,entry)
      directory.append(entry)
    }
  }
  worlds.forEach(({id},index)=>{
    const planet=document.createElement('button'),n=byId[id]
    planet.className='planet'
    planet.dataset.world=id
    planet.setAttribute('aria-label',n.name)
    planet.style.setProperty('--pigment',bands[worlds[index].ring].color)
    const mark=document.createElement('b')
    mark.setAttribute('aria-hidden','true')
    if(marks[id])mark.innerHTML=icons[marks[id]]
    else mark.textContent=initials[id]
    planet.append(mark)
    wire(planet,id)
    planets.set(id,planet)
    stage.append(planet)
  })
  function update(){
    for(const [i,world] of worlds.entries()){
      const {x,y,diameter}=position(world,0,geometry,offset)
      space?.move(i,{x:x+origin.x,y:y+origin.y,diameter},offset)
      const p=planets.get(world.id)
      p.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) scale('+diameter/100+')'
    }
    space?.render(selected,offset)
  }
  function resize(){
    if(!active)return
    geometry=layout(stage.clientWidth,stage.clientHeight)
    const {rx,step}=geometry
    if(space===undefined){
      space=createSpace($('#space'))
      atlas.classList.toggle('fallback',!space)
    }
    const bounds=atlas.getBoundingClientRect()
    function relative(el){
      const {x,y,width,height}=el.getBoundingClientRect()
      return {x:x-bounds.x,y:y-bounds.y,width,height}
    }
    origin=relative(stage)
    space?.resize(bounds.width,bounds.height,origin.x,origin.y,geometry,relative($('#portrait')))
    sky($('#stars'),geometry)
    rings.forEach((r,i)=>{
      r.style.width=2*rx*(i+1.65)/4.65+'px'
      r.style.height=2*step*(i+1.65)+'px'
    })
    update()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(stage)
  observer.observe($('#portrait'))
  $('#space').addEventListener('webglcontextrestored',resize)
  stage.onpointerdown=e=>{
    if(e.button||e.target.closest('button'))return
    drag={x:e.clientX,offset}
    stage.setPointerCapture(e.pointerId)
  }
  stage.onpointermove=e=>{
    if(!drag)return
    offset=drag.offset+(e.clientX-drag.x)*.008
    update()
  }
  stage.onlostpointercapture=()=>drag=null

  function display(show){
    active=show
    document.body.dataset.view=show?'solar':'tree'
    atlas.hidden=!show
    $('#lineage').hidden=$('#legend').hidden=$('#recent').hidden=show
    const mode=$('#mode'),find=$('#find')
    if(show){
      $('.mapbar').append(mode)
      $('#directory').before(find)
    }else{
      $('nav').prepend(mode)
      $('nav').before(find)
    }
    $('nav').hidden=show
    mode.textContent=show?'Family tree':'Back to planets'
    $('h1').textContent=show?'Agentic Orchestration':'Family tree'
    document.title=show?'Agentic Orchestration':'Family tree of AI agents'
    previewWorld(null)
    if(show)resize()
  }
  function transition(id){
    const boxes=new Map()
    if(!reduce.matches&&Element.prototype.animate)for(const [key,p] of planets)boxes.set(key,p.getBoundingClientRect())
    display(false)
    openTree(id)
    if(id)targets[id].focus({preventScroll:true})
    // Animate the actual tree cards from the last projected planet coordinates.
    // The view transform already contains the tree zoom, so use local distances.
    for(const [key,from] of boxes){
      const card=targets[key],to=card.getBoundingClientRect()
      if(!to.width||!from.width)continue
      const z=to.width/card.offsetWidth
      const dx=(from.left+from.width/2-to.left-to.width/2)/z
      const dy=(from.top+from.height/2-to.top-to.height/2)/z
      const start='translate('+dx+'px,'+dy+'px) scale('+from.width/to.width+','+from.height/to.height+')'
      card.animate([
        {transform:start,opacity:.65,borderRadius:'50%',background:planets.get(key).style.getPropertyValue('--pigment'),color:'transparent'},
        {transform:'none',opacity:1,borderRadius:'10px'}
      ],{duration:640,easing:'cubic-bezier(.2,.75,.15,1)'})
    }
    if(boxes.size)$('#canvas > svg').animate([{opacity:0},{opacity:1}],{delay:350,duration:360,fill:'backwards'})
  }
  $('#mode').onclick=()=>active?transition(null):display(true)
  $('#total').textContent=worlds.length+' systems'
  display(document.body.dataset.view==='solar')
  return {get active(){return active},select}
}
