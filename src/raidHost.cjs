const {randomBytes}=require('node:crypto')
const {carried}=require('./courier.js')
const {blocked}=require('./partyWalls.cjs')
const {raidOpen,raidNear,raidTitle,raidDock,raidHat,raidClaim,routes,bells,approach,itemCount,
 bound,gap,flatGap,ease,lead,heading,basket,rideMain,idleRide,
 centerOf,jumpPower,planJump,userAt,hopHint,startHook,advanceCrane,dropPosition,
 cargoAim,throwOrigin,roleSlots,fits,readSlots}=require('./raidRules.js')
const {steer,driveInput,floorPoint}=require('./raidRoad.js')
const {manifest}=require('./raidPuzzle.cjs')
const makeGuard=require('./raidChase.cjs')
const {newPaper,paperTotal,papers}=require('./raidPress.js')
const pressHost=require('./raidPressHost.cjs')

const busy=(r,p)=>!!p&&!!r.raid?.crew?.has(p.id)
const uid=()=>randomBytes(5).toString('hex')
const validDir=q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite)&&Math.abs(Math.hypot(...q)-1)<.029
const validInt=(n,count)=>Number.isInteger(n)&&n>=0&&n<count
const validTime=(at,now)=>Number.isFinite(at)?bound(at,now-157,now):now
function member(p){
 return {id:p.id,name:p.name,bird:p.bird,offline:0,mount:'',route:-1,at:0,side:0,charge:0,jump:null,item:-1,
   lure:0,stunned:0,hops:0,parts:0,throws:0,saves:0,pulls:0,drive:0,moves:0,helps:0,falls:0,wins:0}
}
function keyItem(id){
 const pos=routes[id].posts.at(-1)
 return {id,mode:'post',who:'',q:[pos[0],pos[1]+.093,pos[2]],shot:null}
}
function tinItem(id){return {id,mode:'stock',who:'',q:[0,0,0],shot:null}}
const track=()=>({user:'',hold:0,freeze:0,lag:0,heldBy:''})
const controls=()=>({bits:0,expire:0,next:0,aimAt:0,last:0,warn:0,shot:0,voice:0,phrase:0})

module.exports=function raidHost(api){
 const available=(r,p)=>raidOpen(r.s)&&p.zone===0&&!api.party?.busy(r,p)&&!api.pitch?.busy?.(r,p)&&!api.rides?.busy?.(r,p)&&!api.dive?.busy?.(r,p)
 function send(p,m){if(p?.ws)api.send(p.ws,{t:'raid',...m})}
 function stop(r){
  if(!r.raid)return
  const sid=r.raid.d.sid
  r.raid=null
  api.all(r,{t:'raid',sid,op:'stop'})
 }
 function create(r,p,hard,now){
  const crew=new Map(),keys=new Map()
  const d={sid:uid(),phase:'lobby',leader:p.id,hard:!!hard,at:now,started:0,time:0,signal:0,
   crew:[],items:routes.map((_,i)=>keyItem(i)),tracks:routes.map(track),
   bell:0,ride:idleRide(),hook:startHook(),desk:null,cat:null,locked:0,warnings:0,lost:0,presses:papers.map(newPaper)}
  const actor=u=>r.list.get(u?.id)
  const say=(u,text,icon='info')=>{
   const ctrl=keys.get(u.id)
   if(!ctrl||s.now<ctrl.warn)return
   ctrl.warn=s.now+656
   send(actor(u),{sid:d.sid,op:'hint',text,icon})
  }
  const act=(u,a)=>{const p=actor(u);if(p)api.act(r,p,a)}
  function event(name,data={}){
   const msg={sid:d.sid,op:'event',name,at:s.now,...data}
   for(const u of d.crew)send(actor(u),msg)
  }
  const living=()=>d.crew.filter(u=>!u.offline)
  const find=id=>id==='ride'?rideMain(d.ride):r.list.get(id)?.p
  function notify(p){
   if(!p||crew.has(p.id))return
   const leader=crew.get(d.leader)
   send(p,{sid:d.sid,op:'invite',phase:d.phase,name:leader?.name||'',n:crew.size,hard:d.hard})
  }
  function push(outside=false){
   const message={sid:d.sid,op:'state',data:d,at:s.now}
   for(const p of r.list.values()){
    if(crew.has(p.id))send(p,message)
    else if(outside)notify(p)
   }
   s.next=s.now+(d.phase==='manifest'?245:d.phase==='lobby'||d.phase==='result'?11100:116)
  }
  function enter(p){
   const prev=crew.get(p.id)
   if(prev){prev.offline=0;prev.name=p.name;prev.bird=p.bird}
   else{
    if(crew.size>=6||d.phase==='result')return
    const u=member(p)
    crew.set(u.id,u);d.crew.push(u)
   }
   if(!d.leader||!actor(crew.get(d.leader)))d.leader=p.id
   keys.set(p.id,controls())
   const held=carried(r.s,p.id)
   if(held)api.cargo?.release?.(r,p,held)
   push(true)
   if(d.phase==='manifest')redistribute()
  }
  function outgoing(u,item){
   if(!item)return
   if(item.who===u.id)item.who=''
   u.item=-1
  }
  function ground(item,point,from,ms=0){
   const to=floorPoint(point,.109)
   to[1]+=.037
   item.mode=ms?'flying':'lost';item.q=to;item.who=''
   item.shot=ms?{from:from.slice(),to,start:s.now,span:ms,h:.256,spill:true}:null
  }
  function dismount(u){
   s.press?.letGo(u.id)
   const ctrl=keys.get(u.id)
   if(u.mount==='hop'&&d.tracks[u.route]?.user===u.id)d.tracks[u.route].user=''
   if(u.mount==='drive')d.ride.slots=d.ride.slots.filter(id=>id!==u.id)
   if(u.mount==='hoist'&&d.hook.operator===u.id)d.hook.operator=''
   const desk=u.mount==='desk'
   u.mount='';u.at=0;u.route=-1;u.side=0;u.charge=0;u.jump=null
   if(ctrl){ctrl.bits=0;ctrl.expire=0}
   if(desk&&d.phase==='manifest')redistribute()
  }
  function leave(p,offline=false){
   const u=crew.get(p.id)
   if(!u)return
   if(u.item>=0){
    const it=d.items[u.item],pos=p.p||raidDock
    ground(it,pos,pos);outgoing(u,it)
   }
   if(offline)u.offline=s.now
   dismount(u)
   if(!offline){
    crew.delete(u.id);keys.delete(u.id);d.crew=d.crew.filter(q=>q.id!==u.id)
   }
   if(!crew.size)return stop(r)
   if(d.leader===u.id)d.leader=living()[0]?.id||''
   if(!offline){send(p,{sid:d.sid,op:'left'});notify(p)}
   if(d.phase==='manifest')redistribute()
   if(!living().length)s.sleep=s.now
   push(true)
  }
  function stage(phase){
   d.phase=phase;d.at=s.now;d.locked=0
   event('chapter',{phase})
   push(true)
  }
  function begin(){
   d.started=s.now
   s.guard=makeGuard(s)
   s.press=pressHost(s)
   stage('relay')
  }
  function award(){
   if(d.phase==='result')return
   d.time=Math.max(1,s.now-d.started)
   d.result={count:itemCount(d),stars:3-Number(d.lost>0)-Number(d.warnings>2),miss:d.warnings}
   for(const u of d.crew){
    dismount(u)
    const p=actor(u)
    // An invite accepted just before the finish doesn't earn a ticket.
    const active=u.hops+u.moves+u.saves+u.throws+u.pulls+u.helps+u.parts>0||u.drive>1
    if(!p?.stats||!active)continue
    const earned=p.stats.seen?.includes(raidClaim),again='raid:'+Number(d.hard)
    const db=p.stats.best??={},old=db[again]
    if(!old||d.time<old)db[again]=d.time
    u.best=!!old&&d.time<old
    u.reward=(earned?43:125)+(d.hard?38:0)+d.result.stars*11+(d.bestRally||0)*6
    u.shells=(earned?7:22)+(d.hard?5:0)+d.result.stars*2+(d.bestRally===3?5:0)
    if(paperTotal(d)===3){u.shells+=4;u.reward+=19}
    api.progress.give(p,u.reward,raidTitle,u.shells,earned?'':raidClaim)
    const fresh=api.grantHat?.(p,raidHat)
    if(fresh||!earned)api.send(p.ws,{t:'medal',id:raidClaim})
   }
   r.dirty=true
   api.note?.(r,'Рейс окончен! Все три банки прибыли в целости.','fish')
   stage('result')
  }
  function swat(q,id){
   let hits=0
   if(d.phase==='manifest'||d.phase==='result')return 0
   const ride=d.ride
   if(flatGap(ride.q,q)<.665&&d.phase!=='relay'&&ride.q[1]<.139){
    ride.v=-.243;ride.brake=s.now+1353;ride.bump=s.now;ride.heat=.23
    if(d.phase==='getaway'&&s.now>s.safeUntil){
     const tin=d.items.findLast(it=>it.id>=3&&it.mode==='stored')
     if(tin){
      const base=basket(ride)
      ground(tin,lead(ride.q,ride.yaw,.653,0,-.344),base,575)
      d.lost++;s.safeUntil=s.now+(d.hard?10900:17400)
      event('spill',{id:tin.id})
     }
    }
    hits++
   }
   for(const u of living()){
    const p=actor(u)
    if(!p||u.mount==='drive'||u.mount==='hoist'||u.stunned>s.now||p.p[1]>.58||flatGap(p.p,q)>.613)continue
    if(u.item>=0){
     const item=d.items[u.item]
     ground(item,p.p,throwOrigin(p.p,u.bird,p.flags&1),474)
     outgoing(u,item)
    }
    if(u.mount==='hop')u.charge=0
    u.stunned=s.now+831
    hits++
   }
   if(hits)d.warnings++
   return hits
  }
  function hold(u,i){
   const t=d.tracks[i]
   if(!t.user||t.user===u.id||t.hold>s.now||t.hold+840>s.now)return
   t.lag=t.lag||0;t.freeze=s.now-t.lag;t.hold=s.now+3770;t.heldBy=u.id
   u.helps++
   event('hold',{id:u.id,i})
  }
  function take(u,i){
   if(d.phase!=='relay'||d.tracks[i]?.user||d.items[i]?.mode!=='post')return
   d.tracks[i].user=u.id
   u.mount='hop';u.route=i;u.at=0;u.charge=0;u.side=0;u.jump=null
   place(u)
   event('seat',{id:u.id,where:'hop'})
  }
  function leap(u,message){
   if(!u.charge||u.jump||u.mount!=='hop')return
   const at=Math.max(u.charge,validTime(message.at,s.now))
   const power=jumpPower(u.charge,at)
   const tr=d.tracks[u.route]
   u.jump=planJump(u.route,u.at,at,u.side,power,d.hard,tr)
   u.charge=0
   act(u,'flap')
   event('jump',{id:u.id})
  }
  function takeItem(u,it){
   const p=actor(u)
   if(u.mount||u.item>=0||!p)return
   it.mode='carried';it.shot=null;it.who=u.id;u.item=it.id
   u.parts++;act(u,'peck')
   keys.get(u.id).shot=s.now+243
   event('got',{id:u.id,item:it.id})
  }
  function hop(u,ctrl,dt){
   const tr=d.tracks[u.route],j=u.jump
   if(!j){
    const dir=driveInput(ctrl.bits)[0]
    u.side=bound(u.side+dir*dt*.556,-.421,.421)
    if(u.charge&&s.now>u.charge+10300)u.charge=0
    return
   }
   const end=j.start+j.span
   if(s.now<end)return
   if(!j.noise){
    j.noise=true
    const ok=j.good
    event('land',{id:u.id,ok,miss:ok?'':hopHint(j),index:u.at+Number(ok),route:u.route})
    if(!ok){u.falls++;s.guard.sound(j.to,u.id,1)}
   }
   if(s.now<end+(j.good?132:662))return
   u.jump=null;u.side=0
   if(j.good){
    u.hops++;u.at++
    if(u.at+1>=routes[u.route].posts.length){
     const key=d.items[u.route]
     const q=centerOf(u.route,u.at,s.now,tr)
     const p=actor(u);if(p)p.p=q
     dismount(u);takeItem(u,key)
    }
   }
  }
  function place(u){
   const p=actor(u),q=userAt(d,u,s.now)
   if(!q||!p)return
   p.p=q;p.flags=u.jump?1:0
   if(u.mount==='drive')p.rot=[d.ride.yaw,0]
   if(u.mount==='hop')p.rot=[heading(q,centerOf(u.route,u.at+1,s.now,d.tracks[u.route])),0]
  }
  function throwInfo(u){
   const crew=[]
   for(const f of living()){
    const p=actor(f)
    if(f===u||f.mount||f.item>=0||!p)continue
    crew.push({id:f.id,q:throwOrigin(p.p,f.bird,p.flags&1)})
   }
   return crew
  }
  function toss(u,m){
   const p=actor(u),it=d.items[u.item],c=keys.get(u.id)
   if(!p||!it||it.who!==u.id||!validDir(m.dir)||s.now<c.shot||u.mount)return
   const from=throwOrigin(p.p,u.bird,p.flags&1)
   const target=cargoAim(d,from,m.dir,throwInfo(u),u.id)
   if(!target){say(u,'Повернитесь к пылесосу или напарнику с пустым клювом.','target');return}
   if(blocked(0,from,target.q,true)){say(u,'Между вами и целью преграда.','eye-off');return}
   const span=Math.round(182+target.dist*133)
   const id=target.id
   it.mode='flying';it.shot={from,to:target.q,start:s.now,span,h:.221+target.dist*.068,id,by:u.id}
   u.throws++
   outgoing(u,it)
   c.shot=s.now+421
   act(u,'peck')
   event('pass',{id:u.id,to:id,thing:it.id})
  }
  function storePart(it){
   it.mode='stored';it.shot=null;it.who=''
   event('store',{item:it.id})
   if(d.phase==='relay'&&itemCount(d,true)===3){
    d.ride.heat=0;d.bell=0;stage('road')
   }
   if(d.phase==='crane'&&itemCount(d)===3){
    const op=crew.get(d.hook.operator)
    if(op)dismount(op)
    d.bell=2;s.safeUntil=s.now+7683;stage('getaway')
   }
  }
  function delivery(it){
   const {id,to,spill,drop}=it.shot
   const q=to.slice()
   if(spill){it.shot=null;it.mode='lost';return}
   if(id==='ride'){
    const dest=it.id<3?rideMain(d.ride):basket(d.ride)
    if(gap(to,dest)<.69)return storePart(it)
   }else if(id){
    const f=crew.get(id),peer=actor(f)
    if(f&&!f.mount&&!f.offline&&f.item<0&&peer&&gap(to,peer.p)<.869){
     f.helps++;takeItem(f,it);return
    }
   }else if(drop){
    const b=basket(d.ride)
    if(flatGap(q,b)<(d.hard?.206:.274))return storePart(it)
    d.lost++;event('miss',{item:it.id})
   }
   ground(it,q,q,266)
  }

  function ride(u){
   const ride=d.ride
   if(ride.slots.length>=2)return
   u.mount='drive';ride.slots.push(u.id)
   place(u);event('seat',{id:u.id,where:'drive'})
  }
  function park(){
   const v=d.ride
   v.v=v.w=v.heat=0;v.brake=s.now+574
  }
  function run(ride,dt){
   const pilot=crew.get(ride.slots[0]),mate=crew.get(ride.slots[1])||pilot
   const cmd=who=>driveInput(keys.get(who?.id)?.bits||0)
   const left=cmd(pilot),right=cmd(mate)
   const input=[left[0],right[1],left[2]||right[2]]
   const {hit,force,paper}=steer(ride,s.now,dt,input,itemCount(d),d.presses)
   if(pilot&&(input[0]||input[1])){
    pilot.drive+=dt
    if(mate!==pilot)mate.drive+=dt
   }
   if(hit&&force>.784&&s.now>ride.bump+665){
    ride.bump=s.now;ride.heat=bound(ride.heat+.264)
    event('bump')
   }
   const loudness=(ride.heat+.294)*(paper?1.26:1)
   if(ride.heat>.51||paper&&Math.abs(ride.v)>.473)s.guard.sound(ride.q,'ride',loudness)
   if(d.phase==='crane')return
   if(d.phase==='getaway'&&itemCount(d)<3){
    d.locked=0
    return
   }
   const flag=bells[d.bell]
   const inside=flatGap(ride.q,flag.pos)<(d.hard?.395:.501)
   if(inside&&Math.abs(ride.v)<.413&&pilot){
    if(!d.locked)d.locked=s.now
    else if(s.now>d.locked+482){
     park();d.locked=0
     for(const id of ride.slots)crew.get(id).wins++
     event('station',{bell:d.bell})
     if(d.bell===1){
      for(const id of [...ride.slots])dismount(crew.get(id))
      // At the loading bay a charging magnet seats the wheels under
      // the crane. In solo play the basket can stay parked there.
      ride.q=[2.141,.003,-2.443];ride.yaw=Math.PI*.5;ride.hitch=0;ride.axle=.003
      openDesk()
     }else if(d.bell===bells.length-1)award()
     else d.bell++
    }
   }else d.locked=0
  }
  function openDesk(){
   const sheet=s.sheet=manifest(d.hard)
   d.desk={order:sheet.order.slice(),rev:0,turns:0,signs:[],users:[],notes:[],wrong:0,tries:0,lock:0}
   stage('manifest')
  }
  function redistribute(){
   const sheet=s.sheet,b=d.desk
   if(!sheet||!b||d.phase!=='manifest')return
   b.users=roleSlots(d.crew,d.hard)
   b.signs=[];b.rev++
   for(const user of b.users){
    const pages=user.books.map(index=>({index,clues:sheet.pages[index]}))
    send(actor(crew.get(user.id)),{op:'pages',sid:d.sid,pages})
   }
  }
  function deskOp(u,m){
   const b=d.desk,agent=b?.users.find(a=>a.id===u.id)
   if(u.mount!=='desk'||!agent||d.phase!=='manifest'||s.now<b.lock)return
   const ctrl=keys.get(u.id)
   if(m.op==='pages'){
    if(s.now<ctrl.phrase)return
    ctrl.phrase=s.now+513
    send(actor(u),{op:'pages',sid:d.sid,pages:agent.books.map(index=>({index,clues:s.sheet.pages[index]}))})
    return
   }
   if(m.op==='note'){
    if(!agent.books.includes(m.page)||!validInt(m.clue,s.sheet.pages[m.page].length)||s.now<ctrl.voice)return
    ctrl.voice=s.now+440
    b.notes=b.notes.filter(v=>v.page!==m.page)
    b.notes.push({page:m.page,who:u.id,clue:s.sheet.pages[m.page][m.clue]})
    u.helps++;event('note',{id:u.id})
    return
   }
   if(b.rev!==m.rev)return
   if(m.op==='swap'){
    if(!validInt(m.from,b.order.length)||!validInt(m.to,b.order.length)||m.from===m.to||s.now<ctrl.next)return
    ctrl.next=s.now+143
    const order=b.order
    ;[order[m.from],order[m.to]]=[order[m.to],order[m.from]]
    b.rev++;b.turns++;b.signs=[];b.wrong=0
    event('swap',{id:u.id,from:m.from,to:m.to})
    u.moves++
    return
   }
   if(m.op!=='sign'||s.now<ctrl.next)return
   ctrl.next=s.now+221
   const total=living().length,needs=Math.min(total,d.hard?3:2)
   if(b.users.length<needs){
    say(u,'Нужен ещё один напарник. Он может открыть ведомость на E из любой комнаты.','users-round')
    return
   }
   // One signature per ledger. If there are four or more players,
   // desk partners can collaborate on the same ledger.
   if(!validInt(m.page,3)||!agent.books.includes(m.page))return
   const signed=b.signs.find(row=>row.page===m.page)
   if(signed){b.signs=b.signs.filter(row=>row.page!==m.page);return}
   b.signs.push({page:m.page,id:u.id})
   event('sign',{id:u.id,page:m.page})
   if(b.signs.length<3)return
   b.tries++
   if(b.order.every((v,i)=>v===s.sheet.target[i])){
    for(const sig of b.signs)crew.get(sig.id).moves++
    startCrane()
   }else{
    const slots=readSlots(b.order)
    b.rev++;b.wrong=s.now+3203;b.lock=s.now+665;b.signs=[]
    d.warnings++
    for(const row of b.users){
     const index=row.books.find(i=>s.sheet.pages[i].some(f=>!fits(f,slots)))
     const text=index==null?'Ваши пометки верны. Проверьте записи других отделов.':
       'Есть ошибка в книге № '+(index+1)+(d.hard?'.':' в строке '+(1+s.sheet.pages[index].findIndex(f=>!fits(f,slots)))+'.')
     say(crew.get(row.id),text,'notebook-pen')
    }
    event('reject')
   }
  }
  function startCrane(){
   d.items.push(tinItem(3),tinItem(4),tinItem(5))
   d.items[3].mode='sling';d.hook.liftAt=s.now
   d.ride.slots=[]
   d.desk=null;s.sheet=null
   for(const row of d.crew)if(row.mount==='desk')dismount(row)
   stage('crane')
  }
  function drop(u){
   const c=d.hook,it=d.items.find(x=>x.mode==='sling')
   if(c.operator!==u.id||!it||s.now<c.liftAt)return
   it.mode='flying';it.shot={...dropPosition(c),drop:true,by:u.id,start:s.now}
   u.pulls++;c.liftAt=s.now+1182
   act(u,'peck');event('drop',{id:u.id,item:it.id})
  }
  function crane(dt){
   const c=d.hook
   if(c.liftAt>s.now){
    c.angle=ease(c.angle,-.38,4,dt);c.radius=ease(c.radius,.494,4,dt)
    c.x*=.772;c.z*=.772;c.vx=c.vz=c.va=c.vr=c.mx=c.mz=0
    return
   }
   if(!d.items.some(it=>it.mode==='sling')){
    const next=d.items.find(it=>it.mode==='stock')
    if(next){
     c.angle=-.38;c.radius=.494
     next.mode='sling'
     event('load',{item:next.id})
    }
   }
   const cmd=driveInput(keys.get(c.operator)?.bits||0)
   advanceCrane(c,cmd,dt)
  }
  function use(u,m){
   if(u.mount){
    if(u.jump||u.mount==='drive'&&Math.abs(d.ride.v)>.73){
     say(u,'Сначала остановитесь.','circle-pause');return
    }
    dismount(u);return
   }
   const p=actor(u)
   if(!p||u.item>=0)return
   const which=approach(d,u,p.p)
   if(!which){say(u,'Подлетите ближе к отмеченному месту.','map-pin');return}
   if(m.what&&which.what!==m.what)return
   const {what,index}=which
   if(what==='take')take(u,index)
   if(what==='hold')hold(u,index)
   if(what==='pick')takeItem(u,d.items[index])
   if(what==='ride')ride(u)
   if(what==='desk'){
    u.mount='desk';redistribute()
    event('desk',{id:u.id})
   }
   if(what==='hoist'&&!d.hook.operator){
    d.hook.operator=u.id;u.mount='hoist';event('seat',{where:'hoist',id:u.id})
   }
  }
  function assist(u){
   if(u.mount!=='drive')return
   const ride=d.ride
   if(Math.abs(ride.v)>.39||s.now<ride.brake)return
   const it=d.items.find(it=>it.mode==='lost'&&flatGap(it.q,ride.q)<.946)
   if(!it)return say(u,'Остановите робот рядом с банкой и нажмите R.','magnet')
   it.mode='flying';it.shot={from:it.q.slice(),to:basket(ride),start:s.now,span:493,h:.277,id:'ride',by:u.id}
   ride.brake=s.now+527;u.helps++
   event('magnet')
  }
  function op(u,m){
   const ctrl=keys.get(u.id)
   if(m.op==='quit'){leave(actor(u));return}
   if(d.phase==='lobby'){
    if(d.leader===u.id){
     if(m.op==='start')begin()
     if(m.op==='hard'){d.hard=!d.hard;push(true)}
    }
    return
   }
   if(d.phase==='result')return
   if(m.op==='roll'){s.press.command(u,m.down===true);return}
   if(m.op==='steer'){
    if(!u.mount||!validInt(m.bits,32))return
    ctrl.bits=m.bits;ctrl.expire=s.now+418
    return
   }
   if(u.stunned>s.now)return
   if(m.op==='use'){
    if(ctrl.aimAt>s.now)return
    ctrl.aimAt=s.now+224
    use(u,m)
   }else if(m.op==='crouch'&&u.mount==='hop'&&!u.jump&&!u.charge){
    u.charge=validTime(m.at,s.now)
   }else if(m.op==='jump'&&u.mount==='hop')leap(u,m)
   else if(m.op==='pass'&&u.item>=0)toss(u,m)
   else if(m.op==='lure')s.guard.lure(u,m.yaw,m.amount)
   else if(m.op==='volley')s.guard.volley(u,m.yaw)
   else if(m.op==='drop'&&u.mount==='hoist')drop(u)
   else if(m.op==='magnet')assist(u)
   else if(m.op==='bunny'&&u.mount==='drive'&&!(d.ride.jump>s.now-943)){
    d.ride.jump=s.now+426;event('lift',{id:u.id})
   }
   else if(d.phase==='manifest')deskOp(u,m)
   if(s.now>=s.changed)push()
   s.changed=s.now+38
  }
  function tick(now){
   s.now=now
   const dt=bound(.001*(now-s.last),.001,.123);s.last=now
   if(!raidOpen(r.s)||d.phase==='result'&&now>d.at+54900||d.phase==='lobby'&&now>d.at+162000)return stop(r)
   for(const u of d.crew)if(u.offline&&now-u.offline>36000)leave({id:u.id})
   if(!r.raid)return
   if(!living().length){
    if(now>s.sleep+36000)stop(r)
    return
   }
   if(d.phase==='lobby'||d.phase==='result')return
   s.press.update(dt)
   for(const t of d.tracks)if(t.hold&&now>=t.hold){t.lag=t.hold-t.freeze;t.hold=0;t.heldBy=''}
   for(const u of living()){
    const k=keys.get(u.id)
    if(k.expire<now)k.bits=0
    if(u.mount==='hop')hop(u,k,dt)
    const p=actor(u)
    if(p&&!u.mount&&p.p[1]<.532&&(p.flags&1)&&k.speed>1.17)s.guard.sound(p.p,p.id,.69)
   }
   for(const it of d.items)if(it.mode==='flying'&&it.shot&&now>=it.shot.start+it.shot.span)delivery(it)
   if(['road','getaway','crane'].includes(d.phase))run(d.ride,dt)
   if(d.phase==='crane')crane(dt)
   if(d.phase==='result')return
   s.guard.update(dt)
   for(const u of living())place(u)
   if(now>=s.next)push()
  }
  function move(p,now){
   const u=crew.get(p.id),ctrl=keys.get(p.id)
   if(!u||!ctrl||u.offline)return
   if(u.mount==='hop'||u.mount==='drive')return place(u)
   if(ctrl.old){
    const delta=bound((now-ctrl.last)*.001,.012,.51),length=gap(ctrl.old,p.p)
    if(length>Math.max(1.816,delta*16.43)&&u.item>=0){
     const it=d.items[u.item];ground(it,ctrl.old,ctrl.old);outgoing(u,it)
    }
    ctrl.speed=bound(length/delta,0,8)
   }
   ctrl.old=p.p.slice();ctrl.last=now
  }
  const s=r.raid={d,crew,keys,enter,leave,op,tick,push,notify,move,actor,act,say,event,find,swat,
    now,last:now,next:0,sleep:0,changed:0,safeUntil:0,sheet:null,guard:null}
  enter(p)
  return s
 }
 function packet(r,p,m){
  const s=r.raid,u=s?.crew.get(p.id)
  if(m.t!=='raid'){
   if(!u||u.offline)return
   if(['use','skill','launch','style','party','freight','wing','trapeze','tow'].includes(m.t))return true
   return
  }
  const now=Date.now()
  if(!available(r,p))return true
  p.raidCredit=Math.min(32,(p.raidCredit??32)+(now-(p.raidLast||now))*.019);p.raidLast=now
  if(p.raidCredit<1)return true
  p.raidCredit--
  if(m.op==='open'&&!s){
   if(!raidNear(p.p)||blocked(0,throwOrigin(p.p,p.bird,p.flags&1),raidDock,true))return true
   create(r,p,m.hard===true,now);return true
  }
  if(!s){send(p,{op:'stop'});return true}
  if(m.sid!==s.d.sid)return true
  s.now=now
  if(m.op==='enter'&&!u){
   if(s.d.phase!=='result')s.enter(p)
   return true
  }
  if(u&&!u.offline)s.op(u,m)
  return true
 }
 return {busy,packet,zone:stop,
  tick(r,now){r.raid?.tick(now)},
  move(r,p,now){r.raid?.move(p,now)},
  join(r,p){
   const s=r.raid
   if(!s)return
   s.now=Date.now()
   if(s.crew.has(p.id))s.enter(p)
   else s.notify(p)
  },
  leave(r,p){if(r.raid){r.raid.now=Date.now();r.raid.leave(p,true)}}
 }
}
