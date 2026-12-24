import * as T from 'three'
import {clamp,birds,vortex} from './shared'

const {abs,exp,max,min,hypot,atan2,sin,cos,sqrt,PI}=Math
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
const duration=[.411,.33,.292,.368,.392,.362]
const agility=[.942,1.065,1.16,.986,.96,1]
const impulse=[1.04,1.0,.975,1,1.13,1.08]
export function neutral(f){
 f.drive={phase:0,rate:0,path:0,look:0,brake:0,impact:0,cruise:0,span:1}
 f.stroke=-1;f.strokes=0;f.command=0;f.grace=0;f.skim=0;f.queued=false;f.wasHeld=false
 f.pressTime=0;f.flare=0;f.bounce=0;f.speed=0;f.cruise=0;f.fast=false
 f.brake=0;f.tuck=0;f.path=0;f.goal=0;f.control=0;f.orbit=0;f.freeAim=0;f.orbitPitch=0
 f.rebound=0;f.touch=0;f.spent=0;f.rush=0;f.slipstream=0;f.draft=0;f.leader="";f.wakeSpeed=0
 f.heading=f.gaze=f.yaw;f.fixation=0;f.walk=false;f.walkPhase=0
}
export function jump(f,edge=false){
 if(f.fly)return
 const profile=profiles[f.caged?3:f.zone]
 f.fly=true;f.walk=false;f.v.y=max(f.v.y,profile[4]*(edge?.53:1))
 f.queued=!edge;f.grace=edge?.32:.18;f.flaps=.224;f.glide=edge?.72:0;f.ground=f.below()
 f.on('jump')
}
export function land(f,y){
 if(y!=null)f.p.y=y
 if(f.fly&&!f.world.waterAt?.(f.p.x,f.p.z)){
   f.drive.impact=clamp(.29+abs(f.v.y)/(f.zone===1?11:f.zone===2?6.5:2.5),.19,1)
   let retain=f.brake>.3?.106:.29
   f.v.x*=retain;f.v.z*=retain;f.on('land')
 }
 f.fly=false;f.land=f.flare=f.glide=f.flaps=f.rise=f.dash=f.rebound=f.v.y=0
 f.stroke=-1;f.grace=f.updraft=0;f.drive.rate=0;f.queued=false
}
function beat(f,fast,assist){
 const a=f.drive
 f.stroke=0;f.strokes++;f.assisted=assist
 f.duration=duration[f.b]*(fast?.855:1)
 f.period=f.duration
 f.queued=false;f.flaps=f.duration*.73
 a.rate=circle/f.duration;a.phase=0
 f.command=.13
 if(!f.slip&&!f.updraft&&!f.draft)f.energy=clamp(f.energy-(fast?.046:.022)*(assist?.72:1)*f.wingCost,0,1)
 f.on('beat',assist?.58:fast?1:.86)
}
const shortest=x=>atan2(sin(x),cos(x))
export function integrate(f,dt,keys,s){
 const {p,v,zone,drive:a}=f
 const indoor=!zone,small=f.caged
 const [trim,g,drag,climb,jumpSpeed,walkSpeed,turn,sink]=profiles[small?3:zone]
 const b=f.b,stiff=agility[b]*(1+.09*(f.stats?.skills.turn||0))
 const hunger=1-step(f.stats?.food??100,0,25)
 f.wingCost=(1-.12*(f.stats?.skills.wing||0))*(1+.377*hunger+.276*(f.cargo||0))
 f.severelyTired=f.energy<.031||f.severelyTired&&f.energy<.156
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
 if(down){f.queued=false;f.grace=0}
 if(!f.fly&&!down&&(up&&keys.assist!==2||f.queued))jump(f)
 if(!f.fly&&agl>.012){
  if(!down&&move>.15&&agl>.126)jump(f,true)
  else if(agl>.20){f.fly=true;f.glide=1;f.grace=0}
 }
 f.fast=!!((keys.run||f.rush)&&move>.045&&(f.energy>.089||f.fast&&f.energy>.016)&&(!f.fly||!pressing))
 f.walk=!!(move>.062&&!f.fly)
 const heading=shortest(t-f.heading)
 const turnRate=(f.fly?turn*1.39:15.42)*stiff
 f.heading=shortest(f.heading+heading*(1-exp(-turnRate*dt)))
 const velocity=hypot(v.x,v.z)
 const size=birds[b].speed,load=clamp(1-(f.cargo||0)*.164,.69,1)
 const cruise=trim*size*load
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
 }
 const paceBoost=f.draft>0?clamp(f.wakeSpeed*.986,1.0,1.69):0
 const accel=f.fast?1.518:1
 let angle,facing
 if(!f.fly){
  let pace=walkSpeed*size*(f.inMatch?1.448:1)*(f.fast?1.83:1)
  v.x=damp(v.x,pace*(right*side-left*forward),22.34,dt)
  v.z=damp(v.z,pace*(-left*side-right*forward),22.34,dt)
  v.y=max(-7.4,v.y-10.1*dt)
  f.brake=f.flare=f.tuck=0
  f.step+=f.walk?dt*(f.fast?25.48:16.76)*stiff:0
  f.lean=damp(f.lean,side*.062,12,dt)
  f.glide=f.feathers=0
  a.rate=0
 }else{
  f.feathers+=dt
  const climbBias=clamp(sin(f.pitch),-.995,.963)
  const assist=keys.assist===1
  const shouldHelp=assist&&forward>.12&&!down&&!up&&!airBrake&&climbBias>-.08&&v.y<(.16+max(0,climbBias))*.31*climb&&!f.grace
  const controlled=keys.assist===1&&airBrake&&!down&&agl>(zone?1.7:.45)&&v.y<-.265*climb&&speed<.24
  const flapRequested=f.queued||up&&keys.assist!==2
  if(f.stroke<0&&(!f.severelyTired||f.grace>0)&&!down&&!f.bounce&&(flapRequested||shouldHelp||controlled)){
    beat(f,f.fast,!flapRequested)
  }
  let thrust=0
  if(f.stroke>=0){
   const start=f.stroke
   f.stroke=min(1,f.stroke+dt/f.duration)
   const end=f.stroke
   // Integrate a continuous, asymmetric downstroke. Upstroke is recovery.
   thrust=step(end,.152,.684)-step(start,.152,.684)
   a.phase=circle*end
   if(end>=.999999){f.stroke=-1;a.rate=0}
  }
  f.glide=damp(f.glide,f.stroke<0?1:0,f.stroke<0?16:27,dt)
  f.tuck=damp(f.tuck,down&&forward>.14?1:0,9,dt)
  f.brake=damp(f.brake,airBrake?1:0,12,dt)
  const clear=zone===1?2.87:zone===2?1.69:small?.324:.613
  const approach=step(clear-agl,0,clear)*step(-v.y+.04,.03,.38*climb)
  const nearSurface=step(clear*.56-agl,0,clear*.56)
  f.flare=damp(f.flare,Math.max(approach,f.brake*.67)*(1-.57*f.tuck),13,dt)
  const relax=move<.08&&!f.fast
  const inputZ=max(0,forward)
  const travel=hypot(inputZ,side)
  const aim=climbBias*inputZ
  const brakeNear=down&&inputZ<.04||airBrake
  const focus=relax&&f.precise&&speed<.71
  let hSpeed=velocity
  if(f.dash<=0){
   facing=atan2(-v.x,-v.z)
   angle=travel>.02?t-atan2(side,inputZ):facing
   if(hSpeed<.004)facing=angle
   const turnDiff=shortest(angle-facing)
   const agility=turn*stiff*(1.12-.42*step(speed,.63,1.81))
   let change=turnDiff*(1-exp(-dt*agility))
   facing+=change
   const bank=clamp((-change/max(dt,.003)*.129+.23*side-.109*heading)*step(speed,.077,.66),-.792,.792)
   f.lean=damp(f.lean,bank,7.83,dt)
   const noseDown=max(0,-aim)
   const liftBack=max(0,aim)
   const diving=max(f.tuck,noseDown)
   const trimSpeed=cruise*(.774+.199*diving)*travel*(1-.63*liftBack)
   // Steering scrubs speed, dives return energy to forward motion.
   if(travel>.02){
    let thrustRate=3.55*(1-.45*step(speed,.27,.93))*(zone===1?.635:1)
    if(hSpeed<trimSpeed)hSpeed=damp(hSpeed,trimSpeed,thrustRate,dt)
    if(f.fast)hSpeed=damp(hSpeed,cruise*accel*travel*(1-.28*liftBack),1.97,dt)
    if(paceBoost>0&&inputZ>.3&&hSpeed<cruise*paceBoost)
      hSpeed=damp(hSpeed,cruise*paceBoost*(1-.24*liftBack)*travel,1.98,dt)
    const powered=cruise*(f.fast?1.48:1.034)*(1-.45*liftBack)*travel
    if(thrust>0&&hSpeed<powered)hSpeed+=thrust*.547*(powered-hSpeed)
    hSpeed+=(-min(0,v.y))*dt*(.291+.44*diving)
    hSpeed-=max(0,v.y)*dt*(.177+.47*liftBack)
    if(hSpeed>cruise*1.019)hSpeed=damp(hSpeed,cruise,down||f.fast?.19:.68,dt)
   }
   const dragAir=travel>.02?.08:zone===1?.129:zone===2?.221:small?1.846:1.33
   let loss=dragAir+.125*abs(change)/dt+.407*liftBack*step(speed,.25,1.19)
   if(brakeNear)loss+=indoor?9.1:6.73
   else if(focus)loss+=indoor?3.3:1.66
   hSpeed*=exp(-dt*loss)
   const maxSpeed=cruise*(1.76+.251*diving+.156*f.draft)
   hSpeed=clamp(hSpeed,0,maxSpeed)
   v.x=-sin(facing)*hSpeed;v.z=-cos(facing)*hSpeed
   if(pressing&&hSpeed<cruise*.183&&abs(side)<.08&&f.brake>.86){
    const reverse=cruise*.118
    v.x=damp(v.x,left*reverse,17,dt);v.z=damp(v.z,right*reverse,17,dt)
   }
   const wing=step(hSpeed/cruise,.047,.744)
   const lift=wing*(1-.354*f.lean*f.lean)*(1-.63*diving)
   const rate=drag*(1+.27*wing+.77*f.brake)
   const gravity=m(g,sink*rate*(paceBoost?.48:1),lift)
   let force=-gravity-rate*v.y
   // Exchange speed for height below the stall angle. Holding the nose
   // up at low speed loses altitude until another power stroke.
   const pull=step(speed,.44,1.21)
   force+=max(0,aim)*pull*climb*drag*1.315
   force+=min(0,aim)*climb*drag*1.176
   if(down){
    const drop=climb*(1.28+.47*inputZ)*m(1,.416,nearSurface*(1-f.tuck*.47))
    force=(-drop-v.y)*5.92
   }
   if(f.brake>.02&&!down)force=m(force,(-sink*.79-v.y)*4.18,f.brake*.806)
   v.y+=force*dt
   if(thrust>0&&!down){
     const aimFactor=1+.196*climbBias
     const goal=climb*impulse[b]*(1-.235*hunger)*(.82+.18*load)*aimFactor
     const climbPower=goal*(f.assisted?max(.052,.654*aim):1)
     let energy=f.period*(gravity+rate*climbPower)
     if(f.assisted&&controlled)energy*=.75
     energy+=clamp(-v.y,0,climb)*.315
     v.y+=thrust*energy
   }
   if(f.rise>0)v.y=damp(v.y,[4.06,13.68,8.41][zone],12,dt)
   else if(f.bounce>0)v.y=damp(v.y,zone===1?6.77:4.8,13,dt)
   else if(thermal>0)v.y=damp(v.y,climb*.924,thermal*3.66,dt)
   else v.y=clamp(v.y,-climb*2.53,climb*1.647)
  }
 }
 const tired=f.fast&&!f.slip&&!f.updraft&&!f.draft
 const recovery=tired?-.115*f.wingCost:!f.fly?.248*(1-.44*hunger):f.updraft?.398:f.draft?.155:f.stroke>=0?-.005:-f.glide*.0024*f.wingCost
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
 if(!f.fly||f.freeAim||speed<.25||abs(delta)>.96){
   f.gaze=f.yaw
   f.fixation=0
 }else if(abs(delta)>.17&&f.fixation<=0){
   f.gaze=shortest(f.yaw+clamp(heading*.57,-.325,.325))
   f.fixation=.089
 }else if(abs(heading)<.094)f.gaze=shortest(f.gaze+delta*(1-exp(-7*dt)))
 a.brake=f.brake
 a.look=clamp(shortest(f.gaze-f.heading+f.orbit),-1.01,1.01)
 a.span=clamp(1-.368*f.tuck+.076*f.flare,.55,1)
}
