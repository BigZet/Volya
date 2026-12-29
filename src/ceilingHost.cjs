const {turnGear,nearestCog,inCage}=require('./ceilingLock')
module.exports=api=>{
 const {all,send,act,update,progress,note,say}=api
 const y=[.318,.26,.204,.289,.31,.292]
 const can=p=>inCage(p.p)&&Math.abs(p.p[1]+y[p.bird]-2.612)<.061&&(p.flags&32)&&p.motion?.[35]>.934
 function gift(q,id,title,points,coins){
  if(progress.give(q,points,title,coins,'roof:'+id))send(q.ws,{t:'medal',id})
 }
 function packet(r,p,m){
  if(m.t!=='ceiling')return
  const s=r.s,now=Date.now()
  if(s.zone!==0||s.skylight||!inCage(p.p)||p.grabbed||api.trapeze?.busy?.(r,p)||api.party?.busy(r,p)||now<p.raftersAt)return true
  p.raftersAt=now+272
  if(m.op==='brace'&&!can(p)&&!(p.flags&1)&&now>=(p.pinTime||0)&&[...r.list.values()].some(q=>q!==p&&can(q))){
   r.gateClutch={by:p.id,end:now+4781};p.pinTime=now+6770
   act(r,p,'call');all(r,{t:'ceiling',op:'clutch',...r.gateClutch});return true
  }
  if(m.op!=='twist'||!can(p))return true
  const i=nearestCog(p.p)
  if(i<0||m.i!==i)return true
  const d=m.dir===-1?-1:1,w=r.gateClutch,mate=w&&r.list.get(w.by)
  const lock=!!(mate&&mate!==p&&now<w.end&&inCage(mate.p)&&!(mate.flags&1))
  const workers=r.gearworkers??=new Set()
  workers.add(p.id)
  if(lock){workers.add(mate.id);r.gateClutch=null}
  act(r,p,d===1?'peck':'call')
  s.rafters=turnGear(s.rafters,i,d,lock)
  const won=s.rafters.every(v=>v===0)
  if(won){
   s.skylight=true;s.open=true
   if(!s.solved){s.by='';s.solved=true}
   for(const q of r.list.values())if(inCage(q.p)){
    gift(q,'roof','Побег через крышу',67,8)
    if(workers.size>1&&workers.has(q.id))gift(q,'roofTeam','Тихо под крышей',39,6)
   }
   note(r,'Люк над жёрдочкой уехал в сторону. Летите прямо вверх!','lock-keyhole-open')
   r.gearworkers=r.gateClutch=null
  }
  update(r);all(r,{t:'ceiling',op:'turn',i,dir:d,by:p.id,lock,won})
  return true
 }
 function move(r,p){
  if(r.s.zone||p.hung||!can(p))return
  p.hung=true
  gift(p,'inverted','Вниз головой',24,2)
 }
 return {packet,move,zone(r){r.gearworkers=r.gateClutch=null}}
}
