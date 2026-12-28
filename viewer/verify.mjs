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
  await page.goto(pathToFileURL('dist/Walkthrough.html').href)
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
  await page.click('#play')
  assert.equal(await page.getAttribute('#play','aria-label'),'Play')
  const before=await page.inputValue('#seek')
  await page.waitForTimeout(100)
  assert.equal(await page.inputValue('#seek'),before)
  await page.click('#rotate')
  assert.equal(await page.getAttribute('#rotate','aria-pressed'),'false')
  await page.click('#speed')
  assert.equal(await page.textContent('#speed'),'1.5×')
  for(let i=0;i<5;i++){
    await page.locator('.label').nth(i).click()
    for(let j=0;j<5;j++){
      await page.locator('.track button').nth(j).click()
      assert((await page.textContent('#focus h2')).includes(await page.locator('.label small').nth(i).textContent()))
      assert.equal(+await page.inputValue('#seek'),12*j)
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
  await page.click('#next')
  assert.equal(await page.textContent('#counter'),'01 / 05')
  await page.click('#prev')
  assert.equal(await page.textContent('#counter'),'05 / 05')
  await page.click('#compare')
  await page.locator('[data-compare]').nth(2).click()
  assert.equal(await page.locator('.row').count(),5)
  await page.click('#close')
  await page.click('#sources')
  await page.locator('[data-source]').last().click()
  assert.match(await page.textContent('pre'),/Eloquent/)
  await page.click('#close')
  await page.click('#task')
  assert.match(await page.textContent('#article'),/blank reply/)
  assert.match(await page.getAttribute('#article a','href'),/fault-tests[.]md$/)
  await page.click('#close')
  await page.click('#reset')
  await page.click('#full')
  assert(await page.locator('header').isHidden())
  assert.equal((await page.locator('canvas').boundingBox()).width,1440)
  await page.keyboard.press('Escape')
  assert(await page.locator('header').isVisible())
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
    await page.click('#reset')
    console.log(width,height,issues)
    assert.deepEqual(issues,[])
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await page.waitForSelector('.label')
  assert.equal(await page.getAttribute('#play','aria-label'),'Play')
  assert.equal(await page.inputValue('#seek'),'0')
  await page.locator('.label').nth(1).click()
  assert.equal(await page.textContent('#focus h1'),'Grok Bot')
  assert.deepEqual(errors,[])
  console.log('Offline rendering, controls, 25 agent phases and reduced motion passed.')
} finally { await browser.close() }
