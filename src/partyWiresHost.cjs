const {wireCourse,wirePose,wireWindow}=require('./partyWires.js')
const {onWire}=require('./partyRoost.js')
const {dist,delta,sum,dot,unit,clamp,len}=require('./partyTracks.js')
module.exports=function wires(s){
 const {a}=s,d=a.data,course=wireCourse(a.zone,a.opt),n=()=>a.members.length
 const wait=s=>s.humans.filter(x=>!x.m.time)
 let recent=0
 function synced(){return !!(a.opt.sync&&s.humans.length>1)}
 function courseAt(u){return wirePose(course,u.m.score,u.m,n())}
 function perch(u,initial=false){
  const q=courseAt(u)
  u.m.wings=0;u.m.support=0;u.airborne=0;u.onLine=0;u.dock=0;u.airTicks=0
  u.m.rest=s.now+(initial?160:541);u.m.turn++
  u.m.departed=false;u.m.permitted=false
  s.teleport(u,q.p,q.rot)
  s.mark()
 }
 function start(){
  d.total=course.total;d.liveAt=0;d.area=course.name;d.bunched=0
  d.team=synced()
  for(let u of s.humans){
   Object.assign(u.m,{resets:0,bonus:0,perfect:0,gift:0,turn:0,time:0,wait:false})
   perch(u,true)
  }
 }
 function go(){
  s.phase('live',[187000,226000,211000][a.zone])
  d.liveAt=s.now
  for(let u of s.humans)u.m.rest=s.now+60
  s.mark()
 }
 function fall(u,why){
  if(s.now<u.m.rest||u.m.time)return
  u.m.resets++;u.m.penalty+=2200
  s.event('fall',{id:u.id,why})
  perch(u)
 }
 function syncLines(){
  d.team=synced()
  let qs=s.humans.filter(x=>x.m.wait)
  if(!qs.length)return
  for(let v of qs)if(!d.team||s.humans.every(q=>q.m.score>=v.m.score)){
   v.m.wait=false;v.m.support=1;d.bunched=Math.max(d.bunched,v.m.score)
   s.event('together',{id:v.id,index:v.m.score},v)
  }
  s.mark()
 }
 function finish(){
  const completed=s.humans.filter(u=>u.m.time>0)
  const complete=d.team?completed.length===s.humans.length:completed.length>0
  const title=complete?d.team?'Вся стая в сборе!':'Финиш!':'Время вышло'
  const best=completed.reduce((x,y)=>Math.min(x,y.m.time),Infinity)
  const winners=complete?completed.filter(x=>d.team||x.m.time===best).map(x=>x.id):[]
  return s.finish({success:complete,title,winners,
   detail:'Метка пройдена, когда лапки коснулись перекладины. Срыв стоит 2,2 с. За сэкономленный взмах снимается 0,3 с.'})
 }
 function pass(u){
  const m=u.m,i=m.score+1,b=course.bars[i],perfect=m.wings<b.allow
  if(perfect){m.perfect++;m.bonus+=300}
  m.wings=0;m.support=0;m.score=i;m.wait=b.group&&d.team;m.participated=true
  m.departed=false;m.permitted=false
  u.airborne=0;u.airTicks=0;u.dock=0
  if(i===course.total){
   m.time=Math.max(100,s.now-d.liveAt+m.penalty-m.bonus)
   if(!d.team)a.end=Math.min(a.end,s.now+27800)
  }
  s.event('landed',{id:u.id,i,perfect,last:m.time>0});s.mark()
  if(m.wait)syncLines()
  if(!wait(s).length)a.end=Math.min(a.end,s.now+1350)
 }
 function floor(u){
  const {m}=u
  return course.bars[m.score+1]
 }
 function lift(u){
  if(u.airborne)return
  u.airborne=s.now;u.m.departed=true
  s.mark()
 }
 function move(u,old){
  const {m}=u
  if(a.phase!=='live'||m.time||s.now<m.rest)return
  const target=floor(u),prior=course.bars[m.score]
  const on=!!(u.flags&32)
  if(on&&onWire(prior,u.p)){
   if(u.airborne){u.airborne=0;m.departed=false;m.wings=0;u.airTicks=0;s.mark()}
   return
  }
  if(m.wait){
   if(dist(prior.q,u.p)>prior.width+.33)return perch(u)
   return
  }
  const lifted=!!(u.flags&1)||dist(prior.q,u.p)>prior.width*.58
  if(lifted)lift(u)
  if(!u.airborne)return
  if(u.flags&1)u.airTicks++
  if(u.p[1]<target.drop||s.now-u.airborne>9500)return fall(u,'low')
  if(dist(u.p,target.q)>dist(prior.q,target.q)+5.6*course.scale)return fall(u,'low')
  if(on&&onWire(target,u.p)&&u.airTicks>=2&&s.now-u.airborne>=182){
   const permitted=s.now<u.dock&&m.permitted
   if(!permitted&&!wireWindow(target,s.now,d.liveAt,a.opt.hard).green)return fall(u,'hot')
   return pass(u)
  }
  if(!(u.flags&1)&&s.now-u.airborne>290)return fall(u,'floor')
 }
 function input(u,x){
  const {m}=u
  if(a.phase!=='live'||s.now<m.rest||m.time||x.turn!==m.turn)return
  if(x.action==='return'&&!m.wait)return fall(u,'back')
  if(x.action==='aid'&&d.team){
   const v=s.humans.find(v=>v.id!==u.id&&v.m.departed&&!v.m.support)
   if(!v||m.gift>s.now||m.departed)return
   m.gift=s.now+6600;v.m.support=1
   s.event('aid',{id:v.id,from:u.id})
   s.mark()
   return
  }
  if(x.i!==m.score||m.wait)return
  const target=floor(u)
  if(x.action==='beat'){
   if(u.lastBeat&&s.now-u.lastBeat<151)return
   u.lastBeat=s.now
   lift(u)
   m.wings++
   if(m.wings>target.allow+m.support)return fall(u,'excess')
   s.mark()
  }
  if(x.action==='dock'&&u.airborne&&s.now>=u.dock){
   if(dist(u.p,target.q)>course.catch*1.36+target.width*.55)return
   if(!wireWindow(target,s.now-58,d.liveAt,a.opt.hard).green)return
   u.dock=s.now+1080;m.permitted=true
  }
 }
 function tick(){
  if(a.phase!=='live')return
  if(s.now>=a.end)return finish()
  for(let u of s.humans){
   if(u.m.permitted&&s.now>u.dock){u.m.permitted=false;s.mark()}
  }
 }
 function lineup(){
  d.team=synced()
  syncLines()
  if(!wait(s).length)a.end=Math.min(a.end,s.now+1310)
  s.mark()
 }
 return {start,go,move,input,tick,offline:lineup,leave:lineup,rejoin(u){if(!u.m.time)perch(u);lineup()}}
}
