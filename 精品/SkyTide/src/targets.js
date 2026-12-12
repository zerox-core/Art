import * as T from 'three'
import {courses,coins} from './chart'

const tau=Math.PI*2
const gold=new T.MeshBasicMaterial({color:0xffb321})
const white=new T.MeshBasicMaterial({color:0xfff9bc})
const orange=new T.MeshBasicMaterial({color:0xff7516})
const shared=new T.TorusGeometry(14,.86,10,68)
const inner=new T.TorusGeometry(13.28,.22,6,60)
const rim=new T.TorusGeometry(14.8,.19,6,60)
const accent=new T.TorusGeometry(14,.95,8,4,.17)
const shard=new T.OctahedronGeometry(1)
const dot=new T.SphereGeometry(.32,6,4)
function make(parent,geo,mat,x=0,y=0,z=0){
  const mesh=new T.Mesh(geo,mat)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}

function hoop(){
  const g=new T.Group()
  make(g,shared,gold)
  make(g,inner,white)
  make(g,rim,orange)
  for(let j=0;j<8;j++){
    make(g,accent,white).rotation.z=j*tau/8-.085
    const a=j*tau/8+tau/16
    make(g,dot,white,12.2*Math.cos(a),12.2*Math.sin(a))
  }
  for(let j=0;j<4;j++){
    const a=j*tau/4
    const m=make(g,shard,gold,17*Math.cos(a),17*Math.sin(a))
    m.scale.set(1.2,1.6,1)
    m.rotation.z=a
  }
  return g
}
function chest(){
  const g=new T.Group()
  const wood=new T.MeshLambertMaterial({color:0xc35420}), trim=new T.MeshLambertMaterial({color:0xffbf26})
  function box(x,y,z,w,h,d,mat){make(g,new T.BoxGeometry(w,h,d),mat,x,y,z)}
  box(0,0,0,4.8,3,3.35,wood)
  for(const x of [-2.25,2.25])box(x,0,0,.5,3.4,3.55,trim)
  for(const y of [-1.48,.46,1.5])box(0,y,0,5,.29,3.62,trim)
  box(0,.16,0,.9,1,3.94,gold)
  box(0,.14,0,.34,.45,4,wood)
  const torus=make(g,new T.TorusGeometry(6,.175,5,48),gold,0,-1.43,0)
  torus.rotation.x=Math.PI/2
  const beam=new T.MeshBasicMaterial({color:0xffed6f,transparent:true,opacity:.26,depthWrite:false})
  make(g,new T.CylinderGeometry(.16,1.55,24,8),beam,0,14,0)
  make(g,shard,gold,0,9,0).scale.set(1.2,2,1.2)
  return g
}

export function targets(scene,save){
  const rings=[],loot=[],particles=[]
  courses.forEach((course,port)=>course.forEach(([x,y,z],k)=>{
    const [x0,,z0]=course[Math.max(0,k-1)],[x1,,z1]=course[Math.min(k+1,course.length-1)]
    const m=hoop(),id=rings.length
    m.position.set(x,y,z)
    m.rotation.y=Math.atan2(x0-x1,z0-z1)
    const normal=new T.Vector3(Math.sin(m.rotation.y),0,Math.cos(m.rotation.y))
    rings.push({x,y,z,mesh:m,port,id,normal,done:save.r.includes(id)})
    scene.add(m)
  }))
  coins.forEach(([x,z],id)=>{
    const m=chest()
    loot.push({x,z,id,mesh:m,port:id,done:save.c.includes(id)})
    m.position.set(x,1.95,z);scene.add(m)
  })
  for(let k=0;k<45;k++){
    const p=make(scene,shard,k%2?white:gold);p.visible=false
    particles.push({p,v:new T.Vector3(),life:0})
  }
  function burst(pos){
    for(const [k,a] of particles.entries()){
      a.p.position.copy(pos)
      a.v.set(Math.sin(k*2.4)*18,Math.cos(k*2.4)*18,Math.random()*24-12).multiplyScalar(.6+Math.random())
      a.life=.5+Math.random()*.55
    }
  }

  const rel=new T.Vector3(),hit=new T.Vector3()
  function check(prev,now,onCollect){
    for(const r of rings){
      if(r.done||Math.abs(r.x-now.x)>25||Math.abs(r.z-now.z)>25)continue
      const c=r.mesh.position
      const u=rel.subVectors(prev,c).dot(r.normal),v=rel.subVectors(now,c).dot(r.normal)
      if(u*v<=0&&u!==v&&hit.lerpVectors(prev,now,u/(u-v)).distanceToSquared(c)<14.3**2){
        burst(c);onCollect(r,false)
      }
    }
    for(const r of loot)if(!r.done&&now.y<3.8&&Math.hypot(r.x-now.x,r.z-now.z)<13){
      burst(r.mesh.position);onCollect(r,true)
    }
  }
  function animate(t,dt,pos){
    for(const r of rings){
      const d=r.mesh.position.distanceToSquared(pos)
      r.mesh.visible=!r.done&&d<650**2
      if(r.mesh.visible)r.mesh.rotation.z=t*.14+r.id*.42
    }
    for(const r of loot){
      r.mesh.visible=!r.done&&r.mesh.position.distanceToSquared(pos)<600**2
      r.mesh.position.y=1.92+.21*Math.sin(t*2)
      r.mesh.rotation.y=.32*t
    }
    for(const a of particles){
      a.p.visible=a.life>0
      if(a.life>0){
        a.p.position.addScaledVector(a.v,dt)
        a.v.y-=dt*16;a.p.scale.setScalar(a.life*.7);a.p.rotation.y+=dt*7;a.life-=dt
      }
    }
  }
  return {check,animate,rings,loot}
}

