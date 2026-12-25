import {build} from 'esbuild'
import {readFileSync as read, writeFileSync, mkdirSync} from 'node:fs'
const text = path => read(path,'utf8')
const font = name => read('node_modules/'+name+'.woff2').toString('base64')
const css = text('style.css')
  .replace('@space',font('@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal'))
  .replace('@mono',font('@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal'))
const {outputFiles} = await build({entryPoints:['app.js'],bundle:true,format:'iife',
  target:'es2022',minify:true,write:false,loader:{'.md':'text'},legalComments:'inline'})
const notices = ['three/LICENSE','@fontsource-variable/space-grotesk/LICENSE','@fontsource/ibm-plex-mono/LICENSE']
  .map(p=>text('node_modules/'+p)).join('\n')
const page = text('index.html').replace('/*STYLE*/',()=>css)
  .replace('/*APP*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('/*NOTICES*/',()=>notices)
mkdirSync('dist',{recursive:true})
writeFileSync('dist/Agent Orbit.html',page)
