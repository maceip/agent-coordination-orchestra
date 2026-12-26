import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync, readdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const json=p=>JSON.parse(readFileSync(p,'utf8'))
const tree=json('../lineage/tree.json'),changes=json('../lineage/changes.json')
const name=id=>tree.nodes.find(n=>n.id===id).name
const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  page.setDefaultTimeout(4000)
  await page.goto(pathToFileURL('dist/Family Tree.html').href)
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.locator('.node').count(),tree.nodes.length)
  assert.equal(await page.locator('#canvas path').count(),tree.links.length)
  assert.equal(await page.locator('#legend span').count(),Object.keys(tree.relations).length)
  assert.equal(await page.locator('#panel .build').count(),new Set(changes.map(c=>c.product)).size)

  // No box may overlap another, hide its own text or have an unrelated line drawn through it.
  assert.deepEqual(await page.evaluate(links=>{
    const bad=[],nodes=[...document.querySelectorAll('.node')],box=nodes.map(n=>n.getBoundingClientRect())
    nodes.forEach((n,i)=>{
      if(n.scrollHeight>n.clientHeight||n.scrollWidth>n.clientWidth)bad.push('text cut off: '+n.dataset.id)
      box.slice(i+1).forEach((b,j)=>{const a=box[i];if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)bad.push('overlap: '+n.dataset.id+' '+nodes[i+j+1].dataset.id)})
    })
    const o=document.querySelector('#canvas').getBoundingClientRect()
    document.querySelectorAll('#canvas path').forEach((p,k)=>{
      for(let t=0;t<=80;t++){
        const q=p.getPointAtLength(p.getTotalLength()*t/80),x=q.x+o.left,y=q.y+o.top
        nodes.forEach((n,i)=>{const a=box[i];if(![links[k].from,links[k].to].includes(n.dataset.id)&&x>a.left&&x<a.right&&y>a.top&&y<a.bottom)bad.push(links[k].from+' to '+links[k].to+' crosses '+n.dataset.id)})
      }
    })
    return [...new Set(bad)]
  },tree.links),[])

  for(const n of tree.nodes){
    await page.click(`[data-id="${n.id}"]`)
    assert.equal(await page.textContent('#panel h2'),n.name)
    assert.equal(await page.locator('.node[aria-pressed=true]').count(),1)
    const near=tree.links.filter(l=>l.from===n.id||l.to===n.id)
    assert.equal(await page.locator('#panel li').count(),near.length)
    const text=await page.textContent('#panel')
    for(const l of near)assert(text.includes(l.why))
    assert.deepEqual(await page.locator('#panel li a').evaluateAll(a=>a.map(x=>x.getAttribute('href')).sort()),near.filter(l=>l.url).map(l=>l.url).sort())
    // Every ancestor is lit, and nothing outside the family is.
    const kin=new Set([n.id])
    for(const [near,far] of [['to','from'],['from','to']])for(let q=[n.id];q.length;){const x=q.pop();for(const l of tree.links)if(l[near]===x){kin.add(l[far]);q.push(l[far])}}
    assert.deepEqual((await page.locator('.node.on').evaluateAll(a=>a.map(x=>x.dataset.id))).sort(),[...kin].sort())
    await page.click('#study')
    const title=readFileSync('../'+n.study,'utf8').match(/^# (.+)/m)[1]
    assert.equal(await page.textContent('#reader h2'),title)
    assert((await page.textContent('#reader pre')).length>800)
    await page.click('#close')
    if(!n.target)continue
    const builds=json(`../lineage/snapshots/${n.target}/order.json`),own=changes.filter(c=>c.product===n.target).reverse()
    assert.equal(await page.locator('#panel .build').count(),builds.length)
    assert.equal(await page.textContent(`[data-id="${n.id}"] span`),builds.at(-1))
    for(const [i,c] of own.entries()){
      const entry=page.locator('#panel .build').nth(i)
      assert.equal(await entry.locator('h4').textContent(),c.from+' to '+c.to)
      if(c.same_functions_percent!=null)assert((await entry.textContent()).includes(c.same_functions_percent+'%'))
      const rows=await entry.locator('tr').evaluateAll(r=>r.slice(1).map(x=>[...x.children].map(y=>y.textContent)))
      assert.deepEqual(rows,c.areas.map(a=>[a.area,a.added.length,a.changed,a.removed.length].map(String)))
      const names=c.areas.flatMap(a=>a.added).concat(c.areas.flatMap(a=>a.removed))
      for(const d of await entry.locator('summary').all())await d.click()
      assert.deepEqual(await entry.locator('code:visible').allTextContents(),names)
    }
  }
  for(const l of tree.links){
    await page.click(`[data-id="${l.from}"]`)
    if(await page.locator(`[data-id="${l.from}"][aria-pressed=false]`).count())await page.click(`[data-id="${l.from}"]`)
    await page.locator('#panel li>button',{hasText:name(l.to)}).first().click()
    assert((await page.textContent('#panel h2')).startsWith(name(l.to)))
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.textContent('#panel h2'),'Recent changes')
  await page.click('[data-id=codex]');await page.click('[data-id=codex]')
  assert.equal(await page.textContent('#panel h2'),'Recent changes')
  await page.click('[data-id=codex]');await page.click('#recent')
  assert.equal(await page.textContent('#panel h2'),'Recent changes')
  await page.locator('#panel .build button').first().click()
  assert.equal(await page.locator('.node[aria-pressed=true]').count(),1)
  for(const [width,height] of [[1440,900],[1280,720],[1024,768],[820,1180],[390,844],[360,740]]){
    await page.setViewportSize({width,height})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflows at '+width)
    await page.click('[data-id=gg]')
    if(await page.locator('[data-id=gg][aria-pressed=false]').count())await page.click('[data-id=gg]')
    assert(await page.locator('#panel h2').isVisible())
  }
  await page.setViewportSize({width:1440,height:900})
  await page.click('nav a')
  assert.match(await page.title(),/^Agent Orbit/)
  await page.click('nav a')
  assert.match(await page.title(),/^Family tree/)
  assert.deepEqual(errors,[])
  console.log(`Family tree: ${tree.nodes.length} systems, ${tree.links.length} links and ${changes.length} build comparisons passed.`)
}finally{await browser.close()}
