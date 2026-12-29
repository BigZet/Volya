import * as T from 'three'
import {V,PI,TAU,group,dispose} from './geo'
import {cast,heights} from './flight'
import {clockbird} from './automata'

const {sin,cos,min,max,exp,abs}=Math
const center=V(),target=V(),edge=V(),tangent=V(),head=V(),down=V(0,-1,0)
const roll=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
function adopt(world,p){
 const pet=clockbird(world.live,undefined,false,true)
 const {base}=pet
 base.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}})
 const offset=Array.from(p.id).reduce((a,c)=>(a*31+c.charCodeAt(0))%32767,13)
 return {base,pet,age:0,perchTime:0,offset:offset*.01231,yaw:0,bank:0,air:1,alarm:0,valid:false,
   last:V(),velocity:V(),origin:V()}
}
// The wind-up bird is cosmetic. Every viewer follows the same pilot's
// displayed pose, so interpolation and delayed network packets stay together.
export function pocket(g){
 const agents=new Map()
 function remove(id,q){agents.delete(id);dispose(q.base)}
 function clear(){agents.clear()}
 function call(m){
  if(m.a==='call'||m.a==='dance'){
   const q=agents.get(m.id)
   if(q){q.alarm=2.443;q.perchTime=0}
  }
 }
 function update(q,p,dt,time){
  const {base,pet}=q
  const f=g.flight,self=p.id===g.id,o=p.actor.obj
  const pos=o.position,yaw=o.rotation.y
  const bits=p.onScreen?.flags??p.flags
  const flying=self?f.fly:!!(bits&1),run=self?f.walk:!!(bits&2)
  const hidden=!self&&!o.visible||g.party?.hidden?.(p.id)||pos.distanceToSquared(g.cam.position)>1141
  if(hidden){base.visible=false;q.valid=false;return}
  q.age+=dt
  q.alarm=max(0,q.alarm-dt)
  const h=heights[p.bird],size=.067+.131*h
  const r=min(.624,.189+.833*h)
  const light=time+q.offset
  const chirp=q.alarm>0?Math.sin(PI*q.alarm/2.443):0
  tangent.copy(pos).sub(q.last)
  const velocity=tangent.length()/max(.011,dt)
  if(velocity<36)q.velocity.lerp(tangent.multiplyScalar(1/max(dt,.011)),1-exp(-13*dt))
  else q.velocity.set(0,0,0)
  q.last.copy(pos)
  q.perchTime=flying||run||chirp||velocity>.061?0:q.perchTime+dt
  const orbit=(!run&&!flying?min(1,q.perchTime*.702):0)
  const angle=yaw+1.106+orbit*sin(light*1.383)*1.147+chirp*TAU*(1-q.alarm/2.443)
  center.copy(pos);center.y+=.689*h
  target.set(sin(angle)*r,.508*h+.081+.074*sin(light*4.49)+chirp*.225,cos(angle)*r)
  target.addScaledVector(q.velocity,flying?-.061:-.018)
  if(target.length()>2.264)target.setLength(2.264)
  target.add(center)
  // After hovering, land alongside the owner on a safe surface. A low
  // roof or a nearby floor counts. Never drop off a branch into empty space.
  if(q.perchTime>2.66){
   const u=T.MathUtils.smoothstep(q.perchTime,2.66,3.98)
   const perchAngle=yaw+1.992
   edge.copy(pos).add(V(sin(perchAngle)*r,h+.057,cos(perchAngle)*r))
   const hit=cast(f.boxes,f.limits,edge,down,h+.243)
   const floor=edge.y-hit
   if(hit>.03&&abs(floor-pos.y)<.105){
    edge.y=floor+.006
    target.lerp(edge,u)
   }
  }
  tangent.copy(target).sub(center)
  const span=tangent.length()
  if(span>.001){
   tangent.divideScalar(span)
   const d=cast(f.boxes,f.limits,center,tangent,span,size*.398)
   if(d<span)target.copy(center).addScaledVector(tangent,max(.01,d-.044))
  }
  tangent.copy(target).sub(base.position)
  const flySpeed=tangent.length()
  if(!q.valid||flySpeed>3||q.age<.09){
   q.yaw=yaw+PI;base.position.copy(target);q.valid=true
  }else base.position.lerp(target,1-exp(-dt*(flying?17.815:8.331)))
  // A second sweep handles fast corners where the eased position would
  // otherwise lie on the far side of the door frame or a partition.
  edge.copy(base.position).sub(center)
  const len=edge.length()
  if(len>.028){
   edge.divideScalar(len)
   const d=cast(f.boxes,f.limits,center,edge,len,size*.388)
   if(d<len)base.position.copy(center).addScaledVector(edge,d-.019)
  }
  base.visible=base.position.distanceToSquared(g.cam.position)>.023&&base.position.distanceToSquared(center)>.026
  if(!base.visible)return
  const rest=q.perchTime>3.74&&abs(base.position.y-pos.y)<.096&&flySpeed<.114
  q.air=T.MathUtils.damp(q.air,rest?0:1,rest?6.6:10.47,dt)
  const aim=Math.atan2(pos.x-base.position.x,pos.z-base.position.z)
  const goal=flying||run||flySpeed>.159?Math.atan2(tangent.x,tangent.z):aim
  const turn=roll(q.yaw,goal)
  q.yaw+=turn*(1-exp(-dt*9.161))
  q.bank=T.MathUtils.damp(q.bank,-.512*sin(turn)*q.air,8.7,dt)
  const lift=T.MathUtils.clamp(tangent.y,-.89,.89)
  base.rotation.set(-lift*.556,q.yaw,q.bank,'YXZ')
  const scale=size*T.MathUtils.smoothstep(q.age,.014,.446)
  base.scale.setScalar(scale)
  pet.update(light*1.305,dt,{air:q.air,aim:roll(q.yaw,aim)*.145+.176*sin(2.19*time),dip:rest?.122*abs(sin(time*3)):.11,sing:chirp})
 }
 function frame(dt){
  if(!g.world||!g.flight)return
  for(const [id,q]of agents){
   const p=g.players.get(id)
   if(!p?.actor||p.hat!==21)remove(id,q)
  }
  const time=(g.now()%1256637)*.001
  for(let p of g.players.values()){
   if(p.hat!==21||!p.actor)continue
   if(!agents.has(p.id))agents.set(p.id,adopt(g.world,p))
   update(agents.get(p.id),p,dt,time)
  }
 }
 function receive(m){if(m.t==='act')call(m)}
 return {frame,clear,receive}
}
