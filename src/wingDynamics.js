import {clamp} from './shared'
import {halfSpan} from './wingClearance'
import {delivered} from './wingPulse'
import {gustAt} from './airshed'
const {abs,min,max,sin,cos,sqrt,exp,hypot,PI}=Math
const TAU=2*PI
const wing=sign=>({sign,up:0,head:0,lag:0,load:0,drag:0,press:0,arc:0,weight:0,skirt:0,bankLimit:1,safeBank:1,floor:0,
 station:{x:0,y:0,z:0},gust:{x:0,y:0,z:0}})
export function initWings(f){
 f.wings={port:wing(-1),starboard:wing(1),moment:0,trim:0,efficiency:1}
 const a=f.drive
 a.leftLoad=a.rightLoad=a.leftDrag=a.rightDrag=a.leftLag=a.rightLag=0
}

// Sample the flow away from the centre of mass. In uniform air both
// stations see exactly the same stream. A shear layer, a sloping gust
// or a trailing vortex can pass under just one wing.
function station(f,s,w,reach,cs,sn,c,b,dt){
 const p=w.station, arm=w.sign*reach*(w.sign<0?f.drive.leftRoom:f.drive.rightRoom)
 p.x=f.p.x+arm*c*cs;p.y=f.p.y+arm*b;p.z=f.p.z-arm*c*sn
 const raw=f.world.airAt
 const now=f.airTime==null?0:f.airTime-1000*dt
 const v=raw?raw(p,now,s,w.gust):gustAt(f.zone,p,now,s,w.gust)
 w.up=v.y
 w.head=v.x*sn+v.z*cs
}
export function wingFlow(f,dt,s){
 const {port:l,starboard:r}=f.wings
 if((f.airTime==null&&!f.world.airAt)||!f.fly||f.dock||f.caged||f.surf){
   l.up=r.up=l.head=r.head=0
   return
 }
 const reach=.68*halfSpan[f.b]*f.drive.span
 const cs=cos(f.heading),sn=sin(f.heading),b=-sin(f.lean),c=cos(f.lean)
 station(f,s,l,reach,cs,sn,c,b,dt)
 station(f,s,r,reach,cs,sn,c,b,dt)
 // Subtract the common flow already included in air-relative velocity.
 const heave=.5*(l.up-r.up)-f.wake.turn*3.846
 const head=.5*(l.head-r.head)
 l.up=heave;r.up=-heave
 l.head=head;r.head=-head
}

// Time-shift each catch independently. Integrating between successive
// phases, rather than multiplying a sampled sine by dt, preserves the
// total impulse even if a lag changes part way through a wingbeat.
export function strokeWork(f,start,end){
 const {port:l,starboard:r}=f.wings
 const a=start===0||abs(start-l.arc)>.107?start:l.arc
 const b=start===0||abs(start-r.arc)>.107?start:r.arc
 l.arc=end===1?1:max(a,end+l.lag/TAU)
 r.arc=end===1?1:max(b,end+r.lag/TAU)
 const left=delivered(a,l.arc),right=delivered(b,r.arc)
 l.press=left;r.press=right
 return .5*(left+right)
}

// Each wing has its own local airspeed. The outside wing travels farther
// on a turn. A rolling wing moving down into the air sees positive extra
// incidence, opposing roll. The shoulder feathers against this moment.
function panel(f,w,speed,ref,arm,pressure,cross,control,cycle,dt){
 const side=w.sign
 const room=side<0?f.drive.leftRoom:f.drive.rightRoom
 const moving=arm*side
 const along=w.head+moving*f.bankVelocity-.178*side*cross
 const normal=w.up+moving*f.rollRate*cos(f.lean)
 const speedScale=max(.37*ref,speed)
 const differential=clamp(along/speedScale,-.47,.47)
 const alpha=clamp(normal/speedScale,-.35,.35)
 const local=clamp((1+differential)**2*(1+1.94*alpha),.19,1.97)
 const sweep=cycle?(w.press*cycle):0
 const inner=.40+.60*room
 const effort=(1-side*control)*inner
 const rate=1-exp(-dt*(27+11*sweep))
 const potential=(local*pressure+(1-pressure))*(1+.249*w.skirt)
 const force=(potential*effort+.31*sweep*effort)
 w.weight+=rate*(force-w.weight)
 const lag=clamp(-.084*(potential-1)-.116*side*control-.056*(1-room)+.041*side*f.lean,-.208,.208)
 w.lag+=(lag-w.lag)*(1-exp(-dt*29.7))
 w.drag+=(clamp((.274-.127*w.skirt+.168*f.brake+.154*f.tuck)*local*min(1.69,f.drive.pressure)
   +.442*alpha-.516*sweep+.086*side*cross/speedScale,-1,1)-w.drag)*rate
 return force
}

export function bankWings(f,dt,bank,speed,k,stiff,inertia,area,turnPower){
 const wings=f.wings,{port:l,starboard:r}=wings
 const error=clamp(bank,-l.bankLimit,r.bankLimit)-f.lean
 const arm=.635*halfSpan[f.b]*f.drive.span
 const ref=speed/max(.001,k)||f.cruise||1
 const cross=(f.wind.x-f.v.x)*cos(f.heading)-(f.wind.z-f.v.z)*sin(f.heading)
 const pressure=clamp(.17+1.03*k,0,1)
 const cycle=f.stroke>=0?f.duration/(3.858*dt):0
 // Feed-forward differential feathering to roll in or out, plus small
 // corrective trim to hold the bank once a turn is established.
 const control=clamp(.889*error-.017*f.rollRate-.104*f.lean+.18*wings.trim,-.565,.565)
 const left=panel(f,l,speed,ref,arm,pressure,cross,control,cycle,dt)
 const right=panel(f,r,speed,ref,arm,pressure,cross,control,cycle,dt)
 const diff=.5*(left-right)
 const response=clamp(.728+.279*area-.151*f.tuck+.119*min(turnPower,1),.54,1.16)
 const moment=clamp(diff,-.733,.733)*response
 wings.moment=moment
 wings.trim=clamp(wings.trim+dt*(2.45*error-1.6*wings.trim),-.37,.37)
 const rate=stiff/sqrt(inertia)
 // Control is differential lift. The tail and body damp the roll; an
 // asymmetric load continues to rotate the bird after input stops.
 const accel=(157*moment+84*error)*rate*rate
 const damping=(17.83+3.46*pressure)*rate
 const k1=exp(-damping*dt)
 f.rollRate=clamp(f.rollRate*k1+accel/damping*(1-k1),-6.94,6.94)
 f.lean=clamp(f.lean+dt*f.rollRate,-.966,.966)
 wings.efficiency=clamp(1-.19*abs(l.weight-r.weight)*(.54+.46*min(1,k)),.82,1)
}
export function readWings(f,dt){
 const a=f.drive,{port:l,starboard:r}=f.wings
 let total=0
 if(f.fly){
  const normal=hypot(max(0,f.liftAim),f.bend)
  const powered=a.strokeForce*1.52
  total=f.dock?min(1.74,a.load*.716+powered*.47):min(2.17,normal+powered)
  if(f.brake>.03||f.surf)total=max(total,min(1.63,a.load))
 }else{
  total=f.launching?.37*a.launch:0
 }
 const bias=clamp((l.weight-r.weight)/max(.37,l.weight+r.weight),-.668,.668)
 const speed=1-exp(-dt*(f.fly?38:17))
 l.load+=speed*(min(2.2,total*(1+bias))-l.load)
 r.load+=speed*(min(2.2,total*(1-bias))-r.load)
 if(!f.fly||f.dock){
  const decay=exp(-dt*16)
  l.weight*=decay;r.weight*=decay
  l.lag*=decay;r.lag*=decay
  l.drag*=decay;r.drag*=decay
  f.wings.trim*=decay
  f.wings.efficiency=1
 }
 a.leftLoad=l.load;a.rightLoad=r.load
 a.leftDrag=l.drag;a.rightDrag=r.drag
 a.leftLag=l.lag;a.rightLag=r.lag
}