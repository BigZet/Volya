// Contacts are expressed in the body's frame, not the road frame. A long
// bus leans around the suspension, so even a small roll moves the roof by
// several centimetres. The tram instead rotates around the upper walkway.
import {tramFeet} from './nevaTramRoute'
import {seatZ} from './nevaTaxiRules'
import {wheelRise,flipLift} from './nevaSkateRules'
import {rampSlope} from './nevaPlan'
const {abs,min,max,sin,cos,hypot,atan2,sign}=Math
const clip=(v,l=0,h=1)=>max(l,min(h,v))
const ramp=u=>{u=clip(u);return u*u*(3-2*u)}
const rect=(x,z,a,b,soft=.031)=>ramp((a+soft-abs(x))/(2*soft))*ramp((b+soft-abs(z))/(2*soft))
export const walkable=q=>q.kind==='car'||q.kind==='tram'||q.kind==='boat'||q.kind==='bus'
export const taxiBody=q=>q.car===0||q.car===4||q.car===9
export function clampFeet(q,x,z){
 if(q.kind==='tram')return tramFeet(x,z)
 if(q.kind==='seal')return [0,seatZ[0]]
 if(!walkable(q))return [0,0]
 const half=Math.max(.02,q.w*.5-(q.kind==='car'?.193:.156))
 const back=Math.max(.02,q.l*.5-.182)
 const front=q.kind==='car'&&!taxiBody(q)?.584:back
 return [clip(x,-half,half),clip(z,-front,back)]
}
export function stepOnRoof(q,k,cmd,dt,chairs=[]){
 if(!walkable(q))return false
 let a=cmd?.steer||0,b=-(cmd?.gas||0)
 const scale=max(1,hypot(a,b))
 const top=q.kind==='car'?1.414:1.689
 const rate=(a||b)?16.34:23.47
 const gain=1-Math.exp(-rate*dt)
 const vx0=k.u||0,vz0=k.v||0
 let vx=vx0+(top*a/scale-vx0)*gain,vz=vz0+(top*b/scale-vz0)*gain
 if(abs(vx)<.007)vx=0
 if(abs(vz)<.007)vz=0
 if(!vx&&!vz&&!vx0&&!vz0)return false
 let x=k.x+.5*dt*(vx+vx0),z=k.z+.5*dt*(vz+vz0)
 for(const other of chairs){
  if(other===k||other.id!==k.id)continue
  const dx=x-other.x,dz=z-other.z
  const room=hypot(dx,dz)
  if(room>.197||room<.0001)continue
  // Leave the standing passenger in place. A moving bird may walk around
  // another passenger, but cannot push it down the side of the vehicle.
  const along=min(0,(vx*dx+vz*dz)/(room*room))
  vx-=dx*along;vz-=dz*along
  x+=dx*(.197-room)/room;z+=dz*(.197-room)/room
 }
 const [ax,az]=clampFeet(q,x,z)
 k.u=abs(ax-x)>.00001?0:vx;k.v=abs(az-z)>.00001?0:vz
 const moved=k.x!==ax||k.z!==az||k.u!==vx0||k.v!==vz0
 k.x=ax;k.z=az
 return moved
}
// The launch hatch, bus service plates and the strips across the plank
// walkway stand above nominal deck height. Round their edges under a foot.
function offset(q,x,z){
 const a=abs(x),b=abs(z)
 switch(q.kind){
  case'car':{
   const taxi=taxiBody(q)
   const crown=taxi?1.45346-.0033*max(0,.084-z)**2:1.45327-.00294*(z-.341)**2
   return crown-.00351*a*a-(taxi?0:.0013*ramp((a-.508)/.081))
  }
  case'bus':{
   const hatch=rect(x,min(abs(z+3.044),abs(z-3.361)),.604,.866)
   return 3.289-.047*(a/1.176)**38-.0027*(b/5.01)**30+.0091*hatch
  }
  case'tram':{
   let h=3.259-.0036*ramp((b-4.631)/.079)
   for(const at of [-3.914,-1.65,.537,2.684,4.338])h+=.007*rect(x,z-at,.89,.021,.022)
   return h
  }
  case'boat':{
   const cap=rect(x,b-1.361,.304,.278,.043)
   const rail=.0043*ramp(1-abs(x-Math.round(x/(q.w*.099))*q.w*.099)/.025)
   return .0008+rail+cap*(.0243+.0062*rect(a-.241,b-1.361,.026,.221,.028))
  }
  case'seal':return -.00271-.0107*z-.033*z*z
  default:return 0
 }
}
export function contact(q,x=0,z=0,now=0){
 const pitch=q.tilt||0,roll=q.bankAngle||0
 let cx=0,cz=0,px=x,pz=z,py=q.y
 let rx=pitch,rz=roll,bodyPitch=0,bodyRoll=0,gap=0
 let width=q.w*.5,depth=q.l*.5
 if(q.kind==='swing'){
  rx=bodyPitch=q.angle||0
  width=.277;depth=.137
 }else if(q.kind==='deck'||q.kind==='rc'){
  const board=q.kind==='deck',slope=rampSlope(q.x,q.z)
  const length=board?.104:.228
  const plane=atan2(-slope*sin(q.yaw),1)
  const tilt=atan2(slope*cos(q.yaw),hypot(1,slope*sin(q.yaw)))
  const air=clip((q.height||0)/.215)
  const dt=now-q.trickAt
  gap=board?flipLift(q,now):dt>0&&dt<355?.184*sin(Math.PI*dt/355):0
  rx=(q.angle||0)*air+plane*(1-air)
  rz=(board?roll:-.031*(q.lean||0))+tilt*(1-air)
  py+=gap+(board?wheelRise(q):min(.013,length*.39*(hypot(1,slope)-1))*(1-air))
  width=board?.112:.068;depth=board?.319:.083
  bodyPitch=rx;bodyRoll=rz
 }else{
  const roof=q.kind==='bus'?3.289:q.kind==='car'?1.452:q.kind==='tram'?3.249:0
  const y=offset(q,x,z)
  const c=cos(pitch),s=sin(pitch),a=cos(roll),b=sin(roll)
  const ux=q.kind==='tram'?roof*roll:0
  const uz=q.kind==='tram'?-roof*pitch:0
  if(q.kind==='boat'){
   // The launch GLB faces +X. After conversion to the passenger axes its
   // order is roll after pitch, opposite to the street vehicle hulls.
   const vy=y*c-z*s
   px=x*a-vy*b;pz=y*s+z*c
   py+=x*b+vy*a
  }else{
   const vy=x*b+y*a
   px=x*a-y*b+ux;pz=vy*s+z*c+uz
   py+=vy*c-z*s-roof
   cx=ux-roof*b;cz=uz+roof*a*s
  }
  if(q.kind==='seal'){
   width=.129;depth=.163
   rx+=.01+.066*z
  }
 }
 const c=cos(q.yaw),s=sin(q.yaw)
 return {x:q.x+c*px+s*pz,y:py,z:q.z-s*px+c*pz,
  originX:q.x+c*cx+s*cz,originZ:q.z-s*cx+c*cz,
  yaw:q.yaw,pitch:rx,roll:rz,bodyPitch,bodyRoll,gap,width,depth,dx:x,dz:z}
}
export const contactPoint=(q,x,z,t)=>{
 const a=contact(q,x,z,t)
 return [a.x,a.y,a.z]
}
export function velocityOn(q,x,z){
 const c=cos(q.yaw),s=sin(q.yaw)
 const speed=q.speed||0,spin=q.spin??(q.bend||0)*speed
 const slide=(q.slide||0)+z*spin
 const forward=speed+x*spin
 const vx=q.vx??(-s*forward+c*slide)
 const vz=q.vz??(-c*forward-s*slide)
 return {x:vx,y:q.dy||0,z:vz}
}
