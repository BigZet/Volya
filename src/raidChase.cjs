const {bound,ease,flatGap,heading,lead,shortest,jumpPoint,alarmCooldown,raidDock}=require('./raidRules.js')
const {displace,floorPoint,floorAt,floorRoute}=require('./raidRoad.js')
const {wool,tossYarn,volleyRoom,yarnAt}=require('./raidYarn.js')
const patrol=[[-3.903,.005,1.323],[-2.749,.005,-2.548],[.835,.005,1.67],[3.482,.005,1.839],[1.511,.005,-2.08]]
const restPose=[-4.414,.01,-1.511]
const newGuard=now=>({q:restPose.slice(),yaw:-.98,walk:0,v:0,phase:'rest',at:now,until:now+2836,aim:patrol[0].slice(),id:'',target:'',swipe:null,play:null})
const turn=(c,q,dt)=>c.yaw=shortest(c.yaw+shortest(heading(c.q,q)-c.yaw)*Math.min(1,dt*10.1))
module.exports=function chase(arena){
 const {d,actor,event,swat,find,act}=arena
 const c=d.cat=newGuard(arena.now)
 let next=0,way=[],aim=[],recalc=0,cool=0,alert=0,volume=0
 function phase(key,ms,target,id=''){
  c.phase=key;c.at=arena.now;c.until=c.at+ms;c.id=id
  if(target)c.aim=target.slice()
  recalc=0
 }
 function lure(u,dir,amount){
  const now=arena.now,who=actor(u)
  if(u.lure>now||!who||d.phase==='manifest'||d.phase==='lobby'||d.phase==='result')return
  const yaw=Number.isFinite(dir)?dir:who.rot[0]
  const power=Number.isFinite(amount)?bound(amount):0
  u.lure=now+alarmCooldown+(d.hard?2260:0)
  c.play=tossYarn(who.p,yaw,power,now,u.id)
  if(c.phase!=='leap'){
   if(c.phase==='watch')u.saves++
   phase('toy',d.hard?3320:4320,c.play.to,u.id)
  }
  act(u,'call')
  event('lure',{id:u.id})
 }
 function volley(u,dir){
  const p=actor(u),now=arena.now
  if(!p||!volleyRoom(d,u,p.p,now))return
  const old=c.play,chain=old.chain+1
  const yaw=Number.isFinite(dir)?dir:p.rot[0]
  const from=yarnAt(old,now).slice()
  from[1]=Math.max(.171,from[1])
  c.play=wool(from,yaw,1.832,now,u.id,chain)
  u.saves++;u.volleys=(u.volleys||0)+1
  d.bestRally=Math.max(d.bestRally||0,chain)
  phase('toy',chain===3?7729:d.hard?3440:4850,c.play.to,u.id)
  act(u,'peck');event('volley',{id:u.id,chain})
 }
 function batYarn(){
  const now=arena.now,play=c.play
  if(!play||play.returning||play.chain>=3||now<play.start+play.span+339)return
  const by=actor(arena.crew.get(play.owner))
  const candidates=d.crew.filter(u=>!u.offline&&!u.mount&&u.item<0).map(u=>actor(u)).filter(Boolean)
  candidates.sort((a,b)=>flatGap(a.p,c.q)-flatGap(b.p,c.q))
  const q=candidates[0]?.p||by?.p||play.from
  const reach=bound(flatGap(c.q,q),1.061,3.664)
  const yaw=heading(c.q,q)
  const from=lead(c.q,yaw,0,.078,.164)
  c.play=wool(from,yaw,reach-.184,now,play.owner,play.chain,true)
  c.batted=now
  phase('toy',d.hard?1830:2720,from,c.id)
  c.play.until=c.until
  event('bat',{id:candidates[0]?.id})
 }
 function sound(q,id,strength=1){
  const now=arena.now
  if(['leap','watch','bat','toy'].includes(c.phase)||now<cool||d.phase==='manifest')return
  if(flatGap(q,c.q)>strength*(d.hard?5.3:4.27)||q[1]>.99)return
  if(now<alert&&strength<volume&&id!==c.id)return
  const b=floorPoint(q,.173)
  if(flatGap(q,b)>.626)return
  alert=now+1440;volume=strength
  if(c.phase==='hunt'&&c.id===id){
   c.aim=b;c.until=Math.max(c.until,now+1450)
  }else phase('hunt',2830,b,id)
 }
 function advance(to,top,dt){
  if(arena.now>=recalc||!way.length||!aim.length||flatGap(to,aim)>.341){
   way=floorRoute(c.q,to,true).slice(1)
   recalc=arena.now+530;aim=to.slice()
  }
  while(way.length>1&&flatGap(c.q,way[0])<.115)way.shift()
  const step=way[0]||to,k=flatGap(c.q,step)
  const length=flatGap(c.q,to)
  if(k>.048)turn(c,step,dt)
  const v=length<.173?0:Math.min(length*3.47,top)
  c.v=ease(c.v,v,9.3,dt)
  const ds=Math.min(k,dt*c.v)
  if(k>.001)displace(c.q,ds*(step[0]-c.q[0])/k,ds*(step[2]-c.q[2])/k,.149)
  c.q[1]=floorAt(c.q[0],c.q[2])
  c.walk+=ds
  return length
 }
 function update(dt){
  const now=arena.now,fast=d.hard
  if(c.play&&now>c.play.until)c.play=null
  if(c.phase==='leap'){
   c.q=jumpPoint(c.swipe,now)
   if(now>=c.until){
    const hits=swat(c.aim,c.id)
    c.swipe=null
    event('claw',{hit:hits,q:c.q.slice()})
    phase('bat',729,c.q);cool=now+(fast?1640:2641)
   }
   return
  }
  if(d.phase==='manifest'&&c.phase!=='rest'){phase('rest',1000,c.q);c.v=0}
  if(c.phase==='rest'||c.phase==='bat'){
   c.v=ease(c.v,0,10,dt)
   if(now>=c.until&&d.phase!=='manifest'){
    if(c.phase==='bat')phase('rest',901,c.q)
    else{phase('patrol',7200,patrol[next]);next=(next+1)%patrol.length}
   }
   return
  }
  if(c.phase==='watch'){
   c.v=ease(c.v,0,19,dt);turn(c,c.aim,dt)
   if(now>=c.until){
    const from=c.q.slice(),to=floorPoint(c.aim,.164)
    const span=397
    c.swipe={from,to,start:now,span,height:.22}
    phase('leap',span,c.aim,c.id)
   }
   return
  }
  if(c.phase==='hunt'){
   const point=find(c.id)
   if(point&&point[1]<.93&&now<alert+600)c.aim=floorPoint(point,.172)
   const range=advance(c.aim,fast?2.16:1.75,dt)
   if(range<.683){
    phase('watch',fast?821:1252,c.aim,c.id)
    event('watch',{q:c.aim.slice(),id:c.id})
   }else if(now>c.until)phase('rest',887,c.q)
   return
  }
  if(c.phase==='toy'){
   if(c.play?.returning){
    turn(c,c.play.to,dt);c.v=ease(c.v,0,13,dt)
    if(now>=c.until){phase('rest',744,c.q);cool=now+770}
    return
   }
   const distance=advance(c.aim,fast?1.67:1.825,dt)
   if(distance<.28){c.v*=.497;batYarn()}
   if(now>=c.until){phase('rest',744,c.q);cool=now+770}
   return
  }
  if(advance(c.aim,.624,dt)<.199||now>c.until)phase('rest',1456,c.q)
 }
 return {sound,lure,update,volley}
}
