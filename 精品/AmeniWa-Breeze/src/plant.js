// Leaf coordinates are calibrated against the 2560 x 1440 photographic plate.
// Each midrib begins at the petiole, passes through a slope change and ends at a drip point.
const leafData=[
 [[636,374,541,401,465,450],[378,465,487,366,614,324,677,328,645,389,517,429,458,465]],
 [[731,394,611,466,525,550],[509,562,553,403,663,377,709,354,788,380,795,460,701,543,666,531,669,488]],
 [[997,334,1002,473,980,573],[787,501,856,365,845,299,1087,274,1197,375,1157,518,1083,490,1040,487,984,592,955,537,952,434]],
 [[693,595,610,695,583,798],[555,723,593,617,709,545,704,637,681,701,660,675,595,812,569,802]],
 [[790,529,792,602,801,678],[716,590,741,511,875,491,950,599,929,687,870,627,824,602,805,696,773,685,760,603]],
 [[1351,135,1348,240,1376,335],[1160,187,1287,104,1408,106,1472,158,1464,254,1391,226,1384,345,1358,343,1313,220,1196,363,1170,329,1220,209]],
 [[1603,273,1604,398,1628,511],[1447,445,1485,259,1664,228,1722,264,1724,302,1793,381,1750,378,1711,499,1636,526,1577,510,1554,374,1471,461]],
 [[1757,280,1888,338,1984,429],[1724,277,1799,247,1897,286,1995,406,1995,450,1828,369,1817,402,1747,304,1725,301]],
 [[1590,571,1560,667,1526,739],[1394,566,1544,516,1674,536,1732,599,1686,624,1689,737,1655,732,1610,671,1525,752,1436,698]],
 [[1902,581,1988,672,2042,801],[1801,613,1861,573,1992,524,2015,542,1984,576,2093,651,2029,670,2056,818,1985,791,1881,725,1853,711,1846,627]],
 [[1867,723,1966,822,2015,964],[1718,815,1752,716,1846,702,1881,726,1971,782,2079,848,2057,903,2019,982,1968,939,1902,851,1875,870,1821,922,1804,857,1806,789]]
]
export const leaves=leafData.map(([path,outline],id)=>{
  const [x,y,h,k,ex,ey]=path, xs=[],ys=[]
  for(let j=0;j<outline.length;j+=2){xs.push(outline[j]);ys.push(outline[j+1])}
  return {x,y,h,k,ex,ey,id,outline,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),
    len:Math.hypot(ex-x,ey-y),bend:0,v:0,twist:0,w:0,last:-10}
})
export const moss={x:1253,y:1054,press:0,v:0,held:false,atX:1260,atY:1035}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const smooth=v=>(v=clamp(v,0,1),v*v*(3-2*v))
export const air={start:-10,dir:1,force:0,flex:0,velocity:0}
export function gust(t,dir=1){
  air.start=t
  air.dir=dir
}
function pulse(s){
  return s<0||s>2.7?0:Math.sin(5.3*s)*Math.exp(-1.75*s)*1.58
}
// A common displacement field keeps petioles, leaf meshes and droplets together.
export const lens={x:0,y:0}
export function canopy(x,y,p){
  const arm=smooth((860-y)/740)
  const depth=arm*195+Math.sin((x-1020)*.006)*arm*72
  p.x=x+depth*lens.x+arm*air.flex*51
  p.y=y+depth*lens.y+(x-1240)*arm*air.flex*.031
  return p
}
export function ground(x){
  const r=(x-moss.x)/478
  return Math.abs(r)<1?1074-308*Math.sqrt(1-r*r):1322
}
export function surface(x,y){
  const d=Math.hypot((x-moss.x)/483,(y-moss.y)/310)
  return d<1&&y<1328
}
export function blade(l,x,y,out={}){
  const u=x-l.x,v=y-l.y,q=Math.hypot(u,v)/l.len
  const weight=clamp(q,0,1.2)
  const depth=Math.sin(weight*2.6)*11+v*.29+u*.08
  const a=l.bend*weight,b=l.twist*weight
  const y1=v*Math.cos(a)-depth*Math.sin(a)
  const z=v*Math.sin(a)+depth*Math.cos(a)
  canopy(l.x+u*Math.cos(b)-y1*Math.sin(b),l.y+y1*Math.cos(b)+u*Math.sin(b),out)
  out.x+=z*lens.x
  out.y+=z*lens.y
  out.z=z
  return out
}
export function rib(l,q){
  const u=1-q
  return blade(l,l.x*u*u+2*l.h*u*q+l.ex*q*q,l.y*u*u+2*l.k*u*q+l.ey*q*q)
}
export function tick(t,dt,strength){
  const phase=t-air.start
  air.force=pulse(phase)*air.dir
  air.velocity+=dt*(64*(air.force*strength-air.flex)-8.4*air.velocity)
  air.flex+=dt*air.velocity
  for(const l of leaves){
    const delay=(.5+air.dir*(l.x-1240)/1750)*.38
    l.wind=pulse(phase-delay)*air.dir*strength
    const rest=(Math.sin(t*.93+l.id*.27)*.028+Math.sin(t*1.83+l.id)*.012)*strength+.23*l.wind
    const k=260+52*Math.cos(l.id)
    l.v+=dt*((rest-l.bend)*k-l.v*6.4)
    l.bend=clamp(l.bend+dt*l.v,-.42,.43)
    l.w+=dt*((rest*.38-.21*l.wind-l.twist)*k*.64-l.w*5.1)
    l.twist=clamp(l.twist+dt*l.w,-.18,.18)
  }
  moss.v+=dt*((Number(moss.held)-moss.press)*224-13.2*moss.v)
  moss.press+=moss.v*dt
}

// Build a material ID map once, preserving wet highlights inside each outline.
export function classify(image){
  const w=2560,h=1440
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=h
  const ctx=cv.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0)
  const ref=ctx.getImageData(0,0,w,h).data
  const map=new Uint8Array(w*h)
  for(const l of leaves){
    const {x0,y0,x1,y1,outline}=l
    ctx.clearRect(x0,y0,x1-x0,y1-y0)
    ctx.beginPath()
    for(let j=0;j<outline.length;j+=2)ctx.lineTo(outline[j],outline[j+1])
    ctx.fill()
    const fill=ctx.getImageData(x0,y0,x1-x0,y1-y0).data
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      if(!fill[((y-y0)*(x1-x0)+x-x0)*4+3])continue
      const b=y*w+x, i=b*4
      if(ref[i]>ref[i+1]*1.24+5&&ref[i]>ref[i+2]*1.07+4)map[b]=l.id+1
    }
  }
  // Include the bright pinpoints within the lobes, a few pixels at a time.
  for(let pass=0;pass<4;pass++){
    const prev=map.slice()
    for(const {x0,y0,x1,y1}of leaves)for(let y=y0;y<y1;y++)for(let i=y*w+x0;i<y*w+x1;i++){
      if(!prev[i]&&(pass===0||ref[i*4]>74)){
        map[i]=prev[i-1]||prev[i+1]||prev[i-w]||prev[i+w]
      }
    }
  }
  return map
}
export function pick(map,x,y,tolerance){
  if(x<0||y<0||x>=2560||y>=1440)return
  const p={}
  for(const l of leaves){
    if(x<l.x0-140||x>l.x1+140||y<l.y0-110||y>l.y1+110)continue
    let u=x,v=y
    for(let i=0;i<4;i++){
      blade(l,u,v,p)
      u+=x-p.x;v+=y-p.y
    }
    if(map[Math.round(v)*2560+Math.round(u)]===l.id+1)return l
  }
  canopy(x,y,p)
  x+=x-p.x;y+=y-p.y
  for(let r=0;r<=tolerance;r+=5){
    const n=r===0?1:18
    for(let j=0;j<n;j++){
      const i=Math.round(y+r*Math.sin(j*6.283/n))*2560+Math.round(x+r*Math.cos(j*6.283/n))
      if(map[i])return leaves[map[i]-1]
    }
  }
}
