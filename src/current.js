import {localTo} from './airspace'
import {gustAt} from './airshed'
import {clamp} from './shared'
const {abs,min,max,hypot,sin,cos,exp}=Math
const fall=(x,low,high)=>{
 const t=clamp((x-low)/(high-low),0,1)
 return 1-t*t*(3-2*t)
}
const featherSpan=[.498,.347,.218,.416,.513,.347]
export function initCurrent(f){
 f.ridge=0;f.streamDue=0;f.thermal=0
 f.gustRoll=0;f.chop=0;f.shear=0;f.liftPad=0
 f.wake={through:0,turn:0,dip:0,wash:0,offset:0}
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

// Approximate the aerodynamics of a pair of finite-core trailing vortices.
// Evaluate the induced vertical airspeed under each of the follower's
// wings. The centre of the trail sinks. Just outboard the air rises.
// This changes trim and the bank, never the player's viewing direction.
function vortex(x,y,tip,core){
 const z1=x-tip,z2=x+tip
 const c=y*y+core*core
 return z1/(c+z1*z1)-z2/(c+z2*z2)
}
export function wakeFrom(f,mate,distance,dt){
 const w=f.wake
 let heave=0,roll=0,gain=0
 if(mate&&mate.motion?.cruise>.22){
  const l=mate.motion,dir=mate.turn
  let lateral=(f.p.x-mate.goal.x)*cos(dir)-(f.p.z-mate.goal.z)*sin(dir)
  let vertical=f.p.y-mate.goal.y
  let fade=distance
  // If the leader has turned, sample its curved path at the distance of
  // the follower. A recent flight arc takes precedence over a tangent.
  const path=mate.path?.points
  if(path?.length>=3){
   let nearest=distance*distance+vertical*vertical+lateral*lateral
   for(let i=path.length-2;i>=0;i--){
    const a=path[i],b=path[i+1]
    if(!(a.pose?.flags&1)||!(b.pose?.flags&1))break
    const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y
    const s=(f.p.x-a.x)*dx+(f.p.y-a.y)*dy+(f.p.z-a.z)*dz
    const u=clamp(s/max(.001,dx*dx+dy*dy+dz*dz),0,1)
    const x=f.p.x-(a.x+u*dx),z=f.p.z-(a.z+u*dz),y=f.p.y-(a.y+u*dy)
    const d=x*x+y*y+z*z
    if(d>=nearest)continue
    nearest=d
    lateral=x*cos(a.pose.turn)-z*sin(a.pose.turn)
    vertical=y;fade=hypot(mate.goal.x-a.x-u*dx,mate.goal.z-a.z-u*dz)
   }
  }
  const span=featherSpan[mate.bird]||.39,arms=featherSpan[f.b]*.516
  const scale=f.zone===1?1:f.zone===2?.86:.33
  const tip=span*(l.span||1)+.063*fade
  const y=vertical+.048*fade
  const core=span*.365+fade*.036
  const impulse=clamp(.746+.186*(l.strokeForce||0)+.136*(l.load||1),.6,1.36)
  const force=span*.472*scale*impulse*fall(fade,.6,13*scale)
  const left=vortex(lateral-arms,y,tip,core)*force
  const right=vortex(lateral+arms,y,tip,core)*force
  heave=clamp((left+right)*.5,-.773,.598)
  roll=clamp((right-left)*.13,-.113,.113)
  gain=clamp(.35+heave,0,1)
 }
 const k=1-exp(-dt*(mate?9.6:6.25))
 w.dip+=k*(heave-w.dip)
 w.turn+=k*(roll-w.turn)
 w.through+=k*(gain-w.through)
}

export function flowAt(f,dt,s){
 const w=f.wind,a=f.drive,real=f.world.airAt
 let now=f.airTime
 if(now!=null)f.airTime+=dt*1000
 if((now==null&&!real)||!f.fly||f.dock||f.caged||f.surf){
   w.x=w.y=w.z=0;f.gustRoll=f.shear=f.chop=f.ridge=f.liftPad=0
   return
 }
 const raw=real?real(f.p,now||0,s,f.gust):gustAt(f.zone,f.p,now,s,f.gust)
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
 const dx=raw.x*factor-w.x,dz=raw.z*factor-w.z
 const dy=(raw.y+f.ridge)*factor+f.wake.dip-w.y
 const k=1-exp(-dt*(8.44-1.25*alt))
 w.x+=k*dx;w.z+=k*dz;w.y+=k*dy
 const roll=dx*cross-dz*side,head=dx*side+dz*cross
 const sweep=(.52+.48*f.glide)*(1-f.tuck*.61)*(1-f.brake*.43)
 const arm=clamp(.075*roll+.0164*(w.x*cross-w.z*side)+f.wake.turn,-.198,.198)
 f.gustRoll+=(arm*sweep-f.gustRoll)*(1-exp(-dt*12.39))
 f.shear+=(clamp(head*.61+dy*.43,-1,1)*sweep-f.shear)*(1-exp(-dt*10.15))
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
