import * as T from 'three'
import {rng,sea} from './sea'
import {islands,arches,contour,height,land,levels} from './chart'
import * as props from './landmarks'

const lit = new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
const plain = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const cube=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(1),ball=new T.IcosahedronGeometry(1,1)
const tau=2*Math.PI
const temp=new T.Object3D(), v=new T.Vector3(), rgb=new T.Color()

// Combine the scenery by island to keep the scene cheap to draw and easy to cull.
class Batch{
  pos=[]; col=[]
  add(geo,color,x,y,z,w,h,d,rot=0,lean=0){
    temp.position.set(x,y,z);temp.rotation.set(lean,rot,0);temp.scale.set(w,h,d)
    temp.updateMatrix()
    this.copy(geo,rgb.set(color),temp.matrix)
  }
  copy(geo,c,m){
    const attr=geo.attributes.position
    for(let j=0;j<(geo.index?.count??attr.count);j++){
      v.fromBufferAttribute(attr,geo.index?geo.index.getX(j):j).applyMatrix4(m)
      this.pos.push(v.x,v.y,v.z);this.col.push(c.r,c.g,c.b)
    }
  }
  model(g,x,y,z,s=1,rot=0){
    g.position.set(x,y,z);g.rotation.y=rot;g.scale.multiplyScalar(s)
    g.updateMatrixWorld()
    g.traverse(m=>{if(m.isMesh)this.copy(m.geometry,m.material.color,m.matrixWorld)})
  }
  face(a,b,c,color,light=1){
    this.pos.push(...a,...b,...c)
    rgb.set(color).multiplyScalar(light)
    for(let i=0;i<3;i++)this.col.push(rgb.r,rgb.g,rgb.b)
  }
  done(scene,mat=lit){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,mat)
    if(mat===lit)mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
    return mesh
  }
}

function coast(ctx,i,r,color){
  ctx.fillStyle=color;ctx.beginPath()
  for(let k=0;k<80;k++)ctx.lineTo(...contour(i,k*tau/80,r))
  ctx.closePath();ctx.fill()
}
function island(scene,i,reefs,obstacles){
  const b=new Batch(),rand=rng(i.id*123+74)
  const {x,z,h,rx,rz,type}=i
  const tall=h>48
  for(let j=34;j>=0;j--){
    const u=j/34
    coast(reefs,i,.985+1.47*u,`rgb(${255*(1-u)**1.55},${255*Math.max(0,1-u*10)},0)`)
  }
  const green=['#74bd48','#83c34a','#92c94e','#87c946','#6db538']
  const colors=['#8eca4b','#8dc94a','#84c345','#7fbd42','#65af46',tall?'#786f67':'#ab8462','#c59d71','#99ce49','#ffdf96','#ffedb8']
  const n=48
  const rows=levels.map(r=>Array.from({length:n},(_,j)=>{
    const a=tau*j/n
    const [xx,zz]=contour(i,a,r)
    return [xx,height(i,r,a),zz]
  }))
  for(let row=0;row<rows.length-1;row++){
    const r=rows[row],t=rows[row+1]
    for(let k=0;k<n;k++){
      const j=(k+1)%n
      const color=colors[row]
      b.face(r[k],r[j],t[j],color,.91+rand()*.13)
      b.face(r[k],t[j],t[k],color,.91+rand()*.13)
    }
  }
  if(type==='falls'){
    const dir=i.id===1?2.14:1.68
    for(let j=-5;j<=5;j++){
      const a=dir+j*.035
      const [xx,zz]=contour(i,a,.72)
      const y=height(i,.72,a)
      const [xe,ze]=contour(i,a,1.01)
      const len=Math.hypot(xe-xx,ze-zz,y)
      const tilt=Math.atan2(Math.hypot(xe-xx,ze-zz),y)
      b.add(cube,rand()>.55?'#92faff':'#60d9f8',(xx+xe)/2,y/2,(zz+ze)/2,5,len+1,3,Math.atan2(xe-xx,ze-zz),-tilt)
      for(let g=0;g<5;g++){
        b.add(stone,0xd9ffff,xe+rand()*7-3,2,ze+rand()*8,5,3+rand()*6,7)
        const u=rand()
        b.add(cube,rand()>.52?0xcafcff:0x70e2ff,xx+(xe-xx)*u-1.2,y*(1-u),zz+(ze-zz)*u+2.35,.3+rand()*1.1,rand()*23,.4,Math.atan2(xe-xx,ze-zz),-tilt)
      }
    }
  }
  const scale=type==='light'?1.32:type==='mill'?1.45:1
  if(['light','mill','town'].includes(type)){
    b.model(({light:props.lighthouse,mill:props.windmill,town:props.village})[type](i.id+23),x,h-.18,z,scale,-.32)
    obstacles.push([x,z,type==='town'?20:6,h+(type==='light'?43:type==='mill'?29:10)])
  }
  for(let k=0;k<24;k++){
    const a=tau*rand()
    if(type==='falls'&&Math.abs(a-(i.id===1?2.14:1.68))<.19)continue
    const [xx,zz]=contour(i,a,.755)
    const s=rx*(.05+rand()*.08),size=height(i,.744,a)*(.26+.23*rand())
    b.add(stone,tall?0x84776a:0xb99269,xx,size,zz,s,size*1.35,s,a)
    if(k%3!==0)b.add(stone,0x69af44,xx,size*2.03,zz,s*.87,s*.54,s,a)
  }
  for(let k=0;k<19;k++){
    const a=rand()*tau,[xx,zz]=contour(i,a,.957+rand()*.13)
    const s=1+rand()**2*(tall?9:4)
    b.add(stone,rand()<.5?'#9c907c':'#b6a184',xx,-.1,zz,s,s*.82,s*1.1,a)
  }
  for(let k=0;k<(tall?68:42);k++){
    const a=rand()*tau,r=.29+rand()*.47
    if(type==='falls'&&Math.abs(a-(i.id===1?2.14:1.68))<.25)continue
    const [xx,zz]=contour(i,a,r)
    const y=height(i,r,a),s=2+rand()*4.7
    const bush=rand()>.22
    if(!bush)b.add(cube,0x714827,xx,y+s*.5,zz,1.1,s*1.9,1.1)
    b.add(stone,[0x157b4b,0x2c9947,0x49ac3e,0x5cba38,0x287d3e][k%5],xx,y+(bush?0:s*1.6),zz,s,s*(bush?.79:1.4),s,a)
  }
  for(let j=0;j<15;j++){
    const a=tau*rand(),r=.855+rand()*.068
    const [xx,zz]=contour(i,a,r)
    b.model(props.palm(j+17*i.id),xx,height(i,r,a)-.7,zz,.76+rand()*.66,a)
    b.add(stone,0x74b548,xx+1,1.4,zz,2.5,1.7,2.2)
  }
  if(type==='light'||type==='town'){
    const [dx,dz]=contour(i,Math.PI/2,.935)
    for(let j=0;j<16;j++){
      b.add(cube,j%2?0xc79158:0xd4985d,dx,1.51,dz+j*1.48,4.4,.34,1.43)
      if(j%5===0) for(const dir of [1,-1])b.add(cube,0x755134,dx+dir*2,1,dz+j*1.48,.46,3.4,.46)
    }
  }
  b.done(scene)
}
function arch(scene,x,z,angle){
  const b=new Batch(),r=rng(23)
  for(let i=0;i<=24;i++){
    const a=i*Math.PI/24,y=17+Math.sin(a)*62,tx=Math.cos(a)*49
    const s=13+5*r()+Math.max(0,46-y)*.24
    b.add(stone,i%2?0x94775e:0xab8667,tx,y,0,s,s,s*1.2,a)
    b.add(stone,0x8a735c,tx,y-6,4,s*.83,s*.7,s*1.18,a)
    if(i>2&&i<22)b.add(stone,(i%2?0x6fb640:0x91c845),tx,y+s*.68,1,s*.94,s*.52,s,a)
    if(i%4===0&&i>3&&i<22)b.model(props.palm(i),tx,y+s,0,1.24,a)
  }
  for(const dir of [1,-1]){
    b.add(stone,0xa9876c,dir*49,3,0,23,25,25)
    b.add(stone,0xffdb8b,dir*50,-1,0,29,6,32)
    b.add(stone,0x77b63c,dir*52,2,0,25,5,27)
  }
  const obj=b.done(scene);obj.position.set(x,0,z);obj.rotation.y=-angle
}

export function world(scene){
  const chart=document.createElement('canvas')
  chart.width=chart.height=2048
  const ctx=chart.getContext('2d')
  ctx.translate(1024,1024);ctx.scale(2048/4800,2048/4800)
  ctx.globalCompositeOperation='lighten'
  const obstacles=[]
  for(const i of islands)island(scene,i,ctx,obstacles)
  for(const [x,z,a] of arches){
    arch(scene,x,z,a)
    for(const dir of [1,-1]){
      const cx=x+dir*Math.cos(a)*50,cz=z+dir*Math.sin(a)*50
      for(let j=0;j<13;j++){
        ctx.fillStyle=`rgb(${20*j},0,0)`
        ctx.beginPath();ctx.arc(cx,cz,85-j*5,0,tau);ctx.fill()
      }
    }
  }
  const waves=sea(scene,chart)
  const b=new Batch(),rand=rng(3123)
  const traffic=[]
  for(const [x,z,s] of [[-49,48,1.2],[53,31,1.23],[-152,143,1.5],[260,-215,1.6],[-160,-222,1.32],[-544,-348,1.4],[110,315,1.7],[-840,151,1.4],[491,776,1.2],[-190,920,1.7],[428,-940,1.5],[772,38,1.6],[16,-354,1.8]]){
    const yacht=props.boat(traffic.length+30)
    b.model(yacht,x,0,z,s,rand()*6)
    obstacles.push([x,z,3.1*s,10*s])
  }
  for(const [x,y,z,s] of [[-127,113,-202,1.55],[215,137,-470,1.45],[440,58,374,1.6],[-440,94,384,1.55],[-730,155,-530,1.75],[1070,202,88,2],[350,93,-969,1.8],[-217,108,804,1.54]]){
    b.model(props.balloon(traffic.length+17),x,y,z,s,rand()*4);traffic.push(y)
  }
  b.done(scene)
  const clouds=[]
  for(let j=0;j<15;j++){
    const cloud=new Batch()
    for(let k=0;k<3;k++){
      const a=(j*3+k+rand())*tau/45,d=890+rand()*1720
      const x=Math.sin(a)*d,z=Math.cos(a)*d,y=193+rand()*320
      const s=22+rand()*60
      for(let n=-3;n<4;n++){
        const size=s*(1.2-Math.abs(n)*.245+rand()*.65)
        cloud.add(ball,0xffffff,x+n*s*.82,y+size*.27,z+rand()*35,size*1.23,size*.58,size*.83,a)
      }
    }
    clouds.push(cloud.done(scene,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false,emissive:0x707675})))
  }
  const birds=[]
  for(let i=0;i<32;i++){
    const g=new T.Group(), left=new T.Group(),right=new T.Group()
    for(const wing of [left,right]){
      const b=new Batch()
      const p=[0,0,0],q=[.92,.28,.17],s=[1.6,.02,.56]
      b.face(p,[.86,.25,.5],q,0xfffff4);b.face(p,[0,0,.3],[.86,.25,.5],0xfff9f0)
      b.face(q,[.86,.25,.5],s,0x384a5a)
      b.done(wing,plain)
    }
    left.scale.x=-1;g.add(left,right);scene.add(g);birds.push(g)
  }
  return {obstacles,animate(t,cam){
    waves(t,cam)
    clouds.forEach((o,j)=>o.position.x=Math.sin(t*.008+j)*55)
    birds.forEach((o,j)=>{
      const a=t*.23+j*.26,k=Math.floor(j/8)
      o.position.set([-49,52,157,-236][k]+Math.cos(a)*37,[72,32,123,89][k]+Math.sin(j*2.5)*4+Math.sin(a)*3,[-35,-97,69,-307][k]+Math.sin(a)*37+j%3*3)
      o.rotation.y=-a+Math.PI
      for(const w of o.children)w.rotation.z=Math.max(-.4,Math.sin(t*4+j)*.51)
    })
  }}
}

