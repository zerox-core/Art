import { build } from 'esbuild'
import { readFileSync,writeFileSync } from 'node:fs'
const read=f=>readFileSync(f,'utf8')
const js=(await build({entryPoints:['src/main.js'],write:false,bundle:true,minify:true,target:'es2020'})).outputFiles[0].text
const licenses=['three','lucide','@fontsource-variable/manrope','@fontsource/ibm-plex-mono'].map(k=>k+'\n'+read('node_modules/'+k+'/LICENSE')).join('\n')
const font=(name,path,w)=>'@font-face{font-family:'+name+';font-weight:'+w+';src:url(data:font/woff2;base64,'+readFileSync('node_modules/'+path+'.woff2').toString('base64')+') format("woff2")}'
const css=font('Manrope','@fontsource-variable/manrope/files/manrope-latin-wght-normal','200 800')+font('Plex','@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal','500')+read('src/style.css')+'\n/*!\n'+licenses.replaceAll('*/','* /')+'\n*/'
writeFileSync('Forma.html',read('src/index.html').replace('/*css*/',()=>css).replace('/*js*/',()=>js.replaceAll('</script','<\\/script')))

