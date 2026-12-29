import {MathUtils} from 'three'
import {clamp} from './shared'
import {readFlow} from './upstroke'
const {abs,PI,sin,cos,min,max}=Math
const {damp,lerp,smoothstep:ease}=MathUtils
const pulse=x=>sin(PI*clamp(x,0,1))**2
const agility=[1,.867,.78,.92,.968,.888]

// Motion on either side of the airborne flag. The last upstroke and
// the brief balancing sweep after contact share one continuous phase.
// Times are visual seconds; the smaller species recover more quickly.
export function transfer(a,flight,fly,landing,dt){
 const r=a.transfer??(a.transfer={}),scale=agility[a.b]
 if(!fly&&a.inAir)r.shock=clamp(.268+(flight?.impact||0)*.779,.24,1)
 // At a directed departure the feet produce a shorter impulse than
 // in a free takeoff. The hand still has the same speed at release.
 // Keep the first power stroke continuous while body support transfers.
 if(fly&&!a.inAir){
   r.departing=ease(r.windup||0,.338,.823)
   r.departure=0
 }else if(fly)r.departure=(r.departure||0)+dt/scale
 else r.departing=0
 const wind=r.windup=fly?0:clamp(flight?.launch||0,0,1)
 // A late cancellation can touch a perch and leave on the next
 // simulation step without toggling fly. Preserve that last braking
 // sweep and let the body rock through the feet before pushing again.
 const rawPush=fly?(flight?.push||0):0
 if(fly&&a.inAir&&rawPush>.024&&rawPush>(r.lastPush||0)&&r.braking>.168&&r.bounce==null){
   r.bounce=0
   r.received=r.braking
 }else if(fly&&r.bounce!=null&&(rawPush||r.bounce<.244))r.bounce+=dt/scale
 else r.bounce=undefined
 r.lastPush=rawPush
 const springing=r.bounce!=null
 const push=r.push=springing?rawPush*ease(r.bounce,.004,.083):rawPush
 r.extension=springing?0:max(push,(r.departing||0)*(1-ease(r.departure||0,.0,.144)))
 const load=pulse(wind**.897)
 const take=wind||push
 const spring=push||ease(wind,.647,1)
 const downTime=r.since=fly?2:a.landingAge/scale
 const surf=r.surf=damp(r.surf||0,fly?(flight?.surf||0):0,23,dt)
 const eta=flight?.landingTime
 const before=fly&&surf<.05&&Number.isFinite(eta)?eta/scale:2
 const contact=r.contact=1-ease(downTime,.024,.314)
 // The elbow unlocks during the balancing sweep. The forearm draws
 // back more slowly than the feet settle. Both wrists keep the actual
 // clearance they had on contact (including one-sided wall tucks).
 if(!fly&&a.inAir)r.landed=a.open||0
 const rear=.356*ease(downTime,.013,.142)+.372*ease(downTime,.073,.359)+.272*ease(downTime,.239,.462)
 r.stowing=fly?0:max(0,1-rear)
 // An object can become visible just before impact. A full braking
 // upstroke needs room; if it is too late, raise the wrists rather
 // than forcing the wings through a complete high arc in one frame.
 const target=fly?1-ease(before,.042,.244):contact
 if(!fly||before>.34)r.noticed=0
 else r.noticed=Math.max(r.noticed||0,before)
 const alert=ease(r.noticed||0,.052,.222)
 r.brakeArc=fly&&!springing?.27+.73*alert:1
 const response=fly?13+25*alert:38
 r.hold=damp(r.hold||0,target,target>r.hold?response:29,dt)
 const waiting=springing?r.received*(1-ease(r.bounce,.006,.119)):take?0:r.hold*(1-.955*surf)
 r.braking=fly?waiting:0
 readFlow(a,r,flight,fly,dt)
 r.arrival=fly?r.braking:(r.ready||0)*(1-ease(r.since,.0,.118))
 r.light=spring
 const raise=min(1,wind/.922)
 r.opening=.993*max(raise+.054*sin(2*PI*raise)+.061*sin(PI*raise),push)
 const flightLift=flight?.verticalSpeed||0
 r.vy=damp(r.vy||0,clamp(flightLift*.273,-1,1),20,dt)
 const yawSpeed=flight?.yawSpeed||0
 const twist=flight?.twist||0
 r.twist=fly?Math.sign(twist)*sin(.5*twist)**2:0
 r.candle=fly?clamp(flight?.candle||0,0,1):damp(r.candle||0,0,17,dt)
 r.turn=damp(r.turn||0,fly?clamp(.414*yawSpeed,-1,1):0,16,dt)
 // A flat landing surface stays under both hands until the elbow is
 // tucked. In a turn the breast may still be banked after the toes plant.
 const plane=flight&&!flight.perch&&!flight.supportRadius&&!flight.climb&&!flight.invert
 const gap=flight?.clearance
 r.low=fly&&Number.isFinite(gap)?1-ease(gap,.046,.387):!fly&&plane?1-ease(downTime,.088,.236):0
 r.plane=plane&&!flight.grade&&!flight.rodYaw?r.low:0
 // The old perch is still beneath the tips on a touch-and-go even
 // when the floor ray has already switched to the ground below.
 if(springing)r.low=max(r.low,.596*(1-ease(r.bounce,.068,.236)))
 r.flare=fly?max(landing*(1-surf),waiting):contact*.584
 r.reach=fly?clamp(max(flight?.reach||0,waiting,landing*.636,surf),0,1):1
 r.footClear=fly?ease(before,0,.061):0
 r.touch=ease(downTime,0,.057)
 r.sweep=springing?r.bounce:fly?-before:downTime
 const impact=(r.shock||0)*pulse((downTime+.016)/.164)
 const rebound=(r.shock||0)*pulse((downTime-.107)/.195)
 r.pressure=impact
 r.compression=.067*load+.066*impact-.024*spring-.018*rebound
 r.headStart=take*(-.139*load-.122*spring)
 r.balance=-.139*impact+.042*rebound
 // The trunk lags behind the outstretched foot just before touchdown.
 // The plant itself must be at the real contact, not ahead of the post.
 r.translate=.079*r.arrival-.035*spring
 return r
}

export function attitudes(m,r){
 m.push=r.push
 m.surf=r.surf
 m.translate=r.translate
 m.beatLoad=r.pressure
 for(const w of m.wings){
  w.windup=r.windup;w.release=r.extension
  w.flow=r.flow;w.follow=r.afterbeat
  w.brakeArc=r.brakeArc;w.shock=r.shock||0
  w.sweep=r.sweep;w.near=r.low;w.touch=r.contact;w.plane=r.plane
  w.vy=r.vy;w.turn=r.turn;w.surf=r.surf
  if(r.bounce===0)w.releaseSide=w.railSide||0
  w.kick=r.bounce==null?0:(w.releaseSide||0)*ease(r.bounce,0,.033)*(1-ease(r.bounce,.127,.237))
  w.arrive=r.braking;w.barrel=r.twist;w.candle=r.candle
 }
}

// When the body rotates in a bank the head can fix a landmark for a
// fraction of a beat, make a fast saccade, then stabilize again. Keep
// the player's deliberate look dominant and clear this on touchdown.
export function lineOfSight(a,r,flight,air,turn,dt){
 const rate=flight?.yawSpeed||0
 const delta=clamp(rate*dt,-.331,.331)
 const lock=air*(1-ease(abs(turn),.228,.924))*(1-r.braking)
 const clock=a.clock/(2*PI)
 const cycle=clock-Math.floor(clock)
 const shift=ease(cycle,.433,.562)*(1-ease(cycle,.704,.789))
 const scanning=lock>.42&&abs(rate)>.37
 const age=r.fix=(r.fix||0)+dt
 if(scanning){
  const angle=r.head||0
  if(age>.214||age>.078&&shift>.279||abs(angle)>.429){
    r.look=clamp(rate*.074,-.312,.312)
    r.fix=0
  }
  const jump=1-ease(r.fix,0,.067)
  r.head=clamp(lerp(angle-delta,r.look||0,jump*.917),-.448,.448)
 }else r.head=damp(r.head||0,0,15,dt)
 const yaw=lock*(r.head*.756+.071*r.turn)
 return yaw
}
