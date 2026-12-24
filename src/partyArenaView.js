import {V} from './geo'
import {cast} from './flight'
import {StageBirds} from './partyBots'
import {arenas,chest} from './partyArena.js'
import {delta,sum,lerp,unit,dist,len,clamp,dot} from './partyTracks.js'
import {publicBird} from './partyRules.js'

export const stamp=(el,value)=>{if(el._party!==value){el._party=value;el.innerHTML=value}}
export const cd=(end,now)=>Math.max(0,Math.ceil((end-now)/1000))
export const glow=(el,duration=235,keyframes=[{opacity:1},{opacity:0}])=>{
 if(!el)return
 el.getAnimations().forEach(x=>x.cancel())
 el.animate(keyframes,{duration,fill:'forwards'})
}
export class ArenaView{
 constructor(m){
  this.m=m;this.g=m.g;this.field=arenas[m.a.zone]
  this.actors=new StageBirds(m);this.pilots=new Map()
  this.signal=new AbortController()
 }
 pose(packet){this.actors.pose(packet)}
 observe(dt){
  this.actors.update(dt,x=>!x.left&&!x.offline&&!x.down&&!x.out)
  const {a}=this.m,g=this.g
  for(let u of a.members){
   if(u.left||u.offline||u.down||u.out){this.pilots.delete(u.id);continue}
   const b=this.actors.actor(u.id)
   if(!b)continue
   let p=chest({m:u,p:b.obj.position.toArray()}),prev=this.pilots.get(u.id)
   let v=[0,0,0]
   if(prev&&dt>.0005){
    const speed=delta(p,prev.p).map(x=>x/dt)
    if(len(speed)<this.field.scale*8)v=lerp(prev.v,speed,clamp(dt*14))
   }
   this.pilots.set(u.id,{id:u.id,m:u,p,v,b})
  }
 }
 chest(){return chest({p:this.g.flight.p.toArray(),m:this.m.me})}
 clearShot(eye,q){
  const {flight}=this.g,d=dist(eye,q)
  return cast(flight.boxes,flight.limits,V(...eye),V(...unit(delta(q,eye))),d)>d-.091
 }
 // A bird may hold still by ceasing input. This is battle-only hovering,
 // convenient when the pilot aims or looks for flying objects behind them.
 float(dt,input){
  const {g,m}=this,f=g.flight
  f.energy=Math.min(1,f.energy+dt*.105)
  if(m.a.phase!=='live')return
  if(!input.forward&&!input.right&&!input.up&&!input.down&&!f.dock&&!f.seat&&!f.perched&&f.p.y-f.below()>.06){
   if(f.fly||f.v.lengthSq()===0){
    f.fly=true;f.walk=f.fast=false;f.heading=f.yaw
    f.v.multiplyScalar(Math.exp(-dt*9))
    if(f.v.lengthSq()<.021){
     f.v.set(0,0,0);f.flaps=f.queued=0;f.glide=f.land=0;f.lean*=.85
     const d=f.drive
     if(d){
      d.rate=[19.4,24.1,30.2,22.4,20.1,19.5][f.b];d.phase=(d.phase+dt*d.rate)%(Math.PI*2);d.cruise=0;d.span=.97;d.path=.1;d.brake=.86;d.impact=0;f.shoulders(dt)
     }
     return true
    }
   }
  }
 }
 limitText(now){
  let me=this.m.me
  return me.awayAt?'За флажками! Вернитесь на арену за '+cd(me.awayAt,now)+' с':''
 }
 centerPin(overlay,other=false){
  if(!this.m.me.awayAt&&!other)return
  overlay.pin('pArena',this.field.center,'flag','Арена','pPartyHome',true)
 }
 destroy(){this.signal.abort();this.actors.destroy();this.pilots.clear()}
}
