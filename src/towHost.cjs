const {cable,clipRange,fullNet,clamp01,gap,netHit,catchCount,kites}=require('./towRules')
module.exports=api=>{
 const {all,send,say,note,progress}=api
 const line=(r,id)=>r.ropes?.find(q=>q.a===id||q.b===id)
 const busy=(r,p)=>!!line(r,p?.id)
 const free=(r,p)=>p&&!p.grabbed&&(r.s.zone||r.s.open)&&!r.s.depart&&!api.rides?.busy(r,p)&&!api.party?.busy(r,p)&&!api.pitch?.busy(r,p)&&!api.town?.busy(r,p)&&!r.wings?.[p.id]&&!Object.values(r.wings||{}).some(w=>w.pilot===p.id)
 function sync(r){
  const packed=r.ropes.map(l=>[l.a,l.b,Math.round(l.rest*100),l.hand,l.energyA,l.energyB,l.share,l.bits])
  const sig=JSON.stringify(packed)
  if(sig===r.ropeDigest)return
  r.ropeDigest=sig
  all(r,{t:'ropes',lines:packed,zone:r.s.zone})
 }
 function unclip(r,l,reason=''){
  r.ropes=r.ropes.filter(q=>q!==l)
  for(const id of [l.a,l.b]){
   const p=r.list.get(id)
   if(!p)continue
   p.hauling=false;p.towLevel=undefined
   if(reason)say(p,reason,'link-2')
  }
 }
 function declinable(r,id){
  for(const p of r.list.values())if(p.toss&&(p.id===id||p.toss.from===id)){
    const q=r.list.get(p.toss.from)
    send(p.ws,{t:'toss'})
    if(q)send(q.ws,{t:'toss'})
    p.toss=null
  }
 }
 function attach(r,p,q){
  declinable(r,p.id);declinable(r,q.id)
  r.ropes??=[]
  const len=gap(p.p,q.p)/cable[r.s.zone]
  const bits=(r.s.kiteBits|0)===fullNet?0:r.s.kiteBits|0
  r.ropes.push({a:q.id,b:p.id,hand:0,rest:Math.max(1,len),energyA:100,energyB:100,share:0,bits,last:Date.now(),paid:false})
  sync(r)
 }
 function request(r,p,id){
  const now=Date.now(),q=r.list.get(id)
  if(!q||q===p||busy(r,p)||busy(r,q)||!free(r,p)||!free(r,q)){
   say(p,'Выберите свободного друга. Сначала выйдите из игры или строя.','link-2');return
  }
  if(gap(p.p,q.p)>clipRange[r.s.zone]+.32){
   say(p,'Не добросить! Подлетите к другу поближе.','wind');return
  }
  if(p.toss?.from===q.id&&p.toss.until>now){attach(r,p,q);return}
  if(p.throwAt>now)return
  if(q.toss?.until>now||p.toss?.until>now){
   say(p,'По страховке уже есть приглашение.','link-2');return
  }
  declinable(r,p.id)
  if(q.toss)declinable(r,q.id)
  p.throwAt=now+2600
  q.toss={from:p.id,until:now+12000}
  send(q.ws,{t:'toss',from:p.id,until:q.toss.until})
  send(p.ws,{t:'toss',to:q.id,until:q.toss.until})
 }
 function packet(r,p,m){
  if(m.t!=='tow')return
  const l=line(r,p.id)
  if(m.act==='ask'&&typeof m.id==='string'&&!l)request(r,p,m.id)
  if(l&&m.act==='hold'){
   p.hauling=m.hold===true
   if(Number.isFinite(m.energy))p.towLevel=Math.round(100*clamp01(m.energy))
   p.haulAt=Date.now()
  }
  if(m.act==='off'){
   declinable(r,p.id)
   if(l){unclip(r,l,m.wall?'Петля задела преграду и отстегнулась.':'Страховку сняли');sync(r)}
  }
  return true
 }
 function prize(crew,id,title,xp,coins){
  for(const p of crew)if(progress.give(p,xp,title,coins,'tow:'+id))send(p.ws,{t:'medal',id})
 }
 function hunt(r,l,a,b,now){
  if(!(a.flags&1)||!(b.flags&1)||a.p[2]>-79||b.p[2]>-79||l.bits===fullNet){l.prev=null;return}
  const bits=netHit(a.p,b.p,l.prev,now)&~l.bits
  l.prev={a:a.p,b:b.p,at:now}
  if(!bits)return
  l.bits|=bits
  r.s.kiteBits=(r.s.kiteBits|0)|bits
  for(let i=0;i<kites.length;i++)if(bits&1<<i){
   const fish=kites[i][5]
   for(const p of [a,b])progress.give(p,35,'Воздушная рыба «'+fish+'»',6,'tow:fish'+i)
   all(r,{t:'towCatch',n:i,crew:[a.id,b.id],total:catchCount(l.bits),at:now})
  }
  if(l.bits===fullNet){
   prize([a,b],'skyNet','Небесный невод',132,25)
   note(r,a.name+' и '+b.name+' поймали всех небесных рыб! Лавочник дарит стае новую шапочку.','fish')
  }
  api.update(r)
 }
 function step(r,l,now){
  const a=r.list.get(l.a),b=r.list.get(l.b),zone=r.s.zone
  if(!free(r,a)||!free(r,b)){unclip(r,l,'Страховка снята');return}
  const d=gap(a.p,b.p),dt=Math.min(.18,(now-l.last)*.001)
  l.last=now
  if(d>clipRange[zone]*1.17){
   l.out=(l.out||0)+dt
   if(l.out>.48||d>clipRange[zone]*1.67){unclip(r,l,'Слишком далеко. Петля отстегнулась.');return}
  }else l.out=0
  l.hand=Number(!!a.hauling&&now-a.haulAt<850)+2*Number(!!b.hauling&&now-b.haulAt<850)
  l.rest=Math.max(.31,l.rest+(l.hand?-.89*dt:Math.max(-dt*.62,Math.min(1-l.rest,.94*dt))))
  l.energyA=a.towLevel??100;l.energyB=b.towLevel??100
  l.share=(l.hand&1)&&l.energyA>47&&l.energyB<37?1:(l.hand&2)&&l.energyB>47&&l.energyA<37?2:0
  if(!l.paid){
   // A perched anchor pulls the other bird back up, or passes enough
   // energy to get a spent partner back on the wing.
   if(l.share)l.assist=(l.assist||0)+dt
   for(const [p,q,k]of [[a,b,1],[b,a,2]]){
    if(!(l.hand&k)||p.flags&1||!(q.flags&1)){l['haul'+k]=null;continue}
    const start=l['haul'+k]??={h:q.p[1],x:p.p[0],z:p.p[2]}
    if(q.p[1]<start.h)start.h=q.p[1]
    if(Math.hypot(start.x-p.p[0],start.z-p.p[2])<.52&&p.p[1]-start.h>cable[zone]*.58&&q.p[1]-start.h>cable[zone]*.48)l.paid=true
   }
   if(l.assist>1.8)l.paid=true
   if(l.paid)prize([a,b],'lifeLine','Держу тебя',82,13)
  }
  if(zone===1)hunt(r,l,a,b,now)
 }
 function tick(r,now){
  if(!r.ropes?.length)return
  for(const l of [...r.ropes])step(r,l,now)
  sync(r)
 }
 function leave(r,p){
  declinable(r,p.id)
  const l=line(r,p.id)
  if(l){unclip(r,l,'Друг улетел. Петля отстегнулась.');sync(r)}
 }
 function zone(r){
  if(r.ropes?.length){for(const l of r.ropes)unclip(r,l);sync(r)}
  for(const p of r.list.values())p.toss=null
 }
 return {packet,leave,zone,tick,busy,join(r){if(r.ropes?.length){r.ropeDigest=null;sync(r)}}}
}
