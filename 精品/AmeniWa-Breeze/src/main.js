import {createIcons,VolumeX,Volume2,Maximize,Minimize,SprayCan,ZoomIn,ZoomOut,Sunrise,Sunset,CloudDrizzle} from 'lucide'
import {createRain} from './audio'
import {garden} from './garden'
import {moss,pick,clamp,surface,tick,gust,air} from './plant'
import {Wind} from 'lucide'
import {rain} from './water'
const icons={Wind,VolumeX,Volume2,Maximize,Minimize,SprayCan,ZoomIn,ZoomOut,Sunrise,Sunset,CloudDrizzle}
const $=id=>document.getElementById(id)
const audio=createRain()
let awake
function wake(){
 document.body.classList.remove('idle')
 clearTimeout(awake)
 awake=setTimeout(()=>document.body.classList.add('idle'),11000)
}
function change(id,name,label){
 const b=$(id)
 b.innerHTML='<i data-lucide="'+name+'"></i>'
 b.setAttribute('aria-label',label);b.dataset.tip=label
 createIcons({icons})
}
function start(){
 const photo=$('plate'),room=$('room')
 const scene=garden(photo,$('garden'))
 const {view,map,project}=scene
 const water=rain($('rain'),audio,view,photo)
 let t=0,last=performance.now(),target=0,light=[1,0,0],sprayed=-1
 let touch=null,prevTap=null,lastHover=null,oldX=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let driftAt=0
 function breeze(dir=-air.dir){
   if(t-air.start<.85)return
   gust(t,dir)
   audio.gust(dir)
   $('wind').animate([{color:'#efd3a1',borderColor:'#efd3a1',transform:'scale(1.08)'},{}],{duration:1450})
 }
 $('wind').onclick=()=>breeze()
 function zoom(at){
   const close=view.target===1
   view.target=close?(view.mobile?2.92:2.16):1
   view.tx=close?clamp(at.x,512,2048):1242
   view.ty=close?clamp(at.y,326,1116):720
   change('zoom',close?'zoom-out':'zoom-in',close?'还原':'微距')
   $('zoom').setAttribute('aria-pressed',close)
 }
 function brush(l,dx){
   if(!l||t-l.last<.15)return
   l.last=t
   const side=Math.sign(dx)||1
   l.v+=1.68
   l.w+=side*.86
   audio.brush(clamp((l.x-1250)/1000,-1,1))
 }
 const locate=e=>project(e.clientX,e.clientY)
 const hit=(p,e)=>pick(map,p.x,p.y,(e.pointerType==='touch'?13:5)/view.scale)
 room.onpointerdown=e=>{
   if(touch||e.button!==0)return
   room.setPointerCapture(e.pointerId)
   const p=locate(e),l=hit(p,e)
   touch={id:e.pointerId,x:e.clientX,y:e.clientY,p,l,stamp:e.timeStamp,cx:view.tx,cy:view.ty,yaw:view.yaw,pitch:view.pitch,drag:false}
   if(l){l.v+=1.5;l.last=t}
   else if(surface(p.x,p.y)){
     moss.held=true;moss.atX=p.x;moss.atY=p.y
     audio.press()
   }
 }
 room.onpointermove=e=>{
   const p=locate(e),l=hit(p,e)
   if(touch&&touch.id===e.pointerId){
     const dx=e.clientX-touch.x,dy=e.clientY-touch.y
     if(Math.hypot(dx,dy)>7)touch.drag=true
     if(touch.drag&&view.target===1){
       moss.held=false
       view.yaw=clamp(touch.yaw+dx/Math.min(innerWidth*.91,1020),-.34,.34)
       view.pitch=clamp(touch.pitch+dy/innerHeight*.67,-.15,.15)
       driftAt=t+.5
       room.style.cursor='grabbing'
       return
     }
     if(touch.drag&&view.target>1){
       moss.held=false
       view.tx=clamp(touch.cx-dx/view.scale,495,2070)
       view.ty=clamp(touch.cy-dy/view.scale,303,1137)
       return
     }
   }
   if(l&&lastHover!==l)brush(l,e.clientX-oldX)
   lastHover=l;oldX=e.clientX
   room.style.cursor=l||surface(p.x,p.y)?'pointer':view.target>1?'grab':'zoom-in'
 }
 room.onpointerup=e=>{
   if(!touch||e.pointerId!==touch.id)return
   const s=touch
   touch=null
   moss.held=false
   if(s.drag){
     const dx=e.clientX-s.x
     if(view.target===1&&Math.abs(dx)>66&&Math.abs(dx)/(e.timeStamp-s.stamp)>.58)breeze(Math.sign(dx))
     room.style.cursor='grab'
     return
   }
   if(e.timeStamp-s.stamp>540)return
   if(prevTap&&e.timeStamp-prevTap.time<345&&Math.hypot(prevTap.x-s.x,prevTap.y-s.y)<28){
     prevTap=null;zoom(s.p);return
   }
   prevTap={x:s.x,y:s.y,time:e.timeStamp}
   if(s.l){
     s.l.v+=3.9
     s.l.w+=s.p.x<s.l.x?-.92:.92
     water.pluck(s.l,s.p.x)
     audio.brush((s.p.x-1250)/1100)
   }
 }
 function cancel(){moss.held=false;touch=null;prevTap=null}
 room.onpointercancel=cancel
 window.addEventListener('blur',cancel)
 window.onresize=()=>{scene.resize();water.resize()}
 $('audio').onclick=()=>{
   const enabled=audio.toggle()
   $('volume').classList.toggle('on',enabled)
   $('audio').setAttribute('aria-pressed',enabled)
   change('audio',enabled?'volume-2':'volume-x',enabled?'关闭雨声':'开启雨声')
 }
 $('level').oninput=e=>audio.volume(+e.target.value/100)
 $('full').hidden=!document.fullscreenEnabled
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 document.onfullscreenchange=()=>change('full',document.fullscreenElement?'minimize':'maximize',document.fullscreenElement?'退出全屏':'全屏')
 $('spray').onclick=()=>{
    if(t-sprayed<.75)return
    sprayed=t
    water.spray()
    const b=$('spray')
    b.classList.remove('active')
    void b.offsetWidth
    b.classList.add('active')
 }
 $('zoom').onclick=()=>zoom({x:1220,y:562})
 const choices=document.querySelectorAll('nav button')
 choices.forEach((btn,i)=>btn.onclick=()=>{
   choices.forEach(b=>b.setAttribute('aria-pressed',b===btn))
   target=i
   audio.mode(i)
 })
 document.addEventListener('keydown',e=>{
    if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      if(e.code==='KeyW')breeze()
      if(e.code==='KeyM')$('spray').click()
    }
    if(e.key==='Escape'&&view.target>1)zoom()
 })
 for(const event of ['pointermove','keydown','pointerdown','focusin'])document.addEventListener(event,wake)
 wake()
 function render(now){
   requestAnimationFrame(render)
   const elapsed=now-last
   if(elapsed<15)return
   const dt=Math.min(.125,elapsed/1000)
   last=now
   for(let r=dt;r>0;r-=1/100){
     const step=Math.min(.01,r)
     t+=step
     tick(t,step,reduced?.07:1)
     water.simulate(step,t)
   }
   for(let i=0;i<3;i++)light[i]+=((i===target?1:0)-light[i])*(1-Math.exp(-dt*2.75))
   if(!touch&&t>driftAt){
     view.yaw*=Math.exp(-dt*1.82)
     view.pitch*=Math.exp(-dt*1.82)
   }
   scene.render(t,dt,light,water.wet)
   water.draw()
 }
 requestAnimationFrame(render)
}
createIcons({icons})
$('plate').decode().then(start)

