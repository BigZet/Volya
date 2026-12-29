const {randomInt}=require('node:crypto')
const {hushStage,hushSpawn,hushStep,hushNear,hushRing,hushExit,hushRoof,hushDistance,hushPull,hushAlarmRadius}=require('./partyHush.js')
const {clamp}=require('./partyTracks.js')
const rounded=v=>Math.round(v*1000)
const alive=u=>!u.m.left&&!u.m.offline

module.exports=function hush(s){
 const {a}=s,d=a.data,hard=!!a.opt.hard
 let stage,cat,last=0,recent=0,opened=[],levelHits=0,clearing=0
 function spawn(u){
  const q=hushSpawn(u.m.place,a.members.length)
  u.pilot={...q,bits:0,since:s.now,babble:0,gasp:0,stamp:a.round,guard:0,peckAt:0,readyAt:0}
  Object.assign(u.m,{knots:0,stuck:0,whistle:0,beyond:0})
 }
 function setup(){
  stage=hushStage(d.route[a.round-1],d.variation)
  Object.assign(d,{index:stage.index,doors:stage.doors.map(()=>({lift:0,until:0,held:'',tug:0})),start:s.now,escape:0,clearAt:0})
  cat=d.cat={phase:'rest',at:s.now,due:0,x:0,y:.35,victim:'',bait:'',hit:false}
  opened=stage.doors.map(()=>null)
  levelHits=0;clearing=0
  for(let u of s.people)if(!u.bot&&!u.m.left)spawn(u)
  last=s.now
  savePose()
 }
 function savePose(){
  d.packet=s.people.map(u=>{
   const q=u.pilot
   if(!q||!u.active)return null
   const grip=q.grip
   return [rounded(q.x),rounded(q.y),rounded(q.vx),rounded(q.vy),q.face,+q.fly,
     grip?grip.side*(grip.i+1):0,grip?rounded(grip.x):0,grip?rounded(grip.y):0]
  })
  d.sample=s.now
 }
 function start(){
  d.variation=randomInt(4)
  d.route=a.opt.length?[0,1,2,3,4,5]:[0,1,2]
  if(a.opt.mix){
   // The first room always teaches the rope. A shuffled run picks from
   // alternate mechanisms without making a player learn two at once.
   let shuffled=[1,2,3,4,5]
   for(let i=4;i>0;i--){const j=randomInt(i+1),t=shuffled[i];shuffled[i]=shuffled[j];shuffled[j]=t}
   d.route=[0,...shuffled.slice(0,d.route.length-1)]
  }
  a.total=d.route.length
  Object.assign(d,{freed:0,assists:0,completed:0,hits:0})
  for(const u of s.humans)Object.assign(u.m,{pulls:0,diversions:0,help:0,saves:0,entangled:0,steps:0})
  setup()
 }
 function go(){
  const time=(stage.doors.length===1?41500:61000)+(s.humans.length-1)*2800+(stage.doors.some(g=>g.type===1)?7000:0)
  s.phase('live',Math.round(time*(hard?.70:1)))
  cat.due=s.now+(stage.index===0?8100:3400)
  last=s.now;d.start=s.now;d.sample=s.now
 }
 function free(q,id){
  const grip=q.grip
  if(!grip)return
  const gate=d.doors[grip.i]
  if(gate.held===id){gate.held='';gate.tug=0}
  q.grip=null
  s.mark()
 }
 function raise(g,u,knock){
  const gate=d.doors[g.i]
  if(!u||!alive(u))return
  const prior=gate.held&&s.place(gate.held)
  if(prior?.pilot)free(prior.pilot,prior.id)
  gate.until=s.now+(hard?2810:4340)+(knock?1270:0)
  gate.tug=0;gate.held=''
  opened[g.i]={id:u.id,at:s.now,passed:new Set()}
  if(!(u.pilot.touched&1<<g.i)){
   u.pilot.touched|=1<<g.i
   u.m.score+=knock?14:10
   u.m.pulls++
  }
  u.m.participated=true
  s.event('hush-open',{id:u.id,i:g.i,knock})
  s.mark()
 }
 function alert(u,call=false){
  const q=u.pilot,prev=cat.victim
  let x=q.x,y=q.y
  let gong=-1
  const ring=hushNear(q,stage,s.now-d.start,.31)
  if(call&&ring?.paw){
   const hit=stage.doors[ring.i]
   x=ring.x;y=hit.high;gong=ring.i
  }
  Object.assign(cat,{phase:'watch',at:s.now,due:s.now+(call?(hard?1000:1390):(hard?990:1510)),x:rounded(x)*.001,y:rounded(y)*.001,victim:u.id,bait:call?u.id:'',gong,hit:false})
  if(call){
   u.m.whistle=s.now+(hard?4250:3650)
   if(prev&&prev!==u.id){
    if(u.m.diversions<3*a.round)u.m.score+=3
    u.m.diversions++;d.assists++
   }
  }
  s.event('hush-listen',{id:u.id,call,redirect:!!(prev&&prev!==u.id),gong})
  s.mark()
 }
 function caught(u){
  const q=u.pilot
  u.m.knots=hard?5:3
  u.m.stuck=s.now+(hard?5000:3900)
  u.m.entangled++;d.hits++;levelHits++
  q.babble=0;q.vx=0;q.vy=0;q.bits=0
  free(q,u.id)
  s.event('hush-snare',{id:u.id})
  s.mark()
 }
 function untie(u,by){
  const q=u.pilot
  u.m.stuck=u.m.knots=0
  q.guard=s.now+1860;q.babble=0
  if(by&&by!==u){
   by.m.help++;by.m.participated=true;d.freed++
   if(by.m.help<=3*a.round)by.m.score+=8
  }
  s.event('hush-free',{id:u.id,friend:by&&by!==u?by.id:''})
  s.mark()
 }
 function strike(){
  let hit=false,block=false
  if(cat.gong>=0){
   const g=stage.doors[cat.gong],who=s.place(cat.bait)
   if(g?.type===1&&who&&alive(who)){
    raise(g,who,true);block=true
   }
  }
  for(const u of s.humans){
   const q=u.pilot
   if(q.guard>s.now||u.m.knots||hushDistance(q,cat)>hushAlarmRadius)continue
   if(hushRoof(q,stage)){block=true;continue}
   caught(u);hit=true
  }
  Object.assign(cat,{phase:'paw',at:s.now,due:s.now+410,hit,block})
  s.event('hush-paw',{hit,block})
  s.mark()
 }
 function patrol(){
  if(s.now<cat.due)return
  if(cat.phase==='watch')return strike()
  if(cat.phase==='paw'){
   const pause=cat.block?3380:cat.hit?2650:1930
   Object.assign(cat,{phase:'rest',at:s.now,due:s.now+Math.round(pause*(hard?.78:1)),victim:'',bait:''})
   s.mark();return
  }
  let who=null,best=0
  for(const u of s.humans){
   const q=u.pilot
   if(u.m.knots||hushRoof(q,stage)||q.guard>s.now)continue
   // Footsteps are quiet. A sustained pull, rattling or flapping draws
   // the cat's attention first, even if a different bird is closer.
   const score=1+(q.grip?8:0)+(q.fly?2:0)+clamp((q.babble-s.now)/1300)*4
    +(Math.abs(q.vx)>.12?1:0)+.21*Math.sin(s.now*.00043+u.m.place*2.7)
   if(score>best){best=score;who=u}
  }
  if(who)alert(who)
 }
 function peck(u){
  const q=u.pilot
  if(s.now<q.peckAt)return
  q.peckAt=s.now+182
  if(u.m.knots){
   u.m.knots--;u.m.participated=true
   if(!u.m.knots)untie(u,u)
   s.mark();return
  }
  const friend=s.humans.find(v=>v!==u&&v.m.knots&&hushDistance(q,v.pilot)<.414&&!stage.doors.some(g=>(q.x-g.x)*(v.pilot.x-g.x)<0&&d.doors[g.i].lift<.4))
  if(friend){untie(friend,u);return}
  if(q.grip){free(q,u.id);return}
  const ring=hushNear(q,stage,s.now-d.start)
  if(!ring){s.help(u,'Приблизьтесь к золотому кольцу.','key-round',900);return}
  if(ring.paw){s.help(u,'На красной кнопке подайте голос на F. Отбегите до удара!','paw-print',1150);return}
  const gate=d.doors[ring.i]
  if(gate.held||s.now<gate.until-650){s.help(u,gate.held?'Кольцо держит другая птица':'Проход открыт. Вперёд!','door-open',810);return}
  q.grip=ring;gate.held=u.id;gate.tug=0
  Object.assign(q,{x:ring.x,y:ring.y,vx:0,vy:0,fly:false,face:-ring.side,babble:s.now+1240})
  u.m.participated=true
  s.event('hush-grip',{id:u.id,i:ring.i})
  s.mark()
 }
 function input(u,m){
  if(a.phase!=='live'||d.clearAt||m.round!==a.round||s.now>=a.end)return
  const q=u.pilot
  if(!q||q.stamp!==a.round)return
  if(m.action==='drive'&&Number.isInteger(m.bits)&&m.bits>=0&&m.bits<=15){
   q.bits=m.bits;q.since=s.now
   if(m.bits&4)q.tapped=s.now+120
  }
  if(m.action==='peck')peck(u)
  if(m.action==='call'&&!u.m.knots&&u.m.whistle<=s.now){
   if(cat.phase==='paw'||cat.phase==='watch'&&(cat.bait||cat.due-s.now<153)){
    s.help(u,'Кот уже размахнулся. Отлетайте!','paw-print',820)
    return
   }
   u.m.participated=true
   alert(u,true)
  }
 }
 function advance(dt,now,heroes){
  const lifts=[]
  for(const g of stage.doors){
   const gate=d.doors[g.i]
   const open=gate.until>now
   let min=0
   for(const u of heroes)if(Math.abs(u.pilot.x-g.x)<.1149)min=Math.max(min,u.pilot.y+.246)
   gate.lift=Math.max(min,open?Math.min(1.812,gate.lift+dt*5.4):Math.max(0,gate.lift-dt*3.23))
   lifts.push(gate.lift)
  }
  for(const u of heroes){
   const q=u.pilot
   if(q.since+633<now)q.bits=0
   let bits=q.bits
   if(q.tapped&&now<q.tapped&&now>=q.flap)bits|=4
   if(u.m.knots)bits=0
   const px=q.x,py=q.y
   hushStep(q,bits,stage,lifts,now,dt)
   if(bits&4&&q.flap>now)q.tapped=0
   if(Math.abs(q.x-px)>.001||Math.abs(q.y-py)>.006)u.m.participated=true
   if(q.grip){
    const g=stage.doors[q.grip.i],gate=d.doors[g.i]
    gate.tug=clamp((q.x-q.grip.x)*q.grip.side/hushPull)
    if(gate.tug>=.999)raise(g,u,false)
   }
   for(const g of stage.doors){
    const owner=opened[g.i]
    if(q.x>g.x+.114&&u.m.beyond<=g.i){
     u.m.beyond=g.i+1;u.m.steps++;u.m.score+=5
     if(owner&&owner.id!==u.id&&!owner.passed.has(u.id)){
      owner.passed.add(u.id)
      const other=s.place(owner.id)
      if(other&&alive(other)){other.m.saves++;other.m.score+=5;d.assists++}
     }
     s.mark()
    }
   }
  }
 }
 function finish(win){
  s.finish({success:win,title:win?'Не разбудили хозяев!':'Кот закрыл мастерскую',
   detail:'Мастерские '+d.completed+' из '+a.total+' · Выручили друг друга '+(d.assists+d.freed)+' · Попали в клубок '+d.hits,
   winners:win?s.humans.map(u=>u.id):[]})
 }
 function clear(heroes){
  d.completed++
  for(const u of heroes)u.m.score+=20+(!levelHits?6:0)+Math.floor(Math.max(0,a.end-s.now)/7000)
  d.clearAt=s.now+1640
  a.end=d.clearAt+790
  s.event('hush-clear',{perfect:!levelHits})
  s.mark()
 }
 function tick(dt){
  if(a.phase!=='live')return
  if(d.clearAt){
   if(s.now>=d.clearAt){
    if(a.round>=a.total)return finish(true)
    a.round++;s.phase('ready',1910);setup()
   }
   return
  }
  if(s.now>=a.end)return finish(false)
  const heroes=s.humans
  if(!heroes.length)return
  let ms=Math.min(168,Math.max(0,s.now-last))
  const n=Math.max(1,Math.ceil(ms/10))
  for(let j=0;j<n;j++)advance(ms/n*.001,s.now-ms+(j+1)*ms/n,heroes)
  last=s.now
  for(const u of heroes)if(u.m.stuck&&s.now>=u.m.stuck)untie(u,null)
  patrol()
  const safely=heroes.filter(u=>hushExit(u.pilot)&&!u.m.knots).length
  if(d.escape!==safely){d.escape=safely;s.mark()}
  if(safely===heroes.length){
   if(!clearing)clearing=s.now
   if(s.now-clearing>=218)clear(heroes)
  }else clearing=0
  savePose()
  s.all('pose',{at:s.now,round:a.round,rows:d.packet,gates:d.doors.map(x=>[rounded(x.lift),rounded(x.tug)])})
  if(s.now-recent>595){recent=s.now;s.mark()}
 }
 function offline(u){
  if(!u.pilot)return
  free(u.pilot,u.id)
  u.pilot.bits=0;u.pilot.tapped=0
  if(cat?.victim===u.id&&cat.phase==='watch'){
   Object.assign(cat,{phase:'rest',at:s.now,due:s.now+680,victim:'',bait:''})
  }
  savePose()
 }
 function rejoin(u){
  if(!u.pilot||u.pilot.stamp!==a.round)spawn(u)
  const q=u.pilot
  for(const g of stage.doors)if(Math.abs(q.x-g.x)<.115&&d.doors[g.i].lift<q.y+.25){
   q.x=g.x+(q.x<g.x?-.12:.12);q.vx=0
  }
  q.guard=s.now+1120;q.bits=0
  savePose();s.mark()
 }
 return {start,go,input,tick,leave:offline,offline,rejoin}
}
