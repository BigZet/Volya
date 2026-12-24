import {entryRadius,offsetFor} from './wingRules'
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
export function aimWing(q,f,slot,t,dt,input){
 const [side,back]=offsetFor(slot)
 const scale=f.zone===2?.84:1
 q.age+=dt
 const ease=1-exp(-dt*4.67),track=.014+clamp(t-q.time,0,.129)
 q.side=blend(q.side??side,side,ease)
 q.back=blend(q.back??back,back,ease)
 // Predict the inside/outside speeds of a bend, then spring towards the
 // moving point. The bird still steers, banks, flaps and collides normally.
 const a=q.a+q.omega*track,s=sin(a),c=cos(a)
 const offsetX=(q.side*c+q.back*s)*scale,offsetZ=(q.back*c-q.side*s)*scale
 const dx=q.x+offsetX+q.vx*track-f.p.x,dz=q.z+offsetZ+q.vz*track-f.p.z
 const dy=q.y+.068-.131*Math.abs(slot)+.116*sin(t*2.34+slot)+q.vy*track-f.p.y
 const vx=q.vx+q.omega*offsetZ+dx*2.27,vz=q.vz-q.omega*offsetX+dz*2.27
 const vy=q.vy+dy*2.46
 const distance=hypot(dx,dy,dz)
 const bearing=hypot(vx,vz)>.62?atan2(-vx,-vz):q.a
 const aim=q.a+turn(bearing-q.a)*clamp(.56+distance*.141,.61,1)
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
