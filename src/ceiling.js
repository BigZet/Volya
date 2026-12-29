import {Vector3,MathUtils} from 'three'
const {abs,atan2,sin,cos,hypot,min,max,exp,PI,round}=Math
const {clamp,smoothstep}=MathUtils
const arc=x=>atan2(sin(x),cos(x))
const stride=[.093,.078,.073,.085,.093,.083]
const bar=.076,rack=2.665,ceiling=2.612
const depth=[2.509,3.795]
export const capOpen=(x,z)=>abs(x)<.419&&z>2.794&&z<3.51
const valid=(f,x,z)=>abs(x)<.792&&z>=depth[0]&&z<=depth[1]&&
 (!f.skylight||!capOpen(x,z))&&!(x<-.529&&z<2.846)&&!(x>.59&&z>3.432)
export const hanging=f=>!!(f?.seat?.ceiling||f?.dock?.choice?.ceiling)
export function ceilingTarget(f,cam,manual=false){
 if(f.zone||!f.caged||hanging(f)||f.dock||f.launching||f.bound||f.figure||f.p.y<1.135)return
 const p=f.p,d=cam?.getWorldDirection(new Vector3())||f.headingVector
 if(d.y<(manual?.61:.846))return
 const t=Math.max(.086,ceiling-p.y-f.height*.73)/Math.max(.18,d.y)
 let best=null,score=Infinity
 for(let i=0;i<5;i++){
  const dx=[0,-1,1,-2,2][i]
  const x=clamp(round((p.x+d.x*t)/bar)+dx,-10,10)*bar,z=clamp(p.z+d.z*t,depth[0],depth[1])
  if(!valid(f,x,z))continue
  const q=new Vector3(x,ceiling-f.height,z),range=q.distanceTo(p)
  if(range>(manual?1.312:f.fly?.797:1.168))continue
  const value=abs(dx)+range
  if(value>=score)continue
  const facing=sin(f.yaw)<-.07?-PI*.5:PI*.5
  const hint=new Vector3(x,rack-.016,z)
  best={ceiling:true,q,facing,distance:range,label:'Вниз головой',hint};score=value
 }
 return best
}
export function attachRoof(f,choice){
 const a=f.drive
 const facing=choice.facing
 f.seat={ceiling:true,facing,time:0,step:null,q:choice.q,label:'Потолок клетки'}
 f.p.copy(choice.q);f.ground=f.p.y
 f.v.set(0,0,0);f.heading=facing
 f.lean=0;f.walk=f.fast=f.fly=false
 a.climb=0;a.reach=1;a.invert=1;a.supportRadius=.005;a.gripDistance=.005
 a.grabPhase=a.grabX=a.grabY=a.rate=a.path=a.cruise=a.impact=0
 f.on('ceiling')
}
export function releaseRoof(f,up=false){
 if(!hanging(f))return
 const a=f.drive
 f.dock=f.seat=f.perched=null
 f.launching=false;f.launchTime=null;f.stroke=-1
 f.ignoreSeat=.576;f.fly=true;f.flaps=0;f.grace=.233;f.glide=.781
 f.v.set(-.164*sin(f.yaw),up?-.33:-.61,-.164*cos(f.yaw))
 f.queued=up;f.fallingOff=up?.274:.326
 f.turnOver=a.invert||0
 a.grabX=a.grabY=a.grabPhase=a.reach=0
 a.supportRadius=0
 f.on('hook','bars')
}
function takeStep(f,s,k){
 const u=k.forward||0,v=k.right||0,mag=hypot(u,v)
 if(mag<.135)return
 const x=cos(f.yaw)*v-sin(f.yaw)*u
 const z=-sin(f.yaw)*v-cos(f.yaw)*u
 const off=abs(x)>.317*mag?Math.sign(x)*bar:0
 const along=abs(z)>.317*mag?Math.sign(z)*stride[f.b]:0
 let dx=clamp(f.p.x+off,-.76,.76)-f.p.x
 let dz=clamp(f.p.z+along,...depth)-f.p.z
 if(!valid(f,f.p.x+dx,f.p.z+dz)){
  if(valid(f,f.p.x+dx,f.p.z))dz=0
  else if(valid(f,f.p.x,f.p.z+dz))dx=0
  else return
 }
 if(hypot(dx,dz)<.008)return
 const a=f.drive
 a.grabX=-sin(s.facing)*dz/stride[f.b]
 a.grabY=-sin(s.facing)*dx/bar
 s.step={fromX:f.p.x,fromZ:f.p.z,dx,dz,time:0,duration:(k.run?.294:.42)*(dx&&dz?1.143:1)}
}
export function roofMotion(f,dt,k){
 const a=f.drive,s=f.seat
 if(f.fallingOff>0&&!s?.ceiling){
   const period=f.fallingOff
   f.fallingOff=max(0,period-dt)
   a.invert=f.turnOver*smoothstep(f.fallingOff,0,.29)
 }else if(!s?.ceiling&&!f.dock?.choice?.ceiling)a.invert=0
 if(!s?.ceiling)return false
 if(k.up||k.down||!valid(f,f.p.x,f.p.z)||f.skylight&&capOpen(f.p.x,f.p.z)){
  releaseRoof(f,!!k.up);return false
 }
 f.p.y=ceiling-f.height
 s.time+=dt
 if(s.time>.137&&!s.step)takeStep(f,s,k)
 const c=s.step
 if(c){
  const before=c.time,u=c.time=min(1,c.time+dt/c.duration)
  const advance=smoothstep(u,.21,.74)
  f.p.x=c.fromX+advance*c.dx;f.p.z=c.fromZ+advance*c.dz
  a.grabPhase=u
  if(before<.23&&u>=.23)f.on('grip','bars')
  if(before<.78&&u>=.78)f.on('hook','bars')
  if(u===1)s.step=null
 }else a.grabX=a.grabY=a.grabPhase=0
 f.v.set(0,0,0);f.ground=f.p.y;f.walk=f.fast=false
 f.speed=f.brake=f.glide=f.lean=f.flare=f.land=f.feathers=f.draft=0
 f.energy=min(1,f.energy+.176*dt)
 a.invert=a.reach=1;a.gripDistance=a.supportRadius=.005;a.climb=0
 a.rate=a.phase=a.brake=a.path=a.impact=a.cruise=0
 a.look=clamp(arc(f.yaw-f.heading+f.orbit),-1.11,1.11)
 return true
}
