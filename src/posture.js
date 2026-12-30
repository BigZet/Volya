import {wingInput} from './hinges'
import {thrustResponse} from './thrust'
import {weatherPose} from './weatherPose'
import {brace} from './sway'
import {loadPose,liftLoad} from './laden'
import {tricks,spring,maneuver} from './aerialTricks'
import {groom,brushPose,handPath} from './preen'
import {nutPlay,tossPose} from './nutPlay'
import {reaction,express,lookAround} from './disposition'
import {wingRoom} from './wingRoom'
import * as T from 'three'
import {clamp} from './shared'
import {scrabble} from './clingPose'
import {manner} from './manner'
import {stride,flightFeet} from './footwork'
import {legSettle} from './hock'
import {transfer,attitudes} from './airPose'
import {stabilizeGaze} from './airGaze'
import {greetSteps} from './duetPose'
import {activity,careMotions,comfort} from './care'

const {sin,cos,abs,exp,max,min,PI}=Math
const {damp,lerp,smoothstep}=T.MathUtils
const prev=new T.Quaternion(),offset=new T.Quaternion(),carry=new T.Quaternion()
const xform=new T.Euler(),target=new T.Quaternion(),inverse=new T.Quaternion(),nestle=new T.Quaternion()
function move(a,name,to,response,dt,from=0){
 const current=damp(a[name]??from,to,response,dt)
 return a[name]=Math.abs(current-to)<.00008?to:current
}
function pulse(elapsed,len){
 const u=clamp(elapsed/len,0,1)
 return sin(PI*u)**2
}
function seek(a,b){
 const d=b-a
 return Math.atan2(sin(d),cos(d))
}
// Body attitude, eyes and feathers all sample the same flight step. Eye
// stabilization is computed in world space after roll and body pitch.
export function pose(a,t,dt,fly,walk,fast,pitch,lean,gliding,landing,flight){
 const t0=a.actions,b=a.b,s=a.phase
 const h=tricks(a,flight,dt,fly,lean)
 if(h.hop)fly=false
 if(h.busy)walk=false
 const duo=a.duet,engaged=duo?.mix||0
 const since=key=>t-(t0[key]??-30)
 const show=since('wave')<1.33||since('flap')<1.14
 const dive=flight?.path??clamp(pitch,-1.32,1.32)*.78
 const speed=flight?.cruise??(fast?1.14:fly?.83:0)
 const upside=1-2*h.ceiling
 const look=move(a,'incline',clamp(pitch*upside,-1.38,1.38),14,dt)
 const turn=move(a,'sight',clamp((flight?.look||0)*upside,-1.03,1.03),13,dt)
 if(fly){
   if(!a.inAir){a.launchAt=t;a.reach=0}
   a.landingAge=0
 }else a.landingAge=a.inAir?0:(a.landingAge??3)+dt
 const wall=clamp(flight?.climb||0,0,1)
 const r=transfer(a,flight,fly,landing,dt)
 spring(a,h,r,fly)
 r.contact*=1-.628*wall
 r.flare*=1-.613*wall
 r.compression*=1-.726*wall
 a.inAir=fly
 const launch=fly?pulse(t-(a.launchAt??-5),.274):0
 const settling=r.contact
 const free=1-smoothstep(h.ceiling,.064,.827)
 const air=move(a,'air',fly?free:0,h.ceiling?25:fly?13.5:15.8,dt)
 const flare=move(a,'flare',r.flare,fly?23:17,dt)
 // Keep the coverts open until the toes meet the branch. On touchdown
 // unload the hand-wing, then tuck the elbow and settle the tail.
 const span=fly?free*clamp(max(flight?.span??1,.884*r.braking),.29,1)*(1-.416*wall):free*(r.landed||0)*r.stowing
 const open=a.open=max(r.opening,move(a,'open',span,fly?21:49,dt))
 const reach=move(a,'reach',r.reach,fly?36:40,dt,r.reach)
 const radius=flight?.supportRadius
 const measured=radius>.001?radius:.022
 const support=move(a,'support',measured,22,dt,measured)
 // A simulated catch already has a continuous, phase-locked envelope.
 // Filtering it again can erase most of the first lift of a small wing.
 const controlled=fly&&Number.isFinite(flight?.strokeForce)&&Number.isFinite(flight?.rate)
 const slide=controlled?(a.glide=gliding):move(a,'glide',Math.max(gliding,!fly?settling*.87:0),flight?22:8.6,dt)
 const perched=!h.riding&&!!(!flight||flight.perch&&radius!==0||h.ceiling>.34)&&!fly&&!h.hop
 const grip=move(a,'grip',perched?1:h.ceiling,perched?42:27,dt,perched?1:0)
 const steps=move(a,'walking',walk&&!fly?1:0,21,dt)*(h.busy?0:1)
 const rate=flight?.strideSpeed??(fast?28:18)
 a.stride=Number.isFinite(flight?.stride)?flight.stride:((a.stride??0)+dt*rate*steps)%(2*PI)
 const across=move(a,'stepAcross',flight?.across||0,18,dt)
 const along=move(a,'stepAlong',flight?.along??1,18,dt,1)
 const phase=flight?.phase
 if(Number.isFinite(phase)&&(fly||r.windup||r.flow.continuing&&!show)){
    if(flight.remote&&!flight.sampled){
     if(a.lastStroke!==phase){a.goalPhase=phase;a.lastStroke=phase}
     a.goalPhase+=(flight.rate??0)*dt
     a.clock+=(flight.rate??0)*dt
     a.clock+=seek(a.clock,a.goalPhase)*(1-exp(-25*dt))
    }else a.clock=phase
 }else if(!fly&&settling>.05&&!show)a.clock+=dt*6.85*settling
 else if(!flight||!fly||show)a.clock+=dt*(fast?22.4:15.8)*[1,1.31,1.57,1.12,1.05,1][b]
 thrustResponse(a,r,flight,fly,air,slide,dt)
 const load=loadPose(a,t,dt,wall,air)
 const occupied=load.look>.036||load.grip>.051
 const flap=sin(a.clock)*(1-slide)
 const age=since('peck')
 const busy=fly||h.busy
 comfort(a,t,busy||occupied,walk,wall)
 const mood=reaction(a,t,dt,busy,walk,wall,r.windup)
 const care=activity(a,t,dt,busy,walk)
 const juggle=nutPlay(a,t,busy||occupied,walk,wall,r.windup)
 // First lean forward, then reach, close the bill, and recover.
 const peck=max(care.dip,smoothstep(age,.01,.123)*(1-smoothstep(age,.154,.341))*(duo?.mode==='share'?0:1-engaged)*(1-[.789,.836,.874,.79,.789,.868][b]*load.grip))
 const call=pulse(since('call'),.79)
 const grooming=since('preen')
 const clean=groom(a,t,dt,!!(duo||r.windup||wall||busy||walk||occupied||juggle||a.care||mood.focus&&!mood.interrupted))
 const preen=clean?.mix||0,nibble=clean?.nibble||0
 const dance=duo?.mode==='dance'?duo.dance:pulse(since('dance'),4.3)*(1-.72*air),shake=pulse(since('wave'),1.33)
 const love=pulse(since('heart'),2.1)*(1-engaged)
 const quiet=!occupied&&!busy&&!juggle&&!mood.live&&!a.snooze&&!wall&&!r.windup&&!duo&&!a.care&&!fly&&!walk&&!show&&!a.regard&&Math.min(age,grooming,since('dance')-2.6,since('call'),since('heart')-.77)>1.7&&abs(turn)<.172&&abs(look)<.47
 a.still=quiet?(a.still||0)+dt:0
 const m=manner(a,t,dt,quiet,perched,air,steps,since('wave'),since('flap'),call,dance,love,peck,preen)
 attitudes(m,r)
 const step=stride(a,dt,flight,steps,across,along,rate,air,grip,reach,fast,launch,walk)
 if(a.care)careMotions(a,care,m)
 express(a,m,perched)
 if(juggle)tossPose(a,m,juggle)
 if(clean)brushPose(a,m,clean)
 m.grasp=max(m.legs[0].hold,m.legs[1].hold)
 handPath(a,m,t,dt,quiet&&!clean)
 liftLoad(load,m)
 if(duo)greetSteps(a,m)
 scrabble(a,m,flight)
 maneuver(a,h,m,flight,t)
 brace(a,m,flight,dt)
 const weather=weatherPose(a,t,dt,air,flight,m,quiet)
 flightFeet(a,flight,weather,m,dt)
 const climb=m.cling
 const restLeg=m.stow,beat=m.beat
 let spread=0
 for(let i=0;i<2;i++){
   const w=m.wings[i]
   w.display=damp(w.display||0,w.raise,fly?29:19,dt)
   wingInput(w,flight,b,i?1:-1,a.sway.roll)
   const distance=i?flight?.rightRoom:flight?.leftRoom
   if(!fly&&r.since===0)w.caught=w.open
   const available=fly||r.windup||!r.stowing?open:min(w.caught??1,open)
   spread+=.5*wingRoom(w,distance,b,max(available,w.display),dt)
   w.ground=(1-grip)*(1-air);w.speed=speed;w.launch=launch;w.brake=flight?.brake||0;w.settle=r.recover
 }
 let bank=r.bodyRoll+move(a,'roll',-lean*(.12+.80*air)*(1-.54*flare),12.5,dt)+beat*.18+.041*step+.022*m.transfer+.012*air*flap+m.rock+.058*care.shake
 if(duo)bank=lerp(bank,duo.beat*.164,engaged)
 if(wall)bank=lerp(bank,climb.bank,wall)
 let attitude=move(a,'path',clamp(dive,-1.14,1.02),10.7,dt)
 const lowSpeed=1-smoothstep(speed,.1,.67)
 const trim=move(a,'trim',lowSpeed*.262+.095*(flight?.brake||0),9.2,dt)
 // A parrot on a branch can carry its tail below its feet. On level
 // ground the bird pivots at the hip, with its long feathers held clear.
 const flat=1-grip
 const levelRest=[-.367,-.487,-.367,-.33,-.367,-.105][b]
 const branchRest=[-.148,-.072,-.053,-.087,-.085,-.105][b]
 const scanning=Math.sin(t*1.824+s)+.42*Math.sin(t*3.16+s*6)
 // Keep the takeoff posture through the first portion of extension.
 // Toe grip releases much faster than the trunk pitches into flight.
 const shoulderGrip=move(a,'shoulderGrip',grip,perched?27:16,dt,grip)
 const bodyAir=move(a,'bodyAir',air,fly?23:31,dt,air)
 const rest=lerp(levelRest,branchRest,shoulderGrip)-steps*flat*(.088+.02*abs(step))+.008*scanning-.092*m.nap-.104*abs(m.unfold)-.066*m.reply
 const stoop=peck*(1-air)
 const duetCrouch=duo?clamp(-duo.height/[.535,.254,.202,.293,.337,.762][b]*.439,-.051,.109)*engaged:0
 const lowHock=legSettle(a,dt,m,r,h,grip,steps,air,peck,wall,engaged)
 const compression=r.compression+m.crouch+duetCrouch+lowHock+stoop*lerp([.155,.133,.135,.147,.107,0][b],.044,grip)
 const balance=max(flat,h.ceiling)*(1-air)*(1-wall)
 const stretch=load.reach+(1-air)*(.014*steps+m.leadZ+.029*m.reply+.013*m.coo-.022*m.nap)
 let level=-[.868,1.069,1.096,1.054,1.086,.7][b]
 let flying=level+attitude*(.741-.495*flare)+trim+.549*flare-.166*r.surf
 flying=lerp(flying,branchRest-.011,.873*r.arrival)
 const feed=lerp(-[.944,1.041,1.081,1.033,1.084,.624][b],branchRest-.495,grip)
 let tilt=r.bodyPitch+r.headStart+r.balance-.147*m.hop+lerp(lerp(rest+.05*grip*settling,feed,peck),clamp(flying,-1.64,-.141)-peck*.066,bodyAir)-.028*abs(step)+beat*.073+care.body+(duo?clamp(duo.height*2.08,-.174,.094)*engaged:0)
 tilt+=a.sway.tilt+load.pitch*(1-.426*air)-.119*h.pace*h.board*(1-air)
 if(h.ceiling)tilt=lerp(tilt,h.angle,h.ceiling)
 if(b===0&&juggle)tilt+=.183*juggle.lift
 if(wall)tilt=lerp(tilt,climb.tilt,wall)
 for(const w of m.wings)w.restTilt=tilt
 const squash=move(a,'squash',flight?.impact??0,26,dt)
 const breath=sin(3.65*t+s)
 const bob=m.hop-.023*abs(restLeg)+.00536*breath+.016*abs(step)+.056*abs(beat)+r.bodyShift-air*.005*flap-.022*squash-compression+m.rise+care.bob+.019*launch+(duo?.skip||0)
 const thrust=air*(.025+.04*smoothstep(speed,.16,1.15))
 const wingAngle=(attitude*(.65-.45*flare)+.416*flare+.045*trim+.34*r.flow.chord)*air+.137*settling*(1-air)+.156*r.bodyPitch
 const wingPitch=move(a,'sweepPitch',wingAngle,fly?44:23,dt,wingAngle)

 const watch=a.regard
 const receive=(1-.989*load.look)*(1-(juggle?.focus||0))*(1-mood.focus)*(1-max(m.nap,m.yawn))*(1-air)*(1-preen)*(1-dance)*(1-peck)*(1-smoothstep(abs(turn),.084,.482))*(1-smoothstep(abs(look),.295,.831))
 const meet=move(a,'meet',watch?receive:0,watch?14.42:7.74,dt)
 if(watch)a.watch=watch
 const gaze=a.watch
 const interest=(1-.968*load.look)*(h.hop?.086:1)*(1-.97*m.itch)*(1-.983*(juggle?.focus||0))*(1-.914*care.lift)*(1-engaged)*(1-.92*m.nap)*(1-.888*meet)*(1-.91*air)*(1-.97*preen)*(1-.68*steps)*(1-.91*peck)*(1-.6*abs(turn))
 lookAround(a,t,dt,interest,air)
 const desired=(.213+.197*air)*load.aim*look+(1-air)*(.41*look*(1-.839*peck)+.028*breath-.103*balance-.069*steps+.052*scanning)+air*(attitude*.54+look*.19-.26+.076*flare)
 const up=clamp(desired-tilt,-.576,.928)+tilt
 const nod=lerp(up,gaze?.pitch||0,meet)+a.glance[0]*.84+call*.168+beat*(b===4?.31:.127)+m.nod+care.nod-.261*m.nap-peck*(.991-.65*air)
 const yaw=clamp(weather.look+.083*weather.toss+(juggle?.sideTurn||0)+mood.yaw+(1-mood.focus)*lerp(turn*(1-.83*preen),gaze?.yaw||0,meet)+a.glance[1]-.21*m.helloWing+.128*m.greet-.061*m.shiver+(.745+.186*m.nap)*m.tuck+.236*m.unfold+care.turn,-1.117,1.218)
 // Keep the horizon steady under a bank or a gust. Retain the little
 // sideways tilt of a curious bird only when settled on its feet.
 const levelEye=b<5?air:0
 const roll=-.073*restLeg+meet*(gaze?.roll||0)+bank*lerp(.155,b<5?.095:.246,air)+a.glance[2]+.027*sin(t*2+s)*(1-levelEye)+m.tilt+.283*love+care.roll
 const pose=a.pose??(a.pose={q:new T.Quaternion(),ready:false})
 const q=pose.q
 if(wall){
  const grip=climb.catch
  const gaze=lerp(.039+.31*look,climb.nod,grip)
  const pitch=lerp(nod,gaze,wall)
  const glance=lerp(yaw,climb.yaw,climb.lock)
  const lean=lerp(roll,climb.roll,.815*wall)
  target.setFromEuler(xform.set(pitch,glance,lean,'YXZ'))
 }else if(duo){
  const pitch=lerp(-.086,.024,grip)+duo.arc
  target.setFromEuler(xform.set(lerp(nod,pitch,engaged),lerp(yaw,duo.facing,engaged),lerp(roll,duo.roll,engaged),'YXZ'))
 }else{
  target.setFromEuler(xform.set(nod,yaw,roll,'ZXY'))
  if(m.doze>.001){
    // Once settled, yaw around the spine first, then lower the bill
    // towards the scapular feathers along the head's own axis.
    const gaze=1.529*m.tuck
    const down=-.516+.034*Math.sin(t*3.431+s)
    nestle.setFromEuler(xform.set(down,gaze,-.241*m.tuck,'YXZ'))
    target.slerp(nestle,m.doze)
  }
 }
 inverse.setFromEuler(xform.set(tilt,m.pelvis,bank,'ZYX')).invert()
 // Retain a fixation by moving last frame's head into the new torso
 // frame first. A local slerp alone would drag the eyes along with the
 // breast at liftoff. Let the gaze yield under load, then reacquire it.
 const previous=pose.frame??(pose.frame=new T.Quaternion())
 const fix=max(air,r.windup,r.push,settling)*(1-wall)*(1-.83*load.weight)
 prev.copy(q)
 if(fix&&pose.ready){
   offset.multiplyQuaternions(inverse,previous)
   if(abs(offset.w)>.955)q.premultiply(carry.identity().slerp(offset,.891*fix))
 }
 previous.copy(inverse).invert()
 target.premultiply(inverse)
 if(clean&&b!==5)target.slerp(clean.q,preen)
 if(a.scratch&&b!==5)target.slerp(a.scratch.q,m.itch)
 // Avoid a kink on cross-fades between emotes and abrupt landing.
 // Reserve some cervical travel for watching the inside of a bank.
 const reachInTurn=b<5?(b===0?.161:.204)*smoothstep(abs(bank),.15,.84)*(1-r.arrival)*(1-abs(r.twist)):0
 const maxAngle=lerp(1.297+.847*preen+.399*m.doze,.964+reachInTurn,air)
 const len=2*Math.acos(Math.min(1,Math.abs(target.w)))
 if(len>maxAngle)target.slerp(inverse.identity(),1-maxAngle/len)
 if(!pose.ready){pose.ready=true;q.copy(target)}
 else{
   // A tracking fixation must not whip the neck through the breast
   // when the player reverses yaw, or when a remote packet jumps.
   const angle=q.angleTo(target)
   const response=1-.354*load.weight+.667*load.motion
   const omega=(fly?10.94:peck>.01?14.79:8.61)*response
   q.slerp(target,min(1-exp(-(fly?19:25)*response*dt),omega*dt/max(.00001,angle)))
   stabilizeGaze(a,flight,air,dt,target,maxAngle)
   const shift=prev.angleTo(q)
   if(shift>omega*dt)q.slerp(prev,1-omega*dt/shift)
 }
 return Object.assign(pose,{m,r,weather,load,mood,care,launch,reach,support,restLeg,nibble,grip,balance,compression,stretch,settling,step,beat,show,peck,call,preen,love,dance,shake,bank,tilt,bob,thrust,wingPitch,flap,spread,air,attitude,slide,flare,squash})
}
