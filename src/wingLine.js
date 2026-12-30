import {entryRadius,offsetFor} from './wingRules'
import {halfSpan,heights} from './wingClearance'
import {clamp} from './shared'
const {sin,cos,hypot,exp,min,max,atan2}=Math
const turn=v=>atan2(sin(v),cos(v))
const blend=(a,b,f)=>a+(b-a)*f
// A follower responds to measured motion. Receive time can jitter or several
// frames can arrive together. Estimate velocities on the simulation clock.
export function readLeader(old,x,y,z,yaw,ms,time){
 const q=old||{}
 if(old){
   const dt=(ms-q.ms)*.001
   if(dt<.005)return q
   const gap=hypot(x-q.x,y-q.y,z-q.z)
   if(dt>.38||gap>max(5,dt*39))q.lost=true
   const k=1-exp(-dt*9.6)
   q.vx=blend(q.vx,clamp((x-q.x)/dt,-27,27),k)
   q.vy=blend(q.vy,clamp((y-q.y)/dt,-16,13),k)
   q.vz=blend(q.vz,clamp((z-q.z)/dt,-27,27),k)
   q.omega=blend(q.omega,clamp(turn(yaw-q.a)/dt,-2.6,2.6),k)
 }else{
   q.vx=q.vy=q.vz=q.omega=0;q.age=0
 }
 return Object.assign(q,{x,y,z,a:yaw,ms,time})
}
// The first formation packet arrives before two positions are available.
// Use the transmitted speed and slip, otherwise a nearby pilot appears
// to be stationary and the follower can turn back towards an empty slot.
function prime(q,m){
 if(q.age||!(m?.groundSpeed>.1))return
 const speed=m.groundSpeed
 const drift=clamp((m.windCross||0)+sin(m.slip||0)*(speed+(m.windHead||0)),-.8*speed,.8*speed)
 const forward=Math.sqrt(speed*speed-drift*drift)
 q.vx=drift*cos(q.a)-forward*sin(q.a);q.vz=-forward*cos(q.a)-drift*sin(q.a)
 q.vy=clamp(m.verticalSpeed||0,-16,13)
 q.omega=clamp(m.yawSpeed||0,-2.6,2.6)
}

// A crosswind advects the vortex after emission. Use the core found on
// the previous physics step and trim the position of the inside wrist.
// A different leader passing nearby must not steer this formation.
function trimWake(q,f,slot,dt,scale,edge,mate){
 const w=f.wake
 if(!edge||!w?.active||q.age<.34||mate&&mate.id!==w.leaderId){
   q.slide=(q.slide||0)*exp(-dt*(edge?2.54:12))
   return q.slide
 }
 const core=slot>0?w.pair.rx:w.pair.lx
 const gap=(f.p.x-w.x)*w.cs-(f.p.z-w.z)*w.sn-core
 const wrist=halfSpan[f.b]*(.548*cos(f.lean)+.144)
 const room=.126+.048*min(1,Math.abs(q.omega)+Math.abs(f.drive.windCross||0)*.24)
 const miss=clamp(slot*(wrist+room)-gap,-.38,.38)
 const held=q.slide||0
 q.slide=clamp(held+dt*(3.36*miss-.734*held),-.34,.34)
 return slot*max(-slot*q.side*scale*.43,slot*(q.slide+miss*.87))
}

// Limit a closing lateral speed in the pilot's rotating frame. A short
// packet delay during a reversal must not carry a bird across the line.
function avoidCrossing(q,f,slot,leader){
 const x=f.p.x-q.x,z=f.p.z-q.z,s=sin(q.a),c=cos(q.a)
 const gap=slot*(x*c-z*s)
 const drift=slot*((f.v.x-q.vx)*c-(f.v.z-q.vz)*s-q.omega*(x*s+z*c))
 const room=.113+.237*(halfSpan[leader]+halfSpan[f.b])
 return slot*clamp((room-gap-.172*min(0,drift))*6.67,0,2.1)
}

export function aimWing(q,f,slot,t,dt,input,leader,mate){
 prime(q,mate?.motion)
 let [side,back]=offsetFor(slot)
 const scale=f.zone===2?.84:1
 const wx=f.wind?.x||0,wz=f.wind?.z||0
 const pair=Math.abs(slot)===1&&halfSpan[leader]>0
 // Moving from one wing to the other also crosses the bank vertically.
 // Ease the height demand while the old wingtip is being released.
 const hand=q.hand=blend(q.hand??slot,slot,1-exp(-dt*3.4))
 let level=.068-.131*Math.abs(slot),wander=.116
 if(pair){
   // Project both wings into the bank. The high vortex is above the
   // low wrist of the outside follower, and vice versa on the inside.
   const reach=halfSpan[f.b],tip=halfSpan[leader]
   const turnRoom=.14*min(1,Math.abs(q.omega))
   const speed=hypot(q.vx-wx,q.vz-wz)
   const bank=atan2(-q.omega*speed,f.zone===1?11.8:9.52)
   const lean=clamp(f.lean||0,-.8,.8)
   side=slot*(.991*tip*cos(bank)+.756*reach*cos(lean)+.053+.196*turnRoom)/scale
   // The visible pilot follows an interpolated server timeline. Leave
   // space for its tail even when the last packet is well ahead.
   const lag=mate?.path?.cursor!=null?clamp((q.ms-mate.path.cursor)*.001+t-q.time+.014-1.42*dt,.063,.193):.11
   const forward=max(0,-q.vx*sin(q.a)-q.vz*cos(q.a))
   const safe=.58+.4*(reach+tip)+lag*forward
   back=(clamp(safe,f.zone===1?1.642:1.234,f.zone===1?3.07:2.07)+turnRoom*.414)/scale
   const slide=clamp(-q.vy*(back*scale)/max(5,speed),-.36,.36)
   level=.605*(heights[leader]-heights[f.b])+.64*slide-hand*(.85*tip*sin(bank)+.535*reach*sin(lean))
   wander=.069*(reach+tip)
 }
 q.age+=dt
 const ease=1-exp(-dt*4.67),track=.014+clamp(t-q.time,0,.129)
 q.side=blend(q.side??side,side,ease)
 q.back=blend(q.back??back,back,ease)
 // Release the old wrist during an intentional A/D side change.
 const edge=pair&&q.side*slot>.29&&hand*slot>.67
 const lateral=q.side*scale+trimWake(q,f,slot,dt,scale,edge,mate)
 const a=q.a+q.omega*track,s=sin(a),c=cos(a)
 const offsetX=lateral*c+q.back*s*scale,offsetZ=q.back*c*scale-lateral*s
 const dx=q.x+offsetX+q.vx*track-f.p.x,dz=q.z+offsetZ+q.vz*track-f.p.z
 const dy=q.y+level+wander*sin(t*2.34+hand)+q.vy*track-f.p.y
 // Anticipate both filtered packet velocity and the lag of a physical
 // bank. Rotate only the airspeed, then add the wind translation back.
 const ahead=q.omega*(.174+track),sa=sin(ahead),ca=cos(ahead)
 const avoid=edge&&q.age>.31?avoidCrossing(q,f,slot,leader):0
 const vx=wx+ca*(q.vx-wx)+sa*(q.vz-wz)+q.omega*offsetZ+dx*2.27+avoid*c
 const vz=wz+ca*(q.vz-wz)-sa*(q.vx-wx)-q.omega*offsetX+dz*2.27-avoid*s
 const vy=q.vy+dy*4.344
 const distance=hypot(dx,dy,dz)
 const bearing=hypot(vx-wx,vz-wz)>.62?atan2(wx-vx,wz-vz):q.a
 const aim=q.a+turn(bearing-q.a)*clamp(.56+distance*.141,.61,1)+.326*q.omega
 f.yaw=turn(f.yaw+turn(aim-f.yaw)*(1-exp(-dt*8.08)))
 const pitch=clamp(atan2(vy,max(3,hypot(vx,vz)))*.446,-.464,.46)
 f.pitch=blend(f.pitch,pitch,1-exp(-dt*5.48))
 const manual=input.assist===2
 const fast=!!input.run||hypot(vx,vz)>f.cruise*1.11&&distance>2.68
 input.forward=clamp(hypot(vx,vz)/max(1,f.cruise),.18,1)
 input.right=0;input.run=fast
 const flap=vy>1.64||f.v.y<vy-1.48||dy>.74||hypot(vx,vz)>max(4,f.speed*1.31)&&distance>2.6
 const up=input.up>.08
 if(!manual&&!up)input.up=Number(flap)
 if(!manual)input.assist=0
 input.line={vx,vy,vz,manual,up,side:q.side}
 return distance
}
export function paceWing(f,dt,line){
 if(!f.fly||f.bounce||f.dash||f.rise||f.severelyTired)return
 const v=f.v,k=1-exp(-7.06*dt)
 const speed=(f.zone===1?12.15:7.75)*(f.fast?1.85:1.37)
 const fraction=min(1,speed/max(.001,hypot(line.vx,line.vz)))
 const change=(goal,now,limit)=>now+clamp(k*(goal-now),-limit*dt,limit*dt)
 v.x=change(line.vx*fraction,v.x,speed*2.31)
 v.z=change(line.vz*fraction,v.z,speed*2.31)
 if(!line.up&&!line.manual){
  const climb=f.zone===1?7.27:5.02
  v.y=change(clamp(line.vy,-1.65*climb,climb),v.y,climb*2.52)
 }
 f.speed=hypot(v.x,v.z)
}
export function candidateScore(f,p){
 const dx=p.goal.x-f.p.x,dy=p.goal.y-f.p.y,dz=p.goal.z-f.p.z
 const d=hypot(dx,dy,dz)
 if(d>entryRadius(f.zone))return Infinity
 const dot=((-dx*sin(f.yaw)-dz*cos(f.yaw))*cos(f.pitch)+dy*sin(f.pitch))/max(.002,d)
 if(dot<-.22&&d>4.27)return Infinity
 return d*.42+12.7*(1-dot)
}
