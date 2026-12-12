import './build.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try {
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,1000))}})
const shot=name=>page.screenshot({path:'screens/'+name+'.png'})
await page.goto(pathToFileURL('Forma.html').href)
await page.waitForTimeout(960)
await shot('desktop')
assert.equal(errors.length,0)
if(process.argv[2])await (await import('./'+process.argv[2]+'.mjs')).default(page,shot)
assert.equal(errors.length,0)
}finally{await browser.close()}
