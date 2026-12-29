// A rider has two simultaneous velocities. The feet solve in the passenger
// frame and use only the speed relative to the deck. A takeoff inherits the
// actual velocity at the feet, including the motion of the body around a bend.
import * as T from 'three'
import {prepareCycle} from './wingPulse'
import {strideLength} from './gait'
import {clampFeet,contact,velocityOn,walkable} from './nevaFooting'
const {abs,min,max,sin,cos,hypot,atan2,PI}=Math
const TAU=2*PI
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const ease=x=>{x=clip(x);return x*x*(3-2*x)}
const damp=T.MathUtils.damp
const wrap=x=>atan2(sin(x),cos(x))
const clearances=[.184,.134,.119,.168,.184,.146]
const loads=[.139,.103,.089,.123,.131,.108]
const lengths=[.318,.26,.204,.289,.31,.292]
const vec=()=>new T.Vector3()
const clipLength=(x,z,maxLen)=>min(1,maxLen/max(.001,hypot(x,z)))

function displacement(from,vel,q,seat,spot,b,instant){
 const floor=spot.y
 const x=from.x-spot.x,y=from.y-floor,z=from.z-spot.z
 const d=hypot(x,z),below=y<-.062
 const carried=velocityOn(q,seat.x,seat.z)
 const vy=vel.y-carried.y
 const low=below?min(1,-y/2.861):0
 const direct=instant||d<.102&&y>-.081&&y<.009&&vy<-.24
 const incoming=abs(vy)
 const duration=direct?0:clip(.174+.059*d+.036*max(0,y)+.106*max(0,-y)+.063*low,.208,.931)
 const dx=(vel.x-carried.x)*duration,dz=(vel.z-carried.z)*duration
 const align=clipLength(dx,dz,max(1.62,abs(q.speed)*duration+1.141))
 const dy=clip(vy*duration,-max(.064,y*1.66),min(.957,.237+.52*d))
 const rise=below?.246+.453*low:y>.71?.057:.116+.141*clip(d*.43)
 const shock=clip(.283+incoming*.079+.043*d,.28,.97)
 // A bird boarding from the kerb must clear the side before moving
 // inboard. The horizontal approach starts later on a tall bus.
 const delay=below?.237+.214*low:0
 const safe=clearances[b]||.163
 const edge=below&&walkable(q)
 const right=x*cos(q.yaw)-z*sin(q.yaw)+seat.x
 const back=z*cos(q.yaw)+x*sin(q.yaw)+seat.z
 let wingX=0,wingZ=0
 if(edge){
  const u=q.w*.5+safe-abs(right),v=q.l*.5+safe-abs(back)
  if(u>0&&v>0){
   const push=min(1.813,min(u,v)+.116)
   if(u<v)wingX=(right>=0?1:-1)*push
   else wingZ=(back>=0?1:-1)*push
  }
 }
 return {x,y,z,dx:dx*align,dz:dz*align,dy,rise,delay,wingX,wingZ,shock,duration,below}
}
function towardDeck(p,surface,entry,q,t){
 const {x,y,z,dx,dy,dz,rise,delay,wingX,wingZ}=entry
 const c=cos(q.yaw),s=sin(q.yaw)
 const arm=t*(1-t)*(1-t)
 const outside=1-ease((t-delay)/(1-delay))
 const push=delay?ease(t/.199)*(1-ease((t-delay)/.375)):0
 const up=1-ease(t*(delay?1.622:1))
 const h=16*t*t*(1-t)*(1-t)
 p.set(
  surface.x+x*outside+dx*arm+(wingX*c+wingZ*s)*push,
  surface.y+y*up+dy*arm*(delay?max(0,1-2*t):1)+h*rise,
  surface.z+z*outside+dz*arm+(wingZ*c-wingX*s)*push
 )
}

export class Passenger{
 constructor(q,seat,bird,from,velocity,heading,now,touch=false,remote=false){
  this.id=q.id;this.b=bird;this.since=seat.since
  this.at=now;this.x=seat.x;this.z=seat.z;this.seatX=seat.x;this.seatZ=seat.z
  const p=this.surface=contact(q,this.x,this.z,now)
  this.entry=displacement(from,velocity,q,seat,p,bird,touch)
  this.elapsed=remote?clip((now-seat.since)*.001,0,1.1):0
  if(remote&&from.distanceToSquared(p)>16||this.elapsed>.791)this.entry.duration=0
  this.p=from.clone();this.root=vec().copy(p);this.velocity=vec().copy(velocity)
  this.platformV=vec().copy(velocityOn(q,this.x,this.z))
  this.relative=vec();this.lastMotion=vec().copy(this.platformV)
  this.accel=vec();this.world=vec();this.point=vec()
  this.heading=heading;this.face=0;this.pivot=0;this.stride=0
  this.entryTurn=wrap(heading-q.yaw)
  this.fly=this.entry.duration>this.elapsed
  this.walk=this.fast=this.contactThisFrame=false
  this.age=remote&&this.elapsed>.282?1:0
  this.platform={id:q.id,x:p.originX,z:p.originZ,yaw:q.yaw,pitch:0,roll:0,lateral:0,forward:0,compression:0}
  this.load=0;this.launch=false;this.lastYaw=q.yaw
  this.localDistance=0;this.phase=1.755
  this.prevImpact=0;this.arrived=false;this.jolt=0
 }
 get duration(){return this.entry.duration}
 get progress(){return this.duration?clip(this.elapsed/this.duration):1}
 spring(){
  if(!this.launch&&!this.fly){this.load=.001;this.launch=true;return true}
  return false
 }
 advance(q,k,dt,now,lastPacket){
  dt=clip(dt,.0005,.119)
  const prevX=this.x,prevZ=this.z
  if(walkable(q)){
   const age=clip((now-lastPacket)*.001,0,.137)
   const vx=k.u||0,vz=k.v||0
   const aim=clampFeet(q,k.x+age*vx,k.z+age*vz)
   const stride=k.ctrl?.gas||k.ctrl?.steer
   const frequency=stride?22.126:18.613
   // Extrapolate only within the last command interval, then coast to
   // the acknowledged seat. Do not dead-reckon through a packet stall.
   const glide=clip(1-age*4.4)
   const x=damp(prevX+vx*dt*glide,aim[0],frequency,dt)
   const z=damp(prevZ+vz*dt*glide,aim[1],frequency,dt)
   const [u,v]=clampFeet(q,x,z)
   const limit=clipLength(u-prevX,v-prevZ,(this.fly?4.08:2.074)*dt)
   this.x=Math.abs(u-aim[0])<.00014&&abs(vx)<.008?aim[0]:prevX+(u-prevX)*limit
   this.z=Math.abs(v-aim[1])<.00014&&abs(vz)<.008?aim[1]:prevZ+(v-prevZ)*limit
  }else if(q.kind==='seal'){
   // An occupied front saddle can be reassigned to the second bird
   // while the first one is still approaching.
   const h=ease(this.progress)
   this.z=this.seatZ+(k.z-this.seatZ)*h
  }else{
   this.x=k.x;this.z=k.z
  }
  const elapsed=clip((now-this.at)*.001,.001,.169)
  const stepT=now>this.at?min(.12,elapsed):dt
  this.at=now
  this.elapsed+=dt
  const p=this.surface=contact(q,this.x,this.z,now)
  this.motion(q,p,dt,stepT,prevX,prevZ,now)
  this.fly=this.progress<1
  this.contactThisFrame=!this.arrived&&!this.fly
  const turn=clip(this.elapsed/max(.171,this.duration))
  this.heading=q.yaw+this.entryTurn*(1-ease(turn))+this.face
  if(this.fly){
   this.world.copy(this.p)
   towardDeck(this.p,p,this.entry,q,this.progress)
   this.velocity.subVectors(this.p,this.world).multiplyScalar(1/dt)
   this.velocity.clampLength(0,39.562)
   this.phase=(this.phase+dt*(this.entry.below?21.34:17.31))%TAU
   this.walk=this.fast=false
  }else{
   if(this.contactThisFrame){this.arrived=true;this.jolt=this.entry.shock}
   this.age+=dt
   this.p.set(p.x,p.y,p.z)
   this.velocity.copy(this.platformV)
   const c=cos(q.yaw),s=sin(q.yaw)
   this.velocity.x+=c*this.relative.x+s*this.relative.z
   this.velocity.z+=c*this.relative.z-s*this.relative.x
   if(this.launch)this.load=clip(this.load+dt/(loads[this.b]||.118))
  }
  this.lastYaw=q.yaw
 }
 motion(q,p,dt,elapsed,prevX,prevZ,now){
  const c=cos(q.yaw),s=sin(q.yaw)
  const dx=this.x-prevX,dz=this.z-prevZ
  const target=velocityOn(q,this.x,this.z)
  const flatX=(p.x-this.root.x-c*dx-s*dz)/elapsed
  const flatZ=(p.z-this.root.z+s*dx-c*dz)/elapsed
  const rise=(p.y-this.root.y)/elapsed
  this.root.set(p.x,p.y,p.z)
  const sampled=elapsed>.003&&hypot(flatX-target.x,flatZ-target.z)<3.7
  const gain=q.kind==='seal'?.69:q.kind==='swing'?.116:q.kind==='deck'?.575:.266
  const veh=this.platformV
  const next=this.world.set(target.x,target.y,target.z)
  if(sampled){
   next.x+=gain*(flatX-next.x);next.z+=gain*(flatZ-next.z)
  }
  if(isFinite(rise)&&abs(rise-next.y)<3.89&&q.kind!=='swing'&&q.kind!=='deck'&&q.kind!=='rc'){
   next.y+=(rise-next.y)*.87
  }
  this.lastMotion.copy(veh)
  if(q.kind==='swing'&&abs(q.rate)>1.4)veh.copy(next)
  else veh.lerp(next,1-Math.exp(-24.4*dt))
  this.world.subVectors(veh,this.lastMotion).multiplyScalar(1/max(.005,dt))
  this.world.clampLength(0,26.171)
  this.accel.lerp(this.world,1-Math.exp(-10.22*dt))
  const a=this.accel
  const m=this.platform
  m.x=p.originX;m.z=p.originZ;m.yaw=q.yaw
  m.lateral=clip((c*a.x-s*a.z)*.18,-1,1)
  m.forward=clip((-s*a.x-c*a.z)*.143,-1,1)
  if(q.kind==='seal'||q.kind==='swing')m.forward*=.627
  if(this.prevImpact!==q.bump&&q.bump&&now-q.bump<155){
   this.prevImpact=q.bump;this.jolt=max(this.jolt,clip((q.jolt||2)*.092))
  }
  this.jolt=damp(this.jolt,0,10.744,dt)
  if(q.impact)this.jolt=max(this.jolt,q.impact*.714)
  m.compression=clip(this.jolt+max(0,a.y)*.051+(q.kind==='seal'?(q.ride?.splash||0)*.463:0))
  const pose=walkable(q)&&!this.fly&&!this.launch
  const vx=pose?dx/dt:0,vz=pose?dz/dt:0
  this.relative.lerp(this.point.set(vx,0,vz),1-Math.exp(-23.69*dt))
  const speed=hypot(vx,vz)
  this.speed=speed
  const across=-atan2(this.relative.x,abs(this.relative.z)+.154)
  const turn=across*.706*ease(speed/.893)
  const face=this.face
  this.face+=clip((turn-face)*(1-Math.exp(-8.217*dt)),-dt*4.179,dt*4.179)
  this.pivot=(this.face-face)/dt
  const cosF=cos(this.face),sinF=sin(this.face)
  const arc=(this.face-face)*(lengths[this.b]||.275)*.165
  const measure=hypot(dx,dz,arc)
  this.localDistance=measure
  const side=vx*cosF-vz*sinF,deep=-vx*sinF-vz*cosF
  this.across=speed>.028?side/speed:clip(-this.pivot*.38,-1,1)
  this.along=speed>.028?deep/speed:abs(this.pivot)>.55?.02:1
  this.walk=pose&&measure>.000017&&(speed>.024||abs(this.pivot)>.57)
  this.fast=this.walk&&speed>.991
  const cycle=this.walk?TAU*measure/strideLength(this.b,measure/dt,false):0
  this.stride=(this.stride+cycle)%TAU
  this.rate=cycle/dt
  if(p.bodyPitch||p.bodyRoll){
   m.pitch=m.roll=0
  }else{
   m.pitch=p.pitch*cosF-p.roll*sinF
   m.roll=p.pitch*sinF+p.roll*cosF
  }
 }
 describe(d){
  if(!d)return
  const t=this.progress,air=this.fly,entry=this.entry
  d.perch=false;d.rooftop=!air;d.supportRadius=0
  d.grade=d.rodYaw=d.groundPitch=d.groundRoll=d.lipYaw=0;d.lip=.35
  d.cruise=air?.36*(1-t):0
  d.path=air?clip(atan2(this.velocity.y,max(1.891,hypot(this.velocity.x,this.velocity.z))),-.646,.831):0
  d.groundSpeed=this.walk?this.speed:0
  d.verticalSpeed=air?this.velocity.y:0
  d.clearance=air?max(0,this.p.y-this.surface.y):0
  d.landingTime=air?max(0,entry.duration-this.elapsed):0
  d.impact=air?0:this.jolt
  d.launch=this.load;d.push=0
  d.span=air?.832+.162*sin(t*PI):1
  d.phase=this.phase
  d.brake=air?.737*ease((t-.337)/.581):0
  d.reach=air?1-ease(d.landingTime/.237):0
  d.rate=air?(entry.below?21.34:17.31):0
  if(!air&&this.load>0)prepareCycle(d,this.load,loads[this.b]||.118)
  d.yawSpeed=this.pivot
  d.stride=this.stride
  d.strideSpeed=this.rate
  d.across=this.across;d.along=this.along
  d.landing=d.reach
  d.gliding=air?(entry.below?.113:.463)*(1-t):0
  if(!air)d.platform=this.platform
  else if(d.platform)delete d.platform
 }
 shade(a){
  const shade=a?.shade
  if(!shade)return
  const p=this.surface
  if(this.fly&&this.progress<.418){shade.visible=false;return}
  const gap=max(0,p.gap+this.p.y-p.y)
  if(this.fly&&this.p.y<p.y-.016||p.gap>.021){shade.visible=false;return}
  shade.place(this.p,this.heading,gap,p)
 }
}
