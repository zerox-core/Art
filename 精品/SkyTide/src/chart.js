// Coordinates are metres east and south. Heading zero faces north.
export const ports = [
  ['晴帆湾',0,190,48,0],['风车屿',-570,-315,67,-20],['蓝鲸港',-880,435,45,25],
  ['珊瑚泻湖',-220,1080,39,18],['双子岬',675,880,62,-41],
  ['云顶峰',996,-85,114,-34],['月牙礁',345,-900,54,-48]
].map(([name,x,z,y,a])=>({name,x,z,y,a:a*Math.PI/180}))

// Shore radii, plateau height, settlement and rock profile
export const islands=[
  [-102,19,72,66,27,'light'],[144,-19,90,114,99,'falls'],[111,89,48,34,5,''],
  [-215,-112,100,69,63,'peak'],[-321,89,95,100,26,'mill'],[-82,-298,105,72,89,'peak'],
  [183,-373,129,108,60,'town'],[317,156,105,87,32,'town'],
  [-705,-477,115,92,38,'mill'],[-498,-570,98,90,51,'mill'],[-774,-720,155,138,131,'peak'],
  [-406,-856,152,110,89,'falls'],[-939,-361,91,92,16,'town'],
  [-925,206,102,135,30,'town'],[-737,84,85,77,94,'peak'],[-653,366,95,120,18,'light'],
  [-1166,322,86,100,44,'peak'],[-966,589,96,69,22,'mill'],
  [-321,850,136,111,20,'town'],[-383,712,65,78,42,'peak'],[-250,632,60,57,11,''],
  [-32,743,86,62,15,'light'],[75,907,72,89,52,'peak'],[41,1142,95,75,10,''],
  [495,830,93,104,111,'peak'],[717,638,104,90,105,'peak'],[426,494,117,88,36,'mill'],
  [838,925,126,143,32,'light'],[976,570,97,166,57,'town'],[81,409,70,49,12,''],
  [-199,368,78,92,57,'peak'],[814,-255,140,141,172,'falls'],[1070,-360,95,98,108,'peak'],
  [1039,122,115,127,135,'peak'],[585,-123,80,122,59,'light'],[691,228,131,94,48,'town'],
  [537,-782,133,104,18,'town'],[279,-1112,145,80,53,'light'],[20,-926,116,97,109,'peak'],
  [-95,-686,98,109,28,'mill'],[850,-988,143,102,126,'peak'],[-32,-512,51,48,12,'']
].map(([x,z,rx,rz,h,type],id)=>({x,z,rx,rz,h,type,id,seed:id*105.32+2}))

export const arches=[[0,-151,0],[-797,276,0],[598,790,-.72],[239,-975,-.82]]
export const courses=[
  [[0,48,89],[0,48,-27],[0,48,-151],[25,55,-290],[65,67,-422]],
  [[-606,62,-414],[-614,57,-553],[-570,43,-674],[-495,37,-726]],
  [[-833,43,351],[-797,41,276],[-790,38,181],[-874,44,73]],
  [[-187,36,978],[-158,25,858],[-137,20,739],[-92,28,628]],
  [[613,53,807],[547,43,729],[462,39,678],[339,55,630]],
  [[940,114,-169],[959,137,-341],[914,147,-471],[808,114,-541]],
  [[239,51,-975],[113,49,-1025],[-12,66,-1073],[-134,79,-1032]]
]
export const coins=[[-36,80],[-596,-475],[-837,314],[-127,882],[585,696],[852,-67],[344,-1006]]
export function rim(i,a){
  return 1+.058*Math.sin(a*3+i.seed)+.061*Math.sin(a*5+2*i.seed)+.043*Math.cos(a*9-i.seed)+.019*Math.cos(a*17+i.seed)
}
export function contour(i,a,r){
  const u=r*rim(i,a)
  return [i.x+Math.cos(a)*u*i.rx,i.z+Math.sin(a)*u*i.rz]
}
export const levels=[0,.17,.34,.52,.66,.75,.80,.85,.92,1,1.06]
export function height(i,r,a){
  const sharp=i.type==='peak', steep=sharp || i.type==='falls'
  if(r>1.06)return -4
  const rise=i.h*(1+(Math.sin(a*4+i.seed)*.08+Math.cos(a*9)*.042)*Math.min(1,r*2))
  const top=sharp?1-r*.84:r<=.34?1:1-(r-.34)*(steep?.3:.49)
  const values=[0,0,0,0,0,0,.18,.115,.06,0,-4]
  if(r<.75) return top*(r<=.34&&!sharp?i.h:rise)
  const v=[top*rise,Math.min(6,.35*i.h),Math.min(3.2,.27*i.h),1.4,0,-4]
  for(let j=5;j<10;j++)if(r<=levels[j+1])return v[j-5]+(v[j-4]-v[j-5])*(r-levels[j])/(levels[j+1]-levels[j])
  return -4
}
export function land(x,z){
  let h=0
  for(const i of islands){
    const dx=(x-i.x)/i.rx,dz=(z-i.z)/i.rz
    if(Math.abs(dx)>1.25||Math.abs(dz)>1.25)continue
    const a=Math.atan2(dz,dx)
    h=Math.max(h,height(i,Math.hypot(dx,dz)/rim(i,a),a))
  }
  return h
}

