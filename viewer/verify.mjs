import {agents} from './story.js'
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
    window.detailedMeshes=0
    requestAnimationFrame(()=>resolve(window.detailedMeshes))
  })))
  assert.equal(draws,8,'seven high-poly planets plus the sun per frame')
  const moving=await page.locator('canvas').screenshot()
  await page.waitForTimeout(300)
  assert(!moving.equals(await page.locator('canvas').screenshot()),'universe should animate')
  assert.equal(await page.title(),'Agentic Orchestration')
  assert.equal((await page.textContent('header')).trim(),'Agentic Orchestration')
  assert.equal(await page.locator('footer,nav,#task,#play,#reset,#full,#rotate,#seek,#story h1').count(),0)
  assert.deepEqual(await page.locator('.label b').allTextContents(),
    ['Antigravity','Grok Bot','Claude','Perplexity','Deep Seek Agent','StepCode','Muse'])
  for(let i=0;i<agents.length;i++){
    await page.locator('.label').nth(i).click()
    assert.equal(await page.textContent('#focus h1'),agents[i].name)
    if(agents[i].dead){
      assert.equal(await page.textContent('#focus .kicker'),'Dead planet')
      assert.equal(await page.locator('#evidence,.track').count(),0)
      await page.click('#back')
      continue
    }
    for(let j=0;j<5;j++){
      await page.locator('.track button').nth(j).click()
      assert((await page.textContent('#focus h2')).includes(await page.locator('.label small').nth(i).textContent()))
      assert.equal(await page.textContent('.track [aria-current=true]'),'0'+(j+1))
    }
    await page.click('#evidence')
    assert.equal(await page.locator('.note p').count(),3)
    assert(await page.locator('.note h3').isVisible())
    assert(await page.locator('.note a').isVisible())
    assert(await page.locator('.note pre').isHidden())
    await page.click('.note summary')
    assert((await page.textContent('pre')).length>1000)
    await page.keyboard.press('Escape')
    await page.click('#back')
  }
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.textContent('#counter'),'01 / 05')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.textContent('#counter'),'05 / 05')
  await page.keyboard.press('7')
  assert.equal(await page.textContent('#focus h1'),'Muse')
  await page.keyboard.press('Escape')
  for(const [width,height] of [[1440,900],[1280,720],[1024,768],[820,1180],[390,844],[375,765]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(90)
    const box=await page.locator('canvas').boundingBox()
    await page.mouse.move(box.x+box.width*.5,box.y+box.height*.46)
    await page.mouse.down()
    const issues=await page.evaluate(async()=>{
      const area=document.querySelector('#space').getBoundingClientRect()
      const canvas=document.querySelector('canvas'),steps=document.querySelectorAll('.step')
      const nodes=Array.from(document.querySelectorAll('.label'))
      const issues=new Set()
      if(document.documentElement.scrollWidth>innerWidth)issues.add('page overflows horizontally')
      for(let j=0;j<40;j++){
        steps[j%5].click()
        // One turn in 40 increments, using the same drag handler as the canvas.
        canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:j*Math.PI/0.16,clientY:100}))
        await new Promise(resolve=>requestAnimationFrame(resolve))
        const boxes=nodes.map(n=>n.getBoundingClientRect())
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
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await page.waitForSelector('.label')
  const idle=await page.locator('canvas').screenshot()
  await page.waitForTimeout(140)
  assert(idle.equals(await page.locator('canvas').screenshot()),'reduced motion should stop the scene')
  await page.locator('.label').nth(1).click()
  assert.equal(await page.textContent('#focus h1'),'Grok Bot')
  await page.setViewportSize({width:375,height:765})
  await page.locator('.label').nth(4).click()
  assert.equal(await page.textContent('#focus h1'),'Deep Seek Agent')
  assert(await page.locator('#evidence').isVisible())
  await page.click('#nextTeam')
  assert.equal(await page.textContent('#focus h1'),'StepCode')
  await page.click('#nextTeam')
  assert.equal(await page.textContent('#focus h1'),'Muse')
  assert.deepEqual(errors,[])
  console.log('Offline rendering, controls, 30 agent phases, Muse and reduced motion passed.')
} finally { await browser.close() }
