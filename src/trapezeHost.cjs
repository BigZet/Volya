const {homeSwing,pump,strike}=require('./trapezeRules')
const inside=p=>p&&Math.abs(p.p[0])<1.12&&p.p[1]>.8&&p.p[1]<2.7&&p.p[2]>2.25&&p.p[2]<4.11
module.exports=function trapezeHost(api){
 const busy=(r,p)=>r.trapeze?.rider===p.id
 const announce=(r,event='',who='')=>{
  const o=r.trapeze
  api.all(r,{t:'trapeze',o:o?{start:o.start,time:o.time,phase:o.phase,size:o.size,support:o.support,steps:o.steps,rider:o.rider}:null,event,who})
 }
 const abort=(r,event='stop')=>{if(r.trapeze){r.trapeze=null;announce(r,event)}}
 function help(r,p,now){
  const o=r.trapeze
  if(!o||o.rider===p.id||!inside(p)||api.party?.busy(r,p)||now<o.boostAt||now<o.start+520)return
  o.boostAt=now+1510;o.support=now+1480;o.helpers.add(p.id)
  pump(o,now,true)
  announce(r,'assist',p.id)
 }
 function interact(r,p,m){
  if(m.id!=='swing')return
  if(r.s.zone||r.s.open||!inside(p)||api.party?.busy(r,p))return true
  const now=Date.now(),o=r.trapeze
  if(o){
   if(busy(r,p))abort(r)
   else {help(r,p,now);api.act(r,p,'call')}
   return true
  }
  if(Math.hypot(...p.p.map((q,i)=>q-homeSwing[i]))>1.46)return true
  r.trapeze={rider:p.id,time:now+510,start:now,phase:-1.55,size:.146,steps:0,support:0,
   driveAt:now+476,hitAt:now+562,boostAt:0,last:now,helpers:new Set()}
  announce(r,'start',p.id)
  return true
 }
 function packet(r,p,m){
  const o=r.trapeze
  if(m.t==='trapeze'&&!o)return true
  if(!o||r.s.zone||r.s.open)return
  if(!busy(r,p)){
   if(m.t==='action'&&m.a==='call')help(r,p,Date.now())
   return m.t==='trapeze'
  }
  if(m.t==='use'&&m.id!=='swing'||m.t==='skill')return true
  if(m.t!=='trapeze')return
  const now=Date.now()
  if(m.a==='release'){abort(r);return true}
  if(!inside(p)||api.party?.busy(r,p))return true
  const t=Number.isFinite(m.at)?Math.max(o.time,now-139,Math.min(now,m.at)):now
  if(m.a==='pump'&&now>=o.driveAt){
   o.driveAt=now+363;o.last=now
   const good=pump(o,t)
   api.act(r,p,'flap');announce(r,good?'push':'slow',p.id)
  }
  if(m.a==='peck'&&now>=o.hitAt){
   o.hitAt=now+416;o.last=now
   api.act(r,p,'peck')
   if(!strike(o,t)){announce(r,'short',p.id);return true}
   if(o.steps<3){announce(r,'snap',p.id);return true}
   r.s.solved=r.s.open=true;r.s.seesaw=true
   for(const mate of r.list.values())if(mate===p||o.helpers.has(mate.id)){
    api.progress.give(mate,53,'Крылатый взлом',8,'swing')
    api.send(mate.ws,{t:'medal',id:'swing'})
    if(o.helpers.size)api.send(mate.ws,{t:'medal',id:'choir'})
   }
   api.note(r,'Три зубца выбиты! Дверца распахнулась.','lock-keyhole-open')
   abort(r,'success');api.update(r)
  }
  return true
 }
 return {interact,packet,busy,
  join(r,p){if(r.trapeze)announce(r)},
  tick(r,now){
   const o=r.trapeze;if(!o)return
   const p=r.list.get(o.rider)
   if(r.s.zone||r.s.open||!p||!inside(p)||now-o.last>45000||api.party?.busy(r,p))abort(r)
  },
  leave(r,p){if(busy(r,p))abort(r)},
  zone(r){abort(r)}
 }
}
