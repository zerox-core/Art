import './build.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,500))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,400));console.error(m.text().slice(0,650))}})
 const shot=async name=>{
    const {width,height,data}=PNG.sync.read(await page.screenshot({path:'screens/'+name+'.png'}))
    let red=0,green=0
    for(let i=0;i<data.length;i+=28){
      if(data[i]>85&&data[i]>data[i+1]*1.7)red++
      if(data[i+1]>58&&data[i+1]>data[i+2]*1.8)green++
    }
    console.log(name,width,height,red,green)
    if(name.endsWith('detail'))assert(red>800)
    else assert(red>100&&green>200)
    return data
 }
 const wait=ms=>page.waitForTimeout(ms)
 await page.goto(pathToFileURL('雨庭.html').href)
 await wait(1350)
 await shot('desktop')
 assert.deepEqual(errors,[])
 if(process.argv[2])await (await import('./'+process.argv[2]+'.mjs')).default(page,shot,wait)
 else{await page.setViewportSize({width:390,height:844});await wait(700);await shot('mobile')}
 assert.deepEqual(errors,[])
}finally{await browser.close()}
