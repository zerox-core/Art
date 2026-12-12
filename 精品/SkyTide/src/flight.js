import * as T from 'three'
import {ports,arches,land} from './chart'
const {clamp,damp}=T.MathUtils
export class Flight {
  constructor(obstacles){
    this.p=new T.Vector3()
    this.old=new T.Vector3()
    this.obstacles=obstacles
    this.travel(0)
  }
  travel(port){
    const {x,z,y,a}=ports[port]
    this.p.set(x,y,z)
    this.old.copy(this.p)
    this.a=this.view=a
    this.pitch=this.bank=this.tilt=this.distance=0
    this.speed=32
    this.water=this.boost=this.bound=false
    this.port=port
  }
  crash(){
    const {x,y,z}=this.p
    if(y<190&&land(x,z)>0&&y<land(x,z)+1.28)return true
    for(const [ox,oz,r,h] of this.obstacles)if(y<h&&Math.abs(x-ox)<r&&Math.hypot(x-ox,z-oz)<r)return true
    for(const [ox,oz,a]of arches){
      const v=(x-ox)*Math.cos(a)+(z-oz)*Math.sin(a)
      const u=(z-oz)*Math.cos(a)-(x-ox)*Math.sin(a)
      if(Math.abs(u)>25||Math.abs(v)>75||y>101)continue
      if(y<18&&Math.abs(Math.abs(v)-49)<24&&Math.abs(u)<22)return true
      const dist=(Math.hypot(v/49,Math.max(y-17,0)/62)-1)*55
      if(Math.hypot(dist,u*.87)<17.8)return true
    }
    return false
  }
  step(dt,input,events,targets){
    const {p}=this
    this.old.copy(p)
    const wet=this.water
    this.boost=input.fast&&!input.slow
    const climb=wet?Math.max(0,input.climb):input.climb
    const radius=Math.hypot(p.x,p.z)
    if(radius>1530&&!this.bound){
      this.bound=true;events.turn()
    }
    if(radius<1470)this.bound=false
    let turn=input.turn
    if(this.bound){
      const delta=Math.atan2(-p.x,p.z)-this.a
      turn=clamp(Math.atan2(Math.sin(delta),Math.cos(delta))*2,-1,1)
    }
    this.pitch=damp(this.pitch,climb*.76,4.3,dt)
    if(p.y>305)this.pitch=Math.min(this.pitch,Math.max(0,(330-p.y)*.03))
    this.bank=damp(this.bank,-turn*(wet?.038:.88),5.8,dt)
    const goal=input.slow?(wet?2:15):this.boost?(wet?36:64):wet?12:32
    this.speed=damp(this.speed,goal,this.boost?1.4:2.15,dt)
    this.a+=dt*(wet?turn*1.19:-this.bank*(1.21-this.speed*.006))
    const dist=this.speed*dt
    this.distance+=dist
    p.x+=Math.sin(this.a)*dist*Math.cos(this.pitch)
    p.z-=Math.cos(this.a)*dist*Math.cos(this.pitch)
    p.y+=Math.sin(this.pitch)*dist
    if(p.y<=1.51||wet&&climb<.07){
      p.y=1.51;this.pitch=this.bank=0
      this.water=true
    }else this.water=false
    if(wet!==this.water)events.water(this.water)
    this.view=damp(this.view,this.a,10,dt)
    this.tilt=damp(this.tilt,this.pitch,6,dt)
    if(this.crash()){events.crash();return}
    targets.check(this.old,p,events.collect)
    const i=ports.findIndex(({x,z})=>Math.hypot(x-p.x,z-p.z)<199)
    if(i>=0&&i!==this.port){this.port=i;events.port(i)}
  }
  draw(cam,plane,t,dt,yaw=0){
    const {p,view,tilt}=this
    const distance=19*Math.max(1,.95/cam.aspect)
    const elevation=.336-tilt*.81
    const look=view+yaw
    const offset=distance*Math.cos(elevation)
    const x=p.x-offset*Math.sin(look),z=p.z+offset*Math.cos(look)
    const cy=Math.max(p.y+distance*Math.sin(elevation),land(x,z)+3.6)
    cam.position.set(x,cy,z)
    cam.rotation.set(.167-Math.atan2(cy-p.y,offset),-look,this.bank*.11,'YXZ')
    const fov=damp(cam.fov,this.boost?65:54,4,dt)
    if(Math.abs(cam.fov-fov)>.00001){cam.fov=fov;cam.updateProjectionMatrix()}
    plane.group.position.copy(p)
    plane.group.position.y+=Math.sin(t*2)*(this.water?.085:.10)
    plane.group.rotation.set(this.pitch,-this.a,this.bank,'YXZ')
    plane.update(t,this.speed,this.bank,this.pitch)
  }
}
