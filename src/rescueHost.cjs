const {cords,basket,fallTime,equipped,carrier,resetDial,dialOwn,dialDiff,dialTip,dialNext,bands}=require('./rescueRules')
const {distance}=require('./reserveRules')
module.exports=function rescueHost(api){
 const {send,note,update,say,progress}=api
 const free=(r,p)=>!!p&&r.s.zone===2&&!api.party.busy(r,p)&&!api.field.busy(r,p)&&!api.quay.busy(r,p)
 const near=(r,p)=>free(r,p)&&api.closeTo(p,'northLog',.447)
 const show=(p,id)=>send(p.ws,{t:'modal',id})
 const remember=(list,x)=>{if(!list.includes(x)&&list.length<24)list.push(x)}
 function leave(r,p){
   let d=r.s.reserve.receiver
   const idx=d.crew.indexOf(p.id)
   if(idx===-1)return false
   d.crew.splice(idx,1)
   return true
 }
 function interact(r,p,m){
    if(!['northLog','tideBook','tideArch'].includes(m.id)||!free(r,p))return
    const s=r.s,o=s.reserve
    if(!s.temple){say(p,'На обложке три подвески. Ищите карту у солнечных птиц в храме.','sun');return true}
    if(m.id==='tideBook'){
      if(!o.log){o.log=true;progress.flag(r,'flightLog',28,'Смотритель Фёдор',5);update(r)}
      show(p,'tidePage');return true
    }
    if(!o.log){say(p,'Сначала прочтите дневник на столе в домике.','notebook-tabs');return true}
    if(m.id==='tideArch'){
      if(!o.opened){o.opened=Date.now();update(r)}
      show(p,o.sling?'rescueBag':'untie');return true
    }
    if(o.transmit){show(p,'voice17');return true}
    const d=o.receiver
    if(!d.crew.includes(p.id)){d.crew.push(p.id);update(r)}
    show(p,'tuner')
    return true
 }
 function released(r,p,o,now){
    for(let i=0;i<cords.length;i++){
       if(o.straps>>i&1||distance(cords[i].p,p.p)>1.658)continue
       o.straps|=1<<i
       remember(o.ropeCrew,p.id)
       progress.give(p,27,'Свободный конец',3,'line'+i)
       api.act(r,p,'peck')
       if(o.straps===7){
         o.drop=now
         note(r,'Сумка падает! Пролетите у самой воды, пока её не унесло.','waves')
       }else note(r,cords[i].name+' свободна.','scissors')
       update(r);return true
    }
    return false
 }
 function move(r,p,now){
    if(r.s.zone!==2)return
    const o=r.s.reserve
    if(!o.drop||o.sling||now-o.drop<fallTime*.857||!free(r,p))return
    if(!(p.flags&1)||distance(basket(o.drop,now),p.p)>1.702)return
    o.sling=now;remember(o.ropeCrew,p.id)
    progress.flag(r,'firstAid',114,'Тёплая сумка',15)
    send(p.ws,{t:'medal',id:'skimmer'})
    note(r,equipped(o)?'Сумка у нас. Бруно ждёт на вершине.':'За подкладкой грелка. Теперь найдите Бруно по радио.','backpack')
    update(r)
 }
 function packet(r,p,m){
    if(r.s.zone!==2)return
    const o=r.s.reserve,now=Date.now()
    if(m.t==='action'&&m.a==='peck'&&o.opened&&!o.drop&&free(r,p)&&!(p.ropeAt>now)){
       p.ropeAt=now+219
       if(released(r,p,o,now))return true
    }
    if(m.t!=='tune17')return
    if(m.a==='bye'){if(leave(r,p))update(r);return true}
    const d=o.receiver,i=m.i,j=d.crew.indexOf(p.id)
    if(o.transmit||!o.log||j<0||!near(r,p)||d.lock||m.stage!==d.stage)return true
    const q=carrier(o.seed,d.stage),n=d.crew.length
    if(now<p.tuningAt)return true
    p.tuningAt=now+44
    if(m.a==='turn'){
      if(!api.valid(i,0,q.lock.length-1)||dialOwn(i,n,q.channels)!==j||![1,-1].includes(m.step))return true
      d.knobs=dialNext(d.knobs,i,m.step)
      d.switches++;d.revision++
      remember(d.actors,p.id)
      if(dialDiff(q,d.knobs).done)d.lock=now+1529
    }else if(m.a==='hint'){
      if(!api.valid(m.band,-1,q.channels-1))return true
      let tip=dialTip(q,d.knobs,m.band)
      if(tip){
         d.tips++
         for(let id of d.crew){
           let a=r.list.get(id)
           if(a)send(a.ws,{t:'dialTip',...tip})
         }
      }
    }else return true
    update(r);return true
 }
 function tick(r,now){
   if(r.s.zone!==2)return
   const o=r.s.reserve,d=o.receiver
   if(o.transmit)return
   if(d.lock&&d.lock<=now){
      progress.flag(r,'band'+d.stage,68,'Передача · '+bands[d.stage],9)
      if(d.stage===2){
        o.transmit=now;d.crew=[]
        if(!d.tips)api.all(r,{t:'medal',id:'dial'})
        if(d.actors.length>=2)for(let id of d.actors){
           const p=r.list.get(id)
           if(p)send(p.ws,{t:'medal',id:'oscillation'})
        }
        note(r,equipped(o)?'Приём! На вершине над станцией ждут двое.':'Связь установлена. Нужна спасательная сумка с юга.','radio-tower')
      }else o.receiver=resetDial(o.seed,d.stage+1,d)
      update(r)
   }else if(d.crew.length){
      let n=d.crew.length
      d.crew=d.crew.filter(id=>near(r,r.list.get(id)))
      if(d.crew.length!==n)update(r)
   }
 }
 function save(r,s){
    const o=s.reserve,d=o?.receiver
    if(d)s.reserve={...o,receiver:{...d,crew:[],lock:d.lock?1:0}}
 }
 function zone(r){r.s.reserve.receiver.crew=[]}
 return {interact,leave,tick,move,save,packet,zone}
}
