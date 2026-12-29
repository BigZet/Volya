const {gameName,forOne,cleanChoice,inPlay,teamGame,recordKey,timeRace,playerSort,names,cageLocked,spoonGames:cutleryModes}=require('./partyRules.js')
const {clamp,sum,delta,dist,len}=require('./partyTracks.js')
const {carried}=require('./courier.js')
const {randomBytes}=require('node:crypto')
const trackGame=require('./partyTrackHost.cjs')
const battleGame=require('./partyBattleHost.cjs')
const modules={spoons:require('./partySpoonsHost.cjs'),vault:require('./partyVaultHost.cjs'),cake:require('./partyCakeHost.cjs'),paw:require('./partyHushHost.cjs'),lens:require('./partyLensHost.cjs'),wires:require('./partyWiresHost.cjs'),echo:require('./partyEchoHost.cjs'),peak:require('./partyPeakHost.cjs'),nut:require('./partyNutHost.cjs'),battle:battleGame,swarm:battleGame,hide:require('./partyHideHost.cjs'),race:trackGame,relay:trackGame,radar:trackGame}
const sid=()=>randomBytes(5).toString('hex')
const busy=(r,p)=>inPlay(r.party?.a)&&!!r.party.slots.get(p.id)?.active
const homeHeight=[.318,.26,.204,.289,.31,.292]
const MAX_ABSENCE=15000

module.exports=function(api){
 const {send,say,all,act,progress}=api
 function stamps(p){
  if(p?.ws)send(p.ws,{t:'party',op:'stamps',won:cutleryModes.filter(mode=>p.stats?.seen?.includes('pwin:'+mode))})
 }
 function occupied(r,p){
  return !!(api.pitch?.busy?.(r,p)||api.rides?.busy?.(r,p)||api.town?.busy?.(r,p))
 }
 function sendTo(p,op,data={}){
  if(p?.ws)send(p.ws,{t:'party',op,...data})
 }
 function moveTo(p,q,rot){
  p.p=q.slice(0,3);p.rot=rot.slice(0,2);p.motion=null;p.flags=0;p.stepAt=0
  sendTo(p,'warp',{q:p.p,rot:p.rot,zone:p.zone})
 }
 function slot(p,i){
  const id=p.id
  const m={id,name:p.name,bird:p.bird,score:0,place:i,penalty:0,bot:!!p.bot}
  return {m,id,p:p.p.slice(),rot:p.rot.slice(),v:[0,0,0],flags:0,bot:!!p.bot,active:!p.bot||!!p.enabled,home:p.p.slice(),original:p.rot.slice(),moved:0}
 }
 function create(r,p,mode,args){
  let now=Date.now()
  const a={sid:sid(),mode,zone:r.s.zone,host:p.id,phase:'lobby',from:now,end:now+95000,round:1,total:1,opt:cleanChoice(mode,args),members:[],data:{}}
  const state={a,r,api,slots:new Map(),now,start:now,nextPush:0,nextPose:0,last:now,dirty:false,finished:false,
   get people(){return Array.from(this.slots.values())},
   get active(){return this.people.filter(u=>u.active&&!u.m.offline)},
   get humans(){return this.active.filter(u=>!u.bot)},
   connected(u){return r.list.get(u.id)},
   place(id){return this.slots.get(id)},
   bind(q){
    const entry=slot(q,a.members.length)
    this.slots.set(q.id,entry)
    a.members.push(entry.m)
    return entry
   },
   bot(bird=1,name,enabled=true){
    const i=a.members.length
    return this.bind({id:'b-'+i,name:name||names[(i-1)%names.length],bird,p:[0,0,0],rot:[0,0],bot:true,enabled})
   },
   all(op,data={}){
    for(const u of this.humans)sendTo(this.connected(u),op,{sid:a.sid,...data})
   },
   tell(u,op,data={}){
    sendTo(this.connected(u),op,{sid:a.sid,...data})
   },
   event(event,data={},u=null){
    const packet={what:event,at:this.now,...data}
    if(u)this.tell(u,'event',packet)
    else this.all('event',packet)
   },
   help(u,msg,icon='info',interval=800){
    let p=this.connected(u)
    if(p&&this.now>=(u.lastHint||0)){
     say(p,msg,icon)
     u.lastHint=this.now+interval
    }
   },
   sync(p){
    if(p)sendTo(p,'state',{data:a})
    else{
     this.dirty=false;this.nextPush=this.now+90
     all(r,{t:'party',op:'state',data:a})
    }
   },
   mark(){this.dirty=true},
   phase(key,ms){
    a.phase=key;a.from=this.now;a.end=this.now+ms;this.dirty=true
   },
   teleport(u,q,rot=[0,0]){
    if(!u||!q||!q.every(Number.isFinite)||!rot.every(Number.isFinite))return
    u.p=q.slice(0,3);u.rot=rot.slice(0,2);u.v=[0,0,0];u.flags=0
    u.inTransit=this.now+1750;u.lastMove=this.now;u.moveGrace=this.now+300
    const player=this.connected(u)
    if(player)moveTo(player,q,rot)
   },
   relocate(u){
    let p=this.connected(u)
    if(p){
     if(p.zone===a.zone)moveTo(p,u.home,u.original)
    }else for(let q of r.away.values())if(q.id===u.id&&q.zone===a.zone){
      q.p=u.home.slice();q.rot=u.original.slice();q.flags=0;q.motion=null
      break
    }
   },
   poseFor(p){
    const bots=this.people.filter(u=>u.bot&&!u.static)
    if(!bots.length)return
    const rows=bots.map(u=>[u.id,...u.p.map(n=>Math.round(n*1000)/1000),...u.rot.map(n=>Math.round(n*1000)/1000),u.flags])
    const packet={sid:a.sid,at:this.now,rows}
    if(p)sendTo(p,'pose',packet)
    else this.all('pose',packet)
   },
   // Record only a valid finish. A win against bots does not count as a
   // successful hiding round against a real player.
   reward(u,success,winner,title){
    const p=this.connected(u),m=u.m
    if(!p?.stats||m.left)return
    const time=this.now-this.start,played=!!m.participated||!!m.time||u.moved>(a.zone?3:.75)
    if(time<3400||!played){m.reward=0;return}
    const best=p.stats.best??={}
    const k=recordKey(a),old=best[k],score=timeRace(a.mode)?m.time:m.score
    if(score>0&&(!old||(timeRace(a.mode)?score<old:score>old))){
      best[k]=score;m.best=true
    }
    const completed=!!(m.time||m.participated||m.score)
    const games=p.stats.seen??=[]
    const seen='pdone:'+a.mode
    const first=completed&&!games.includes(seen)
    if(first)games.push(seen)
    if(success&&winner&&cutleryModes.includes(a.mode)&&!games.includes('pwin:'+a.mode))games.push('pwin:'+a.mode)
    const n=games.filter(x=>x.startsWith('pdone:')).length
    const long=Math.min(10,Math.floor((time-3400)/16000))
    const gained=(completed?13:4)+(winner?12:0)+(first?22:0)+(m.best&&old?5:0)+long*2
    const shells=(completed?2:0)+(winner?2:0)+(first?3:0)+Math.floor(long*.45)
    m.reward=gained;m.shells=shells
    progress.give(p,gained,title||gameName(a.mode).name,shells)
    const medal=id=>send(p.ws,{t:'medal',id})
    if(a.mode==='race'&&m.time)medal('partyLap')
    if(a.mode==='hide'&&m.hiddenWin)medal('partyShadow')
    if(a.mode==='battle'&&winner&&m.score>0)medal('partyAce')
    if(a.mode==='relay'&&m.time&&a.data.passes>0&&this.humans.length>=2)medal('partyRelay')
    if(n>=6)medal('partyShuffle')
    if(cutleryModes.every(mode=>games.includes('pwin:'+mode))&&api.grantHat?.(p,19))medal('cutlery')
    if(cutleryModes.includes(a.mode))stamps(p)
    r.dirty=true
   },
   finish(result={}){
    if(this.finished||a.phase==='results'||a.phase==='lobby')return
    this.finished=true
    const ranking=playerSort(a).filter(x=>!x.left&&!x.offline)
    const front=ranking[0]
    const team=teamGame(a.mode)
    const success=result.success??(timeRace(a.mode)?!!front?.time:front?.score>0)
    const winners=result.winners||ranking.filter(x=>success&&(team||timeRace(a.mode)&&x.time===front.time||!timeRace(a.mode)&&x.score===front.score)).map(x=>x.id)
    a.result={winners,success,...result}
    this.phase('results',66000)
    for(let u of this.people)if(!u.bot&&u.active){
     this.relocate(u)
     if(!u.m.offline)this.reward(u,success,winners.includes(u.id),result.reward)
    }
    this.sync()
   },
   cancel(reason){
    if(inPlay(a))for(let u of this.people)if(u.active&&!u.bot)this.relocate(u)
    r.party=null
    all(r,{t:'party',op:'clear',sid:a.sid,reason})
   }
  }
  state.bind(p)
  state.logic=modules[mode](state)
  r.party=state
  return state
 }

 function launch(s,p){
  const {a,r}=s
  if(a.phase!=='lobby'||p.id!==a.host)return
  if(r.s.depart||r.s.zone!==a.zone)return s.cancel('Стая готовится к перелёту')
  const occupiedPlayer=s.humans.find(u=>occupied(r,s.connected(u)))
  if(occupiedPlayer){say(p,occupiedPlayer.m.name+' занят. Подождите немного или отмените сбор.','clock-3');return}
  for(let u of s.humans){
   const q=s.connected(u)
   const item=carried(r.s,q.id)
   if(item)api.cargo?.release?.(r,q,item)
   u.home=q.p.slice();u.original=q.rot.slice();u.m.bird=q.bird
   u.moved=0
  }
  if(s.humans.length===1||a.mode==='spoons'&&s.humans.length<3)forOne(a.mode,a.opt)
  s.start=s.now;s.phase('ready',3750)
  s.logic.start()
  s.sync();s.poseFor()
 }
 function abandon(s,u,explicit){
  const {a,r}=s
  if(!u||!u.active||a.phase==='results')return
  if(a.phase==='lobby'){
   s.slots.delete(u.id);a.members=a.members.filter(q=>q!==u.m)
   a.members.forEach((m,i)=>m.place=i)
  }else{
   u.active=false;u.m.left=true;u.m.offline=false
   s.relocate(u)
   if(explicit)s.tell(u,'left')
  }
  if(s.humans.length===0){s.cancel('В стае не осталось игроков');return}
  if(u.id===a.host)a.host=s.humans[0].id
  if(inPlay(a))s.logic.leave?.(u)
  if(r.party===s)s.sync()
 }
 function join(r,p){
  stamps(p)
  const s=r.party
  if(!s)return
  s.now=Date.now()
  const u=s.place(p.id)
  if(u?.active&&u.m.offline&&inPlay(s.a)){
   u.m.offline=false;u.away=0
   s.sync()
   s.teleport(u,u.p,u.rot)
   s.poseFor(p)
   s.logic.rejoin?.(u)
  }else s.sync(p)
 }
 function leave(r,p){
  const s=r.party,u=s?.place(p.id)
  if(!s||!u||!u.active)return
  const a=s.a
  if(a.phase==='results')return
  s.now=Date.now()
  if(a.phase==='lobby')return abandon(s,u,true)
  u.m.offline=true;u.away=s.now
  if(!s.humans.length){s.cancel('Игра завершена');return}
  if(a.host===p.id)a.host=s.humans[0].id
  s.logic.offline?.(u)
  s.sync()
 }
 function zone(r){
  // All positions are about to be reset by the destination map.
  if(r.party){
   const sid=r.party.a.sid
   r.party=null
   all(r,{t:'party',op:'clear',sid})
  }
 }

 function packet(r,p,m){
  const s=r.party,a=s?.a,u=s?.place(p.id),now=Date.now()
  if(s)s.now=now
  if(m.t!=='party'){
   if(!busy(r,p))return
   if(['save','chat','ping'].includes(m.t))return
   if(m.t==='style'&&a.mode==='hide'&&u.m.id!==a.data.seeker&&a.phase==='ready'){
    if(m.bird!==p.bird){say(p,'Для маскировки можно сменить окраску, но вид птицы остаётся прежним.','palette');return true}
    u.m.ink='';s.mark()
    return
   }
   return true
  }
  if(typeof m.op!=='string')return true
  // Game packets have their own burst limit. Button mashing cannot stall movement.
  const cost=m.op==='input'?1:3
  p.partyCredit=Math.min(26,(p.partyCredit??26)+(now-(p.partyLast||now))*.015);p.partyLast=now
  if(p.partyCredit<cost)return true
  p.partyCredit-=cost
  if(['open','in'].includes(m.op)&&occupied(r,p)){
   say(p,'Закончите текущее занятие, затем возвращайтесь в игры стаи.','gamepad-2');return true
  }
  if(m.op==='open'){
   if(typeof m.mode!=='string'||!Object.hasOwn(modules,m.mode)||!gameName(m.mode))return true
   if(cageLocked(r.s)&&m.mode!=='echo'){say(p,'Сначала откройте дверцу клетки. Танцевать можно прямо на жёрдочке.','lock-keyhole');return true}
   if(r.s.depart){say(p,'Дождитесь окончания перелёта.','wind');return true}
   if(a&&a.phase!=='results'){s.sync(p);return true}
   const fresh=create(r,p,m.mode,m.opt)
   if(r.list.size===1||m.solo===true)launch(fresh,p)
   else fresh.sync()
   return true
  }
  if(!s||m.sid!==a.sid){if(s)s.sync(p);else sendTo(p,'clear');return true}
  if(m.op==='out'){
    if(u&&u.active&&a.phase!=='results')abandon(s,u,true)
    return true
  }
  if(a.phase==='lobby'){
   if(m.op==='in'&&!u&&a.members.length<6){
    s.bind(p);s.sync()
   }
   if(m.op==='begin'&&u&&p.id===a.host)launch(s,p)
   if(m.op==='cancel'&&u&&p.id===a.host)s.cancel('Сбор отменён')
   return true
  }
  if(!u||!u.active||u.m.offline||!inPlay(a))return true
  if(m.op==='input'&&typeof m.action==='string')s.logic.input?.(u,m)
  return true
 }
 function move(r,p,now){
  const s=r.party,u=s?.place(p.id)
  if(!u?.active||u.m.offline||!inPlay(s.a))return
  s.now=now
  const {a}=s
  const old=u.p,d=dist(old,p.p),dt=clamp((now-(u.lastMove||now))/1000,.009,.46)
  const pace=[7.3,31,19][a.zone]
  // Discard stale packets from the previous position until a warp is applied.
  if(u.inTransit>now&&d>pace*.24){p.p=old.slice();p.flags=u.flags;return}
  if(d>Math.max(pace*.31,pace*dt*2.6)&&!s.logic.freeMove?.(u)){
   p.p=old.slice();p.flags=u.flags
   if(!u.recenter||now>u.recenter){u.recenter=now+1100;s.teleport(u,old,u.rot)}
   return
  }
  u.inTransit=0;u.lastMove=now
  u.v=delta(p.p,old).map((v,i)=>clamp(.55*v/dt+.45*u.v[i],-pace,pace))
  u.p=p.p.slice();u.rot=p.rot.slice();u.flags=p.flags;u.m.bird=p.bird
  if(d>.002&&a.phase==='live')u.moved+=d
  s.logic.move?.(u,old,dt)
 }
 function tick(r,now){
  const s=r.party
  if(!s)return
  s.now=now
  const dt=clamp((now-s.last)*.001,0,.15)
  s.last=now
  const {a}=s
  if(a.phase==='results'||a.phase==='lobby'){
   if(now>a.end)s.cancel(a.phase==='lobby'?'Сбор завершён. Можно позвать стаю снова.':'')
   return
  }
  for(let u of s.people){
   if(u.m.offline&&now-u.away>MAX_ABSENCE)abandon(s,u,false)
  }
  if(r.party!==s||s.finished)return
  if(a.phase==='ready'&&now>=a.end){
   s.phase('live',90000);s.logic.go?.()
  }
  s.logic.tick?.(dt)
  if(s.dirty&&now>=s.nextPush)s.sync()
  if(now>=s.nextPose){s.nextPose=now+95;s.poseFor()}
  if(inPlay(a)&&now>a.end+1000)s.finish({title:'Время вышло'})
 }
 return {busy,join,leave,zone,packet,move,tick}
}
