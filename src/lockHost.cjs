const {level,control,tiltDefault,rangeFor,slopeNames,pathFor,roll,seated}=require('./tiltRules.js')
const {parcel}=require('./postalRules.js')
module.exports=function lockHost(api){
 const {send,say,note,update}=api
 function arrive(r,p){
   let s=r.s,d=s.attic
   const ok=s.alley.loftKey&&parcel(s)
   if(!ok){
    send(p.ws,{t:'modal',id:'checkKey'})
    return
   }
   if(d.chapter===3)return send(p.ws,{t:'modal',id:'band'})
   if(!d.crew.includes(p.id)){d.crew.push(p.id);update(r)}
   send(p.ws,{t:'modal',id:'lockwork'})
 }
 function present(r,p){
   return r.s.zone===1&&api.closeTo(p,'loftBox',.54)&&!api.party.busy(r,p)&&!api.rides.busy(r,p)
 }
 function remove(r,p){
   const d=r.s.attic
   if(!d||!d.crew.includes(p.id))return false
   d.crew.splice(d.crew.indexOf(p.id),1)
   return true
 }
 function interact(r,p,m){
   if(r.s.zone!==1)return
   if(m.id==='loftIn'){
     say(p,'Синий чемодан в глубине чердака, справа от узкого окна.','key-round')
     return true
   }
   if(m.id!=='loftBox')return
   if(present(r,p))arrive(r,p)
   return true
 }
 function packet(r,p,m){
   if(m.t!=='tilt')return
   const s=r.s,d=s.attic
   if(s.zone!==1||d.chapter===3||!d.crew.includes(p.id))return true
   if(m.a==='bye'){remove(r,p);update(r);return true}
   if(!present(r,p)||d.win)return true
   const now=Date.now()
   if(d.until>now||p.tiltAt>now)return true
   p.tiltAt=now+92
   const k=m.k,l=level(d.seed,d.chapter)
   if(m.a==='hint'){
      if((p.hintLock||0)>now)return true
      p.hintLock=now+641
      let route=pathFor(l,d.active,d.lever)
      d.hints++
      d.tip=route?route[0]:-1
      d.left=route?.length||0
      update(r)
      return true
   }
   if(m.a==='reset'){
     d.active=l.start.slice();d.lever=0;d.stops++
     d.stack=[];d.steps=0;d.dir=-1;d.until=now+235
   }else if(m.a==='undo'){
     const u=d.stack.pop()
     if(!u)return true
     d.active=u.slice(1);d.lever=u[0];d.stops++
     d.steps--;d.until=now+263;d.dir=-1
   }else if(m.a==='roll'&&api.valid(k,0,4)&&m.n===d.n){
     if(!control(d,p.id,k)){
       say(p,'Эту часть механизма держит другая птица.','users')
       return true
     }
     let q=roll(l,d.active,d.lever,k)
     if(!q){
       send(p.ws,{t:'lockStop',lever:k===4})
       return true
     }
     if(!d.by.includes(p.id)&&d.by.length<30)d.by.push(p.id)
     d.stack.push([d.lever,...d.active]);if(d.stack.length>80)d.stack.shift()
     d.dir=k;d.steps++;d.until=now+rangeFor(l,d.active,k,q.active)
     d.active=q.active;d.lever=q.lever
     if(seated(l,d.active))d.win=d.until+1127
   }else return true
   d.n++;d.tip=null;d.who=p.id;update(r)
   return true
 }
 function tick(r,now){
   const s=r.s,d=s.attic
   if(s.zone!==1||!d||d.chapter>=3)return
   if(d.win&&now>=d.win){
      d.win=0;d.best.push(d.steps)
      let perfect=d.steps===level(d.seed,d.chapter).turns&&!d.hints&&!d.stops
      api.progress.flag(r,'lock'+d.chapter,perfect?106:68,'Замок смотрителя · '+(d.chapter+1),perfect?16:9)
      if(d.by.length>1)for(let id of d.by){let p=r.list.get(id);if(p)send(p.ws,{t:'medal',id:'rollers'})}
      if(perfect)for(let id of d.by){let p=r.list.get(id);if(p)send(p.ws,{t:'medal',id:'engineer'})}
      d.chapter++
      if(d.chapter>=3){
         note(r,'На дне чемодана лежит кольцо № 17. Под ним — смятая карта ветров.','trophy')
         d.crew=[];d.stack=[]
         s.band=true
         for(let p of r.list.values())send(p.ws,{t:'medal',id:'attic'})
      }else{
         const l=level(d.seed,d.chapter)
         Object.assign(d,{lever:0,active:l.start.slice(),stack:[],dir:-1,by:[],n:d.n+1,hints:0,steps:0,stops:0})
      }
      update(r);return
   }
   if(!d.crew.length)return
   let old=d.crew.length
   d.crew=d.crew.filter(k=>r.list.has(k)&&present(r,r.list.get(k)))
   if(d.crew.length!==old)update(r)
 }
 function zone(r){let d=r.s.attic;if(d){d.crew=[];d.until=0}}
 function save(r,s){
   if(s.attic)s.attic={...s.attic,crew:[],until:0,win:s.attic.win?1:0}
 }
 return {zone,save,leave:remove,packet,interact,tick}
}
