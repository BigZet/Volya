const {clamp,birds}=require('./shared')
const {activeAt}=require('./escapeRules.js')
const {menu,swim,tapFish,tuningProgress,rot,addr,network,inspect,canSolder,roller,pull,gripRadius,freshBalcony,framePeople,channelOpen}=require('./escapeWindowRules.js')

module.exports=function(api,{stage,seat,unseat,award,error}){
 const {send,all,say,note,act,valid,update,progress,closeTo,actPair}=api
 const household=r=>r.s.escape.bal??=freshBalcony()
 const broadcast=(r,t,data)=>all(r,{t,data})
 const macaws=r=>framePeople(r.s.escape).filter(k=>r.list.get(k)?.bird===0).length>=2
 const turnOn=(r,p,now)=>{
  r.s.distracted=now+50000
  act(r,p,'switch','remote')
  note(r,'Кот смотрит на рыбок. У вас 50 секунд на ручку.','cat')
 }
 function service(r,p,id){
  const b=household(r),x=r.s.escape
  if(id==='panel'){
   if(!b.grid)b.grid=network(x.seed).position.slice()
   if(r.list.size>1&&!activeAt(x,'escapePC'))note(r,'Для синих разъёмов нужен друг у компьютера.','monitor')
  }
  if(id==='remote'||id==='escapeTower'){
   if(!b.since)b.since=Date.now()
   if(b.tuned===3&&id==='remote')turnOn(r,p,Date.now())
  }
  if(x.ready)x.branch='balcony'
  seat(r,p,id,'escape'+({panel:'Board',window:'Frame',remote:'TV',escapeTower:'Cat'}[id]))
  return true
 }
 function interact(r,p,m){
  const {s}=r,id=m.id
  if(!['remote','escapeTower','panel','window'].includes(id))return
  if(id==='window'&&s.window){
   api.depart(r,p,'Балкон');update(r);return true
  }
  return service(r,p,id)
 }
 function ability(r,p,id){
  if(!((p.bird===0&&id==='window')||(p.bird===5&&['window','panel'].includes(id))))return
  const {s}=r,b=household(r)
  if(s.window)return error(p,'Балкон открыт. Слетайтесь к окну.','wind')
  const carrying=s.freight?.handle
  if(carrying)return error(p,'Ручка уже в пути. Установите её у окна.','key-round')
  p.cool=Date.now()+birds[p.bird].cool*1000*(1-.12*progress.skill(p,'voice'))
  act(r,p,'skill',id,{mode:'open',cool:p.cool})
  s.escape.branch='balcony'
  if(p.bird===5){
   b.bolts=true
   b.stages=Math.max(b.stages,2)
   note(r,'Ключ снял два фиксатора. Осталось поднять раму.','wrench')
   if(id==='panel'){update(r);return true}
  }else{
   s.handle=true
   note(r,'Ара поддел раму. Теперь можно обойтись без ручки.','wind')
   const near=[...r.list.values()].some(q=>q!==p&&q.bird===0&&closeTo(q,'window',.6))
   if(!s.power&&!near)say(p,'Включите щиток рядом или позовите второго ару.','zap')
  }
  return service(r,p,'window')
 }

 function play(r,p,id,a,v,now){
  const {s}=r,x=s.escape,b=household(r),n=r.list.size
  if(a==='follow'&&id==='remote'){
   if(b.tuned>=3||!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)||!valid(v[2],0,1))return true
   r.esTv??={start:0,x:.5,y:.5,hold:0,progress:0,level:b.tuned,owner:'',last:0}
   const t=r.esTv
   if(t.owner&&t.owner!==p.id&&t.hold&&now-t.last<300)return true
   Object.assign(t,{x:clamp(v[0],0,1),y:clamp(v[1],0,1),hold:v[2],owner:p.id,last:now})
   return true
  }
  if(a==='laser'&&id==='escapeTower'){
   if(b.tuned>=3||!b.since||now-(r.esLaser||0)<1100)return true
   r.esLaser=now+2600
   return true
  }
  if(a==='tvAgain'&&id==='remote'&&b.tuned===3){
   if(now<(p.nextTV??0))return true
   p.nextTV=now+1700;turnOn(r,p,now);update(r)
   return true
  }
  if(a==='connect'&&id==='escapePC'&&x.ready&&!s.power&&!b.bolts){
   x.branch='balcony'
   b.grid??=network(x.seed).position.slice()
   update(r)
   return true
  }
  if((a==='twist'||a==='pingWire')&&(id==='escapePC'||id==='panel')){
   if(s.power||!x.ready||!b.grid||!Array.isArray(v)||!valid(v[0],0,24)||![1,-1].includes(v[1]))return true
   const [i,step]=v
   if(a==='pingWire'||!canSolder(x,n,id,i)){
    if((p.esPing||0)>now)return true
    p.esPing=now+430
    b.wirePing={cell:i,until:now+7300,by:p.id}
    note(r,p.name+' отмечает разъём '+addr(i)+'.','target')
   }else{
    b.grid[i]=rot(b.grid[i],step)
    const evaluation=inspect(b.grid)
    if(evaluation.ok){
     s.power=true
     b.wirePing=null
     stage(r,p,'relay','Вся цепь под током!',47,7,'zap')
    }
   }
   update(r)
   return true
  }
  if(id==='window'&&a==='grip'){
   if(s.window||!x.ready||!valid(v,0,1))return true
   p.esPressure=v;p.esGrip=now
   return true
  }
  if(id==='window'&&a==='ease'){
   p.esMagnet=true;return true
  }
  if(id==='window'&&a==='startLift'){
   if(s.window||!x.ready)return true
   const actors=framePeople(x)
   if(!channelOpen(s,n)&&!macaws(r))return error(p,'Раме нужен привод и ручка. Два ара могут поднять её сами.','wind')
   if(n>1&&actors.length<2)return error(p,'Второй участник должен открыть раму с другой стороны. Подлетите к окну и нажмите E.','users-round')
   if(!r.esLift){
    r.esLift={since:now+1800,actors:actors.slice(0,2),cursors:[.47,.49],speeds:[0,0],good:[false,false],sum:0,at:now}
    for(const who of actors){const q=r.list.get(who);if(q)q.esPressure=0}
    broadcast(r,'esLift',r.esLift)
   }
   return true
  }
 }
 function tickTV(r,now,b){
  const s=r.s,x=s.escape,t=r.esTv
  if(!t)return false
  if(b.tuned>=3||!activeAt(x,'remote')){
   broadcast(r,'esTV',null);r.esTv=null;return false
  }
  const dt=clamp((now-(t.at||now))*.001,0,.105)
  t.at=now
  if(now-t.last>280)t.hold=0
  t.boost=r.esLaser>now
  const want=menu(x.seed,b.tuned),owner=r.list.get(t.owner)
  if(!owner||x.stations[t.owner]!=='remote')t.hold=0
  t.effect=t.hold?tapFish(want,t.x,t.y,x.seed,now-b.since-52,t.boost):0
  t.progress=clamp(t.progress+dt*(t.effect===1?1/tuningProgress[b.tuned]:t.effect===-1?-.67:-.078),0,1)
  if(t.progress>=1&&owner){
   b.tuned++
   t.progress=0;t.level=b.tuned
   if(b.tuned>=3){
    turnOn(r,owner,now)
    stage(r,owner,'tv','Первый кошачий канал',50,6,'tv')
   }else{
    note(r,'Кот заинтересовался · '+b.tuned+'/3','fish')
    act(r,owner,'tick','remote')
   }
   broadcast(r,'esTV',t)
   return true
  }
  if(!t.sent||now-t.sent>86){
   t.sent=now
   broadcast(r,'esTV',t)
  }
  return false
 }
 function tickFrame(r,now,b){
  const f=r.esLift
  if(!f)return false
  const n=r.list.size,x=r.s.escape
  if(r.s.window||f.actors.length!==Math.min(2,n)||f.actors.some(id=>x.stations[id]!=='window')||!channelOpen(r.s,n)&&!macaws(r)){
   broadcast(r,'esLift',null)
   r.esLift=null;return false
  }
  const dt=clamp((now-f.at)*.001,0,.12)
  f.at=now
  if(now>=f.since){
   for(let i=0;i<f.actors.length;i++){
    const q=r.list.get(f.actors[i])
    let held=q&&q.esPressure&&now-q.esGrip<=580
    let [y,v]=pull(f.cursors[i],f.speeds[i],held,dt)
    const next=roller(now-f.since,b.stages,i)
    if(q?.esMagnet&&Math.abs(y-next)<.203){y+=clamp(dt*1.73,0,1)*(next-y);v*=Math.exp(-dt*3)}
    f.cursors[i]=y;f.speeds[i]=v
    f.good[i]=Math.abs(y-roller(now-f.since,b.stages,i))<gripRadius[b.stages]
   }
   if(f.actors.length===1){f.good[1]=true;f.cursors[1]=roller(now-f.since,b.stages,1)}
   f.sum=clamp(f.sum+dt*(f.good.every(Boolean)?.479:-.032),0,1)
   if(f.sum>=1){
    const owner=r.list.get(f.actors[0])
    b.stages++
    f.since=now+840;f.sum=0;f.cursors=[.47,.49];f.speeds=[0,0];f.good=[false,false]
    if(b.stages===3){
     r.s.window=true;broadcast(r,'esLift',null);r.esLift=null
     const first=[...r.list.values()].find(q=>q.bird===0&&x.stations[q.id]==='window')
     if(first&&macaws(r))actPair(r,first,'window')
     stage(r,owner,'lift','Рама наверху! Балкон открыт.',52,8,'wind')
    }else{
     note(r,'Фиксатор '+b.stages+'/3 защёлкнулся.','key-round')
     act(r,owner,'tick','window')
    }
    return true
   }
  }
  broadcast(r,'esLift',f)
  return false
 }
 return {
  interact,ability,play,
  tick(r,now){
   if(!r.esLift&&!r.esTv)return false
   const b=household(r)
   const fish=tickTV(r,now,b)
   const frame=tickFrame(r,now,b)
   return frame||fish
  },
  unseat(r,p,id){
   if(id==='window'){p.esPressure=0;p.esMagnet=false}
   if(id==='remote'&&r.esTv?.owner===p.id)r.esTv.hold=0
  },
  clear(r){r.esLift=r.esTv=null;r.esLaser=0},
  save(r,s){if(s.escape.bal)s.escape.bal={...s.escape.bal,wirePing:null,since:0}}
 }
}
