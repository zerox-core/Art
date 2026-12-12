import * as T from 'three'
import {leaves,moss,clamp,classify,blade,air,lens} from './plant'
const vertex=`
  varying vec2 ref;
  varying vec3 pt;
  uniform float press;
  uniform vec2 look;
  uniform float flex;
  uniform vec2 contact;
  uniform float part;
  void main(){
    ref=uv;
    vec3 p=position;
    if(part<.5){
      vec2 local=(p.xy-vec2(1253.,1054.))/vec2(483.,315.);
      float hull=1.-smoothstep(.88,1.28,length(local));
      float radius=length(p.xy-contact);
      float dent=exp(-radius*radius/49000.)*press*hull;
      p.z-=dent*56.;
      p.y+=dent*32.+press*hull*16.*(1.-local.y);
      p.x+=hull*press*20.*local.x+(p.x-contact.x)*dent*.19;
      float arm=smoothstep(0.,1.,(860.-ref.y)/740.);
      float depth=arm*(195.+sin((ref.x-1020.)*.006)*72.);
      p.xy+=look*(depth+p.z+430.)+vec2(51.,(ref.x-1240.)*.031)*arm*flex;
    }
    pt=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const fragment=`
  uniform sampler2D plate,segments;
  uniform float part,t,wet,bend;
  uniform vec2 lighting;
  uniform vec2 look;
  varying vec2 ref;
  varying vec3 pt;
  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float haze(vec2 p){
    vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
  }
  void main(){
    vec2 uv=ref/vec2(2560.,1440.);
    float id=floor(texture2D(segments,uv).r*255.+.5);
    if(part>.5&&id!=part)discard;
    vec2 c=clamp(uv,.0005,.9995);
    vec2 outer=max(vec2(0.),max(-uv,uv-1.));
    vec2 samplePoint=uv;
    float ext=length(outer);
    if(uv.y<0.||uv.y>1.||uv.x<0.||uv.x>1.){
      samplePoint.x=abs(mod(uv.x-1.,2.)-1.);
      if(uv.y<0.)samplePoint.y=.07*abs(sin(uv.y*5.));
      if(uv.y>1.){
        samplePoint.y=1.-.054*abs(sin(outer.y*12.));
        samplePoint.x+=.022*smoothstep(.0,.053,outer.y)*(haze(uv*vec2(37.,246.)+.12*t)-.5);
      }
    }
    vec3 col=texture2D(plate,samplePoint).rgb;
    if(ext>.0)col=mix(col,vec3(.012,.023,.021),1.-exp(-ext*6.));
    float green=smoothstep(.00,.15,col.g-col.r*.72)*(1.-smoothstep(.05,.21,col.b-col.r));
    float red=smoothstep(.02,.18,col.r-col.g);
    vec2 n=(ref-vec2(1253.,1054.))/vec2(487.,314.);
    float mossMask=1.-smoothstep(.87,1.08,length(n));
    col*=1.+mossMask*dot(n,look)*.84;
    col+=vec3(.11,.10,.08)*red*max(0.,bend+look.x*sin(ref.x*.037+ref.y*.015));
    float depth=1.-max(green*.72,red*.96);
    vec2 q=pt.xy*.001;
    vec2 wind=vec2(t*.022,-t*.014);
    float fog=haze(q*2.36+wind)*.68+haze(q*5.12+wind*1.5)*.32;
    float angle=.5+.5*sin(t*.42+pt.x*.004+pt.y*.006);
    col*=1.+.025*angle+red*(.045+bend*.34)+wet*(green*.06+red*.045);
    col+=vec3(.032,.055,.044)*depth*fog*(1.-c.y);
    float mist=.012+.23*fog+.15*(1.-c.y);
    vec3 morning=mix(col*vec3(1.01,1.13,1.09),vec3(.57,.78,.77),mist*(.21+depth*.71));
    morning+=vec3(.14,.15,.114)*pow(max(.0,1.-c.x),2.)*(.45+fog)*depth;
    morning+=vec3(.07,.026,.0)*red;
    vec3 dusk=col*vec3(1.08,.72,.56)+vec3(.037,.009,.01)*red;
    dusk+=depth*vec3(.29,.092,.032)*pow(1.-c.x,1.8)*(.38+fog)+vec3(.013,.0,.024);
    col=col*(1.-lighting.x-lighting.y)+morning*lighting.x+dusk*lighting.y;
    float detail=smoothstep(.45,.88,min(col.r,col.g))*(.52+wet);
    float glint=pow(max(.0,sin(hash(floor(pt.xy*.16))*6.283+t*1.72)),9.);
    col+=vec3(.115,.127,.126)*detail*glint;
    if(uv.y>1.)col=mix(vec3(.009,.017,.014),col,exp(-outer.y*21.));
    gl_FragColor=vec4(col,1.);
  }
`

function patch(x0,y0,x1,y1,n,m){
  const g=new T.PlaneGeometry(1,1,n,m)
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++){
    const x=x0+(x1-x0)*uv.getX(i),y=y0+(y1-y0)*uv.getY(i)
    uv.setXY(i,x,y)
    position.setXYZ(i,x,y,0)
  }
  return g
}

export function garden(image,canvas){
  const map=classify(image)
  const tex=new T.Texture(image)
  tex.flipY=false;tex.needsUpdate=true
  const ids=new T.DataTexture(map,2560,1440,T.RedFormat)
  ids.needsUpdate=true
  const uniforms={plate:{value:tex},segments:{value:ids},t:{value:0},press:{value:0},
    look:{value:new T.Vector2()},flex:{value:0},
    contact:{value:new T.Vector2()},lighting:{value:new T.Vector2()},wet:{value:0}}
  const gl=new T.WebGLRenderer({canvas,powerPreference:'low-power',alpha:false,antialias:false})
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,-1,1,.1,3000)
  const spare={}
  function add(g,part){
    const m=new T.ShaderMaterial({uniforms:{...uniforms,part:{value:part},bend:{value:0}},
      vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
    const mesh=new T.Mesh(g,m)
    mesh.frustumCulled=false
    scene.add(mesh)
    return mesh
  }
  const bed=add(patch(-4200,-3100,6760,4540,512,368),0)
  // Interpolate nearby background samples behind each movable leaf.
  const backing=document.createElement('canvas')
  backing.width=2560;backing.height=1440
  const ctx=backing.getContext('2d')
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,2560,1440),rgb=pixels.data
  for(let y=90;y<990;y++)for(let x=350;x<2120;x++){
    const i=y*2560+x
    if(!map[i])continue
    let r=0,g=0,b=0,n=0
    for(const step of [-1,1,2560,-2560]){
      for(let d=5;d<225;d+=4){
        const j=i+step*d,k=j*4
        if(j<0||map[j]||map[j+step*3]||rgb[k]>rgb[k+1]+5||rgb[k+1]>98)continue
        const w=1/(d*d+64)
        r+=rgb[k]*w;g+=rgb[k+1]*w;b+=rgb[k+2]*w;n+=w
        break
      }
    }
    rgb[i*4]=n?r/n:15;rgb[i*4+1]=n?g/n:22;rgb[i*4+2]=n?b/n:21
  }
  ctx.putImageData(pixels,0,0)
  const clean=new T.CanvasTexture(backing)
  clean.flipY=false
  bed.material.uniforms.plate={value:clean}
  const base=bed.geometry.attributes
  for(let i=0;i<base.position.count;i++){
    const x=(base.uv.getX(i)-1253)/487,y=(base.uv.getY(i)-1054)/314
    const h=Math.max(0,1-x*x-y*y)
    base.position.setZ(i,-430+275*h/(.52+.48*h))
  }
  for(const l of leaves){
    l.mesh=add(patch(l.x0-4,l.y0-4,l.x1+4,l.y1+4,24,24),l.id+1)
  }
  const view={width:0,height:0,scale:1,cx:1242,cy:720,zoom:1,target:1,tx:1242,ty:720,yaw:0,pitch:0}
  function resize(){
    const w=view.width=innerWidth,h=view.height=innerHeight
    gl.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2550000/(w*h))))
    gl.setSize(w,h,false)
    view.base=Math.min(h/1510,w/1830)
    view.mobile=w/h<.79
  }
  resize()
  function project(screenX,screenY){
    return {x:(screenX-view.width/2)/view.scale+view.cx,y:(screenY-view.height/2)/view.scale+view.cy}
  }
  function render(t,dt,light,wet){
    const k=1-Math.exp(-dt*7.4)
    view.zoom+=(view.target-view.zoom)*k
    lens.x+=(view.yaw-lens.x)*k
    lens.y+=(view.pitch-lens.y)*k
    view.cx+=(view.tx-260*lens.x-view.cx)*k
    view.cy+=(view.ty-172*lens.y-view.cy)*k
    uniforms.look.value.set(lens.x,lens.y)
    uniforms.flex.value=air.flex
    view.scale=view.base*view.zoom
    const w=view.width/view.scale/2,h=view.height/view.scale/2
    cam.position.set(view.cx,view.cy,1300)
    Object.assign(cam,{left:-w,right:w,top:-h,bottom:h})
    cam.updateProjectionMatrix()
    uniforms.t.value=t;uniforms.wet.value=wet
    uniforms.lighting.value.set(light[1],light[2])
    uniforms.press.value=moss.press
    uniforms.contact.value.set(moss.atX,moss.atY)
    for(const l of leaves){
      const {position,uv}=l.mesh.geometry.attributes
      for(let i=0;i<position.count;i++){
        blade(l,uv.getX(i),uv.getY(i),spare)
        position.setXYZ(i,spare.x,spare.y,spare.z)
      }
      position.needsUpdate=true
      l.mesh.material.uniforms.bend.value=l.bend
    }
    gl.render(scene,cam)
  }
  return {map,view,project,render,resize}
}

