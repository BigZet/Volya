import {releasePhase} from './wingPulse'
import {wakeFrom} from './current'
import {heights,halfSpan} from './wingClearance'
import {steadyEyes,followBird,flightLens} from './chase'
import {readPlane} from './supportPlane'
import {brakeForClearance,strike} from './opticalBrake'
import {beginAir,readAir,readStroke} from './airSense'
import {indexAirspace,localTo} from './airspace'
import {reachSpace} from './wingClearance'
import {grasp} from './climbing'
import {roofMotion,attachRoof,hanging,releaseRoof} from './ceiling'
import {chargeHop,bounding,cancelHop} from './bound'
import {flyFigure} from './stunts'
import {paceWing} from './wingLine'
import {pullCable} from './towPhysics'
import {alongBranch,seatStep,catchBranch} from './landing'
import {readFeet,windUp,prepareLeap,releaseGrip} from './locomotion'
import {planApproach,approachPoint,thickness} from './flare'
import {neutral,jump,land} from './air'
import {runWater,touchSurface} from './skim'
import * as T from 'three'
import {V,mix} from './geo'
import {birds,cage,clamp,home,startPositions,rings,vortex} from './shared'

const damp=T.MathUtils.damp
export {heights}
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const toward=(a,b,rate,dt)=>a+wrap(b-a)*(1-Math.exp(-rate*dt))
const axes=['x','y','z']
const r=.062,eps=.0001
const wall=(x,y,z,w,h,d)=>[x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2]
const cageBox=[
 wall(-.95,1.81,3.15,.035,1.74,1.62),wall(.95,1.81,3.15,.035,1.74,1.62),
 wall(0,1.81,3.95,1.9,1.74,.027),
 wall(-.692,1.81,2.35,.514,1.74,.033),wall(.692,1.81,2.35,.514,1.74,.033),
 wall(0,1.025,2.35,.88,.17,.035),wall(0,2.471,2.35,.88,.4,.035)
]
const glazing=[-.08,.825,-4.584,1.42,3.11,-4.48]
const door=wall(0,1.69,2.35,.88,1.16,.039)
const openDoor=wall(-.547,1.69,1.925,.105,1.16,.807)

export function cast(boxes,limits,p,v,cap=1e4,radius=0){
 let nearest=cap
 for(let a=0;a<3;a++){
   const q=p[axes[a]],d=v[axes[a]]
   if(d>eps)nearest=Math.min(nearest,(limits[a+3]-radius-q)/d)
   if(d<-eps)nearest=Math.min(nearest,(limits[a]+radius-q)/d)
 }
 const extent=Math.max(Math.abs(v.x),Math.abs(v.z))*nearest+radius
 for(let box of localTo(boxes,p,extent)){
  let min=0,max=nearest
  for(let a=0;a<3;a++){
    const q=p[axes[a]],d=v[axes[a]],l=box[a]-radius,h=box[a+3]+radius
    if(Math.abs(d)<eps){if(q<=l||q>=h){max=-1;break}continue}
    let i=(l-q)/d,j=(h-q)/d
    min=Math.max(min,Math.min(i,j));max=Math.min(max,Math.max(i,j))
    if(max<min)break
  }
  if(max>=min&&min>eps)nearest=Math.min(nearest,min)
 }
 return Math.max(.01,nearest)
}
export class Flight{
 constructor(world,s,p,b,rot,on){
  this.p=V(...p);this.v=V();this.b=b;this.zone=s.zone;this.world=world
  this.on=on
  this.yaw=this.heading=rot?.[0]||0;this.pitch=rot?.[1]||0;this.lean=0
  this.fly=false;this.walk=false;this.fast=false;this.energy=1;this.land=0
  this.glide=0;this.dash=0;this.rise=0;this.flaps=0;this.feathers=0;this.step=0;this.slip=0
  this.updraft=false;this.limits=world.limits;this.attach(s)
  this.ground=this.below()
  this.fly=this.p.y>this.ground+.08
  this.arm=.6;neutral(this);this.occlude=false
  this.aimAssist=V();this.center=null;this.breath=0
 }
 attach(s){
   this.doorOpen=!!s.open;this.skylight=!!s.skylight
   this.boxes=this.zone?this.world.boxes:[...(s.skylight?this.world.boxes.filter(b=>!b.lid):this.world.boxes),...cageBox,s.open?openDoor:door,...(s.window?[]:[glazing])]
   this.cameraBoxes=this.zone?this.boxes:[...this.boxes,wall(-.588,1.873,2.689,.19,1.13,.19),wall(.65,1.671,3.641,.156,.78,.121),wall(-.651,1.177,2.732,.297,.29,.306),wall(.68,1.153,2.88,.274,.221,.279)]
   this.innerCam=this.zone?null:this.cameraBoxes.filter(b=>b!==cageBox[0]&&b!==cageBox[1]&&b!==cageBox[2])
   this.rails=null
   this.extraBoxes=this.world.cameraBoxes||[]
   const margin=this.zone?3.7:1.55
   indexAirspace(this.boxes,margin)
   indexAirspace(this.cameraBoxes,margin)
   if(this.innerCam)indexAirspace(this.innerCam,margin)
   indexAirspace(this.extraBoxes,margin)
   // A perch catches descending feet. It is too slender to act as a ceiling
   // for the entire bird: it can be stepped over or flown up past.
   this.rods=new Set(this.boxes.filter(b=>b.perch||!this.zone&&Math.abs((b[2]+b[5])*.5-3.38)<.004&&Math.abs(b[4]-1.52)<.003||!this.zone&&Math.abs((b[2]+b[5])*.5-2.675)<.004&&Math.abs(b[4]-1.321)<.003))
 }
 get height(){return heights[this.b]}
 get viewHeight(){return this.height*(this.eyeScale??(this.fly?.716:.846))}
 get caged(){
  const p=this.p
  return !this.zone&&Math.abs(p.x)<1.03&&p.y>.8&&p.y<2.62&&p.z>2.275&&p.z<4.015
 }
 get headingVector(){let t=this.yaw,a=this.pitch;return V(-Math.sin(t)*Math.cos(a),Math.sin(a),-Math.cos(t)*Math.cos(a))}
 below(pos=this.p){
  const {x,y,z}=pos
  let alt=Math.max(this.limits[1],this.world.terrain?.(x,z)??-100)
  for(let q of localTo(this.boxes,pos,.14)){
   if(q[4]>y+.007||q[4]<=alt)continue
   const near=this.rods.has(q)?.129:r
   if(x+r>q[0]+eps&&x-r<q[3]-eps&&z+near>q[2]+eps&&z-near<q[5]-eps)alt=q[4]
  }
  return alt
 }
 reset(p){
  this.p.fromArray(p||startPositions[this.zone]);this.v.set(0,0,0);this.heading=this.yaw=this.pitch=this.lean=this.land=0
  this.energy=1;this.rise=this.dash=this.bounce=this.flaps=this.glide=this.feathers=0;this.arm=.46
  this.seat=this.dock=this.perched=null;this.ignoreSeat=.12;this.center=null;this.ground=this.below();this.fly=this.p.y>this.ground+.08;neutral(this)
 }
 look(x,y){
  if(this.freeAim){this.orbit=wrap(this.orbit-x);this.orbitPitch=clamp(this.orbitPitch-y,-1.23-this.pitch,1.23-this.pitch);return}
  this.yaw=wrap(this.yaw-x)
  this.pitch=clamp(this.pitch-y,-1.47,1.47)
 }
 moveAxis(a,d){
  if(!d)return
  const {p,v,limits}=this
  const key=axes[a],h=this.height*(this.fly?.859:1),pd=p[key]
  const lo=a===1?0:r,hi=a===1?h:r
  let target=clamp(pd+d,limits[a]+lo,limits[a+3]-hi)
  let contact=null
  for(let b of localTo(this.boxes,p,.14+(a===1?0:Math.abs(d)))){
    const rod=this.rods.has(b)
    if(rod&&(a!==1||d>=0))continue
    const depth=rod?.129:r
    if(a!==0&&(p.x+r<=b[0]+eps||p.x-r>=b[3]-eps))continue
    if(a!==1&&(p.y+h<=b[1]+eps||p.y>=b[4]-eps))continue
    if(a!==2&&(p.z+depth<=b[2]+eps||p.z-depth>=b[5]-eps))continue
    const next=d>0?b[a]-hi:b[a+3]+lo
    if((d>0&&pd<=next+eps&&target>next)||(d<0&&pd>=next-eps&&target<next)){
     if(a!==1&&!this.fly&&b[4]-p.y<.046&&b[4]-p.y>eps){p.y=b[4];continue}
     target=next;contact=b
    }
  }
  if(Math.abs(target-pd-d)>.00001){
   if(a===1&&d<0){
    if(this.fly)this.perched=this.rods.has(contact)?contact:null
    land(this,target)
   }
   else{const speed=v[key];v[key]=0;strike(this,a,speed)}
  }
  p[key]=target
 }
 skill(mode){
   if(hanging(this)&&['rise','dash'].includes(mode))releaseRoof(this)
   if(this.seat&&['rise','dash'].includes(mode))this.unseat()
   if(mode==='dash'){
    this.dash=.34;this.fly=true
    this.v.copy(this.headingVector).multiplyScalar([4.3,20,9][this.zone]);this.v.y+=.38
   }else if(mode==='rise'){
    this.rise=.48;this.fly=true
   }else if(mode==='restore'){this.energy=1;this.slip=5}
 }
 unseat(kick=false){
  if(!this.seat)return
  this.seat=this.perched=null
  this.ignoreSeat=.442
  if(kick)this.takeoff()
 }
 takeoff(inherit){
  this.unseat()
  if(inherit&&!this.fly){
   // A moving deck contributes its velocity exactly once. Its departure
   // stance has already played through to the catch, just like a rail.
   releaseGrip(this,0,releasePhase)
   this.drive.phase=2*Math.PI*releasePhase
   this.drive.rate=0
  }else jump(this)
  if(inherit){
   this.v.x+=clamp(inherit.x||0,-38,38);this.v.y+=clamp(inherit.y||0,-19,19);this.v.z+=clamp(inherit.z||0,-38,38)
   this.inherit=.55;this.pushTime=.213;this.drive.push=1;this.ignoreSeat=.413
  }
 }
 hop(){return chargeHop(this)}
 flap(){
  if(hanging(this)){releaseRoof(this,true);return}
  if(this.bound)cancelHop(this)
  if(this.dock&&this.goAround())return
  if(this.launching||this.queued){
   // Keep one early tap for the next recovery without letting long
   // inputs pay for a cascade of strokes after the key is released.
   if(this.control<=0){this.buffered=1;this.control=.058}
   return
  }
  if(!this.fly){prepareLeap(this);this.control=.05;return}
  this.queued=true;this.control=.051
 }
 settle(place,yaw=null,choice=null){
  if(this.bound||hanging(this)||this.fallingOff>0)return false
  if(choice?.ceiling)yaw=choice.facing
  const to=V(...place)
  const d=planApproach(this,to,yaw,choice)
  if(!d)return false
  if(d.distance<.039&&!this.fly&&!choice?.line&&!choice?.cling&&!choice?.ceiling)return true
  // A directed hop starts on the old support. Keep the claws attached
  // until the crouch has finished, even when Z was only tapped.
  if(!this.fly&&d.distance>.083){
   prepareLeap(this)
   d.crouch=true
   d.phase=0
  }else{
   this.unseat()
   this.perched=null
   this.fly=true
  }
  this.dock=d
  this.figure=null
  this.queued=this.walk=this.fast=false;this.buffered=0
  this.surf=this.skipRise=0
  this.stroke=-1
  this.dash=this.rise=0
  return true
 }
 goAround(){
  const d=this.dock,a=this.drive
  if(d.crouch){this.dock=null;return true}
  // Once the toes are fully extended, finish the last few centimetres
  // and rebound on the existing downstroke. Clearing the target here
  // used to send the feet and wing straight through a thin rail.
  const final=d.choice?.line&&!d.choice?.cling&&!d.choice?.ceiling
  if(final){
   const remaining=d.duration-d.time
   const gap=this.p.y-d.to.y
   const distance=Math.hypot(this.p.x-d.to.x,this.p.z-d.to.z)
   // Predict contact while the hand is still returning. At indoor
   // speeds a late, short hop is committed earlier than a fast pass.
   const recovery=this.zone===1?.136:this.zone===2?.184:.246
   const catchable=gap>=-.016&&gap+this.v.y*remaining-2.86*remaining*remaining<.043
   const close=distance<(this.zone?.996:.674)&&remaining<recovery&&remaining<d.duration*.526
   if(remaining<=Math.min(.098,d.duration*.392)||close&&catchable){
    d.relaunch=true;this.control=.051
    return true
   }
  }
  this.dock=null;this.grace=.164;this.ignoreSeat=.397
  this.toeReach=a.reach
  this.nextPredict=0
  if(a.rate>1&&this.fly){
   const phase=a.phase/(2*Math.PI)
   if(phase<.463){
    this.releaseStroke=phase
    this.wings.port.arc=this.wings.starboard.arc=phase
   }else{
    // Finish the recovery before spending the new tap. Never rewind
    // the wing to the start in the middle of a loaded stroke.
    this.stroke=phase;this.period=this.duration=clamp(2*Math.PI/a.rate,.15,.371)
    this.effort=.85;this.firstPulse=this.overrun=0
    this.entryGlide=0;this.recoveryGlide=null
    this.pulse=null
    this.wings.port.arc=this.wings.starboard.arc=phase
   }
  }
  return false
 }
 glideToPerch(dt,keys){
  const d=this.dock
  if(!d)return false
  if(keys.up&&!d.relaunch){
   if(!this.goAround()){this.queued=true;return false}
  }else if(!d.choice&&(keys.down||keys.forward||keys.right)){
   this.dock=null;this.drive.reach=0;return false
  }
  const elapsed=Math.min(dt,d.duration-d.time)
  d.time+=elapsed
  const t=clamp(d.time/d.duration,0,1)
  const before=this.p.clone()
  approachPoint(d,t,this.p)
  const oldCourse=Math.atan2(-this.v.x,-this.v.z)
  this.v.subVectors(this.p,before).divideScalar(Math.max(elapsed,.00001))
  this.speed=Math.hypot(this.v.x,this.v.z)
  const flare=T.MathUtils.smoothstep(t,.29,.93)
  if(d.yaw!=null)this.heading=toward(this.heading,d.yaw,9.3,dt)
  else{
   const course=this.speed>.07?Math.atan2(-this.v.x,-this.v.z):this.heading
   const goal=d.face=d.choice?.cling?.yaw??(d.choice?.line?alongBranch(d.choice.line,this.yaw,d.face):this.yaw)
   const target=toward(course,goal,1,flare*5)
   this.heading=wrap(this.heading+clamp(wrap(target-this.heading)*(1-Math.exp(-12.8*dt)),-dt*9.21,dt*9.21))
  }
  const arc=wrap(Math.atan2(-this.v.x,-this.v.z)-oldCourse)/Math.max(dt,.00001)
  const bank=d.entry?clamp(-Math.atan2(arc*this.speed,this.zone?16:6),-.54,.54)*(1-flare):0
  this.lean=damp(this.lean,bank,11+flare*14,dt)
  this.glide=damp(this.glide,.018,d.entry?19:31,dt)
  this.tuck=damp(this.tuck,0,18,dt);this.pitchEffort=damp(this.pitchEffort,0,14,dt)
  this.fly=true;this.land=this.flare=flare
  const a=this.drive
  const w=2*Math.PI*d.cycles
  const begin=clamp(d.startRate*d.duration/w,.56,1.63),end=.734
  const u=t*(begin+t*(3-2*begin-end+t*(begin+end-2)))
  a.phase=(d.phase+w*u)%(2*Math.PI)
  a.rate=w*(begin+t*(6-4*begin-2*end+3*t*(begin+end-2)))/d.duration
  a.span=d.span
  a.path=damp(a.path,clamp(Math.atan2(this.v.y,Math.max(this.speed,.636)),-.62,.48)*(1-flare*.78),13,dt)
  a.look=clamp(wrap(this.yaw-this.heading+this.orbit),-1.09,1.09)
  a.brake=this.land;a.impact=0
  a.reach=T.MathUtils.smoothstep(d.time,d.duration-Math.min(.263,d.duration*.8),d.duration-.027)
  a.supportRadius=thickness(d.choice?.line)
  if(d.choice?.toes)a.reach=Math.max(a.reach,.69+.31*flare)
  if(d.choice?.ceiling){
   a.invert=T.MathUtils.smoothstep(t,.145,.934)
   a.reach=a.invert;a.span=.77-.41*a.invert
   a.climb=0;a.gripDistance=.005;a.supportRadius=.005
  }
  if(d.choice?.cling){
   a.climb=T.MathUtils.smoothstep(t,.39,.977)
   a.gripDistance=d.choice.grip
  }
  a.cruise=this.speed/Math.max(this.zone?6:1.2,this.cruise)
  this.ground=this.below()
  if(t>=1){
   this.p.copy(d.to)
   land(this,d.to.y)
   a.impact=Math.max(a.impact,.217+.348*clamp(d.speed/(this.zone?14:3),0,1))
   this.seat=d.choice?.line||d.choice?.cling?{...d.choice,time:0,released:false,facing:d.face}:null
   this.dock=null;this.land=0;a.reach=Number(!!this.seat)
   this.v.set(0,0,0)
   if(d.relaunch){
    this.unseat()
    this.ignoreSeat=.418
    this.toeReach=a.reach=1
    this.wasHeld=!!keys.up
    releaseGrip(this,keys.forward||0,clamp(a.phase/(2*Math.PI),.173,.382))
    this.control=.062
   }else if(d.choice?.ceiling)attachRoof(this,d.choice)
   else if(this.seat?.cling)grasp(this,this.seat)
   else if(this.seat){this.ground=this.p.y;this.on('seat',this.seat.label)}
  }
  return true
 }
 formation(dt,players,id,serverNow){
  // A narrow wake that broadens a little behind either wing. Test alignment
  // against velocity as well as gaze so braking or flying past won't qualify.
  let best=Infinity,leader=null,age=0
  // A low ground speed in a strong headwind is still a lifting wing.
  // Exclude vertical dives, hovering or braking over the same ground.
  const air=this.airAge||this.airSpeed?Math.sqrt(Math.max(0,this.airSpeed**2-this.relativeY**2)):this.speed
  if(this.fly&&!this.caged&&this.speed>.22*this.cruise&&air>.47*this.cruise&&this.brake<.48&&this.tuck<.65){
   const span=[2.71,13.48,8.61][this.zone]
   for(const mate of players.values()){
    const q=mate.motion
    if(mate.id===id||!(mate.flags&1)||!q||q.cruise<=.22||q.brake>=.48)continue
    // cruise is already normalised by this leader's local trim speed.
    // Older senders may only report that ratio.
    const head=q.groundSpeed>.06?(q.windHead||0)/q.groundSpeed:0
    if(q.cruise*(1+head)<.49)continue
    const dx=mate.goal.x-this.p.x,dy=mate.goal.y-this.p.y,dz=mate.goal.z-this.p.z
    const sx=-Math.sin(mate.turn),sz=-Math.cos(mate.turn)
    const along=dx*sx+dz*sz,lateral=Math.abs(dx*sz-dz*sx)
    // The last network sample can be less than one body length
    // ahead even though the leader has already moved on. The plume
    // travels in the air since emission, not since message delivery.
    const tip=halfSpan[mate.bird]??halfSpan[0]
    const ahead=.096*(tip+halfSpan[this.b])
    if(along<ahead||along>span||along>best||lateral>span*.14+.25*along)continue
    const points=mate.path?.points
    const lag=points?.length&&Number.isFinite(serverNow)?Math.max(0,(serverNow-points[points.length-1].s)*.001):0
    if(lag>.308)continue
    if(Math.abs(dy)>span*.127+.18*along||this.v.x*sx+this.v.z*sz<this.speed*.74)continue
    const sight=V(dx,dy,dz),d=sight.length()
    if(cast(this.boxes,this.limits,this.p,sight.normalize(),d)<d-.1)continue
    leader=mate;best=along;age=lag
   }
  }
  wakeFrom(this,leader,best,dt,age)
  if(leader){
   this.draft=.46;this.leader=leader.name
   this.wakeSpeed=leader.motion.cruise*birds[leader.bird].speed/birds[this.b].speed
  }
  this.slipstream=damp(this.slipstream,this.draft>0?1:0,5,dt)
  if(this.draft<=0)this.leader=''
 }
 shoulders(dt){reachSpace(this,dt)}
 // While aimed through an open door the bird levels off before the
 // lintel. Divert excess lift into forward motion. The feet and wings still
 // have to clear the physical gap, and the player can always turn away.
 doorway(dt,keys){
  const {p,v}=this
  if(!this.fly||keys.down||!(keys.forward>.08)||p.z<2.12||p.z>3.83||p.y<.917||p.y>2.613)return
  const x=p.x,d=p.z-2.35,side=keys.right||0
  const ahead=Math.cos(this.yaw),across=Math.sin(this.yaw)
  if(ahead<.712||Math.abs(this.pitch)>.79||Math.abs(side)>.31)return
  const aim=x-across*Math.max(0,d)/ahead
  if(Math.abs(aim)>.56||Math.abs(x)>.69)return
  const w=T.MathUtils.smoothstep(p.z,2.12,2.294)*(1-T.MathUtils.smoothstep(p.z,3.314,3.83))
  const safeY=1.704+(.318-this.height)*.64
  const maxRate=Math.max(-1.42,(safeY-p.y)*4.78)
  const extra=Math.max(0,v.y-maxRate)
  if(extra>0){
   v.y-=extra*w
   v.z-=Math.min(Math.max(0,.33+v.z*.15),extra*dt*1.47)*w
  }
  if(d>-.043&&p.y>1.054&&v.z<-.046){
   const near=Math.max(.18,d)
   const wish=-x/near*Math.max(.335,-v.z)
   const adjust=clamp(Math.abs(aim)*2.12,0,.89)
   const align=clamp(wish,-.83,.83)
   v.x=damp(v.x,align,w*adjust*8.83,dt)
  }
  if(d>-.055&&p.y<1.191&&p.y>1.11&&v.y<0)v.y=Math.max(-.592,(1.125-p.y)*3.7)
 }
 stepPhysics(dt,keys,s){
  if(!(dt>0))return
  const {x,y,z}=this.p,old=this.heading,air=this.fly
  this.bumpWait=Math.max(0,(this.bumpWait||0)-dt)
  beginAir(this,dt,s)
  readStroke(this,dt,keys)
  if(!roofMotion(this,dt,keys)&&!bounding(this,dt,keys)&&!windUp(this,dt,keys))this.travel(dt,keys,s)
  readFeet(this,dt,x,y,z,old,air)
  readAir(this,dt)
  readPlane(this)
 }
 travel(dt,keys,s){
  const {p,v,zone}=this
  this.ignoreSeat=Math.max(0,(this.ignoreSeat||0)-dt)
  catchBranch(this,dt,keys)
  if(this.glideToPerch(dt,keys)||seatStep(this,dt,keys)){flyFigure(this,dt);return}
  runWater(this,dt,this.figure?{...keys,up:0,down:0,assist:2}:keys,s)
  flyFigure(this,dt)
  if(keys.line)paceWing(this,dt,keys.line)
  if(keys.tow)pullCable(this,dt,keys.tow)
  if(!zone&&s.open)this.doorway(dt,keys)
  brakeForClearance(this,dt,keys)
  const stride=v.length()*dt,sub=Math.max(1,Math.ceil(stride/(zone?.178:.038)))
  for(let j=0;j<sub;j++){
   this.moveAxis(0,v.x*dt/sub);this.moveAxis(2,v.z*dt/sub);this.moveAxis(1,v.y*dt/sub)
   if(this.world.terrain){
    const base=this.world.terrain(p.x,p.z)
    if(p.y<base){
     if(this.fly&&v.y<=0&&!this.world.waterAt?.(p.x,p.z))land(this,base)
     p.y=base;v.y=Math.max(0,v.y)
    }
    if(p.y<=this.world.waterLevel+.047&&this.world.waterAt?.(p.x,p.z)&&!this.bounce&&!this.surf&&!this.skipRise)touchSurface(this,keys)
   }
  }
  if(!this.fly&&!this.walk&&!this.perched){
   for(let pole of this.rods)if(Math.abs(p.y-pole[4])<.003&&p.x>pole[0]-.034&&p.x<pole[3]+.034&&p.z>=pole[2]-.126&&p.z<=pole[5]+.126){this.perched=pole;break}
  }
  if(this.perched){
   let b=this.perched
   if(this.fly||this.walk||Math.abs(p.y-b[4])>.003||p.x<b[0]-.065||p.x>b[3]+.065||p.z<b[2]-.13||p.z>b[5]+.13)this.perched=null
   else p.z=damp(p.z,(b[2]+b[5])*.5,13,dt)
  }
  this.ground=this.below()
  const above=p.y-this.ground
  this.land=this.fly?this.flare:0
  this.drive.reach=this.surf?1:this.fly?this.flare:Number(!!this.perched)
  this.drive.supportRadius=this.perched&&!this.perched.id?clamp((this.perched[4]-this.perched[1])*.5||.023,.008,.072):0
  this.floorMargin=this.fly&&!this.dash&&!this.flaps&&!keys.up&&!this.queued&&!this.grace ? .014 : 0
  if(above<this.floorMargin&&this.floorMargin&&v.y<-.029&&!this.world.waterAt?.(p.x,p.z))land(this,this.ground)
  if(!this.zone&&!s.open){
    p.x=clamp(p.x,-.866,.866);p.y=clamp(p.y,.94,2.618-this.height*.857);p.z=clamp(p.z,2.435,3.866)
  }
  if(!zone&&s.window&&p.z<-5.78&&this.fly&&keys.forward>.18&&!s.depart&&this.feathers>.05&&!this.windowCheck){this.windowCheck=.92;this.on('exit')}
  this.windowCheck=Math.max(0,(this.windowCheck||0)-dt)
  if(zone===1&&s.beacon&&s.vanes.every(Boolean)&&rings[s.rings]&&p.distanceTo(V(...rings[s.rings]))<4.12)this.on('ring',s.rings)
  if(!Number.isFinite(p.lengthSq()))this.reset()
 }
 get flags(){return 32*Number(!!(this.seat||this.perched))+Number(this.fly)+2*Number(this.walk)+4*Number(this.fast)+8*Number(this.glide>.4)+16*Number(this.land>.1)}
 packet(){
  const p=this.p,{phase,rate,path,look,brake,impact,cruise,span}=this.drive
  return {t:'move',zone:this.zone,a:[p.x,p.y,p.z,this.heading,this.pitch,this.flags].map(v=>Math.round(v*10000)*.0001),
    motion:[phase,rate,path,look,brake,impact,cruise,span,this.lean,this.land,this.glide,this.drive.across??0,this.drive.along??1,this.drive.strideSpeed??19,Number(!!this.perched?.id),this.drive.reach||0,this.drive.supportRadius||0,
     this.drive.groundSpeed,this.drive.verticalSpeed,this.drive.clearance,this.drive.launch,this.drive.push,this.drive.yawSpeed,this.drive.surf,this.drive.stride,this.drive.landingTime,
     this.drive.climb,this.drive.grabPhase,this.drive.grabX,this.drive.grabY,this.drive.gripDistance,this.drive.twist,this.drive.candle,this.drive.leftRoom??1,this.drive.rightRoom??1,this.drive.invert??0,this.drive.hopTime??-1,
     this.drive.pressure,this.drive.incidence,this.drive.slip,this.drive.power,this.drive.load,
     this.drive.grade,this.drive.rodYaw,this.drive.groundRoll,this.drive.groundPitch,this.drive.lip,this.drive.lipYaw,
     this.drive.strokeForce,this.drive.recoil,this.drive.windHead,this.drive.windCross,this.drive.upflow,
     this.drive.leftLoad,this.drive.rightLoad,this.drive.leftDrag,this.drive.rightDrag,this.drive.leftLag,this.drive.rightLag,
     this.drive.leftTwist,this.drive.rightTwist,this.drive.gustBend,this.drive.gustPitch].map(v=>Math.round(v*1000)/1000)}
 }
 frontCamera(cam,dt,prefs,t,bob,radius){
  // Camera only. The bird and its controls stay on their original bearing.
  const h=this.height,focus=this.p.clone()
  const hanging=this.drive.invert||0
  focus.y+=h*(this.fly?.544:.555)+bob-.488*(this.headMotion?.chest||0)+(this.hat?.015:0)+hanging*(.053-.107*h)
  const sin=Math.sin(t),cos=Math.cos(t)
  const pitch=clamp(mix(.17+this.pitch*.6,-.251-this.pitch*.37,hanging)+this.orbitPitch,-1.25,1.30)
  const size=this.fly?Math.max(2.74,4.46/Math.max(.85,cam.aspect)):2.02
  const length=Math.max(.355,h*size*radius)
  const out=V()
  const clearance=(elevation)=>{
    const horiz=Math.cos(elevation)
    out.set(-sin*horiz,Math.sin(elevation),-cos*horiz)
    let d=cast(this.cameraBoxes,this.limits,focus,out,length,.029)
    if(this.extraBoxes.length)d=cast(this.extraBoxes,this.limits,focus,out,d,.029)
    if(this.world.terrain){
     for(let k=.06;k<d+.08;k+=.08){
      const n=Math.min(k,d)
      if(focus.y+out.y*n<this.world.terrain(focus.x+out.x*n,focus.z+out.z*n)+.036){d=Math.max(.01,n-.08);break}
     }
    }
    return d
  }
  // When a wall is close to the beak, lift the boom towards the crown
  // instead of switching to the opposing first-person view.
  const near=Math.min(length,Math.max(.335,h*1.48))
  let angle=pitch,space=clearance(angle)
  if(space<near){
    const lift=Math.acos(clamp(space*Math.cos(pitch)/near*.98,0,1))
    const raised=clearance(lift)
    if(raised>space){angle=lift;space=raised}
    if(space<near||hanging>.22){
     // Use the free volume below a branch or the roof of the cage.
     // Keep the azimuth fixed, even with the back against a corner.
     for(const a of [-lift,-1.255,-1.431]){
      const down=clearance(a)
      if(down>space+.013){angle=a;space=down}
      if(space>=near)break
     }
    }
    clearance(angle)
  }
  if(this.frontAngle!=null&&Math.abs(angle-this.frontAngle)>.0005){
    const eased=damp(this.frontAngle,angle,11,dt)
    const room=clearance(eased)
    if(room>=Math.min(near,space)*.94){angle=eased;space=room}
    else clearance(angle)
  }
  this.frontArm=Math.min(space,damp(this.frontArm??space,space,10,dt))
  this.frontAngle=angle
  this.arm=this.frontArm;this.subject=true;this.occlude=false
  cam.position.copy(focus).addScaledVector(out,this.arm)
  cam.rotation.set(-angle,t+Math.PI,0,'YXZ')
  cam.fov=clamp(prefs.fov*.72,45,72)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 camera(cam,dt,prefs,hittime=1,soft=1){
  const q=this.p
  if(!this.freeAim){
    this.orbit=toward(this.orbit,0,11,dt)
    this.orbitPitch=damp(this.orbitPitch,0,11,dt)
  }
  const a=clamp(this.pitch+this.orbitPitch,-1.489,1.489),t=this.yaw+this.orbit
  const head=steadyEyes(this,dt,prefs.sway),h=this.viewHeight
  const peck=hittime<=.351?Math.sin(Math.PI*clamp(hittime/.351,0,1))**2:0
  const view=V(-Math.sin(t)*Math.cos(a),Math.sin(a),-Math.cos(t)*Math.cos(a))
  const radius=clamp((prefs.zoom??100)/100,.56,1.86)
  if(this.world.cageCutaway)this.world.cageCutaway.value=0
  if(prefs.cam===2)return this.frontCamera(cam,dt,prefs,t,head.bob,radius)
  this.frontAngle=this.frontArm=null
  cam.fov=flightLens(this,dt,prefs)
  const subj=prefs.cam===1&&followBird(this,cam,dt,prefs,t,a,head.bob,radius,view,cast)
  if(!subj){
   const origin=V(q.x,q.y+h+head.bob-peck*.02,q.z)
   this.occlude=!!prefs.cam
   const beak=this.height*(.226+.069*this.liftBody)+head.thrust
   const push=cast(this.cameraBoxes,this.limits,origin,view,beak,.024)
   cam.position.copy(origin).addScaledVector(view,push)
   cam.position.x+=Math.cos(t)*head.side
   cam.position.z-=Math.sin(t)*head.side
  }
  const bank=prefs.sway?-this.lean*(subj?.119:.053)-head.gust*(subj?.894:.607):0
  this.camBank=damp(this.camBank||0,bank,11.8,dt)
  cam.rotation.set(a-peck*(subj?.014:.061),t,this.camBank,'YXZ')
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  this.subject=subj
 }
}
