import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const js=(await build({entryPoints:['src/main.js'],write:false,bundle:true,minify:true,legalComments:'inline',target:'es2020'})).outputFiles[0].text
const notices=['three','lucide','@fontsource/barlow-condensed','@fontsource/exo-2'].map(id=>id+'\n'+readFileSync('node_modules/'+id+'/LICENSE','utf8')).join('\n')
const fonts=[['Flight','exo-2',800,'italic'],['Readout','barlow-condensed',600,'normal']].map(([name,font,weight,style])=>{
 const data=readFileSync('node_modules/@fontsource/'+font+'/files/'+font+'-latin-'+weight+'-'+style+'.woff2').toString('base64')
 return '@font-face{font-family:'+name+';src:url(data:font/woff2;base64,'+data+') format("woff2")}'
}).join('')+'\n/*!\n'+notices.replaceAll('*/','* /')+'\n*/'
writeFileSync('SkyTide.html',readFileSync('src/index.html','utf8').replace('/*style*/',()=>fonts+readFileSync('src/style.css','utf8')).replace('/*bundle*/',()=>js.replaceAll('</script','<\\/script')))

