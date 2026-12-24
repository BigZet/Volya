const {footSpot,getRide,rideList,rideName,reachable,toyNames,locate,localPt,drive,knobs,stops,trickNames,trickIndex,rallyFirst,rallyPoint,rcGates,busAim,punchHit,punch,busAt}=require('./routeMath')
const {dist,clamp}=require('./shared')
const crypto=require('node:crypto')
const {abs,hypot}=Math
module.exports=function(api){
 const {progress,send,all,note,say,valid,act}=api
 const busy=(r,p)=>!!r?.garage?.pass[p?.id]
 const garage=r=>r.garage??={units:{},pass:{},jam:{},step:Date.now(),timer:0}
 const get=(s,id,now)=>s.units[id]||getRide(id,now-(s.jam[id]||0))
 const beep=(p,a,data)=>send(p.ws,{t:'ride',a,...data})
 function medal(p,id,xp,name,shells=5){
  progress.give(p,xp,name,shells,'ride:'+id)
  send(p.ws,{t:'medal',id})
 }
 function publish(r,now=Date.now(),full=false){
  let s=garage(r),units=Object.values(s.units)
  if(!full&&!s.dirty&&now-s.timer<(units.some(q=>q.owner)?48:700))return
  if(!full&&!s.dirty&&!Object.keys(s.pass).length&&!units.length)return
  s.timer=now;s.dirty=false
  const message={t:'traffic',u:units.map(q=>{
    let {ctrl,when,dead,away,balance,...car}=q
    for(let k of ['speed','x','y','z','rate','yaw','angle','dy','height','lean','distance'])if(car[k])car[k]=Math.round(car[k]*10000)*.0001
    return car
   }),at:now,pass:s.pass,jam:s.jam}
  all(r,message)
 }
 function alight(r,p,why=''){
  if(!p)return
  const s=garage(r),seat=s.pass[p.id],now=Date.now()
  if(seat){
    let q=get(s,seat.id,now)
    if(q?.owner===p.id){
     delete q.owner
     q.away=now
     q.ctrl=knobs({brake:true})
     if(q.kind==='swing')q.away=now-52800
    }
    if(why&&p.ws)beep(p,'off',{why})
    delete s.pass[p.id]
    p.tricks=p.parrotCode=null
    s.dirty=true
  }
 }
 function join(r,p){if(r.s.zone===1)publish(r,Date.now(),true)}
 function leave(r,p){if(r.garage){alight(r,p);if(!r.list.size)delete r.garage}}
 function zone(r){delete r.garage;for(let p of r.list.values())p.parrotCode=p.tricks=null}
 function board(r,p,id,now){
  if(!rideList.includes(id)||busy(r,p)||api.party?.busy(r,p)||api.town?.busy?.(r,p)||r.s.depart||p.grabbed)return
  const s=garage(r),q=get(s,id,now)
  if(!reachable(q,p.p,1.63)){beep(p,'off',{why:'Чуть ближе к крыше, ещё раз Z.'});return}
  const others=Object.values(s.pass).filter(m=>m.id===id)
  const one=toyNames.includes(id)
  if(one&&others.length){beep(p,'off',{why:'Место уже занято.'});return}
  let [x,z]=one?[0,0]:footSpot(q,p.p)
  if(others.length){
   let best=-Infinity
   for(let a of [-1,0,1])for(let b of [-1,-.5,0,.5,1]){
    let xx=a*(q.w*.49-.195),zz=b*Math.min(q.l*.48-.21,2.75)
    const d=Math.min(...others.map(m=>hypot(m.x-xx,m.z-zz)))
    if(d>best){best=d;x=xx;z=zz}
   }
  }
  s.pass[p.id]={id,x,z,since:now}
  if(one){
   let o=s.units[id]=q
   Object.assign(o,{owner:p.id,ctrl:knobs(),when:now,combo:0,score:0,record:p.stats.best?.[id]||0,lastTrick:-1,start:0})
   p.tricks=new Set()
   if(o.kind==='rc')o.goal=0
  }
  s.dirty=true
  publish(r,now,true)
 }
 function record(p,k,n,lower=false){
  p.stats.best??={}
  const prev=p.stats.best[k]
  if(prev&&(lower?prev<=n:prev>=n))return false
  p.stats.best[k]=n
  return true
 }
 function carKey(r,p,q,v,now){
  if(q.owner)return
  let code=p.parrotCode
  if(!code||now>code.until){
   const input=Array.from({length:5},()=>crypto.randomInt(4))
   p.parrotCode={input,show:now+2400,until:now+11100,n:0}
   beep(p,'whistle',{code:p.parrotCode})
   return
  }
  if(!valid(v,0,3)||now<code.show-120)return
  if(v!==code.input[code.n++]){
   beep(p,'whistle',{error:true});p.parrotCode=null;return
  }
  if(code.n<code.input.length){beep(p,'whistle',{code});return}
  p.parrotCode=null
  const s=garage(r)
  delete s.jam[q.id]
  s.units[q.id]=Object.assign(q,{owner:p.id,ctrl:knobs(),rally:rallyFirst(q),start:now,score:0,when:now,distance:0})
  s.dirty=true
  for(let [id,k]of Object.entries(s.pass))if(k.id===q.id){beep(r.list.get(id),'whistle',{ok:true});r.list.get(id).parrotCode=null}
  note(r,p.name+' подражает брелоку. В такси свободны пять мест!','car')
  medal(p,'taxi',49,'Такси до птичьего рынка',7)
 }
 function stop(r,p,q,k,now){
  if(now<(k.rest||0)||!q.rest||k.tickets?.includes(q.stop))return
  k.rest=now+483
  let ok=punchHit(q,now)
  if(ok){
   k.tickets??=[];k.tickets.push(q.stop)
   progress.give(p,14,'Билет • '+stops[q.stop],2,'busStop'+q.stop)
   if(k.tickets.length===4)medal(p,'bus',65,'Кольцевой без пересадки',9)
  }
  beep(p,ok?'ticket':'miss',{n:q.stop})
  act(r,p,'peck')
  garage(r).dirty=true
 }
 function packet(r,p,m){
  if(busy(r,p)&&['skill','use','launch','ring'].includes(m.t))return true
  if(m.t!=='ride')return
  if(r.s.zone!==1)return true
  const s=garage(r),now=Date.now()
  if(m.a==='on'){board(r,p,m.id,now);return true}
  const k=s.pass[p.id]
  if(!k)return true
  let q=get(s,k.id,now)
  if(m.a==='off'){
   if(q.kind==='swing'&&q.dy>1.61&&Math.abs(q.angle)>.53)medal(p,'catapult',49,'Рогатка во дворе',6)
   alight(r,p);publish(r,now,true);return true
  }
  if(m.a==='input'){
   if(q.owner===p.id){
    q.ctrl=knobs(m)
    if(q.kind==='rc'&&!q.start&&q.ctrl.gas)q.start=now
    q.when=now
   }else if(['bus','car','boat'].includes(q.kind)){
    const dt=clamp((now-(k.walk||now-50))*.001,.005,.121)
    k.walk=now
    const {gas,steer}=knobs(m)
    k.x=clamp(k.x+steer*dt*1.7,-q.w*.5+.149,q.w*.5-.149)
    k.z=clamp(k.z-gas*dt*1.7,-q.l*.5+.164,q.l*.5-.164)
    s.dirty=true
   }
   return true
  }
  if(m.a==='horn'&&now>(p.horn||0)){
   p.horn=now+2150;all(r,{t:'ride',a:'horn',id:k.id})
   if(q.kind==='boat'&&now-(k.since||0)>18500)medal(p,'sailor',49,'Речной трамвайчик',6)
   return true
  }
  if(now-(p.rideAct||0)<65)return true
  p.rideAct=now
  const pilot=q.owner===p.id
  if(q.kind==='car'&&!q.owner&&m.a==='whistle')carKey(r,p,q,m.v,now)
  if(q.kind==='bus'&&m.a==='punch')stop(r,p,q,k,now)
  if(q.kind==='deck'||q.kind==='rc'){
   if(!pilot)return true
   if(m.a==='jump'&&!(q.height>0)&&now>(q.take||0)+417){
     q.dy=q.kind==='deck'?4.37:4.96;q.take=now
   }
   if(m.a==='flip'&&q.height>.035&&now>=(q.trickAt||0)+372){
    q.trick=trickIndex(q,m.alt?'other':'jump');q.trickAt=now
    q.trickN=(q.trickN||0)+1
   }
  }
  if(m.a==='reset'&&pilot&&toyNames.includes(q.id)){
   const home=getRide(q.id,now)
   s.units[q.id]={...home,owner:p.id,ctrl:knobs(),when:now,combo:0,goal:0,score:0,start:0,record:q.record}
   s.dirty=true
  }
  return true
 }
 function riderActions(r,s,q,now,dt){
   const p=r.list.get(q.owner)
   if(!p)return
   if(q.kind==='swing'){
    let friend=s.units[q.id==='seat0'?'seat1':'seat0']
    if(friend?.owner&&Math.abs(friend.angle+q.angle)<.41&&Math.abs(friend.rate+q.rate)<.64&&Math.abs(q.rate)+Math.abs(q.angle)>1.31){
      q.balance=(q.balance||0)+dt;q.combo=Math.round(q.balance*10)
      if(q.balance>=3.4&&!q.duo){q.duo=true;medal(p,'duet',59,'Взлёт в противофазе',9)}
    }else if(!q.duo)q.combo=q.balance=0
    return
   }
   if(q.kind==='car'){
    const [x,y,z]=rallyPoint(q)
    if(hypot(x-q.x,z-q.z)<5.85&&(now-(q.prev||0))>1150){
     q.score++;q.prev=now
     for(let [id,k]of Object.entries(s.pass))if(k.id===q.id){
       const who=r.list.get(id)
       if(!who)continue
       if(q.score%8===0){
        medal(who,'rally',87,'Штурман Васильевского острова',15)
        progress.give(who,32,'Круг на такси',5)
        record(who,'cab',now-q.start,true)
       }else beep(who,'check',{n:q.score})
     }
     if(q.score%8===0){q.lap=now-q.start;q.start=now}
    }
    return
   }
   if(q.kind==='rc'){
    const [x,z]=rcGates[q.goal||0]
    if(q.start&&hypot(q.x-x,q.z-z)<1.597){
     q.goal++;beep(p,'check',{n:q.goal})
     if(q.goal>=rcGates.length){
      q.goal=0;q.score++;q.lap=now-q.start;q.start=now
      if(record(p,'rc',q.lap,true))q.record=q.lap
      progress.give(p,28,'Маленькое кольцо',4)
      if(q.lap<36500)medal(p,'rc',53,'Очень маленький гонщик',8)
     }
    }
   }
   if(q.land&&q.lastLand!==q.land){
    q.lastLand=q.land
    if(!q.trickN)return
    const fail=q.land-q.trickAt<274
    const repeat=q.lastTrick===q.trick
    if(fail){
     q.speed*=.364;q.combo=0
     beep(p,'fall')
    }else{
      q.combo=repeat?1:Math.min(6,1+(q.combo||0))
      q.lastTrick=q.trick
      const pts=q.combo*q.trickN*(q.trick<3?100:140)
      if(q.kind==='deck'){
       q.score+=pts
       if(record(p,'deck',q.score))q.record=q.score
       p.tricks?.add(q.trick)
       if(p.tricks?.size===6)medal(p,'tricks',79,'Шесть трюков за заезд',10)
       if(!q.won&&q.score>=2600){q.won=true;progress.give(p,45,'Фестиваль у рампы',6)}
      }
      beep(p,'trick',{n:q.trick,pts:q.kind==='deck'?pts:0,mult:q.combo})
    }
    q.trickN=0
   }
 }
 function tick(r,now){
  const s=r.garage
  if(!s||r.s.zone!==1)return
  const dt=clamp((now-s.step)*.001,.001,.16);s.step=now
  let scene=Object.values(s.units)
  if(scene.some(q=>q.kind==='car')||Object.keys(s.jam).length){
    scene.push(busAt(now))
    // Cars line up behind any blocking player. Stationary traffic gets a
    // time offset along the loop instead of snapping to a new set of lanes.
    let cars=rideList.filter(id=>id.startsWith('cab')&&!s.units[id]).map(id=>get(s,id,now))
    for(let c of cars){
     let block=false
     for(let other of [...cars,...scene]){
      if(c===other||other.kind!=='car')continue
      const [dx,,z]=localPt(c,[other.x,0,other.z])
      if(z>=0||z< -5.418||Math.abs(dx)>2.04)continue
      block=true;break
     }
     if(block){s.jam[c.id]=(s.jam[c.id]||0)+dt*1000;s.dirty=true}
     scene.push(get(s,c.id,now))
    }
  }
  for(let q of Object.values(s.units)){
   if(!q.owner&&q.away&&now-q.away>60000&&!Object.values(s.pass).some(k=>q.id===k.id)){delete s.units[q.id];s.dirty=true;continue}
   let input=q.ctrl
   if(!q.owner||now-q.when>560)input=knobs({brake:!q.owner})
   if(!q.owner&&abs(q.speed)>.08)s.dirty=true
   let steps=Math.ceil(dt*100)
   for(let i=0;i<steps;i++)drive(q,dt/steps,input,now,scene)
   riderActions(r,s,q,now,dt)
  }
  for(let [id,k] of Object.entries(s.pass)){
   let q=get(s,k.id,now),p=r.list.get(id)
   if(!p){delete s.pass[id];s.dirty=true;continue}
   if(q.edge){alight(r,p,'Конечная. Взлетаем!');continue}
   if(now-k.since>480)p.p=locate(q,k.x,k.z)
   if(q.kind==='boat'&&now-k.since>=18500&&!k.sail){k.sail=true;s.dirty=true}
  }
  publish(r,now)
 }
 return {join,zone,leave,packet,tick,busy,busAt:busAim,board,alight}
}
