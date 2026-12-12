import {createIcons,Play,Pause,Map,Volume2,VolumeX,Maximize,Minimize,RotateCcw,MapPin,Compass,X,Gauge,MountainSnow,ChevronsRight,ChevronsUp,ChevronDown,ArrowUpFromLine,Plane,LocateFixed,Diamond,Wind,FastForward,ArrowDownToLine,Rewind,Anchor} from 'lucide'
import {ports,islands,contour,courses} from './chart'
import {MathUtils} from 'three'

const $=id=>document.getElementById(id)
const icons={Play,Pause,Map,Volume2,VolumeX,Maximize,Minimize,RotateCcw,MapPin,Compass,X,Gauge,MountainSnow,ChevronsRight,ChevronsUp,ChevronDown,ArrowUpFromLine,Plane,LocateFixed,Diamond,Wind,FastForward,ArrowDownToLine,Rewind,Anchor}
const icon=name=>'<i data-lucide="'+name+'"></i>'
const button=(id,name,tip)=>'<button class="tool" id="'+id+'" title="'+tip+'" aria-label="'+tip+'">'+icon(name)+'</button>'
const ring='<svg viewBox="0 0 32 32" class="hoop"><ellipse cx="16" cy="16" rx="10" ry="13" transform="rotate(27 16 16)" fill="none" stroke="#ffad18" stroke-width="5"/><ellipse cx="16" cy="15" rx="10" ry="13" transform="rotate(27 16 15)" fill="none" stroke="#ffeb77" stroke-width="2.5"/></svg>'
const chest='<svg viewBox="0 0 32 32"><path d="M3 13Q3 6 9 6H23Q29 6 29 13V25H3Z" fill="#cb5120" stroke="#ffd355" stroke-width="2.5"/><path d="M3 15H29M8 7V25M24 7V25" stroke="#ffe477" stroke-width="2.6"/><rect x="13" y="13" width="6" height="6" fill="#fff0a7" rx="1"/></svg>'
const stats=(a,b,n=courses.flat().length)=>ring+'<b>'+a+'<small> / '+n+'</small></b>'+chest+'<b>'+b+'<small> / '+(n===29?7:1)+'</small></b>'
const tau=2*Math.PI
const rad=a=>a*Math.PI/180
export function interfaceUI(flight,targets,actions,save){
  $('ui').innerHTML=`
    <header>
      <div id="logo">${icon('plane')}<span>SKY<em>TIDE</em></span></div>
      <div class="count" id="stats"></div>
    </header>
    <div id="top"><canvas id="compass" width="720" height="126"></canvas>
      <div id="where">${icon('map-pin')}<b id="place"></b></div></div>
    <nav>${button('chart','map','群岛航图')}${button('volume','volume-2','音效')}${button('full','maximize','全屏')}${button('pause','pause','暂停')}</nav>
    <div id="toast" role="status"></div>
    <button id="radar" title="群岛航图" aria-label="群岛航图"><canvas width="360" height="360" id="mini"></canvas></button>
    <div id="dials">
      <div>${icon('gauge')}<b id="speed"></b><small>km/h</small></div>
      <div>${icon('mountain-snow')}<b id="alt"></b><small>m</small></div>
    </div>
    <button id="fly" class="action">${icon('play')}开始飞行</button>
    <div id="touch"><div id="stick"><span></span></div>
      <button id="slow" aria-label="减速">${icon('rewind')}</button>
      <button id="fast" aria-label="加速">${icon('fast-forward')}</button>
    </div>
    <div id="cover" hidden>
      <div class="panel" id="pauseView" hidden>
        <h2>飞行暂停</h2>
        <div id="log"></div>
        <button class="action" id="resume">${icon('play')}继续飞行</button>
        <button id="back">${icon('rotate-ccw')}重新起飞</button>
        <button id="openMap">${icon('map')}群岛航图</button>
      </div>
      <div class="panel" id="mapView" hidden>
        <div id="mapTitle"><h2>群岛航图</h2>${button('close','x','关闭航图')}</div>
        <div id="paper"><canvas width="1000" height="1000" id="atlas"></canvas></div>
        <div id="route"><div><strong id="selected"></strong><div id="progress" class="count"></div></div>
        <button id="go" class="action">${icon('plane')}从此起飞</button></div>
      </div>
    </div>`
  createIcons({icons})
  function action(key,fn){
    $(key).onclick=()=>{actions.unlock();$(key).blur();fn()}
  }
  action('chart',actions.map);action('radar',actions.map);action('close',actions.map)
  action('pause',actions.pause);action('fly',actions.start);action('resume',actions.start)
  action('back',()=>actions.respawn(flight.port));action('openMap',actions.map)
  action('volume',()=>{actions.sound();sound()})
  function sound(){
    $('volume').innerHTML=icon(save.sound?'volume-2':'volume-x')
    $('volume').title=save.sound?'静音':'开启音效'
    createIcons({icons})
  }
  sound()
  if(!document.fullscreenEnabled)$('full').hidden=true
  action('full',()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()})
  document.onfullscreenchange=()=>{
    $('full').innerHTML=icon(document.fullscreenElement?'minimize':'maximize')
    $('full').title=document.fullscreenElement?'退出全屏':'全屏'
    createIcons({icons})
  }
  let selected=0
  action('go',()=>actions.respawn(selected))
  function updateCounts(){
    $('stats').innerHTML=stats(save.r.length,save.c.length)
    $('place').textContent=ports[flight.port].name
  }
  updateCounts()

  const base=document.createElement('canvas')
  base.width=base.height=2048
  const art=base.getContext('2d')
  art.fillStyle='#1687ae';art.fillRect(0,0,2048,2048)
  art.translate(1024,1024);art.scale(.55,.55)
  for(let v=-1800;v<=1800;v+=150){
    art.fillStyle='rgba(255,255,255,.14)'
    art.fillRect(-1800,v,3600,1.8);art.fillRect(v,-1800,1.8,3600)
  }
  for(const [ratio,fill] of [[1.4,'#25b6c1'],[1,'#ffe398'],[.82,'#95c953'],[.6,'#55a565']]){
    art.fillStyle=fill
    for(const i of islands){
      art.beginPath()
      for(let j=0;j<48;j++)art.lineTo(...contour(i,j*tau/48,ratio))
      art.fill()
    }
  }
  function drawMap(big){
    const cv=$(big?'atlas':'mini'),ctx=cv.getContext('2d'),s=cv.width/2
    const range=big?1490:395,scale=s/range
    const {a,p}=flight
    ctx.save()
    ctx.translate(s,s)
    if(!big)ctx.rotate(-a)
    ctx.scale(scale,scale)
    if(!big)ctx.translate(-p.x,-p.z)
    const half=1024/.55
    ctx.fillStyle='#1687ae';ctx.fillRect(-2050,-2050,4100,4100)
    ctx.drawImage(base,-half,-half,half*2,half*2)
    for(const r of [...targets.rings,...targets.loot]){
      if(r.done&&!big)continue
      const isRing=r.y!==undefined
      ctx.fillStyle=r.done?'#a6edd5':isRing?'#ffd34b':'#ff6b2c'
      ctx.strokeStyle='#fffceb';ctx.lineWidth=big?6:4
      ctx.beginPath()
      if(isRing)ctx.arc(r.x,r.z,big?16:12,0,tau)
      else ctx.rect(r.x-16,r.z-16,32,32)
      ctx.fill();ctx.stroke()
    }
    ctx.translate(p.x,p.z);ctx.rotate(a)
    ctx.scale(1/scale,1/scale)
    ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(16,17);ctx.lineTo(0,10);ctx.lineTo(-16,17);ctx.closePath()
    ctx.lineJoin='round';ctx.strokeStyle='white';ctx.lineWidth=6;ctx.fillStyle='#ed4226'
    ctx.stroke();ctx.fill();ctx.restore()
    if(big)return
    ctx.save();ctx.translate(s,s)
    for(let j=0;j<36;j++){
      const u=j*tau/36-a
      ctx.fillStyle=j===0?'#ffe786':'white'
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 26px Readout'
      if(j%9===0)ctx.fillText('NESW'[j/9],Math.sin(u)*149,-Math.cos(u)*149)
      else ctx.fillRect(Math.sin(u)*168-2,-Math.cos(u)*168-2,4,4)
    }
    ctx.restore()
  }
  const labels=ports.map(({x,z,name},i)=>{
    const el=document.createElement('button')
    el.innerText=name;el.className='site'
    el.style.left=(50+x/29.8)+'%';el.style.top=(50+z/29.8)+'%'
    $('paper').appendChild(el);el.onclick=()=>choose(i)
    return el
  })
  function choose(port){
    selected=port
    labels.forEach((el,i)=>el.classList.toggle('active',selected===i))
    $('selected').innerText=ports[selected].name
    $('progress').innerHTML=stats(targets.rings.filter(r=>r.port===port&&r.done).length,+targets.loot[port].done,courses[port].length)
  }
  function change(mode){
    document.body.dataset.mode=mode
    $('cover').hidden=!['pause','map'].includes(mode)
    $('pauseView').hidden=mode!=='pause'
    $('mapView').hidden=mode!=='map'
    if(mode==='map'){choose(flight.port);drawMap(true)}
    if(mode==='pause')$('log').textContent=ports[flight.port].name+'  ·  本次航程 '+(flight.distance/1000).toFixed(2)+' km'
    $('fly').hidden=mode!=='ready'
  }
  function compass(){
    const ctx=$('compass').getContext('2d')
    ctx.clearRect(0,0,720,126);ctx.fillStyle='#ffffff'
    const deg=flight.a*180/Math.PI
    ctx.save();ctx.shadowColor='#004571';ctx.shadowBlur=6
    ctx.textBaseline='middle';ctx.textAlign='center'
    for(let j=Math.floor(deg/5)-11;j<=Math.ceil(deg/5)+11;j++){
      const x=360+(j*5-deg)*6.3
      const mark=((j%72)+72)%72
      ctx.globalAlpha=Math.min(1,Math.max(0,(354-Math.abs(x-360))/145))
      const major=mark%9===0
      ctx.fillRect(x-1.5,56,3,major?22:mark%3===0?16:9)
      if(major){
        ctx.font='36px Readout'
        ctx.fillText(['N','NE','E','SE','S','SW','W','NW'][mark/9],x,26)
      }else if(mark%3===0){
        ctx.font='24px Readout'
        ctx.fillText(String(mark*5),x,32)
      }
    }
    ctx.restore()
    ctx.fillStyle='#ffbf32';ctx.beginPath();ctx.moveTo(360,75);ctx.lineTo(347,96);ctx.lineTo(373,96);ctx.fill()
  }
  let timeout
  function toast(message){
    clearTimeout(timeout)
    $('toast').textContent=message
    $('toast').classList.add('up')
    timeout=setTimeout(()=>$('toast').classList.remove('up'),1850)
  }
  const pad={turn:0,climb:0,fast:false,slow:false}
  const stick=$('stick')
  function move(e){
    if(!stick.hasPointerCapture(e.pointerId))return
    const {left,top,width}=stick.getBoundingClientRect()
    const x=(e.clientX-left)*2/width-1,y=(e.clientY-top)*2/width-1
    const len=Math.max(.75,Math.hypot(x,y))
    pad.turn=x/len;pad.climb=-y/len
    stick.firstChild.style.transform='translate('+pad.turn*34+'px,'+(-pad.climb*34)+'px)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
  stick.onpointermove=move
  stick.onlostpointercapture=()=>{pad.turn=pad.climb=0;stick.firstChild.style.transform=''}
  for(const key of ['slow','fast']){
    $(key).onpointerdown=e=>{$(key).setPointerCapture(e.pointerId);pad[key]=true}
    $(key).onlostpointercapture=()=>pad[key]=false
  }
  function update(){
    drawMap(false);compass()
    $('speed').textContent=Math.round(flight.speed*3.6)
    $('alt').textContent=Math.max(0,Math.round(flight.p.y-1.51))
    $('dials').classList.toggle('boost',flight.boost)
  }
  update()
  return {update,change,updateCounts,toast,pad}
}
