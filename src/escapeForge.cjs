const {newForge,committee,assembly,forgeOf,proof,stampTime,calibrate,turnLimit}=require('./escapeForgeRules.js')
module.exports=function(api,{stage,error,seat}){
 const {valid,update}=api
 function release(f){f.holds=[];f.clamped=0;delete f.expires}
 function interact(r,p,{id}){
  if(id!=='bench'||r.s.secret)return
  if(api.actPair(r,p,id)){update(r);return true}
  r.s.escape.forge??=newForge()
  seat(r,p,id,'escapeBench')
  return true
 }
 function prepare(r,p,a,v,now){
  const x=r.s.escape,f=x.forge,crew=committee(x,r.list.size,p.id)
  if(a==='stampSelect'){
   if(!Array.isArray(v)||v.length!==2||!valid(v[0],0,3)||!valid(v[1],-1,5)||!crew.mine(v[0]))return true
   f.picked[v[0]]=v[1]
   update(r)
  }else if(a==='stampTest'){
   if(crew.waiting)return error(p,'К верстаку нужна ещё одна птица.','users-round')
   if(f.picked.includes(-1)||new Set(f.picked).size!==4||now<(p.esFitted||0))return true
   p.esFitted=now+430
   const guess=f.picked.slice(),score=proof(forgeOf(x.seed).target,guess)
   if(score[0]===4){
    f.fixed=true
    stage(r,p,'washers','Шайбы сидят плотно. Осталось научить ключ кусаться.',45,9,'wrench')
   }else{
    f.trials=f.trials.filter(q=>q.guess.join()!==guess.join())
    f.trials.unshift({guess,score})
    if(f.trials.length>5)f.trials.length=5
   }
   update(r)
  }
  return true
 }
 function tune(r,p,a,v,now){
  const x=r.s.escape,f=x.forge,{meters,ready,seatNo,count,waiting}=assembly(x,r.list.size,p.id)
  if(seatNo<0)return true
  if(a==='gauge'){
   if(!Array.isArray(v)||v.length!==2||!valid(v[0],0,meters.length-1))return true
   const meter=meters[v[0]]
   if(!meter.mine||!valid(v[1],meter.min,meter.max)||f[meter.id]===v[1])return true
   const next=f.torque&&v[0]===1?turnLimit(x,v[1],count):v[1]
   if(next===meter.value)return true
   f[meter.id]=next
   release(f)
   if(f.torque&&assembly(x,r.list.size,p.id).ready)f.clamped=now+900
   update(r)
  }else if(!f.torque&&a==='squeeze'){ 
   if(!v){
    if(f.holds.includes(p.id)){f.holds=f.holds.filter(k=>k!==p.id);f.clamped=0;update(r)}
    return true
   }
   if(waiting)return error(p,'Позовите вторую птицу к верстаку.','users-round')
   if(!ready)return error(p,'Шестигранник скользит. Сверьте метки на всех шкалах.','nut')
   if(f.holds.includes(p.id))return true
   f.holds.push(p.id)
   f.expires=now+18000
   if(f.holds.length===count)f.clamped=now+stampTime
   update(r)
  }
  return true
 }
 function play(r,p,id,a,v,now){
  if(id!=='bench')return
  if(r.s.secret||r.s.parts.length!==3)return true
  return (r.s.escape.forge.fixed?tune:prepare)(r,p,a,v,now)
 }
 function tick(r,now){
  const x=r.s.escape,f=x.forge
  if(!f||r.s.secret||!f.holds.length&&!f.clamped&&!f.torque)return
  const {count,flock,ready}=assembly(x,r.list.size,f.holds[0])
  if(f.torque&&!f.clamped){
   if(!ready)return
   f.clamped=now+900;return true
  }
  const first=flock[0]
  if(!ready||!first||!f.torque&&(f.holds.some(pid=>!flock.slice(0,count).includes(pid))||f.expires<=now||f.clamped&&f.holds.length!==count)){
   release(f);return true
  }
  if(f.clamped&&now>=f.clamped){
   release(f)
   if(!f.torque){
    f.torque=true
    const [gap,angle,pressure]=calibrate(x)
    Object.assign(f,{gap,angle,pressure})
    return true
   }
   f.torque=false
   f.bolt++
   if(f.bolt>=3)api.unlock(r,r.list.get(first))
   else api.note(r,'Проверка '+f.bolt+' из 3. '+(count>1?'Меняемся местами!':'Ставим другую гайку.'),'nut')
   return true
  }
 }
 return {interact,play,tick,
  unseat(r,p,id){if(id==='bench'&&r.s.escape.forge&&!r.s.escape.forge.torque)release(r.s.escape.forge)},
  clear(r){if(r.s.escape.forge)release(r.s.escape.forge)},
  save(r,s){if(s.escape.forge)s.escape.forge={...s.escape.forge,holds:[],clamped:0,expires:0}}
 }
}
