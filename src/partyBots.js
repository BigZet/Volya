import * as T from 'three'
import {Bird} from './birds'
import {paintBird} from './pigment'
import {V,ao,dispose} from './geo'
import {toward} from './flight'
import {clamp} from './partyTracks.js'
import {heatColor} from './partyHideSpots.js'

// All bot poses are server-authored, then interpolated at display rate just
// like the remote members of a real flock. Static hiders need no pose stream.
export class StageBirds{
 constructor(m){this.m=m;this.map=new Map()}
 actor(id){return this.map.get(id)?.bird||this.m.g.players.get(id)?.actor}
 set(id,p,yaw,pitch=0,flags=0,snap=false){
  const m=this.m,u=m.a.members.find(q=>q.id===id)
  if(!u||!u.bot)return
  let agent=this.map.get(id)
  if(!agent){
   const bird=new Bird(m.group,u.bird,0)
   const shade=ao(m.group,0,0,0,.29,.26,.32)
   bird.obj.position.fromArray(p);bird.obj.rotation.y=yaw
   bird.obj.traverse(o=>{if(o.isMesh)o.castShadow=false})
   agent={id,bird,shade,to:V(...p),previous:V(...p),pitch,tilt:pitch,yaw,flags,bank:0,first:true,skipped:0,phase:Math.random()*6.28}
   this.map.set(id,agent)
  }
  agent.previous.copy(agent.to);agent.to.fromArray(p);agent.yaw=yaw;agent.pitch=pitch;agent.flags=flags
  if(snap||agent.bird.obj.position.distanceToSquared(agent.to)>(m.a.zone?125:4)){
   agent.bird.obj.position.copy(agent.to);agent.bird.obj.rotation.y=yaw
  }
  if(u.ink&&agent.lastInk!==u.ink){
   paintBird(agent.bird,{g:0,p:2,d:heatColor(u.ink)})
   agent.lastInk=u.ink
  }
  return agent
 }
 pose(m){
  for(let [id,x,y,z,yaw,pitch,flags]of m.rows)this.set(id,[x,y,z],yaw,pitch,flags)
 }
 update(dt,visible=()=>true){
  const {m}=this,g=m.g
  for(const [id,b]of this.map){
   const o=b.bird.obj,who=m.a.members.find(x=>x.id===id)
   const canSee=who&&visible(who,b)
   o.visible=!!canSee
   if(!o.visible){b.shade.visible=false;continue}
   const fly=!!(b.flags&1),walking=!!(b.flags&2),sprint=!!(b.flags&4)
   const dist=g.cam.position.distanceTo(b.to)
   o.position.lerp(b.to,1-Math.exp(-17*dt))
   o.rotation.y=toward(o.rotation.y,b.yaw,14,dt)
   b.tilt=T.MathUtils.damp(b.tilt,b.pitch,12,dt)
   const angle=b.yaw-o.rotation.y
   b.bank=T.MathUtils.damp(b.bank,clamp(-Math.sin(angle),-.59,.59),11,dt)
   b.skipped+=dt
   const hz=dist>17?26:dist>8?40:120
   if(b.skipped>=1/hz){
    const gloss=b.flags&8?.93:fly&&Math.sin(g.t*2.34+b.phase)>.63?.82:0
    b.bird.update(g.t,Math.min(.092,b.skipped),fly,walking,sprint,b.tilt,b.bank,gloss)
    b.skipped=0
   }
   b.shade.visible=!(b.flags&33)
   if(b.shade.visible){b.shade.position.copy(o.position);b.shade.position.y+=.002}
  }
 }
 destroy(){
  for(let b of this.map.values()){
   b.bird.dispose();dispose(b.shade)
  }
  this.map.clear()
 }
}
