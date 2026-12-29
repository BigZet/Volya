import {MathUtils} from 'three'
import {land} from './air'
const {abs,exp,sin,cos,hypot,min,max,atan2,PI}=Math
const {damp,clamp,smoothstep}=MathUtils
const gravity=9.81
const sizes=[1,.94,.845,.967,1.016,.957]
const speeds=[1.11,1.06,1.12,1,1.07,1.119]
const arc=x=>atan2(sin(x),cos(x))
const windup=b=>[.105,.093,.081,.099,.106,.102][b]
export function chargeHop(f){
 if(!f||f.fly||f.bound||f.launching||f.dock||f.seat||f.surf||f.figure||f.inMatch||f.perched?.bar&&f.perched.id==null)return false
 f.bound={time:0,air:0,start:f.p.clone(),released:false}
 f.drive.hopTime=0;f.queued=false
 f.stroke=-1;f.fast=f.walk=false
 return true
}
export function launchSpeed(f,q=f.bound){
 const r=clamp(q.time/.621,0,1),height=(.084+.26*r)*sizes[f.b]*(1-.158*(f.toyWeight||0)),y=Math.sqrt(2*gravity*height)
 const speed=(.839+1.212*r)*speeds[f.b],m=f.caged?.832:1
 const a=q.azimuth??f.yaw
 const x=-sin(a)*speed*m,z=-cos(a)*speed*m
 return {x,y,z,span:2*y/gravity}
}
export function cancelHop(f){
 f.bound=null;f.drive.hopTime=-1;f.drive.launch=0
}
function afterHop(f){
 f.drive.hopTime=-1;f.drive.launch=0;f.bound=null
 f.ignoreSeat=.139
}
export function bounding(f,dt,k){
 const q=f.bound,a=f.drive
 if(!q)return false
 if(k.up||f.seat||f.dock||f.surf||f.dash||f.rise||f.figure){
  afterHop(f);if(k.up)f.queued=true
  return false
 }
 f.ignoreSeat=.101
 const v=f.v
 if(!q.released){
  if(f.fly||Math.abs(f.p.y-f.below())>.026){afterHop(f);return false}
  const x=k.right||0,z=k.forward||0
  if(k.down||q.time<windup(f.b))q.time=min(.67,q.time+dt)
  if(k.run)q.time=max(q.time,.417)
  q.azimuth=f.yaw-(hypot(x,z)>.25?atan2(x,z):0)
  f.heading=arc(f.heading+clamp(arc(q.azimuth-f.heading)*(1-exp(-13*dt)),-9*dt,9*dt))
  f.lean=damp(f.lean,0,17,dt)
  a.launch=smoothstep(q.time,0,windup(f.b))*(.419+.182*smoothstep(q.time,.08,.61))
  a.look=clamp(arc(f.yaw-f.heading),-1.11,1.11);a.push=a.phase=a.rate=a.path=a.reach=0
  a.hopTime=0;a.impact*=exp(-14*dt)
  v.multiplyScalar(exp(-dt*12.369))
  f.breath+=dt*.04;f.speed=f.glide=f.flaps=f.land=f.flare=0
  if(k.down||q.time<windup(f.b))return true
  const impulse=launchSpeed(f,q)
  q.released=true;q.span=impulse.span
  f.fly=true;f.perched=null
  f.energy=max(0,f.energy-.006-.005*q.time)
  v.set(impulse.x,impulse.y,impulse.z)
  f.on('hop',q.time)
  a.launch=0;a.push=1;f.pushTime=.141
 }
 const prevY=v.y
 v.y-=dt*gravity
 q.air+=dt
 const frac=min(1,q.air/q.span),total=hypot(v.x,v.z)
 a.hopTime=frac;a.look=clamp(arc(f.yaw-f.heading),-1.106,1.106)
 a.path=clamp(atan2(v.y,max(.3,total))*.21,-.202,.27)
 a.cruise=.05
 a.reach=f.land=f.flare=smoothstep(frac,.63,.981)
 f.speed=total
 f.moveAxis(0,v.x*dt);f.moveAxis(2,v.z*dt);f.moveAxis(1,dt*(prevY+v.y)*.5)
 if(f.world.terrain){
  const base=f.world.terrain(f.p.x,f.p.z)
  if(f.p.y<=base&&v.y<=0)land(f,base)
 }
 f.ground=f.below()
 if(!f.fly){
  afterHop(f)
  v.x*=.232;v.z*=.232;a.path=0;a.reach=0
 }else if(q.air>q.span+.031||k.down||f.world.waterAt?.(f.p.x,f.p.z)&&f.p.y<=f.world.waterLevel+.063){
  // Falling beyond the edge of a shelf opens the wings into a glide.
  afterHop(f);f.stroke=-1;f.glide=.89;f.flare=f.land=0;a.reach=0
 }
 return true
}
export function forecast(f,marks){
 const q=f.bound
 if(!q||q.released||q.time<.179)return 0
 const {x,y,z,span}=launchSpeed(f)
 let num=0
 const dt=span/(marks.length-1)
 for(let i=0;i<marks.length;i++){
  const t=dt*i,m=marks[i]
  m.set(f.p.x+x*t,f.p.y+y*t-.5*gravity*t*t,f.p.z+z*t)
  m.y+=.034
  const h=f.below(m)
  if(i>1&&h>m.y-.047&&y-gravity*t<0){m.y=h+.014;return i+1}
  num=i+1
 }
 return num
}
