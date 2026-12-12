import {leaves,ground,rib,air,clamp} from './plant'
const rand=Math.random, tau=Math.PI*2
const mix=(a,b,t)=>a+(b-a)*t
export function rain(cv,audio,view,photo){
 const ctx=cv.getContext('2d')
 const drops=[],splashes=[],mist=[],pool=[]
 let wet=.18,seed=3
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function spawn(l,q=0,r=1.25){
   const d={l,q,r,hold:0,mobile:false,delay:.6+rand()*4,age:0,speed:.09+rand()*.21}
   pool.push(d)
   return d
 }
 for(const l of leaves){
   spawn(l,l.id%3===2||l.id===5?1:.64+.28*random(),5.3+random()*3.2)
   spawn(l,.24+random()*.12,3+random()*2)
 }
 function fall(x,y,r,vx=0,vy=0){
   drops.push({x,y,vx,vy,r})
 }
 function pluck(l,px){
   let released=false
   for(let j=pool.length-1;j>=0;j--){
     const d=pool[j]
     if(d.l===l&&(!released||d.q>.63)){
       const a=rib(l,d.q)
       fall(a.x,a.y,Math.max(6,d.r),clamp((a.x-px)*.29,-48,48),-56)
       pool.splice(j,1)
       released=true
     }
   }
   if(!released){const a=rib(l,1);fall(a.x,a.y,7,0,-50)}
   const a=rib(l,.89)
   for(let i=0;i<3;i++)fall(a.x,a.y,1.35+rand()*1.4,rand()*170-85,rand()*-90)
 }
 function spray(){
   wet=1
   audio.mist()
   for(let i=0;i<395;i++){
     const a=rand(),d=rand()
     mist.push({x:1550+720*a,y:880+d*180,r:.54+rand()*2.4,vx:-315-rand()*625,vy:-205-rand()*465,life:1.1+rand()*1.54,age:rand()*-.65})
   }
   for(const l of leaves){
     if(pool.filter(d=>d.l===l).length<4)spawn(l,.16+rand()*.64,1.8)
     l.v+=.45*rand()
   }
 }
 function simulate(dt,t){
   wet*=Math.exp(-dt*.077)
   for(const l of leaves){
     let n=0,min=2
     for(const d of pool)if(d.l===l){n++;min=Math.min(d.q,min)}
     if(n<3&&min>.39&&rand()<dt*(.66+wet*1.7))spawn(l,.13+rand()*.15)
   }
   for(let i=pool.length-1;i>=0;i--){
     const d=pool[i]
     d.age+=dt
     d.r=Math.min(12,d.r+dt*(.35+.89*wet))
     const tug=Math.abs(d.l.wind)*d.q
     if(tug*d.r>4.1){
       const a=rib(d.l,d.q)
       fall(a.x,a.y,d.r,d.l.wind*141,-22)
       d.l.v+=.26
       pool.splice(i,1)
       continue
     }
     if(tug>.2)d.mobile=true
     if(d.q<1){
       if(d.age>d.delay&&d.r>3.15)d.mobile=true
       if(d.mobile)d.q=Math.min(1,d.q+dt*d.speed*(.5+.16*d.r)*(1+.51*Math.sin(4*t+d.l.id)))
     }else{
       d.hold+=dt
       if(d.r>9.4||d.hold>3.7/(1+wet)){
         const a=rib(d.l,1)
         fall(a.x,a.y+d.r,d.r,d.l.w*8,10)
         d.l.v+=.12;pool.splice(i,1);continue
       }
     }
     for(let k=0;k<i;k++){
       const other=pool[k]
       if(other.l!==d.l||Math.abs(other.q-d.q)*d.l.len>(d.r+other.r)*1.15)continue
       other.q=Math.max(other.q,d.q)
       other.r=Math.cbrt(other.r**3+d.r**3)
       other.mobile=true
       pool.splice(i,1);break
     }
   }
   for(let j=drops.length-1;j>=0;j--){
     const d=drops[j]
     d.vx+=air.force*dt*275/(1+d.r*.32)
     d.x+=d.vx*dt;d.vy+=2200*dt;d.y+=d.vy*dt
     const floor=ground(d.x)
     if(d.y>=floor){
       drops.splice(j,1)
       if(d.r<3)continue
       const stone=floor>1290
       audio.drop(clamp((d.x-1250)/980,-1,1),Math.min(d.r*.073,.76))
       splashes.push({x:d.x,y:floor+7,age:0,stone})
       for(let k=0;k<4;k++)fall(d.x,floor-3,rand()*1.5+.7,rand()*180-90,-100-rand()*98)
     }
   }
   for(let j=splashes.length-1;j>=0;j--)if((splashes[j].age+=dt)>1.4)splashes.splice(j,1)
   for(let j=mist.length-1;j>=0;j--){
     const m=mist[j]
     m.age+=dt
     if(m.age<0)continue
     if(m.age>m.life){mist.splice(j,1);continue}
     m.vx*=Math.exp(-1.38*dt);m.vy+=dt*(203-m.vy*1.18)
     m.x+=dt*(m.vx+air.force*310);m.y+=dt*m.vy
   }
 }

 const bead=document.createElement('canvas')
 bead.width=bead.height=96
 const b=bead.getContext('2d')
 const grad=b.createRadialGradient(53,66,1,48,48,47)
 ;[[0,'#efffffad'],[.26,'#defcff4a'],[.62,'#00040a35'],[.85,'#00040a91'],[1,'#eeffffb0']].forEach(([u,c])=>grad.addColorStop(u,c))
 b.fillStyle=grad;b.beginPath();b.arc(48,48,47,0,tau);b.fill()
 b.fillStyle='#ffffff';b.beginPath();b.ellipse(28,23,12,6,-.61,0,tau);b.fill()
 b.fillStyle='#ecfaffaa';b.beginPath();b.arc(64,77,5,0,tau);b.fill()
 function paint(x,y,r,stretch=1){
    ctx.save()
    ctx.translate(x,y);ctx.scale(1,stretch)
    if(r>4){
      ctx.save()
      ctx.beginPath();ctx.arc(0,0,r*.96,0,tau);ctx.clip()
      ctx.scale(-1,-1)
      ctx.globalAlpha=.60
      ctx.drawImage(photo,x-3*r,y-3*r,6*r,6*r,-r,-r,r*2,r*2)
      ctx.restore()
    }
    ctx.globalAlpha*=.86
    ctx.drawImage(bead,-r,-r,r*2,r*2)
    ctx.restore()
 }
 function draw(){
   const s=cv.width/view.width
   ctx.setTransform(1,0,0,1,0,0)
   ctx.clearRect(0,0,cv.width,cv.height)
   ctx.translate(cv.width/2,cv.height/2)
   ctx.scale(s*view.scale,s*view.scale);ctx.translate(-view.cx,-view.cy)
   for(const d of pool){
     const a=rib(d.l,d.q),end=d.q===1
     paint(a.x,a.y+(end?d.r*.95:0),d.r,end?1.17+d.hold*.08:1)
   }
   for(const d of drops)paint(d.x,d.y,d.r,1+Math.abs(d.vy)*.00074)
   for(const {x,y,age,stone} of splashes){
     ctx.globalAlpha=(1-age/1.4)**2
     if(stone){
       for(let j=0;j<2;j++){
         const r=(age-j*.135)*141
         if(r<=0)continue
         ctx.strokeStyle='#c8e0e990';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(x,y,r,r*.145,0,0,tau);ctx.stroke()
       }
     }else{
       for(let k=0;k<5;k++)paint(x+Math.sin(k*22)*12,y+k*6,2.6-k*.26)
     }
   }
   ctx.fillStyle='#d9f4fa'
   for(const m of mist)if(m.age>0){
      ctx.globalAlpha=.85*Math.sin(Math.PI*m.age/m.life)
      ctx.beginPath();ctx.arc(m.x,m.y,m.r,0,tau);ctx.fill()
   }
   ctx.globalAlpha=1
 }
 function resize(){
   cv.width=view.width*Math.min(devicePixelRatio,2)
   cv.height=view.height*Math.min(devicePixelRatio,2)
 }
 resize()
 return {spray,pluck,simulate,resize,draw,get wet(){return wet}}
}

