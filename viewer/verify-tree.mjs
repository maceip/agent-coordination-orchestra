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

  // No box may overlap another, hide its own text or have an unrelated line drawn
  // through it, and lines from different systems may not run along each other.
  const layout=()=>page.evaluate(links=>{
    const bad=[],nodes=[...document.querySelectorAll('.node')].filter(n=>!n.hidden)
    const box=nodes.map(n=>({left:n.offsetLeft,top:n.offsetTop,right:n.offsetLeft+n.offsetWidth,bottom:n.offsetTop+n.offsetHeight}))
    nodes.forEach((n,i)=>{
      if(n.scrollHeight>n.clientHeight||n.scrollWidth>n.clientWidth)bad.push('text cut off: '+n.dataset.id)
      box.slice(i+1).forEach((b,j)=>{const a=box[i];if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)bad.push('overlap: '+n.dataset.id+' '+nodes[i+j+1].dataset.id)})
    })
    const taken={}
    for(const p of document.querySelectorAll('#canvas path')){
      const L=p.getTotalLength(),p0=p.getPointAtLength(0),p1=p.getPointAtLength(L)
      const near=(q,side)=>nodes.filter((n,i)=>Math.abs(box[i][side]-q.x)<2&&q.y>box[i].top&&q.y<box[i].bottom).map(n=>n.dataset.id)
      const from=near(p0,'right')[0],to=near(p1,'left')[0]
      const link=links.find(l=>l.from===from&&l.to===to&&p.classList.contains(l.kind))
      if(!link){bad.push('line joins nothing: '+from+' '+to);continue}
      const mine={}
      for(let t=0;t<=L;t+=2){
        const q=p.getPointAtLength(t)
        nodes.forEach((n,i)=>{const a=box[i];if(![from,to].includes(n.dataset.id)&&q.x>a.left&&q.x<a.right&&q.y>a.top&&q.y<a.bottom)bad.push(from+' to '+to+' crosses '+n.dataset.id)})
        mine[Math.round(q.x/4)+','+Math.round(q.y/4)]=1
      }
      const trunk=from+' '+link.kind
      for(const o in taken)if(o!==trunk&&Object.keys(mine).filter(k=>taken[o][k]).length>6)bad.push(trunk+' runs along '+o)
      Object.assign(taken[trunk]??={},mine)
    }
    return [...new Set(bad)]
  },tree.links)
  const seen=()=>page.locator('.node:visible').evaluateAll(a=>a.map(x=>x.dataset.id).sort())
  const inside=id=>page.evaluate(id=>{
    const a=document.querySelector(`[data-id="${id}"]`).getBoundingClientRect(),b=document.querySelector('#tree').getBoundingClientRect()
    return a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom
  },id)
  const kinOf=id=>{
    const kin=new Set([id])
    for(const [near,far] of [['to','from'],['from','to']])for(let q=[id];q.length;){const x=q.pop();for(const l of tree.links)if(l[near]===x){kin.add(l[far]);q.push(l[far])}}
    return [...kin].sort()
  }
  const everyone=tree.nodes.map(n=>n.id).sort()
  assert.deepEqual(await layout(),[])
  await page.click('#fit')
  for(const id of everyone)assert(await inside(id),id+' is outside after Fit')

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
    assert.deepEqual((await page.locator('.node.on').evaluateAll(a=>a.map(x=>x.dataset.id))).sort(),kinOf(n.id))
    if(near.length){
      await page.click('#focus')
      assert.deepEqual(await seen(),kinOf(n.id))
      assert.deepEqual(await layout(),[],'family of '+n.id)
      assert(await inside(n.id))
      assert.equal(await page.locator('#focus').count(),0)
      await page.click('#whole')
      assert(await page.locator('#whole').isHidden())
      assert.deepEqual(await seen(),everyone)
      await page.click('#fit')
    }else assert.equal(await page.locator('#focus').count(),0)
    await page.click('#study')
    assert.equal(await page.textContent('#reader h2'),n.name)
    assert.equal(await page.locator('.note p').count(),3)
    assert((await page.getAttribute('.note a','href')).endsWith('/'+n.study))
    assert(await page.locator('.note pre').isHidden())
    await page.click('.note summary')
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
  // Folding one system hides only what no open system still leads to.
  const parents=[...new Set(tree.links.map(l=>l.from))]
  for(const id of parents){
    await page.click('#fit')
    const twig=page.locator(`[data-fold="${id}"]`),keep=new Set()
    for(const n of [...tree.nodes].sort((a,b)=>a.col-b.col)){
      const up=tree.links.filter(l=>l.to===n.id)
      if(!up.length||up.some(l=>l.from!==id&&keep.has(l.from)))keep.add(n.id)
    }
    await twig.click()
    assert.equal(await twig.getAttribute('aria-expanded'),'false')
    assert.deepEqual(await seen(),[...keep].sort(),'folding '+id)
    assert.deepEqual(await layout(),[],'folding '+id)
    await twig.click()
    assert.deepEqual(await seen(),everyone)
  }
  await page.click('#fold')
  assert.deepEqual(await seen(),everyone.filter(id=>!tree.links.some(l=>l.to===id)))
  assert.deepEqual(await layout(),[])
  // Search opens whatever hides the system it finds.
  await page.fill('#search','qwen');await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#panel h2'),'Qwen Code')
  assert(await inside('qwen'))
  await page.click('#fold');await page.click('#open')
  assert.deepEqual(await seen(),everyone)

  for(const n of tree.nodes){
    await page.fill('#search',n.name)
    assert.equal(await page.locator('#results button').first().textContent(),n.name)
    await page.locator('#results button',{hasText:n.name}).first().click()
    assert(await page.locator('#results').isHidden())
    assert.equal(await page.inputValue('#search'),'')
  }
  for(const n of tree.nodes.filter(n=>n.alias)){
    await page.fill('#search',n.alias)
    assert((await page.locator('#results button').allTextContents()).includes(n.name))
  }
  await page.fill('#search','lease')
  const hits=await page.locator('#results button').allTextContents()
  assert(hits.length>2&&hits.every(h=>{const n=tree.nodes.find(x=>x.name===h);return (n.name+n.text).toLowerCase().includes('lease')}))
  await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowUp');await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#panel h2'),hits[1])
  await page.fill('#search','zzzz')
  assert.equal(await page.textContent('#results'),'No matches. Try a name like Codex.')
  await page.keyboard.press('Enter');await page.keyboard.press('Escape')
  assert(await page.locator('#results').isHidden())

  // Zoom, pan and drag.
  const where=()=>page.evaluate(()=>{const m=new DOMMatrix(getComputedStyle(document.querySelector('#canvas')).transform);return {z:m.a,x:m.e,y:m.f}})
  await page.click('#fit');let was=await where()
  await page.click('#in');assert((await where()).z>was.z)
  await page.click('#out');assert(Math.abs((await where()).z-was.z)<1e-6)
  await page.mouse.move(300,300)
  await page.mouse.wheel(30,40);let now=await where()
  assert.deepEqual([Math.round(now.x-was.x),Math.round(now.y-was.y),now.z],[-30,-40,was.z])
  await page.keyboard.down('Control');await page.mouse.wheel(0,-60);await page.keyboard.up('Control')
  assert((await where()).z>now.z)
  await page.click('#fit')
  const title=await page.textContent('#panel h2')
  const card=await page.locator('[data-id=cursor]').boundingBox();was=await where()
  await page.mouse.move(card.x+20,card.y+10);await page.mouse.down();await page.mouse.move(card.x+80,card.y+60,{steps:4});await page.mouse.up()
  now=await where()
  assert(Math.abs(now.x-was.x-60)<1&&Math.abs(now.y-was.y-50)<1)
  assert.equal(await page.textContent('#panel h2'),title,'a drag chose a system')
  // A drag that ends outside the tree must not swallow the next click.
  await page.mouse.move(400,700);await page.mouse.down();await page.mouse.move(1300,500,{steps:4});await page.mouse.up()
  await page.click('#fit');assert(Math.abs((await where()).x-was.x)<1)
  await page.locator('[data-id=cursor]').click();assert.equal(await page.textContent('#panel h2'),'Cursor')
  for(let i=0;i<20;i++)await page.mouse.wheel(900,900)
  await page.focus('#search');for(let i=0;i<4;i++)await page.keyboard.press('Tab')
  const tabbed=await page.evaluate(()=>document.activeElement.dataset.id??'')
  if(tabbed)assert(await inside(tabbed),'a card reached by keyboard is out of view')
  await page.click('#fit')

  await page.keyboard.press('Escape')
  assert.equal(await page.textContent('#panel h2'),'What do these agents share?')
  await page.click('[data-id=codex]');await page.click('[data-id=codex]')
  assert.equal(await page.textContent('#panel h2'),'What do these agents share?')
  await page.click('[data-id=codex]');await page.click('#recent')
  assert.equal(await page.textContent('#panel h2'),'What do these agents share?')
  await page.locator('#panel .build button').first().click()
  assert.equal(await page.locator('.node[aria-pressed=true]').count(),1)
  for(const [width,height] of [[1440,900],[1280,720],[1024,768],[820,1180],[390,844],[360,740]]){
    await page.setViewportSize({width,height})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflows at '+width)
    await page.click('#fit')
    await page.click('[data-id=gg]')
    if(await page.locator('[data-id=gg][aria-pressed=false]').count())await page.click('[data-id=gg]')
    assert(await page.locator('#panel h2').isVisible())
    assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'page scrolls at '+width)
    await page.click('#focus');assert(await inside('gg'));await page.click('#whole');assert(await inside('gg'))
    await page.fill('#search','codex');assert(await page.locator('#results').isVisible());await page.keyboard.press('Escape')
  }
  await page.setViewportSize({width:1440,height:900})
  // Text must stay readable in both colour schemes.
  for(const colorScheme of ['light','dark']){
    await page.emulateMedia({colorScheme})
    assert.deepEqual(await page.evaluate(()=>{
      const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]}
      const bg=e=>{for(;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor;if(!/, 0\)$/.test(c))return c}return 'rgb(255,255,255)'}
      return [...document.querySelectorAll('.node b,.node span,#panel *,header *,footer span,#tools button')].filter(e=>e.offsetParent&&e.textContent.trim()&&[...e.childNodes].some(n=>n.nodeType===3)).map(e=>{
        const a=lum(getComputedStyle(e).color),b=lum(bg(e));return [e.textContent.slice(0,30),(Math.max(a,b)+.05)/(Math.min(a,b)+.05)]}).filter(x=>x[1]<4.5)
    }),[],colorScheme)
  }
  await page.click('#mode')
  assert.match(await page.title(),/^Agentic Orchestration/)
  await page.click('#mode')
  assert.match(await page.title(),/^Family tree/)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(pathToFileURL('dist/Systems.html').href)
  assert.equal(await page.locator('#motion').count(),0)
  await page.hover('[data-world=deepseek]')
  assert.equal(await page.textContent('#identity strong'),name('deepseek'))
  for(const alias of ['JetSki','jet ski','Jet-Ski']){
    await page.fill('#search',alias)
    await page.keyboard.press('Enter')
    assert.equal(await page.textContent('#panel h2'),'Antigravity')
    await page.click('#mode')
  }
  assert.equal(await page.locator('.planet:visible').count(),tree.nodes.length)
  for(const n of tree.nodes){
    await page.click('[data-world="'+n.id+'"]')
    assert.equal(await page.textContent('#panel h2'),n.name)
    assert(await inside(n.id),n.name+' missing after entering the tree')
    await page.click('#mode')
  }
  await page.fill('#search','Goose')
  await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#panel h2'),'Goose')
  await page.click('#mode')
  await page.click('#walk')
  await page.waitForSelector('#comparison')
  assert.equal(await page.locator('#profiles .profile').count(),6)
  await page.click('.brand')
  await page.waitForSelector('.planet')
  assert.deepEqual(errors,[])
  console.log(`Family tree: ${tree.nodes.length} systems, ${tree.links.length} links and ${changes.length} build comparisons passed.`)
}finally{await browser.close()}
