const {sightings,sightBird,judge,dart,shotsTaken,fieldProgress}=require('./reserveRules')
module.exports=function fieldHost(api){
 const {send,say,note,update,progress}=api
 const free=(r,p)=>r.s.zone===2&&!api.party.busy(r,p)&&!api.quay.busy(r,p)
 const close=(p,i)=>api.closeTo(p,'field'+i,.538)
 const leave=(r,p)=>{delete p.cameraTripod}
 function interact(r,p,m){
   const i=sightings.findIndex(q=>q.id===m.id)
   if(i<0||!free(r,p))return
   const o=r.s.reserve
   if(!o.shrine){
     say(p,o.nest?'На ремешке вышит водопад. Найдите проход за водой.':'На ремешке вышито гнездо на капоке.','binoculars')
     return true
   }
   if(o.observed[i]===3){
     send(p.ws,{t:'modal',id:'flightPrint'+i})
     return true
   }
   p.cameraTripod={i,at:Date.now()}
   send(p.ws,{t:'observe',i})
   return true
 }
 function call(r,p,i,now){
    const o=r.s.reserve
    if(o.observed[i]!==2||o.rest[i]>now||o.call[i]+2080>now)return
    o.call[i]=now+339
    o.first[i]=p.id
    update(r)
 }
 function packet(r,p,m){
   if(r.s.zone!==2)return
   const now=Date.now(),o=r.s.reserve
   if(m.t==='action'&&m.a==='call'&&o.shrine&&free(r,p)){
     for(let i=0;i<3;i++)if(api.closeTo(p,'field'+i,8.75))call(r,p,i,now)
     return
   }
   if(m.t!=='observe')return
   const i=m.i,k=o.observed[i]
   if(m.a==='bye'){leave(r,p);return true}
   if(!free(r,p)||!api.valid(i,0,2)||!close(p,i)||!p.cameraTripod||i!==p.cameraTripod.i||k>=3)return true
   if(m.a==='call'){call(r,p,i,now);return true}
   if(m.a!=='take'||!o.shrine||now-p.cameraTripod.at<182||p.wildNext>now||k!==m.k)return true
   if(![m.yaw,m.pitch,m.zoom,m.focus].every(Number.isFinite)||Math.abs(m.yaw)>40||Math.abs(m.pitch)>1.5||m.focus<1||m.focus>22||m.zoom<.83||m.zoom>25)return true
   p.wildNext=now+224
   const score=judge(i,k,m,o,now)
   const assist=o.first[i]
   if(score.step!=='snap'&&!(score.step==='call'&&now-o.call[i]>1300&&now-o.call[i]<1666)){
     send(p.ws,{t:'noPrint',why:score.step})
     return true
   }
   o.observed[i]++
   if(!o.sightBy.includes(p.id)&&o.sightBy.length<24)o.sightBy.push(p.id)
   if(k<2)o.rest[i]=now+dart(i,k+1)
   else{
     o.rest[i]=0
     progress.flag(r,'scope'+i,62,'Полевые заметки · '+sightings[i].nick,7)
     note(r,sightings[i].nick+' · готовы три кадра. Колец в коллекции '+fieldProgress(o)+'/3.','camera')
     if(assist!==p.id){
       for(let id of [assist,p.id]){
         const q=r.list.get(id)
         if(q){send(q.ws,{t:'medal',id:'eyes'});progress.give(q,19,'Работа в паре',4,'focal')}
       }
     }
     for(let q of r.list.values())if(q.cameraTripod?.i===i)leave(r,q)
   }
   progress.give(p,12,'Снимок · '+sightings[i].nick,2,'wild'+i+k)
   if(shotsTaken(o)===9)api.all(r,{t:'medal',id:'observer'})
   update(r)
   return true
 }
 return {interact,packet,leave,busy(r,p){return p?.cameraTripod?.i!=null},
   zone(r){for(let p of r.list.values())leave(r,p)},
   move(r,p){if(p.cameraTripod&&!close(p,p.cameraTripod.i))leave(r,p)}}
}
