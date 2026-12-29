const {newRoutine,trace,pairFinish,pointTo}=require('./balletRules')
const errors={closer:'Начните бочку ближе к центру ленты',mirror:'Не та сторона. Смотрите на стрелки у ленты',full:'Нужен целый оборот в движении',low:'Подлетите ближе к Неве и начните свечу ниже 6 м',speed:'Сначала наберите скорость, затем жмите 2'}
module.exports=api=>{
 const {send,note,say,all,grantHat,progress}=api
 function active(q){return q?.ballet&&!q.ballet.off&&q.ballet.act<6}
 function airspace(r,p){
  return r.s.zone===1&&!r.s.depart&&!p.grabbed&&!api.town?.busy(r,p)&&!api.party?.busy(r,p)&&!api.rides?.busy(r,p)
 }
 function listing(r,recipient){
  const show=[...r.list.values()].filter(active).map(p=>[p.id,p.ballet.lane])
  const m={t:'ballet',show}
  if(recipient)send(recipient.ws,m)
  else all(r,m)
 }
 function state(p){
  const a=p.ballet
  send(p.ws,{t:'ballet',pilot:a&&!a.off?{lane:a.lane,i:a.act,m:a.measure,partner:a.mirror}:null})
 }
 function award(p,id,xp,coins,title){
  if(progress.give(p,xp,title,coins,'ballet:'+id))send(p.ws,{t:'medal',id})
 }
 function packet(r,p,m){
  if(m.t!=='ballet')return
  const now=Date.now()
  if(p.showAt>now)return true
  p.showAt=now+384
  if(active(p)){
   p.ballet.off=true;p.ballet.prev=null
   say(p,'Балет приостановлен. Нажмите 4, чтобы вернуться к фигуре.','feather')
  }else if(!airspace(r,p)){
   say(p,'Программа доступна в свободном полёте над Петербургом.','wind')
   return true
  }else{
   if(!p.ballet||p.ballet.act>=6){
    let balance=0
    for(let q of r.list.values())if(active(q))balance+=q.ballet.lane?-1:1
    p.ballet=newRoutine(balance>0?1:0,now)
   }
   p.ballet.off=false;p.ballet.last=now
  }
  listing(r);state(p)
  return true
 }
 function finale(r,p,now){
  const a=p.ballet
  listing(r)
  all(r,{t:'ballet',final:p.id,at:now,loc:p.p})
  grantHat(p,23)
  award(p,'ballet',226,25,'Балет над Невой')
  note(r,p.name+' садится на палубу «Кита» под аплодисменты!','sparkles')
 }
 function advance(r,p,now){
  const a=p.ballet
  state(p)
  if(a.act===6)finale(r,p,now)
  else{
   const mark=pointTo(a.act-1,a.lane)
   all(r,{t:'ballet',hit:p.id,lane:a.lane,n:a.act,loc:a.act>2?p.p:mark})
   if(a.act===3)progress.give(p,36,'Вираж у ленты',3,'ballet:turn')
  }
 }
 function move(r,p,now){
  if(!active(p))return
  const a=p.ballet
  if(!airspace(r,p)){a.off=true;a.prev=null;listing(r);state(p);return}
  let result=trace(a,p,now)
  if(result<0){say(p,errors[a.reason],'wind');return}
  if(result===1||a.act===2&&Math.abs(a.revolution||0)>2.789){
   for(const q of r.list.values()){
    if(!active(q)||p===q)continue
    const duet=pairFinish(a,q.ballet,now)
    if(!duet)continue
    for(const pilot of [p,q]){
     award(pilot,'balletPair',106,16,duet==='wreath'?'Двойная спираль':'Зеркальная пара')
     send(pilot.ws,{t:'ballet',duet})
    }
    if(duet==='wreath'){result=1;advance(r,q,now)}
    else state(q)
    break
   }
  }
  if(result===1)advance(r,p,now)
  else if(a.act>1&&a.measure!==a.sent&&now-a.last>=94){
   a.sent=a.measure;a.last=now;state(p)
  }
 }
 function join(r,p){if(r.s.zone===1&&[...r.list.values()].some(active))listing(r,p)}
 function leave(r,p){if(active(p)){p.ballet=null;listing(r)}}
 function zone(r){for(const p of r.list.values())p.ballet=null}
 return {move,packet,join,leave,zone}
}
