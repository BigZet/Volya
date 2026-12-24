const {birds}=require('./shared')
const {activeAt}=require('./escapeRules.js')
const {store,shopPosts,shopVisits,operator,postmark,sealCorrect,speech,speechOwners,speechGoal,hitWord,rhythmScore,orderOf,correctOrder,hasLabels}=require('./escapeOrderRules.js')
const {bagOf,bagFits,packDone,assignment}=require('./escapePackRules.js')

module.exports=function(api,{seat,error,stage,award}){
 const {act,say,note,all,send,update,valid}=api
 const purchase=r=>r.s.escape.shop??=store()
 const dialog={phone:'escapeCall',post:'escapeTicket',escapeFridge:'escapeCooler',bag:'escapeBag'}
 const roleIndex=id=>shopPosts.indexOf(id)
 function open(r,p,id){
  const {s}=r,o=purchase(r),x=s.escape
  if(id==='bag'){
   if(!s.delivery||Date.now()<s.delivery)return error(p,'Курьер ещё едет.','shopping-bag')
   if(o.packed){api.depart(r,p,'Сумка курьера');update(r);return true}
  }
  if(id==='post')s.addressKnown=true
  if(id==='phone'&&p.bird!==3)return error(p,'Нужен голос жако. Смените птицу на B или читайте открытку у двери.','mic')
  if(id==='phone'&&p.bird===3){
   p.cool=Date.now()+450
   act(r,p,'skill',id,{mode:'open',cool:p.cool})
  }
  if(id!=='escapeFridge'||s.addressKnown)x.branch='courier'
  seat(r,p,id,dialog[id])
  return true
 }
 function interact(r,p,m){
  if(!shopVisits.includes(m.id))return
  return open(r,p,m.id)
 }
 function ability(r,p,id){
  if(id==='phone'&&p.bird===3)return open(r,p,id)
 }
 function stamp(r,p,id,a,v,now){
  const s=r.s,x=s.escape,o=x.shop,n=r.list.size
  if(id==='escapeFridge'||!s.addressKnown)return true
  if(!o.address){
   if(a!=='dial'||id!=='phone'||!Array.isArray(v)||v.length!==3||!v.every(k=>valid(k,0,9))||now<(p.esDial||0))return true
   p.esDial=now+415
   if(v.join('')!==s.address.join('')){
    act(r,p,'wrong',id)
    return error(p,'Домофон не отвечает. Сверьтесь с открыткой у входа.','phone-off')
   }
   o.address=true
   stage(r,p,'dial','Адрес принят. Осталась проверка на человечность.',21,3,'phone-call')
   update(r);return true
  }
  if(a==='ink'){
   if(!Array.isArray(v)||v.length<2||v.length>10||!valid(v[0],-1,1)||!v.slice(1).every(k=>valid(k,0,63)))return true
   const history=[]
   for(const i of v.slice(1))if(o.ink[i]!==v[0]){
    history.push([i,o.ink[i],v[0]])
    o.ink[i]=v[0]
   }
   if(history.length){
    p.esInk??=[];p.esInk.push(history)
    if(p.esInk.length>16)p.esInk.shift()
    o.stampReady=0
    o.sign={cell:v.at(-1),id:p.id,until:now+1700}
    update(r)
   }
   return true
  }
  if(a==='undoInk'){
   const last=p.esInk?.pop()
   if(!last)return true
   for(let [i,old,next]of last)if(o.ink[i]===next)o.ink[i]=old
   o.stampReady=0;o.sign=null;update(r);return true
  }
  if(a!=='approve'||now<(p.esVerify||0))return true
  if(!operator(x,n))return error(p,'Два поста для штемпеля. Один у телефона, второй у двери.','users-round')
  p.esVerify=now+552
  if(!sealCorrect(postmark(x.seed),o.ink)){
   o.blots++
   act(r,p,'wrong',id)
   say(p,'Узор не совпал. Проверьте длину групп и промежутки.','stamp')
   update(r);return true
  }
  o.stampReady|=n===1?3:1<<roleIndex(id)
  if(o.stampReady===3){
   o.sealed=true;o.sign=null
   stage(r,p,'stamp','Марка восстановлена! На связи оператор доставки.',55,9,'stamp')
  }else note(r,'Узор совпал. Подтвердите марку на втором посту.','stamp')
  update(r);return true
 }
 function stopTalk(r,why){
  const o=purchase(r)
  o.speaking=0;o.voiceReady=0
  r.esTalk=null;all(r,{t:'esTalk',data:null})
  if(why)note(r,why,'phone-off')
 }
 function startTalk(r,now){
  const {escape:x}=r.s,o=x.shop
  const owners=speechOwners(x,r.list.size)
  if(!owners.every(k=>r.list.has(k)))return
  o.speaking=now+2250;o.report=null
  const wordbook=speech(x.seed,o.call,o.slow)
  r.esTalk={since:o.speaking,owners,wordbook,tracks:owners.map(()=>({yes:0,extra:0,lost:0,active:false})),last:0,sendAt:0}
  for(let k of owners){const q=r.list.get(k);q.esLine=false;q.esMic=0}
  note(r,'Разговор начнётся через две секунды.','phone-call')
 }
 function call(r,p,id,a,v,now){
  const x=r.s.escape,o=x.shop
  if(id==='escapeFridge')return true
  if(a==='speak'&&o.speaking&&valid(v,0,1)){
   p.esMic=now;p.esLine=!!v;return true
  }
  if(o.speaking)return true
  if(a==='slow'){
   o.slow=!o.slow;o.voiceReady=0;update(r);return true
  }
  if(a==='call'){
   const owners=speechOwners(x,r.list.size)
   if(!operator(x,r.list.size))return error(p,'Пусть напарник откроет открытку у двери.','users-round')
   if(!owners.includes(p.id))return error(p,'Линию уже заняли. Попросите передать вам управление.','phone-call')
   o.voiceReady=(o.voiceReady||0)|(r.list.size===1?3:1<<roleIndex(id))
   if(o.voiceReady===3)startTalk(r,now)
   update(r)
  }
  return true
 }
 function tick(r,now){
  const t=r.esTalk
  if(!t)return false
  const x=r.s.escape,o=x.shop
  const owners=speechOwners(x,r.list.size)
  if(!o.speaking||owners.length!==t.owners.length||owners.some((id,i)=>id!==t.owners[i]||!r.list.has(id))){
   stopTalk(r,'Связь прервалась. Повторите последнюю фразу.')
   return true
  }
  const age=now-t.since
  if(age>=0){
   for(let index=0;index<owners.length;index++){
    const q=r.list.get(owners[index]),track=t.tracks[index]
    const held=!!q.esLine&&now-q.esMic<580
    const segments=index===0?t.wordbook.speech:t.wordbook.noise
    const active=hitWord(segments,age-60)
    if(held&&active)track.yes++
    if(!held&&active)track.lost++
    if(held&&!active)track.extra++
    track.active=held
   }
  }
  if(now>t.sendAt){
   t.sendAt=now+103
   all(r,{t:'esTalk',data:t.tracks.map(q=>({down:q.active,score:rhythmScore(q)}))})
  }
  if(age<t.wordbook.total)return false
  const report=o.report=t.tracks.map(rhythmScore)
  const success=report.every(score=>score>=speechGoal(x))
  stopTalk(r)
  const p=r.list.get(owners[0])
  if(success){
   o.call++
   stage(r,p,'voice'+o.call,o.call===2?'Оператор принял вызов. Можно выбирать продукты.':'«Да, вас прекрасно слышно». Продолжайте!',33,4,'mic')
  }else{
   o.failures++
   act(r,p,'wrong','phone')
   note(r,'«Кажется, у вас там попугай». Повторите фразу или снизьте темп.','mic-off')
  }
  return true
 }
 function order(r,p,id,a,v,now){
  const {s}=r,x=s.escape,o=x.shop
  const selected=orderOf(x.seed)
  if(a==='cart'&&id==='phone'){
   if(!valid(v,0,11))return true
   if(o.cart.includes(v))o.cart.splice(o.cart.indexOf(v),1)
   else if(o.cart.length<6)o.cart.push(v)
   else return error(p,'В сумку войдёт шесть покупок. Уберите товар из корзины.','shopping-bag')
   o.ok=[];update(r);return true
  }
  if(a==='circle'&&valid(v,0,11)){
   if((p.esRing||0)>now)return true
   p.esRing=now+390
   o.ring={id:v,until:now+9600,who:p.id}
   update(r);return true
  }
  if(a!=='pay'||now<(p.esPay||0))return true
  p.esPay=now+520
  const n=r.list.size
  const needs=n===1?['phone']:['phone','post',...(hasLabels(x,n)?['escapeFridge']:[])]
  if(!needs.includes(id))return error(p,'Жако принимает заказ по телефону.','phone-call')
  if(!needs.every(k=>activeAt(x,k)))return error(p,'Попросите друга встать у открытки, а жако — у телефона.','users-round')
  if(!correctOrder(selected,o.cart)){
   o.mistakes++;o.ok=[]
   act(r,p,'wrong',id)
   note(r,'Заказ не подходит. Сверьте группы товаров, вес и сумму со скидкой.','shopping-basket')
   update(r);return true
  }
  if(!o.ok.includes(id))o.ok.push(id)
  if(!needs.every(k=>o.ok.includes(k))){
   note(r,'Корзина в порядке. Подтвердите заказ со всех постов.','check')
   update(r);return true
  }
  s.delivery=now+10800;o.ring=null
  stage(r,p,'buy','Курьер уже в пути. Сбор у двери!',53,7,'shopping-bag')
  update(r)
  return true
 }
 function pack(r,p,a,v,now){
  const {s}=r,x=s.escape,o=x.shop
  if(!s.delivery||now<s.delivery||o.packed)return true
  const {mine,seat:seatId,active}=assignment(x,r.list.size,p.id)
  if(seatId<0)return true
  if(a==='parcel'){
   if(!Array.isArray(v)||v.length!==3||!valid(v[0],0,5)||!valid(v[1],-1,35)||!valid(v[2],0,3))return true
   const [piece,cell,rotation]=v
   if(!mine(piece))return error(p,'Эта упаковка у напарника.','users-round')
   if(cell<0)o.tray[piece]=null
   else{
    if(!bagFits(bagOf(x.seed),o.tray,piece,cell,rotation))return error(p,'Здесь тесно. Поверните коробку на R.','rotate-cw')
    o.tray[piece]=[cell,rotation]
   }
   act(r,p,'tick','bag');update(r)
  }
  if(a==='zip'){
   if(!packDone(bagOf(x.seed),o.tray))return error(p,'Разместите все шесть коробок внутри.','package-open')
   if(r.list.size>1&&active.length<2)return error(p,'У сумки два бегунка. Второй игрок должен заглянуть в сумку.','users-round')
   o.packed=true
   stage(r,p,'pack','Сумка готова! Внутри есть место для всей стаи.',71,10,'shopping-bag')
   update(r)
  }
  return true
 }
 return {
  interact,ability,tick,
  play(r,p,id,a,v,now){
   if(!shopVisits.includes(id))return
   const x=r.s.escape,o=purchase(r)
   if(!x.ready)return true
   if(id==='bag')return pack(r,p,a,v,now)
   if(r.s.delivery||id==='phone'&&p.bird!==3)return true
   if(!o.sealed)return stamp(r,p,id,a,v,now)
   if(o.call<2)return call(r,p,id,a,v,now)
   return order(r,p,id,a,v,now)
  },
  unseat(r,p,id){
   if(!shopPosts.includes(id))return
   const x=r.s.escape,o=purchase(r)
   p.esLine=false
   if(!activeAt(x,id)){
    o.stampReady&=~(1<<roleIndex(id));o.voiceReady=0
    o.ok=o.ok.filter(k=>k!==id)
   }
  },
  save(r,s){
   if(s.escape.shop)s.escape.shop={...s.escape.shop,ok:[],voiceReady:0,stampReady:0,speaking:0,ring:null,sign:null}
  },
  clear(r){if(r.esTalk)stopTalk(r)}
 }
}
