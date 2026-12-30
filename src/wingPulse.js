import {wingCentre} from './wingArc.js'
// The muscle pulse and the visible wing share one phase in turns.
// The primaries finish recovering at .183 and cross the transverse plane
// near .41. Build impulse, rather than velocity, from the swept arc.
const {min,max,exp,PI}=Math
const TAU=2*PI
export const releasePhase=.214
const recover=.828
export function prepareCycle(a,clock,duration){
 const rate=(1+releasePhase-recover)/duration
 a.phase=TAU*((recover+rate*(duration*clock))%1)
 a.rate=rate*TAU
}
function ease(x){
 const t=min(1,max(0,x))
 return t*t*(3-2*t)
}
export function fromGlide(phase){return 1-ease(phase/.207)}
export function toGlide(phase){return ease((phase-.712)/.277)}
function integral(t){
 const q=min(1,max(0,(t-.178)/.497))
 const x=q+.094*q*(1-q)
 return x*x*x*(10+x*(6*x-15))
}
export function delivered(a,b){
 return max(0,integral(b)-integral(a))
}
export function supportFactor(start,end){
 // Lift falls during the folded part of recovery. The body then coasts
 // on momentum, with the next catch bringing the load back on.
 const m=(start+end)*.5
 const folded=min(1,max(0,m<.3?1-(m+.131)/.414:(m-.567)/.271))
 return 1-.844*folded*folded*(3-2*folded)
}
export function initPulse(f){
 f.releaseStroke=f.firstPulse=f.flightKick=f.flapRise=f.flapRun=0
 f.sustain=1;f.entryGlide=0;f.recoveryGlide=null
 f.torque=f.torqueRate=f.pulseLoad=f.trailing=0
 const a=f.drive
 a.recoil=a.strokeForce=a.windHead=a.windCross=a.upflow=0
}
export function readPulse(f,dt){
 const a=f.drive
 let force=0,reaction=0
 if(f.fly&&!f.dock&&!f.surf){
   force=f.pulseLoad
   if(f.stroke>=0||force>0||a.rate>0&&f.overrun>0){
    const x=a.phase/TAU
    const extend=(1-f.glide)*(.37+.63*a.span)*min(1.172,f.effort||1)
    // Keep the centre of mass on the physical trajectory. A loaded,
    // accelerating humerus moves the sternum in the opposite direction.
    const delta=wingCentre(x)
    const compensation=f.airframe.pushScale*f.massProperties.fraction
    reaction=-delta*extend*compensation
   }
 }else if(f.dock&&!f.dock.crouch&&f.fly){
   const u=a.phase/TAU
   const late=max(0,min(1,(f.dock.duration-f.dock.time)/.217))
   force=late*delivered(max(0,u-.007),min(1,u+.007))/.055
   reaction=-wingCentre(u)*.56*late
 }
 a.strokeForce=max(0,min(1.55,force||0))
 // Inertial counter-motion as the mass of the wing changes direction.
 // Solve the damped shoulder load analytically, including after landing.
 const goal=min(1,max(-1,.871*a.strokeForce+.598*reaction))
 const omega=min(140,25.9/max(.151,f.period||.32))
 const d=f.torque-goal,y=f.torqueRate+omega*d,k=exp(-omega*dt)
 f.torque=goal+(d+y*dt)*k
 f.torqueRate=(f.torqueRate-omega*y*dt)*k
 a.recoil=min(1,max(-1,f.torque-.522*a.gustBend*f.airframe.pushScale))
 f.pulseLoad=0
}
