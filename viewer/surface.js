import * as T from 'three'
import {worlds} from './worlds.js'

// Sample a repeating volume in object space. Mountain ridges, atmospheric bands
// and clouds follow the spinning mesh without a UV seam at either pole.
export function volume(){
  const data=new Uint8Array(64**3)
  let seed=147
  for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24
  const tex=new T.Data3DTexture(data,64,64,64)
  tex.format=T.RedFormat
  tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

const terrain=`
  uniform highp sampler3D field;
  uniform float seed, kind;
  // Evaluate pits and their raised rims on the sphere, including across cells.
  float crater(vec3 p){
    vec3 cell=floor(p);
    float h=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
      vec3 q=cell+vec3(i,j,k);
      vec3 shift=fract(sin(vec3(dot(q,vec3(19,31,53)),dot(q,vec3(41,77,13)),dot(q,vec3(17,7,23))))*1293.);
      float r=length(p-q-.25-shift*.5)/(.16+.27*shift.y);
      h+=smoothstep(.2,1.,r)-1.+.26*exp(-60.*(r-1.)*(r-1.));
    }
    return h;
  }
  varying vec3 local, facing, point;
  float noise3(vec3 p){
    return texture(field, (p+seed)/64.).r-.5;
  }
  float fbm(vec3 p){
    float f=0., amp=1.;
    for(int i=0;i<6;i++){
      f+=amp*noise3(p);
      p=p.yzx*2.08+vec3(3.1,-.8,1.3);
      amp*=.53;
    }
    return f;
  }
`
const vertexShader=terrain+`
  void main(){
    local=position;
    facing=normalMatrix*normal;
    float h=0.;
    if(kind==1. || kind==2.){
      // Solid worlds have actual relief above sea level.
      float rock=fbm(position*3.);
      h=kind==1.?max(0.,rock)*.027:rock*.033;
    }
    if(kind==4.)h=.038*crater(position*3.1)+.016*crater(position*7.5)+.006*fbm(position*8.);
    vec4 pos=modelViewMatrix*vec4(position*(1.+h),1.);
    point=pos.xyz;
    gl_Position=projectionMatrix*pos;
  }
`
// Palettes and lighting here are display-referred (sRGB).
const fragmentShader=terrain+`
  uniform vec3 lightDir, base, mid, high;
  uniform float focus;
  uniform bool storm;
  void main(){
    vec3 p=normalize(local), n=normalize(facing);
    float limb=1.-clamp(n.z,0.,1.);
    if(kind==3.){
      float boils=fbm(p*9.);
      float fire=fbm(p*28.+boils*.95)+noise3(p*86.)*.38;
      float gold=1.03-.86*limb+.38*fire+.20*boils;
      vec3 sun=mix(vec3(1.,.28,.025),vec3(1.,.94,.60),smoothstep(.05,1.12,gold));
      gl_FragColor=vec4(sun+pow(limb,4.)*vec3(0.,.56,.26),1.);
      return;
    }
    float gloss=0.;
    vec3 albedo;
    vec3 face=normalize(cross(dFdx(point),dFdy(point)));
    if(kind==0.){
      // Turbulent gas belts, with wind shear around the equator.
      float wind=fbm(p*3.);
      float y=p.y+.046*wind;
      float curl=fbm(vec3(p.x*6.,y*18.,p.z*6.)+wind);
      float b=y*(9.+mod(seed,10.))+.66*curl;
      float belts=.52+.19*sin(b)+.17*sin(2.42*b)+.07*sin(5.4*b)+.20*curl;
      albedo=mix(base,mid,smoothstep(.04,.63,belts));
      albedo=mix(albedo,high,smoothstep(.55,.93,belts));
      if(base.b>base.r*2.){
        albedo=mix(mix(base,high,.5+.48*p.y),albedo,.35);
        albedo+=vec3(.18,.23,.26)*smoothstep(.52,.84,curl);
      }
      if(storm){
        vec2 vortex=(p.xy-vec2(.26,-.32))*vec2(4.5,9.);
        float d=length(vortex)+.22*curl;
        if(p.z>0.)albedo=mix(albedo,vec3(.86,.38,.20)+.1*sin(d*13.+curl),1.-smoothstep(.55,1.,d));
      }
      albedo+=.045*noise3(p*79.);
    }else{
      float h=fbm(p*3.);
      float rock=fbm(p*17.);
      float grain=noise3(p*102.);
      if(kind==1.){
        float land=smoothstep(-.018,.012,h);
        vec3 sea=mix(base,mid,smoothstep(-.52,.04,h));
        vec3 continents=mix(high,vec3(.17,.31,.24),smoothstep(.02,.24,h+.1*rock));
        continents+=rock*.26+grain*.09;
        float frost=smoothstep(.74,.97,abs(p.y)+.16*h+.09*rock);
        albedo=mix(mix(sea,continents,land),vec3(.94,.96,1.),frost);
        float front=fbm(p*5.7+vec3(.8,p.x*.8,3.2));
        float mist=fbm(p*12.+front*1.65)+front;
        float cloud=smoothstep(.10,.74,mist);
        albedo=mix(albedo,vec3(.99,.97,.94),cloud);
        gloss=(1.-land)*(1.-cloud);
        n=normalize(mix(n,face,.53*land*(1.-cloud)));
      }else{
        float veins=abs(fbm(p*5.+.8*h));
        float dust=.47+h+.24*rock+.14*grain;
        albedo=mix(base,mid,smoothstep(-.06,.54,dust));
        albedo=mix(albedo,high,smoothstep(.48,1.,dust))+.16*rock;
        albedo*=.77+.23*smoothstep(0.,.13,veins);
        n=normalize(mix(n,face,kind==4.?.86:.44));
        if(kind==4.)albedo=mix(albedo,mid,.39)*(1.+.27*crater(p*3.1)+.16*crater(p*16.));
        else albedo=mix(albedo,vec3(.96,.91,.85),smoothstep(.91,1.,abs(p.y)+.07*h));
      }
    }
    float incidence=dot(n,lightDir);
    float day=pow(max(0.,(incidence+.10)/1.1),.68);
    float shine=pow(max(0.,dot(n,normalize(lightDir+vec3(0,0,1)))),48.);
    vec3 rgb=albedo*(.13+.94*day)*vec3(1.05,1.,.97);
    rgb+=vec3(.015,.028,.065)*(1.-day);
    rgb+=shine*(.037+.65*gloss);
    vec3 air=mix(mid,vec3(.78,.89,1.),.61);
    if(kind!=4.)rgb+=air*pow(limb,2.7)*(.29+.78*day);
    gl_FragColor=vec4(rgb*focus,1.);
  }
`

const palettes=[
  ['133165','478bc1','e7f6fc'], ['4b241e','c77645','ffdeb0'],
  ['162f54','32968d','f3e7ae'], ['322045','9267a2','f6dae0'],
  ['351b2d','c85742','ffd899'], ['243b59','7599a3','e5f7fb'],
  ['20224f','6560b7','ddd9ff'], ['332421','b69067','fff1ce'],
  ['143856','18a3ad','bef9ff'], ['632537','d67d72','ffe8c9']
]
// Surface type, deep shadows, midtones and highlights for the seven worlds.
const surfaces={
  antigravity:[1,'051646','128bbc','d5bc81'],
  'grok-bot':[0,'452e23','bc7544','ffebc5'],
  'claude-duet':[2,'6a2419','d56c38','eab886'],
  perplexity:[0,'1f7189','58b2c4','c8f6ee'],
  deepseek:[0,'071848','204baf','659aed'],
  'step-code':[0,'7e5c40','d8b381','fff1d2'],
  muse:[4,'39363b','898583','ddd5c6']
}
export function globe(field,index,id=worlds[index]?.id){
  const [kind,...palette]=surfaces[id]??[
    index<0?3:[0,2,1,0,2,0,0,2,0,2,1][index%11],...palettes[Math.abs(index)%palettes.length]
  ]
  const [base,mid,high]=palette.map(hex=>new T.Color('#'+hex).convertLinearToSRGB())
  const uniforms={focus:1,storm:id==='grok-bot',field,base,mid,high,kind,seed:index*7.31,lightDir:new T.Vector3()}
  return new T.ShaderMaterial({vertexShader,fragmentShader,
    uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}]))})
}

// Inclined dust rings are real annuli. Depth testing hides the far side
// behind the globe, and the rings pass through the globe's cast shadow.
export function dust(){
  const geometry=new T.RingGeometry(1.19,1.75,256)
  const material=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      varying vec3 v;
      void main(){
        v=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 v;
      void main(){
        float r=length(v);
        float a=.44+.16*sin(94.*r)+.07*sin(413.*r)+.19*sin(32.*r);
        a*=smoothstep(.009,.018,abs(r-1.54))*smoothstep(1.19,1.28,r)*(1.-smoothstep(1.62,1.75,r));
        float shade=smoothstep(.80,1.,abs(v.y))+.18;
        gl_FragColor=vec4(mix(vec3(.64,.74,.87),vec3(1.,.88,.66),sin(r*43.)*.4+.5)
                          *(v.x>0.?shade:1.),a);
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.rotation.set(-1.32,0,.39,'ZXY')
  return mesh
}

export function createSpace(canvas){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!context)return null
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1,1,0,1,2000)
  camera.position.z=1000
  const field=volume()
  const sphere=new T.SphereGeometry(1,128,96)
  const detail=new T.SphereGeometry(1,256,160)
  const planets=worlds.map((_,i)=>new T.Mesh(sphere,globe(field,i)))
  const star=new T.Mesh(detail,globe(field,-1))
  const portrait=new T.Mesh(detail,planets[0].material)
  // The portrait shares the field and palette but has studio lighting.
  const materials=planets.map(({material})=>new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms:{...material.uniforms,
      lightDir:{value:new T.Vector3(-.86,.47,.42).normalize()}}
  }))
  const rings=dust()
  scene.add(star,...planets,portrait,rings)
  function place(mesh,x,y,r){
    mesh.position.set(x,camera.top-y,0)
    mesh.scale.setScalar(r)
  }
  return {
    resize(width,height,x,y,g,frame){
      renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
      renderer.setSize(width,height,false)
      camera.right=width
      camera.top=height
      camera.updateProjectionMatrix()
      place(star,x+g.cx,y+g.cy,g.star/2)
      const r=Math.min(frame.width/3.5,frame.height*.46)
      for(const mesh of [portrait,rings])place(mesh,frame.x+frame.width/2,frame.y+frame.height/2,r)
    },
    move(index,{x,y,diameter},time){
      const mesh=planets[index]
      const dx=star.position.x-x,dy=star.position.y-(camera.top-y)
      mesh.material.uniforms.lightDir.value.set(dx,dy,Math.hypot(dx,dy)*.64).normalize()
      place(mesh,x,y,diameter/2)
      mesh.rotation.set(.16,time*.10+index*2.4,worlds[index].id==='antigravity'?.39:.53*Math.sin(index*2),'ZXY')
    },
    render(index,time){
      star.rotation.y=time*.035
      portrait.material=materials[index]
      portrait.rotation.copy(planets[index].rotation)
      rings.visible=worlds[index].id==='antigravity'||index%5===0
      renderer.render(scene,camera)
    }
  }
}

// Static background, redrawn only when the viewport changes.
export function sky(canvas,{cx,cy,star}){
  const scale=Math.min(2,window.devicePixelRatio||1)
  canvas.width=2*cx*scale
  canvas.height=2*cy*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  let seed=41
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  function glow(x,y,r,stops){
    const fill=ctx.createRadialGradient(x,y,0,x,y,r)
    for(const [offset,color] of stops)fill.addColorStop(offset,color)
    ctx.fillStyle=fill
    ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<165;i++){
    const x=rand()*cx*2,y=cy*(1.55-x/cx*.68+(rand()+rand()-1)*.86)
    glow(x,y,cy*(.07+rand()*.45),[[0,i%3?'#143f740d':'#55486310'],[1,'#00000000']])
  }
  for(let i=0;i<cx*cy*.012;i++){
    const x=rand()*cx*2,y=rand()*cy*2,r=.23+rand()**7
    if(r>1.17)glow(x,y,6,[[0,'#83bcffa8'],[1,'#00000000']])
    ctx.fillStyle=rand()>.26?'#c3d9ff':'#ffe6c4'
    ctx.globalAlpha=.16+rand()*.59
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  ctx.globalAlpha=1
  glow(cx,cy,star*1.95,[[0,'#ffb156'],[.251,'#ff9b37'],[.27,'#fe8310a8'],[.33,'#f46b1044'],[.54,'#ff780f13'],[1,'#00000000']])
}
