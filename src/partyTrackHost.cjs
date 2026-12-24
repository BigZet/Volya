const {getCourse,clamp,lerp,delta,len,sum,unit,dot,dist,look,gridAt,gatePass}=require('./partyTracks.js')
const {trackFor}=require('./partyRules.js')
const {randomInt}=require('node:crypto')
const {blocked}=require('./partyWalls.cjs')
const forms=['Солнце','Капля','Лист','Луна']
const hues=['Янтарь','Бирюза','Коралл','Сирень']
const low=[.5,3.44,2.14]

module.exports=function makeTrack(s){
 const {a}=s,d=a.data,course=trackFor(a),gates=course.gates,total=gates.length
 const race=a.mode==='race',post=a.mode==='relay',radar=a.mode==='radar',z=a.zone
 const resetFine=[2500,4500,3100][z]
 function teamIndex(u){return race?u.m.score:d.gate}
 function nominate(){
  if(!d.manual)return
  const team=s.humans
  const holder=team.findIndex(v=>v.id===d.holder)
  d.receiver=team.length>1?team[(holder+1)%team.length].id:null
  s.mark()
 }
 function start(){
  d.gate=0;d.total=total;d.gold=course.gold;d.penalty=0;d.passes=0
  d.reverse=!!a.opt.reverse
  if(radar&&s.humans.length>1)d.navigator=a.host
  if(post){
   d.holder=a.host
   d.stops=[]
   if(s.humans.length===1&&a.opt.catch)a.opt.catch=0
   d.manual=!!a.opt.catch
   d.dropped=d.exact=0
   nominate()
   let target=d.manual?Math.max(s.humans.length-1,Math.round(total/5.3)):Math.min(Math.round(total/3.9),Math.max(3,s.humans.length))
   for(let i=1;i<=target;i++)d.stops.push(Math.round(total*i/(target+1))-1)
  }
  s.humans.forEach((u,i)=>{
   u.m.clean=0;u.m.streak=0;u.m.split=0
   if(post)u.m.caughtMail=u.m.sentMail=0
   const q=gridAt(course,i,s.humans.length)
   u.start=q;s.teleport(u,q,course.facing)
  })
 }
 function go(){
  d.liveAt=s.now
  const seconds=Math.max(115,course.gold*.0049)*(race?1:1.57)
  s.phase('live',Math.round(seconds*1000))
  if(radar&&d.navigator)newCode()
 }
 function newCode(){
  const symbol=randomInt(4),hue=randomInt(4),other=(symbol+1+randomInt(3))%4,second=(hue+1+randomInt(3))%4
  const picks=[[symbol,hue],[symbol,second],[other,hue],[other,second]]
  for(let i=3;i>=1;i--){
   const j=randomInt(i+1);[picks[i],picks[j]]=[picks[j],picks[i]]
  }
  d.signal={symbol,hue,picks,since:s.now,called:0,locked:false,bad:-1,clear:0}
  s.mark()
 }
 function score(u){
  const i=teamIndex(u)
  if(u.m.time||i>=total)return
  let pose=u.p
  const current=[pose[0],pose[1]+course.h,pose[2]]
  const previous=u.lastPoint||current
  u.lastPoint=current
  if(a.phase!=='live'||post&&(u.id!==d.holder||d.handoff)||radar&&(d.navigator&&(u.id===d.navigator||!d.signal?.locked)))return
  if(s.now<(u.nextGate||0))return
  const g=gates[i],r=gatePass(g,previous,current)
  if(!r)return
  const elapsed=s.now-d.liveAt
  const segmentMin=1000*g.segment/[8.5,36,23][z]
  if(elapsed<segmentMin||s.now<(u.previousGate||0)+segmentMin*.55)return
  const clean=r.error<.42
  u.nextGate=s.now+92;u.previousGate=s.now
  const targets=race?[u]:s.humans
  if(!race)d.gate=i+1
  for(const q of targets){
   q.m.score=i+1
   q.m.participated=true
   q.m.streak=clean?q.m.streak+1:0
   if(clean)q.m.clean++
   q.m.split=elapsed+(race?q.m.penalty:d.penalty)-g.pilot
   q.nextGate=u.nextGate
   if(i+1===total)q.m.time=Math.max(1,Math.round(elapsed+(race?q.m.penalty:d.penalty)))
  }
  s.event('gate',{id:u.id,index:i,clean,boost:Math.min(3,u.m.streak),done:i+1===total,q:g.q})
  if(i+1===total){
   if(!race||s.humans.every(x=>x.m.time)){
    d.doneAt=s.now+1180
    a.end=d.doneAt
   }else{
    a.end=Math.min(a.end,s.now+Math.max(36000,course.gold*.88))
   }
  }else if(post&&d.stops.includes(i)){
   d.handoff=true;d.lastPass=s.now;nominate()
  }else if(radar&&d.navigator)newCode()
  s.sync()
 }
 function restart(u){
  if(s.now<(u.restart||0)||u.m.time||d.transfer?.timed&&d.transfer.id===u.id)return
  let i=teamIndex(u)
  let point=i?gates[i-1].q.slice():u.start.slice()
  if(i)point[1]-=course.h
  u.restart=s.now+2200
  if(race)u.m.penalty+=resetFine
  else if(post&&u.id===d.holder||radar&&u.id!==d.navigator)d.penalty+=resetFine
  const next=gates[i]
  if(!next)return
  u.m.streak=0;u.lastPoint=null
  s.teleport(u,point,look(delta(next.q,point)))
  s.event('return',{ms:race||post&&u.id===d.holder||radar?resetFine:0},u)
  s.mark()
 }
 function pass(u,m){
  if(!d.handoff||d.holder!==u.id||d.transfer||s.now<(u.pass||0)||s.now<(d.retryAt||0))return
  u.pass=s.now+410
  const peers=s.humans.filter(q=>q.id!==u.id)
  const timed=!!(peers.length&&d.manual)
  const threshold=timed?[2.54,13.2,8.34][z]:[1.87,10.6,6.5][z]
  const start=[u.p[0],u.p[1]+.15,u.p[2]]
  let target,receiver,toSelf=!peers.length
  if(peers.length){
   if(!(u.flags&1))return s.help(u,'Взлетите, чтобы передать конверт.','wind')
   if(timed&&!d.receiver)nominate()
   const eligible=peers.filter(v=>(!timed||v.id===d.receiver)&&v.flags&1&&dist(u.p,v.p)<threshold)
   if(!eligible.length)return s.help(u,timed?'Следующий курьер должен лететь рядом с вами.':'Напарник должен лететь рядом. Ведите его через последние ворота.','send')
   const open=eligible.filter(v=>!blocked(z,start,sum(v.p,[0,.14,0]),true))
   if(!open.length)return s.help(u,'На пути преграда. Вылетите на открытое место.','map-pin')
   open.sort((x,y)=>dist(x.p,u.p)-dist(y.p,u.p))
   receiver=open[0]
   target=sum(receiver.p,[0,.14,0])
   if(timed&&dist(start,target)>threshold*.42){
    const v=m.dir
    if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)||Math.abs(len(v)-1)>.1||dot(unit(v),unit(delta(target,start)))<.31)
     return s.help(u,'Повернитесь к следующему курьеру.','crosshair')
   }
  }else{
   const direction=m.dir
   if(!Array.isArray(direction)||direction.length!==3||!direction.every(Number.isFinite)||len(direction)<.9||len(direction)>1.1)return
   const g=gates[d.gate]
   const v=delta(g.q,start),range=len(v),ray=unit(direction)
   const t=dot(ray,v),limit=g.r*.56
   const missed=range>g.segment*2.1||t<0&&range>limit||dist(g.q,sum(start,ray,t))>limit
   if(missed){
    target=sum(start,ray,clamp(Math.abs(t),limit,2*g.segment))
    s.event('toss',{q:start,to:target,ms:410,miss:true})
    s.help(u,'Совместите прицел с круглой печатью на следующих воротах.','target')
    return
   }
   target=g.q;receiver=u
  }
  const ms=timed?Math.round(1370+313*dist(target,start)/threshold):Math.round(clamp(1000*dist(target,start)/[6.5,32,19][z],230,670))
  d.transfer={id:receiver.id,at:s.now,until:s.now+ms,solo:toSelf,timed}
  s.event('toss',{q:start,to:target,ms,id:receiver.id,solo:toSelf,timed})
  s.sync()
 }
 function drop(why){
  d.transfer=null;d.retryAt=s.now+845;d.dropped++;d.penalty+=2000
  s.event('drop',{why,id:d.receiver})
  s.sync()
 }
 function catchLetter(u){
  const t=d.transfer
  if(!t?.timed||t.id!==u.id||t.caught)return
  let wait=t.until-s.now
  if(wait>495)return drop('early')
  if(wait< -168)return drop('late')
  if(!(u.flags&1))return drop('floor')
  t.caught=true;t.exact=wait<=213&&wait>=-47
  s.sync()
 }
 function radarInput(u,m){
  const sig=d.signal
  if(!sig||sig.locked||!d.navigator||u.m.time)return
  if(m.action==='radio'&&u.id!==d.navigator&&!sig.called){
   sig.called=s.now
   s.event('radio',{hue:sig.hue,id:u.id});s.mark()
  }
  if(u.id!==d.navigator||m.action!=='beacon'||!Number.isInteger(m.index)||!sig.picks[m.index]||sig.clear>s.now)return
  const [shape,color]=sig.picks[m.index]
  if(shape===sig.symbol&&color===sig.hue){
   sig.locked=true;sig.since=s.now;sig.bad=-1;u.m.participated=true
   s.event('lock',{index:d.gate})
  }else{
   sig.bad=m.index;sig.clear=s.now+1650;d.penalty+=2000
   s.event('misdial',{index:d.gate})
  }
  s.sync()
 }
 function input(u,m){
  if(a.phase!=='live'||u.m.time||u.m.left)return
  if(m.action==='reset'&&u.id!==d.navigator)return restart(u)
  if(post&&m.action==='pass')return pass(u,m)
  if(post&&m.action==='catch')return catchLetter(u)
  if(radar)return radarInput(u,m)
 }
 function leave(u){
  if(u.id===d.holder){
   d.holder=s.humans[0]?.id
   d.transfer=null
  }
  if(d.transfer?.id===u.id)d.transfer=null
  if(d.manual&&(d.receiver===u.id||!d.receiver||d.receiver===d.holder))nominate()
  if(radar&&s.humans.length<2||d.navigator===u.id){
   d.navigator=null;d.signal=null
  }
  s.mark()
 }
 function tick(){
  if(a.phase!=='live')return
  if(d.manual&&!d.receiver&&s.humans.length>1)nominate()
  const tr=d.transfer
  if(tr&&s.now>=tr.until){
   const v=s.place(tr.id)
   if(tr.timed&&!tr.caught){
    if(s.now>tr.until+168)drop('late')
   }else{
    if(v&&v.active&&!v.m.offline){
     let sender=s.place(d.holder)
     if(sender)sender.m.sentMail++
     d.holder=v.id;d.handoff=false;d.passes++
     v.m.participated=true;v.m.caughtMail++;v.lastPoint=null
     if(tr.exact)d.exact++
     s.event('receive',{id:v.id,exact:!!tr.exact})
     nominate()
    }
    d.transfer=null;s.sync()
   }
  }
  if(s.now>=a.end){
   const detail=d.manual?'Передачи · '+d.passes+'   Точно в срок · '+d.exact+'   Потеряно писем · '+d.dropped:''
   s.finish({title:!s.humans.some(u=>u.m.time)?'Время вышло':post?'Почта пришла!':radar?'Эфир свободен':'Финиш!',detail})
  }
 }
 return {start,go,move:score,tick,input,leave,offline:leave}
}
