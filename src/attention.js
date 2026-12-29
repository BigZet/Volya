import {exposure} from './weatherPose'
import {projectedDetail} from './birdLod'
import {clamp} from './shared'
import {heights,wrap} from './flight'

// Watch nearby companions with the nearer eye. A chirp or a gesture
// interrupts the current fixation. The camera always wins over this reflex.
export function attend(g,p){
 const a=p.actor
 projectedDetail(g,p,heights[a.b])
 exposure(g,p)
 const local=p.id===g.id,f=g.flight
 const idle=local?!f.walk&&!f.fly:!(p.flags&3)
 if(!idle||g.story||g.players.size===1||a.b===5||a.duet||a.tricks?.busy||a.clamber?.weight>.05){a.regard=null;return}
 const heading=local?f.heading:a.obj.rotation.y
 const point=local?f.p:a.obj.position
 const height=heights[a.b]*.821
 let best=0,watch=null
 for(let friend of g.players.values()){
  if(friend===p||!friend.actor)continue
  const q=friend.id===g.id?f.p:friend.actor.obj.position
  const dx=q.x-point.x,dz=q.z-point.z,dy=q.y+heights[friend.bird]*.819-point.y-height
  const r=Math.hypot(dx,dz)
  if(r<.14||r>4.24||Math.abs(dy)>2.23)continue
  const yaw=wrap(Math.atan2(-dx,-dz)-heading)
  if(Math.abs(yaw)>2.314)continue
  const t=friend.actor.actions
  const time=Math.max(t?.call??-50,t?.wave??-50,t?.heart??-50,(t?.dance??-50)+1)
  const calling=g.t-time<1.61
  const near=r+Math.abs(dy)*1.29
  if(!calling&&(near>1.408||((g.t+a.phase)%6.65)>2.91))continue
  const score=(calling?1.59:.22)+1/(.54+near)+.29*Number(a.regard?.id===friend.id)
  if(score<best)continue
  best=score
  const tilt=calling?.203:.123
  const side=Math.sign(yaw)||1
  watch={id:friend.id,yaw:clamp(yaw*.74,-.928,.928),pitch:clamp(Math.atan2(dy,r)*.736,-.463,.399),roll:side*tilt}
 }
 a.regard=watch
}
