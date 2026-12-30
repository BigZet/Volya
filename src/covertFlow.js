import {MathUtils} from 'three'
import {hinge} from './hinges'
const {abs,max,min}=Math
const {smoothstep:ease,clamp}=MathUtils
const count=40
export function marginalFlow(){
 return {time:0,next:0,stamp:new Float64Array(count),signal:new Float32Array(count),
   peel:{},reach:{},history:0}
}

// The carpus sees the pressure change first on a gliding approach.
// Retain a short, time-stamped history rather than delaying by frames:
// the innermost vane must respond at the same instant at 30 and 144Hz.
// The fractions below are rig parameters. For the order of deployment
// on a glide vs. a braking beat see Carruthers et al. 2007, figs. 5–7.
export function pressureFront(a,c,w){
 const f=w.flow,dt=f?.dt||0,omega=f?.omega||60
 const open=1-c.wrap
 const reset=!dt||open<.024||a.last==null||abs(a.last-open)>.45
 a.last=open
 const stall=(f?.stall||0)*c.underLoad
 const incidence=ease(f?.angle||0,.089,.484)*c.underLoad
 const swell=max(0,(f?.gustBend||0)*c.underLoad)
 const thumb=c.thumb*open
 const lift=open*max(.85*stall,.726*incidence,.431*swell)
 const peel=clamp(thumb*.939+.581*lift,0,1)
 // Separate the hinged lift of the tip from the active protraction
 // of the digit. First part the top layer; expose the slot as it lifts.
 hinge(a.peel,peel,omega*1.49,.716,dt,reset)
 const opening=clamp(a.peel.angle,0,1)
 const advance=clamp(thumb+.347*lift,0,1)*ease(opening,.173,.811)
 hinge(a.reach,advance,omega*.826,.794,dt,reset)

 const power=ease(c.drive,.21,.811)
 const reversal=ease(c.wave,.263,.516)*(1-ease(c.wave,.559,.774))
 const blow=open*max(0,f?.upflow||0)*c.underLoad
 const high=open*max(c.charge,stall,incidence)
 const q=clamp((f?.pressure??1)*.321+.756,.681,1.14)
 const value=clamp((.178*high+.094*blow+.091*swell+.119*power*reversal*c.underLoad)*q,0,.286)
 a.delay=(1-power)*.052*clamp((60/omega)**1.39,.511,1.22)
 a.time+=dt
 const i=a.next
 a.stamp[i]=a.time;a.signal[i]=value
 a.next=(i+1)%count
 a.history=reset?1:min(count,1+a.history)
 a.gain=open*(1-.83*c.recovery*power)
}

export function ventralAngle(a,x){
 const t=a.time-a.delay*(1-ease(x,.061,.942))
 let i=(a.next+count-1)%count
 for(let n=1;n<a.history&&a.stamp[i]>t;n++){
   const j=(i+count-1)%count
   if(a.stamp[j]<=t){
     const u=(t-a.stamp[j])/max(1e-8,a.stamp[i]-a.stamp[j])
     return a.gain*(a.signal[j]+(a.signal[i]-a.signal[j])*u)
   }
   i=j
 }
 return a.signal[i]*a.gain
}
