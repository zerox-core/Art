import './build.mjs'
import {chromium} from 'playwright-core'
import {PNG} from 'pngjs'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
try {
 const page=await browser.newPage({viewport:{width:1360,height:768}})
 page.on('console',m=>console.log(m.text().slice(0,300)))
 page.on('pageerror',e=>console.error(e.stack.slice(0,700)))
 await page.goto(pathToFileURL('SkyTide.html').href)
 await page.waitForTimeout(650)
 async function snap(name){
   const p=PNG.sync.read(await page.screenshot({path:'screens/'+name+'.png',timeout:20000}))
   const colors=new Set()
   for(let i=0;i<p.data.length;i+=1028)colors.add(p.data.readUInt32LE(i))
   console.log(name,colors.size)
   if(colors.size<60)throw Error('Canvas blank')
 }
 await snap('preview')
 if(process.argv[2])await (await import('./'+process.argv[2]+'.mjs')).default(page,snap)
}finally{await browser.close()}

