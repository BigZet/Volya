const {chest,sweptHit,botCircle}=require('./partyArena.js')
const {dist,delta,unit,sum,len,dot,lerp,clamp,look}=require('./partyTracks.js')
const {blocked}=require('./partyWalls.cjs')
const {touchRadius,nutReach,fuseDuration,nutOrigin,lobPoint,escapeLength,nutCost}=require('./partyNut.js')
const arenaHost=require('./partyArenaHost.cjs')
const {randomInt}=require('node:crypto')

module.exports=function nut(s){
 const {a}=s,d=a.data,field=arenaHost(s),f=field.arena
 const active=()=>s.active.filter(x=>x.m.lives>0)
 let lastNut=null,skipUntil=0,pending=false
 function start(){
  if(s.humans.length===1)field.populate(3)
  for(let u of s.active){
   Object.assign(u.m,{lives:2+a.opt.lives,passes:0,rescued:false,slip:0,dash:0,toss:0,lastLife:0})
   field.respawn(u,true);u.touchLast=u.p;u.idea=0
  }
  a.total=s.active.length*(a.opt.lives+2)
  d.holder=s.humans.length===1?s.humans[0].id:active()[randomInt(active().length)].id
  d.hitAt=0;d.from='';d.lob=null
 }
 function pass(u,v,why){
  if(why!=='reset'){
   u.m.passes++;u.m.participated=true
   u.m.score+=s.now>a.end-2300?3:1
   if(!v.m.lives){v.m.lives=1;v.m.rescued=true;v.m.participated=true;a.total++}
  }
  d.from=u?.id||'';d.holder=v.id
  d.lob=null;lastNut=null;v.idea=s.now+460+randomInt(400)
  d.hitAt=s.now+944;d.backAt=s.now+(active().length>2?1790:1240)
  s.event('give',{id:v.id,from:d.from,why,clutch:s.now>a.end-2300})
  s.mark()
 }
 function end(){
  const winner=active()[0]
  if(!winner)return s.finish({success:false,winners:[],title:'Орех остыл'})
  winner.m.score+=18
  s.finish({title:'Побеждает '+winner.m.name+'!',success:true,winners:[winner.id],
    detail:'Раундов сыграно '+a.round+' · Всего передач '+a.members.reduce((n,o)=>n+o.passes,0)})
 }
 function next(){
  const live=active()
  if(live.length<=1)return end()
  const choices=live.filter(x=>x.id!==d.loser)
  d.holder=choices[randomInt(choices.length)].id
  a.round++
  go()
  s.event('newFuse',{id:d.holder})
 }
 function go(){
  s.phase('live',fuseDuration(a.round))
  d.duration=a.end-s.now;d.hitAt=s.now+950;d.from='';d.backAt=0
  for(let u of s.active){
   u.m.slip=0;u.m.toss=0;u.m.dash=0;u.idea=s.now+970;u.shortcut=0
   u.touchLast=u.p
  }
 }
 function burn(u){
  d.lob=null;d.loser=u.id;d.holder=''
  u.m.lives=Math.max(0,u.m.lives-1)
  u.m.lastLife=s.now
  for(let v of active())if(v!==u)v.m.score+=3
  s.event('burn',{id:u.id,p:chest(u),lives:u.m.lives})
  if(active().length<=1)return end()
  s.phase('gap',2270)
  for(let v of s.active)if(!v.bot&&v.m.lives===0&&v.m.rescued)v.m.out=true
  for(let v of s.active)if(v.bot&&!v.m.lives)v.m.out=true
 }
 function nearest(u){
  return field.nearest(u,active().filter(v=>!(v.id===d.from&&s.now<d.backAt)&&v.m.slip<=s.now))
 }
 function dash(u,direction){
  const owner=u.id===d.holder
  if(u.m.dash>s.now||!field.validDirection(direction))return
  u.m.dash=s.now+escapeLength
  if(!owner)u.m.slip=s.now+570
  u.shortcut=s.now+465
  s.event('skip',{id:u.id,dir:direction,slip:!owner})
  u.m.participated=true;s.mark()
 }
 function toss(u,dir){
  if(u.id!==d.holder||s.now<u.m.toss||s.now<d.hitAt||d.lob||!field.validDirection(dir))return
  const p=nutOrigin(f,chest(u)),to=sum(p,unit(dir),nutReach(f))
  const height=.2*f.scale
  d.lob={at:s.now,p,to,ms:1240,height}
  lastNut=p
  u.m.toss=s.now+nutCost;u.m.participated=true
  s.event('lob',{id:u.id});s.mark()
 }
 function input(u,m){
  if(a.phase!=='live'||u.m.out||u.m.awayAt)return
  if(m.action==='dash')dash(u,m.dir)
  if(m.action==='toss')toss(u,m.dir)
 }
 function contact(owner){
  if(d.hitAt>s.now||owner.m.awayAt)return
  let start=chest({...owner,p:owner.touchLast||owner.p}),p=chest(owner),radius=touchRadius(f)
  const lob=d.lob
  if(lob){
   start=lastNut;p=lobPoint(f,lob,s.now,nutOrigin(f,chest(owner)));lastNut=p
   radius*=.94
   if(s.now>=lob.at+lob.ms||blocked(a.zone,start,p)){
    d.lob=null;lastNut=null;s.event('missedNut',{id:owner.id},owner);s.mark()
    return
   }
  }
  let best=2,hit=null
  for(let v of s.active){
   if(owner===v||v.m.out||v.m.awayAt||v.m.slip>s.now||v.id===d.from&&d.backAt>s.now)continue
   if(!v.m.lives&&(!lob||v.m.rescued||v.bot))continue
   const prior=chest({...v,p:v.touchLast||v.p}),target=chest(v)
   const t=sweptHit(start,p,target,radius,prior)
   if(t!=null&&t<best&&!blocked(a.zone,p,target)){hit=v;best=t}
  }
  if(hit)pass(owner,hit,!hit.m.lives?'rescue':lob?'toss':'touch')
 }
 function botThink(u,owner,dt){
  if(!u.m.lives)return
  if(!owner||owner.m.awayAt){field.circle(u,dt,.7,.89);return}
  if(owner===u){
   const target=nearest(u)
   if(!target){field.circle(u,dt,.45,.87);return}
   const pos=chest(target),q=chest(u),gap=dist(pos,q)
   const dir=unit(delta(sum(pos,target.v,.118),q))
   if(s.now>u.idea){
    u.idea=s.now+751+randomInt(585)
    if(gap>nutReach(f)*.423&&gap<nutReach(f)*.93&&randomInt(3)===1){
     const dst=sum(pos,target.v,gap/nutReach(f)*.577)
     dst[1]-=.173*f.scale
     toss(u,unit(delta(dst,nutOrigin(f,q))))
    }else if(gap>touchRadius(f)*2.33&&randomInt(3)!==0)dash(u,dir)
   }
   field.steer(u,target.p,dt,u.shortcut>s.now?3.06:1.31)
  }else{
   const gap=dist(chest(u),chest(owner))
   if(gap<touchRadius(f)*2.36&&u.idea<s.now){
    u.idea=s.now+1170
    if(randomInt(4)<2)dash(u,unit(delta(u.p,owner.p)))
   }
   const coeff=u.shortcut>s.now?1.11:gap<touchRadius(f)*3.6?.68:.381
   field.circle(u,dt,coeff,.91)
  }
 }
 function tick(dt){
  if(a.phase==='gap'){if(s.now>=a.end)next();return}
  if(a.phase!=='live')return
  const live=active(),owner=live.find(v=>v.id===d.holder)
  if(!owner){
   if(!live.length)return end()
   pass(null,live[randomInt(live.length)],'reset')
   return
  }
  if(s.now>=a.end)return burn(owner)
  for(let u of s.active){
   if(u.m.out)continue
   if(u.bot)botThink(u,owner,dt)
   else field.limit(u)
  }
  contact(owner)
  for(let u of s.active)u.touchLast=u.p
 }
 function loss(){
  if(active().length<2&&!s.people.some(x=>x.m.offline&&x.m.lives))end()
 }
 return {start,go,tick,input,leave:loss}
}
