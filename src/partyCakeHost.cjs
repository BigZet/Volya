const {randomInt}=require('node:crypto')
const {cakeRoute,cakeIdle,cakeSlot,cakeBrake,cakeDrive,cakeStep,cakeAim,cakeHold}=require('./partyCake.js')
const mm=v=>Math.round(v*1000)
module.exports=function bakery(s){
 const {a}=s,d=a.data,hard=!!a.opt.hard
 let layout,q,last,recent=0,hurt=0
 function save(){
  d.sample=s.now
  d.pose=[q.x,q.y,q.vx,q.vy,q.roll,q.spin,q.slide,q.slip,q.rest,q.wear].map(mm)
  d.controls=s.people.map(u=>u.carrier?.bits||0)
 }
 function reset(u){
  u.carrier={since:0,bits:0,stamp:a.round,side:0,effort:0}
  u.m.brake=0
 }
 function setup(){
  d.index=d.route[a.round-1]
  layout=cakeRoute(d.index,d.seed,hard)
  q=cakeIdle()
  Object.assign(d,{start:s.now,next:0,braced:0,clearAt:0,dents:0})
  for(const u of s.people)if(!u.bot&&!u.m.left)reset(u)
  last=s.now;hurt=0
  save()
 }
 function start(){
  const first=a.opt.order||0
  d.route=a.opt.length?[first,(first+1)%3,(first+2)%3]:[first]
  d.seed=randomInt(10000009)
  a.total=d.route.length
  Object.assign(d,{completed:0,hits:0,stars:0,items:0})
  for(const u of s.humans)Object.assign(u.m,{gifts:0,catches:0})
  setup()
 }
 function go(){
  last=d.start=s.now
  s.phase('live',(layout.points.length===3?54600:71900)*(hard?.76:1))
  save()
 }
 function input(u,m){
  if(a.phase!=='live'||m.round!==a.round||d.clearAt||s.now>=a.end)return
  const p=u.carrier
  if(!p||p.stamp!==a.round)return
  if(m.action==='drive'&&Number.isInteger(m.bits)&&m.bits>=0&&m.bits<=15){
   p.since=s.now;p.bits=m.bits
   if(m.bits&4)p.flap=s.now+125
   if(m.bits&8)p.flap=0
  }else if(m.action==='brace'&&u.m.brake<=s.now&&d.braced<=s.now){
   const o=layout.points[d.next]
   if(!o)return
   const grab=Math.abs(q.slide)>.121||Math.abs(q.roll)>.194||cakeAim(q,o,s.now-d.start)&&Math.hypot(q.vx,q.vy)>.57
   if(grab){
    if(u.m.catches<4*a.round)u.m.score+=3
    u.m.catches++
   }
   cakeBrake(q)
   u.m.brake=s.now+(hard?4980:3850)
   d.braced=s.now+(hard?813:1070)
   s.event('cake-brake',{id:u.id,grab})
   s.mark()
  }
 }
 function hit(){
  if(hurt>s.now)return
  hurt=s.now+1800
  d.hits++;d.dents++
  const repair=d.dents%3===0
  if(repair){
   a.end=Math.max(s.now,a.end-(hard?5400:3000))
   cakeBrake(q)
   d.braced=s.now+470
  }
  s.event('cake-splash',{side:q.slide>0?1:-1,repair})
  s.mark()
 }
 function targetMet(heroes,o){
  const done=o.type<0
  q.rest=0;d.next++
  if(done){
   d.completed++
   const stars=Math.max(1,3-Math.min(d.dents,2))
   d.stars+=stars
   for(const u of heroes)if(u.carrier.effort>.12)u.m.score+=10+stars*8+Math.max(0,Math.floor((a.end-s.now)/4200))
   d.clearAt=s.now+2640
   a.end=d.clearAt+410
   s.event('cake-ready',{stars})
  }else{
   d.items++
   for(const u of heroes)if(u.carrier.effort>.12){u.m.gifts++;u.m.score+=11}
   s.event('cake-collect',{type:o.type})
  }
  s.mark()
 }
 function done(success){
  s.finish({success,title:success?d.stars===a.total*3?'Шеф в восторге!':'Подано!':'Чай уже остыл',
   detail:'Доставили '+d.completed+' из '+a.total+' · Звёзды '+d.stars+' из '+a.total*3+' · Украшения '+d.items+' · Вмятины '+d.hits})
 }
 function tick(){
  if(a.phase!=='live')return
  if(d.clearAt){
   if(s.now>=d.clearAt){
    if(a.round>=a.total)return done(true)
    a.round++;s.phase('ready',2420);setup()
   }
   return
  }
  if(s.now>=a.end)return done(false)
  const heroes=s.humans
  if(!heroes.length)return
  const ms=Math.min(168,Math.max(0,s.now-last))
  const pilots=heroes.map((u,i)=>{
   const p=u.carrier
   if(s.now-p.since>682)p.bits=0
   let bits=p.bits
   if(s.now<p.flap)bits|=4
   if(bits){
    p.effort+=ms*.001
    if(p.effort>.12)u.m.participated=true
   }
   return {side:cakeSlot(i,heroes.length),bits}
  })
  const pull=cakeDrive(pilots)
  const n=Math.max(1,Math.ceil(ms/10)),dt=ms/n*.001,o=layout.points[d.next]
  for(let i=0;i<n;i++){
   const now=s.now-ms+(i+1)*ms/n
   if(cakeStep(q,pull,layout,o,now-d.start,dt,d.braced>now))hit()
   if(q.rest>=cakeHold(o)){targetMet(heroes,o);break}
  }
  last=s.now
  save()
  s.all('pose',{at:s.now,round:a.round,pose:d.pose,next:d.next,braced:d.braced,controls:d.controls})
  if(s.now-recent>580){recent=s.now;s.mark()}
 }
 function offline(u){
  if(!u.carrier)return
  u.carrier.bits=0;u.carrier.flap=0
  save()
 }
 function rejoin(u){
  if(!u.carrier||u.carrier.stamp!==a.round)reset(u)
  offline(u);s.mark()
 }
 return {start,go,input,tick,leave:offline,offline,rejoin}
}
