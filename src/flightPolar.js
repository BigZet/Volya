import {flareSpeed,liftLimit} from './morphometry'
import {bankWings} from './wingDynamics'
import {clamp} from './shared'
import {planforms,rise,relax,wrapped} from './airSense'
const {abs,min,max,sign,sin,cos,sqrt,exp,hypot,atan2,PI}=Math

// All rotations below apply to air-relative velocity. The ground track
// includes the moving air mass; steering is a request for a bank, not a
// replacement of velocity. In particular looking around with RMB cannot
// steer, and a sideslip does not set the camera heading.
function turnInAir(f,dt,speed,course,desired,steer,side,k,g,stiff,area,turn,stroke){
 const [,,,inertia]=planforms[f.b]
 const delta=wrapped(desired-course)
 const diff=abs(delta)>3.01&&abs(f.bankVelocity)>.23?sign(f.bankVelocity)*abs(delta):delta
 const preview=diff-clamp(f.bankVelocity*.096,-.225,.225)
 const ctrl=steer?1:.38
 const eff=(1-.31*rise(k,.88,1.97))*stiff
 const reserve=.35+.65*area
 const strength=(1-.23*f.tuck)*reserve
 const limit=g*(1.97+.54*stroke)*strength*eff
 const maxRate=min(turn*1.52,limit/max(1.7,speed))
 const target=clamp(preview*turn*1.201*ctrl*eff,-maxRate,maxRate)
 // The roll settles first. Full lateral lift requires the actual bank,
 // so a hard reversal must first unload the old turn.
 const wanted=atan2(-target*speed,g*1.093)
 const cap=(.88+.11*(1-inertia))*(1-.41*f.brake)
 const bank=clamp(wanted+side*.097-.064*wrapped(f.yaw-f.heading)+f.gustRoll,-cap,cap)*rise(k,.073,.433)
 bankWings(f,dt,bank,speed,k,stiff,inertia,area,stroke)
 // The rate at low speed is provided by feet, tail and wing drag.
 // Load-bearing turns below are resolved from the actual bank instead.
 return {target,maxRate,diff}
}

// Height and airspeed share one energy budget. A half gravity kick,
// followed by an orthogonal lift rotation and another half kick, gives
// a free glide with no energy source. The drag polar removes mechanical
// energy; only muscular strokes, moving air, launch and skills add it.
export function freeFlight(f,dt,g,cruise,climb,sink,stiff,turn,forward,side,down,pressing,airBrake,thrust,aim,thermal,paceBoost,nearSurface,load,hunger){
 const a=f.drive,v=f.v,wind=f.wind,m=f.massProperties
 const [period,impulse,ratio,inertia,,minSink]=planforms[f.b]
 const run=f.fast,along=max(0,forward),travel=min(1,hypot(along,side))
 const steering=travel>.015,quiet=!steering&&!airBrake
 const braking=f.brake
 const room=clamp(f.room??1,.19,1)
 const area=(.497+.503*room)*(.23+.77*a.span)*(1-.173*f.tuck)
 const xx=v.x-wind.x,zz=v.z-wind.z
 const before=xx*xx+zz*zz
 let horizontal=sqrt(before),vertical=v.y-wind.y
 const speed=horizontal/cruise
 let course=horizontal<.03?f.heading:atan2(-xx,-zz)
 const free=quiet&&!f.freeAim&&speed>.323&&!f.precise
 let desired=steering?f.yaw-atan2(side,along):free?f.yaw:course
 // Powered birds crab into a crosswind. Released wings travel with the
 // air mass, without rotating the camera to hide the drift.
 if(steering&&!down&&a.power>.001){
   const drift=wind.x*cos(desired)-wind.z*sin(desired)
   desired+=Math.asin(clamp(drift/max(.467*cruise,horizontal),-.478,.478))*.814*
     rise(speed,.186,.71)*min(1,a.power)*(1-f.glide)
 }
 if(horizontal<.07*cruise&&steering)course=desired
 const push=thrust/(dt*max(1,1/(f.period||period)))
 const steer=turnInAir(f,dt,horizontal,course,desired,steering,side,speed,g,stiff,area,turn,push)
 const turnLoss=rise(abs(f.bend),.11,2.01)
 const pullUp=max(0,aim)
 const noseDive=max(0,-aim)
 const loaded=down&&along>.18||noseDive>.456
 const tuck=f.tuck*rise(along,.03,.62)
 const prevVy=vertical
 const hook=rise((a.push||0),.04,.85)
 const stick=f.pitchEffort=relax(f.pitchEffort,aim,14.4/sqrt(inertia),dt)
 const wasDiving=f.diveDepth>.215*climb
 if(loaded&&vertical<-.216*climb){
   f.diveDepth+=-vertical*dt
   f.diveLoad=rise(f.diveDepth,.197*climb,.984*climb)*rise(speed,.32,.972)
   f.pullout=0
 }else if(!down&&aim>-.31){
   if(wasDiving)f.pullout=f.diveLoad
   f.diveDepth=f.diveLoad=0
 }
 if(airBrake||along<.093||f.severelyTired&&a.cruise<.54)f.pullout=f.diveDepth=f.diveLoad=0
 if(thrust>0&&!down){
   // During a stroke the force line rotates from up through forward as
   // the wing sweeps back. Energy in a short catch is directed to lift;
   // an extended, fast flight stroke does most of its work along-track.
   const effort=f.effort*f.wings.efficiency*(1-.239*hunger)*m.fraction**.535/sqrt(m.drag)*impulse*(.528+.472*area)
   const level=rise(speed,.214,.828)
   const liftScale=1+.184*stick-.42*noseDive-.089*turnLoss
   const goal=climb*liftScale*(f.assisted?max(.011,.565*pullUp):.838+.164*(1-travel))
   const delta=clamp(goal-vertical,-.22*climb,climb*1.265)
   const liftMax=(1-level*.832)*g+1.663*delta+climb*(.223+hook*.217)
   const verticalPush=f.period*max(0,liftMax)+max(-vertical,0)*.234
   const target=cruise*(run?1.52:1.034)*(1-.378*pullUp)*travel
   const punch=max(0,target-horizontal)*(f.zone?.427+.067*hook:.642+.154*hook)
   const deficit=cruise*max(0,1-speed/(run?1.64:1.14))*.073
   const intoWind=clamp(cos(desired-course),.18,1)
   const boost=(punch+deficit*travel)*intoWind
   const maxKick=g*f.period*(1.92+hook*.66)+climb*.243
   const scale=thrust*effort*min(1,maxKick/max(.001,hypot(boost,verticalPush)))
   // Lift lost in recovery returns in the load-bearing arc. The first
   // stroke also carries the impulse that used to come from a jump.
   const carry=f.firstPulse*(f.zone?.798:.746)*min(1.22,effort)
   const repaid=f.period*g*rise(speed,.32,.94)*.253
   f.flapRise=verticalPush*scale+thrust*(carry+repaid*min(1.17,effort))
   f.flapRun=boost*scale
   const activation=thrust*f.duration/(dt*3.858)*effort
   if(f.zone){
    // A wing has a single force budget. Directing more of the stroke
    // forward leaves less for climb. Saturate the combined vector
    // smoothly, including the first catch and any stored leg impulse.
    // The short-winged species can cycle and reload more quickly.
    const capacity=g*dt*4.12*(1+.49*(.319/period-1))*max(.44,1+.872*(effort-1))
    const demand=hypot(f.flapRise,f.flapRun)/capacity
    const response=1/sqrt(1+demand*demand)
    f.flapRise*=response;f.flapRun*=response
    f.pulseLoad=.64*activation+.36*demand*response
   }else f.pulseLoad=activation
   vertical+=f.flapRise
   horizontal+=f.flapRun
 }
 const half=g*dt*.5
 vertical-=half
 const velocity=hypot(horizontal,vertical)
 let gamma=atan2(vertical,horizontal)
 const airWeight=rise(horizontal/cruise,.086,.519)
 const trim=(minSink+(along>.115?.116:.012)+(run?.19:0))*cruise
 const areaLoad=(1+.45*(1-area))/(m.fraction*load**1.71)
 const targetSpeed=trim*sqrt(areaLoad)
 const settle=clamp((velocity-targetSpeed)/cruise,-.57,.348)
 const glider=(steering||speed>.095||f.inherit>0)&&!f.surf
 const flare=clamp(f.flare||0,0,1)
 const verticalSlip=rise(abs(gamma),.225,1.25)
 const attack=rise(stick,.17,.935)
 // Low airspeed with a raised nose separates flow from the upper wing.
 // It comes back smoothly after lowering the nose or adding a stroke.
 const coasting=horizontal*m.scale/m.supportSpeed
 const stallSpeed=(.396+.123*attack+.147*turnLoss)*1.06*sqrt(1+.45*(1-area))
 const detached=rise(stallSpeed-coasting,-.024,.177)*attack*(1-.81*hook)
 f.separation=relax(f.separation,detached,detached>f.separation?6.25:4.81,dt)
 f.stall=f.separation
 const tailwind=paceBoost>0?min(1,f.slipstream+.06)*(.073*f.wake.strength+.819*f.wake.through):0
 const skirt=f.skim
 const divePitch=tuck*(.576+.216*(1-rise(speed,.71,1.396)))+.127*noseDive
 const exit=rise(f.pullout,.009,.314)*rise(1-f.tuck,.06,.79)
 const zoom=rise(coasting,.269,.955)*(.603+.31*exit)
 const glideSlope=(1-.687*skirt)*(1-.49*tailwind)/ratio
 let angle=-glideSlope+clamp((settle>0?.638:.092)*settle,-.308,.155)
 angle+=max(0,stick)*zoom*(1-f.stall)
 angle-=max(divePitch,-min(0,stick)*.573)
 angle-=.428*f.separation+.139*turnLoss
 // A gust of headwind loads the wings, followed by a climb while the
 // bird trades the added dynamic pressure for height. A lull unloads it.
 angle+=(f.shear*(.092+.048*f.glide)-.079*a.gustPitch)*area*(1-tuck)
 angle+=(.053*flare+.046*skirt)*(1-.97*tuck)*(1-noseDive)
 // Avoid cancelling the muscle impulse with a pitch servo. Let powered
 // climb decay into a glide once the wings enter their recovery arc.
 const lifting=f.stroke>=0&&!down&&vertical>0
 if(lifting)angle=max(angle,gamma*.804)
 if(f.rise||thermal)angle=max(angle,.066)
 const freedom=!(down&&along<.063||airBrake)
 const capability=liftLimit(f,velocity,area,verticalSlip)
 let lift=0
 if(glider&&velocity>.012&&freedom){
   const required=g*cos(gamma)*(lifting&&!f.zone?.45+.55*rise(speed,.61,.96):1)+(angle-gamma)*velocity*(3.74+1.17*exit)
   const maxLift=g*min(3.83,capability)*(.87+.13*stiff)
   const force=max(.27,1-.183*turnLoss-.403*f.separation)*f.wings.efficiency
   const positive=maxLift*force*(1-.61*tuck)*(1-.21*noseDive)*(1-.23*max(0,a.gustPitch))
   // The pitch controller may unload the wings but cannot apply a
   // negative normal while banking on an open wing. Let momentum carry
   // the breast through the recovery instead of forcing the nose down.
   const glideFloor=g*(.317+.237*turnLoss)*(1-tuck)*(1-noseDive)*(1-f.separation)
   const lower=loaded?-.372*g*(1-rise(abs(f.lean),.087,.481)):glideFloor
   const normalCap=positive*(1-.15*rise(abs(f.lean),.144,.862))
   lift=min(normalCap,max(required,lower))*f.sustain
   if(lifting&&lift<0)lift=0
   const delta=lift*dt/max(.003,velocity)
   gamma=clamp(gamma+delta,-PI*.499,.492*PI)
 }
 f.liftAim=lift/g
 // Rotate the air-relative velocity with the force of the two wings.
 // A bank redirects the lift vector, including the normal component
 // of a muscle impulse. No independent sideways engine in free glide.
 const wingRate=(f.flapRise*cos(gamma)-f.flapRun*sin(gamma))/dt
 const available=max(0,lift+clamp(wingRate,-.81*g,1.56*g))
 const banked=-Math.tan(f.lean)*available/max(cruise*.221,horizontal)
 const authority=rise(speed,.144,.498)
 const pivot=clamp(steer.target*dt,min(0,steer.diff),max(0,steer.diff))/dt
 const rate=clamp(pivot*(1-authority)+banked*authority,-steer.maxRate,steer.maxRate)
 course+=rate*dt
 f.bend=horizontal*rate/g
 f.bankVelocity=relax(f.bankVelocity,rate,21,dt)
 // The induced part of drag is sensitive to the normal force, the
 // parasite part to airspeed squared. Ground effect reduces the former.
 const liftLoad=hypot(max(.12,f.liftAim),f.bend)
 const q=max(.21,(velocity/targetSpeed)**2)
 const dragPressure=.516*q*m.drag*(1-.593*tuck)+.484*min(3.47,liftLoad*liftLoad/q)*(1-.81*skirt)
 const resistance=g*dragPressure/ratio*(1-.416*tailwind)
 const extra=velocity*(.122*turnLoss+.157*f.separation+.184*(1-room)+.073*pullUp*max(0,1-airWeight))
 const drop=max(0,velocity-(resistance+extra)*dt)
 horizontal=max(0,drop*cos(gamma))
 vertical=drop*sin(gamma)-half
 if(!glider){
   horizontal*=exp(-dt*1.95)
   const hovering=f.stroke>=0&&vertical>0
   vertical=relax(vertical,0,hovering?.62:1.23,dt)
 }
 if(braking>.006&&!down){
   horizontal=flareSpeed(f,horizontal,dt,braking)
   const spread=rise(speed,.013,.441)
   const settleSpeed=-sink*(.866+1.24*(1-spread))
   if(vertical<settleSpeed)vertical=relax(vertical,settleSpeed,braking*4.74,dt)
   else if(!thrust&&vertical>0)vertical*=exp(-1.83*dt*braking)
   if(pressing&&speed<.135&&abs(side)<.166&&braking>.82&&f.stroke>=0){
    course=wrapped(f.yaw+PI)
    horizontal=relax(horizontal,cruise*.101,7.63,dt)
   }
 }else if(down&&!along){
   horizontal*=exp(-4.77*dt)
   const terminal=-climb*(1.251-.684*nearSurface)
   if(vertical<terminal)vertical=relax(vertical,terminal,9,dt)
 }
 const falling=vertical<0&&prevVy<-.04
 const close=nearSurface*(1-tuck*.642)
 if(falling&&close>.002){
   const water=f.world.waterAt?.(f.p.x,f.p.z)
   const toe=water?0:rise(.235-(a.landingTime??2),.016,.226)
   const contactSpeed=climb*(.194+.316*tuck)*(1-.57*toe)
   if(vertical< -contactSpeed){
    // Flare converts a fast final descent into lift and downstream drag.
    // Remaining momentum is dissipated by the legs during the run-out.
    vertical=relax(vertical,-contactSpeed,6.39*close+toe*(6.61+6.46*braking),dt)
    horizontal*=exp(-dt*toe*(1.46+1.35*braking))
   }
   if(toe>.06)f.flare=max(f.flare,toe*(.79+.2*braking))
 }
 if(f.pullout>0)f.pullout=max(0,f.pullout-dt*(.827+.37*f.lean*f.lean))
 if(f.rise>0)vertical=relax(vertical,[4.06,13.68,8.41][f.zone],12,dt)
 else if(f.bounce>0)vertical=relax(vertical,f.zone===1?6.77:4.8,13,dt)
 else if(thermal>0)vertical=relax(vertical,climb*.924,thermal*3.66,dt)
 else vertical=clamp(vertical,-climb*2.83,climb*1.706)
 if(thermal||f.bounce||f.rise)f.pullout=f.diveDepth=f.diveLoad=0
 horizontal=min(horizontal,cruise*(1.9+.412*tuck+.122*f.draft))
 const speedFraction=rise(horizontal,.13,.86)
 v.x=-sin(course)*horizontal+wind.x*speedFraction
 v.y=vertical+wind.y
 v.z=-cos(course)*horizontal+wind.z*speedFraction
}
