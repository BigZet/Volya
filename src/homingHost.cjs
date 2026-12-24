const {distance,landmark}=require('./reserveRules')
const {equipped}=require('./rescueRules')
const {route,restNames,travel,airFrame,legMs,perchAt,tasks,tutorTurn,signNames,seats,segment,leaveAfter,lessonLead}=require('./homingRules')
const valid=e=>['preen','call','peck'].includes(e)
const remember=(list,id)=>{if(!list.includes(id)&&list.length<30)list.push(id)}
const grounded=p=>!(p.flags&1)
const perimeter=(n)=>n===0?3.29:n===seats?2.69:2.27
module.exports=function homingHost(api){
 const {all,send,note,progress,update,say}=api
 const free=(r,p)=>p&&r.s.zone===2&&!r.s.finished&&!api.party.busy(r,p)&&!api.field.busy(r,p)&&!api.quay.busy(r,p)
 const nearTop=(r,p)=>free(r,p)&&distance(p.p,landmark.high)<4.5
 const show=(p,id)=>send(p.ws,{t:'modal',id})
 function invite(r,p,m){
   if(!nearTop(r,p)||!api.closeTo(p,'highNest',.699))return
   const o=r.s.reserve
   if(o.train===2)return
   const now=Date.now()
   if(!grounded(p)){say(p,'Сядьте у гнезда, чтобы не напугать Плюшу. Наведитесь на край гнезда и нажмите Z.','birdhouse');return}
   const start=!o.tutors.length||!o.startCall
   if(!o.tutors.includes(p.id))o.tutors.push(p.id)
   o.train=1
   if(start||m.a==='show'&&now>o.startCall+1320){
      o.startCall=now+(start?1736:915)
      o.gesture=0
      if(!start)o.help++
   }
   update(r)
 }
 function interact(r,p,m){
   if(!free(r,p)||m.id!=='highNest')return
   const o=r.s.reserve
   if(!equipped(o)){say(p,'Плюша дрожит. Нужны грелка с арки и связь с лагерем.','snowflake');return true}
   if(o.train===2){
      say(p,'Ищите флажок на карте. Сядьте рядом с Плюшей и зовите её на F.','bird')
      return true
   }
   if(o.tutors.includes(p.id)&&o.train===1)invite(r,p,{a:'show'})
   else if(o.train===1&&o.tutors.length)invite(r,p,{a:'join'})
   else show(p,'plush')
   return true
 }
 function lesson(r,p,m,now){
    const o=r.s.reserve,s=segment(o,now)
    if(!o.tutors.includes(p.id)||s.demo||!grounded(p))return
    if(tutorTurn(o)!==p.id){
       if(!p.turnNudge||now-p.turnNudge>1341){
          say(p,'Сейчас отвечает '+(r.list.get(tutorTurn(o))?.name||'напарник')+'.','users');p.turnNudge=now
       }
       return
    }
    if(p.replyAt>now)return
    p.replyAt=now+281
    if(tasks(o.seed,o.lesson)[o.gesture]===m.a){
       o.gesture++
       remember(o.homeCrew,p.id)
       if(o.gesture===s.count){
          o.lesson++;o.gesture=0
          for(const id of o.tutors){
             const q=r.list.get(id)
             if(q)progress.give(q,31,'Доверие · '+o.lesson,6,'lesson'+o.lesson)
          }
          if(o.lesson===3){
            o.train=2;o.startCall=0;o.tutors=[]
            progress.flag(r,'foster',75,'Первый взмах',10)
            all(r,{t:'medal',id:'foster'})
            if(!o.errors&&!o.help)all(r,{t:'medal',id:'ear'})
            note(r,'Плюша готова! Позовите её на F со скалы.','bird')
          }else{
             o.startCall=now+2590
             for(const id of o.tutors){
               const q=r.list.get(id)
               if(q)say(q,'Поняла! Осталось уроков · '+(3-o.lesson)+'.','heart')
             }
          }
       }
    }else{
       o.errors++;o.gesture=0;o.startCall=now+1582
       for(const id of o.tutors){
          const q=r.list.get(id)
          if(q)say(q,'Плюша ждала другой жест. Посмотрите ещё раз.','eye')
       }
    }
    update(r)
 }
 function finish(r,p,now){
    const s=r.s,o=s.reserve
    s.finished=true;s.end=now
    remember(o.homeCrew,p.id)
    progress.flag(r,'flock17',240,'На воле!',57)
    all(r,{t:'medal',id:'finish'})
    if(o.bestCalls===2*seats)all(r,{t:'medal',id:'flightpath'})
    if(o.homeCrew.length>1)for(const id of o.homeCrew){
       const q=r.list.get(id)
       if(q)send(q.ws,{t:'medal',id:'kin'})
    }
    note(r,'Плюша с мамой. А у Бруно для вас сюрприз.','heart')
    update(r)
 }
 function escort(r,p,m,now){
   const o=r.s.reserve,idx=o.stops
   if(o.departed){
     if(m.a!=='call'||!(p.flags&1))return
     const air=airFrame(o,now)
     if(!air.open)return
     const mark=travel(o,now).p
     if(distance(p.p,mark)>10.042){
        if(distance(p.p,mark)<16)say(p,'Подлетите ближе к Плюше. Она не слышит.','wind')
        return
     }
     if(!o.echoes[air.phase]){
        o.echoes[air.phase]=p.id
        remember(o.homeCrew,p.id)
        progress.give(p,17,'Под крылом',2,'echo'+idx+'-'+air.phase)
        update(r)
     }
     return
   }
   const d=distance(perchAt(idx),p.p)
   if(d>perimeter(idx)||!grounded(p)){
      if(m.a==='call'&&d<8.64&&(!p.flockNudge||now-p.flockNudge>2200)){
        p.flockNudge=now
        say(p,d>perimeter(idx)?'Подойдите к Плюше поближе.':'Сядьте рядом с птицами на Z.','bird')
      }
      return
   }
   if(o.calm){
      if(m.a==='preen'){
         o.calm=false
         remember(o.homeCrew,p.id)
         note(r,'Плюша успокоилась и ждёт зова.','heart')
         update(r)
      }else if(m.a==='call')say(p,'Вначале успокойте Плюшу. Почистите перья на C.','feather')
      return
   }
   if(m.a!=='call'||now<(o.arrived||0)+688)return
   if(idx>=seats){finish(r,p,now);return}
   o.departed=now+leaveAfter
   remember(o.homeCrew,p.id)
   o.echoes=[];o.leader=p.id
   update(r)
 }
 function packet(r,p,m){
    if(!free(r,p)||!equipped(r.s.reserve))return
    let o=r.s.reserve
    if(m.t==='tutor'){
      if(m.a==='join'||m.a==='show')invite(r,p,m)
      else if(m.a==='exit'&&leave(r,p))update(r)
      return true
    }
    if(m.t!=='action'||!valid(m.a))return
    let now=Date.now()
    if(o.train===1&&nearTop(r,p))lesson(r,p,m,now)
    else if(o.train===2)escort(r,p,m,now)
 }
 function leave(r,p){
   const o=r.s.reserve,idx=o.tutors.indexOf(p.id)
   if(idx<0)return false
   o.tutors.splice(idx,1)
   if(!o.tutors.length){o.startCall=0;o.gesture=0}
   return true
 }
 function tick(r,now){
   const o=r.s.reserve
   if(r.s.zone!==2||r.s.finished||!o.train)return
   if(o.train===1){
      const n=o.tutors.length
      if(n){
        o.tutors=o.tutors.filter(id=>nearTop(r,r.list.get(id)))
        if(n>o.tutors.length){
          if(!o.tutors.length){o.gesture=0;o.startCall=0}
          update(r)
        }
      }
   }else if(o.departed&&o.stops<seats&&now>=o.departed+legMs(o.stops)+173){
      const count=o.echoes.filter(Boolean).length
      o.departed=0;o.leader='';o.arrived=now;o.stops++;o.bestCalls+=count;o.calm=count===0
      o.progressCalls.push(count)
      if(!o.calm){
        progress.flag(r,'pairedWing'+o.stops,21+count*9,restNames[o.stops],count*2)
      }
      note(r,o.calm?'Плюша утомилась. Сядьте рядом, пригладьте перья на C.':o.stops===seats?'Родное гнездо! Осталось позвать маму.':'Плюша села у флажка. Голосов в полёте · '+count+'/2.',o.calm?'feather':'bird')
      update(r)
   }
 }
 function zone(r){
    const o=r.s.reserve
    o.tutors=[];o.gesture=0;o.startCall=0;o.echoes=[];o.departed=0;o.leader=''
 }
 function save(r,s){
    if(!s.reserve)return
    s.reserve={...s.reserve,tutors:[],gesture:0,startCall:0,echoes:[],departed:0,leader:''}
 }
 return {invite,interact,packet,leave,save,zone,tick}
}
