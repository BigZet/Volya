import * as T from 'three'
import {strokeWork} from './wingDynamics'
import {surfaceFlight} from './surfaceFlight'
import {fromGlide,toGlide,supportFactor} from './wingPulse'
import {freeFlight} from './flightPolar'
import {initAir,finishBeat,planforms,rise} from './airSense'
import {clamp,birds,vortex} from './shared'

const {abs,exp,max,min,hypot,atan2,sin,cos,PI}=Math
const {lerp:m,damp,smoothstep:step}=T.MathUtils
const circle=Math.PI*2
// In the cage precise short hops matter; in open sky the same wing loading
// is tuned for a longer glide. Each row is cruise, gravity, vertical drag,
// sustained climb, standing jump, ground stride, lateral response and sink.
const profiles=[
 [2.78,5.86,2.39,1.78,1.24,.742,8.03,.228],
 [12.15,11.8,1.11,7.01,3.84,1.64,4.52,1.04],
 [7.75,9.52,1.49,4.73,2.88,1.24,5.23,.706],
 [1.21,4.04,3.47,.994,.957,.55,12.93,.138]]
export function neutral(f){
 f.room=1
 f.drive={phase:0,rate:0,path:0,look:0,brake:0,impact:0,cruise:0,span:1,reach:0,supportRadius:0,leftRoom:1,rightRoom:1}
 initAir(f)
 f.stroke=-1;f.strokes=0;f.command=0;f.grace=0;f.skim=0;f.surf=f.surfDistance=f.skipRise=0;f.queued=false;f.wasHeld=false
 f.pressTime=0;f.flare=0;f.diveLoad=0;f.pullout=0;f.diveDepth=0;f.bounce=0;f.speed=0;f.cruise=0;f.fast=false
 f.brake=0;f.tuck=0;f.path=0;f.goal=0;f.control=0;f.orbit=0;f.freeAim=0;f.orbitPitch=0
 f.rebound=0;f.touch=0;f.spent=0;f.rush=0;f.slipstream=0;f.draft=0;f.leader="";f.wakeSpeed=0
 f.heading=f.gaze=f.yaw;f.fixation=0;f.walk=false;f.walkPhase=0
 f.bankVelocity=0;f.pivoting=false;f.rollRate=0
 f.launchTime=null;f.pushTime=0;f.step=0;f.toeCheck=0
 f.headMotion=f.lensMotion=f.camDistance=null
 f.liftBody=f.eyeScale=null;f.camBank=f.stepView=f.toeReach=0
 f.launching=false;f.predicted=2;f.nextPredict=0;f.footLag=0
 const a=f.drive
 a.groundSpeed=a.verticalSpeed=a.clearance=0
 a.launch=a.push=a.yawSpeed=a.surf=a.stride=0
 a.landingTime=f.fly?2:0
 a.hopTime=-1;a.invert=0;f.bound=f.turnOver=f.fallingOff=null
 a.climb=a.grabPhase=a.grabX=a.grabY=a.gripDistance=0
 f.figure=null;f.recover=a.twist=a.candle=0
}
export function jump(f,edge=false){
 if(f.fly)return
 const profile=profiles[f.caged?3:f.zone]
 f.fly=true;f.walk=false;f.v.y=max(f.v.y,profile[4]*(edge?.53:1))
 f.drive.reach=f.drive.supportRadius=0
 f.queued=!edge;f.grace=edge?.32:.18;f.flaps=.224;f.glide=edge?.72:0;f.ground=f.below()
 f.on('jump')
}
export function land(f,y){
 if(f.fly)finishBeat(f)
 if(y!=null)f.p.y=y
 if(!f.fly){f.v.y=0;return}
 if(!f.world.waterAt?.(f.p.x,f.p.z)){
   f.drive.impact=clamp(.29+abs(f.v.y)/(f.zone===1?11:f.zone===2?6.5:2.5),.19,1)
   const impact=f.drive.impact
   const velocity=hypot(f.v.x,f.v.z)
   const pole=!!(f.perched||f.dock?.choice?.line)
   const retain=pole?0:min((.486-.321*f.brake)*(1-.19*impact),[2.17,1.988,1.624,1.85,2.1,1.92][f.b]/max(.1,velocity))
   f.v.x*=retain;f.v.z*=retain
   f.touch=pole?0:.098+.097*impact
   f.speed=velocity*retain
   f.on('land',impact)
 }
 f.fly=false;f.land=f.flare=f.glide=f.flaps=f.rise=f.dash=f.rebound=f.v.y=0
 f.skim=f.pullout=f.diveLoad=f.diveDepth=0
 f.wings.port.skirt=f.wings.starboard.skirt=0
 f.wings.port.bankLimit=f.wings.starboard.bankLimit=1
 f.stroke=-1;f.grace=f.updraft=f.overrun=f.buffered=0;f.drive.rate=0;f.queued=false
 f.rollRate=f.bankVelocity=0;f.pivoting=false
 f.pulse=f.nextPulse=f.followPulse=null;f.muscleFill=1
 f.firstPulse=f.releaseStroke=f.flightKick=0;f.sustain=1
}
function beat(f,fast,assist){
 const a=f.drive
 f.entryGlide=f.releaseStroke?0:f.glide
 f.recoveryGlide=null
 f.stroke=f.releaseStroke||0;f.strokes++;f.assisted=assist
 f.firstPulse=f.releaseStroke?f.flightKick:0
 f.releaseStroke=f.flightKick=0
 const trim=f.speed/Math.max(.7,f.cruise)
 const effort=fast?1.16:assist?.773:1
 const fatigue=1-rise(f.energy,.035,.245)
 f.pulse=f.handControl&&!assist?f.nextPulse||{held:0}:null
 f.nextPulse=f.followPulse;f.followPulse=null
 f.baseEffort=clamp(effort*(1+.064*rise(f.lean*f.lean,.12,.32)+.067*rise(a.push,.11,.874))*(1-.117*fatigue),.624,1.3)
 f.effort=f.baseEffort;f.muscleFill=1
 const reach=rise(trim,.48,1.29),muscle=1-.09*rise(a.push,.08,.936)
 f.duration=max(.136,f.airframe.period*(fast?.843:1)*muscle*
   (1+.165*reach+.083*f.brake+.117*fatigue-.048*(1-f.massProperties.fraction)))
 f.period=f.duration
 f.queued=!!f.buffered;f.buffered=0;f.flaps=f.duration*.73
 a.rate=circle/f.duration;a.phase=circle*f.stroke
 f.command=.13
 const work=(fast?.0424:.0218)*(assist?.656:1)*f.wingCost*(1+.127*rise(f.lean*f.lean,.12,.58)+.034*(a.load||0))
 f.strokeCost=f.slip||f.updraft?0:work*(1-.38*f.wake.through)
 f.energy=clamp(f.energy-f.strokeCost*(f.pulse?.545:1),0,1)
 f.on('beat',assist?.58:fast?1:.86)
}
const shortest=x=>atan2(sin(x),cos(x))
export function integrate(f,dt,keys,s){
 const {p,v,zone,drive:a}=f
 const indoor=!zone,small=f.caged
 const [trim,g,,climb,,walkSpeed,turn,sink]=profiles[small?3:zone]
 const b=f.b,properties=f.massProperties
 const stiff=f.airframe.agility*(1+.09*(f.stats?.skills.turn||0))
 const hunger=1-step(f.stats?.food??100,0,25)
 f.wingCost=(1-.12*(f.stats?.skills.wing||0))*(1+.377*hunger)*properties.cost
 f.severelyTired=f.energy<.031||!!f.severelyTired&&f.energy<.156
 if(!f.severelyTired)f.toldExhaustion=false
 if(f.severelyTired&&f.fly&&!f.toldExhaustion){f.on('tired');f.toldExhaustion=true}
 const up=keys.up>.08,down=keys.down>.08
 const x=clamp(keys.right||0,-1,1),z=clamp(keys.forward||0,-1,1)
 const m0=hypot(x,z),move=min(1,m0)
 const forward=z/max(1,m0),side=x/max(1,m0)
 const pressing=z<-.08
 const airBrake=pressing||keys.brake
 const t=f.yaw
 const right=cos(t),left=sin(t)
 const posH=f.ground=f.below(),agl=max(0,p.y-posH)
 f.dash=max(0,f.dash-dt);f.rise=max(0,f.rise-dt);f.slip=max(0,f.slip-dt)
 f.flaps=max(0,f.flaps-dt);f.command=max(0,f.command-dt)
 f.rebound=max(0,f.rebound-dt);f.bounce=max(0,f.bounce-dt)
 f.grace=max(0,f.grace-dt);a.impact*=exp(-13*dt)
 f.control=max(0,f.control-dt);f.draft=max(0,f.draft-dt);f.rush=max(0,f.rush-dt)
 if((up&&!f.wasHeld)||keys.tap&&f.control<=0){f.queued=true;f.control=.077}
 f.wasHeld=up
 f.pressTime=up?f.pressTime+dt:0
 if(down||f.severelyTired&&f.fly&&!f.grace){f.queued=false;f.grace=f.buffered=0}
 if(!f.fly&&!down&&(up&&keys.assist!==2||f.queued))jump(f)
 if(!f.fly&&agl>.012){
  if(!down&&move>.15&&agl>.126)jump(f,true)
  else if(agl>.20){f.fly=true;f.glide=1;f.grace=0}
 }
 f.fast=!!((keys.run||f.rush)&&move>.045&&(f.energy>.089||f.fast&&f.energy>.016)&&(!f.fly||!pressing))
 f.walk=!!(move>.062&&!f.fly)
 // A sidestepping bird looks ahead, while a flying bird points partway
 // into a bank. Never use a reversing velocity to turn the head around.
 const walkingAim=!f.fly&&!f.perched&&!f.seat&&move>.14&&forward>=0?atan2(side,.38+forward)*(.298+.29*Number(f.fast)):0
 let heading=shortest(t-walkingAim-f.heading)
 if(f.fly){
  // The head is free to watch the turn. At flying speed the breastbone
  // has to follow the relative wind, even if the player instantly looks
  // back over a shoulder. Lead the actual course by a fraction of a turn.
  const ax=v.x-f.wind.x,az=v.z-f.wind.z
  const velocity=hypot(ax,az),course=atan2(-ax,-az)
  const relative=velocity/max(.38,f.cruise||trim*birds[b].speed)
  const track=step(relative,pressing?.19:.094,pressing?.55:.447)
  const yaw=shortest(t-course)
  const radial=abs(yaw)>2.94&&abs(f.bankVelocity)>.22?Math.sign(f.bankVelocity)*abs(yaw):yaw
  const lead=clamp(f.bankVelocity/(turn*1.67*stiff),-.276,.276)
  const glance=clamp(radial*.157,-.165,.165)*(.876-.379*abs(side))
  const error=shortest(course+lead+glance-f.heading)
  heading=m(heading,error,track)
 }
 // A planted parrot checks its surroundings before shifting its feet.
 // Break into a pivot only beyond comfortable head travel.
 const stationary=!f.fly&&move<.045&&f.speed<.14
 if(stationary){
  if(abs(heading)>.786)f.pivoting=true
  if(abs(heading)<.044)f.pivoting=false
 }else f.pivoting=false
 const turnRate=(f.fly?turn*1.67:stationary?f.pivoting?10.94:0:16.5)*stiff
 const limit=dt*stiff*(f.fly?9.35:stationary?8.27:11.92)
 const rotate=clamp(heading*(1-exp(-turnRate*dt)),-limit,limit)
 f.heading=shortest(f.heading+rotate)
 const velocity=hypot(v.x,v.z)
 const size=birds[b].speed,load=properties.freedom
 const exit=small&&f.doorOpen&&forward>.13&&abs(p.x)<.61?step(3.5-p.z,0,1.15)*step(cos(t),.67,.921):0
 const scale=m(trim,small?profiles[0][0]:trim,exit)
 properties.scale=profiles[1][0]/scale
 const cruise=scale*size*load
 const speed=velocity/cruise
 f.updraft=false
 let thermal=0
 if(!down){
  for(const spot of (f.thermals||(zone===1?vortex:[]))){
   const rr=spot[3]??3.26,high=spot[4]??9.55
   const offset=hypot(spot[0]-p.x,spot[2]-p.z)
   const height=spot[1]-p.y
   if(offset<rr&&height<high+.45&&height>-high){
    thermal=max(thermal,step(rr-offset,0,rr*.52)*step(height,-high,-high+2.4)*(spot[5]||1))
   }
  }
  if(thermal>.07){f.fly=true;f.updraft=true}
  f.thermal=thermal
 }
 const paceBoost=f.draft>0?clamp(f.wakeSpeed*.986,1.0,1.69):0
 if(!f.fly){
  const stride=[.69,.646,.571,.678,.696,.695][b]
  // A normal walk remains readable at bird scale. Sprinting transitions
  // through short bounds and retains the outdoor top speed.
  const pace=f.inMatch?walkSpeed*size*1.448*(f.fast?1.83:1):
   (f.fast?walkSpeed*size*1.83:min(walkSpeed*size,stride*(indoor?1:1.074)))*(1-.19*abs(side)-.23*max(0,-forward))
  // A fast approach finishes in a short braking run. Only planted
  // toes or a controlled ledge catch arrest all motion immediately.
  f.touch=max(0,f.touch-dt)
  const turning=abs(heading)>.63
  const inertia=(move<.08?(f.touch>0?13.16:21.9):f.fast?8.21:14.77)*stiff
  const balance=1-.33*step(abs(heading),.43,1.972)
  const run=pace*balance
  v.x=damp(v.x,run*(right*side-left*forward),inertia,dt)
  v.z=damp(v.z,run*(-left*side-right*forward),inertia,dt)
  v.y=max(-7.4,v.y-10.1*dt)
  f.brake=f.flare=f.tuck=0
  const lean=side*.071-(turning?.064:.028)*clamp(rotate/dt*.292,-1,1)
  f.lean=damp(f.lean,lean*(.43+.57*min(1,move)),12,dt)
  f.glide=f.feathers=0
  a.rate=0
 }else{
  f.feathers+=dt
  const climbBias=clamp(sin(f.pitch),-.995,.963)
  const assist=keys.assist===1
  const shouldHelp=assist&&forward>.12&&!down&&!up&&!airBrake&&climbBias>-.08&&v.y<(.16+max(0,climbBias))*.31*climb&&!f.grace
  const controlled=assist&&airBrake&&!down&&agl>(zone?1.7:.45)&&v.y<-.265*climb&&speed<.24
  const flapRequested=f.queued||up&&keys.assist!==2
  if(f.stroke<0&&(!f.severelyTired||f.grace>0)&&!down&&!f.bounce&&(flapRequested||shouldHelp||controlled)){
    beat(f,f.fast||!!keys.run&&f.energy>.104,!flapRequested)
  }
  let thrust=0
  if(f.stroke<0)f.glide=damp(f.glide,1,14.5,dt)
  f.sustain=1;f.flapRise=f.flapRun=0
  if(f.stroke>=0){
   const start=f.stroke
   const span=f.stroke+((start===0?f.overrun:0)+dt)/f.duration
   f.stroke=min(1,span)
   f.overrun=max(0,(span-1)*f.duration)
   const end=f.stroke
   // Integrate a continuous, asymmetric downstroke. Upstroke is recovery.
   thrust=strokeWork(f,start,end)
   // A catch out of steady gliding is a lift of the wrist before the
   // power arc. Do not recover to a high elbow after the last stroke:
   // commit once at reversal, so late key events never teleport it.
   if(end>=.674&&f.recoveryGlide==null)
     f.recoveryGlide=Number(f.severelyTired||!(flapRequested||shouldHelp||controlled))
   f.glide=f.entryGlide*fromGlide(end)+(f.recoveryGlide||0)*toGlide(end)
   f.sustain=m(supportFactor(start,end),1,f.glide)
   if(f.pulse){
    // A tap gives a shallow catch. Holding through the downstroke puts
    // extra work into that same beat, never another automatic one.
    const held=f.pulse.held/(planforms[f.b][0]||.264)
    const depth=rise(held,.052,.428)
    const amp=.697+.436*depth
    f.muscleFill=amp
    f.effort=clamp(f.baseEffort*amp,.532,1.3)
    const work=thrust*f.strokeCost*(.171+.47*depth)
    f.energy=clamp(f.energy-work,0,1)
   }
   a.phase=circle*end
   if(end>=.999999){
     f.stroke=-1
     if(!(flapRequested||shouldHelp||controlled))a.rate=0
     else if(f.overrun>0){
       // The next muscle budget belongs to the next physics step, but
       // the wrist has already crossed the seam by the leftover time.
       a.phase=circle*min(.17,f.overrun/f.duration)
       if(f.recoveryGlide)f.glide=fromGlide(a.phase/circle)
     }
   }
  }else f.overrun=0
  f.tuck=damp(f.tuck,down&&forward>.14?1:0,9,dt)
  const check=move<.068&&!down&&!keys.up&&!f.freeAim&&(f.precise||indoor)
  const feather=check?(f.precise?.39:.237)*rise(speed,.14,.72):0
  f.brake=damp(f.brake,airBrake?1:feather,12,dt)
  const clear=zone===1?2.87:zone===2?1.69:small?.324:.613
  // Lift close to a surface reduces the sink rate only on a fast pass.
  // Descend or brake to deliberately set down instead of floating.
  surfaceFlight(f,dt,speed,climb,down||airBrake||climbBias<-.26)
  const approach=step(clear-agl,0,clear)*step(-v.y+.04,.03,.38*climb)*(1-.89*f.skim)
  const nearSurface=step(clear*.56-agl,0,clear*.56)
  f.flare=damp(f.flare,Math.max(approach,f.brake*.67)*(1-.57*f.tuck),13,dt)
  const aim=climbBias*max(0,forward)
  if(f.dash<=0)freeFlight(f,dt,g,cruise,climb,sink,stiff,turn,forward,side,down,pressing,airBrake,thrust,aim,thermal,paceBoost,nearSurface,load,hunger)
 }
 const tired=f.fast&&!f.slip&&!f.updraft
 const saving=f.draft>0?f.wake.through:0
 const recovery=tired?-.115*f.wingCost*(1-.424*saving):!f.fly?.248*(1-.44*hunger):f.updraft?.398:
  f.stroke>=0?-.005:f.glide*(.086*saving-.0024*f.wingCost)
 f.energy=clamp(f.energy+dt*recovery,0,1)
 f.speed=hypot(v.x,v.z);f.cruise=cruise
 a.strideSpeed=(f.fast?29.5:19.6)*stiff*clamp(f.speed/(walkSpeed*size*(f.fast?1.61:1)),.58,1.29)
 if(f.walk&&f.speed>.009){
   a.across=(v.x*cos(f.heading)-v.z*sin(f.heading))/f.speed
   a.along=(-v.x*sin(f.heading)-v.z*cos(f.heading))/f.speed
 }
 a.path=f.fly?atan2(v.y,max(cruise*.542,f.speed))*(.29+.71*step(a.cruise,.17,.71)):0
 a.cruise=f.speed/cruise
 // Gaze stays fixed for a fraction of the turn, then leads the body by a
 // short saccade. A free camera always overrides this tracking behaviour.
 const delta=shortest(f.yaw-f.gaze)
 f.fixation=max(0,f.fixation-dt)
 if(!f.fly||f.freeAim||speed<.25){
   f.gaze=f.yaw;f.fixation=0
 }else{
   const phase=a.phase/circle
   const late=a.rate<1||phase>.407&&phase<.707
   if(abs(delta)>.171&&f.fixation<=0&&(late||abs(delta)>.377)||abs(delta)>.967){
    // Give the neck a world-space fixation. The rig resolves the rapid
    // head motion while banking independently around its own long axis.
    f.gaze=shortest(f.yaw+clamp(heading*.347,-.183,.183))
    f.fixation=.074+.085*(f.period||.248)
   }else if(abs(heading)<.11||abs(delta)<.049)f.gaze=shortest(f.gaze+delta*(1-exp(-9*dt)))
 }
 a.brake=f.brake
 a.look=clamp(shortest(f.gaze-f.heading+f.orbit),-1.01,1.01)
 a.freeAim=!!f.freeAim
 a.span=clamp(1-.368*f.tuck+.076*f.flare,.55,1)
}
