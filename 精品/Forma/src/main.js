import {createIcons,Maximize,Minimize,Pause,Play,ArrowUpRight,Shuffle,SlidersHorizontal,X,RotateCcw,ArrowLeft,ArrowRight,Download} from 'lucide'
import {createArt,works,palettes,defaults} from './forms'
import {createSound} from './audio'
const $=id=>document.getElementById(id), icons={Maximize,Minimize,Pause,Play,ArrowUpRight,Shuffle,SlidersHorizontal,X,RotateCcw,ArrowLeft,ArrowRight,Download}
const sound=createSound()
const canvas=$('art'), art=createArt(canvas)
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const settings=works.map((_,i)=>defaults(i))
let index=0,p=settings[0],t=0,yaw=0,pitch=0,dx=0,dy=0,grip=null,auto=!reduce,mode='exhibit'
let mx=0,my=0,x=0,y=0,dirty=true,start=0
const pad=i=>'0'+(i+1)
const bind=(id,fn)=>$(id).onclick=fn
const fields=[
 ['thickness','粗细',.56,1.33],['ridges','棱纹',0,1.3],['light','光源角度',-3.14,3.14],['warp','起伏',0,1.6],['speed','流速',0,2]
]
const previews=[]
function setup(){
 document.querySelector('.mark').innerHTML=Array.from({length:14},(_,i)=>'<i style="--a:'+360*i/14+'deg"></i>').join('')
 document.querySelector('.waveform').innerHTML=[4,10,16,9,13,5].map((h,i)=>'<i style="height:'+h+'px;animation-delay:-'+i*.27+'s"></i>').join('')
 art.size(320)
 works.forEach((w,i)=>{
   art.draw(i,settings[i],0,0,0)
   const src=canvas.toDataURL()
   previews.push(src)
   const el=document.createElement('button')
   el.className='thumb';el.title=w.name
   el.innerHTML='<img src="'+src+'" alt="'+w.name+'" draggable="false">'
   $('strip').append(el)
   const entry=document.createElement('button')
   entry.className='entry'
   entry.innerHTML='<div>'+pad(i)+'</div><img src="'+src+'" alt=""><strong>'+w.title+'</strong><span>'+w.name+'</span>'
   $('catalog').append(entry)
   entry.onclick=el.onclick=()=>select(i)
 })
 $('study').src=previews[3]
 palettes.forEach(([name,...colors],i)=>{
   const b=document.createElement('button')
   b.className='swatch'
   b.title=name;b.setAttribute('aria-label',name)
   b.style.setProperty('--tone','linear-gradient(135deg,'+colors.slice(1).join(',')+')')
   b.onclick=()=>{p.tone=i;refresh();sound.touch(.68)}
   $('tones').append(b)
 })
 fields.forEach(([key,name,min,max])=>{
   const label=document.createElement('label')
   label.innerHTML=name+'<output id="'+key+'Val"></output><input id="'+key+'" type="range" step=".01" min="'+min+'" max="'+max+'" aria-label="'+name+'">'
   $('sliders').append(label)
   $(key).oninput=e=>{p[key]=e.target.valueAsNumber;refresh();sound.touch(.2)}
 })
 createIcons({icons})
 resize();select(0);pauseUI()
}
function refresh(){
  dirty=true
  Array.from($('tones').children).forEach((el,i)=>{
    el.classList.toggle('selected',i===p.tone)
    el.setAttribute('aria-pressed',i===p.tone)
  })
  for(const [key,,min,max] of fields){
    $(key).value=p[key]
    $(key).style.setProperty('--val',(p[key]-min)/(max-min)*100+'%')
    $(key+'Val').textContent=key==='light'?Math.round(p[key]*180/Math.PI)+'°':key==='speed'?p[key].toFixed(2)+'×':Math.round(p[key]*100)+'%'
  }
}
function animate(node){
  if(!reduce)node.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:390,easing:'cubic-bezier(.16,1,.3,1)'})
}
function select(i){
  index=(i+works.length)%works.length
  p=settings[index]
  const w=works[index]
  display('exhibit')
  $('title').textContent=w.title
  $('serial').textContent=$('num').textContent=pad(index)
  $('name').textContent=w.name
  $('medium').textContent=w.medium
  canvas.setAttribute('aria-label',w.name)
  document.querySelector('.progress div span').style.width=(index+1)*20+'%'
  Array.from($('strip').children).forEach((el,j)=>{
    el.classList.toggle('selected',index===j)
    el.setAttribute('aria-pressed',index===j)
  })
  animate(document.querySelector('.info'))
  sound.select(index)
  t=yaw=pitch=dx=dy=0;start=performance.now()
  refresh()
}
function edit(open){
  $('editor').hidden=!open
  document.querySelector('.info').hidden=open
  document.body.classList.toggle('edit',open)
  animate(open?$('editor'):document.querySelector('.info'))
}
function display(next){
  if(mode===next)return
  edit(false)
  mode=next
  $('catalog').hidden=mode!=='archive';$('notes').hidden=mode!=='about'
  document.querySelectorAll('nav button').forEach(el=>el.classList.toggle('active',el.id===mode))
  for(const el of document.querySelectorAll('main>:not(.overlay)'))el.inert=mode!=='exhibit'
  if(mode!=='exhibit')animate(mode==='archive'?$('catalog'):$('notes'))
  dirty=true
}
bind('home',()=>{edit(false);select(0)})
bind('return',()=>display('exhibit'))
bind('prev',()=>select(index-1));bind('next',()=>select(index+1))
for(const name of ['exhibit','archive','about'])bind(name,()=>display(name===mode?'exhibit':name))
bind('settings',()=>edit(true));bind('done',()=>edit(false))
bind('reset',()=>{Object.assign(p,defaults(index));yaw=pitch=t=dx=dy=0;refresh()})
bind('random',()=>{
  for(const [key,,min,max] of fields)p[key]=min+(max-min)*Math.random()
  p.tone=Math.floor(Math.random()*5)
  yaw=Math.random()*3
  pitch=Math.random()-.5
  sound.touch(.9)
  refresh()
})
bind('sound',()=>{
  const on=sound.toggle(index)
  $('audioState').textContent=on?'声音开':'声音关'
  $('sound').setAttribute('aria-pressed',on)
})
function tool(id,icon,title){
 const el=$(id)
 el.innerHTML='<i data-lucide="'+icon+'"></i>'
 el.title=title;el.setAttribute('aria-label',title);createIcons({icons})
}
function pauseUI(){tool('pause',auto?'pause':'play',auto?'暂停':'播放')}
bind('pause',()=>{auto=!auto;dx=dy=0;display('exhibit');pauseUI()})
$('fullscreen').hidden=!document.fullscreenEnabled
bind('fullscreen',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
document.onfullscreenchange=()=>tool('fullscreen',document.fullscreenElement?'minimize':'maximize',document.fullscreenElement?'退出全屏':'全屏')

function resize(){
  art.size(Math.round(Math.min(canvas.clientWidth*Math.max(1.35,devicePixelRatio),1550)))
  dirty=true
}
new ResizeObserver(resize).observe(canvas)
canvas.onpointerdown=e=>{
  if(grip)return
  canvas.setPointerCapture(e.pointerId)
  grip={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp}
  dx=dy=0
  sound.touch(.38)
}
canvas.onpointermove=e=>{
  if(grip?.id!==e.pointerId)return
  const u=4/canvas.clientWidth
  const a=(e.clientX-grip.x)*u,b=(e.clientY-grip.y)*u
  const rate=1000/Math.max(16,e.timeStamp-grip.t)
  yaw+=a;pitch+=b
  dx=Math.max(-3,Math.min(3,a*rate));dy=Math.max(-3,Math.min(3,b*rate))
  grip={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp}
  sound.touch(Math.min(1,Math.abs(a)+Math.abs(b)))
  dirty=true
}
canvas.onlostpointercapture=e=>{
 if(!grip||!auto||e.timeStamp-grip.t>100)dx=dy=0
 grip=null
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||grip)return
 mx=(e.clientX/innerWidth-.5)*.26;my=(e.clientY/innerHeight-.5)*.23
})
document.addEventListener('keydown',e=>{
 if(e.target.matches('input')||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'){edit(false);display('exhibit')}
 if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();$('pause').click()}
 if(e.key==='ArrowLeft')select(index-1)
 if(e.key==='ArrowRight')select(index+1)
})
function paint(scale=1){
 art.draw(index,p,t,pitch+y+.15*Math.sin(.42*t),yaw+x+.26*Math.sin(.29*t),.14*Math.sin(.37*t),scale)
}
let last=0
function render(now){
  const dt=Math.min(.062,(now-last)*.001)
  last=now
  if(mode==='exhibit'){
    if(auto&&!grip){
      t+=dt*p.speed
      yaw+=dx*dt;pitch+=dy*dt;dx*=Math.exp(-4*dt);dy*=Math.exp(-4*dt)
      x+=(mx-x)*dt*3;y+=(my-y)*dt*3
    }
    const transition=reduce?1:Math.min(1,Math.max(0,(now-start)/620))
    if(auto||dirty||transition<1){
      paint(1-.16*Math.pow(1-transition,4))
      dirty=false
    }
  }
  requestAnimationFrame(render)
}
let timeout
bind('save',()=>{
  display('exhibit')
  const prev=canvas.width
  art.size(2400);paint()
  const label='FORMA-'+works[index].title+'.png'
  canvas.toBlob(file=>{
    if(!file)return
    const link=document.createElement('a')
    link.download=label;link.href=URL.createObjectURL(file)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),5000)
    $('notice').textContent='PNG · 2400 × 2400'
    clearTimeout(timeout);timeout=setTimeout(()=>$('notice').textContent='',2100)
  })
  art.size(prev);paint()
})
setup()
requestAnimationFrame(render)

