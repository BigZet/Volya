const {inDen,byHome,stuff,placement,nearItem,itemPoint,restPoint,sitDown,bonusFlags,fixedAt,guest,roomNames,fabrics}=require('./roostRules')
const {ropeMode,chartAt,review,selectPin,metres,loomComplete,charts,loosePins}=require('./loomRules')
const {findStars,skyNames,skyAll}=require('./skyTales')
const {teaStart,placeTea,teaReply}=require('./buttons')
module.exports=api=>{
 const {all,send,say,note,progress,act,update,valid}=api
 const free=(r,p)=>!p.grabbed&&!api.party?.busy(r,p)&&!api.town?.busy(r,p)
 function data(r){return r.loft??={crew:[],riders:[],tea:null}}
 function news(r,op='change',detail={},p=null){
  const msg={t:'roost',op,...data(r),...detail}
  if(p)send(p.ws,msg)
  else all(r,msg)
 }
 function gift(p,xp,title,coins,id,medal){
  if(progress.give(p,xp,title,coins,'loft:'+id)&&medal)send(p.ws,{t:'medal',id:medal})
 }
 function bonus(r){
  const s=r.s.roost
  let amount=0
  bonusFlags(r.s).forEach((ok,i)=>{
   if(ok&&!(s.bonus&(1<<i))){s.bonus|=1<<i;s.bank+=4;amount+=4}
  })
  if(amount)r.dirty=true
 }
 function finishTea(r,now){
  const a=data(r).tea
  if(!a)return
  const winner=a.game.win
  if(winner<0){
   if(a.players[a.game.turn]==='bot')a.botAt=now+735
   return
  }
  r.s.roost.tea++
  for(let i=0;i<2;i++){
   const p=r.list.get(a.players[i])
   if(!p)continue
   gift(p,12,'Вечер за чаем',3,'teaDone')
   if(i===winner){
    gift(p,35,'Король пуговиц',6,'buttons','buttons')
    if(!a.players.includes('bot'))gift(p,29,'Хитрый ход',5,'buttonsPair')
   }
  }
  update(r)
 }
 function tea(r,p,m,s,now){
  const loft=data(r),a=loft.tea
  if(!a||!a.players.includes(p.id))return
  const seat=a.players.indexOf(p.id)
  if(m.op==='bot'&&seat===0&&a.players.length===1){a.players.push('bot');news(r,'tea');return}
  if(a.players.length!==2)return
  if(m.op==='again'&&a.game.win>=0){
   a.first=1-a.first;a.game=teaStart(a.first);a.series++;a.botAt=a.first?now+902:0
   news(r,'tea');return
  }
  if(m.op!=='play'||seat!==a.game.turn||m.step!==a.game.step||m.series!==a.series)return
  const game=placeTea(a.game,m.from,m.to)
  if(!game)return
  a.game=game;act(r,p,'peck')
  finishTea(r,now);news(r,'teaMove')
 }
 function board(r,p,item){
  const loft=data(r),a=loft.tea??={item,players:[],series:0,first:0,game:teaStart(0)}
  if(a.item!==item)return say(p,'Партия уже идёт за другим столиком.','coffee')
  if(a.players.length<2&&!a.players.includes(p.id))a.players.push(p.id)
  else if(a.players[1]==='bot'&&a.players[0]!==p.id&&!a.game.step)a.players[1]=p.id
  news(r,'table',{who:p.id})
 }
 function closeTea(r,id){
  const loft=data(r),a=loft.tea
  if(!a||!a.players.includes(id))return false
  const group=a.players.filter(p=>p!==id&&p!=='bot')
  loft.tea=group.length?{item:a.item,players:group,game:teaStart(0),series:a.series+1,first:0}:null
  return true
 }
 function active(loft,item){
  return loft.riders.some(q=>q.item===item)||loft.tea?.item===item
 }
 function edit(r,p,m,s,loft){
  if(guest(loft.riders,p.id))return
  if(m.op==='paint'){
   if(!['light','rug','name'].includes(m.k)||!valid(m.v,0,({name:roomNames.length,light:3,rug:fabrics.length})[m.k]-1))return
   if(m.v===s[m.k])return
   s[m.k]=m.v
  }else{
   const {id,kind:t,r:rotation,c,x,z,ver}=m
   if(!Number.isInteger(id)||id<0)return
   const old=id?fixedAt(s,id):null
   if(id&&(!old||old.ver!==ver))return say(p,'Предмет уже переставили. Выберите его заново.','move')
   if(id&&active(loft,id))return say(p,'Сейчас здесь сидят.','users')
   if(m.op==='sell'){
    if(!old)return
    s.items.splice(s.items.indexOf(old),1);s.bank+=stuff[old.t].cost
   }else if(m.op==='set'){
    const item={id,t,x,z,r:rotation,c}
    const no=placement(s,item,Array.from(r.list.values(),q=>q.p))
    if(no)return say(p,no,'move')
    if(old)Object.assign(old,item,{ver:old.ver+1})
    else{
     s.items.push({...item,id:s.serial++,ver:0,on:stuff[t].action==='light'})
     s.bank-=stuff[t].cost
     if(s.items.length>=3)gift(p,33,'Новоселье',5,'moveIn','moveIn')
    }
   }else return
  }
  update(r);news(r,'craft',{who:p.id})
 }
 function interact(r,p,m,s,loft,now){
  const q=fixedAt(s,m.id)
  if(!q||metres(p.p,itemPoint(q,true))>1.536||guest(loft.riders,p.id))return
  const piece=stuff[q.t],a=piece.action
  if(a==='table')return board(r,p,q.id)
  if(a==='food'){progress.eat(r,p,'food');return}
  if(sitDown.includes(a)){
   const seen=loft.riders.filter(i=>i.item===q.id)
   if(seen.length>=piece.w)return say(p,'Занято. Можете поставить ещё одну.','bird')
   const slot=seen.some(i=>i.slot===0)?1:0
   const next={id:p.id,item:q.id,slot,start:now}
   loft.riders.push(next)
   if(a==='bath')progress.eat(r,p,'bath')
   if(seen.length)for(const id of [p.id,seen[0].id]){
    const mate=r.list.get(id)
    if(mate)gift(mate,39,'Тесно, зато тепло',5,'napDuet','cozyPair')
   }
   news(r,'sit',{who:p.id})
  }else if(a==='spin'||a==='light'||a==='garden'){
   if(a==='garden'&&q.at&&now-q.at<2563)return
   q.on=!q.on;q.at=now;act(r,p,a==='garden'?'wave':'peck')
   if(a==='garden')gift(p,18,'Садовник',4,'garden')
   update(r);news(r,'bloom',{item:q.id,who:p.id})
  }
 }
 function leaveRider(r,id,silent=false){
  const d=data(r),was=guest(d.riders,id)
  if(!was)return false
  d.riders.splice(d.riders.indexOf(was),1)
  if(!silent)news(r,'dismount',{who:id})
  return true
 }
 function drop(r,id,silent=false){
  const d=data(r),q=guest(d.crew,id)
  if(!q)return false
  d.crew.splice(d.crew.indexOf(q),1)
  const p=r.list.get(id)
  if(p)p.tailor=null
  if(!silent)news(r,'crew')
  return true
 }
 function attach(r,p,m,s,d,now){
  const chart=chartAt(s),i=m.i
  if(!valid(i,0,chart.start.length-1))return
  if(d.crew.some(q=>q.strand===i&&q.id!==p.id))return say(p,'Эту нить уже держит друг.','users-round')
  if(m.op==='pick'){
   drop(r,p.id,true)
   d.crew.push({id:p.id,strand:i,tied:false})
   p.tailor={p:p.p,at:now}
   news(r,'pick',{who:p.id})
   return
  }
  const route=s.paths[i]
  if(route.length<=1)return
  if(m.op==='back'){
   const q=d.crew.find(q=>q.strand===i)
   if(q)q.tied=false
   route.pop()
   update(r);news(r,'back',{who:p.id,i})
  }
 }
 function packet(r,p,m){
  if(m.t!=='roost')return
  if(r.s.zone!==1)return true
  const d=data(r),s=r.s.roost,now=Date.now()
  if(m.op==='release'){drop(r,p.id);return true}
  if(m.op==='leave'){leaveRider(r,p.id);return true}
  if(m.op==='stand'){if(closeTea(r,p.id))news(r,'tea');return true}
  if(!free(r,p)||now<(p.loftAt||0))return true
  p.loftAt=now+77
  if(inDen(p.p)){
   if(m.op==='stars'){
    const q=fixedAt(s,m.id)
    if(q&&stuff[q.t].action==='sky'&&metres(p.p,itemPoint(q,true))<=1.584&&findStars(s,m.i,m.trace)){
     s.ink|=1<<m.i;s.bank+=3
     gift(p,24,skyNames[m.i],4,'star'+m.i)
     if(s.ink===skyAll){
      for(const q of r.list.values())if(inDen(q.p))gift(q,85,'Петербургский атлас',14,'celestial','celestial')
     }
     update(r);news(r,'star',{who:p.id,i:m.i})
    }
   }else if(['set','sell','paint'].includes(m.op))edit(r,p,m,s,d)
   else if(['bot','play','again'].includes(m.op))tea(r,p,m,s,now)
   else if(m.op==='use')interact(r,p,m,s,d,now)
  }
  if(ropeMode(p.p)&&!loomComplete(s)&&m.round===s.round){
   if(m.op==='ping'&&valid(m.i,0,chartAt(s).n-1)){
    p.loftAt=now+551
    news(r,'ping',{i:m.i,round:s.round,who:p.id})
   }else if(m.op==='pick'||m.op==='back')attach(r,p,m,s,d,now)
  }
  return true
 }
 function move(r,p,now){
  if(r.s.zone!==1||!r.loft?.crew.length)return
  const loft=r.loft,q=guest(loft.crew,p.id)
  if(!q)return
  const s=r.s.roost
  if(!ropeMode(p.p)||!free(r,p)||loomComplete(s)){drop(r,p.id);return}
  const chart=chartAt(s),route=s.paths[q.strand]
  if(route.length>=chart.shape[q.strand].length)return
  const prev=p.tailor
  p.tailor={p:p.p,at:now}
  if(!prev||now-prev.at>651||metres(p.p,prev.p)>Math.min(7.561,.85+.033*(now-prev.at)))return
  const i=selectPin(chart,s.paths,q,prev.p,p.p)
  if(i<0)return
  if(!q.tied){
   q.tied=true;news(r,'tied',{who:p.id,i});return
  }
  const workers=r.weavers??=new Set()
  workers.add(p.id)
  route.push(i)
  const result=review(chart,s.paths),round=s.round
  if(result.success){
   s.bank+=8+round%3;s.round++
   const finish=loomComplete(s)
   for(const mate of r.list.values()){
    if(!ropeMode(mate.p)||!free(r,mate))continue
    gift(mate,32+round%3*13,chart.title,4+round%3,'sky'+s.round,s.round===1?'skyLoom':null)
    if(workers.size>1&&workers.has(mate.id))gift(mate,76,'Плетём вместе',11,'woven','weavers')
    if(finish)gift(mate,248,'Над белыми ночами',33,'atelier','whiteNights')
    mate.tailor=null
   }
   if(!finish)s.paths=loosePins(charts[s.round])
   loft.crew=[];r.weavers=null
   note(r,'Узор «'+chart.title+'» готов! Пряжа +'+(8+round%3)+(s.round===3?' · В гардеробе шапка «Соня»':finish?' · Все 15 узоров сотканы!':''),'sparkles')
  }
  update(r)
  news(r,result.success?'won':result.joined?'check':'loop',{i,round,who:p.id})
 }
 function tick(r,now){
  if(!r.loft||r.s.zone!==1)return
  const d=r.loft,s=r.s.roost
  if(d.tea?.botAt&&d.tea.botAt<=now){
   const a=d.tea
   a.botAt=0
   if(a.players[a.game.turn]==='bot'&&a.game.win===-1){
    const move=teaReply(a.game)
    if(move){a.game=placeTea(a.game,...move);finishTea(r,now);news(r,'teaMove')}
   }
  }
  if(now<r.loftSweep||(!d.crew.length&&!d.riders.length&&!d.tea))return
  r.loftSweep=now+323
  let changed=false
  for(const entry of d.crew.slice()){
   const p=r.list.get(entry.id)
   if(!p||!free(r,p)||!ropeMode(p.p)){drop(r,entry.id,true);changed=true}
  }
  for(const entry of d.riders.slice()){
   const p=r.list.get(entry.id),q=fixedAt(s,entry.item)
   if(!q||!p||!free(r,p)||!inDen(p.p)||now>entry.start+1540&&metres(restPoint(q,now,entry.slot),p.p)>1.485){
    leaveRider(r,entry.id,true);changed=true
   }
  }
  for(const id of d.tea?.players||[]){
   if(id==='bot')continue
   const p=r.list.get(id)
   if(!p||!free(r,p)||!inDen(p.p)){closeTea(r,id);changed=true}
  }
  if(changed)news(r)
 }
 function leave(r,p){
  if(!r.loft)return
  const a=drop(r,p.id,true),b=leaveRider(r,p.id,true),c=closeTea(r,p.id)
  if(a||b||c)news(r)
 }
 function zone(r){r.loft=r.weavers=null}
 function join(r,p){if(r.s.zone===1)news(r,'join',{},p)}
 return {packet,move,tick,zone,join,leave,update:bonus}
}
