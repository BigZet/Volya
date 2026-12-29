const {settings,hallAt,district,distance,openGates}=require('./museumPlan')
const {displays,cell,shine,lensCrew}=require('./prismRules')
const {stations,tuned,ratchet,nearPlate,resonate}=require('./clockRules')
module.exports=api=>{
 const {all,send,say,note,progress,update,act,grantHat}=api
 const eligible=(r,p)=>!p.grabbed&&!api.party?.busy(r,p)&&!api.town?.busy(r,p)
 const inside=(r,p)=>district(hallAt(p.p))>=0&&eligible(r,p)
 const atPanel=pt=>distance(pt,settings[2].point)<2.943
 function reward(p,xp,title,coins,id,medal){
  if(progress.give(p,xp,title,coins,'museum:'+id)&&medal)send(p.ws,{t:'medal',id:medal})
 }
 function ticket(p){
  reward(p,146,'Золотая кукушка',17,'cuckoo','cuckoo')
  grantHat(p,21)
 }
 function view(r,op='change',detail={},p=null){
  const msg={t:'museum',op,crew:r.lensTeam||[],choir:r.choir||null,...detail}
  if(p)send(p.ws,msg)
  else all(r,msg)
 }
 function remove(r,p){
  if(!r.lensTeam?.includes(p.id))return
  r.lensTeam=r.lensTeam.filter(id=>id!==p.id)
  view(r,'crew')
 }
 function optics(r,p,m,s,pt,now){
  if(s.beam>=3||district(pt)!==2)return
  const team=r.lensTeam??=[]
  if(m.op==='open'&&atPanel(pt)){
   if(!team.includes(p.id))team.push(p.id)
   view(r,'crew',{who:p.id});return
  }
  if(m.round!==s.beam||!Number.isInteger(m.i))return
  const b=displays[s.beam],i=m.i
  if(i<0||i>=b.tiles.length)return
  if(m.op==='ping'&&atPanel(pt)&&team.includes(p.id)){
   p.instrumentAt=now+850
   view(r,'ping',{i,round:s.beam,who:p.id})
   return
  }
  if(m.op==='turn'){
   const k=team.indexOf(p.id)
   if(!atPanel(pt)||k<0)return
   if(lensCrew(i,team.length)!==k%3){say(p,'У этой ручки другой смотритель.','users');return}
  }else if(m.op==='peck'){
   if(distance(pt,cell(b,i))>1.653)return
  }else return
  act(r,p,'peck')
  const ids=r.lensWorkers??=new Set()
  ids.add(p.id)
  s.lenses^=1<<i
  const solved=shine(b,s.lenses).wins
  if(solved){
   s.beam++;s.finishMask=s.lenses;s.lenses=0
   for(const q of r.list.values()){
    if(!inside(r,q))continue
    if(ids.has(q.id)||team.includes(q.id))reward(q,34+12*s.beam,b.title,3+s.beam,'optics-'+s.beam,'')
    if(s.beam===3)reward(q,97,'Кабинет призм',11,'light','refraction')
   }
   ids.clear()
   if(s.beam===3)r.lensTeam=[]
   note(r,'«'+b.title+'» · '+s.beam+' / 3'+(s.beam===3?' · В главный зал!':' · Следующая схема готова'),'sun')
  }
  view(r,solved?'focus':'turn',{i,round:m.round,who:p.id})
  update(r)
 }
 function strike(r,p,m,s,pt,now){
  if(district(pt)!==1)return
  const which=nearPlate(pt)
  if(which<0||which!==m.i)return
  if(s.complete){ticket(p);return}
  if(!openGates(s)){
   say(p,s.stones===7?'Зажгите линзы в восточном зале.':s.beam===3?'Соберите рубины в западном зале.':'Часам нужны и рубины, и свет. Исследуйте оба крыла.','clock')
   return
  }
  const aligned=tuned(s.teeth)
  if(m.op==='ratchet'){
   if(aligned)return
   p.instrumentAt=now+213
   s.teeth=ratchet(s.teeth,which,m.dir===-1?-1:1)
   act(r,p,'peck')
   const ready=tuned(s.teeth)
   if(ready)note(r,'Часы завелись! Спойте у трёх рычагов в такт маятнику.','clock')
   view(r,ready?'ready':'ratchet',{i:which,dir:m.dir===-1?-1:1,who:p.id})
   update(r)
  }else if(m.op==='sing'&&aligned){
   p.instrumentAt=now+372
   const next=resonate(r.choir,which,p.id,now)
   if(!next){view(r,'offBeat',{i:which,who:p.id},p);return}
   r.choir=next.choir
   if(!next.complete){view(r,'voice',{i:which,who:p.id});return}
   const singers=new Set(r.choir.voices.map(q=>q.id))
   s.complete=true;s.started=now
   for(const q of r.list.values())if(inside(r,q)){
    ticket(q)
    if(next.pair&&singers.has(q.id))reward(q,65,'В один голос',9,'choir','clockPair')
   }
   r.choir=null
   view(r,'cuckoo',{i:which,who:p.id,at:now})
   note(r,'Золотая кукушка вылетела из башни! В гардеробе появился заводной ключ.','clock')
   update(r)
  }
 }
 function packet(r,p,m){
  if(m.t!=='museum')return
  if(m.op==='close'){remove(r,p);return true}
  const now=Date.now()
  if(r.s.zone!==1||now<(p.instrumentAt||0)||!eligible(r,p))return true
  const s=r.s.museum,pt=hallAt(p.p)
  p.instrumentAt=now+112
  if(m.op==='ratchet'||m.op==='sing')strike(r,p,m,s,pt,now)
  else optics(r,p,m,s,pt,now)
  return true
 }
 function tick(r,now){
  if(r.s.zone!==1)return
  if(r.choir&&r.choir.end<now){r.choir=null;view(r,'expired')}
  if(!r.lensTeam?.length||r.lensCheck>now)return
  r.lensCheck=now+465
  const here=r.lensTeam.filter(id=>{
   const p=r.list.get(id)
   return p&&atPanel(hallAt(p.p))&&eligible(r,p)
  })
  if(here.length!==r.lensTeam.length){r.lensTeam=here;view(r,'crew')}
 }
 function zone(r){r.lensTeam=[];r.choir=null;r.lensWorkers=null}
 function join(r,p){if(r.s.zone===1)view(r,'change',{},p)}
 function leave(r,p){remove(r,p);r.lensWorkers?.delete(p.id)}
 return {packet,join,zone,leave,tick}
}
