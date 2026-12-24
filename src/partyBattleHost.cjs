const {chest,shotPos,sweptHit,targetRay,magazine,reloadDuration,reloadPerfect,launchCone,foodAt,balloonPos,balloonRadius,tau}=require('./partyArena.js')
const {dist,delta,unit,sum,len,dot,lerp,clamp,look}=require('./partyTracks.js')
const {activitySeconds}=require('./partyRules.js')
const {blocked}=require('./partyWalls.cjs')
const arenaHost=require('./partyArenaHost.cjs')
const {randomInt}=require('node:crypto')
const round=q=>q.map(n=>Math.round(n*1000)*.001)

module.exports=function makeBattle(s){
 const {a}=s,d=a.data,swarm=a.mode==='swarm',hard=!!a.opt.hard
 const field=arenaHost(s),{arena}=field
 let serial=0,seeds=[],nextSpawn=0,waveEnd=0,kindSeed=randomInt(120),gap=1880,crew=1
 function reset(u,initial=false){
  field.respawn(u,initial)
  u.nextShot=s.now+180
  u.sinceHit=0;u.tried=0
  Object.assign(u.m,{hp:3,ammo:magazine,down:0,guard:0,bubble:initial?0:s.now+1840,cluster:0,reload:0,jam:false,gold:false})
  u.aiFire=s.now+850+randomInt(630)
 }
 function start(){
  if(swarm){
   crew=s.humans.length
   a.total=4
   Object.assign(d,{balloons:[],hp:hard?4:6,max:hard?4:6,spared:0,stolen:0,through:0})
  }else{
   field.populate(hard?(s.humans.length===1?2:0):3)
   d.treatAt=0
  }
  for(let u of s.active){
   Object.assign(u.m,{hits:0,knocks:0,shots:0})
   reset(u,true)
  }
 }
 function wave(){
  crew=Math.max(1,s.humans.length)
  gap=Math.round((hard?1950:2530)/(1+.49*(crew-1)+.18*(a.round-1)))
  d.target=(hard?[7,9,11,14]:[5,7,8,10])[a.round-1]+Math.ceil((crew-1)*3.6)
  d.arrived=0;d.popped=0;d.waveAt=s.now
  nextSpawn=s.now+250;waveEnd=0;d.breathe=0
  for(let u of s.active){u.m.ammo=magazine;u.m.reload=0;u.m.guard=0}
  s.mark()
 }
 function go(){
  s.phase('live',swarm?186000:activitySeconds(a.opt)*1000)
  d.liveAt=s.now;d.treatAt=s.now+7250
  if(swarm)wave()
  for(let u of s.active)u.aiFire=s.now+800+randomInt(660)
 }
 function reload(u,auto=false){
  const {m}=u
  if(m.reload>s.now){
   if(auto||m.jam||m.reload-s.now>reloadDuration-251)return
   if(reloadPerfect(m,s.now)){
    m.reload=0;m.ammo=magazine;m.gold=true
    s.event('reload',{id:u.id},u)
   }else m.jam=true
  }else if(m.ammo<magazine){
   m.reload=s.now+reloadDuration;m.jam=false
  }
  s.mark()
 }
 function guard(u){
  const {m}=u
  if(s.now<m.guard)return
  if(swarm){
   let amount=0
   const range=arena.scale*2.6
   for(let b of d.balloons){
    if(dist(chest(u),balloonPos(arena,b,s.now))>range)continue
    b.since=Math.min(s.now,b.since+Math.min(3150,b.period*.355))
    amount++
   }
   m.guard=s.now+9200
   s.event('gust',{id:u.id,p:round(chest(u)),range,n:amount})
  }else{
   m.guard=s.now+6400;m.bubble=Math.max(m.bubble,s.now+1250)
   s.event('shield',{id:u.id})
  }
  s.mark()
 }
 function fire(u,dir,cluster=false){
  const {m}=u
  if(s.now<u.nextShot||m.reload>s.now||m.down||m.awayAt||cluster&&s.now<m.cluster)return
  const cost=cluster?3:1
  if(m.ammo<cost){
   if(m.ammo===0)reload(u,true)
   else if(cluster)s.help(u,'На залп нужно три семечки.','bean')
   return
  }
  if(!field.validDirection(dir))return
  u.nextShot=s.now+(cluster?630:276)
  if(cluster)m.cluster=s.now+4040
  m.ammo-=cost;m.shots+=cost;m.participated=true
  const from=chest(u),speed=arena.speed,gold=m.gold
  const bullets=launchCone(unit(dir),cluster?5:1).map((v,i)=>{
   const shot={id:++serial,at:s.now,from:round(from),vel:round(v.map(n=>n*speed)),owner:u.id,gold:gold&&!i}
   seeds.push({...shot,p:shot.from,prev:s.now})
   return shot
  })
  m.gold=false
  if(!m.ammo)reload(u,true)
  s.event('shots',{bullets})
  s.mark()
 }
 function input(u,m){
  if(a.phase!=='live'||u.m.down||u.m.awayAt)return
  switch(m.action){
   case'shot':return fire(u,m.dir,false)
   case'cluster':return fire(u,m.dir,true)
   case'reload':return reload(u)
   case'guard':return guard(u)
  }
 }
 function hit(seed,v,p){
  let u=s.place(seed.owner)
  if(!u?.active)return
  const m=v.m,shield=m.bubble>s.now
  if(!shield&&s.now-v.sinceHit>228){
   const damage=Math.min(m.hp,seed.gold?2:1)
   m.hp-=damage;v.sinceHit=s.now
   u.m.hits++;u.m.score+=damage
   if(m.hp<=0){
    m.down=s.now+2210;m.reload=0
    u.m.score+=3;u.m.knocks++
   }
   s.mark()
   s.event('impact',{id:seed.id,to:v.id,from:u.id,p:round(p),amount:damage,down:!m.hp})
  }else s.event('impact',{id:seed.id,to:v.id,from:u.id,p:round(p),amount:0,shield})
 }
 function pop(seed,b,p){
  let u=s.place(seed.owner)
  if(!u?.active)return
  b.hp=Math.max(0,b.hp-(seed.gold?2:1))
  u.m.hits++;u.m.score++
  if(!b.hp){u.m.knocks++;u.m.score+=b.kind?2:1;d.spared++;d.popped++}
  s.mark()
  s.event('impact',{id:seed.id,to:b.id,from:u.id,p:round(p),amount:1,down:!b.hp,kind:b.kind})
 }
 function advanceSeeds(){
  if(!seeds.length)return
  const opponents=swarm?d.balloons:s.active
  seeds=seeds.filter(seed=>{
   let pos=shotPos(arena,seed,s.now)
   if(s.now-seed.at>1930||pos[1]<arena.bounds[1]-.1)return false
   let t=2,target=null
   for(let v of opponents){
    if(v.id===seed.owner||(!swarm&&(v.m.down||v.m.awayAt))||swarm&&!v.hp)continue
    const old=swarm?balloonPos(arena,v,seed.prev):chest({...v,p:v.hitPrev||v.p})
    const next=swarm?balloonPos(arena,v,s.now):chest(v)
    const width=swarm?balloonRadius(arena,v):arena.hit
    const ratio=sweptHit(seed.p,pos,next,width,old)
    if(ratio!=null&&ratio<t){t=ratio;target=v}
   }
   const dest=target?lerp(seed.p,pos,t):pos
   if(blocked(a.zone,seed.p,dest)){
    s.event('dud',{id:seed.id})
    return false
   }
   if(target){
    swarm?pop(seed,target,dest):hit(seed,target,dest)
    return false
   }
   seed.prev=s.now;seed.p=pos
   return true
  })
 }
 function newBalloon(){
  const n=d.arrived++,i=a.round
  const kind=i>=2&&(n+i)%4===3?1:i>=3&&(n+1)%3===0?2:0
  const period=(hard?10490:13150)-i*621+(kind===1?1140:kind===2?-290:0)+randomInt(940)
  const yaw=(i===1&&n<2?(-1.39-n*.86):(-1.37+2.4*n+kindSeed*.27+i*1.72))%tau
  d.balloons.push({id:++serial,since:s.now,period,yaw,kind,hp:kind===1?2:1})
  nextSpawn=s.now+gap+randomInt(Math.max(160,Math.round(gap*.176)))
  s.mark()
 }
 function advanceBalloons(){
  if(d.breathe){
   if(s.now>=d.breathe){a.round++;wave()}
   return
  }
  if(d.arrived<d.target&&s.now>=nextSpawn)newBalloon()
  d.balloons=d.balloons.filter(b=>{
   if(!b.hp)return false
   if(s.now-b.since<b.period)return true
   d.stolen++;d.hp=Math.max(0,d.hp-1)
   s.event('burglar',{id:b.id,left:d.hp});s.mark()
   return false
  })
  if(d.hp===0||s.now>=a.end)return end(false)
  if(d.arrived===d.target&&!d.balloons.length){
   if(a.round===a.total)return end(true)
   d.breathe=s.now+3900
   s.event('breath',{n:a.round});s.mark()
  }
 }
 function think(u,dt){
  const {m}=u
  field.circle(u,dt,.38+.15*Math.sin(.0011*s.now+m.place),.94)
  const target=field.nearest(u)
  if(!target)return
  const src=chest(u),q=chest(target),gap=dist(src,q)
  if(s.now>=m.guard&&seeds.some(x=>x.owner!==u.id&&dist(src,x.p)<arena.scale*1.64&&dot(unit(x.vel),unit(delta(src,x.p)))>.86)&&randomInt(10)<3)guard(u)
  if(s.now<u.aiFire||target.m.bubble>s.now||blocked(a.zone,src,q))return
  u.aiFire=s.now+732+randomInt(731)
  const dst=targetRay(arena,src,q,target.v,.37+.41*Math.sin(s.now*.002))
  const wide=arena.hit*(.54+gap/(arena.scale*3.7)),yaw=Math.sin(.0023*s.now+m.place)
  const miss=[yaw*wide,Math.cos(.0091*s.now)*wide*.569,Math.sin(.0037*s.now)*wide]
  fire(u,unit(delta(sum(dst,miss),src)),s.now>=m.cluster&&gap<arena.scale*2.14&&m.ammo>=3&&randomInt(4)===0)
 }
 function tick(dt){
  if(a.phase!=='live')return
  let alive=s.active
  for(let u of alive){
   const {m}=u
   if(m.down){
    if(m.down<=s.now){reset(u);u.hitPrev=u.p}
    continue
   }
   if(m.reload&&m.reload<=s.now){m.reload=0;m.ammo=magazine;m.jam=false;s.mark()}
   if(u.bot)think(u,dt)
   else field.limit(u)
   if(!swarm&&s.now>=d.treatAt&&dist(chest(u),foodAt(arena,s.now))<arena.grab&&(m.hp<3||m.ammo<magazine)){
    d.treatAt=s.now+14500;m.hp=Math.min(3,m.hp+1);m.ammo=magazine;m.reload=0;m.jam=false
    s.event('treat',{id:u.id});s.mark()
   }
  }
  advanceSeeds()
  for(let u of alive)u.hitPrev=u.p
  if(swarm)return advanceBalloons()
  if(s.now>=a.end)return end()
 }
 function end(success){
  if(swarm){
   return s.finish({title:success?'Сухарики спасены!':'Котики сытно поели',success,
    detail:'Волн пройдено '+(success?a.total:a.round-1)+' из '+a.total+' · Сбитых шаров '+d.spared+' · Потеряно сухариков '+d.stolen})
  }
  const pilots=s.active
  const score=Math.max(0,...pilots.map(x=>x.m.score))
  const best=pilots.filter(x=>x.m.score===score)
  const title=score===0?'Тихое небо':best.length===1?best[0].m.name+' берёт верх!':'Ровный счёт!'
  s.finish({title,success:score>0,detail:'За попадание вы получаете очко. Ещё три даёт меткий удар по последнему сердечку.'})
 }
 return {start,go,tick,input,
  leave(u){
   seeds=seeds.filter(x=>x.owner!==u.id)
   if(!swarm&&s.active.length<2&&!s.people.some(v=>v.m.offline))end()
  }}
}
