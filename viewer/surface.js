// Bake the visible hemisphere once per body. Sample the same field in 3D
// at every scale so the bands and storm fronts foreshorten near the limb.
function noise(seed){
  const grid=new Float32Array(32768)
  for(let i=0;i<grid.length;i++)grid[i]=(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  const smooth=x=>x*x*(3-2*x)
  const mix=(a,b,t)=>a+(b-a)*t
  return (x,y,z)=>{
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
    const u=smooth(x-i),v=smooth(y-j),w=smooth(z-k)
    const sample=(a,b,c)=>grid[(a&31)+((b&31)<<5)+((c&31)<<10)]
    const row=(b,c)=>mix(sample(i,b,c),sample(i+1,b,c),u)
    return mix(mix(row(j,k),row(j+1,k),v),mix(row(j,k+1),row(j+1,k+1),v),w)
  }
}
const pigments=[[44,142,132],[209,133,51],[117,94,171],[61,114,179],[242,108,30]]
export function paint(canvas,ring,index){
  const sun=ring===4, size=sun?384:144
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const img=ctx.createImageData(size,size),pixels=img.data
  const n=noise(index+9),base=pigments[ring]
  const tilt=.55*Math.sin(index*2),s=Math.sin(tilt),c=Math.cos(tilt)
  for(let i=0;i<size*size;i++){
    const x=(i%size+.5)*2/size-1,y=(Math.floor(i/size)+.5)*2/size-1
    const radial=1-x*x-y*y
    if(radial<=0)continue
    const z=Math.sqrt(radial),lat=x*s+y*c
    let field=0
    for(let k=0,f=4;k<5;k++,f*=2)field+=(n(x*f,y*f,z*f)-.5)*(.56**k)
    const band=Math.sin(lat*(25+index%5*6)+field*5)
    const texture=sun?field*.65+n(x*100,y*100,z*100)*.32:
      field*.34+band*.08+Math.sin(lat*128+field*8)*.035
    const light=sun?.95+.18*z:.28+.76*Math.max(0,.79*z-.43*x-.43*y)
    const rim=(1-z)**3
    for(let j=0;j<3;j++){
      const tint=base[j]+(sun?[12,75,80][j]*(z+texture):((index%5)-2)*(j-1)*10)
      pixels[4*i+j]=tint*light+texture*59+rim*(sun?0:95)
    }
    pixels[4*i+3]=Math.min(1,radial*size*.3)*255
  }
  ctx.putImageData(img,0,0)
}
