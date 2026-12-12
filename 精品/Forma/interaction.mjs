import {PNG} from 'pngjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export default async function run(page,shot){
  const click=sel=>page.locator(sel).click()
  const wait=ms=>page.waitForTimeout(ms)
  const pixels=()=>page.evaluate(()=>{
    const cv=document.createElement('canvas')
    cv.width=cv.height=96
    const ctx=cv.getContext('2d')
    ctx.drawImage(document.querySelector('#art'),0,0,96,96)
    const data=ctx.getImageData(0,0,96,96).data
    let filled=0,edge=0,sum=0
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]>40){
        filled++
        const j=i/4
        if(j%96===0||j%96===95||j<96||j>=96*95)edge++
        sum+=data[i]+data[i+1]*2
      }
    }
    return {filled,edge,sum}
  })
  const check=async name=>{
    const p=await pixels()
    console.log(name,p)
    assert(p.filled>670)
    return p.sum
  }
  const initial=await check('desktop')
  await wait(400)
  assert.notEqual(initial,await check('moving'))
  await click('#pause')
  const box=await page.locator('#art').boundingBox()
  const before=await pixels()
  await page.mouse.move(box.x+.4*box.width,box.y+.5*box.height)
  await page.mouse.down()
  await page.mouse.move(box.x+.73*box.width,box.y+.75*box.height,{steps:5})
  await page.mouse.up()
  assert.notEqual(before.sum,await check('drag'))
  await click('#archive');await wait(480);await shot('catalog')
  await click('.entry:nth-child(2)')
  await click('#settings')
  await click('#tones button:nth-child(3)')
  await page.locator('#thickness').press('End')
  await wait(600)
  await shot('edit')
  const download=page.waitForEvent('download')
  await click('#save')
  const data=PNG.sync.read(readFileSync(await(await download).path()))
  console.log('PNG',data.width,data.height,data.data[3])
  assert.equal(data.width,2400);assert.equal(data.data[3],0)
  await click('#reset');await click('#done')
  for(let i=1;i<=5;i++){
    await click('#strip button:nth-child('+i+')')
    await wait(720);await check('art '+i)
  }
  await click('#sound');await click('#sound')
  await click('#home')
  await page.setViewportSize({width:390,height:844})
  await wait(820)
  await shot('phone')
  const mobile=await check('phone')
  const touch=await page.context().newCDPSession(page)
  await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true})
  for(const [type,x] of [['touchStart',125],['touchMove',236],['touchEnd',0]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:266}]:[]})
  }
  await wait(200)
  assert.notEqual(mobile,await check('touch'))
  await click('#settings');await wait(510);await shot('phone-edit')
  await click('#done');await click('#next')
  await page.setViewportSize({width:360,height:720})
  await wait(800);await shot('compact')
  await click('#settings');await wait(420);await shot('compact-edit')
  await click('#done');await click('#about');await wait(440);await shot('notes')
  await click('#return');await page.setViewportSize({width:1280,height:720})
  await click('#home');await wait(800);await shot('wide')
}

