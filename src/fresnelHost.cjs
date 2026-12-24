const {lamp,granted,align,mirrorPath}=require('./fresnelRules.js')
module.exports=function lighthouse(api){
 const {all,send,say,note,update}=api
 function present(r,p){
   return r.s.zone===1&&api.closeTo(p,'optics',.51)&&!api.party.busy(r,p)&&!api.rides.busy(r,p)
 }
 function leave(r,p){
   const d=r.s.lamp,i=d?.crew.indexOf(p.id)??-1
   if(i<0)return false
   d.crew.splice(i,1);return true
 }
 function interact(r,p,m){
   if(r.s.zone!==1||m.id!=='optics')return
   const s=r.s,d=s.lamp
   if(s.beacon){send(p.ws,{t:'modal',id:'lighthouse'});return true}
   if(!s.band||!s.vanes.every(Boolean)){
      say(p,!s.band?'На чердаке дома лежит карта ветров.':'Сначала запустите флюгеры на трёх крышах.','wind');return true
   }
   if(!present(r,p))return true
   if(!d.crew.includes(p.id)){d.crew.push(p.id);update(r)}
   send(p.ws,{t:'modal',id:'prism'});return true
 }
 function packet(r,p,m){
   if(m.t!=='prism')return
   const s=r.s,d=s.lamp
   if(s.zone!==1||s.beacon||!d.crew.includes(p.id))return true
   if(m.a==='bye'){if(leave(r,p))update(r);return true}
   const now=Date.now()
   if(!present(r,p)||d.win||p.irisAfter>now||m.stage!==d.stage)return true
   const i=m.i,q=lamp(d.seed,d.stage)
   p.irisAfter=now+64
   if(m.a==='mark'&&api.valid(i,0,q.cells.length-1)){
     d.focus=i;d.byWho=p.id;d.erase=now+4500
   }else if(m.a==='flip'&&api.valid(i,0,q.cells.length-1)){
     if(!granted(d,q,p.id,i)){
       d.focus=i;d.byWho=p.id;d.erase=now+4500
       update(r);return true
     }
     if((m.mask^d.mask)&q.weights[i])return true
     d.mask^=q.weights[i]
     d.history.push(i);if(d.history.length>80)d.history.shift()
     if(!d.by.includes(p.id)&&d.by.length<30)d.by.push(p.id)
     d.moves++;d.tip=d.focus=-1;d.n++
     if(align(q,d.mask))d.win=now+1438
   }else if(m.a==='reset'){
     d.mask=q.start;d.n++;d.moves=0;d.tip=d.focus=-1;d.history=[]
   }else if(m.a==='undo'&&d.history.length){
     d.mask^=q.weights[d.history.pop()];d.n++;d.moves--;d.tip=d.focus=-1
   }else if(m.a==='hint'){
     d.hints++;d.tip=mirrorPath(q,d.mask)[0]??-1
   }else return true
   update(r)
   return true
 }
 function tick(r,now){
   const s=r.s,d=s.lamp
   if(s.zone!==1||s.beacon||!d)return
   if(d.win&&now>=d.win){
     const l=lamp(d.seed,d.stage)
     d.win=0;d.best.push(d.moves)
     api.progress.flag(r,'optic'+d.stage,90,'Фонарь маяка · '+(d.stage+1),8)
     if(d.by.length>1){
       d.coop.push(d.stage)
       for(let id of d.by){
         let q=r.list.get(id)
         if(q)send(q.ws,{t:'medal',id:'lenses'})
       }
     }
     d.stage++;d.moves=0;d.n++;d.history=[];d.hints=0;d.focus=d.tip=-1;d.by=[]
     if(d.stage>=3){
       s.beacon=true;d.crew=[];s.rings=0
       api.news?.read?.(r,3)
       note(r,'Огни зажглись. Смотрите за лучом на Неве.','lamp')
       for(let p of r.list.values())send(p.ws,{t:'medal',id:'light'})
     }else d.mask=lamp(d.seed,d.stage).start
     update(r);return
   }
   if(d.crew.length){
     const old=d.crew.length
     d.crew=d.crew.filter(id=>r.list.has(id)&&present(r,r.list.get(id)))
     if(old!==d.crew.length)update(r)
   }
 }
 function save(r,s){if(s.lamp)s.lamp={...s.lamp,crew:[],win:s.lamp.win?1:0,focus:-1}}
 function zone(r){let d=r.s.lamp;if(d){d.crew=[];d.focus=-1}}
 return {tick,save,zone,packet,interact,leave}
}
