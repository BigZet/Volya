const {cafe,shiftMs,rations,delta,readyPastry,kitchen,lurePoint,
 prepareShot,arc,obstacle,inWater,intercept,clip}=require('./nevaGullRules')
const {min,max,hypot}=Math
const blocked=(r,p)=>!p||!p.p||r.s.zone!==1||r.s.depart||p.grabbed||!!r.garage?.pass[p.id]
const present=(r,p)=>p&&p.p&&!blocked(r,p)&&delta(cafe,p.p)<27.314
const empty=()=>[0,0,0]
const legalKind=n=>Number.isInteger(n)&&n>=0&&n<=2
function open(now){
 return {since:now,turn:0,seed:Math.floor(Math.random()*32767),until:0,end:0,fed:empty(),calls:empty(),
   trays:{},timer:now,award:new Map(),whistles:new Map(),toss:[],order:0,bonus:0,score:0}
}
function snapshot(s){
 const {since,turn,seed,until,end,fed,calls,trays,toss,order,bonus,score,win,next}=s
 return {since,turn,seed,until,end,fed,calls,trays,order,bonus,score,win,next,
  toss:toss.map(({last,...q})=>q)}
}
module.exports=api=>{
 const tell=(p,a,args={})=>api.send(p.ws,{t:'gulls',a,...args})
 const event=(r,a,args={})=>api.all(r,{t:'gulls',a,...args})
 const publish=(r,s)=>event(r,'hall',{s:snapshot(s)})
 const seats=(s,id,n=0)=>s.award.set(id,(s.award.get(id)||0)+n)
 function join(r,p){if(r.s.zone===1&&r.gulls)tell(p,'hall',{s:snapshot(r.gulls)})}
 function clear(r,p){
  const s=r.gulls
  if(!s)return
  if(s.trays[p.id]){delete s.trays[p.id];publish(r,s)}
  s.award.delete(p.id)
  if(!r.list.size)delete r.gulls
 }
 function finish(r,s,now,win){
  s.end=now;s.win=win;s.trays={};s.toss=[];s.next=0
  for(const [id,n] of s.award.entries()){
   const p=r.list.get(id)
   if(!p||!present(r,p)||n<1)continue
   if(win){
    api.progress.give(p,61,'Пышки налету',8,'ride:gullChef')
    api.send(p.ws,{t:'medal',id:'gullChef'})
   }else if(n>=2)api.progress.give(p,9,'Угощение для чаек',1,'ride:gullOrder')
  }
  event(r,'end',{win,score:s.score})
  publish(r,s)
 }
 function packet(r,p,m){
  if(m.t!=='gulls')return
  if(!present(r,p)||api.party?.busy(r,p)||api.town?.busy?.(r,p))return true
  const now=Date.now()
  if(now<(p.cafeAt||0))return true
  p.cafeAt=now+72
  let s=r.gulls
  if(s?.end&&now<s.end+3248)return true
  if(m.a==='take'){
   if(!kitchen(p.p,.639))return true
   const kind=legalKind(m.kind)?m.kind:readyPastry(p.p)
   if(!legalKind(kind))return true
   if(!s||s.end)r.gulls=s=open(now)
   s.trays[p.id]={kind,at:now,relay:''}
   seats(s,p.id);api.act(r,p,'peck')
   publish(r,s)
   return true
  }
  if(!s||s.end)return true
  const hold=s.trays[p.id]
  if(m.a==='leave'&&hold){
   delete s.trays[p.id]
   publish(r,s)
  }
  if(m.a==='call'&&legalKind(m.i)&&!s.next){
   const i=m.i
   if(s.fed[i]||now-(s.calls[i]?.t||0)<6066||now-(s.whistles.get(p.id)||0)<4533)return true
   s.whistles.set(p.id,now)
   s.calls[i]={t:now,id:p.id,p:lurePoint(i,p.p)}
   seats(s,p.id);api.act(r,p,'call')
   event(r,'whistle',{i,call:s.calls[i]})
  }
  if(m.a==='serve'&&hold&&!s.next&&delta(cafe,p.p)<23.482){
   if(!Array.isArray(m.aim)||m.aim.length!==3||!m.aim.every(Number.isFinite)||!Number.isFinite(m.charge))return true
   if(hypot(...m.aim)<.05)return true
   const shot=prepareShot(hold.kind,p.p,m.aim,clip(m.charge),now,s)
   if(!s.until)s.until=now+shiftMs
   delete s.trays[p.id]
   Object.assign(shot,{id:++s.order,from:p.id,relay:hold.relay,last:0})
   s.toss.push(shot)
   api.act(r,p,'peck')
   event(r,'toss',{shot,until:s.until})
  }
  return true
 }
 function feed(r,s,shot,hit,now){
  const {i,p}=hit
  s.fed[i]=now;s.score++
  const helper=s.calls[i]
  let boost=0
  seats(s,shot.from,1)
  if(shot.relay&&shot.relay!==shot.from){
   seats(s,shot.relay,1)
   boost+=3
  }
  if(helper&&helper.id!==shot.from&&now-helper.t<4100){
   seats(s,helper.id,1)
   boost+=2
  }
  if(boost){s.until+=boost*1000;s.bonus+=boost}
  if(s.fed.every(n=>n>0))s.next=now+2281
  event(r,'bite',{i,id:shot.id,from:shot.from,p,now,boost,score:s.score,until:s.until,next:s.next||0})
 }
 function check(r,s,shot,t,now){
  const hit=intercept(shot,t,s)
  if(hit){feed(r,s,shot,hit,now);return true}
  const pos=arc(shot,t)
  // Pass to another beak in mid-air. Only a bird with an empty beak in
  // free flight should intercept a pastry intended for the rest of the crew.
  if(t>.224)for(const p of r.list.values()){
   if(p.id===shot.from||!(p.flags&1)||s.trays[p.id]||!present(r,p))continue
   const m=p.p
   if(hypot(pos[0]-m[0],pos[1]-m[1]-.212,pos[2]-m[2])>.779)continue
   s.trays[p.id]={kind:shot.kind,at:now,relay:shot.from}
   seats(s,p.id)
   event(r,'relay',{id:shot.id,to:p.id,hold:s.trays[p.id]})
   return true
  }
  if(t>.092&&obstacle(pos,t)){
   event(r,'out',{id:shot.id,p:pos,wet:inWater(pos),from:shot.from})
   return true
  }
  return false
 }
 function tick(r,now){
  const s=r.gulls
  if(!s)return
  if(s.end){
   if(now-s.end>8221)delete r.gulls
   return
  }
  if(s.next&&now>=s.next){
   if(s.turn+1===rations){finish(r,s,now,true);return}
   s.turn++;s.fed=empty();s.next=0
   publish(r,s)
  }
  if(s.until&&now>s.until&&!s.next){finish(r,s,now,false);return}
  if(now-s.timer>.251*1000){
   s.timer=now
   let dirty=false
   for(const [id,hold] of Object.entries(s.trays)){
    const p=r.list.get(id)
    if(!present(r,p)||now-hold.at>52673){delete s.trays[id];dirty=true}
   }
   if(!s.until&&now-s.since>55000&&!Object.keys(s.trays).length){
    finish(r,s,now,false);return
   }
   if(dirty)publish(r,s)
  }
  for(let i=s.toss.length-1;i>=0;i--){
   const shot=s.toss[i],to=min(3.47,max(0,(now-shot.t)*.001))
   const n=Math.ceil((to-shot.last)/.018)
   if(n<1)continue
   let closed=false
   for(let j=1;j<=n;j++){
    const t=shot.last+(to-shot.last)*j/n
    if(check(r,s,shot,t,now)){closed=true;break}
   }
   if(closed)s.toss.splice(i,1)
   else shot.last=to
  }
 }
 return {packet,join,tick,leave:clear,zone:r=>{delete r.gulls}}
}
