import * as T from 'three'
import {volume,globe,dust} from './surface.js'
import {universe} from './universe.js'
import {agents} from './story.js'

const tau=Math.PI*2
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
  const circle=new T.EllipseCurve(0,0,1,1).getPoints(512)
  const path=new T.LineLoop(new T.BufferGeometry().setFromPoints(circle),
    new T.LineBasicMaterial({color:0xbfd9fc,opacity:.32,transparent:true}))
  scene.add(path)
  const bodies=agents.map((a,i)=>{
    const mesh=new T.Mesh(sphere,globe(field,i,a.id))
    scene.add(mesh)
    return mesh
  })
  let width,height,zoom=1,tilt=1,hovered=-1
  function resize(w,h){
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
  }
  function render(t,angle,selected,labels){
    const small=width<620
    const cy=small?21:25
    const rx=width*.37*zoom
    const ry=Math.min(height*.328*tilt*zoom,rx*1.35)
    const unit=Math.min(rx*.164,ry*.215,78)
    const sun=unit*1.78
    background.update(t,angle,tilt,cy,sun)
    star.position.y=cy
    star.scale.setScalar(sun)
    star.rotation.y=t*.028
    path.position.set(0,cy,-180)
    path.scale.set(rx,ry,1)

    bodies.forEach((mesh,i)=>{
      const a=angle+i*tau/bodies.length-Math.PI/2
      const x=Math.cos(a)*rx,y=-Math.sin(a)*ry
      const active=selected===i
      const radius=unit*[.97,1.12,.8,.86,.92,.89,.67][i]*(active?1.12:hovered===i?1.06:1)
      mesh.position.set(x,y+cy,0)
      mesh.scale.setScalar(radius)
      mesh.rotation.set(.16,i*2.2+(agents[i].dead?0:t*.076),[.25,-.13,.23,.47,-.36,.39,.2][i],'ZXY')
      mesh.material.uniforms.lightDir.value.set(-x,-y,Math.hypot(x,y)*.62).normalize()
      mesh.material.uniforms.focus.value=selected<0||active||hovered===i?1:.59
      if(agents[i].id==='step-code'){
        rings.position.copy(mesh.position)
        rings.scale.copy(mesh.scale)
      }
      const inset=small?54:84
      const px=Math.round(width/2+x),py=Math.round(height/2-y-cy)
      const dx=Math.round(T.MathUtils.clamp(px,inset,width-inset)-px)
      const style=labels[i].style
      style.transform='translate3d('+px+'px,'+py+'px,0)'
      style.setProperty('--shift',Math.ceil(radius)+'px')
      style.setProperty('--dx',dx+'px')
    })
    renderer.render(scene,camera)
  }
  function hitAt(clientX,clientY){
    const rect=canvas.getBoundingClientRect()
    const x=clientX-rect.left-width/2,y=height/2-clientY+rect.top
    return bodies.findIndex(b=>Math.hypot(x-b.position.x,y-b.position.y)<b.scale.x+3)
  }
  return {
    resize,render,hitAt,
    setHovered(i){hovered=i},
    adjustZoom(f){zoom=T.MathUtils.clamp(zoom*f,.88,1.07)},
    tiltBy(d){tilt=T.MathUtils.clamp(tilt+d,.87,1.025)}
  }
}
