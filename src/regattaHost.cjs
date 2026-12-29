const {signalAt,seaDistance,rounds,celebrationMs}=require('./regattaRules')

// A harbour event belongs to this visit, not to the campaign save. Late
// arrivals receive the same pennants, intermediate state and fireworks clock.
module.exports=api=>{
 const {all,send,say,progress}=api
 const available=(r,p)=>p&&!p.grabbed&&!api.party?.busy(r,p)&&!api.rides?.busy(r,p)&&!api.town?.busy(r,p)&&!api.pitch?.busy?.(r,p)
 const station=(r,p)=>p&&(p.flags&32)&&!(p.flags&1)&&available(r,p)?signalAt(p.p):-1
 const packetOf=b=>({t:'regatta',round:b.round,code:b.code,op:b.op,first:b.first,caller:b.caller,duet:b.duet,due:b.due,finish:b.finish})
 const publish=r=>all(r,packetOf(r.regatta))
 function resetPair(b){
  b.first=-1;b.caller='';b.duet=false;b.due=0
 }
 function puzzle(){
  // Two complementary pairs, then cross the rigging in a new direction.
  // Each flag is used twice. No inversion ever maps a pair to itself.
  const first=Math.random()<.5?1:2
  const verses=[]
  for(const [delta,x,y] of [[Math.random()<.5?3:3-first,0,first],[first,3-first,3]]){
   const a=Math.floor(Math.random()*4),pair=[a,a^delta]
   const other=[0,1,2,3].filter(i=>!pair.includes(i))
   verses.push([x,pair],[y,other])
  }
  return verses
 }
 function clue(b){
  const [op,answer]=b.verses[b.round]
  b.op=op;b.code=answer.map(i=>i^op)
  resetPair(b)
 }
 function create(r){
  const b=r.regatta={round:0,finish:0,crew:new Set(),verses:puzzle()}
  clue(b)
  return b
 }
 function join(r,p){
  if(r.s.zone===1)send(p.ws,packetOf(r.regatta||create(r)))
 }
 function win(r,b,now){
  b.finish=now
  resetPair(b)
  for(const id of b.crew){
   const q=r.list.get(id)
   if(!q||seaDistance(q.p)>75)continue
   progress.give(q,163,'Алые паруса',29,'scarletSails')
   api.grantHat?.(q,20)
   send(q.ws,{t:'medal',id:'scarletSails'})
  }
 }
 function packet(r,p,m){
  if(m.t!=='regatta')return
  if(r.s.zone!==1||r.s.depart)return true
  const now=Date.now()
  if(m.sync){
   if(!(p.regattaSync>now)){p.regattaSync=now+1000;join(r,p)}
   return true
  }
  if(p.regattaAt>now)return true
  p.regattaAt=now+294
  const mark=station(r,p),b=r.regatta||create(r)
  if(mark===-1||b.finish||b.pause>now)return true
  if(b.due&&b.due<now)resetPair(b)
  if(mark===b.first){say(p,'Сигнал уже принят. Нужен второй флаг.','anchor');return true}
  if(b.duet&&b.caller===p.id){say(p,'Ответить на сигнал должна другая птица.','anchor');return true}
  if(!b.code.includes(mark^b.op)){
   resetPair(b)
   b.pause=now+500
   publish(r)
   say(p,'Неверный ответ. Проверьте, где мачты и где берег. Повторите эту пару.','anchor')
   return true
  }
  if(b.first===-1){
   b.first=mark;b.caller=p.id
   b.duet=[...r.list.values()].some(q=>q!==p&&station(r,q)!==-1)
   b.due=now+(b.duet?13500:45000)
  }else{
   b.crew.add(b.caller);b.crew.add(p.id)
   b.round++;b.pause=now+500
   if(b.round===rounds)win(r,b,now)
   else clue(b)
  }
  b.activity=now
  publish(r)
  return true
 }
 function tick(r,now){
  const b=r.regatta
  if(r.s.zone!==1||!b)return
  if(b.finish){
   if(now-b.finish>=celebrationMs){create(r);publish(r)}
   return
  }
  if(b.due&&now>b.due){resetPair(b);publish(r)}
  if(b.activity&&now-b.activity>190000){create(r);publish(r)}
 }
 function leave(r,p){
  const b=r.regatta
  if(!b||b.finish)return
  b.crew.delete(p.id)
  if(b.caller===p.id){resetPair(b);publish(r)}
  else if(b.duet&&![...r.list.values()].some(q=>q.id!==b.caller&&q!==p&&station(r,q)!==-1)){
   b.duet=false;b.due=Math.max(b.due,Date.now()+14000);publish(r)
  }
 }
 function zone(r){delete r.regatta;if(r.s.zone===1){create(r);publish(r)}}
 return {packet,join,tick,zone,leave}
}
