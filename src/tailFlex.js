import {MathUtils} from 'three'
import {hinge} from './hinges'

const {abs,max,min,sqrt}=Math
const {damp,clamp,smoothstep:ease,lerp:mix}=MathUtils
const pitchAir=[.249,.217,.254,.234,.202]
const pitchRest=[-.065,-.246,-.043,-.021,-.074]
const fanGain=[.806,.749,.931,.927,.971]

// Lovebirds pitch their tail down before extending the feet (Kress
// et al. 2015). Read the flight solver's prediction. A directed hop
// starts much closer to the perch than a long airborne approach.
function prepare(c,r,air,cling,reset){
 const eta=-r.sweep
 if(!(eta>0&&eta<1.38&&air>.21&&r.surf<.05&&!r.bounce)){
   c.approach=0
   return 0
 }
 const perch=!Number.isFinite(r.floorGap)
 c.approach=perch?max(reset?0:c.approach||0,eta):0
 const span=perch?clamp(.647*c.approach+.206,.416,1.119):.361
 const onset=1-ease(eta,span-.162,span)
 const safe=perch?1:1-.627*r.low
 return onset*safe*air*(1-r.light)*(1-cling)
}

// Pressure already includes headwind at the wing. A cross flow must
// also reach the trailing edge when weather animation is switched off.
export function commandTail(a,t,dt,lean,span=0){
 const {m,r,air,spread,flare,settling,beat,bank,dance,peck,balance,step,weather,load,mood}=a.pose
 const c=a.rudder??(a.rudder={})
 const flow=r.flow
 const reset=c.reset=!Number.isFinite(c.time)||dt>.103||t<c.time-.0001||t-c.time>.38
 const anticipation=c.prep=prepare(c,r,air,m.cling.weight,reset)
 // The largest compensating twist is on entry and rollout. A steady
 // bank needs less, and the same yaw on the ground needs none.
 const rate=reset||dt<.0001?0:clamp((c.lastBank-bank)/dt,-3.6,3.6)
 c.lastBank=bank
 c.stepRate=reset?0:damp(c.stepRate,rate,19*flow.speed,dt)
 const flexion=c.tipTurn=.027*c.stepRate*air*(1-r.twist*r.twist)
 const brake=c.brake=max(flare*air,r.arrival,r.pressure*.728)
 const counter=c.counter=air*(.77*flow.asymmetry-.43*flow.yawLoad)
 const slip=c.slip=air*flow.rudder
 const trim=c.trim=air*flow.inertia
 const turn=c.turn=air*(.596*lean-.417*r.turn)+.146*slip-.123*counter
 const measured=flow.active*air
 const steering=c.steer=flexion*(1-.836*brake)+.043*counter
 const lift=c.lift=mix(weather.rise,flow.upflow,measured)
 const across=c.across=mix(weather.across,flow.drift,measured)
 const wind=mix(weather.speed,Math.hypot(flow.headWind,flow.drift),measured)
 const power=air*flow.force
 const idle=1-air
 const prior=anticipation*(1-ease(brake,.152,.87))
 const rest=c.rest=t*2.824+a.phase
 const bound=a.tricks?.hop?a.tricks:null
 const angle=bound?-.047*bound.loaded+.064*bound.kick+.155*bound.rise-.036*bound.land:0
 // Ease out of the raised walking posture when there is space for the
 // fan behind a ledge. A lip in front of the toes has no such effect.
 const ledge=span&&a.sway?.lip<.35?ease(-Math.cos(a.sway.lipYaw)-a.sway.lip/(1.244*span),.038,.763):0
 const droop=ledge*balance*(1-.82*a.walking)*(.227-.28*pitchRest[a.b])
 const pitch=angle+droop+.112*prior+.131*abs(steering)+.018*flow.headWind*air-.066*lift*air+.018*weather.ripple*idle-.069*load.weight+.14*load.push-.088*load.press+
   air*pitchAir[a.b]+(.304+.05*settling)*brake+.014*Math.cos(rest)*idle+peck*(a.b===0?.162:.138)
   +pitchRest[a.b]*balance+.024*power-.083*abs(m.flick)-.068*r.light-.208*r.pressure+
   .151*r.candle-.092*r.surf+.019*step*step+.046*trim-.087*air*flow.recoil
 const yaw=.523*steering+.023*Math.sin(rest)*idle+.094*across+.073*weather.shake+turn*.201+.065*r.twist+
   .092*beat+.088*m.flick+.045*m.shiver-.039*step+.071*r.turn+.096*slip-.119*air*flow.yawLoad
 const roll=.43*steering-.218*bank+.073*m.unfold-.114*r.twist-.061*step+.145*counter
 // A slow flare presents more surface to the flow. Keep the centre
 // pair together at speed. The outer vanes unfurl before touchdown.
 const trimFan=.047*flow.stall-.058*flow.dive-.043*ease(flow.pressure,.681,1.321)+.043*max(0,1-flow.pressure)
 const slow=air*(1-ease(flow.pressure,.191,.872))*(1-.723*brake)
 const fan=clamp(.057*prior+.063*power*slow+(bound?.rise||0)*.083+.014+.033*wind+.087*weather.level+.119*load.kick+
   spread*(.114+.143*abs(turn))+.276*brake+.173*r.candle+.084*r.light+.048*abs(counter)
   +air*trimFan+.029*power+.048*a.walking+.151*dance+.169*mood.flare+.186*(a.care?.water||0)
   +.189*m.puff+.154*abs(m.unfold)-.07*abs(r.twist),0,.543)
 c.time=t
 c.pitch=reset?pitch:damp(c.pitch,pitch,19,dt)
 c.yaw=reset?yaw:damp(c.yaw,yaw,14.4,dt)
 c.roll=reset?roll:damp(c.roll,roll,13.3,dt)
 c.spread=reset?fan:damp(c.spread,fan,fan>c.spread?24.8+11*slow:12.3+6*slow,dt)
 c.fan=c.spread*fanGain[a.b]
 if(a.b===0){
   // The macaw's outer vanes already diverge from the central pair
   // in the bind pose. Under sustained flow they fold into a narrow
   // bundle. A sideslip or a flare frees them for steering again.
   const hold=air*ease(flow.pressure,.068,.62)*(1-.827*brake)*(1-.628*ease(abs(turn),.057,.592))
   c.tuck=reset?hold:damp(c.tuck,hold,hold>c.tuck?13:24,dt)
   c.fan=max(-.108,c.fan*(.624-.355*c.tuck+.179*air)-.059-.094*c.tuck+.086*air*brake)
 }
 c.angle=a.pose.tilt+c.pitch
 const q=air*flow.pressure
 const speed=sqrt(q)
 c.omega=flow.omega*(.761+.152*speed+.063*a.glide)
 c.loss=.672+.118*speed
 // Downwash lags the shoulder. The base pitches with the pelvis but
 // the shaft tends to retain its old direction. Increased pressure on
 // one panel of the wing twists the opposite side of the fan.
 // A short positive gust heaves the rectrices up. The gliding
 // wing's measured gust mode decays back to zero in settled air.
 const gust=measured*(.083*flow.gustBend+.014*flow.gustPitch)
 c.wash=.139*power-q*(.017+.082*flow.angle)-.047*air*lift+.031*trim-gust
 c.flex=c.wash-.071*brake+.064*r.pressure-.03*m.puff
 c.bank=.036*r.turn-.081*counter+.026*air*across-.419*steering
 c.carry=.038*air*across+.021*slip-.058*r.turn-.032*air*flow.yawLoad
 c.bias=.417*steering+.067*c.roll+.049*turn+.038*slip-.057*air*flow.yawLoad
 c.twist=.065*brake+.061*counter+.037*m.shiver+.038*power
 return c
}

// Each shaft has its own mass and damping. Integrating a *direction*
// in the bird's pitch frame makes a longer feather trail the rump on
// reversal. No clock wave is added to a gliding bird or a steady gust.
export function flexShaft(q,c,i,air,dt){
 const side=q.spread,u=q.rank
 const rank=q.span
 const omega=c.omega*(q.response??1)/(.404+.596*rank)
 const scale=(.298+.702*rank*rank)*(q.compliance??1)
 const moving=.302+.413*rank
 const idle=(1-air)*(.014*Math.cos(c.rest-.823*u)+.0074*Math.sin(c.time*4.613-i*.754))
 const command=side*(u<.065?max(0,c.fan):c.fan)*(1-.139*c.turn*side+.091*c.counter*side-.65*(c.steer||0)*side)
 q.open=c.reset?command:damp(q.open,command,48-9*rank,dt)
 const angle=moving*c.angle
 const yaw=moving*(c.yaw+q.open)
 const momentum=q.vertical
 const bend=scale*(c.flex+c.bank*side+idle)
 const flex=hinge(momentum,angle+bend,omega,c.loss,dt,c.reset)-angle
 const sweep=hinge(q.lateral,yaw+scale*c.carry,omega*1.117,min(.93,c.loss+.038),dt,c.reset)-yaw
 q.bend=clamp(flex,-.297,.297)
 q.sweep=clamp(sweep,-.137,.137)
 const bias=c.bias+side*c.twist
 q.bias=c.reset?bias:damp(q.bias,bias,omega*.827,dt)
 const trail=clamp(momentum.velocity/omega,-.24,.24)
 const torque=.64*side+1.31*(q.moment||0)
 q.twist=clamp((torque*c.wash-.493*q.sweep+.451*q.bias-.273*side*trail)*scale,-.186,.186)
}
