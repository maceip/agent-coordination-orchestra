import {build} from 'esbuild'
import {agents} from './story.js'
import {catalog,csv} from './swarm-catalog.js'
import {marks} from './worlds.js'
import {copyFileSync,readFileSync as read, writeFileSync, mkdirSync, readdirSync, existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const text = path => read(path,'utf8')
const json = path => JSON.parse(text(path))
const font = name => read('node_modules/'+name+'.woff2').toString('base64')
const styles = path => (text(path)+(path==='tree.css'?text('solar.css'):''))
  .replace('@title',()=>read('title.woff2').toString('base64'))
  .replace('@space',()=>font('@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal'))
  .replace('@mono',()=>font('@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal'))
// Recorded builds, without the fingerprints, and the studies the tree refers to.
const pages = process.argv[2] === 'pages'
const virtual = {
  marks: () => Object.fromEntries([...new Set(Object.values(marks))].map(name=>[name,text('marks/'+name+'.svg')])),
  builds: () => Object.fromEntries(readdirSync('../lineage/snapshots').map(id=>[id,
    json(`../lineage/snapshots/${id}/order.json`).map(v=>{
      const {version,seen,released,method,functions}=json(`../lineage/snapshots/${id}/${v}.json`)
      return {version,seen,released,method,functions}
    })])),
  reports: script => {
    const files = script==='tree.js' ? json('../lineage/tree.json').nodes.map(n=>n.study)
      : agents.filter(a=>a.study).map(a=>a.study)
    return Object.fromEntries([...new Set(files)].map(file=>{
      if(!existsSync('../'+file))throw new Error('Missing study: '+file)
      return [file,pages ? null : text('../'+file)]
    }))
  }
}
const data = {name:'data',setup(b){
  b.onResolve({filter:/^virtual:/},a=>({path:a.path.slice(8),namespace:'data'}))
  b.onLoad({filter:/.*/,namespace:'data'},a=>({contents:JSON.stringify(virtual[a.path](b.initialOptions.entryPoints[0])),loader:'json'}))
}}
const notices = names => names.map(p=>text('node_modules/'+p)).join('\n')
const output = pages ? 'dist/pages' : 'dist'
const orbit = pages ? 'systems.html' : 'Systems.html'
const home = pages ? 'index.html' : 'Agentic Orchestration.html'
const story = pages ? 'walkthrough.html' : 'Walkthrough.html'
const tree = pages ? 'family-tree.html' : 'Family Tree.html'
async function page(html,script,css,name,licenses){
  const {outputFiles} = await build({absWorkingDir:process.cwd(),entryPoints:[script],bundle:true,format:'iife',
    target:'es2022',minify:true,write:false,loader:{'.md':'text'},legalComments:'inline',plugins:[data]})
  writeFileSync(output+'/'+name,text(html)
    .replace('{{title}}',name===orbit?'Agentic Orchestration':'Family tree of AI agents')
    .replace('{{view}}',name===orbit?'solar':'tree')
    .replace('{{story}}',encodeURIComponent(story))
    .replace('{{home}}',encodeURIComponent(home))
    .replace('{{tree}}',encodeURIComponent(tree))
    .replace('{{orbit}}',encodeURIComponent(orbit))
    .replace('/*STYLE*/',()=>styles(css))
    .replace('/*APP*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script'))
    .replace('/*NOTICES*/',()=>notices(licenses)+'\n'+text('marks/LICENSE')))
}
mkdirSync(output,{recursive:true})
writeFileSync(output+'/swarms.csv',csv(catalog))
await page('swarms.html','swarms.js','swarms.css','swarms.html',['@fontsource-variable/space-grotesk/LICENSE'])
if(process.argv[2]!=='tree'){
  await page('index.html','app.js','style.css',home,
  ['three/LICENSE','@fontsource-variable/space-grotesk/LICENSE','@fontsource/ibm-plex-mono/LICENSE'])
  copyFileSync(output+'/'+home,output+'/'+story)
  // Keep the original standalone file usable from existing bookmarks.
  if(!pages)copyFileSync(output+'/'+home,output+'/Agent Orbit.html')
}
for(const name of [tree,orbit])await page('tree.html','tree.js','tree.css',name,['three/LICENSE','@fontsource-variable/space-grotesk/LICENSE'])
