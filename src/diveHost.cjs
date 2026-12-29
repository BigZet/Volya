const {randomInt,randomBytes}=require('node:crypto')
const {carried}=require('./courier.js')
const {diveOpen,diveName,diveHat,diveTag,atScope,PI,clamp,along,add,distance,horizontal,near,active,pennants,glass,
 slip,wirePoint,sheetCount,fieldCount,fitsScan,reason,signalLag,species,runGates}=require('./diveRules.js')
const {bottlesByArea,bottleAt,collide}=require('./diveSound.js')
const {testimony,rowsByPilot,validate}=require('./diveLetters.cjs')
const {pilot,baseBoat,moveHull,separate,wheelPilot,carriage,catWave}=require('./divePhysics.js')
const {latchNear,latch,releaseCable,freeBottle,chest,towCargo,recoverCargo,liftDelay}=require('./diveTowing.js')
const {keyFish,callFish,swimFish,observeFish}=require('./diveFishLogic.js')

const busy=(r,p)=>!!p&&!!r.dive?.crew.has(p.id)
const allowed=(n,length)=>Number.isInteger(n)&&n>=0&&n<length
const compact=x=>Math.round(x*1000)/1000
const snap=q=>q.map(compact)
const living=d=>d.crew.filter(u=>!u.offline)
const keys=now=>({bits:64,until:0,note:0,sos:0,next:0,ping:0,stamp:now,hail:0,grip:0,share:0,pick:0,change:0})
const participant=(p,slot)=>({id:p.id,name:p.name,bird:p.bird,offline:0,slot,...baseBoat(slot),
 sonar:0,bell:0,focus:-1,frame:0,photos:0,scans:0,bottles:0,work:0,haul:0,turns:0,calls:0,gates:0,
 signature:false,watch:false,inferred:0,key:false,record:0})
const rowHistory=(o)=>o&&({...o,q:snap(o.q),v:snap(o.v)})
function snapshot(d){
 const crew=d.crew.map(u=>{
  const hull={...rowHistory(u),tilt:compact(u.tilt),bank:compact(u.bank),yaw:compact(u.yaw),w:compact(u.w),
    charge:compact(u.charge),rpm:compact(u.rpm),frame:compact(u.frame),work:compact(u.work),haul:compact(u.haul)}
  if(u.line){
   const {i,type,at,load,rest,fray}=u.line
   hull.line=type==='capstan'?{i,type,at}:{i,type,at,load:compact(load),rest:compact(rest),fray:compact(fray)}
  }
  return hull
 })
 const ship=rowHistory(d.cargo)
 if(ship)for(const k of ['bank','tilt','w','yaw'])ship[k]=compact(ship[k])
 const springs=d.wheels.map(w=>({...w,spin:compact(w.spin),drift:compact(w.drift)}))
 const bottles=d.bottles.map(b=>({...b,q:b.q&&snap(b.q),work:compact(b.work)}))
 return {...d,crew,cargo:ship,wheels:springs,bottles,fish:rowHistory(d.fish),joint:compact(d.joint)}
}
module.exports=function diveHost(api){
 const free=(r,p)=>!p.grabbed&&!api.party?.busy(r,p)&&!api.town?.busy?.(r,p)&&!api.raid?.busy?.(r,p)&&
  !api.pitch?.busy?.(r,p)&&!api.rides?.busy?.(r,p)&&!api.tow?.busy?.(r,p)&&!r.wings?.[p.id]
 const send=(p,m)=>{if(p?.ws)api.send(p.ws,{t:'dive',...m})}
 function stop(r){
  const s=r.dive
  if(!s)return
  delete r.dive
  api.all(r,{t:'dive',sid:s.d.sid,op:'stop'})
 }
 function create(r,p,now){
  const crew=new Map(),controls=new Map(),sid=randomBytes(6).toString('hex')
  const d={sid,phase:'lobby',leader:p.id,at:now,started:0,time:0,tide:randomInt(291),hard:false,trip:false,
   crew:[],marks:[],bottles:[],wheels:[],album:[],fish:null,judge:null,answer:null,cargo:null,
   snaps:0,rescues:0,joint:0,bang:-1,keyBy:''}
  const actor=u=>r.list.get(u?.id)
  const bits=u=>controls.get(u.id)?.bits||0
  const working=()=>living(d).filter(u=>!u.watch)
  function push(outside=false){
   const data=snapshot(d)
   for(const p of r.list.values()){
    const u=crew.get(p.id)
    if(u&&!u.offline){
     const rows=d.phase==='inquest'?s.hands.get(p.id)||[]:undefined
     send(p,{sid,op:'state',data,rows,at:s.now})
    }else if(outside)invite(p)
   }
   s.next=s.now+(['lobby','result'].includes(d.phase)?11900:d.phase==='inquest'?813:92)
  }
  function invite(p){
   if(!p||crew.has(p.id))return
   send(p,{sid,op:'invite',phase:d.phase,by:crew.get(d.leader)?.name||'',n:crew.size,hard:d.hard,trip:d.trip})
  }
  function say(u,text,icon='info',force=false){
   const c=controls.get(u.id)
   if(!c||s.now<c.note&&!force)return
   c.note=s.now+743
   send(actor(u),{sid,op:'hint',text,icon})
  }
  function event(name,data={}){
   const msg={sid,op:'event',name,at:s.now,...data}
   for(const u of living(d))send(actor(u),msg)
  }
  function clearBridle(){
   for(const u of d.crew){
    if(u.line)releaseCable(d,u)
    if(u.flag)delete u.flag
    const c=controls.get(u.id)
    if(c){c.bits=64;c.until=0}
   }
  }
  function phase(next){
   clearBridle()
   d.phase=next;d.at=s.now
   if(next==='inquest'){
    d.judge={guess:[-1,-1,-1],revision:0,signal:null}
    s.case=testimony(d.hard)
    redistribute()
   }
   if(next==='chase')d.fish=keyFish(d,s.now)
   if(next==='turn'){d.fish=null;d.wheels=[0,1].map(i=>carriage(d,i))}
   if(next==='raising')d.cargo=chest()
   if(next==='feast'){d.time=s.now-d.started;award()}
   event('chapter',{phase:next})
   push(true)
  }
  function start(){
   // Opening the session requires reaching the periscope. Once the controls
   // are live, an invited pilot can inherit them even across the room.
   if(!actor(crew.get(d.leader)))return
   d.started=s.now
   if(d.trip){
    d.album=species.map((_,i)=>({i,by:'',name:'',at:0}))
    return phase('free')
   }
   const areas=d.hard?[0,1,2,3]:[0,1,2+randomInt(2)]
   s.targets=areas.map(index=>{
    const region=bottlesByArea[index]
    return bottleAt(region[randomInt(region.length)])
   })
   d.bottles=s.targets.map((_,i)=>({i,by:'',who:'',q:null,work:0,on:0,found:0}))
   phase('bottles')
  }
  function enter(p){
   let u=crew.get(p.id)
   if(u){u.offline=0;u.name=p.name;u.bird=p.bird}
   else{
    if(crew.size>=6||['feast','result'].includes(d.phase))return
    const slot=[0,1,2,3,4,5].find(i=>d.crew.every(v=>v.slot!==i))
    u=participant(p,slot);crew.set(u.id,u);d.crew.push(u)
   }
   if(!d.leader||!actor(crew.get(d.leader)))d.leader=u.id
   const item=carried(r.s,p.id)
   if(item)api.cargo?.release?.(r,p,item)
   controls.set(u.id,keys(s.now))
   if(d.phase==='inquest')redistribute()
   s.last=s.now
   push(true)
  }
  function leave(p,offline=false){
   const u=crew.get(p.id)
   if(!u)return
   releaseCable(d,u)
   if(offline)u.offline=s.now
   else{
    crew.delete(p.id);controls.delete(p.id);d.crew=d.crew.filter(a=>a.id!==p.id)
    send(p,{sid,op:'left'})
   }
   if(!crew.size)return stop(r)
   if(u.id===d.leader)d.leader=living(d)[0]?.id||''
   if(!living(d).length)s.sleep=s.now
   if(d.phase==='inquest')redistribute()
   push(true)
  }
  function redistribute(){
   const live=living(d)
   if(!working().length&&live.length)live[0].watch=false
   s.hands=rowsByPilot(s.case.rows,working())
   for(const u of d.crew){
    u.signature=false
    const k=controls.get(u.id)
    if(k)k.stamp=s.now
   }
   d.judge.signal=null;d.judge.revision++
  }
  function verdict(u,m,c){
   const judge=d.judge,hand=s.hands.get(u.id)
   if(m.op==='watch'&&s.now>=c.change){
    c.change=s.now+811
    if(!u.watch&&working().length===1)return say(u,'Нужен хотя бы один следователь.')
    u.watch=!u.watch
    redistribute();push()
    return
   }
   if(!hand?.length||u.watch)return
   c.stamp=s.now
   if(m.op==='hail'&&s.now>=c.share){
    const row=hand.find(v=>m.i===v.i)
    if(!row)return
    c.share=s.now+923
    judge.signal={row,by:u.id,until:s.now+13768}
    push()
   }
   if(m.op==='pick'&&s.now>=c.pick){
    if(!allowed(m.k,3)||!allowed(m.n,fieldCount(d.hard))||judge.guess[m.k]===m.n)return
    c.pick=s.now+67;judge.guess[m.k]=m.n;judge.revision++
    for(const v of d.crew)v.signature=false
    push()
   }
   if(m.op==='sign'&&s.now>=c.next){
    c.next=s.now+247
    if(m.revision!==judge.revision)return say(u,'Вариант изменился. Сверьте его ещё раз.')
    if(!validate(hand,judge.guess))return say(u,'Число совпадений расходится с вашими записями.','book-open')
    u.signature=true
    if(working().every(v=>v.signature)&&validate(s.case.rows,judge.guess)){
     for(const v of working())v.inferred++
     d.answer=judge.guess.slice()
     d.judge=null;s.case=null;s.hands.clear()
     phase('chase')
    }else push()
   }
  }
  function ping(u){
   if(u.sonar>s.now)return
   u.sonar=s.now+1424
   event('ping',{id:u.id,q:snap(u.q)})
   if(d.phase!=='bottles'||d.marks.length===3)return
   if(!fitsScan(d.marks,u.q,d.hard))return say(u,reason[d.marks.length],'radar',true)
   const ranges=s.targets.map(q=>compact(horizontal(q,u.q)))
   d.marks.push({q:snap(u.q),at:s.now,by:u.id,ranges})
   u.scans++
   if(d.marks.length===3){
    s.targets.forEach((q,i)=>{
     d.bottles[i].q=q
     d.bottles[i].on=s.now+signalLag(d,ranges[i])
    })
    if(new Set(d.marks.map(v=>v.by)).size>1)d.joint+=1
   }
   event('echo',{id:u.id,n:d.marks.length})
  }
  function interact(u){
   if(u.line){releaseCable(d,u);event('release',{id:u.id});return}
   const item=latchNear(d,u,s.now)
   if(!item){
    const reminder={bottles:d.marks.length<3?'Для начала нужны три замера эхолотом на F.':'Подойдите к горлышку бутылки.',
     chase:'Позвоните в правильный колокол рядом с рыбкой.',turn:'Подойдите к латунной лебёдке над палубой.',
     raising:'Подплывите к чемодану сверху, прямо через люк.'}
    if(reminder[d.phase])say(u,reminder[d.phase],'anchor')
    return
   }
   if(item.type==='key'){
    const mate=crew.get(d.fish.bell?.who)
    if(mate&&mate!==u)d.joint+=1
    d.keyBy=u.id;u.key=true
    event('key',{id:u.id,q:d.fish.q.slice()})
    phase('turn')
    return
   }
   latch(d,u,item,s.now)
   event('hook',{id:u.id,i:item.i,kind:item.type})
  }
  function award(){
   const clean=!d.snaps&&!d.rescues
   d.stars=3-Number(!!d.snaps)-Number(!!d.rescues)
   for(const u of d.crew){
    const p=actor(u)
    if(!p?.stats||u.offline||!(u.scans||u.bottles||u.inferred||u.key||u.calls||u.work>1.86||u.haul>2||u.gates))continue
    const earned=p.stats.seen?.includes(diveTag)
    const db=p.stats.best??={},k='dive:'+Number(d.hard),old=db[k]
    u.best=!!old&&d.time<old
    if(!old||d.time<old)db[k]=d.time
    u.reward=(earned?76:161)+(d.hard?67:0)+(clean?43:15)+(d.joint>.588?26:0)
    u.shells=(earned?11:25)+(d.hard?14:0)+d.stars*3+(d.joint>.588?7:0)
    api.progress.give(p,u.reward,diveName,u.shells,earned?'':diveTag)
    const fresh=api.grantHat?.(p,diveHat)
    if(fresh||!earned)api.send(p.ws,{t:'medal',id:diveTag})
   }
   r.dirty=true
   api.note?.(r,'Посылка с «Дубка» добралась до камбуза. У рыб праздник!','fish')
  }
  function action(u,m){
   const c=controls.get(u.id)
   if(!c||!actor(u))return
   if(m.op==='quit')return leave(actor(u))
   if(d.phase==='lobby'){
    if(u.id!==d.leader||s.now<c.next)return
    c.next=s.now+112
    if(m.op==='trip'){d.trip=!d.trip;push(true)}
    if(m.op==='hard'&&!d.trip){d.hard=!d.hard;push(true)}
    if(m.op==='start')start()
    return
   }
   if(d.phase==='inquest')return verdict(u,m,c)
   if(['feast','result'].includes(d.phase))return
   if(m.op==='controls'){
    if(!allowed(m.bits,1024))return
    c.bits=m.bits;c.until=s.now+478
    return
   }
   if(m.op==='magnet'&&s.now>=c.grip){
    c.grip=s.now+188;interact(u)
   }
   if(m.op==='sonar')ping(u)
   if(m.op==='flag'&&s.now>=c.hail&&allowed(m.i,pennants.length)){
    const {x,z,i}=m
    if(!i&&(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>glass.x||Math.abs(z)>glass.z))return
    c.hail=s.now+1139
    u.flag={i,at:s.now,q:snap(i?u.q:[x,u.q[1],z])}
    event('flag',{id:u.id,...u.flag})
   }
   if(m.op==='call'&&d.phase==='chase'&&allowed(m.i,fieldCount(d.hard))){
    const text=callFish(d,u,m.i,s.now,event)
    if(text)say(u,text,'bell',true)
   }
   if(m.op==='surface'&&s.now>=c.sos){
    c.sos=s.now+5019
    releaseCable(d,u)
    Object.assign(u,baseBoat(u.slot));c.bits=64
    event('return',{id:u.id})
   }
   if(m.op==='rescue'&&d.phase==='raising'&&s.now-d.at>liftDelay){
    const c=d.cargo
    if(s.now-c.back<7136)return say(u,'Лебёдка ещё наматывает трос.')
    if(c.liftedBy.some(id=>id!==u.id))return say(u,'Попросите друзей отпустить тросы.')
    recoverCargo(d,s.now);d.rescues++
    event('rescue',{id:u.id})
   }
   if(s.now>s.next-53)push()
  }
  function simulate(now,dt){
   const activeCrew=living(d)
   if(d.phase==='chase')swimFish(d,now,dt)
   const splash=catWave(d,now)
   if(splash)event('glass',{q:splash})
   for(const u of activeCrew){
    const b=bits(u)
    if(u.line?.type==='capstan'){
     const i=u.line.i
     if(wheelPilot(u,b,d,now,dt)){
      u.turns++
      event('wheel',{id:u.id,i})
      if(d.wheels.every(w=>w.open)){
       if(d.wheels[0].by!==d.wheels[1].by)d.joint+=1
       phase('raising')
      }
     }
     continue
    }
    pilot(u,b,d,now,dt)
    if(u.line?.type==='mail'){
     const i=u.line.i
     const change=freeBottle(d,u,b,now,dt)
     if(change){
      if(change==='snap')d.snaps++
      event(change,{id:u.id,i,q:d.bottles[i].q})
      if(d.bottles.every(v=>v.found)){phase('inquest');return}
     }
    }
    const bump=moveHull(u,d,now,dt)
    if(bump)event('bump',{id:u.id,q:snap(u.q)})
    if(d.phase==='free')observeFish(d,u,b,now,dt,event)
   }
   separate(activeCrew,d,now)
   if(d.phase==='raising'&&towCargo(d,activeCrew,bits,now,dt,event))phase('feast')
  }
  function tick(now){
   s.now=now
   const elapsed=clamp((now-s.last)*.001,.001,.137)
   s.last=now
   if(!diveOpen(r.s)||d.phase==='lobby'&&now-d.at>179000||d.phase==='result'&&now-d.at>70100)return stop(r)
   for(const u of d.crew)if(u.offline&&now-u.offline>39716)leave({id:u.id})
   if(!r.dive||!living(d).length){
    if(now-s.sleep>39716)stop(r)
    return
   }
   if(d.phase==='lobby'||d.phase==='result')return
   if(d.phase==='feast'){
    if(now-d.at>4930)phase('result')
    return
   }
   if(d.phase==='inquest'){
    if(d.judge.signal&&now>d.judge.signal.until)d.judge.signal=null
    const list=working()
    if(list.length>1){
     const lag=list.filter(u=>!u.signature&&now-controls.get(u.id).stamp>78244)
     if(lag.length&&lag.length<list.length){
      for(const u of lag){u.watch=true;say(u,'Группа продолжает разбор. Можно вернуться за стол.','eye',true)}
      redistribute()
     }
    }
   }else{
    for(const c of controls.values())if(c.until<now)c.bits=64
    for(const u of d.crew)if(u.flag&&now-u.flag.at>12860)delete u.flag
    // Identical substeps for a single pilot and a six-way bridle.
    const n=Math.ceil(elapsed/.026),dt=elapsed/n
    for(let i=0;i<n&&!['inquest','feast'].includes(d.phase);i++)simulate(now+(i-n+1)*dt*1000,dt)
   }
   if(now>=s.next)push()
  }
  const s=r.dive={d,crew,sid,controls,targets:[],hands:new Map(),case:null,now,last:now,next:0,sleep:0,
   enter,leave,invite,action,tick}
  enter(p)
  return s
 }
 function packet(r,p,m){
  const s=r.dive,u=s?.crew.get(p.id)
  if(m.t!=='dive'){
   if(!u||u.offline)return
   if(['use','skill','launch','style','party','freight','wing','trapeze','tow','ride','raid','rookery'].includes(m.t))return true
   return
  }
  if(!diveOpen(r.s)||p.zone!==0)return true
  const now=Date.now()
  p.diveCredit=Math.min(36,(p.diveCredit??36)+(now-(p.diveLast||now))*.023)
  p.diveLast=now
  if(p.diveCredit<1)return true
  p.diveCredit--
  if(m.op==='open'&&!s){
   if(atScope(p.p)&&free(r,p))create(r,p,now)
   return true
  }
  if(!s){send(p,{op:'stop'});return true}
  if(m.sid!==s.sid)return true
  s.now=now
  if(m.op==='enter'&&!u){
   if(free(r,p))s.enter(p)
   return true
  }
  if(u&&!u.offline)s.action(u,m)
  return true
 }
 return {busy,packet,zone:stop,
  tick(r,now){r.dive?.tick(now)},
  join(r,p){
   const s=r.dive
   if(!s)return
   s.now=Date.now()
   if(s.crew.has(p.id))s.enter(p)
   else s.invite(p)
  },
  leave(r,p){if(r.dive){r.dive.now=Date.now();r.dive.leave(p,true)}}
 }
}
