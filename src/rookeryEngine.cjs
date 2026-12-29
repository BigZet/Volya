const {randomInt,randomBytes}=require('node:crypto')
const {carried}=require('./courier.js')
const {watchOpen,byPost,watchName,watchClaim,watchHat,nests,netX,reefExit,gap,wrap,
 horizontal,clamp,surface,nestPos,shadeRack,screenAt,beamPhases,ridePhases}=require('./rookeryRules.js')
const {rayAt,seatAt,swimRay,where,riderCanBoard,freshKnots,knotNear,pullKnot,unhook}=require('./rookeryWater.js')
const {currentsFor,newborns,localCrabs,reflections,scare,standUp,forage}=require('./rookeryWild.js')

const busy=(r,p)=>!!r.rookery?.crew.has(p?.id)
const valid=(n,len)=>Number.isInteger(n)&&n>=0&&n<len
const controls=()=>({bits:0,until:0,action:0,voice:0,old:null,last:0,note:0})
const participant=p=>({id:p.id,name:p.name,bird:p.bird,offline:0,light:false,cool:0,grip:-1,ray:null,
 leaves:0,guide:0,merge:0,repel:0,help:0,pulls:0,clips:0})
const compact=n=>Math.round(n*1000)/1000
const coords=q=>q.map(compact)
const living=d=>d.crew.filter(u=>!u.offline)
function network(d){
 // Positions are sent in millimetres. Keep the simulation at full precision.
 const crew=d.crew.map(u=>{
  const v={...u,guide:Math.floor(u.guide),merge:Math.floor(u.merge)}
  if(u.ray){
   const {q,yaw,speed,w,effort,bump,arrival,from}=u.ray
   v.ray={q:coords(q),yaw:compact(yaw),speed:compact(speed),w:compact(w),effort:compact(effort),bump,arrival,from:from&&coords(from)}
  }
  return v
 })
 const screens=d.screens.map(v=>({...v,strength:compact(v.strength)}))
 const animals=v=>({...v,q:coords(v.q),speed:compact(v.speed),yaw:compact(v.yaw)})
 return {...d,crew,screens,
  babies:d.babies.map(v=>({...animals(v),hide:compact(v.hide),water:compact(v.water)})),
  crabs:d.crabs.map(v=>({...animals(v),alert:compact(v.alert),hop:compact(v.hop),retreat:undefined})),
  spots:d.spots.map(v=>({...v,q:coords(v.q),r:compact(v.r)})),
  knots:d.knots.map(k=>({...k,handle:coords(k.handle),hold:compact(k.hold)}))
 }
}
module.exports=function rookeryHost(api){
 function send(p,m){if(p?.ws)api.send(p.ws,{t:'rookery',...m})}
 function stop(r){
  if(!r.rookery)return
  const sid=r.rookery.d.sid
  delete r.rookery
  api.all(r,{t:'rookery',sid,op:'stop'})
 }
 function free(r,p){
  return !api.party?.busy(r,p)&&!api.rides?.busy?.(r,p)&&!api.pitch?.busy?.(r,p)&&!api.town?.busy?.(r,p)
 }
 function create(r,p,now){
  const crew=new Map(),keys=new Map(),memo=[]
  const d={
   sid:randomBytes(5).toString('hex'),phase:'lobby',at:now,started:0,time:0,nest:0,tide:randomInt(997),
   leader:p.id,crew:[],hard:false,trip:false,screens:[],babies:[],crabs:[],spots:[],knots:[],
   flips:0,snaps:0,joint:0
  }
  const actor=u=>r.list.get(u?.id)
  const find=u=>where(u,actor(u),s.now)
  const say=(u,text,icon='info')=>{
   const k=keys.get(u.id)
   if(!k||s.now<k.note)return
   k.note=s.now+824
   send(actor(u),{sid:d.sid,op:'hint',text,icon})
  }
  function event(name,data={}){
   const msg={sid:d.sid,op:'event',name,at:s.now,...data}
   for(const u of living(d))send(actor(u),msg)
  }
  const act=(u,a)=>{const p=actor(u);if(p)api.act(r,p,a)}
  function notify(p){
   if(!p||crew.has(p.id))return
   send(p,{sid:d.sid,op:'invite',phase:d.phase,name:crew.get(d.leader)?.name||'',n:crew.size,nest:d.nest,trip:d.trip,hard:d.hard})
  }
  function push(outside=false){
   const msg={sid:d.sid,op:'state',data:network(d),at:s.now}
   for(const p of r.list.values()){
    if(crew.has(p.id))send(p,msg)
    else if(outside)notify(p)
   }
   s.next=s.now+(d.phase==='lobby'||d.phase==='result'?11068:121)
  }
  function enter(p){
   let u=crew.get(p.id)
   if(u){u.offline=0;u.name=p.name;u.bird=p.bird;u.light=false}
   else{
    if(crew.size>=6||d.phase==='result')return
    u=participant(p)
    crew.set(p.id,u);d.crew.push(u)
   }
   const held=carried(r.s,p.id)
   if(held)api.cargo?.release?.(r,p,held)
   if(!actor(crew.get(d.leader)))d.leader=p.id
   keys.set(p.id,controls())
   s.last=s.now
   push(true)
  }
  function release(u){
   const k=d.knots[u.grip]
   if(k?.who===u.id&&!k.cut)unhook(k)
   u.grip=-1
  }
  function dismount(u){
   release(u);u.ray=null;u.light=false
   const c=keys.get(u.id)
   if(c){c.bits=0;c.old=null;c.until=0}
  }
  function leave(p,offline=false){
   const u=crew.get(p.id)
   if(!u)return
   dismount(u)
   if(offline)u.offline=s.now
   else{
    crew.delete(u.id);keys.delete(u.id)
    d.crew=d.crew.filter(v=>v.id!==u.id)
    send(p,{sid:d.sid,op:'left'})
   }
   if(!crew.size)return stop(r)
   if(d.leader===u.id)d.leader=living(d)[0]?.id||''
   if(!living(d).length)s.sleep=s.now
   push(true)
  }
  function stage(phase){
   d.phase=phase;d.at=s.now
   event('chapter',{phase})
   push(true)
  }
  function begin(){
   const p=actor(crew.get(d.leader))
   if(!byPost(p?.p))return say(crew.get(d.leader),'Вернитесь к вывеске, чтобы начать смену.','moon')
   d.started=s.now
   if(d.trip){stage('free');return}
   d.screens=shadeRack(d.nest,d.hard)
   d.babies=newborns(d.nest,d.hard)
   d.crabs=localCrabs(d.nest,d.hard)
   d.knots=freshKnots(d.hard)
   for(const v of d.babies)memo[v.i]={pass:null,last:0,follow:null}
   stage('shade')
  }
  function award(){
   if(d.phase==='result')return
   d.time=Math.max(1,s.now-d.started)
   d.stars=3-Number(d.flips>0)-Number(d.snaps>0)
   const perfect=d.stars===3
   d.pair=d.joint>0||d.crew.some(u=>u.merge>2.519)
   for(const u of d.crew){
    const p=actor(u)
    dismount(u)
    // An invite accepted just before departure does not count as a rescue.
    if(!p?.stats||u.offline||!(u.guide>1.3||u.leaves||u.repel||u.help||u.pulls||u.clips))continue
    const db=p.stats.best??={},key='moonwatch:'+d.nest+':'+Number(d.hard),old=db[key]
    u.best=!!old&&d.time<old
    if(!old||d.time<old)db[key]=d.time
    const earned=p.stats.seen?.includes(watchClaim)
    u.reward=(earned?49:119)+(d.hard?47:0)+(perfect?34:12)+(d.pair?17:0)
    u.shells=(earned?8:21)+(d.hard?9:0)+d.stars*2+(d.pair?3:0)
    api.progress.give(p,u.reward,watchName,u.shells,earned?'':watchClaim)
    const fresh=api.grantHat?.(p,watchHat)
    if(fresh||!earned)api.send(p.ws,{t:'medal',id:watchClaim})
   }
   r.dirty=true
   api.note?.(r,'Малыши за рифом! Патруль вернулся на косу.','moon')
   d.spots=[]
   stage('result')
  }
  function shadows(views,dt){
   const proposals=[]
   for(const u of living(d)){
    const who=views.get(u.id)
    if(!who||!u.light)continue
    const fit=screenAt(d,who.q,who.yaw)
    if(fit&&fit.strength>.34)proposals.push({u,fit})
   }
   for(const o of d.screens){
    if(o.done)continue
    const helpers=proposals.filter(row=>row.fit.i===o.i).sort((a,b)=>b.fit.strength-a.fit.strength)
    const captain=helpers[0]
    if(!captain){o.strength=Math.max(0,o.strength-dt*.817);continue}
    const k=helpers.length>1?1.763:1
    o.strength=clamp(o.strength+dt*k*captain.fit.strength/(d.hard?1.883:1.291))
    if(o.strength<1)continue
    const {fit,u}=captain
    o.stamp=fit.foot;o.angle=fit.yaw;o.done=s.now;o.credit=u.id
    for(const v of helpers)v.u.leaves++
    if(helpers.length>1)d.joint++
    event('plant',{i:o.i,id:u.id,q:o.stamp})
   }
   if(d.screens.every(x=>x.done)){
    for(const v of d.babies)v.born=s.now+470+v.i*(d.hard?406:573)
    stage('hatch')
   }
  }
  function earn(id,key,k){
   const u=crew.get(id)
   if(u&&!u.offline)u[key]+=k/d.babies.length
  }
  function hitch(u,p){
   if(!ridePhases(d.phase))return
   if(u.ray){
    if(s.now<u.ray.arrival+723)return
    dismount(u);event('leave',{id:u.id});return
   }
   if(!riderCanBoard(p.p))return say(u,'Подлетите ниже над водой или встаньте у кромки берега.','waves')
   release(u)
   u.ray=rayAt(p.p,p.rot[0],d,s.now)
   keys.get(u.id).bits=0
   event('skate',{id:u.id,q:u.ray.q.slice()})
  }
  function rope(u){
   if(d.phase!=='ropes')return
   if(u.grip>=0){release(u);return}
   const q=find(u),k=knotNear(d,q,u,'grip')
   if(!k)return say(u,'Подойдите к медному кольцу на свободном буе.','anchor')
   k.who=u.id;k.pullBy=u.id;u.grip=k.i;u.light=false
   event('grip',{id:u.id,i:k.i})
  }
  function peck(u){
   const q=find(u)
   if(d.phase==='shore'){
    const v=standUp(d,q,s.now)
    if(!v)return
    u.help++;event('rescue',{id:u.id,i:v.i,q:v.q.slice()});act(u,'peck');return
   }
   const k=knotNear(d,q,u,'cut')
   if(!k)return
   const mate=crew.get(k.who||k.pullBy)
   if(mate&&mate!==u)d.joint++
   if(mate){
    if(mate.grip===k.i)mate.grip=-1
    mate.pulls++
   }
   k.cut=s.now;k.doneBy=u.id;k.who='';k.ready=false;k.latched=0;u.clips++
   act(u,'peck');event('clip',{id:u.id,i:k.i,q:k.q})
   if(d.knots.every(k=>k.cut))stage('release')
  }
  function op(u,m){
   const ctrl=keys.get(u.id),p=actor(u)
   if(!p||!ctrl)return
   if(m.op==='quit')return leave(p)
   if(d.phase==='lobby'){
    if(d.leader!==u.id||s.now<ctrl.action)return
    ctrl.action=s.now+127
    if(m.op==='start')begin()
    else if(m.op==='hard'){d.hard=!d.hard;push(true)}
    else if(m.op==='free'){d.trip=!d.trip;push(true)}
    else if(m.op==='nest'&&valid(m.i,nests.length)){d.nest=m.i;d.trip=false;push(true)}
    return
   }
   if(d.phase==='result')return
   if(m.op==='pilot'){
    if(!valid(m.bits,64)||typeof m.light!=='boolean')return
    ctrl.bits=m.bits;ctrl.until=s.now+527
    ctrl.aim=Number.isFinite(m.yaw)&&Math.abs(m.yaw)<=Math.PI+.001?m.yaw:null
    u.light=m.light&&u.grip<0
    return
   }
   if(!['board','grip','peck','flap'].includes(m.op))return
   if(s.now<(ctrl[m.op]||0))return
   ctrl[m.op]=s.now+179
   if(m.op==='board')hitch(u,p)
   else if(m.op==='grip')rope(u)
   else if(m.op==='peck')peck(u)
   else if(m.op==='flap'&&s.now>u.cool&&d.phase==='shore'){
    const q=find(u)
    if(q[0]<-31.9||q[0]>-21.8||q[2]<65||q[2]>76)return
    const count=scare(d,q,s.now,p.flags&1,event)
    u.repel+=count;u.cool=s.now+(d.hard?2961:2151)
    act(u,'flap')
   }
   if(s.now>s.next-63)push()
  }
  function place(u,p){
   if(!p||!u.ray)return
   p.p=seatAt(u.ray,s.now);p.rot=[u.ray.yaw,0];p.flags=0;p.motion=null
  }
  function move(p,now){
   const u=crew.get(p.id)
   if(!u||u.offline)return
   const ctrl=keys.get(u.id)
   s.now=now
   if(u.ray){place(u,p);return}
   if(ctrl.old&&gap(ctrl.old,p.p)>Math.max(1.71,(now-ctrl.last)*.022)){
    release(u);u.light=false;ctrl.until=0
   }
   ctrl.old=p.p.slice();ctrl.last=now
  }
  function tick(now){
   s.now=now
   const dt=clamp(.001*(now-s.last),.001,.128)
   s.last=now
   if(!watchOpen(r.s)||d.phase==='result'&&now>d.at+64800||d.phase==='lobby'&&now>d.at+192000)return stop(r)
   for(const u of d.crew)if(u.offline&&now-u.offline>36600)leave({id:u.id})
   if(!r.rookery)return
   if(!living(d).length){if(now>s.sleep+36600)stop(r);return}
   if(d.phase==='lobby'||d.phase==='result')return
   const actors=new Map()
   for(const u of living(d)){
    const p=actor(u),ctrl=keys.get(u.id)
    if(!p||!ctrl)continue
    if(ctrl.until<now){ctrl.bits=16;u.light=false}
    if(u.ray){
     if(swimRay(u.ray,ctrl.bits,d,now,dt,u.light,u.grip>=0))event('bump',{id:u.id})
     if(now>u.ray.arrival+1024)u.ray.from=null
     place(u,p)
    }
    const yaw=u.light&&Number.isFinite(ctrl.aim)?wrap(p.rot[0]+clamp(wrap(ctrl.aim-p.rot[0]),-1.08,1.08)):p.rot[0]
    actors.set(u.id,{q:find(u),yaw:u.ray?.yaw??yaw})
   }
   if(d.phase==='shade')shadows(actors,dt)
   if(d.phase==='hatch'&&now>d.babies.at(-1).born+1575)stage('shore')
   if(beamPhases(d.phase))d.spots=reflections(d,actors,now)
   if(d.phase==='ropes'){
    for(const k of d.knots){
     const u=crew.get(k.who)
     const change=pullKnot(k,u,u&&find(u),d,now,dt)
     if(change){
      if(change==='snap')d.snaps++
      event(change,{i:k.i,id:u?.id||'',q:k.q})
     }
    }
   }
   if(d.phase!=='free'){
    for(const c of d.crabs)forage(c,d,dt,now,d.spots,event)
    if(d.phase!=='shade')for(const v of d.babies)currentsFor(v,d,memo[v.i],now,dt,d.spots,earn,event)
    if(d.phase==='shore'&&d.babies.every(v=>v.afloat))stage('channel')
    if(d.phase==='channel'&&d.babies.some(v=>v.q[0]>netX-2.158))stage('ropes')
    if(d.phase==='release'&&d.babies.every(v=>v.gone))award()
   }
   if(now>=s.next)push()
  }
  const s=r.rookery={d,crew,keys,enter,leave,op,tick,push,notify,move,actor,event,say,now,last:now,next:0,sleep:0}
  enter(p)
  return s
 }
 function packet(r,p,m){
  const s=r.rookery,u=s?.crew.get(p.id)
  if(m.t!=='rookery'){
   if(!u||u.offline)return
   if(['use','skill','launch','style','party','freight','wing','trapeze','tow','ride'].includes(m.t))return true
   return
  }
  if(!watchOpen(r.s)||p.zone!==2)return true
  const now=Date.now()
  p.watchCredit=Math.min(32,(p.watchCredit??32)+(now-(p.watchLast||now))*.019)
  p.watchLast=now
  if(p.watchCredit<1)return true
  p.watchCredit--
  if(m.op==='open'&&!s){
   if(byPost(p.p)&&free(r,p))create(r,p,now)
   return true
  }
  if(!s){send(p,{op:'stop'});return true}
  if(m.sid!==s.d.sid)return true
  s.now=now
  if(m.op==='enter'&&!u){
   if(s.d.phase!=='result'&&free(r,p))s.enter(p)
   return true
  }
  if(u&&!u.offline)s.op(u,m)
  return true
 }
 return {busy,packet,zone:stop,
  tick(r,now){r.rookery?.tick(now)},
  move(r,p,now){r.rookery?.move(p,now)},
  join(r,p){
   const s=r.rookery
   if(!s)return
   s.now=Date.now()
   if(s.crew.has(p.id))s.enter(p)
   else s.notify(p)
  },
  leave(r,p){if(r.rookery){r.rookery.now=Date.now();r.rookery.leave(p,true)}}
 }
}
