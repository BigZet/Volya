const {randomInt}=require('node:crypto')
const {clamp,sum,dist,dot,len,delta,unit,look}=require('./partyTracks.js')
const {hideSpace,catchRay,inside,radarDirection}=require('./partyHideSpots.js')
const {publicBird}=require('./partyRules.js')
const {blocked}=require('./partyWalls.cjs')
const shuffle=v=>{
 for(let j=v.length-1;j>0;j--){
  const k=randomInt(j+1)
  ;[v[j],v[k]]=[v[k],v[j]]
 }
 return v
}
module.exports=function makeHide(s){
 const {a}=s,z=a.zone,layout=hideSpace[z]
 let turnOrder=[],autoNext=0,solo=false,d=a.data
 function eye(u){return sum(u.p,[0,publicBird.height[u.m.bird]*(u.flags&1?.72:.85),0])}
 function hiders(){return s.active.filter(x=>!x.m.seeks)}
 function hunters(){return s.humans.filter(x=>x.m.seeks)}
 function inBounds(u){return inside(u.p,layout.bounds,[.08,.3,.17][z])}
 function start(){
  turnOrder=s.humans.map(u=>u.id)
  solo=turnOrder.length===1
  if(solo){
   const pool=shuffle(layout.zones.map((_,i)=>i))
   const amount=a.opt.hard?4:3
   const birds=[1,2,3,1]
   for(let i=0;i<amount;i++){
    const bot=s.bot(birds[i])
    bot.static=true
    const list=layout.spots.map((q,index)=>({q,index})).filter(x=>x.q[0]===pool[i])
    bot.m.spot=list[randomInt(list.length)].index
   }
  }
  for(let u of s.people){
   u.m.found=0;u.m.hiddenWin=false;u.m.wins=0
  }
  a.total=a.opt.rounds===1&&!solo?turnOrder.length:1
  setup()
 }
 function setup(){
  const next=turnOrder[a.round-1]||s.humans[0].id
  const seeker=s.active.find(u=>u.id===next)||s.humans[0]
  if(!seeker)return s.cancel('')
  d=a.data={seeker:seeker.id,solo,remaining:0,hidden:0,count:0,found:0,pulses:0}
  let i=0
  for(let u of s.people){
   let {m}=u
   if(!u.active)continue
   const seeks=u.id===seeker.id
   Object.assign(m,{seeks,ready:u.bot,caught:false,ink:'',paint:2,echo:2,scanAt:0,awayAt:0,pulse:0})
   u.caughtAt=0;u.nextDye=0;u.sinceSignal=0;u.sentSignal=0;u.nextTag=0;u.peek=0
   if(!seeks){d.hidden++;d.remaining++}
   if(u.bot){
    const [area,x,y,z0,yaw,ink]=layout.spots[m.spot]
    u.p=[x,y,z0];u.rot=[yaw,0];u.flags=32;m.ink=ink
    continue
   }
   let q=layout.start.slice()
   if(!seeks){
    const n=i++
    const gap=[.37,.79,.54][z]
    q=sum(q,[(n%2===0?-1:1)*gap*(1+(n>>1)),0,z===2?0:(n%2===0?1:-1)*gap*.51])
   }
   u.hideFrom=q.slice()
   s.teleport(u,q,[seeks?0:Math.PI*.49*(i%2?1:-1),0])
  }
  d.count=d.hidden
  s.phase('ready',solo?3450:33000)
  autoNext=0
 }
 function go(){
  d.since=s.now;d.decoy=null
  s.phase('live',a.opt.hard?120000:90000)
  autoNext=s.now+(solo?17600:21000)
  for(let u of s.people){u.nextDye=0;u.m.paint=2;u.m.inkUntil=0}
  s.event('hunt',{seeker:d.seeker,round:a.round})
 }
 function complete(){
  const survivors=hiders()
  for(let u of survivors){
   u.m.score+=16;u.m.wins++
   if(!u.bot&&!solo){
    u.m.hiddenWin=true
    u.m.participated=true
   }
  }
  const all=survivors.length===0
  const seeker=s.place(d.seeker)
  if(all&&seeker)seeker.m.wins++
  d.remaining=survivors.length
  if(a.round<a.total&&s.humans.length>1){
   d.last=all?'Стая обнаружена':'Ускользнули · '+survivors.map(u=>u.m.name).join(', ')
   s.phase('gap',5500);s.sync()
  }else{
   const winners=a.total===1?(all?[d.seeker]:survivors.map(x=>x.id)):undefined
   let result={title:a.total===1?(all?'Все найдены!':'Мастера маскировки'):'Прятки окончены',success:!solo||all}
   if(winners)result.winners=winners
   if(solo&&!all)result.detail='Остались в укрытии · '+survivors.map(u=>layout.zones[layout.spots[u.m.spot][0]]).join(', ')
   s.finish(result)
  }
 }
 function closest(u){
  return hiders().filter(inBounds).sort((x,y)=>dist(x.p,u.p)-dist(y.p,u.p))[0]
 }
 function pulse(u,v,decoy=false){
  const dir=radarDirection(u.p,v.p),rough=dist(u.p,v.p),dy=v.p[1]-u.p[1]
  const bin=Math.PI/(solo?11:8),band=[.71,3.94,2.47][z]
  const compass=Math.round(dir/bin)*bin
  const level=Math.abs(dy)<[.44,1.6,1.2][z]?0:Math.sign(dy)
  const zone=v.bot&&v.m?.spot!=null?layout.zones[layout.spots[v.m.spot][0]]:''
  s.event('pulse',{dir:compass,band,level,range:Math.ceil(rough/band),zone,bird:v.m.bird,auto:decoy},u)
 }
 function ready(u){
  if(u.m.seeks||a.phase!=='ready')return
  u.m.ready=!u.m.ready;u.m.participated=true
  if(hiders().every(x=>x.m.ready))a.end=Math.min(a.end,s.now+1900)
  s.sync()
 }
 function scan(u){
  if(!u.m.seeks||a.phase!=='live'||s.now<u.m.scanAt||u.m.caught)return
  let v=closest(u)
  if(!v)return
  u.m.scanAt=s.now+(solo?5500:8500)
  pulse(u,v)
  u.m.participated=true
  if(!v.bot)s.event('detected',{},v)
  s.mark()
 }
 function camouflage(u,m){
  if(u.m.seeks||!['ready','live'].includes(a.phase)||s.now<u.nextDye)return
  if(typeof m.ink!=='string'||!/^[0-9a-f]{6}$/i.test(m.ink))return
  if(a.phase==='live'){
   if(!u.m.paint)return s.help(u,'Краска кончилась. Следите за водящим.','palette',1700)
   u.m.paint--
  }
  u.m.ink=m.ink.toLowerCase();u.m.participated=true
  u.nextDye=s.now+620;u.m.inkUntil=u.nextDye
  s.event('dyed',{ink:u.m.ink},u);s.sync()
 }
 function decoy(u,m){
  if(u.m.seeks||!u.m.echo||a.phase!=='live'||s.now<u.sentSignal)return
  if(!Array.isArray(m.q)||m.q.length!==3||!m.q.every(Number.isFinite))return
  if(dist(m.q,u.p)>layout.reach*1.9||!inside(m.q,layout.bounds,2))return
  u.m.echo--;u.m.participated=true;u.sentSignal=s.now+3600
  for(let hunter of hunters())pulse(hunter,{p:m.q,m:u.m},true)
  s.event('fake',{q:m.q},u)
  s.mark()
 }
 function tag(u,m){
  if(!u.m.seeks||a.phase!=='live'||s.now<u.nextTag)return
  if(!Array.isArray(m.dir)||m.dir.length!==3||!m.dir.every(Number.isFinite)||Math.abs(len(m.dir)-1)>.085)return
  const target=typeof m.id==='string'?s.place(m.id):null
  u.nextTag=s.now+375
  const origin=eye(u)
  if(!target||target.m.seeks||target.m.offline||!target.active||!inBounds(u)||!inBounds(target)){
   s.event('miss',{},u);return
  }
  const ray=catchRay(origin,unit(m.dir),target.p,publicBird.height[target.m.bird],layout.reach,.092,z?.89:.265)
  if(!ray||blocked(z,origin,ray.target)&&blocked(z,origin,eye(target))){
   s.event('miss',{},u);return
  }
  // The same bird cannot be scored twice. A caught human joins the search
  // with no directional pulse and may still earn points by finding others.
  target.m.seeks=true;target.m.caught=true;target.m.ink='';target.caughtAt=s.now
  const points=u.m.caught?7:12
  u.m.score+=points;u.m.found++;u.m.participated=true
  d.remaining--;d.found++
  s.event('spotted',{id:u.id,target:target.id,points,q:target.p})
  s.sync()
  if(!d.remaining)complete()
 }
 function input(u,m){
  switch(m.action){
   case'ready':return ready(u)
   case'scan':return scan(u)
   case'ink':return camouflage(u,m)
   case'whistle':return decoy(u,m)
   case'tag':return tag(u,m)
  }
 }
 function leave(u){
  if(s.humans.length<2&&!solo){s.finish({success:false,title:'Прятки прерваны',detail:'В стае осталось меньше двух игроков.',winners:[]});return}
  if(d.seeker===u.id){
   const hunter=s.humans.find(x=>x.m.seeks)||s.humans[0]
   hunter.m.seeks=true;hunter.m.caught=false;hunter.m.ink=''
   d.seeker=hunter.id
  }
  d.remaining=hiders().length
  if(d.remaining<=0&&a.phase!=='gap')complete()
  s.mark()
 }
 function tick(dt){
  if(a.phase==='gap'){
   if(s.now>=a.end){a.round++;setup();s.sync()}
   return
  }
  for(let u of s.humans){
   if(!inBounds(u)){
    if(!u.m.awayAt){u.m.awayAt=s.now;s.mark()}
    else if(s.now-u.m.awayAt>3700){
     s.teleport(u,u.hideFrom||layout.start)
     u.m.awayAt=0;s.event('boundary',{},u);s.mark()
    }
   }else if(u.m.awayAt){u.m.awayAt=0;s.mark()}
  }
  if(a.phase!=='live')return
  if(s.now>=autoNext){
   autoNext=s.now+Math.min(19000,Math.max(6400,(a.end-s.now)*.446))
   const target=hiders()
   if(target.length){
    const v=target[d.pulses++%target.length]
    hunters().forEach(x=>pulse(x,v,true))
    if(!v.bot)s.event('pinged',{},v)
   }
  }
  if(s.now>=a.end){complete();return}
  for(let u of hiders()){
   const t=Math.floor((s.now-d.since)/11000)
   if(t>(u.sinceSignal||0)&&!u.bot){u.sinceSignal=t;u.m.score++;s.mark()}
  }
 }
 return {start,go,input,tick,leave}
}
