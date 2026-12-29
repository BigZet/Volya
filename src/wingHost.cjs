const {dist}=require('./shared')
const {allowed,offsetFor,entryRadius}=require('./wingRules')
// A formation is a live connection between two pilots. It isn't part of the
// campaign save or player profile, and all flight movement stays client-side.
module.exports=api=>{
 const {say,all,send,progress}=api
 const air=(r,p)=>!!(p&&(p.flags&1)&&!p.grabbed&&!api.tow?.busy(r,p)&&!r.s.depart&&r.s.zone>0&&
  !api.rides.busy(r,p)&&!api.party.busy(r,p)&&!api.town.busy(r,p)&&!api.pitch?.busy?.(r,p))
 const publish=r=>{
  const lines=Object.entries(r.wings).map(([id,w])=>[id,w.pilot,w.slot,Math.min(12,Math.floor(w.time)),!!w.won])
  all(r,{t:'wings',lines})
 }
 function drop(r,id){
  let changed=false
  if(!r.wings)return
  for(let q of Object.keys(r.wings))if(q===id||r.wings[q].pilot===id){delete r.wings[q];changed=true}
  if(changed)publish(r)
 }
 function packet(r,p,m){
  if(m.t!=='wing')return
  if(!m.pilot){drop(r,p.id);return true}
  if(typeof m.pilot!=='string'||m.pilot===p.id)return true
  const now=Date.now()
  if(p.formationAt>now)return true
  p.formationAt=now+163
  const q=r.list.get(m.pilot)
  if(!air(r,p)||!air(r,q)||dist(p.p,q.p)>entryRadius(r.s.zone)+2.4){
   say(p,'Обе птицы должны лететь рядом на открытом воздухе.','wind')
   return true
  }
  const group=r.wings??={}
  if(group[q.id]||Object.values(group).some(w=>w.pilot===p.id)){
   say(p,'Для перестроения сначала выйдите из строя на K.','wind');return true
  }
  const used=Object.entries(group).filter(([id,w])=>id!==p.id&&w.pilot===q.id).map(([,w])=>w.slot)
  const side=m.side===-1?-1:1
  const slot=[side,-side,2*side,-2*side,3*side,-3*side].find(i=>!used.includes(i))
  if(!slot)return true
  const old=group[p.id]
  if(old?.pilot===q.id&&old.slot===slot){publish(r);return true}
  group[p.id]={pilot:q.id,slot,time:old?.pilot===q.id?old.time:0,miss:0,won:old?.pilot===q.id&&old.won,origin:p.p.slice(),leader:q.p.slice()}
  publish(r)
  if(!old)say(q,p.name+' у вас на крыле. Ведите стаю, K отпускает спутников.','wind')
  return true
 }
 function tick(r,now){
  if(!r.wings)return
  let changed=false
  for(let id in r.wings){
   const w=r.wings[id],p=r.list.get(id),q=r.list.get(w.pilot)
   if(!air(r,p)||!air(r,q)||dist(p.p,q.p)>allowed(r.s.zone)){
    delete r.wings[id];changed=true;continue
   }
   if(w.won)continue
   const prior=Math.floor(w.time)
   const elapsed=now-(w.sample??=now)
   if(elapsed<175)continue
   const progressA=dist(p.p,w.origin),progressB=dist(q.p,w.leader)
   const [side,back]=offsetFor(w.slot)
   const near=dist(p.p,q.p)<Math.hypot(side,back)+2.96
   const aligned=Math.cos(p.rot[0]-q.rot[0])>.55
   const needed=(r.s.zone===1?3.88:2.1)*elapsed/1000
   const sec=Math.min(.32,elapsed*.001)
   if(near&&aligned&&progressA>needed&&progressB>needed){
    w.time+=sec;w.miss=0
   }else{
    w.miss+=sec
    if(w.miss>1.16)w.time=Math.max(0,w.time-sec*1.24)
   }
   w.sample=now;w.origin=p.p.slice();w.leader=q.p.slice()
   if(prior!==Math.floor(w.time))changed=true
   if(w.time>=12){
    w.won=true
    for(let mate of [p,q]){
     progress.give(mate,88,'Крыло к крылу',15,'formation12')
     send(mate.ws,{t:'medal',id:'formation12'})
    }
   }
  }
  if(changed)publish(r)
 }
 return {packet,tick,join(r){if(r.wings)publish(r)},zone(r){if(r.wings){r.wings={};publish(r)}},leave(r,p){drop(r,p.id)}}
}
