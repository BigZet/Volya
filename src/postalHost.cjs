const {postLayout,postScore,dispatch,firstFree,letterArc,progressOf,roofPosts}=require('./postalRules')
const {dist}=require('./shared')
const inactive=(api,r,p)=>api.party?.busy(r,p)||api.rides?.busy(r,p)||api.alley?.busy(r,p)||api.quay?.busy(r,p)
module.exports=function postalHost(api){
 const {send,say,update,note,valid}=api
 const ensure=r=>r.s.postal??=dispatch()
 const active=r=>r.postFlights??=[]
 const stamp=(p,id)=>send(p.ws,{t:'medal',id})
 const inRoom=(d,p)=>d.crew.includes(p.id)
 function setQuiet(r,p,on){
  const d=r.s.postal
  if(!d)return false
  let k=d.crew.indexOf(p.id)
  if(on===false||k>=0){if(k>=0){d.crew.splice(k,1);return true}return false}
  d.crew.push(p.id);return true
 }
 function interact(r,p,m){
  if(r.s.zone!==1)return
  if(m.id==='letterpress'){
    if(inactive(api,r,p))return true
    const d=ensure(r)
    if(!d.sorted&&!inRoom(d,p)){setQuiet(r,p,true);update(r)}
    send(p.ws,{t:'modal',id:'airmail'})
    return true
  }
  if(/^mailSlot[0-5]$/.test(m.id)){
   const d=ensure(r),i=Number(m.id.at(-1))
   if(d.delivery[i]===p.id)say(p,'Отлетите на 4–15 метров, зажмите E и наведите дугу в корзину.','mail')
   else if(d.delivery[i]==='+')say(p,roofPosts[i][4],'mail-open')
   else if(d.sorted)send(p.ws,{t:'modal',id:'airmail'})
   else say(p,'Пока пусто. Ищите синий ящик на стене почтамта.','mails')
   return true
  }
 }
 function boardAction(r,p,m,d){
  if(!inRoom(d,p)||!api.closeTo(p,'letterpress',.4))return
  let {key,clues,start}=postLayout(d.seed)
  let a=m.i,b=m.j
  const rev=()=>{d.moves++;d.wrong=0}
  if(m.a==='swap'&&valid(a,0,11)&&valid(b,0,11)&&a!==b&&Math.floor(a/6)===Math.floor(b/6)){
    if(d.hints.includes(a)||d.hints.includes(b))return
    if(d.board[a]!==m.x||d.board[b]!==m.y)return say(p,'Друг уже переставил это письмо. Попробуйте ещё раз.','repeat')
    ;[d.board[a],d.board[b]]=[d.board[b],d.board[a]];rev()
  }else if(m.a==='mark'&&valid(a,0,clues.length-1)){
    d.pencil=d.pencil.includes(a)?d.pencil.filter(k=>k!==a):d.pencil.concat(a)
  }else if(m.a==='broadcast'&&valid(a,0,clues.length-1)){
    d.sent??=[]
    if(d.sent.includes(a))return
    d.sent.push(a)
  }else if(m.a==='sort'){
    const count=postScore(d.board,clues).filter(n=>!n).length
    d.wrong=count;d.trials++
    if(count>0){
     for(let q of d.crew)if(r.list.has(q))send(r.list.get(q).ws,{t:'postNote',bad:count})
    }else{
      d.sorted=true
      if(d.crew.length>=2)for(let id of d.crew){let q=r.list.get(id);if(q)stamp(q,'press')}
      d.crew=[];api.progress.flag(r,'stamps',106,'Разобрали письма',13)
      note(r,'Записка Бруно оказалась в двойном дне. Агент № 17 ждёт шесть ответов.','mail')
    }
  }else if(m.a==='ask'&&d.asks<4){
    // Give away one position from the first broken constraint, never a valid tile.
    const scores=postScore(d.board,clues)
    const pick=clues.find((v,k)=>!scores[k])
    if(!pick)return say(p,'Почтмейстер довольно кивает. Проверьте всю почту.','check')
    const item=[pick[0],pick[1]].find(v=>key.indexOf(v)!==d.board.indexOf(v))
    const j=key.indexOf(item),k=d.board.indexOf(item)
    if(j<0||k<0||k===j)return
    d.asks++;d.hints.push(j)
    ;[d.board[j],d.board[k]]=[d.board[k],d.board[j]];rev()
  }else return
  update(r)
 }
 function give(r,p,i){
   const d=r.s.postal
   if(i<0||d.delivery[i]||d.delivery.includes(p.id))return
   d.delivery[i]=p.id
   d.handed[i]=false
   d.partner[i]=''
   send(p.ws,{t:'postStart',i})
   return true
 }
 function packet(r,p,m){
  if(m.t!=='postal')return
  if(r.s.zone!==1)return true
  const d=ensure(r)
  if(m.a==='bye'){
    if(setQuiet(r,p,false))update(r)
    return true
  }
  if(inactive(api,r,p))return true
  let now=Date.now()
  if((p.nextPostal||0)>now)return true
  p.nextPostal=now+(m.a==='sort'||m.a==='ask'?312:57)
  if(!d.sorted){boardAction(r,p,m,d);return true}
  let i=d.delivery.indexOf(p.id)
  if(i<0){
    if(m.a==='take'&&valid(m.i)&&give(r,p,m.i))update(r)
    return true
  }
  if(active(r).some(x=>x.i===i))return true
  if(m.a==='return'){d.delivery[i]='';d.partner[i]='';update(r);return true}
  if(m.a==='pass'){
    let q=[...r.list.values()].filter(q=>q!==p&&!d.delivery.includes(q.id)&&!inactive(api,r,q)&&dist(p.p,q.p)<12.3).sort((x,y)=>dist(x.p,p.p)-dist(y.p,p.p))[0]
    if(q){
     d.delivery[i]=q.id;d.handed[i]=true;d.partner[i]=p.id;d.hops++
     note(r,p.name+' передаёт письмо! Принимает '+q.name+'.','mail')
     api.all(r,{t:'postPass',i,a:p.p,b:q.p})
     send(q.ws,{t:'postStart',i})
     update(r)
    }else say(p,'Друг со свободным клювом должен быть рядом, в пределах 12 м.','users')
    return true
  }
  if(m.a==='toss'&&Number.isFinite(m.yaw)&&Number.isFinite(m.pitch)&&Math.abs(m.yaw)<=12.57&&Math.abs(m.pitch)<=1.5){
    let arc=letterArc(i,p.p,m.yaw,m.pitch,now,d.handed[i])
    if(arc.issue){say(p,arc.issue,'mail');return true}
    active(r).push({...arc,id:p.id,until:now+arc.duration*1000})
    api.all(r,{t:'postToss',arc,id:p.id})
  }
  return true
 }
 function tick(r,now){
   if(r.s.zone!==1||!r.s.postal)return
   let d=r.s.postal
   if(!d.sorted){
     if(!d.crew.length)return
     let old=d.crew.length
     d.crew=d.crew.filter(k=>r.list.has(k)&&api.closeTo(r.list.get(k),'letterpress',.5))
     if(old!==d.crew.length)update(r)
     return
   }
   if(!r.postFlights?.length)return
   let list=active(r),dirty=false
   for(let k=list.length-1;k>=0;k--){
     let {id,i,hit,until,miss,dist}=list[k]
     if(now<until)continue
     list.splice(k,1)
     let p=r.list.get(id)
     if(!p||d.delivery[i]!==id)continue
     dirty=true
     if(!hit){
       d.strikes[i]=(d.strikes[i]||0)+1
       send(p.ws,{t:'postNote',miss,i})
       continue
     }
     const titles=roofPosts[i]
     d.delivery[i]='+'
     d.score[i]=Number(miss.toFixed(2))
     const n=progressOf(d),plus=miss<.321
     if(!d.strikes[i])d.aces++
     if(plus)d.stars++
     const bag=p.stats.bag
     bag.stamp=Math.min(99,(bag.stamp||0)+1)
     api.progress.give(p,plus?49:31,titles[0]+' · письмо доставлено',plus?10:6,'post'+i)
     if(plus)stamp(p,'postmark')
     if(d.handed[i]){
       const q=r.list.get(d.partner[i])
       if(q){api.progress.give(q,32,'С клюва на клюв',5,'handPost'+i);stamp(q,'wingmail')}
       stamp(p,'wingmail')
     }
     send(p.ws,{t:'postNote',won:true,i,plus})
     note(r,titles[0]+' · Доставлено '+n+'/6','mail-open')
     if(n===6){
       api.progress.flag(r,'mail',89,'Письма с крыш',12)
       for(let person of r.list.values())stamp(person,'postal')
     }else{
       const next=firstFree(d,p.p)
       if(next!==-1)give(r,p,next)
     }
   }
   if(dirty)update(r)
 }
 function release(d,p){
   if(!d)return
   d.crew=d.crew.filter(id=>id!==p.id)
   d.delivery=d.delivery.map(id=>id===p.id?'':id)
 }
 function leave(r,p){
   release(r.s.postal,p)
   if(r.postFlights)r.postFlights=r.postFlights.filter(x=>x.id!==p.id)
 }
 function zone(r,from,to){
   let d=ensure(r)
   r.postFlights=[];d.crew=[];d.delivery=d.delivery.map(id=>id==='+'?id:'')
 }
 function save(r,s){
   if(s.postal)s.postal={...s.postal,crew:[],delivery:s.postal.delivery.map(id=>id==='+'?id:''),partner:[],handed:[]}
 }
 return {packet,zone,leave,save,tick,interact}
}
