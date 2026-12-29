const {boardIds,station,gate,entryDistance,beat,acts,stageAt,flightMs,finishRun,pumpCenter,trickCenter,pumpRange,trickRange,stunt,ollie}=require('./nevaSkateRules')
const {abs,max,min,round}=Math
const style=(m,q)=> (m.alt===true?3:0)+(m.axis===-1?0:m.axis===1?1:m.axis===0?2:q.lean<-.34?0:q.lean>.34?1:2)
const boards=s=>boardIds.map(id=>s.units[id]).filter(q=>q?.owner&&q.sk)
const sync=s=>boards(s).filter(q=>!q.sk.start)
const budget=4
module.exports=(api,record,medal)=>{
 const tell=(p,event,opts={})=>api.send(p.ws,{t:'ride',a:'skate',event,...opts})
 function launch(r,s,now){
  const pair=sync(s),seed=Math.floor(Math.random()*8)
  const start=Math.max(now+2340,...pair.map(q=>q.sk.from[0]+q.sk.from[4]+1860))
  for(const q of pair){
   Object.assign(q.sk,{start,duet:pair.length===2,seed})
   const who=r.list.get(q.owner)
   if(who)tell(who,'go',{n:pair.length})
  }
  s.dirty=true
 }
 function activate(r,s,p,q,now){
  if(q.sk){
   if(!q.sk.start)launch(r,s,now)
   else if(now>q.sk.start+finishRun)drop(s,q)
   return
  }
  const partner=boards(s).find(k=>k!==q)
  if(partner?.sk.start){
   tell(p,'stage',{wait:max(1,Math.ceil((partner.sk.start+finishRun-now)/1000))});return
  }
  if(q.rail||q.edgeHop||q.height>.025||abs(q.speed)>3.491||entryDistance(q)>7.68){
   tell(p,'here',{at:gate(q)});return
  }
  const from=[now,q.x,q.z,q.yaw,round(960+entryDistance(q)*168)]
  q.sk={from,start:0,lane:station(q),seed:0,count:0,combo:0,pairs:0,score:0,marks:[]}
  q.trickAt=q.trickN=q.railHit=q.turn=0
  q.pumped=q.flipped=-1;q.accuracy=0
  q.slide=q.impact=0
  if(partner)launch(r,s,now)
  else{
   tell(p,'ready')
   for(const peer of r.list.values())if(peer!==p&&api.send&&boardIds.includes(s.pass[peer.id]?.id))tell(peer,'come')
  }
  s.dirty=true
 }
 function drop(s,q){
  if(!q?.sk)return
  const sk=q.sk
  for(const other of boards(s))if(other!==q&&other.sk.start===sk.start)other.sk.duet=false
  delete q.sk
  q.combo=q.trickN=q.trickAt=q.edgeRoll=q.pumped=q.accuracy=q.bankAngle=0
  q.speed=0;q.lean=0;q.dy=Math.min(q.dy||0,0)
  if(q.height>0)q.take=Date.now()
  s.dirty=true
 }
 function control(r,s,p,q,m,now){
  if(m.a==='program'){activate(r,s,p,q,now);return}
  if(!q.sk){
   if(m.a==='jump'&&ollie(q,now))s.dirty=true
   if(m.a==='flip'&&q.height>.035&&now>=(q.trickAt||0)+372){
    q.trick=style(m,q);q.trickAt=now
    q.trickN=(q.trickN||0)+1;s.dirty=true
   }
   return
  }
  const sk=q.sk,b=beat(sk,now)
  if(b.prelude||b.final)return
  const n=b.i
  if(m.a==='jump'&&q.pumped!==n){
   const miss=abs(b.until-pumpCenter)
   if(miss>pumpRange){tell(p,'pump',{late:b.inAir});return}
   q.pumped=n;q.accuracy=round(100*(1-miss/pumpRange))*.01
   tell(p,'pumpOk',{n:round(q.accuracy*100)})
   s.dirty=true
  }
  if(m.a==='flip'&&q.flipped!==n){
   const miss=abs(-b.until-trickCenter)
   if(miss>trickRange){tell(p,'timing',{late:-b.until>trickCenter});return}
   q.trick=style(m,q);q.trickAt=now;q.flipped=n
   s.dirty=true
  }
 }
 function recordMove(p,q){
  p.tricks?.add(q.trick)
  if(!q.fullSix&&p.tricks?.size===6){
   q.fullSix=1
   medal(p,'tricks',79,'Шесть трюков за заезд',10)
  }
  if(record(p,'deck',q.score))q.record=q.score
  if(!q.won&&q.score>=2600){q.won=true;api.progress.give(p,45,'Фестиваль у рампы',6)}
 }
 const clean=(q,i)=>q.pumped===i&&q.flipped===i&&q.trick===stunt(q.sk.seed,i,q.sk.lane)
 function judge(s,r,team,i,now){
  const duo=team.length===2
  const gap=duo?abs(team[0].trickAt-team[1].trickAt):0
  const matched=duo&&gap<=419&&team.every(q=>clean(q,i))
  for(const q of team){
   const p=r.list.get(q.owner),sk=q.sk
   if(!p||sk.marks.length>i)continue
   const goal=stunt(sk.seed,i,sk.lane)
   const perfect=clean(q,i)
   const style=q.flipped===i&&q.trick===goal
   const precision=max(0,1-abs(q.trickAt-stageAt(sk.start,i)-trickCenter)/trickRange)
   sk.combo=perfect?1+sk.combo:0
   sk.count+=+perfect
   sk.pairs+=+matched
   sk.marks.push(matched?3:perfect?2:style?1:0)
   const pts=round((style?140+precision*124:0)+(perfect?128+q.accuracy*101+sk.combo*33:0)+(matched?243:0))
   sk.score+=pts;q.score+=pts
   if(style)recordMove(p,q)
   tell(p,'mark',{i,goal,pts,paired:matched,perfect,duo,gap,miss:q.pumped!==i?1:q.flipped!==i?2:!style?3:0})
   if(i===acts-1){
    const win=sk.pairs>=budget
    if(win){
     medal(p,'skatePair',82,'Ласточка и тень',11)
     record(p,'skatePair',sk.score)
    }else if(sk.count>=budget)api.progress.give(p,44,'Прокат на набережной',6,'ride:soloOnDeck')
    sk.done=now
    tell(p,'final',{win,solo:!duo,n:sk.count,pairs:sk.pairs,score:sk.score})
   }
  }
  s.dirty=true
 }
 function tick(s,r,now){
  const party=boards(s)
  if(!party.length)return
  const lead=party[0].sk
  if(!lead.start){
   if(now>lead.from[0]+15100)launch(r,s,now)
   return
  }
  let i=lead.marks.length
  while(i<acts&&now>=stageAt(lead.start,i)+flightMs){judge(s,r,party,i,now);i++}
  if(now>lead.start+finishRun+1850)for(const q of party)drop(s,q)
 }
 function landing(r,s,p,q,now){
  if(q.sk)return
  if(q.railHit){
   const cm=q.railHit;q.railHit=0
   if(cm>49){
    const points=round(cm*.64)
    q.score+=points
    tell(p,'rail',{cm,points})
    if(record(p,'deck',q.score))q.record=q.score
   }
   s.dirty=true
  }
  if(!q.land||q.lastLand===q.land)return
  q.lastLand=q.land
  if(!q.trickN)return
  if(q.land-q.trickAt<274){
   q.speed*=.476;q.combo=0
   api.send(p.ws,{t:'ride',a:'fall'})
  }else{
   const fresh=q.lastTrick!==q.trick
   q.combo=fresh?min(6,(q.combo||0)+1):1
   q.lastTrick=q.trick
   const pts=q.combo*q.trickN*(q.trick<3?100:140)+(q.rail?128:0)
   q.score+=pts
   recordMove(p,q)
   api.send(p.ws,{t:'ride',a:'trick',n:q.trick,pts,mult:q.combo})
  }
  q.trickN=0
 }
 return {control,tick,landing,drop}
}
