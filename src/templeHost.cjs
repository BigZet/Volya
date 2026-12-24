const {altars,shotsTaken}=require('./reserveRules.js')
const {relief,newRelief,owner,toggleBridge,sound,islandTip,chapter}=require('./templeRules.js')
module.exports=function templeHost(api){
 const {note,progress,say,send,update,all}=api
 const crew=r=>r.s.reserve.island.crew
 const present=(r,p)=>p&&r.s.zone===2&&altars.some(k=>api.closeTo(p,k,.604))&&!api.party.busy(r,p)&&!api.field.busy(r,p)
 function leave(r,p){
   const d=r.s.reserve?.island
   if(!d||!d.crew.includes(p.id))return false
   d.crew=d.crew.filter(k=>k!==p.id)
   return true
 }
 function interact(r,p,m){
   if(!altars.includes(m.id)||!present(r,p))return
   const s=r.s,o=s.reserve,d=o.island
   if(s.temple){send(p.ws,{t:'modal',id:'templeOpen'});return true}
   if(shotsTaken(o)<9){
     say(p,'На рельефе нет трёх подвесок. Сначала сделайте снимки с полевых камер.','binoculars')
     return true
   }
   if(!d.crew.includes(p.id)){
      if(!d.paths.length)d.paths=newRelief(o.seed,d.stage)
      d.crew.push(p.id);update(r)
   }
   send(p.ws,{t:'modal',id:'temple'})
   return true
 }
 function packet(r,p,m){
    if(m.t!=='bridges')return
    if(r.s.zone!==2||r.s.temple)return true
    if(m.a==='bye'){
       if(leave(r,p))update(r)
       return true
    }
    const o=r.s.reserve,d=o.island,i=m.i,j=d.crew.indexOf(p.id)
    if(j<0||d.flash||d.stage!==m.stage||!present(r,p))return true
    const now=Date.now()
    if(p.bridgeAt>now)return true
    p.bridgeAt=now+53
    const q=relief(o.seed,d.stage)
    if(m.a==='flag'&&api.valid(i,0,q.points.length-1)){
       d.marks=d.marks.filter(([key,id])=>id!==p.id||key!==i)
       if(m.on)d.marks.push([i,p.id])
       d.pointed=i;d.by=p.id;d.until=now+3600
    }else if(m.a==='hint'){
       d.hints++;d.hint=islandTip(q,d.paths)
    }else if(m.a==='undo'){
       if(!d.log.length)return true
       const [idx,n]=d.log.pop()
       d.paths[idx]=n;d.moves=Math.max(0,d.moves-1);d.hint=-1;d.v++
    }else if(m.a==='clear'){
       if(d.crew.length>1&&d.v!==m.v)return true
       d.paths=newRelief(o.seed,d.stage);d.moves=0;d.hint=-1;d.log=[];d.marks=[];d.v++
    }else if(m.a==='build'&&api.valid(i,0,q.edges.length-1)){
       if(owner(q,i,d.crew.length)!==j){
          d.pointed=q.edges[i][0];d.by=p.id;d.until=now+3000;d.ask=i
          for(const id of d.crew){let b=r.list.get(id);if(b)send(b.ws,{t:'askBridge',i,by:p.id})}
          update(r);return true
       }
       if(m.value!==d.paths[i])return true
       let next=toggleBridge(q,d.paths,i,m.reverse?-1:1)
       if(!next){
          send(p.ws,{t:'bridgeCross',i})
          return true
       }
       d.log.push([i,d.paths[i]])
       if(d.log.length>155)d.log.shift()
       if(!d.actors.includes(p.id)&&d.actors.length<30)d.actors.push(p.id)
       d.paths=next;d.moves++;d.hint=-1;d.ask=-1;d.v++
       if(sound(q,d.paths))d.flash=now+1621
    }else return true
    update(r)
    return true
 }
 function tick(r,now){
   const s=r.s
   if(s.zone!==2||s.temple)return
   const o=s.reserve,d=o.island
   if(d.flash&&now>=d.flash){
     const n=d.stage,group=d.actors.length
     const perfect=!d.hints
     progress.flag(r,'river'+n,perfect?144:116,chapter[n],perfect?20:11)
     d.best.push([d.moves,d.hints,group]);d.stage++
     for(let id of d.actors){
       let p=r.list.get(id);if(p&&group>1)send(p.ws,{t:'medal',id:'menders'})
       if(p&&perfect&&n===2)send(p.ws,{t:'medal',id:'cartographer'})
     }
     Object.assign(d,{v:d.v+1,flash:0,marks:[],actors:[],history:[],log:[],hint:-1,hints:0,moves:0,ask:-1,pointed:-1,until:0})
     if(d.stage===3){
        s.temple=true;d.crew=[];d.paths=[]
        note(r,'В святилище проступил рисунок домика на дереве.','tree-palm')
        all(r,{t:'medal',id:'shrine'})
     }else d.paths=newRelief(o.seed,d.stage)
     update(r);return
   }
   if(!d.crew.length)return
   const n=d.crew.length
   d.crew=d.crew.filter(id=>present(r,r.list.get(id)))
   if(d.crew.length!==n)update(r)
 }
 function zone(r){
   const d=r.s.reserve?.island
   if(d){d.crew=[];d.marks=[];d.until=0}
 }
 function save(r,s){
   const o=s.reserve,d=o?.island
   if(d)s.reserve={...o,island:{...d,crew:[],marks:[],until:0,flash:d.flash?1:0}}
 }
 return {interact,packet,tick,zone,save,leave}
}
