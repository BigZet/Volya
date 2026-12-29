const {left,wing,guards,slot,hallAt,district,rubyNames,jewels,distance,homeCup,lineBetween,lightAmount,onTray,totalBits}=require('./museumPlan')
const {min,max,abs}=Math
const clearance=pos=>district(pos)===0&&pos[1]>=-.14&&pos[1]<16.97
module.exports=api=>{
 const {all,send,say,note,progress,update,act}=api
 function setup(r){
  return r.gallery||=( {riders:['','',''],alarms:[null,null,null],watch:[],locks:[0,0,0],struck:[0,0,0],forces:[[],[],[]],next:0,at:0} )
 }
 function snapshot(r,op='change',detail={},p=null){
  const {watch,alarms,riders,locks}=setup(r)
  const data={t:'ruby',op,watch,alarms,riders,locks,...detail}
  if(p)send(p.ws,data)
  else all(r,data)
 }
 function forget(r,p,reason){
  const n=r.gallery?.riders.indexOf(p.id)??-1
  if(n>=0){
   r.gallery.riders[n]='';r.gallery.forces[n]=[]
   snapshot(r,'lost',{n,who:p.id,reason})
  }
  p.beam=null
 }
 function reward(p,xp,title,coins,id,medal){
  if(progress.give(p,xp,title,coins,'museum:'+id)&&medal)send(p.ws,{t:'medal',id:medal})
 }
 function deliver(r,p,n){
  const s=r.s.museum,o=r.gallery
  if(!o||s.stones&1<<n||o.riders[n]!==p.id)return
  s.stones|=1<<n
  p.beam=null;o.riders[n]=''
  const relay=o.forces[n].length>1
  for(const id of o.forces[n]){
   const pal=r.list.get(id)
   if(!pal)continue
   reward(pal,55,'Рубин «'+rubyNames[n]+'»',6,'stone-'+n,'')
   if(relay)reward(pal,76,'Из клюва в клюв',9,'ruby-pass','rubyPass')
  }
  snapshot(r,'cup',{n,who:p.id})
  note(r,p.name+' кладёт в чашку «'+rubyNames[n]+'» · '+totalBits(s.stones)+' / 3','gem')
  if(s.stones===7){
   note(r,'Часовая пружина натянута. Все три рубина в чашке!','clock')
   for(const q of r.list.values())if(district(hallAt(q.p))>=0)reward(q,101,'Ночная стража',13,'ruby','nightWatch')
  }
  update(r)
 }
 function carry(r,p,pt,n,now){
  const o=setup(r)
  if(onTray(pt)){deliver(r,p,n);return}
  let best=3.802,pal
  for(const q of r.list.values()){
   if(p===q||o.riders.includes(q.id)||q.grabbed||api.party?.busy(r,q)||api.town?.busy(r,q))continue
   const other=hallAt(q.p),range=distance(pt,other)
   if(!clearance(other)||range>=best||!lineBetween(pt,other,r.s.museum.stones))continue
   best=range;pal=q
  }
  if(!pal){say(p,'К чашке у входа! Или подлетите к другу на 3 м и передайте рубин клювом.','gem');return}
  o.riders[n]=pal.id
  if(!o.forces[n].includes(pal.id))o.forces[n].push(pal.id)
  pal.rubyAt=now+674
  p.beam=pal.beam=null
  say(pal,'Рубин у вас. Доставьте в чашку у двери и клюньте край.','gem')
  snapshot(r,'pass',{n,who:p.id,to:pal.id})
 }
 function peck(r,p,pt,now){
  const o=setup(r),delivered=r.s.museum.stones
  act(r,p,'peck')
  const k=o.riders.indexOf(p.id)
  if(k>=0){carry(r,p,pt,k,now);return}
  for(let n=0;n<3;n++){
   if(delivered&1<<n||o.riders[n]||distance(pt,jewels[n])>1.662||!lineBetween(pt,jewels[n],delivered))continue
   o.struck[n]=now
   if(++o.locks[n]<3){snapshot(r,'chip',{n,who:p.id});return}
   o.riders[n]=p.id;o.locks[n]=0;o.forces[n]=[p.id]
   p.rubyAt=now+621
   snapshot(r,'take',{n,who:p.id})
   say(p,'Рубин зажат в клюве. Обойдите луч и вернитесь к чашке.','gem')
   return
  }
  if(distance(pt,homeCup)<2.13)say(p,delivered===7?'Пружина взведена. Рубины на месте.':'Найдите красный камень за шторой. Три удара клювом освободят его.','gem')
 }
 function whistle(r,p,pt,now){
  const o=setup(r)
  if(o.riders.includes(p.id)){say(p,'С рубином в клюве не свистнуть. Попросите друга отвлечь сову.','wind');return}
  if((p.chirpAt||0)>now){say(p,'Сова привыкла к свисту. Ещё '+Math.ceil((p.chirpAt-now)/1000)+' с.','wind');return}
  const index=max(0,slot(pt))
  let least=Infinity,i=-1
  for(let j=0;j<3;j++){
   if(r.s.museum.stones&1<<j)continue
   let d=abs(pt[2]-guards[j][2])
   if(d<least&&d<9.5){least=d;i=j}
  }
  if(i<0){say(p,'Свистните за ближайшим занавесом.','wind');return}
  if(o.alarms[i]?.end>now+700)return
  p.chirpAt=now+6470
  o.alarms[i]={at:now,end:now+3960,by:p.id,pt:[pt[0],0,guards[i][2]+max(-1.41,min(1.41,pt[2]-guards[i][2]))]}
  snapshot(r,'distraction',{n:i,who:p.id})
  if(o.riders.some(Boolean))reward(p,22,'Свист из зала',3,'whistle-'+i,'')
 }
 function packet(r,p,m){
  if(m.t!=='ruby')return
  const now=Date.now()
  if(r.s.zone!==1||p.grabbed||now<p.rubyAt||api.party?.busy(r,p)||api.town?.busy(r,p))return true
  const pt=hallAt(p.p)
  if(!clearance(pt))return true
  p.rubyAt=now+174
  if(m.op==='call')whistle(r,p,pt,now)
  if(m.op==='peck')peck(r,p,pt,now)
  return true
 }
 function tick(r,now){
  if(r.s.zone!==1||r.s.museum.stones===7)return
  const o=setup(r)
  const dt=min(144,now-(o.at||now))
  o.at=now
  let dirty=false
  for(let i=0;i<3;i++){
   if(o.locks[i]&&now-o.struck[i]>10750){o.locks[i]=0;dirty=true}
   if(o.alarms[i]?.end<now){o.alarms[i]=null;dirty=true}
  }
  const alert=[]
  for(let p of r.list.values()){
   const pt=hallAt(p.p)
   if(!clearance(pt)||p.grabbed||api.town?.busy(r,p)||api.party?.busy(r,p)){
    if(p.beam||o.riders.includes(p.id))forget(r,p,'outside')
    continue
   }
   const i=slot(pt)
   const spot=i<0||r.s.museum.stones&1<<i?0:lightAmount(i,pt,now,o.alarms)
   const a=p.beam??={heat:0,last:0}
   const carrying=o.riders.includes(p.id)
   const heat=spot>.07?spot*dt/(carrying?776:1212):-.00131*dt
   a.heat=max(0,min(1,a.heat+heat))
   if(spot>.156&&i>=0&&!alert.includes(i))alert.push(i)
   if(a.heat>.999&&(a.cool||0)<now){
    a.cool=now+1490;a.heat=0
    if(carrying){
     forget(r,p,'alarm')
     say(p,'Сова забрала рубин. Он снова на своём постаменте.','eye')
    }else{
     if(o.locks[i]){o.locks[i]=0;dirty=true}
     p.rubyAt=now+822
     say(p,'Караул! Спрячьтесь за занавесом на секунду.','eye')
    }
   }
   const level=Math.round(a.heat*16)
   if(level!==a.last){
    a.last=level;send(p.ws,{t:'rubyLight',heat:level})
   }
  }
  if(o.watch.join()!==alert.join()){o.watch=alert;dirty=true}
  if(dirty)snapshot(r)
 }
 function join(r,p){if(r.s.zone===1)snapshot(r,'change',{},p)}
 function zone(r){r.gallery=null;for(const p of r.list.values())p.beam=null}
 function leave(r,p){forget(r,p,'left')}
 return {join,leave,zone,tick,packet}
}
