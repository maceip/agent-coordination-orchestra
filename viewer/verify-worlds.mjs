import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {worlds,layout,position,marks,initials} from './worlds.js'
import {notes} from './notes.js'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const tree=JSON.parse(read('../lineage/tree.json'))
const ids=tree.nodes.map(n=>n.id)
assert.equal(new Set(ids).size,ids.length)
assert.deepEqual(worlds.map(w=>w.id).sort(),ids.sort(),'Assign one orbit per system')
for(const {id,study} of tree.nodes){
  assert(notes[study]&&read('../'+study).length>0,id+' needs a study')
  assert(Boolean(marks[id])!==Boolean(initials[id]),id+' needs one mark or monogram')
  if(marks[id]){
    const svg=read('marks/'+marks[id]+'.svg')
    assert.match(svg,/^<svg .*viewBox=/)
    assert.doesNotMatch(svg,/<script|<foreignObject|\son\w+=|href=/i)
  }
}
for(const {from,to} of tree.links){
  assert(ids.includes(from)&&ids.includes(to),from+' → '+to)
}
// Check actual projected radii, including when different rings line up.
for(const [width,height] of [[1120,734],[940,550],[768,840],[390,385],[320,280],[520,190]]){
  const g=layout(width,height)
  for(let t=0;t<600;t+=2){
    const bodies=[{x:g.cx,y:g.cy,diameter:g.star+2*g.rim}]
    for(const w of worlds){
      const p=position(w,t,g,t*.023),r=p.diameter/2
      assert(p.x>=r&&p.x+r<=width&&p.y>=r&&p.y+r<=height,w.id+' clipped')
      for(const b of bodies)assert(Math.hypot(b.x-p.x,b.y-p.y)>=r+b.diameter/2,w.id+' collision at '+width+' × '+height)
      bodies.push(p)
    }
  }
}
console.log(worlds.length+' systems, sources, marks and 1,800 orbit configurations passed.')
