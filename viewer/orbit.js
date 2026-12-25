import * as T from 'three'
import {agents} from './story.js'

const tau = Math.PI * 2
const {sin,cos,PI}=Math
const teal='#55eaff', blue='#467dff',white='#ddffff'
const color=hex=>new T.Color(hex).convertLinearToSRGB()
const blend={transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}
const vert=`
attribute float size;
attribute float alpha;
attribute float seed;
uniform float time;
uniform float scale;
varying float strength;
varying vec3 tint;
void main(){
  vec3 p=position;
  #ifdef SHELL
    float a=atan(p.z,p.x);
    float wave=.044*sin(a*5.+p.y*6.+time*.53)+.022*cos(p.y*14.-time*.6+a*3.);
    p*=1.+wave;
  #endif
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  float px=size*scale;
  gl_PointSize=max(px,1.);
  tint=color;
  strength=alpha*(.84+.16*sin(time*1.35+seed*100.))*min(px,1.);
}`
const frag=`
varying vec3 tint;
varying float strength;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float r=dot(q,q);
  #ifdef HAZE
    float a=exp(-5.*r)*(1.-smoothstep(.65,1.,r));
  #else
    float a=1.-smoothstep(.06,1.,r);
  #endif
  gl_FragColor=vec4(tint,a*strength);
}`
export function createOrbit(canvas) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,80)
  camera.position.z=30
  const time={value:0},scale={value:1},pixels={value:1}
  let width,height,dpr,rx,ry,radius,zoom=1,tilt=1,quality=1
  let seed=38483
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g}
  const stage=group(),core=group(stage),sky=group()
  // Each set of specks shares a single draw call. No particle objects in the frame loop.
  function cloud(parent,kind='',fixed=false) {
    const pos=[],sizes=[],tints=[],alphas=[],seeds=[]
    return {
      add(x,y,z,c,size,a){
        pos.push(x,y,z);sizes.push(size);alphas.push(a);seeds.push(rand())
        const rgb=color(c);tints.push(rgb.r,rgb.g,rgb.b)
      },
      finish(){
        const geom=new T.BufferGeometry()
        for(const [key,arr,n] of [['position',pos,3],['size',sizes,1],['color',tints,3],['alpha',alphas,1],['seed',seeds,1]])
          geom.setAttribute(key,new T.Float32BufferAttribute(arr,n))
        const points=new T.Points(geom,new T.ShaderMaterial({...blend,vertexColors:true,
          uniforms:{time,scale:fixed?pixels:scale},defines:kind?{[kind]:1}:{},vertexShader:vert,fragmentShader:frag}))
        points.frustumCulled=false;parent.add(points);return points
      }
    }
  }
  function line(parent,geometry,c,opacity){
    const l=new T.LineSegments(geometry,new T.LineBasicMaterial({...blend,color:c,opacity}))
    l.frustumCulled=false;parent.add(l);return l
  }
  function segments(parent,coords,c,a){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    return line(parent,geom,c,a)
  }
  function arc(arr,r,y,s,e,n=160){
    for(let i=0;i<n;i++){
      const a=s+(e-s)*i/n,b=s+(e-s)*(i+1)/n
      arr.push(cos(a)*r,y,sin(a)*r,cos(b)*r,y,sin(b)*r)
    }
  }
  const skyDots=cloud(sky,'',true)
  for(let i=0;i<1900;i++)skyDots.add(rand()*2-1,rand()*2-1,-3,rand()>.42?'#89bfff':white,.6+rand()**5*2,.08+rand()**3*.65)
  skyDots.finish()
  const orbitPlane=group(stage),plane=group(orbitPlane),dust=cloud(plane)
  const fine=[],bold=[],outer=[]
  for(const r of [.49,.53,.76,.98,1,1.02,1.19,1.23])arc(fine,r,0,0,tau,380)
  for(let i=0;i<480;i++){
    const a=tau*i/480,r=i%20===0?1.26:i%5===0?1.24:1.218
    outer.push(cos(a)*1.206,0,sin(a)*1.206,cos(a)*r,0,sin(a)*r)
    if(i%40===0)arc(bold,1.02,0,a,a+.12,15)
  }
  for(let i=0;i<5600;i++){
    const a=rand()*tau,r=(i%2?.99:1.205)+(rand()-.5)**3*.24
    dust.add(cos(a)*r,(rand()-.5)*.032,sin(a)*r,rand()<.36?teal:blue,rand()*1.7+.35,rand()*.65)
  }
  segments(plane,fine,'#51acff',.20);segments(plane,bold,teal,.68);segments(plane,outer,'#74c4ff',.4)
  dust.finish()
  // Fine, tilted ecliptics and illuminated sectors surround the central task.
  const hoops=[]
  for(let j=0;j<4;j++){
    const g=group(core),lines=[],ticks=[]
    arc(lines,1.12+j*.077,0,0,tau,256)
    for(let i=0;i<6;i++)arc(ticks,1.14+j*.077,0,i*tau/6,i*tau/6+.19,18)
    segments(g,lines,j%2?blue:teal,.42);segments(g,ticks,teal,.9)
    g.rotation.set(.38+j*.34,.1,j*.85-.4)
    hoops.push(g)
  }
  const ball=group(core),threads=cloud(ball,'SHELL'),glow=cloud(core,'HAZE')
  glow.add(0,0,0,blue,560,.48);glow.add(0,0,0,teal,320,.27)
  glow.add(0,0,0,'#2fbaff',145,.52);glow.finish()
  // A spherical, rippling wave field. Several families of latitude strands
  // form interference patterns as the globe rotates around its own axis.
  for(let i=0;i<116;i++){
    const v=(i+.5)/116,lat=(v-.5)*PI
    for(let k=0;k<420;k++){
      const a=tau*(k+rand()*.3)/420
      const l=lat+cos(lat)*(.18*sin(a*3+lat*4)+.065*cos(7*a-lat*9))
      const r=.986+rand()*.014,h=cos(l)*r
      const bright=.4+.6*(.5+.5*cos(a*3+l*6))
      threads.add(h*cos(a),sin(l)*r,h*sin(a),i%13===0?white:i%7<3?blue:teal,
        .7+rand()*.98,bright*(.33+rand()*.59)*(.3+.7*cos(lat)))
    }
  }
  for(let i=0;i<4100;i++){
    const x=rand()*2-1,a=rand()*tau,r=1.02+rand()**3*.65
    threads.add(cos(a)*Math.sqrt(1-x*x)*r,x*r,sin(a)*Math.sqrt(1-x*x)*r,rand()<.5?blue:teal,.7+rand()*1.9,rand()*.72)
  }
  threads.finish()
  const woven=group(core)
  const strands=[]
  for(let strand=0;strand<12;strand++){
    for(let i=0;i<220;i++){
      for(let end=0;end<=1;end++){
        const a=tau*(i+end)/220
        const b=.36*sin(3*a+strand*.08)+.09*cos(7*a+.05*strand)
        const r=1.008+strand*.005
        strands.push(r*cos(a)*cos(b),r*sin(b),r*sin(a)*cos(b))
      }
    }
  }
  segments(woven,strands,'#3bcfff',.26)
  const nucleus=group(core)
  line(nucleus,new T.EdgesGeometry(new T.IcosahedronGeometry(.54,0)),teal,.68)
  line(nucleus,new T.EdgesGeometry(new T.OctahedronGeometry(.36)),white,.9)
  const orbs=agents.map((agent,index)=>{
    const g=group(stage),shape=group(g),platform=group(g),dots=cloud(shape),halo=cloud(g,'HAZE')
    const tint=agent.color
    let mesh
    switch(agent.kind){
      case 'icosa':mesh=new T.IcosahedronGeometry(.48,1);break
      case 'knot':mesh=new T.TorusKnotGeometry(.28,.088,60,6,2,3);break
      case 'sun':mesh=new T.IcosahedronGeometry(.38,0);break
      case 'prism':mesh=new T.OctahedronGeometry(.55,0);break
      case 'layers':mesh=new T.BoxGeometry(.61,.61,.61,4,4,4);break
    }
    const wire=new T.WireframeGeometry(mesh)
    line(shape,wire,tint,index===1?.30:index===4?.26:.86)
    const coords=wire.attributes.position
    for(let i=0;i<coords.count;i+=2){
      const start=new T.Vector3().fromBufferAttribute(coords,i),end=new T.Vector3().fromBufferAttribute(coords,i+1)
      if(index!==1 || i%14===0)dots.add(start.x,start.y,start.z,white,index===1?1.35:2.05,index===1?.52:.77)
      for(let j=0;j<(index===1?1:7);j++){
        const point=start.clone().lerp(end,rand()).multiplyScalar(.96+rand()*.06)
        dots.add(point.x,point.y,point.z,tint,1.35,index===1?.2:.76)
      }
    }
    if(index===2){
      const rays=[]
      for(let k=0;k<18;k++){
        let a=k*tau/18
        for(let l=0;l<4;l++){
          const b=a+l*.016
          rays.push(.14*cos(b),.14*sin(b),0,.51*cos(b),.51*sin(b),.12*sin(3*a))
        }
      }
      segments(shape,rays,tint,.95)
    }
    if(index===4)line(shape,new T.EdgesGeometry(mesh),tint,1)
    if(index===3 || index===0)line(shape,new T.EdgesGeometry(new T.OctahedronGeometry(.29)),tint,.94)
    mesh.dispose();dots.finish()
    halo.add(0,0,0,tint,164,.48);halo.add(0,0,0,tint,76,.53);halo.add(0,0,0,white,24,.9)
    halo.add(0,-.52,0,tint,78,.4);halo.finish()
    const base=[],tick=[]
    for(const r of [.36,.44,.49,.61])arc(base,r,0,0,tau,92)
    for(let j=0;j<36;j++)arc(tick,.55,0,j*tau/36,j*tau/36+.075,3)
    for(let i=0;i<3;i++)arc(tick,.64,0,2.094*i,2.094*i+.6,16)
    segments(platform,base,tint,.49);segments(platform,tick,tint,.96)
    platform.position.y=-.52
    const path=group(stage),rays=[],trace=cloud(path),packet=cloud(path,'HAZE')
    for(let j=0;j<5;j++){
      const bend=(j-2)*.036
      for(let i=0;i<80;i++){
        const x=i/80,y=(i+1)/80
        rays.push(x,bend*sin(x*PI),0,y,bend*sin(y*PI),0)
      }
    }
    segments(path,rays,tint,.29)
    for(let i=0;i<92;i++)trace.add(rand(),(rand()-.5)*.012,0,tint,.9+rand()*1.55,rand()*.92)
    trace.finish()
    for(let j=0;j<3;j++){
      packet.add(0,0,0,[white,tint,tint][j],[9,22,44][j],[1,.85,.39][j])
    }
    const pulse=packet.finish()
    const materials=[]
    for(const obj of [shape,platform,path])obj.traverse(child=>{
      if(child.isLineSegments)materials.push([child.material,child.material.opacity])
    })
    return {g,shape,platform,path,pulse,materials}
  })
  let compact
  function resize(w,h) {
    width=w;height=h
    camera.left=-5*w/h;camera.right=-camera.left;camera.updateProjectionMatrix()
    sky.scale.set(5*w/h,5,1)
    compact=w<550;rx=5*w/h*(compact?.707:.78);ry=Math.min(3.21,rx*1.25)
    radius=Math.min(1.63,rx*.35,ry*.485)
    dpr=Math.min(window.devicePixelRatio,1.8,Math.sqrt(2400000/(w*h)))*quality
    renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);pixels.value=dpr
  }
  function render(t,angle,progress,phase,selection,labels) {
    time.value=t
    const offset=.4
    stage.position.y=offset;stage.scale.setScalar(zoom)
    scale.value=height/700*radius/1.53*dpr*zoom
    core.scale.setScalar(radius)
    ball.rotation.set(.18+sin(t*.19)*.17,t*.14,.38)
    woven.rotation.set(.61+.24*sin(t*.5),-t*.17,-.41)
    nucleus.rotation.set(t*.23,t*.34,.4)
    hoops.forEach((g,i)=>{g.rotation.y=t*(i%2?-.15:.11);g.rotation.z=i*.85-.4+.16*sin(t*.4+i)})
    const z=Math.min(ry*tilt,(4.35-(height<640?1.26:1.04))/zoom)
    plane.scale.set(rx,rx,rx);plane.rotation.set(Math.PI/2,angle,0)
    orbitPlane.scale.y=z/rx
    orbs.forEach(({g,shape,platform,path,pulse,materials},i)=>{
      const a=angle+i*tau/5-PI/2
      const x=cos(a)*rx,y=-sin(a)*z
      const depth=sin(a)
      const active=selection===i,dim=selection!==-1&&!active
      for(const [mat,alpha] of materials)mat.opacity=alpha*(dim?.32:active?1.42:1)
      pulse.visible=!dim
      g.position.set(x,y,depth*rx)
      const size=(.78+.07*depth)*(selection===i?1.18:1)*radius
      g.scale.setScalar(size)
      shape.rotation.set(.48+.24*sin(t*.51+i),i===2?.43*sin(t*.42):i===1?.7*sin(t*.5):t*.48+i,.24+t*.09)
      platform.rotation.set(.35,t*.46+i,0)
      path.rotation.z=Math.atan2(y,x)
      const dist=Math.hypot(x,y)
      path.position.set(x*radius*.84/dist,y*radius*.84/dist,0)
      const len=dist-radius*.84-size*.14
      path.scale.set(len,Math.min(3,len),1)
      const f=(progress*4+i*.212)%1
      pulse.position.x=phase===2?.5-.5*cos(f*tau):phase>=3?1-f:f
      const inset=compact?62:Math.min(width*.16,108)
      const px=width*(.5+x*zoom/(camera.right*2))
      const dx=Math.max(inset-px,Math.min(0,width-inset-px))
      const py=height*(.5-(y*zoom+offset)/10)
      labels[i].style.transform='translate3d('+px.toFixed(2)+'px,'+py.toFixed(2)+'px,0)'
      labels[i].style.setProperty('--shift',Math.round(height*size*zoom*.072)+'px')
      labels[i].style.setProperty('--dx',Math.round(dx)+'px')
    })
    renderer.render(scene,camera)
  }
  return {resize,render,adjustZoom(f){zoom=T.MathUtils.clamp(zoom*f,.83,1.095)},
    reset(){zoom=1;tilt=1},tiltBy(d){tilt=T.MathUtils.clamp(tilt+d,.78,1.05)},
    tune(){if(quality>.68&&dpr>1){quality*=.82;resize(width,height)}}}
}
