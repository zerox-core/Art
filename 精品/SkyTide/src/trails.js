import * as T from 'three'

export function trails(scene){
  const tip=new T.Vector3(),n=34
  function ribbon(side,water){
    const geo=new T.BufferGeometry()
    const rad=new Float32Array(n*6),indices=[],colors=[]
    const points=[]
    for(let i=0;i<n;i++){
      points.push(new T.Vector3())
      const j=i*2
      if(i)indices.push(j-2,j-1,j,j,j-1,j+1)
      for(let h=0;h<2;h++)colors.push(.87,.98,1,Math.pow(1-i/(n-1),1.2))
    }
    geo.setAttribute('position',new T.BufferAttribute(rad,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
    geo.setIndex(indices)
    const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
    const mesh=new T.Mesh(geo,mat)
    mesh.frustumCulled=false
    scene.add(mesh)
    let age=0
    return (plane,flight,t,dt)=>{
      const {speed,a}=flight
      mesh.visible=water===flight.water
      if(!mesh.visible){age=0;return}
      mat.opacity=water?Math.min(.84,speed/14):T.MathUtils.clamp((speed-28)*.014+Math.abs(flight.bank)*.21,0,.71)
      if(water)tip.set(side*1.08,-1.4,.48)
      else tip.set(side*5.4,1.07,.45)
      tip.applyQuaternion(plane.group.quaternion).add(plane.group.position)
      if(water)tip.y=.13
      if(!age||points[0].distanceTo(tip)>20)for(const p of points)p.copy(tip)
      age+=dt
      const follow=1-Math.exp(-dt*(water?25:52))
      for(let i=n-1;i>0;i--)points[i].lerp(points[i-1],follow)
      points[0].copy(tip)
      for(let i=0;i<n;i++){
        const p=points[i],r=i/(n-1)
        const w=water?.33+r*.75+Math.sin(i*2.77+t*17)*.12:.056+r*.12
        const drift=water?side*r*Math.min(speed*.21,6):0
        for(let j=0;j<2;j++){
          const off=drift+(j*2-1)*w
          geo.attributes.position.setXYZ(i*2+j,p.x+off*Math.cos(a),p.y,p.z+off*Math.sin(a))
        }
      }
      geo.attributes.position.needsUpdate=true
    }
  }
  const all=[ribbon(-1,true),ribbon(1,true),ribbon(-1,false),ribbon(1,false)]
  return (...args)=>{for(const update of all)update(...args)}
}
