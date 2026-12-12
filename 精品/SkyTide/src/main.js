import * as T from 'three'
import {ports} from './chart'
import {interfaceUI} from './hud'
import {FlightAudio} from './sound'
import {targets} from './targets'
import {Flight} from './flight'
import {trails} from './trails'
import {world} from './world'
import {createPlane} from './plane'

const scene=new T.Scene()
scene.fog=new T.FogExp2(0xc2e8fb,.00166)
scene.add(new T.HemisphereLight(0xfff9ed,0xa7c7ef,1.79))
const sunlight=new T.DirectionalLight(0xfff0d9,2.25)
sunlight.position.set(-650,830,360)
scene.add(sunlight)
const graphics=new T.WebGLRenderer({canvas:document.querySelector('#game'),antialias:true,powerPreference:'high-performance'})
const camera=new T.PerspectiveCamera(54,1,.3,5400)
const scenery=world(scene),plane=createPlane()
scene.add(plane.group)
function resize(){
  const w=innerWidth,h=innerHeight
  graphics.setPixelRatio(Math.min(1.6,devicePixelRatio,Math.sqrt(2700000/(w*h))))
  graphics.setSize(w,h)
  camera.aspect=w/h
  camera.updateProjectionMatrix()
}
onresize=resize
resize()
const audio=new FlightAudio(),wake=trails(scene)
const save={r:[],c:[],sound:true}
const key='skytide-v1'
try{Object.assign(save,JSON.parse(localStorage.getItem(key)))}catch{}
function persist(){
  try{localStorage.setItem(key,JSON.stringify(save))}catch{}
}
audio.setEnabled(save.sound)
const flight=new Flight(scenery.obstacles),items=targets(scene,save)
let mode='ready',previous='ready',t=0,last=0,hudTimer=0,yaw=0,orbit=0
const keys=new Set()
function setMode(m){
  keys.clear();orbit=0;mode=m;ui.change(m)
  audio.update(flight.speed,flight.p.y,flight.boost,m!=='fly',0)
}
const actions={
  unlock:()=>audio.unlock(),
  start(){setMode('fly');audio.cue('click')},
  pause(){
    if(mode==='map')actions.map()
    else if(mode==='pause')actions.start()
    else setMode('pause')
  },
  respawn(i){flight.travel(i);yaw=0;ui.updateCounts();ui.update();actions.start();audio.cue('takeoff')},
  sound(){save.sound=!save.sound;audio.setEnabled(save.sound);if(save.sound)audio.unlock();persist()},
  map(){if(mode==='map')setMode(previous);else{previous=mode;setMode('map')}}
}
const ui=interfaceUI(flight,items,actions,save)
setMode('ready')
const events={
  port(i){ui.updateCounts();ui.toast(ports[i].name);audio.cue('discover')},
  turn(){ui.toast('到达群岛边界 · 自动返航')},
  crash(){
    audio.cue('crash')
    flight.travel(flight.port)
    keys.clear();orbit=yaw=0
    ui.toast('碰撞 · 已返回 '+ports[flight.port].name)
  },
  water(wet){audio.cue(wet?'splash':'takeoff');ui.toast(wet?'水上滑行':'离水起飞')},
  collect(r,chest){
    r.done=true
    const list=chest?save.c:save.r
    list.push(r.id);persist()
    const complete=save.c.length===items.loot.length&&save.r.length===items.rings.length
    const n=chest?items.loot.length:items.rings.length
    ui.updateCounts()
    audio.cue(complete?'finish':chest?'treasure':'ring')
    ui.toast(complete?'全群岛探索完成！':(chest?'海上宝藏  ':'穿环成功  ')+list.length+' / '+n)
  }
}
const flightKeys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight']
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  if(e.target instanceof HTMLButtonElement&&(e.code==='Enter'||e.code==='Space'))return
  audio.unlock()
  if(e.code==='Escape'||e.code==='KeyP')actions.pause()
  if(e.code==='KeyM')actions.map()
  if(e.code==='KeyR'&&mode==='fly')actions.respawn(flight.port)
  if(e.code==='Enter'&&mode==='ready')actions.start()
  if(flightKeys.includes(e.code)){
    e.preventDefault()
    if(mode==='ready')actions.start()
    if(mode==='fly')keys.add(e.code)
  }
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{if(mode==='fly')setMode('pause')})
const canvas=graphics.domElement
let fromX=0
canvas.onpointerdown=e=>{
  if(mode==='fly'||mode==='ready'){
    fromX=e.clientX;canvas.setPointerCapture(e.pointerId)
  }
}
canvas.onpointermove=e=>{
  if(canvas.hasPointerCapture(e.pointerId))orbit=(e.clientX-fromX)*5/innerWidth
}
canvas.onlostpointercapture=()=>orbit=0
function readInput(){
  const held=(...list)=>list.some(k=>keys.has(k))
  const {pad}=ui
  return {turn:pad.turn||held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),
    climb:pad.climb||held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),
    slow:pad.slow||held('ShiftLeft','ShiftRight'),fast:pad.fast||held('Space')}
}

graphics.shadowMap.enabled=true
graphics.shadowMap.type=T.PCFSoftShadowMap
graphics.shadowMap.autoUpdate=false
sunlight.castShadow=true
sunlight.shadow.mapSize.set(2048,2048)
Object.assign(sunlight.shadow.camera,{left:-450,right:450,top:450,bottom:-450,near:50,far:2250})
sunlight.shadow.camera.updateProjectionMatrix()
sunlight.shadow.normalBias=.6
sunlight.shadow.bias=-.00016
scene.add(sunlight.target)
const lastLight=new T.Vector3(1e4,0,0)
function light(){
  if(lastLight.distanceTo(flight.p)<174)return
  lastLight.copy(flight.p)
  sunlight.position.copy(flight.p).add(new T.Vector3(-650,830,360))
  sunlight.target.position.copy(flight.p)
  graphics.shadowMap.needsUpdate=true
}
function render(now){
  const dt=Math.min(.12,(now-last)/1000)
  last=now
  const active=mode==='fly'
  if(active){
    const input=readInput()
    for(let d=dt;d>0;d-=1/90)flight.step(Math.min(d,1/90),input,events,items)
  }
  const delta=(active||mode==='ready')?dt:0
  t+=delta
  light()
  yaw=T.MathUtils.damp(yaw,orbit,8,delta)
  flight.draw(camera,plane,t,delta,yaw)
  wake(plane,flight,t,delta)
  items.animate(t,delta,flight.p)
  scenery.animate(t,camera)
  audio.update(flight.speed,flight.p.y,flight.boost,!active,delta)
  if((hudTimer+=dt)>.045&&active){hudTimer=0;ui.update()}
  graphics.render(scene,camera)
  requestAnimationFrame(render)
}
requestAnimationFrame(render)

