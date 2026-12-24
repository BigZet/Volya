const {chest}=require('./partyArena.js')
const {dist,delta,unit,sum,len,dot,lerp,clamp,look}=require('./partyTracks.js')
const {blocked}=require('./partyWalls.cjs')
const {activitySeconds}=require('./partyRules.js')
const {perches,slotPoint,onWire,inCone,charge,gustReach,blockDuration,peakRounds}=require('./partyRoost.js')
const arenaHost=require('./partyArenaHost.cjs')
const {randomInt}=require('node:crypto')
module.exports=function peak(s){
 const {a}=s,d=a.data,z=a.zone,field=arenaHost(s),arena=field.arena,poles=perches[z],rounds=activitySeconds(a.opt)/18
 let lastAt=0,next=0
 function start(){
  if(s.humans.length===1)field.populate(3)
  a.total=rounds
  Object.assign(d,{owner:'',crowded:false,index:0,next:1,swapAt:0,seated:[]})
  for(let u of s.active){
   Object.assign(u.m,{blasts:0,caught:0,stun:0,guard:0,reflect:0,gust:0,windUp:0,sitting:false})
   u.seating=0;u.think=0;u.launch=0;u.nextBlow=0;u.remainder=0
   field.respawn(u,true)
  }
 }
 function go(){
  s.phase('live',activitySeconds(a.opt)*1000)
  d.swapAt=s.now+18000;lastAt=s.now
  for(let u of s.active)u.think=s.now+(u.bot?1420+u.m.place*671:0)
 }
 function swap(){
  a.round++
  const prev=d.index
  d.index=d.next
  const choices=poles.map((_,i)=>i).filter(i=>i!==d.index&&i!==prev)
  d.next=choices[randomInt(choices.length)]
  d.swapAt=a.from+a.round*18000
  s.event('swap',{index:d.index})
  for(let u of s.active){
   u.seating=0;u.think=s.now+270+u.m.place*161
   if(u.bot&&u.flags===32)u.flags=1
  }
  s.mark()
 }
 function stun(from,target,dir,power,reflected=false){
  if(target.m.stun>s.now)return
  if(!reflected&&target.m.reflect>s.now){
   s.event('parry',{id:target.id,from:from.id})
   target.m.caught++;target.m.reflect=0
   return stun(target,from,dir.map(x=>-x),.96,true)
  }
  const v=unit([dir[0],clamp(dir[1]+.18,.104,.5),dir[2]])
  const force=1+power*.56
  target.m.stun=s.now+870+Math.round(441*power)
  target.m.windUp=0;target.seating=0;target.think=target.m.stun+553+randomInt(347)
  target.force=v;target.knock=force
  from.m.blasts++;from.m.participated=true
  s.event('blow',{id:target.id,from:from.id,p:target.p,dir:v,force,reflected})
  s.mark()
 }
 function wave(u,dir){
  const m=u.m
  if(!m.windUp||m.stun>s.now||m.gust>s.now)return
  if(!field.validDirection(dir))return
  const power=charge(s.now,m.windUp)
  m.gust=s.now+2010+Math.ceil(457*power);m.windUp=0
  const src=chest(u)
  let n=0
  for(let target of s.active){
   if(target===u||target.m.stun>s.now||target.m.awayAt)continue
   const q=chest(target)
   if(!inCone(src,dir,q,gustReach[z],power)||blocked(z,src,q))continue
   const v=dist(src,q)<.24?dir:unit(delta(q,src))
   stun(u,target,v,power);n++
  }
  s.event('wave',{id:u.id,dir:unit(dir),p:src,power,n})
  s.mark()
 }
 function brace(u){
  let m=u.m
  if(m.guard>s.now||m.stun>s.now||m.windUp)return
  m.guard=s.now+4250;m.reflect=s.now+blockDuration
  s.event('brace',{id:u.id});s.mark()
 }
 function raise(u){
  if(u.m.windUp||u.m.reflect>s.now||u.m.gust>s.now||u.m.stun>s.now)return
  u.m.windUp=s.now;s.mark()
 }
 function input(u,x){
  if(a.phase!=='live'||u.m.awayAt)return
  if(x.action==='charge')raise(u)
  if(x.action==='block')brace(u)
  if(x.action==='wave')wave(u,x.dir)
 }
 function think(u,dt){
  const m=u.m,p=poles[d.index],slot=slotPoint(p,m.place,a.members.length)
  if(u.think>s.now){
   if(m.stun>s.now&&u.force&&u.knock>.035){
    const obstacle=arena.bounds
    let q=sum(u.p,u.force,u.knock*dt*arena.scale*3.22)
    q=q.map((x,i)=>clamp(x,obstacle[i]+.21,obstacle[i+3]-.24))
    field.steer(u,q,dt,u.knock*3.21)
    u.knock*=Math.exp(-dt*2.56)
   }
   return
  }
  u.force=null
  const gap=dist(slot,u.p)
  if(gap>.096){
   field.steer(u,slot,dt,1.33)
   if(gap>gustReach[z]*.74)return
  }else{
   u.flags=32;u.p=slot;u.v=[0,0,0];u.rot=[p.yaw,0]
  }
  const targets=s.active.filter(x=>x!==u&&x.m.stun<=s.now&&dist(chest(u),chest(x))<gustReach[z]*.741)
  const victim=field.nearest(u,targets)
  if(!victim)return
  if(victim.m.windUp&&s.now-victim.m.windUp>225&&m.guard<=s.now&&randomInt(8)===0)brace(u)
  if(s.now>=u.nextBlow&&!m.windUp&&m.gust<=s.now&&m.reflect<=s.now){
   if(!u.prepare)u.prepare=s.now+655+randomInt(820)
   if(s.now>=u.prepare){
    raise(u);u.prepare=0;u.launch=s.now+430+randomInt(345)
    u.nextBlow=s.now+3630+randomInt(880)
   }
  }
  if(m.windUp&&u.launch<=s.now){
   const v=delta(chest(victim),chest(u))
   wave(u,len(v)>.05?unit(v):[0,0,-1])
  }
 }
 function tick(dt){
  if(a.phase!=='live')return
  const ms=Math.min(135,s.now-lastAt)
  lastAt=s.now
  if(s.now>=a.end){
   const max=Math.max(...s.active.map(u=>u.m.score),0)
   return s.finish({success:max>0,title:max?'Эфир завершён':'Антенна свободна',detail:'Лучшее время без соперников '+(max*.1).toFixed(1).replace('.',',')+' с'})
  }
  if(s.now>=d.swapAt&&a.round<a.total)swap()
  const seated=[]
  for(let u of s.active){
   const {m}=u
   if(u.bot)think(u,dt);else field.limit(u)
   if(m.windUp&&s.now-m.windUp>2250){m.windUp=0;s.mark()}
   const sitting=!!(u.flags&32)&&onWire(poles[d.index],u.p)&&m.stun<=s.now&&!m.awayAt
   if(sitting){seated.push(u.id);m.participated=true}
   if(m.sitting!==sitting){m.sitting=sitting;s.mark()}
  }
  const owner=seated.length===1?seated[0]:''
  if(d.owner!==owner||seated.join()!==d.seated.join()){
   d.owner=owner;d.crowded=seated.length>1;d.seated=seated;s.mark()
  }
  if(owner){
   let u=s.place(owner)
   u.remainder+=ms
   const units=Math.floor(u.remainder*.01)
   if(units){
    u.remainder-=units*100
    u.m.score+=units;s.mark()
   }
  }
 }
 return {start,go,input,tick,
  leave(){if(s.active.length<2&&!s.people.some(u=>u.m.offline))s.finish({success:s.active.some(u=>u.m.score>0),title:'Антенна свободна'})}}
}
