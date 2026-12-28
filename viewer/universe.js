import * as T from 'three'

const vertexShader=`
  varying vec2 uv0;
  void main(){
    uv0=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
function layer(fragmentShader,uniforms={}){
  return new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({
    vertexShader,fragmentShader:'varying vec2 uv0;\n'+fragmentShader,uniforms,transparent:true,depthWrite:false
  }))
}

// Dust clouds are rendered once, independently of the point stars. The three
// star fields and the more distant systems move at different rates on drag.
const clouds=`
  uniform highp sampler3D field;
  float turbulence(vec3 p){
    float f=0.,a=.53;
    for(int i=0;i<8;i++){
      f+=texture(field,p/64.).r*a;
      p=p.yzx*2.08+4.4;
      a*=.54;
    }
    return f;
  }
  void main(){
    vec2 p=uv0-.5;
    float x=p.x-.45*p.y;
    float y=p.y+.54*p.x-.12;
    vec3 loc=vec3(x*4.,y*8.,3.2);
    float warp=turbulence(loc);
    float filaments=turbulence(loc*2.8+warp*3.);
    float dust=turbulence(loc*5.5+vec3(3.,1.,0.)*filaments);
    float ridge=y+(warp-.55)*.32;
    float w=exp(-abs(ridge)*8.);
    float cloud=w*pow(max(0.,filaments+dust*.42-.36),2.)*1.7;
    vec3 color=mix(vec3(.13,.41,.69),vec3(.62,.27,.39),smoothstep(.34,.80,warp+.17*x));
    color=mix(color,vec3(.74,.67,.59),smoothstep(.55,.95,dust)*.72);
    vec3 rgb=vec3(.009,.021,.047)+vec3(.03,.065,.13)*warp;
    rgb+=color*cloud*(1.-.83*exp(-abs(ridge+.03)*68.));
    gl_FragColor=vec4(pow(rgb,vec3(.69)),1.);
  }`

const horizon=`
  uniform float t;
  void main(){
    vec2 p=(uv0-.5)*2.;
    float r=length(p);
    float d=length(p*vec2(1.,6.8));
    float arc=length(vec2(p.x,p.y-.065));
    float hot=exp(-45.*abs(arc-.285))*smoothstep(-.05,.17,p.y);
    float disk=exp(-3.8*d)*smoothstep(.21,.32,r)*(1.-smoothstep(.54,.97,r));
    float stream=exp(-abs(p.y)*47.)*(1.-smoothstep(.22,.96,abs(p.x)));
    float halo=exp(-99.*abs(r-.233));
    float streak=.86+.14*sin(54.*d+atan(p.y,p.x)*3.-t);
    vec3 glow=vec3(1.,.51,.19)*(hot*.86+8.*disk*streak+stream*1.7+halo);
    glow+=vec3(.95,.83,.68)*pow(stream,2.);
    float hole=1.-smoothstep(.216,.242,r);
    gl_FragColor=vec4(glow*(1.-hole),max(hole,max(1.-smoothstep(.215,.47,r),smoothstep(.02,.24,glow.r))));
  }`
const corona=`
  uniform highp sampler3D field;
  uniform float t;
  void main(){
    vec2 p=(uv0-.5)*6.;
    float r=length(p);
    vec2 dir=p/max(.001,r);
    float strand=texture(field,vec3(dir*.32,t*.005)).r;
    float fire=texture(field,vec3(dir*.94,t*.009+r*.14)).r;
    float d=max(0.,r-1.);
    float rays=exp(-d*(9.-strand*6.))*fire;
    float a=exp(-d*3.3)*.57+exp(-d*34.)*.65+.58*rays;
    vec3 c=vec3(1.,.39,.065)+vec3(0.,.39,.12)*exp(-d*10.);
    gl_FragColor=vec4(c,a*(1.-smoothstep(2.,3.,r)));
  }`

export function universe(renderer,scene,field){
  const time={value:0}
  const haze=layer(clouds,{field:{value:field}})
  const target=new T.WebGLRenderTarget(1,1)
  const camera=new T.OrthographicCamera(-.5,.5,.5,-.5,.1,10)
  camera.position.z=1
  const nebula=layer('uniform sampler2D sky; void main(){gl_FragColor=texture2D(sky,uv0);}',{sky:{value:target.texture}})
  nebula.material.transparent=false
  nebula.position.z=-700
  scene.add(nebula)
  let seed=2175
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const stars=[4800,1250,180].map((count,i)=>{
    const coords=[],colors=[]
    for(let n=0;n<count;n++){
      const x=rand()-.5
      const y=n%3?rand()-.5:.12-x*.54+(rand()+rand()-1)*.27
      coords.push(x,y,0)
      const v=.25+rand()*.75
      colors.push(v*(.72+rand()*.48),v*.9,v*(.69+rand()*.71))
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const material=new T.ShaderMaterial({
      vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{size:{value:1},t:time},
      vertexShader:`
        uniform float size,t;
        varying vec3 tint;
        void main(){
          tint=color*(.85+.15*sin(t*1.5+position.y*433.));
          gl_PointSize=size;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 tint;
        void main(){
          vec2 p=abs(gl_PointCoord-.5)*2.;
          float r=length(p);
          float a=exp(-6.*r)+.7*exp(-48.*r*r);
          a+=.22*exp(-min(p.x,p.y)*38.)*(1.-smoothstep(.1,1.,r));
          gl_FragColor=vec4(tint,a);
        }`})
    const points=new T.Points(geo,material)
    points.position.z=-600+i*50
    scene.add(points)
    return points
  })
  const blackHole=layer(horizon,{t:time})
  blackHole.rotation.z=.25
  const sunGlow=layer(corona,{t:time,field:{value:field}})
  sunGlow.material.blending=T.AdditiveBlending
  scene.add(blackHole,sunGlow)
  const radii=[9,15,23]
  const systems=[0xffcd93,0x95d7ff].map((color,j)=>{
    const group=new T.Group()
    const dot=new T.CircleGeometry(1,24)
    const core=new T.Mesh(dot,new T.MeshBasicMaterial({color}))
    core.scale.setScalar(2.4)
    group.add(core)
    const moons=radii.map((radius,k)=>{
      const circle=new T.EllipseCurve(0,0,radius,radius*.48).getPoints(96)
      const path=new T.LineLoop(new T.BufferGeometry().setFromPoints(circle),
        new T.LineBasicMaterial({color,transparent:true,opacity:.29}))
      const moon=new T.Mesh(dot,new T.MeshBasicMaterial({color,transparent:true,opacity:.78}))
      moon.scale.setScalar(1.1+k*.23)
      group.add(path,moon)
      return moon
    })
    group.rotation.z=j?-.43:.51
    scene.add(group)
    return {group,moons}
  })
  let w,h
  return {
    resize(width,height){
      w=width
      h=height
      const s=Math.min(1,1100/w)
      target.setSize(Math.round(w*s),Math.round(h*s))
      renderer.setRenderTarget(target)
      renderer.render(haze,camera)
      renderer.setRenderTarget(null)
      nebula.scale.set(w+24,h+24,1)
      stars.forEach((star,i)=>{
        star.scale.set(w+70,h+70,1)
        star.material.uniforms.size.value=[2.5,4.5,11][i]*renderer.getPixelRatio()
      })
      blackHole.scale.setScalar(Math.min(w*.14,h*.125,94))
      systems.forEach(({group})=>group.scale.setScalar(Math.min(1,w/650+.19)))
    },
    update(t,angle,tilt,cy,r){
      time.value=t
      const x=Math.sin(angle),y=tilt-1
      nebula.position.x=x*4
      stars.forEach((star,i)=>{
        star.position.x=x*(6+i*9)
        star.position.y=y*(18+22*i)
      })
      blackHole.position.set(w*.391+x*9,h*.408+y*15,-410)
      systems.forEach(({group,moons},i)=>{
        group.position.set(w*(i?.402:-.404)+x*15,h*(i?-.39:.392)+y*31,-380)
        moons.forEach((moon,k)=>{
          const a=t*.44/(1+k)+k*2.3+i
          const radius=radii[k]
          moon.position.set(Math.cos(a)*radius,Math.sin(a)*radius*.48,1)
        })
      })
      sunGlow.position.set(0,cy,-100)
      sunGlow.scale.setScalar(r*6)
    }
  }
}
