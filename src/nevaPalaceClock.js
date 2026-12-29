import {ferries} from './nevaRoutes'

export const palaceX=32.5,palaceZ=-85.8915,reach=8.198
export const stopBar=13.236
const {abs,min,max,sqrt,cos,sin}=Math
const clip=t=>min(1,max(0,t))
const smooth=t=>{t=clip(t);return t*t*t*(10+t*(6*t-15))}
const launch=ferries[0],period=495/launch.speed
const lead=-19.68,armDown=-17.32,begin=-11.892,peak=-1.426,returning=5.478,shut=17.438,release=18.41,open=21.603
export function palaceAt(now,skip){
 const t=(now*.001+(launch.phase-247.5-palaceX)/launch.speed)/period
 const cycle=Math.round(t),seconds=(t-cycle)*period
 const stopped=seconds>=lead&&seconds<open
 const barred=seconds>=armDown&&seconds<open
 const missed=skip===cycle
 const approach=seconds<begin?begin-seconds:period+begin-seconds
 const angle=missed?0:1.168*smooth((seconds-begin)/(peak-begin))*smooth((shut-seconds)/(shut-returning))
 const boom=1.472*(1-smooth((seconds-armDown)/3.48)*smooth((open-seconds)/(open-release)))
 return {cycle,seconds,stopped,barred,missed,angle,boom,approach,
  caution:seconds>lead-2.441&&seconds<lead||seconds>shut&&seconds<open+1,
  lifting:seconds>begin&&seconds<peak,lowering:seconds>returning&&seconds<shut,
  interlock:seconds>begin-1.071&&seconds<shut}
}
export function bridgeOccupant(q){
 return q.kind==='car'&&abs(q.x-palaceX)<4.833&&abs(q.z-palaceZ)<stopBar+.151
}
// Manual taxis brake before the gate. If one is already between the lines
// the bridge tender cancels that lift and the steamer lowers her funnel.
export function crossingSpeed(q,v,now){
 q.signalStop=0
 const d=q.z-palaceZ,x=abs(q.x-palaceX)
 if(x>4.756||abs(d)>=32.406||abs(d)<stopBar)return v
 const cycle=palaceAt(now)
 if(!cycle.stopped)return v
 const heading=cos(q.yaw)*Math.sign(d)
 const approach=v*heading
 const nose=abs(heading)*2.144+abs(sin(q.yaw))*1.001
 const free=abs(d)-stopBar-nose-.438
 if(free<6.735)q.signalStop=1
 if(approach<=0)return v
 const maxVel=sqrt(2*10.416*max(0,free))
 return Math.sign(v)*min(abs(v),maxVel)
}
export function bridgeInterlock(s,now,units){
 const clock=palaceAt(now,s.skipLift)
 if(s.skipLift!==undefined&&s.skipLift!==clock.cycle){
  delete s.skipLift;s.dirty=true
 }
 if(clock.interlock&&!clock.missed&&units.some(bridgeOccupant)){
  s.skipLift=clock.cycle;s.dirty=true
 }
}
