const {zoneNames,rings,bow,dist}=require('./shared')
module.exports=api=>{
 const {say,note,update}=api
 const locked=(r,p)=>api.party?.busy(r,p)||api.pitch?.busy(r,p)||api.town?.busy(r,p)||api.rides?.busy(r,p)
 function reset(s){
   s.ready={}
   s.depart=0
   s.trip=null
 }
 function cancel(r,why){
   if(!r.s.trip)return
   reset(r.s)
   if(why&&r.list.size)note(r,why,'map')
 }
 function vote(r,p,to,via=''){
   const s=r.s,now=Date.now()
   if(!api.valid(to,0,2)||to===s.zone)return
   if(!via&&to>s.reached&&!s.trip)return say(p,to===1?'Сначала найдите выход из квартиры.':'Сначала пройдите кольца над Невой и найдите траулер.','lock-keyhole')
   if(via&&(s.zone!==0||to!==1||!s.open||!s.escape?.ready))return
   if(s.trip&&s.trip.to!==to)return say(p,'Другая птица уже предлагает перелёт. Нажмите U для ответа.','route')
   if(s.ready[p.id])return
   const busy=[...r.list.values()].find(q=>locked(r,q))
   if(busy)return say(p,'Сначала закончите занятие. Сейчас занят игрок '+busy.name+'.','hourglass')
   if(!s.trip){
     const fleet=r.list.size>1
     s.trip={to,via,by:p.id,name:p.name,all:false,start:now,until:now+45000}
     s.depart=s.trip.until
     if(fleet)note(r,p.name+' предлагает перелёт · '+zoneNames[to]+' · U','route')
   }
   s.ready[p.id]=true
   if([...r.list.keys()].every(id=>s.ready[id])){
     s.trip.all=true
     s.depart=now+1800
     note(r,'Стая в сборе. Следующая остановка — '+zoneNames[to]+'.','wind')
   }
 }
 function packet(r,p,m){
   if(m.t==='stay'){
     if(r.s.trip){cancel(r,p.name+' хочет остаться. Перелёт отложен.');update(r)}
     return true
   }
   if(m.t!=='journey')return
   if(!r.s.trip&&p.voteAfter>Date.now())return true
   if(!r.s.trip)p.voteAfter=Date.now()+350
   vote(r,p,m.to)
   update(r)
   return true
 }
 function join(r,p){
   if(!r.s.trip)return
   cancel(r,'Состав стаи изменился. Проголосуйте заново.')
   update(r)
 }
 function leave(r,p){
   if(r.s.trip)cancel(r,'Состав стаи изменился. Проголосуйте заново.')
 }
 function tick(r,now){
   const s=r.s,t=s.trip
   if(!t||s.depart>now)return
   if(t.all&&[...r.list.values()].every(q=>s.ready[q.id]&&!locked(r,q))){
     if(t.via){s.route=t.via;const ways=s.ways??=[];if(!ways.includes(t.via))ways.push(t.via)}
     reset(s)
     api.changeZone(r,t.to)
     return
   }
   cancel(r,'Не все успели собраться. Перелёт отложен.');update(r)
 }
 function unlock(r){
   const s=r.s
   if(s.zone!==1||s.rings<rings.length||!s.beacon)return
   api.progress.flag(r,'skyRoute',94,'Курс на заповедник',13)
   note(r,'Нужен борт МРС-17. Ищите траулер за маяком!','ship')
 }
 function move(r,p,now){
   const s=r.s
   if(s.zone!==1||s.reachedPort||s.rings<rings.length||!s.beacon)return
   if(p.flags&1||Math.abs(p.p[1]-bow[1])>.17||dist(p.p,bow)>1.202||locked(r,p)){
      p.aboard=0;return
   }
   p.aboard||=now
   if(now-p.aboard<402)return
   s.reached=2;s.reachedPort=true
   api.progress.flag(r,'captainZ',44,'Морской волк',7)
   note(r,'Путь в заповедник открыт! Для перелёта нажмите U.','tree-palm')
   api.all(r,{t:'medal',id:'stowaway'})
   update(r)
 }
 return {packet,tick,vote,join,leave,unlock,move,zone(r){reset(r.s)},save(r,state){state.trip=null}}
}
