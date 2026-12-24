const {windCounts,windState,smoothTurn,vaneStart,predict,steer,indexOfCrew,assigned}=require('./windRules.js')
const {vaneNames}=require('./shared')
module.exports=function windHost(api){
 const {say,send,all,note,act,update,progress}=api
 const active=r=>r.wx??=[null,null,null]
 const seat=(r,p)=>r.wx?.find(o=>o?.crew.includes(p.id))
 const busy=(r,p)=>!!seat(r,p)
 function pulse(r,now=Date.now()){
  all(r,{t:'wx',at:now,d:active(r).map(o=>o&&[o.i,o.k,o.crew,Math.round(o.a*1e4)/1e4,Math.round(o.v*1e4)/1e4,o.changed,o.until,o.serial,o.penalty])})
  r.wxDue=now+64
 }
 function release(r,p){
    let d=seat(r,p)
    if(!d)return
    d.crew=d.crew.filter(k=>k!==p.id)
    p.hand=null
    if(!d.crew.length)r.wx[d.i]=null
    else for(let k of d.crew){let q=r.list.get(k);if(q)q.hand=null}
    pulse(r)
 }
 function interact(r,p,m){
   if(r.s.zone!==1||!/^vane[012]$/.test(m.id))return
   let s=r.s,i=+m.id.at(-1)
   if(!s.band){say(p,'Для настройки нужен чертёж из синего чемодана на чердаке.','key-round');return true}
   if(s.vanes[i]||busy(r,p)||api.party.busy(r,p)||api.rides.busy(r,p)||api.alley.busy(r,p)||api.quay.busy(r,p))return true
   let now=Date.now(),d=active(r)[i]??=vaneStart(i,s,now)
   if(d.crew.length===3){say(p,'Заняты все три жерди. Можно запустить другой флюгер.','wind');return true}
   d.crew.push(p.id);p.hand=null;p.wxJoin=now
   pulse(r);return true
 }
 function stamp(r,d,p,now){
   const s=r.s,i=d.i
   if(d.until>now||now-p.wxJoin<340)return
   const m=predict(d,s,now)
   // A small grace period allows for one network round trip.
   if(!m.hit&&!(Math.abs(m.gap)<=m.tolerance+.032&&Math.abs(d.v)<.829&&Math.abs(m.cycle-.5)<m.window+.059)){
     d.until=now+606;d.penalty=now
     for(let id of d.crew){
       let q=r.list.get(id)
       if(q)send(q.ws,{t:'windMiss',text:!m.ready?'Доведите стрелку до мишени и притормозите.':'Нажмите, пока бегунок в зелёной зоне.'})
     }
     pulse(r,now);return
   }
   s.weather.beats[i]=++d.k;d.changed=d.until=now+496;d.serial++
   let bull=Math.abs(m.gap)<.067&&Math.abs(m.cycle-.5)<.164
   if(bull)s.weather.perfect[i]++
   let twin=r.wxLast&&r.wxLast.i!==i&&r.wxLast.crew.some(id=>!d.crew.includes(id))&&now-r.wxLast.time<1970
   if(twin)s.weather.pairs++
   for(let id of d.crew){
     let q=r.list.get(id)
     if(!q)continue
     progress.give(q,bull?13:7,bull?'В яблочко':'Порыв ветра',bull?1:0,'wind'+i+d.k)
     if(d.crew.length>=2)send(q.ws,{t:'medal',id:'teamVane'})
     if(twin)send(q.ws,{t:'medal',id:'gust'})
   }
   if(twin)for(let id of r.wxLast.crew){let q=r.list.get(id);if(q)send(q.ws,{t:'medal',id:'gust'})}
   r.wxLast={i,crew:d.crew.slice(),time:now}
   act(r,p,'peck')
   if(d.k>=windCounts[i]){
      s.vanes[i]=true;s.headings[i]=s.direction[i]
      for(let id of d.crew){let q=r.list.get(id);if(q)q.hand=null}
      r.wx[i]=null
      note(r,vaneNames[i]+' · Ветер пойман! '+(s.vanes.every(Boolean)?'Сигнал пришёл на маяк.':'Готово '+s.vanes.filter(Boolean).length+' из 3.'),'wind')
      progress.flag(r,'vane'+i,42,'Роза ветров · '+vaneNames[i],6)
   }
   pulse(r,now);update(r)
 }
 function packet(r,p,m){
   if(!r.wx||r.s.zone!==1)return
   let d=seat(r,p)
   if(!d)return
   if(m.t==='wx'){
     if(m.a==='leave'){release(r,p);return true}
     const j=d.crew.indexOf(p.id),n=d.crew.length
     if(m.a==='hit'&&assigned(n,j,'peck'))stamp(r,d,p,Date.now())
     if(m.a==='steer'){
       p.hand={dir:assigned(n,j,'pilot')&&[-1,1].includes(m.dir)?m.dir:0,brake:assigned(n,j,'clamp')&&!!m.brake,until:Date.now()+410}
     }
     return true
   }
   if(['action','skill','style','use','ring','postal'].includes(m.t))return true
 }
 function tick(r,now){
   if(!r.wx||r.s.zone!==1||!r.wx.some(Boolean))return
   for(let d of r.wx){
     if(!d)continue
     let direction=0,brake=false
     for(let id of d.crew){
       const q=r.list.get(id)
       if(!q)continue
       if(!api.closeTo(q,'vane'+d.i,1.91)&&now-q.wxJoin>900){release(r,q);continue}
       if(q.hand?.until>now){direction+=q.hand.dir;brake=brake||q.hand.brake}
     }
     steer(d,now,direction,brake)
   }
   if(now>=r.wxDue)pulse(r,now)
 }
 function zone(r){delete r.wx;delete r.wxLast;for(let p of r.list.values())p.hand=null}
 function join(r){if(r.wx)pulse(r)}
 return {busy,packet,tick,interact,join,leave(r,p){release(r,p)},zone}
}
