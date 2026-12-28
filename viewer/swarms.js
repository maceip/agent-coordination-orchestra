import {catalog,patterns,shared,included,treeIds,csv} from './swarm-catalog.js'

const $=s=>document.querySelector(s)
const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text})
const query=$('#query'),pattern=$('#pattern'),layer=$('#layer')
const layers=['Product','Orchestrator','Extension','Research','Framework','Reference']
for(const type of layers)layer.add(new Option(type,type))
for(const [name,meaning] of Object.entries(patterns)){
  pattern.add(new Option(name,name))
  $('#key').append(el('dt',name),el('dd',meaning))
}
const rows=[...catalog].sort((a,b)=>layers.indexOf(a.layer)-layers.indexOf(b.layer)
  ||Object.keys(patterns).indexOf(a.pattern)-Object.keys(patterns).indexOf(b.pattern)
  ||a.name.localeCompare(b.name,'en'))
const strict=rows.filter(shared)
$('#summary').textContent='Of '+rows.length+' entries reviewed, '+strict.length+' show workers exchanging information or coordinating through a shared board. These include '+strict.filter(r=>r.layer==='Product').length+' product entries. A further '+(rows.filter(included).length-strict.length)+' support managed or independent parallel work.'
const matches={
  shared,included,all:()=>true,
  ...Object.fromEntries(Object.keys(patterns).map(p=>[p,row=>row.pattern===p]))
}
const treeURL=document.body.dataset.tree
let filtered=[]
function render(){
  const words=query.value.trim().toLowerCase().split(/\s+/)
  filtered=rows.filter(row=>{
    if(!matches[pattern.value](row)||layer.value!=='all'&&layer.value!==row.layer)return false
    const text=[row.name,row.mode,row.pattern,row.layer,row.detail,...treeIds(row)].join(' ').toLowerCase()
    return words.every(w=>text.includes(w))
  })
  const body=$('tbody')
  body.replaceChildren()
  for(const row of filtered){
    const tr=document.createElement('tr')
    tr.dataset.pattern=row.pattern
    const name=tr.insertCell(),kind=tr.insertCell(),note=tr.insertCell(),sources=tr.insertCell()
    name.append(el('strong',row.name),el('small',row.mode))
    kind.append(row.pattern,el('small',row.layer))
    note.textContent=row.detail
    const url=new URL(row.href)
    const source=Object.assign(el('a',url.pathname.startsWith('/maceip/')?'Study ↗':url.hostname==='github.com'?'Repository ↗':'Publisher ↗'),{
      href:row.href,target:'_blank',rel:'noreferrer'
    })
    source.setAttribute('aria-label','Source for '+row.name)
    sources.append(source)
    if(row.id)sources.append(Object.assign(el('a','Family tree'),{href:treeURL+'#'+treeIds(row)[0]}))
    body.append(tr)
  }
  $('#count').textContent=filtered.length+(filtered.length===1?' entry':' entries')
  $('#empty').hidden=!!filtered.length
  $('#export').disabled=!filtered.length
}
query.oninput=pattern.onchange=layer.onchange=render
$('#clear').onclick=()=>{query.value='';pattern.value='shared';layer.value='all';render()}
$('#export').onclick=()=>{
  const href=URL.createObjectURL(new Blob([csv(filtered)],{type:'text/csv;charset=utf-8'}))
  Object.assign(document.createElement('a'),{href,download:'swarm-directory.csv'}).click()
  setTimeout(()=>URL.revokeObjectURL(href),1000)
}
render()
