import {agents,questions,topics} from './story.js'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-webgl','--use-angle=metal']
})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
  page.setDefaultTimeout(4000)
  // Count actual indexed draws, independent of geometry declarations.
  await page.addInitScript(()=>{
    const api=WebGL2RenderingContext.prototype
    const draw=api.drawElements
    const lines=api.drawArrays
    api.drawArrays=function(mode,first,count){
      if(mode===this.LINE_LOOP&&count===513)window.orbits++
      return lines.call(this,mode,first,count)
    }
    window.detailedMeshes=0
    api.drawElements=function(mode,count,...rest){
      if(mode===this.TRIANGLES&&count>=80000*3)window.detailedMeshes++
      return draw.call(this,mode,count,...rest)
    }
  })
  await page.goto(pathToFileURL('dist/Agent Orbit.html').href)
  await page.waitForSelector('.label')
  await page.evaluate(()=>document.fonts.ready)
  const metrics=await page.evaluate(async()=>{
    const gl=document.querySelector('canvas').getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    let times=[]
    for(let i=0;i<150;i++)times.push(await new Promise(resolve=>requestAnimationFrame(resolve)))
    times=times.slice(29)
    const deltas=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    return {gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
      frameCount:deltas.length,fps:120000/(times.at(-1)-times[0]),p95:deltas[113],
      slow:deltas.filter(t=>t>33.5).length,glError:gl.getError(),lost:gl.isContextLost()}
  })
  console.log(metrics)
  assert(!metrics.lost && !metrics.glError)
  const draws=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
    window.detailedMeshes=window.orbits=0
    requestAnimationFrame(()=>resolve([window.detailedMeshes,window.orbits]))
  })))
  assert.deepEqual(draws,[8,7],'seven high-poly planets on separate orbital paths plus the sun')
  const moving=await page.locator('canvas').screenshot()
  await page.waitForTimeout(300)
  assert(!moving.equals(await page.locator('canvas').screenshot()),'universe should animate')
  assert.equal(await page.title(),'Agentic Orchestration')
  assert.equal((await page.textContent('header')).trim(),'Agentic Orchestration')
  assert.equal(await page.locator('footer,nav,#task,#play,#reset,#full,#rotate,#seek,#story h1').count(),0)
  assert.deepEqual(await page.locator('.label').allTextContents(),
    ['Antigravity','Grok Bot','Claude','Perplexity','Deep Seek Agent','StepCode','Muse'])
  assert(!/Report the bug|Five steps|blank reply/i.test(await page.locator('main').innerText()))
  assert(await page.evaluate(()=>document.fonts.check('24px OrbitTitle')))
  const travel=()=>page.evaluate(async()=>{
    const nodes=[...document.querySelectorAll('.node')]
    const boxes=()=>nodes.map(n=>n.getBoundingClientRect())
    const before=boxes(),start=performance.now()
    await new Promise(resolve=>setTimeout(resolve,470))
    const elapsed=(performance.now()-start)/1000
    return boxes().map((p,i)=>Math.hypot(p.x-before[i].x,p.y-before[i].y)/elapsed)
  })
  const baseline=await travel()
  assert(baseline.every(d=>d>1),'every planet must orbit without dragging')
  for(const delta of [-120,120]){
    await page.mouse.wheel(0,delta)
    const faster=await travel()
    assert(faster.every((d,i)=>d>baseline[i]*1.8),'wheel in either direction must boost motion')
  }
  await page.waitForTimeout(3000)
  assert((await travel()).every((d,i)=>d<baseline[i]*1.65),'boost must decay')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await page.waitForSelector('.label')
  await page.evaluate(()=>document.fonts.ready)
  const idle=await page.locator('canvas').screenshot()
  await page.waitForTimeout(140)
  assert(idle.equals(await page.locator('canvas').screenshot()),'reduced motion should stop the scene')
  for(const i of [1,2,0]){
    await page.getByRole('button',{name:topics[i],exact:true}).click()
    assert.equal(await page.textContent('#question'),questions[i])
    assert.deepEqual(await page.locator('#profiles small').allTextContents(),
      agents.filter(a=>!a.dead).map(a=>a.comparison[i]))
  }
  for(const [i,agent] of agents.entries()){
    await page.locator('.label').nth(i).click()
    assert.equal(await page.textContent('#focus h1'),agent.name)
    if(agent.dead){
      assert.match(await page.textContent('#focus'),/Dead planet/)
      assert.equal(await page.locator('#evidence,#relations').count(),0)
    }else{
      assert.equal(await page.locator('#relations details').count(),agent.links.length)
      for(const [j,link] of agent.links.entries()){
        await page.locator('#relations summary').nth(j).click()
        assert.equal(await page.locator('#relations p').nth(j).innerText(),link.why)
      }
      await page.click('#evidence')
      assert.equal(await page.locator('.note p').count(),3)
      assert((await page.getAttribute('.note a','href')).endsWith(agent.study))
      await page.click('.note summary')
      assert((await page.textContent('pre')).length>1000)
      await page.keyboard.press('Escape')
      await page.click('#focus .tree')
      await page.waitForSelector('#panel h2')
      assert.equal(await page.textContent('#panel h2'),agent.name)
      await page.goBack()
      await page.waitForSelector('.label')
    }
    if(await page.locator('#back').isVisible())await page.click('#back')
  }
  for(const [width,height] of [[1440,900],[1280,720],[1024,768],[820,1180],[390,844],[375,765],[320,640]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(90)
    const box=await page.locator('canvas').boundingBox()
    await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
    await page.mouse.down()
    const issues=await page.evaluate(async()=>{
      const area=document.querySelector('#space').getBoundingClientRect()
      const canvas=document.querySelector('canvas')
      const nodes=Array.from(document.querySelectorAll('.label'))
      const issues=new Set()
      if(document.documentElement.scrollWidth>innerWidth)issues.add('page overflows horizontally')
      const initial=nodes[0].getBoundingClientRect()
      // Exercise the real drag handler, including one complete turn.
      for(let j=0;j<40;j++){
        canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:j*Math.PI/0.16,clientY:100}))
        await new Promise(resolve=>requestAnimationFrame(resolve))
        const boxes=nodes.map(n=>n.getBoundingClientRect())
        if(j===15&&Math.hypot(boxes[0].x-initial.x,boxes[0].y-initial.y)<10)issues.add('drag did not rotate')
        boxes.forEach((box,i)=>{
          if(box.left<area.left-1||box.right>area.right+1||box.top<area.top||box.bottom>area.bottom)issues.add('clipped '+i)
          for(const other of boxes.slice(i+1)){
            if(box.left<other.right&&box.right>other.left&&box.top<other.bottom&&box.bottom>other.top)issues.add('overlap '+i)
          }
        })
      }
      return [...issues]
    })
    await page.mouse.up()
    console.log(width,height,issues)
    assert.deepEqual(issues,[])
  }
  await page.setViewportSize({width:375,height:765})
  await page.locator('.profile').nth(4).click()
  assert.equal(await page.textContent('#focus h1'),'Deep Seek Agent')
  await page.click('#next')
  assert.equal(await page.textContent('#focus h1'),'StepCode')
  await page.click('#next')
  assert.equal(await page.textContent('#focus h1'),'Muse')
  assert.deepEqual(errors,[])
  console.log('Offline rendering, orbital motion, research comparisons, studies and lineage passed.')
} finally { await browser.close() }
