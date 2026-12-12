import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8')
const base64=f=>readFileSync(f).toString('base64')
const js=(await build({entryPoints:['src/main.js'],write:false,bundle:true,minify:true,target:'es2020'})).outputFiles[0].text
function font(family,name,chars){
 const root='node_modules/@fontsource/'+name+'/'
 const points=Array.from(chars,c=>c.codePointAt(0))
 return read(root+'400.css').split('}').map(part=>{
   const range=part.match(/unicode-range: (.+);/)?.[1]
   if(!range)return ''
   const include=range.split(',').some(v=>{
     const [lo,hi=lo]=v.trim().slice(2).split('-').map(n=>parseInt(n,16))
     return points.some(x=>x>=lo&&x<=hi)
   })
   if(!include)return ''
   const f=part.match(/files\/[\w.-]+\.woff2/)[0]
   return '@font-face{font-family:'+family+';font-weight:400;src:url(data:font/woff2;base64,'+base64(root+f)+') format("woff2");unicode-range:'+range+'}'
 }).join('')
}
const notices=['three','lucide','@fontsource/ma-shan-zheng','@fontsource/noto-serif-sc'].map(k=>k+'\n'+read('node_modules/'+k+'/LICENSE')).join('\n')
const css=read('src/style.css')+font('Brush','ma-shan-zheng','雨庭苔玉')+font('Garden','noto-serif-sc','雨后微光林间晨雾暮色枫红')+'\n/*!\n'+notices.replaceAll('*/','* /')+'\n*/'
writeFileSync('雨庭·风过红枫.html',read('src/index.html').replace('/*css*/',()=>css).replace('/*js*/',()=>js.replaceAll('</script','<\\/script')).replace('@photo@',()=>base64('art/maple.png')))

