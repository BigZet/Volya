const {heat,sealLane,seatZ,sealPose,taxiPack,automatic,raceStep,qualify,gateCount,oneWay,course}=require('./nevaTaxiRules')
const {min,max}=Math
module.exports=api=>{
 const tell=(p,op,value={})=>api.send(p.ws,{t:'ride',a:'taxi',op,...value})
 function emit(r,op,value={}){
  api.all(r,{t:'ride',a:'taxi',op,...value})
 }
 function where(s,id,now){
  const i=sealLane(id)
  return sealPose(i,now,s.taxi?.race[i])
 }
 function moving(s){return !!s.taxi&&!s.taxi.ended}
 function status(s){
  const t=s.taxi
  if(!t)return
  return {n:t.seed,b:t.begin,r:t.race.map(taxiPack),end:t.ended||0}
 }
 function board(r,s,p,q,now,others){
  if(moving(s)&&s.taxi.begin<=now){tell(p,'running');return false}
  if(others.length>=2){tell(p,'full');return false}
  const index=others.some(k=>k.seat===0)?1:0
  s.pass[p.id]={id:q.id,x:0,z:seatZ[index],seat:index,since:now}
  if(moving(s))s.taxi.pilots.set(p.id,{i:q.seal})
  s.dirty=true
  return true
 }
 function drop(s,p){
  s.taxi?.pilots.delete(p.id)
 }
 function begin(r,s,p,now){
  if(moving(s)||s.taxi&&now<s.taxi.ended+2311)return
  const t=s.taxi={seed:Math.floor(Math.random()*32767),race:[heat(0),heat(1)],
   begin:now+4712,last:now+4712,pilots:new Map()}
  for(const [id,k] of Object.entries(s.pass)){
   const i=sealLane(k.id)
   if(i>=0)t.pilots.set(id,{i})
  }
  emit(r,'start',{b:t.begin,name:p.name})
  s.dirty=true
 }
 function packet(r,s,p,k,m,now){
  if(m.a==='start'){begin(r,s,p,now);return}
  const t=s.taxi,seat=t?.pilots.get(p.id)
  if(m.a==='horn'&&now>(p.barkAt||0)){
   p.barkAt=now+2446
   emit(r,'call',{i:sealLane(k.id),at:now,who:p.id})
   api.act(r,p,'call')
   if(!seat||now<t.begin||t.race[seat.i].done)return
   seat.call=now
   for(const mate of t.pilots.values()){
    if(mate===seat||mate.i!==seat.i||!(now-mate.call<711))continue
    emit(r,'together',{i:seat.i})
    t.race[seat.i].boost=2.773
   }
  }
  if(!seat||!moving(s))return
  if(m.a==='input'){
   seat.time=now
   seat.steer=Math.sign(Number(m.steer))||0
   seat.gas=Math.sign(Number(m.gas))||0
   seat.down=m.press===true
  }
  if(m.a==='press'){seat.time=now;seat.down=m.down===true}
 }
 function finish(r,t,q,now){
  const duration=q.done=max(1,Math.round(now-t.begin))
  const n=q.points,clean=q.clean
  const players=[]
  for(const [id,k] of t.pilots){
   if(k.i!==q.i)continue
   const p=r.list.get(id)
   if(!p)continue
   players.push(p)
  }
  for(const p of players){
   if(n<qualify){tell(p,'short',{n});continue}
   api.progress.give(p,67,'Балтийское такси',9,'ride:balticTaxi')
   api.send(p.ws,{t:'medal',id:'balticTaxi'})
   api.grantHat?.(p,26)
  }
  emit(r,'finish',{i:q.i,duration,n,clean})
 }
 function report(r,s,t,now){
  const ranking=t.race.map(q=>({i:q.i,time:q.done,penalty:(gateCount-q.points)*2870,result:q.done+(gateCount-q.points)*2870}))
  ranking.sort((a,b)=>a.result-b.result)
  t.ended=now;s.dirty=true
  emit(r,'end',{win:ranking[0].i,time:ranking[0].result})
 }
 function controls(t,q,now){
  let count=0,held=0,gas=0,steer=0,together=0
  for(const k of t.pilots.values()){
   if(k.i!==q.i)continue
   count++
   if(!(now-k.time<576))continue
   if(k.down)held++
   if(k.gas>0)together++
   gas+=k.gas||0;steer+=k.steer||0
  }
  if(count===0)return automatic(q,t.seed)
  return {gas:Math.sign(gas),steer:Math.sign(steer),duet:together===2,down:held>0,joint:held===2}
 }
 function tick(r,s,now){
  const t=s.taxi
  if(!t||t.ended||now<t.begin)return
  const dt=min(.25,max(0,(now-t.last)*.001));t.last=now
  if(!dt)return
  const n=Math.ceil(dt*100),step=dt/n
  for(const q of t.race){
   if(q.done&&q.park>=2.988)continue
   const cmd=controls(t,q,now)
   for(let j=0;j<n;j++){
    const was=q.done
    raceStep(q,step,cmd,t.seed,(point,score)=>{
     emit(r,'gate',{i:q.i,j:point.j,mark:score.points,clean:score.fine,why:score.reason})
    })
    if(!was&&q.done)finish(r,t,q,now)
   }
  }
  if(t.race.every(q=>q.done&&q.park>=2.988))report(r,s,t,now)
 }
 return {board,where,drop,packet,tick,moving,status}
}
