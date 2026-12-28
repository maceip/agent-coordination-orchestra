import * as T from 'three'
import {volume,globe,dust} from './surface.js'
import {universe} from './universe.js'
import {agents} from './story.js'

// Orbit order is for visual spacing only. Lineage comes from tree.json.
const tracks={
  muse:          {lane:0,start:-1.06,size:.61,tilt:.20},
  'claude-duet': {lane:1,start: .31,size:.84,tilt:.23},
  antigravity:   {lane:2,start:-2.23,size:1,tilt:.25},
  deepseek:      {lane:3,start:2.08,size:.94,tilt:-.36},
  perplexity:    {lane:4,start:1.04,size:.92,tilt:.47},
  'grok-bot':    {lane:5,start:-.72,size:1.16,tilt:-.13},
  'step-code':   {lane:6,start:3.06,size:.98,tilt:.39}
}
const clamp=T.MathUtils.clamp
// Try the closest clear label positions first. Keep text off the sun, the
// other worlds and previously placed labels when orbits come into alignment.
function caption(body,all,used,width,height){
  const {x,y,r,w,h}=body
  const gap=r+5
  const valid=(u,v)=>{
    if(used.some(b=>Math.abs(u-b.u)<(w+b.w)/2+4&&Math.abs(v-b.v)<(h+b.h)/2+4))return false
    return !all.some(b=>Math.hypot(Math.max(0,Math.abs(u-b.x)-w/2),Math.max(0,Math.abs(v-b.y)-h/2))<b.r+2)
  }
  for(let n=0;n<height;n+=h+5){
    for(const [dx,dy] of [[0,gap+h/2+n],[0,-gap-h/2-n],[gap+w/2,n],[-gap-w/2,n],[gap+w/2,-n],[-gap-w/2,-n]]){
      const u=Math.round(clamp(x+dx,w/2+3,width-w/2-3))
      const v=Math.round(clamp(y+dy,h/2+4,height-h/2-4))
      if(valid(u,v))return {u,v,w,h}
    }
  }
  return {u:x,v:y,w,h}
}

export function createOrbit(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,3000)
  camera.position.z=1200
  const field=volume()
  const background=universe(renderer,scene,field)
  const sphere=new T.SphereGeometry(1,256,160)
  const star=new T.Mesh(sphere,globe(field,-1))
  const rings=dust()
  scene.add(star,rings)
  const circle=new T.BufferGeometry().setFromPoints(new T.EllipseCurve(0,0,1,1).getPoints(512))
  const bodies=agents.map((a,i)=>{
    const mesh=new T.Mesh(sphere,globe(field,i,a.id))
    const path=new T.LineLoop(circle,new T.LineBasicMaterial({color:0xbfd9fc,transparent:true}))
    scene.add(mesh,path)
    return {mesh,path,...tracks[a.id]}
  })
  let width,height,tilt=1,hovered=-1
  function resize(w,h,labels){
    width=Math.max(1,w)
    height=Math.max(1,h)
    camera.left=-width/2
    camera.right=width/2
    camera.bottom=-height/2
    camera.top=height/2
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
    renderer.setSize(width,height,false)
    background.resize(width,height)
    bodies.forEach((b,i)=>{
      b.w=labels[i].lastChild.offsetWidth
      b.h=labels[i].lastChild.offsetHeight
    })
  }
  function render(t,angle,selected,labels){
    if(!width)return
    const rx=Math.min(width*.413,height*.76)
    const ry=Math.min(height*.405,rx*1.25)*tilt
    const unit=Math.min(rx,ry*.96,480)
    const sun=unit*.18
    background.update(t*.45,angle,tilt,0,sun)
    star.scale.setScalar(sun)
    star.rotation.y=t*.015
    const sunDisc={x:width/2,y:height/2,r:sun+3}
    const discs=[sunDisc,...bodies]
    for(const [i,b] of bodies.entries()){
      const radius=.34+.11*b.lane
      const phase=b.start+angle+t*(.022+.004*(6-b.lane))
      b.x=width/2+Math.cos(phase)*rx*radius
      b.y=height/2+Math.sin(phase)*ry*radius
      b.path.position.z=-180
      b.path.scale.set(rx*radius,ry*radius,1)
      const active=selected===i||hovered===i
      b.path.material.opacity=active?.76:.23
      b.path.material.color.set(active?agents[i].color:0xbfd9fc)
      b.r=unit*.109*b.size*(active?1.09:1)
    }
    // Compress apparent radii only during close conjunctions, so both bodies
    // remain distinct without changing their angular speeds or orbital paths.
    for(const [i,b] of bodies.entries()){
      for(const other of bodies.slice(i+1)){
        const available=Math.hypot(b.x-other.x,b.y-other.y)-3
        const scale=Math.min(1,available/(b.r+other.r))
        b.r*=scale
        other.r*=scale
      }
    }
    const used=[]
    for(const [i,b] of bodies.entries()){
      const {mesh,x,y,r}=b
      mesh.position.set(x-width/2,height/2-y,0)
      mesh.scale.setScalar(r)
      mesh.rotation.set(.16,i*2.2+t*(.039+.005*(i%4)),b.tilt,'ZXY')
      const {lightDir,focus}=mesh.material.uniforms
      lightDir.value.set(-mesh.position.x,-mesh.position.y,mesh.position.length()*.62).normalize()
      focus.value=selected<0||selected===i||hovered===i?1:.66
      if(agents[i].id==='step-code'){
        rings.position.copy(mesh.position)
        rings.scale.copy(mesh.scale)
      }
      const label=caption(b,discs,used,width,height)
      used.push(label)
      const el=labels[i],px=Math.round(x),py=Math.round(y)
      el.style.transform='translate3d('+px+'px,'+py+'px,0)'
      el.style.setProperty('--diameter',Math.round(r*2)+'px')
      el.lastChild.style.left=label.u-px+'px'
      el.lastChild.style.top=label.v-py+'px'
    }
    renderer.render(scene,camera)
  }
  return {
    resize,render,
    setHovered(i){hovered=i},
    tiltBy(d){tilt=clamp(tilt+d,.78,1.04)}
  }
}
