import {localTo} from './airspace'
import {gustAt} from './airshed'
import {clamp} from './shared'
import {wakeState} from './formationAir'
export {wakeFrom} from './formationAir'
const {abs,min,max,hypot,sin,cos,exp}=Math
const fall=(x,low,high)=>{
 const t=clamp((x-low)/(high-low),0,1)
 return 1-t*t*(3-2*t)
}
const still=Object.freeze({x:0,y:0,z:0})
export function initCurrent(f){
 f.ridge=0;f.streamDue=0;f.thermal=0
 f.gustRoll=0;f.chop=0;f.shear=0;f.liftPad=0
 f.wake=wakeState()
}

// Momentum is deflected upwards at windward faces and turbulent on
// the lee side. Keep the cap near the top edge of the obstacle.
export function deflect(f,w){
 const mag=hypot(w.x,w.z)
 if(mag<.45||!f.zone)return 0
 const {x,y,z}=f.p
 const ux=w.x/mag,uz=w.z/mag
 let rise=0,wash=0
 const range=f.zone===1?4.51:3.34
 const roofHeight=range*.863
 const ground=f.world.terrain
 if(ground){
  const high=ground(x+ux*1.86,z+uz*1.86),low=ground(x-ux*1.86,z-uz*1.86)
  const slope=clamp((high-low)/3.72,-.366,.65)
  const crest=fall(y-max(high,low),.12,roofHeight+1.86)
  rise=max(0,slope*crest)
  wash=max(0,-slope*crest)
 }
 for(const b of localTo(f.boxes,f.p,range)){
  const dy=y-b[4]
  if(b[4]-b[1]<1.13||abs(dy)>roofHeight||b[3]-b[0]+b[5]-b[2]<2.23||b.perch)continue
  const dx=clamp(x,b[0],b[3])-x,dz=clamp(z,b[2],b[5])-z
  const dist=hypot(dx,dz)
  let along=(dx*ux+dz*uz)/max(.001,dist)
  // Half a wing beyond the roof edge the wave still carries the bird.
  let on=0
  if(dist<.012&&dy>=-.016){
   const tx=(ux>0?x-b[0]:b[3]-x)/max(.09,abs(ux))
   const tz=(uz>0?z-b[2]:b[5]-z)/max(.09,abs(uz))
   on=fall(min(tx,tz),.01,2.4)
   along=on*.91
  }
  if(dist>range||abs(along)<.1)continue
  const cap=fall(abs(dy-.16),.1,roofHeight)
  const weight=cap*fall(dist,.236,range)*along
  if(weight>0)rise=max(rise,weight*.718)
  else wash=max(wash,-weight*.288)
 }
 return clamp(mag*(rise-wash),-1.42,3.54)
}

export function flowAt(f,dt,s){
 const w=f.wind,a=f.drive,real=f.world.airAt
 let now=f.airTime
 if(now!=null)f.airTime+=dt*1000
 if((now==null&&!real&&!f.wake.active&&f.wake.strength<.0001)||!f.fly||f.dock||f.caged||f.surf){
   w.x=w.y=w.z=0;f.gustRoll=f.shear=f.chop=f.ridge=f.liftPad=0
   return
 }
 const raw=real?real(f.p,now||0,s,f.gust):now==null?still:gustAt(f.zone,f.p,now,s,f.gust)
 f.streamDue-=dt
 if(f.streamDue<=0){
  f.streamDue=.067
  f.ridge=real?0:deflect(f,raw)
 }
 const height=f.zone===1?3.26:2.37,alt=1-fall(f.p.y-f.ground,.128,height)
 const exposed=real?1:f.zone?.37+.63*alt:.596
 // Wind is a velocity of the air mass, independent of effort on the
 // stick. A bird starting on a perch feels it gradually as it clears.
 const exposedWing=.604+.396*clamp(a.leftRoom+a.rightRoom-1,0,1)
 const launch=real?1:.438+.562*min(1,f.airAge/.32)
 const factor=exposed*exposedWing*launch
 const cross=cos(f.heading),side=sin(f.heading)
 const dx=raw.x*factor+f.wake.xWind-w.x,dz=raw.z*factor+f.wake.zWind-w.z
 const dy=(raw.y+f.ridge)*factor+f.wake.dip-w.y
 const k=1-exp(-dt*(8.44-1.25*alt))
 w.x+=k*dx;w.z+=k*dz;w.y+=k*dy
 const roll=dx*cross-dz*side,head=dx*side+dz*cross
 const sweep=(.52+.48*f.glide)*(1-f.tuck*.61)*(1-f.brake*.43)
 const loading=f.massProperties.gust
 const arm=clamp((.075*roll+.0164*(w.x*cross-w.z*side)+.276*f.wake.turn)*loading,-.216,.216)
 f.gustRoll+=(arm*sweep-f.gustRoll)*(1-exp(-dt*12.39))
 f.shear+=(clamp((head*.61+dy*.43)*loading,-1,1)*sweep-f.shear)*(1-exp(-dt*10.15))
 f.chop+=(clamp(hypot(dx,dy,dz)*.854,0,1)-f.chop)*(1-exp(-dt*9.41))
 f.liftPad+=(clamp(f.ridge*.52,-1,1)-f.liftPad)*(1-exp(-dt*5.87))
}

export function readCurrent(f,dt){
 const a=f.drive,w=f.wind
 const flow=f.fly&&!f.dock&&!f.surf
 const thermal=(f.zone===1?6.48:4.37)*(f.thermal||0)
 const k=1-exp(-dt*(flow?12:19))
 a.windHead+=k*((flow?w.x*sin(f.heading)+w.z*cos(f.heading):0)-a.windHead)
 a.windCross+=k*((flow?w.x*cos(f.heading)-w.z*sin(f.heading):0)-a.windCross)
 a.upflow+=k*((flow?w.y+thermal:0)-a.upflow)
}
