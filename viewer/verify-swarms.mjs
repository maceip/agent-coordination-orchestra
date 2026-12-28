import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {catalog,patterns,treeIds,shared,included} from './swarm-catalog.js'

const data=JSON.parse(readFileSync(new URL('../lineage/tree.json',import.meta.url)))
const seen=new Set()
for(const row of catalog){
  assert(Object.hasOwn(patterns,row.pattern),row.name)
  assert(['Product','Extension','Orchestrator','Research','Framework','Reference'].includes(row.layer),row.name)
  assert(!seen.has(row.name),'Duplicate implementation: '+row.name)
  seen.add(row.name)
  assert(row.mode&&row.detail&&new URL(row.href).protocol==='https:',row.name)
  assert(!included(row)||row.layer!=='Reference',row.name)
  assert(!shared(row)||included(row),row.name)
}
assert.deepEqual(catalog.flatMap(treeIds).sort(),data.nodes.map(n=>n.id).sort(),'Each tree node needs one explicit disposition')
const lookup=name=>catalog.find(row=>row.name===name)
assert(shared(lookup('Cline')))
assert(shared(lookup('Pi Messenger')))
assert(!included(lookup('Pi')),'Do not silently promote a plugin to host support')
assert(included(lookup('Step Code'))&&!shared(lookup('Step Code')),'A parallel batch alone cannot establish communication')
for(const example of ['OpenAI Swarm','LangGraph Swarm','Strands Swarm','MCP Agent Mail','Zed']){
  assert(!included(lookup(example)),example+' needs evidence beyond handoffs, infrastructure or isolated sessions')
}
console.log(catalog.length+' entries, '+catalog.filter(shared).length+' shared coordination cases and '+data.nodes.length+' lineage mappings passed.')
