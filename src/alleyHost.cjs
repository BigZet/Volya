const {dist,clamp}=require('./shared')
const {patios,district,animalIdle,dist2,yard,insideYard,ballStep,throwVelocity,crumbNow,crumbs,feeding,doves,treats,watchPoints,localDefault}=require('./alleyRules')
const {sin,cos,hypot,atan2,PI,min,max,abs}=Math
const crypto=require('node:crypto')
const path=(a,b,t)=>a+(b-a)*t
function step(p,goal,speed,dt){
 let d=dist(p,goal),mix=d>.0001?min(1,speed*dt/d):1
 for(let i=0;i<3;i++)p[i]=path(p[i],goal[i],mix)
 return d
}
const face=(a,b)=>atan2(b[0]-a[0],b[2]-a[2])
const choose=(q,k)=>q[(k%q.length+q.length)%q.length]
const inside=(p,k)=>k==='fetch'?insideYard(p,.65)&&p[1]<6.416:dist2(p,patios.crumbs)<4.57&&p[1]<7.12
const isContest=a=>a?.play&&!a.end
const active=(r,p)=>['crumbs','fetch'].find(key=>isContest(r.alley?.[key])&&r.alley[key].ids.includes(p?.id))||''
const available=(s,q)=>!q.birdUnavailable
module.exports=function(api){
 const {send,say,all,act,progress,update,note}=api
 const watch=r=>r.s.alley??=localDefault()
 const blocked=(r,p)=>api.rides?.busy?.(r,p)||api.party?.busy?.(r,p)||api.quay?.busy?.(r,p)||api.case?.busy?.(r,p)
 const eligible=(r,p)=>p&&p.ws&&!blocked(r,p)
 const tell=(p,a,data={})=>{if(p?.ws)send(p.ws,{t:'street',a,...data})}
 function medal(p,id,xp,title,n){
  progress.give(p,xp,title,n,'alley:'+id);send(p.ws,{t:'medal',id})
 }
 function newState(r){
    const now=Date.now()
    watch(r)
    return r.alley??={time:now,send:0,foes:district.map(d=>({p:[d.x,d.y,d.z],yaw:d.yaw,id:d.id,mode:'idle',speed:0,time:now,free:0,taunt:0,cool:now+950})),crumbs:null,fetch:null}
 }
 function set(a,mode,now,after=0){
   a.mode=mode;a.time=now;a.free=now+after
 }
 function serialize(v){return v.map(a=>Math.round(a*1000)*.001)}
 function sendWorld(r,now=Date.now(),urgent=false){
  const s=r.alley
  if(!s)return
  const playing=isContest(s.fetch)||isContest(s.crumbs)
  if(!urgent&&now<s.send)return
  s.send=now+(playing||s.foes.some(f=>f.focus)?49:148)
  const packet={t:'courtyard',at:now,foes:s.foes.map(f=>[...serialize(f.p),Math.round(f.yaw*1000)*.001,f.mode,f.focus||'',Math.round(f.speed*1000)*.001,f.free]),crumbs:s.crumbs,fetch:s.fetch}
  all(r,packet)
 }
 function join(r,p){
  if(r.s.zone!==1)return
  newState(r);sendWorld(r,Date.now(),true)
 }
 function zone(r){
   delete r.alley
   if(r.s.zone===1)newState(r)
 }
 function quit(r,pid){
  if(!r.alley)return
  for(let key of ['fetch','crumbs']){
   let a=r.alley[key]
   if(!a?.ids.includes(pid))continue
   a.ids=a.ids.filter(id=>id!==pid)
   if(!a.ids.length){r.alley[key]=null;continue}
   if(a.held===pid){a.held=null;a.ball.v=[.128,1.131,.48];a.lock=0}
  }
  for(let q of r.alley.foes)if(q.focus===pid){q.focus='';q.mode='idle'}
 }
 function leave(r,p){quit(r,p.id);if(!r.list.size)delete r.alley}
 function contest(r,p,key){
  if(!eligible(r,p)||active(r,p)||r.s.depart||api.case?.locked?.(r,p))return
  const now=Date.now(),s=newState(r)
  if(!inside(p.p,key))return
  let a=s[key]
  if(a?.end&&now<a.end+1542)return
  if(!isContest(a)){
   const dog=key==='fetch'
   let start=now+(dog?2900:2180)
   a=s[key]={play:true,key,ids:[],score:0,mistakes:0,start,end:0,last:start,until:start+(dog?90500:69700),seed:crypto.randomInt(6),team:0}
   if(dog)Object.assign(a,{ball:{p:patios.fetch.slice(),v:[0,0,0]},held:'',restart:start,goal:crypto.randomInt(treats.length),bounces:0,lock:0,boost:0,lure:0,shield:start+1830})
   note(r,p.name+(dog?' затевает игру с Пончиком! Присоединяйтесь у мяча.':' идёт за сухарями у голубей! Слетайтесь на площадь.'),dog?'dog':'wheat')
  }
  if(!a.ids.includes(p.id)){a.ids.push(p.id);p.shoutTime=0;p.alleyOut=0}
  sendWorld(r,now,true)
 }
 function tally(r,a,won,now){
  if(!isContest(a))return
  a.end=now;a.won=won
  const dog=a.key==='fetch',s=watch(r),flavor=dog?'Отобрали у Пончика':'Обед у голубей'
  if(won){
   if(dog){s.befriend=true;s.fetch++}
   else s.bread++
   if(!s.wins.includes(a.key))s.wins.push(a.key)
   note(r,dog?'Пончик признал в стае чемпионов. Смотрите, он принёс латунную пуговицу!':'Голуби так ничего и не поняли. Всем по три сухаря!','award')
  }
  for(let id of a.ids){
   const p=r.list.get(id);if(!p)continue
   const b=p.stats.bag
   if(won){
    const item=dog?'button':'bread'
    b[item]=min(99,(b[item]||0)+(dog?1:3))
    if(!dog)b.bait=min(99,(b.bait||0)+2)
    medal(p,dog?'yard':'doves',43,flavor,7)
    if(a.team>=2&&a.ids.length>1)medal(p,dog?'fetcher':'lookout',45,dog?'Игра в одно касание':'Идеальное прикрытие',5)
    if(!a.mistakes)medal(p,dog?'neverDrop':'quiet',51,dog?'Сухая победа':'Тихий налёт',6)
    progress.give(p,32,flavor,dog?5:3)
    progress.meal(p,dog?19:29)
   }else{
    if(a.score>1){
      if(!dog)b.bread=(b.bread||0)+1
      progress.give(p,10,'Утешительный приз',1)
    }
   }
  }
  update(r)
 }
 function scare(r,p,seconds){
   const now=Date.now()
   for(let q of r.alley.foes)if(q.id!=='boss'&&(seconds>10||dist(q.p,p.p)<8)){
    set(q,'scared',now,seconds*1000)
    q.focus='';q.cool=q.free
   }
 }
 function call(r,p,now){
  const s=r.alley,a=s.crumbs
  if(isContest(a)&&a.ids.includes(p.id)){
   let d=dist2(p.p,patios.crumbs)
   if(d<1.22&&p.p[1]<4.23){say(p,'Позовите голубей с края площади, хотя бы в полутора метрах от центра.','wheat');return}
   if(now<(a.refresh||0)){say(p,'Голуби пока не реагируют.','bird');return}
   a.lure=now+1930;a.refresh=now+6480;a.guide=p.id;a.lurePos=p.p.slice()
   sendWorld(r,now,true)
   return
  }
  if(isContest(s.fetch)&&s.fetch.ids.includes(p.id)&&now>(s.fetch.refresh||0)){
   s.fetch.bait=p.p.slice();s.fetch.lure=now+1340;s.fetch.refresh=now+9950;s.fetch.friend=p.id
   return
  }
  if(blocked(r,p))return
  const close=s.foes.filter(q=>q.id!=='boss'&&dist(q.p,p.p)<7.535&&q.mode!=='scared')
  for(let q of close){q.shout=p.id;q.taunt=now+4600}
 }
 function peck(r,p,a,now){
   if(a.end||a.start>now||a.panic>now||now<(a.foodLock||0))return
   if(dist(p.p,crumbNow(a))>1.02){tell(p,'closer');return}
   if(a.lure>now&&a.guide===p.id){tell(p,'partner');return}
   a.foodLock=now+371
   // Apply a small input grace at either edge of a head-down interval.
   let ok=[0,-91,54].some(delay=>feeding(a,now+delay).ok)
   if(ok){
    if(a.lure>now&&a.guide&&a.guide!==p.id)a.team++
    ;(a.taken??=[]).push(crumbs.indexOf(crumbNow(a)))
    a.score++;a.last=now
    all(r,{t:'street',a:'morsel',id:p.id,point:p.p,qty:a.score})
    if(a.score>=6)tally(r,a,true,now)
   }else{
    a.mistakes++;a.panic=now+1950;a.last=a.panic
    all(r,{t:'street',a:'panic',id:p.id,point:p.p})
    if(a.mistakes>=3)tally(r,a,false,now)
   }
   sendWorld(r,now,true)
 }
 function hurl(r,p,a,m,now){
   if(a.held!==p.id||now-a.grabbed<88)return
   const yaw=Number.isFinite(m.yaw)?m.yaw:p.rot[0]
   const pitch=Number.isFinite(m.pitch)?clamp(m.pitch,-1.4,1.4):p.rot[1]
   const power=Number.isFinite(m.hold)?clamp(m.hold,0,1):.48
   a.ball.v=throwVelocity(yaw,pitch,power)
   a.held='';a.passer=a.thrower=p.id;a.thrown=now;a.bounces=0
   a.lock=now+155
   all(r,{t:'street',a:'hurl',point:p.p,id:p.id})
   sendWorld(r,now,true)
 }
 function playDog(r,a,q,d,dt,now){
   const b=a.ball
   let before=q.p.slice(),start=now<a.restart
   if(start){
    let dest=[9.061,3.2,35.911]
    step(q.p,dest,5.22,dt);q.yaw=0;q.mode='play';q.focus=''
    q.speed=dist(before,q.p)/dt;return
   }
   function whistle(scored){
    const success=scored==='goal'
    if(success)a.score++
    else a.mistakes++
    all(r,{t:'street',a:scored,id:a.held||a.thrower,point:b.p})
    a.goal=(a.goal+3)%treats.length
    if(a.mistakes>=3||a.score>=5){tally(r,a,a.score>=5,now);return}
    if(success){a.shield=now+1135;return}
    a.restart=now+1880;a.held='';a.passer=a.thrower='';a.shield=now+3610;a.bounces=0
    a.ball={p:patios.fetch.slice(),v:[0,0,0]};a.lock=now+1000
   }
   if(a.held){
    let p=r.list.get(a.held)
    if(!p||!insideYard(p.p,.196)||p.p[1]>5.968){whistle('outside');return}
    const theta=p.rot[0]
    b.p=[p.p[0]-.162*sin(theta),p.p[1]+.195,p.p[2]-.162*cos(theta)]
    if(now-a.grabbed>4270){whistle('timeout');return}
   }else{
    let n=Math.ceil(dt*80)
    for(let i=0;i<n;i++)if(ballStep(b,dt/n))a.bounces++
    if(now>a.lock)for(let id of a.ids){
      let p=r.list.get(id)
      if(!p||!inside(p.p,'fetch')||id===a.passer&&now-a.thrown<610)continue
      if(dist(p.p,b.p)<.902){
       if(a.passer&&id!==a.passer&&now-a.thrown<2990){a.team++;a.shield=now+1280;all(r,{t:'street',a:'dogPass',id,point:p.p})}
       a.held=id;a.grabbed=now;b.v=[0,0,0]
       break
      }
    }
   }
   if(!a.held&&a.thrower&&now-a.thrown>97&&now-a.thrown<4754&&dist2(b.p,treats[a.goal])<1.382&&b.p[1]<5.214){
     whistle('goal');a.thrower=''
     if(a.end)return
   }
   const target=a.lure>now?a.bait:b.p
   let aim=[target[0],3.203,target[2]]
   let distance=dist2(q.p,aim)
   let waiting=now<a.start+1380||now<a.shield
   let desired=face(q.p,aim)
   const dif=atan2(sin(desired-q.yaw),cos(desired-q.yaw))
   q.yaw+=clamp(dif,-dt*4.099,dt*4.099)
   const speed=(2.26+a.score*.208)*(a.held?1:.875)*clamp(1.52-abs(dif)*.664,.094,1)
   let move=waiting?.003:min(distance,speed*dt)
   q.p[0]+=sin(q.yaw)*move;q.p[2]+=cos(q.yaw)*move;q.p[1]=3.203
   if(distance<1.288&&target[1]>3.95&&target[1]<5.276&&!waiting){
      if(now>(q.launch||0)+1670)q.launch=now
   }
   if(q.launch&&now-q.launch<616)q.p[1]+=.831*sin(PI*(now-q.launch)/616)
   q.mode='play';q.focus='';q.speed=dist2(q.p,before)/dt
   if(distance<.537&&!waiting&&a.lure<now&&b.p[1]<q.p[1]+.886&&now>=a.lock)whistle('caught')
 }
 function chase(r,s,d,q,dt,now){
   const cat=d.type==='cat',dog=d.type==='dog',bird=d.type==='crow',home=[d.x,d.y,d.z]
   const friendly=q.id==='boss'||dog&&r.s.alley.befriend||cat&&r.s.alley.truce||bird&&r.s.alley.rooks
   let target=q.focus&&r.list.get(q.focus),before=q.p.slice(),t=now*.001
   const range=dog?6.415:cat?3.827:5.34
   const eligibleTarget=(p,keep=false)=>eligible(r,p)&&!active(r,p)&&now>(p.safeStreet||0)&&dist2(p.p,home)<range+(keep?1.1:0)&&p.p[1]>d.y-(bird?2.9:.85)&&p.p[1]<d.y+(dog?1.89:cat?1.583:6.482)+(keep?.975:0)
   if(friendly||!eligibleTarget(target,true)){
      q.focus='';target=null
      if(['prowl','sprint','charge','dive'].includes(q.mode))set(q,'idle',now)
   }
   if(q.taunt>now&&eligibleTarget(r.list.get(q.shout))){
     target=r.list.get(q.shout)
     if(!friendly&&q.mode!=='scared'&&now>=q.cool){
       if(q.focus!==q.shout)set(q,'prowl',now)
       q.focus=q.shout
     }
   }
   if(!q.focus&&!friendly&&now>=q.cool&&q.mode==='idle'){
     let least=14
     for(let p of r.list.values()){
       if(!eligibleTarget(p))continue
       let delta=dist(p.p,q.p)
       if(delta<least){target=p;least=delta}
     }
     if(target){
       q.focus=target.id
       set(q,'prowl',now)
       tell(target,'watch',{name:d.name,who:d.id,mode:d.type})
     }
   }
   const pos=q.p
   if(q.mode==='scared'||q.mode==='nap'||q.mode==='bait'){
     if(q.free<=now)set(q,'idle',now)
     else if(q.mode!=='bait'){
      let focus=bird?[home[0],home[1]+3.417,home[2]]:home
      q.yaw=face(pos,focus);step(pos,focus,4.065,dt)
     }else if(q.lure){q.yaw=face(pos,q.lure);step(pos,q.lure,4,dt)}
   }else if(!q.focus||!target){
     let idle=animalIdle(d,t)
     if(dist2(q.p,idle)>.081)q.yaw=face(q.p,idle)
     if(q.id==='boss'){
      let nearest=null,level=36
      for(let p of r.list.values()){
       let d=dist(p.p,q.p)
       if(d<level){level=d;nearest=p}
      }
      q.yaw=level<4.16?face(q.p,nearest.p):d.yaw
     }
     step(q.p,idle,bird?3.11:1.131,dt)
   }else{
     let p=target.p
     const d2=dist2(pos,p)
     if(!['charge','dive'].includes(q.mode)){
      let goal=[clamp(p[0],d.x-d.rad,d.x+d.rad),d.y,clamp(p[2],d.z-d.rad,d.z+d.rad)]
      if(dog){goal[0]=clamp(p[0],3.576,13.299);goal[2]=clamp(p[2],35.36,44.681)}
      if(cat&&d.i===1){goal[0]=clamp(p[0],65.657,69.425);goal[2]=clamp(p[2],33.451,38.811)}
      if(cat&&d.i===2){goal[0]=clamp(p[0],-21.263,-16.22);goal[2]=clamp(p[2],8.28,11.847)}
      if(bird)goal[1]=max(d.y+1.331,p[1]+.715)
      q.yaw=face(pos,p)
      let ms=now-q.time
      step(pos,goal,ms<620?.49:dog?3.453:cat?2.93:5.41,dt)
      if((d2<(bird?3.475:dog?1.949:1.723)||dist(pos,goal)<.098&&d2<2.411)&&ms>667){
        set(q,'charge',now,bird?527:dog?533:654)
        q.to=[p[0],bird?p[1]:d.y,p[2]];q.from=pos.slice()
      }
      if(ms>6474){q.focus='';q.cool=now+3400;set(q,'idle',now)}
     }else if(q.mode==='charge'){
      if(now>=q.free){if(!bird)q.to=q.to.map((n,i)=>clamp(n,q.from[i]-.91,q.from[i]+.91));set(q,'dive',now,bird?491:dog?493:472)}
     }else if(q.mode==='dive'){
      const u=clamp((now-q.time)/(q.free-q.time),0,1)
      for(let i=0;i<3;i++)pos[i]=path(q.from[i],q.to[i],u)
      pos[1]+=(bird?.274:dog?.853:.797)*sin(u*PI)
      if(u>.33&&dist2(pos,p)<(bird?.746:.69)&&p[1]<pos[1]+(dog?.82:.604)&&p[1]>pos[1]-1.036){
       target.safeStreet=now+6771+progress.skill(target,'guard')*1730
       target.stats.food=max(0,target.stats.food-(cat?7:5))
       act(r,target,'caught',q.id,{name:d.name,yaw:q.yaw,kind:d.type});progress.sync(target)
       if(bird&&target.stats.bag.foil){target.stats.bag.foil--;progress.sync(target);say(target,'Ворона утащила кусочек фольги!','bird')}
       q.cool=now+4367;q.focus='';set(q,'nap',now,2302)
      }else if(u>=1){
       if(partnerDistracts(q,target,now))medal(target,'tease',32,'За хвост не ухватишь',4)
       progress.give(target,12,'Уклонение',1,'dodge:'+d.id)
       q.focus='';q.cool=now+2732;set(q,'idle',now)
      }
     }
   }
   if(!bird&&q.mode!=='dive')q.p[1]=d.y
   q.speed=dist(before,q.p)/dt
 }
 function partnerDistracts(q,p,now){return q.shout===p.id&&q.taunt>now}
 function foil(r,p,now){
   let s=r.alley,q=s.foes.find(f=>f.id==='kark')
   if(!q||dist(p.p,patios.foilNest)>2.5)return
   if(r.s.alley?.rooks||['scared','bait','nap'].includes(q.mode)){
      if(p.search>now){say(p,'Клара ещё не успела пополнить тайник.','bird');return}
      const b=p.stats.bag
      b.foil=min(99,(b.foil||0)+2);b.stamp=min(99,(b.stamp||0)+1)
      p.search=now+28000
      watch(r).shiny++
      progress.give(p,21,'Тайник Клары',2)
      if(q.shout&&q.shout!==p.id&&q.taunt>now-2000)medal(p,'snatch',49,'Добыча под носом',6)
      act(r,p,'use','foilNest');update(r);return
   }
   if(q.focus&&q.focus!==p.id&&dist(q.p,patios.foilNest)>1.688){
     set(q,'bait',now,3605)
     q.lure=q.p.slice();q.focus=''
     return foil(r,p,now)
   }
   const b=p.stats.bag
   if(b.bread){
    b.bread--;progress.sync(p)
    q.focus='';set(q,'bait',now,6216);q.lure=[-19.47,3.212,-24.123]
    say(p,'Клара занялась сухариком. Успейте забрать блестяшки!','sparkles');return
   }
   say(p,'Пусть друг уведёт Клару криком F. Ещё можно принести сухарь или отпугнуть её голосом аратинги.','bird')
 }
 function packet(r,p,m){
   if(r.s.zone!==1)return
   const now=Date.now(),s=newState(r)
   const key=active(r,p)
   if(m.t==='action'&&m.a==='call'&&now>(p.shoutTime||0)){p.shoutTime=now+1080;call(r,p,now)}
   if(m.t==='skill'&&p.bird===1&&now>=p.cool&&!key&&!blocked(r,p))scare(r,p,16)
   if(m.t==='street'){
     if(m.a==='quit'){quit(r,p.id);sendWorld(r,now,true);return true}
     if(m.a==='join'&&['crumbs','fetch'].includes(m.key)){contest(r,p,m.key);return true}
     if(!key)return true
     if(m.a==='bite'&&key==='crumbs'){peck(r,p,s[key],now);return true}
     if(m.a==='hurl'&&key==='fetch'){hurl(r,p,s.fetch,m,now);return true}
     return true
   }
   if(key&&['skill','use','launch','ring'].includes(m.t))return true
 }
 function interact(r,p,m){
  if(r.s.zone!==1)return
  if(m.id==='crumbs'||m.id==='fetch'){
    contest(r,p,m.id);return true
  }
  if(m.id==='foilNest'){foil(r,p,Date.now());return true}
 }
 function tick(r,now){
  if(r.s.zone!==1)return
  const s=newState(r),dt=clamp((now-s.time)*.001,.003,.166);s.time=now
  for(let key of ['crumbs','fetch']){
   const a=s[key];if(!a)continue
   if(a.end){if(now>a.end+3750)s[key]=null;continue}
   if(now>a.until){tally(r,a,false,now);continue}
   for(let id of [...a.ids]){
    const p=r.list.get(id)
    if(!p){quit(r,id);continue}
    if(!inside(p.p,key)){
      if(!p.alleyOut)p.alleyOut=now
      else if(now-p.alleyOut>2605){quit(r,id);tell(p,'gone')}
    }else p.alleyOut=0
   }
  }
  for(let [i,q]of s.foes.entries()){
   if(q.id==='ponchik'&&isContest(s.fetch)){playDog(r,s.fetch,q,district[i],dt,now);continue}
   if(q.mode==='play')set(q,'idle',now)
   chase(r,s,district[i],q,dt,now)
  }
  sendWorld(r,now)
 }
 return {join,leave,zone,packet,interact,tick,scare,quit,busy:(r,p)=>!!active(r,p)}
}
