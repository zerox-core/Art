import * as T from 'three'

const {sin,cos,PI}=Math
const tau=PI*2
const set=(p,x,y,z)=>p.set(x,y,z)
export const works=[
  {title:'Flux',name:'流光结',medium:'虹彩玻璃',shape:.84,turn:[-.29,.24,-.29],tone:0,
    path:(t,p)=>set(p,2*sin(2*t)+sin(t),2*cos(2*t)-cos(t),-1.22*sin(3*t))},
  {title:'Fold',name:'折叠场',medium:'琥珀树脂',shape:.94,turn:[.23,-.14,-.65],tone:1,
    path:(t,p)=>set(p,2.32*cos(t),1.89*sin(t),1.45*sin(2*t))},
  {title:'Flora',name:'潮汐花',medium:'珠光陶瓷',shape:.71,turn:[-.51,-.18,.06],tone:2,
    path:(t,p)=>set(p,(2+.79*cos(6*t))*sin(t),(2+.79*cos(6*t))*cos(t),.71*sin(6*t))},
  {title:'Orbit',name:'环形轨迹',medium:'镜面铬',shape:.52,turn:[.29,.19,.63],tone:3,
    path:(t,p)=>set(p,(2.25+.88*cos(5*t))*sin(2*t),(2.25+.88*cos(5*t))*cos(2*t),1.07*sin(5*t))},
  {title:'Wave',name:'浮动频谱',medium:'青碧水晶',shape:.85,turn:[.43,.14,-.3],tone:4,
    path:(t,p)=>set(p,2.13*cos(t),2.13*sin(t),1.22*cos(3*t))}
]
export const palettes=[
  ['极光','#320849','#5323d9','#35cfff','#ccaeff','#fe6da1','#ff551e','#ffce71'],
  ['琥珀','#441014','#951c13','#f63511','#ff7417','#ffbc38','#ffa074','#fff1af'],
  ['冰蓝','#050b3e','#091aa1','#244cfd','#538dff','#86dbff','#d3e8ff','#ada9ff'],
  ['银镜','#01040c','#212430','#a5a5b5','#fdfdff','#888a94','#2c2d36','#fefeee'],
  ['碧玉','#04292b','#004953','#00a18a','#5cebbc','#d3fc7e','#bbffff','#2dccca']
]
class Spine extends T.Curve {
  constructor(path){super();this.path=path;this.arcLengthDivisions=950}
  getPoint(t,p=new T.Vector3()){return this.path(t*tau,p)}
}

function surface(i){
  const {path,shape}=works[i]
  const curve=new Spine(path)
  const N=380,M=92
  const {normals,binormals}=curve.computeFrenetFrames(N,true)
  const g=new T.BufferGeometry(),points=[],coords=[],indices=[],spine=[],axis=[]
  const q=new T.Vector3(),center=new T.Vector3(),unit=new T.Vector3()
  for(let j=0;j<=N;j++){
    const u=j/N,t=tau*u
    curve.getPointAt(u,center)
    const offset=[t*1.5,t*2,t*3,t*.5,t*3.5][i]
    const width=[1.13,1.62,1.35,1,1.57][i]
    const height=[.91,.35,.72,1,.39][i]
    const radius=shape*(1+(.095+.016*i)*sin(t*[3,4,6,5,3][i]+.2))
    for(let k=0;k<=M;k++){
      const a=k/M*tau
      const phi=a+offset
      const r=radius/Math.sqrt((cos(phi)/width)**2+(sin(phi)/height)**2)
      unit.copy(normals[j]).multiplyScalar(cos(a)).addScaledVector(binormals[j],sin(a))
      q.copy(center).addScaledVector(unit,r)
      points.push(q.x,q.y,q.z)
      coords.push(u,k/M)
      spine.push(center.x,center.y,center.z)
      axis.push(unit.x,unit.y,unit.z)
      if(j*k){
        const c=j*(M+1)+k,b=c-(M+1)
        indices.push(c-1,b-1,c,b-1,b,c)
      }
    }
  }
  for(const [attr,arr] of Object.entries({position:points,spine,axis,uv:coords}))g.setAttribute(attr,new T.Float32BufferAttribute(arr,attr==='uv'?2:3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const normal=g.attributes.normal
  function stitch(v,w){
    q.fromBufferAttribute(normal,v).add(unit.fromBufferAttribute(normal,w)).normalize()
    normal.setXYZ(v,q.x,q.y,q.z);normal.setXYZ(w,q.x,q.y,q.z)
  }
  for(let k=0;k<=M;k++)stitch(k,k+N*(M+1))
  for(let j=0;j<=N;j++)stitch(j*(M+1),j*(M+1)+M)
  return g
}

// Bound the animated surface in all orientations, including the largest ripple.
function fit(geometry,{thickness,warp}){
  const {position,spine}=geometry.attributes
  const amount=thickness*(1+.15*warp)
  const p=new T.Vector3(), c=new T.Vector3()
  let radius2=0
  for(let i=0;i<position.count;i++){
    c.fromBufferAttribute(spine,i)
    p.fromBufferAttribute(position,i).sub(c).multiplyScalar(amount).add(c)
    p.z=Math.abs(p.z)+.18*warp
    radius2=Math.max(radius2,p.lengthSq())
  }
  return Math.min(1,3.82/Math.sqrt(radius2))
}

const vertex=`
  attribute vec3 spine,axis;
  varying vec3 pos, norm, shell;
  varying vec2 st;
  uniform float time,thickness,warp;
  void main(){
    float pulse=sin(uv.x*37.6991-time*.82);
    vec3 p=spine+(position-spine)*thickness*(1.+warp*.15*pulse);
    p.z+=warp*.18*cos(uv.x*25.13274+time);
    pos=mat3(modelViewMatrix)*p;
    norm=normalMatrix*normal;
    shell=normalMatrix*axis;
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
// Approximate a grooved optical surface under strip lights.
const fragment=`
  varying vec3 pos,norm,shell;
  varying vec2 st;
  uniform vec3 colors[7];
  uniform float time,light,ridges,frequency;
  vec3 palette(float v){
    float k=clamp(v,0.,1.)*5.999;
    int idx=int(floor(k));
    return mix(colors[idx],colors[idx+1],fract(k));
  }
  float sq(float a){return a*a;}
  float strip(float v,float w){return exp(-sq(v/w));}
  void main(){
    vec3 N=normalize(norm);
    if(N.z<0.)N=-N;
    vec3 V=vec3(0.,0.,1.);
    float u=st.x*frequency;
    float phase=6.2831853*u;
    float fade=1.-smoothstep(.09,.48,fwidth(u));
    vec2 grad=vec2(dFdx(u),dFdy(u));
    vec3 tangent=normalize(vec3(grad,-dot(grad,N.xy)/max(.06,N.z)));
    float rib=sin(phase);
    vec3 B=normalize(N+tangent*.46*rib*ridges*fade);
    float edge=pow(1.-max(.0,N.z),2.);
    vec3 R=reflect(-V,B);
    vec3 S=reflect(-V,N);
    float direction=light+sin(time*.24)*.16;
    mat2 rot=mat2(cos(direction),sin(direction),-sin(direction),cos(direction));
    R.xy=rot*R.xy; S.xy=rot*S.xy;
    vec3 p=pos*.34;
    float y=.48+.25*p.x+.23*p.y+.18*sin(p.y*2.-p.x*.7+time*.17)+.11*S.y-.1*B.z+.08*R.x;
    vec3 base=palette(y);
    float band=.5+.5*sin(9.*S.x+5.*S.y+4.*p.x);
    vec3 c=mix(base,palette(y+.23*band+.13),.23+edge*.5);
    float depth=smoothstep(-.6,.87,p.z);
    c*=.53+.59*depth+.16*N.y;
    c*=.85+.15*(.42*R.y+.5*R.z+.65)+ridges*.12*cos(phase)*fade;
    c*=1.-.45*strip(S.z+.5*S.y+.19,.23);
    float f=R.y-.45*R.x+.24*R.z;
    float glow=strip(f-.6,.25)*.47+strip(R.z+.35,.13)*.28+strip(R.x+.14,.18)*.20;
    c=mix(c,vec3(.99,.95,1.),glow*.75);
    float shine=strip(f-.58,.042)*.65+strip(R.x-.5*R.z+.25,.035)*.38
                +strip(R.z+.37,.023)*.64+strip(f+.79,.073)*.36;
    shine+=strip(S.y-.52*S.x-.62,.068)*.37+strip(S.x-.75,.03)*.24;
    c+=vec3(1.,.94,.92)*shine*(.46+.54*depth);
    c=mix(c,vec3(.13,.045,.19),edge*.52);
    c+=.68*strip(N.z-.13,.082);
    c+=vec3(.12,.21,.29)*strip(shell.z-.25,.094);
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.014;
    gl_FragColor=vec4(c,1.);
  }
`

export function createArt(canvas){
  const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
  const camera=new T.OrthographicCamera(-4,4,4,-4,.1,100)
  camera.position.z=20
  const scene=new T.Scene(), cache=new Map()
  const uniforms={colors:{value:Array.from({length:7},()=>new T.Vector3())}}
  for(const name of ['time','thickness','warp','light','ridges','frequency'])uniforms[name]={value:1}
  const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide})
  const mesh=new T.Mesh(new T.BufferGeometry(),mat)
  scene.add(mesh)
  let prev=-1,fitScale=1
  function size(px){
    if(canvas.width!==px)gl.setSize(px,px,false)
  }
  function draw(index,params,t,rx,ry,rz=0,scale=1){
    const changed=index!==prev
    if(changed){
      if(!cache.has(index))cache.set(index,surface(index))
      mesh.geometry=cache.get(index)
      prev=index
    }
    const {turn}=works[index]
    mesh.rotation.set(turn[0]+rx,turn[1]+ry,turn[2]+rz,'YXZ')
    if(changed||uniforms.thickness.value!==params.thickness||uniforms.warp.value!==params.warp)
      fitScale=fit(mesh.geometry,params)
    mesh.scale.setScalar(scale*fitScale)
    uniforms.time.value=t
    for(const key of ['thickness','light','warp','ridges'])uniforms[key].value=params[key]
    uniforms.frequency.value=[164,122,180,220,124][index]
    uniforms.colors.value.forEach((v,j)=>{
      const code=parseInt(palettes[params.tone][j+1].slice(1),16)
      v.set((code>>16)/255,((code>>8)&255)/255,(code&255)/255)
    })
    gl.render(scene,camera)
  }
  return {size,draw}
}
export function defaults(i){
  return {tone:works[i].tone,ridges:[.77,.85,.27,.12,1][i],thickness:1,light:0,warp:.55,speed:1}
}

