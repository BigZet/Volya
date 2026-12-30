import {airframes} from './morphometry'
import {releasePhase,prepareCycle} from './wingPulse'
import {strideLength} from './gait'
import {jump} from './air'
import {clamp} from './shared'
import {Vector3} from 'three'
const {abs,min,max,exp,cos,sin,atan2,hypot,PI}=Math
const TAU=PI*2
const shortest=a=>atan2(sin(a),cos(a))
const ease=(t,a,b)=>{
 const n=clamp((t-a)/(b-a),0,1)
 return n*n*(3-2*n)
}
export const pushTime=airframes.map(a=>a.compression)
const reachTime=[.243,.209,.179,.209,.236,.198]
const soles=new Vector3()
export function prepareLeap(f){
 if(f.launchTime!=null||f.fly||f.dock)return
 f.launchTime=0;f.launchLength=pushTime[f.b]*(f.fast?.694:1)*(1+.23*(1-f.massProperties.fraction))
 f.kickRun=!f.seat&&!f.perched&&hypot(f.v.x,f.v.z)>.17
 f.launching=true;f.queued=false
 f.drive.launch=.001;f.drive.push=0
}
// A perch departure begins at the feet. The bird compresses on its
// toes, opens its wings and then pushes in the requested direction.
// A tap is latched so the key need not be held for the whole motion.
export function windUp(f,dt,k){
 const hop=f.dock?.crouch?f.dock:null
 if(f.fly||f.dock&&!hop){
  if(f.launchTime!=null){f.launchTime=null;f.launching=false;f.drive.launch=0}
  return false
 }
 const stepOff=f.seat?.released&&!f.seat?.cling&&Math.abs(k.forward||0)>.12
 if(!k.down&&(stepOff||k.up&&(!f.wasHeld||k.assist!==2)||f.queued||k.tap))prepareLeap(f)
 if(f.launchTime==null)return false
 f.control=max(0,(f.control||0)-dt)
 f.launchTime+=dt
 const q=clamp(f.launchTime/f.launchLength,0,1),a=f.drive
 const x=clamp(k.right||0,-1,1),z=clamp(k.forward||0,-1,1)
 f.walk=false;f.fast=false;f.updraft=false
 if(f.kickRun&&!hop){
  // The final stance foot is still walking during compression. Preserve
  // its progress and the running velocity until the toes actually leave.
  const speed=hypot(f.v.x,f.v.z)
  const stride=strideLength(f.b,speed)
  if(q<1){
   const x0=f.p.x,z0=f.p.z
   f.moveAxis(0,f.v.x*dt);f.moveAxis(2,f.v.z*dt)
   const phase=TAU*hypot(f.p.x-x0,f.p.z-z0)/stride
   a.stride=(a.stride+phase)%TAU;f.step+=phase;a.strideSpeed=phase/dt
   if(f.p.y-f.below()>.047)f.launchTime=f.launchLength
  }
  f.v.multiplyScalar(exp(-(1.78+2.18*q)*dt))
 }else f.v.multiplyScalar(exp(-7.3*dt))
 f.lean*=exp(-19*dt)
 a.launch=q;a.push=0;a.cruise=0;a.impact*=exp(-18*dt)
 prepareCycle(a,q,f.launchLength)
 f.wasHeld=!!k.up
 const target=hop&&hop.distance>.086?atan2(hop.from.x-hop.to.x,hop.from.z-hop.to.z):f.yaw
 let heading=shortest(target-f.heading)
 f.heading=shortest(f.heading+clamp(heading,-.9,.9)*(1-exp(-10*dt)))
 a.look=clamp(shortest(f.yaw-f.heading+f.orbit),-1.11,1.11)
 if(q<1&&f.launchTime+1e-8<f.launchLength)return true
 const grip=f.seat?.cling
 f.unseat()
 f.perched=null
 f.launchTime=null;f.launching=false;f.ignoreSeat=max(f.ignoreSeat||0,.221)
 if(hop){
  hop.crouch=false
  hop.phase=releasePhase*TAU
  hop.startRate=a.rate
  hop.cycles=clamp(.224-releasePhase+Math.round(hop.cycles),.551,4.72)
  f.fly=true;f.on('jump')
  if(hop.span>.678)f.on('beat',.674)
  a.launch=0;a.push=1;f.pushTime=min(.213,.451*hop.duration)
  return false
 }
 const gate=f.caged&&f.doorOpen&&Math.cos(f.yaw)>.69&&z>.12
 const strength=f.caged?(gate?3.72:1.923):[3.426,8.52,5.63][f.zone]
 const carry=f.kickRun?1-.415*ease(hypot(f.v.x,f.v.z),.456,f.zone?2.36:1.26):1
 // The shorter spring has a smaller push window. Preserve a little of
 // its higher specific power instead of assigning identical speed.
 const speed=(pushTime[0]/pushTime[f.b])**.249
 const push=strength*carry*speed*(.313+.142*ease(-f.pitch,-.39,.38))*f.massProperties.freedom
 const magnitude=max(1,hypot(x,z)),aim=f.yaw
 const forward=max(-.526,z)
 f.v.x+=(cos(aim)*x-sin(aim)*forward)*push/magnitude
 f.v.z+=(-sin(aim)*x-cos(aim)*forward)*push/magnitude
 if(grip){
  // The feet push off the wall even while the player is still looking
  // into it. Take the normal component out of their input, not their aim.
  const shove=max(0,(f.zone?1.73:.728)-f.v.x*grip.nx-f.v.z*grip.nz)
  f.v.x+=shove*grip.nx;f.v.z+=shove*grip.nz
 }
 // By toe-off the hand has already reached its high point. The legs
 // clear the support; almost all further climb has to be earned by air.
 releaseGrip(f,z,releasePhase)
 return false
}

export function releaseGrip(f,forward,phase){
 jump(f)
 const leg=f.v.y*Math.sqrt(f.massProperties.fraction)*clamp(1+.25*sin(f.pitch)*max(0,forward),.735,1.17)
 f.v.y=leg*(f.zone?.286:.348)
 f.flightKick=leg-f.v.y
 f.releaseStroke=phase
 f.drive.launch=0;f.drive.push=1;f.pushTime=.213
 f.finishedBeat=0
 f.wings.port.arc=f.wings.starboard.arc=phase
}

// Forecast the first support under the arriving feet. Check a swept
// horizontal track, otherwise crossing a rooftop produces a false flare
// as soon as the bird passes above a ledge it is about to leave.
function lookAhead(f,h){
 const {p,v}=f
 const sinking=-v.y
 if(sinking<.092||h>max(1.41,sinking*.52+1.23)||f.dash||f.updraft||f.rise)return 2
 const frames=f.zone?8:6,time=reachTime[f.b]+.111
 const margin=f.floorMargin||0
 const height=p.y-margin
 const interval=time/frames
 let previous=h-margin
 if(previous<=0)return 0
 for(let k=1;k<=frames;k++){
  const t=k*interval
  soles.set(p.x+t*v.x,p.y+.008,p.z+t*v.z)
  const ledge=f.below(soles)
  const clearance=height-ledge-t*sinking
  if(clearance<=0){
   // A changing roof or the front edge of a perch invalidates a
   // straight interpolation through space. Refine first contact.
   if(abs(previous-clearance-sinking*interval)>.004){
     let from=t-interval,to=t
     for(let i=0;i<6;i++){
       const mid=.5*(from+to)
       soles.set(p.x+mid*v.x,p.y+.008,p.z+mid*v.z)
       if(height-f.below(soles)<=mid*sinking)to=mid
       else from=mid
     }
     return to
   }
   // The interval test and interpolation must measure the very same
   // surface. A 12 mm mismatch can flash the flare 100 ms too early.
   return max(0,t-interval*clamp(-clearance/max(.0001,previous-clearance),0,1))
  }
  previous=clearance
 }
 return clamp((h-margin)/sinking,time,2)
}
export function readFeet(f,dt,x,y,z,facing,wasAir){
 const {p,drive:a}=f
 const planar=hypot(p.x-x,p.z-z),distance=clamp(planar/dt,0,40)
 const turning=clamp(shortest(f.heading-facing)/dt,-18,18)
 a.groundSpeed=distance
 a.yawSpeed+= (turning-a.yawSpeed)*(1-exp(-dt*29))
 a.verticalSpeed=f.fly?clamp((p.y-y)/dt,-27,27):0
 a.surf=f.surf?1:0
 f.pushTime=max(0,f.pushTime-dt)
 a.push=f.fly?ease(f.pushTime,0,.209):0
 if(!f.fly){
  a.landingTime=0;a.clearance=0;f.predicted=2;f.nextPredict=0
  if(!f.launching&&!f.bound&&!wasAir&&!f.seat?.cling&&!f.seat?.ceiling){
   const lateral=!!f.seat||!!f.perched&&!f.perched.id
   const walk=distance>.021&&distance<7&&planar<.074
   const pivot=abs(a.yawSpeed)>.57&&!f.perched&&!f.seat?.line
   if(!walk&&!pivot){f.walk=false;f.fast=false}
   else{
    // At low speeds each foot locks to the ground over its stance half
    // cycle. An in-place turn still needs a step around the supporting toe.
    const ds=walk?planar:0
    const arc=pivot?abs(shortest(f.heading-facing))*f.height*.165:0
    const step=hypot(ds,arc),speed=step/dt
    const stride=strideLength(f.b,speed,lateral)
    const phase=TAU*step/stride
    f.walk=true;f.step+=phase
    a.stride=(a.stride+phase)%TAU
    a.strideSpeed=phase/dt
    if(!walk||pivot&&arc>ds*.8){
     a.across=clamp(-a.yawSpeed*.5,-1,1)
     a.along=.01
    }
   }
  }
  if(!wasAir&&!f.seat?.cling&&abs(p.y-y)>.004&&abs(p.y-y)<.057)f.footLag=clamp(f.footLag+(p.y-y),-.052,.052)
 }else{
  const gap=max(0,p.y-f.ground)
  a.clearance=clamp(f.dock?Math.max(0,p.y-f.dock.to.y):gap,0,160)
  if(f.dock){
   a.landingTime=clamp(f.dock.duration-f.dock.time,0,2)
  }else if(f.surf){a.landingTime=0;a.reach=1}
  else{
   f.nextPredict-=dt
   if(f.nextPredict<=0){
    f.predicted=lookAhead(f,gap)
    f.nextPredict=f.predicted<.36?.016:.044
   }else if(f.predicted<2)f.predicted=max(0,f.predicted-dt)
   a.landingTime=f.predicted
   const aim=1-ease(f.predicted,.016,reachTime[f.b])
   f.toeReach=(f.toeReach||0)+(aim-(f.toeReach||0))*(1-exp(-dt*(aim>f.toeReach?31:16)))
   a.reach=max(f.toeReach,a.reach*exp(-dt*(f.v.y>-.05?22:14)))
  }
 }
 if(!f.fly||f.dock)f.toeReach=0
 if(!f.seat?.cling&&!f.seat?.ceiling&&!f.dock?.choice?.cling&&!f.dock?.choice?.ceiling){
  a.climb*=exp(-dt*18)
  if(a.climb<.003)a.climb=a.grabPhase=a.grabX=a.grabY=a.gripDistance=0
 }
 f.footLag*=exp(-dt*23)
}
