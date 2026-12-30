import {MathUtils,Vector3} from 'three'
import {land} from './air'
import {localTo} from './airspace'
const {abs,exp,sin,cos,hypot,min,max,atan2}=Math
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
const sample=new Vector3()
const elevation=(p,vy,t)=>p.y+t*(vy-.5*gravity*t)
function belowAt(f,t){
 const {p,v}=f
 return f.below(sample.set(p.x+t*v.x,p.y,p.z+t*v.z))
}
// Integrating horizontal speed for the whole final frame can miss a
// perch by a full toe length. First solve the descending contact.
function touchdown(f,dt){
 const {p,v}=f,vy=v.y
 const y=elevation(p,vy,dt)
 if(y>=p.y)return null
 let floor=belowAt(f,dt)
 const leaving=y>floor+1e-8
 if(leaving){
   // The foot might have crossed a shelf just before leaving its edge.
   if(y>f.ground+1e-8)return null
   floor=f.ground
 }
 const t=clamp((vy+Math.sqrt(max(0,vy*vy+2*gravity*(p.y-floor))))/gravity,0,dt)
 if(abs(belowAt(f,t)-floor)<1e-6)return t
 if(leaving)return null
 // Refine a moving crossing point on sloping terrain.
 let lo=0,hi=dt
 for(let i=0;i<9;i++){
   const m=(lo+hi)*.5
   if(elevation(p,vy,m)>belowAt(f,m))lo=m
   else hi=m
 }
 return hi
}
function sweep(f,dt){
 const v=f.v,prevY=v.y
 const hit=touchdown(f,dt),travel=hit??dt
 v.y-=travel*gravity
 f.moveAxis(0,v.x*travel);f.moveAxis(2,v.z*travel)
 // Cross the vertical sweep's tolerance even on exact frame boundaries.
 f.moveAxis(1,travel*(prevY+v.y)*.5-(hit===null?0:.00002))
 if(f.world.terrain){
  const base=f.world.terrain(f.p.x,f.p.z)
  if(f.p.y<=base&&v.y<=0)land(f,base)
 }
 f.ground=f.below()
 return travel
}
const reachesWater=f=>f.world.waterAt?.(f.p.x,f.p.z)&&f.p.y<=f.world.waterLevel+.063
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
  q.tick=dt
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
 q.air+=dt
 const frac=min(1,q.air/q.span),total=hypot(v.x,v.z)
 a.hopTime=frac;a.look=clamp(arc(f.yaw-f.heading),-1.106,1.106)
 a.path=clamp(atan2(v.y-dt*gravity,max(.3,total))*.21,-.202,.27)
 a.cruise=.05
 a.reach=f.land=f.flare=smoothstep(frac,.63,.981)
 f.speed=total
 sweep(f,dt)
 if(!f.fly){
  afterHop(f)
  v.x*=.232;v.z*=.232;a.path=0;a.reach=0
 }else if(q.air>q.span+.031||k.down||reachesWater(f)){
  // Falling beyond the edge of a shelf opens the wings into a glide.
  afterHop(f);f.stroke=-1;f.glide=.89;f.flare=f.land=0;a.reach=0
 }
 return true
}
// The same jump may stay charged for many seconds. Cache only the
// projection, never the active flight or mutable marker objects.
const previews=new WeakMap()
export function forecast(f,marks){
 const q=f.bound
 if(!q||q.released||q.time<.179||marks.length<2)return 0
 const {x,y,z,span}=launchSpeed(f)
 // A shelf can stop a short jump, a perch may catch the feet, and
 // striking a low ceiling changes the downward arc. Replay the very
 // same small sweeps on a private body with no inputs or effects.
 const dt=max(q.tick||1/120,1/240),step=span/(marks.length-1)
 const saved=previews.get(q)
 const input=[x,y,z,dt,f.p.x,f.p.y,f.p.z,f.cruise,f.ground,f.boxes,f.boxes.length,
   f.rods,f.world.terrain,f.world.waterAt,f.world.waterLevel,f.limits,marks.length]
 if(saved&&input.every((value,i)=>value===saved.input[i])){
   for(let j=0;j<saved.n;j++)marks[j].fromArray(saved.points,j*3)
   return saved.n
 }
 const radius=max(abs(x),abs(z))*(span+.031+dt)+.14
 const peak=f.p.y+f.height+.5*y*y/gravity
 const boxes=localTo(f.boxes,f.p,radius).filter(box=>box[1]<=peak&&
   box[0]<=f.p.x+radius&&box[3]>=f.p.x-radius&&box[2]<=f.p.z+radius&&box[5]>=f.p.z-radius)
 const copy={p:f.p.clone(),v:new Vector3(x,y,z),fly:true,b:f.b,zone:f.zone,
   world:f.world,limits:f.limits,boxes,rods:f.rods,height:f.height,
   ground:f.ground,cruise:f.cruise,brake:f.brake,tuck:0,on(){},moveAxis:f.moveAxis,below:f.below,
   drive:{phase:0,rate:0,impact:0,brake:0},wings:{port:{},starboard:{}}}
 const before=new Vector3()
 let i=0
 for(let t=0;t<span+.031;t+=dt){
   before.copy(copy.p)
   const travel=sweep(copy,dt)
   while(i<marks.length-1&&i*step<t+travel){
     const u=i*step-t
     marks[i].lerpVectors(before,copy.p,u/travel)
     marks[i++].y+=.034+.5*gravity*u*(travel-u)
   }
   if(!copy.fly||reachesWater(copy))break
 }
 marks[i].copy(copy.p)
 marks[i].y+=copy.fly?.034:.014
 const points=saved?.points.length===3*marks.length?saved.points:new Float64Array(3*marks.length)
 for(let j=0;j<=i;j++)marks[j].toArray(points,j*3)
 previews.set(q,{input,n:i+1,points})
 return i+1
}
