import {readPulse,initPulse} from './wingPulse'
import {clamp,birds} from './shared'
import {initWings,wingFlow,readWings} from './wingDynamics'
import {clearPlane} from './supportPlane'
import {flowAt,readCurrent,initCurrent} from './current'
const {abs,sin,cos,min,max,hypot,atan2,exp,PI}=Math
const TAU=2*PI
export const rise=(v,a,b)=>{
 const t=clamp((v-a)/(b-a),0,1)
 return t*t*(3-2*t)
}
export const relax=(v,q,rate,dt)=>q+(v-q)*exp(-rate*dt)
export const wrapped=v=>atan2(sin(v),cos(v))
export const polarV=[2.78,12.15,7.75,1.21]
const gravity=[5.86,11.8,9.52,4.04]
// The models are drawn at different scales. Tune inertia, cadence and
// angle of incidence from a single species record in simulation seconds.
// subscript: stroke duration, lift impulse, glide ratio, turn inertia,
// loss at low speed, fraction of reference speed at minimum sink
export const planforms=[
 [.319,1.14,9.68,1.218,1.06,.762],
 [.237,1.01,8.48,.831,.933,.718],
 [.198,.97,7.94,.691,.842,.671],
 [.276,1.035,9.19,1.026,1.01,.739],
 [.298,1.16,9.37,1.114,.957,.723],
 [.254,1.128,8.29,1.175,1.059,.764]
]
export function initAir(f){
 const a=f.drive
 clearPlane(a)
 initPulse(f)
 initCurrent(f)
 initWings(f)
 a.pressure=a.incidence=a.slip=a.power=a.load=0
 f.gust={x:0,y:0,z:0};f.wind={x:0,y:0,z:0}
 f.effort=f.pitchEffort=f.finishedBeat=f.groundPhase=f.stall=0
 f.normalLoad=f.bend=f.tread=0
 f.airSpeed=f.relativeY=f.airAge=f.overrun=0
 f.burst=f.buffered=0
 f.squeeze=f.nextPulse=f.followPulse=f.pulse=null
 f.handControl=0
 f.muscleFill=1
 f.kickRun=false
 f.cushion=f.bumpWait=0;f.overhead=Infinity;f.liftAim=0
 f.separation=0;f.inherit=0
 f.airState={x:0,y:0,z:0,dx:0,dz:0,dy:0}
}
// Record one input envelope per physical keypress. The current stroke keeps
// its own duration even when another tap is buffered in the recovery.
export function readStroke(f,dt,keys){
 const manual=keys.assist===2&&!f.inMatch
 f.handControl=+manual
 if(!manual||keys.down||f.dock||f.severelyTired&&f.fly&&!f.grace){
  f.squeeze=f.nextPulse=f.followPulse=null
  return
 }
 if(keys.up||keys.tap){
  if(!f.squeeze){
    const press=f.squeeze={held:0}
    if(!f.nextPulse)f.nextPulse=press
    else if(f.buffered)f.followPulse=press
  }
  f.squeeze.held+=dt
 }else f.squeeze=null
}
export function beginAir(f,dt,s){
 const v=f.v,q=f.airState
 q.x=v.x;q.y=v.y;q.z=v.z
 q.dx=f.p.x;q.dy=f.p.y;q.dz=f.p.z
 f.thermal=f.flapRise=f.flapRun=0
 flowAt(f,dt,s)
 wingFlow(f,dt,s)
}
// The remaining arc of the last beat is real, including hard landings
// in the middle of a downstroke. Do not restart the cycle on touchdown.
export function finishBeat(f){
 const a=f.drive
 f.groundPhase=a.phase
 const gap=TAU-a.phase
 f.finishedBeat=gap>.003&&a.phase>.035&&a.rate>1?min(.256,gap/a.rate*1.257):0
 f.finishDuration=f.finishedBeat
 f.recoveryRate=a.rate
}
export function readAir(f,dt){
 readPulse(f,dt)
 readCurrent(f,dt)
 readWings(f,dt)
 const a=f.drive,v=f.v,old=f.airState,w=f.wind
 const slot=f.caged?3:f.zone
 const gravityHere=gravity[slot]
 const cruise=max(.5,f.cruise||polarV[slot]*birds[f.b].speed)
 const ground=!f.fly
 f.airAge=ground?0:f.airAge+dt
 f.inherit=max(0,(f.inherit||0)-dt)
 if(ground){
  if(f.launching)f.finishedBeat=0
  if(f.finishedBeat>0){
   f.finishedBeat=max(0,f.finishedBeat-dt)
   const u=1-f.finishedBeat/f.finishDuration
   const gap=TAU-f.groundPhase
   const rate=min(2.12,f.recoveryRate*f.finishDuration/gap)
   const x=u*(rate+u*(3-2*rate+u*(rate-2)))
   a.phase=f.groundPhase+gap*x
   a.rate=gap/f.finishDuration*(rate+u*(6-4*rate+u*(3*rate-6)))
  }else if(!f.bound&&!f.launching){
   a.rate=0
  }
  a.pressure=relax(a.pressure,0,17,dt)
  a.incidence=relax(a.incidence,0,22,dt)
  a.power=relax(a.power,f.launching?.668*a.launch:0,21,dt)
  a.load=relax(a.load,f.launching?1+.76*rise(a.launch,.57,.99):min(3,1+2*a.impact),37,dt)
  a.slip=relax(a.slip,0,18,dt)
  f.airSpeed=f.relativeY=f.separation=f.stall=f.normalLoad=0
  return
 }
 f.finishedBeat=0
 const vx=v.x-w.x,vy=v.y-w.y,vz=v.z-w.z
 const along=-sin(f.heading)*vx-cos(f.heading)*vz
 const side=cos(f.heading)*vx-sin(f.heading)*vz
 const airspeed=hypot(vx,vy,vz)
 const horizontal=hypot(vx,vz)
 const rel=airspeed/cruise
 f.airSpeed=airspeed;f.relativeY=vy
 const pressure=clamp(rel*rel,0,1.6)
 const angle=atan2(side,max(.233*cruise,along))
 const slip=clamp(angle,-1.47,1.47)*rise(rel,.08,.54)
 const landing=max(f.flare||0,rise(.294-(a.landingTime??2),.04,.264))
 const airstream=atan2(vy,max(.278*cruise,horizontal))
 const disk=a.strokeForce
 let power=f.stroke>=0?max(.314,f.effort):f.rise?1:f.dash?.912:0
 if(f.dock)power=f.dock.choice?.ceiling?.414:min(1.05,.44+.77*landing)
 const trim=.083+.095*(1-rise(rel,.53,1.172))
 const incidence=clamp(trim+.57*f.brake+.246*landing+.396*f.separation-.408*f.tuck+
   .129*disk+.33*clamp((a.path||0)-airstream,-.464,.57)+.139*f.pitchEffort,-.52,.9)
 // Resolve actual acceleration (including gravity and centripetal
 // acceleration) into the normal plane of the air-relative trajectory.
 const gInv=1/(gravityHere*dt)
 const ax=(v.x-old.x)*gInv,ay=(v.y-old.y)*gInv+1,az=(v.z-old.z)*gInv
 const total=ax*ax+ay*ay+az*az
 const tangent=(ax*vx+ay*vy+az*vz)/max(.37,airspeed)
 const normal=Math.sqrt(max(0,total-tangent*tangent))
 const load=clamp(hypot(normal,2.447*a.strokeForce),0,3)
 f.normalLoad=relax(f.normalLoad,load,27,dt)
 a.load=relax(a.load,f.normalLoad,29,dt)
 a.pressure=relax(a.pressure,pressure,24,dt)
 a.incidence=relax(a.incidence,incidence,16.3,dt)
 a.slip=relax(a.slip,slip,21.43,dt)
 a.power=relax(a.power,power,power>a.power?28:14.2,dt)
}
