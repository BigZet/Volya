const {sites,available}=require('./shared')
const {store}=require('./escapeOrderRules.js')
const {initialShaft}=require('./escapeShaftRules.js')
const {freshBalcony}=require('./escapeWindowRules.js')
const {escapeInitial}=require('./escapeShared.js')
const {sketch}=require('./escapePencilRules.js')
const {posts,stationName,band,alignScope,match,chartOf,clockOf,turnClock,activeAt,hasCrew,jobs,guessEnd}=require('./escapeRules.js')

const rewardTitles={
 look0:'Маяк',look1:'Дымовая труба',look2:'Мануфактура',map:'Картограф',alarm:'Секрет часов',
 tv:'Кошачьи рейтинги',relay:'Замкнутая цепь',lift:'Три фиксатора',ties:'Лишние стяжки',
 pairs:'Бюро носков',drain:'Большая стирка',duct:'В поднебесье труб',exhaust:'Крыша рядом',
 purge0:'Первый клапан',purge1:'Второй клапан',purge2:'Третий клапан',
 mail1:'Мышиная почта · I',mail2:'Мышиная почта · II',mail3:'Мышиная почта · III',
 dial:'Домофон',stamp:'Чистый штемпель',voice1:'На связи',voice2:'Человеческий голос',buy:'Идеальная корзина',
 pack:'Плотная укладка',washers:'Четыре шайбы',doubleShadow:'Артисты',allShadows:'Театр теней'
}

// Shared stations are server-authoritative. Only the role at a station may
// manipulate its controls. Presence and short-lived holds never persist.
module.exports=function(api){
 const {send,all,say,note,act,valid,closeTo,update,progress}=api
 const extra=[]
 function ensure(s){
  if(!s.escape?.seed)s.escape=escapeInitial()
  s.escape.bal??=freshBalcony()
  s.escape.duct??=initialShaft()
  s.escape.shop??=store()
  return s.escape
 }
 function award(r,id){all(r,{t:'medal',id})}
 function clearWind(x){x.wind=0;x.wound=[]}
 function unseat(r,p){
  const x=r.s.escape
  if(!x?.stations?.[p.id])return false
  const id=x.stations[p.id]
  delete x.stations[p.id]
  // A missing spring changes the set of controls. Never leave the
  // remaining bird waiting out a timer for somebody who disconnected.
  if(x.wind&&posts.includes(id)&&!activeAt(x,id))clearWind(x)
  for(const module of extra)module.unseat?.(r,p,id)
  return true
 }
 function seat(r,p,id,dialog){
  const x=r.s.escape
  if(x.stations[p.id]!==id){
   unseat(r,p);x.stations[p.id]=id
   act(r,p,'use',id)
  }
  update(r)
  send(p.ws,{t:'modal',id:dialog||id})
 }
 function error(p,message,icon='info'){
  say(p,message,icon)
  return true
 }
 function stage(r,p,key,text,xp,shells,icon='sparkles'){
  const title=key.startsWith('platter-')?'Дискотека в кастрюле':rewardTitles[key]||text
  if(progress.flag(r,'esc-'+key,xp,title,shells)){
   note(r,text,icon)
   all(r,{t:'esSuccess',id:key,who:p.id})
  }
 }
 function common(r,p,id,a,v,now){
  const x=r.s.escape,n=r.list.size
  if(a==='pan'&&id==='escapeScope'&&!x.decoded){
   if(r.list.size<2||now<(p.esPan||0)||!Array.isArray(v)||!valid(v[0],0,255)||!valid(v[1],0,255))return
   p.esPan=now+128
   all(r,{t:'esPan',by:p.id,u:v[0],v:v[1]})
   return
  }
  if(a==='read'&&id==='escapeScope'){
   if(!v||!valid(v.i,0,2)||![v.x,v.y,v.zoom,v.focus].every(Number.isFinite))return
   if(v.x<0||v.x>1||v.y<0||v.y>1||v.zoom<1||v.zoom>6||v.focus<0||v.focus>100)return
   if(!alignScope(x.seed,v,v.i).ready)return error(p,'Огонёк не в фокусе. Совместите его с кругом и наведите резкость.','telescope')
   if(x.signals[v.i])return
   x.signals[v.i]=true
   x.count=x.signals.filter(Boolean).length
   stage(r,p,'look'+v.i,band[v.i].name+' · принята отметка '+x.count+'/3',18,2,'telescope')
   return update(r)
  }
  if(a==='pencil'&&Array.isArray(v)&&v.length===2){
   if(sketch(x,id,v[0],v[1]))update(r)
   return
  }
  if(!x.decoded&&id==='escapePC'){
   if(a==='pin'&&Array.isArray(v)&&valid(v[0],0,2)&&valid(v[1],-1,48)){
    const [token,cell]=v
    const c=chartOf(x.seed)
    if(c.anchors.includes(cell)||c.blocks.includes(cell))return
    const old=x.marks.indexOf(cell)
    if(old>=0&&cell!==-1)x.marks[old]=-1
    x.marks[token]=cell
    return update(r)
   }
   if(a==='erase'){x.marks.fill(-1);return update(r)}
   if(a==='check'){
    if(x.count<3)return error(p,'Пока не хватает замеров. Найдите все огоньки на лоджии.','telescope')
    if(x.marks.includes(-1))return error(p,'Поставьте на карту все три знака.','map-pin')
    if(!hasCrew(x,n))return error(p,'Второй наблюдатель нужен у подзорной трубы.','users-round')
    if(now<(p.esCheck||0))return
    p.esCheck=now+510
    if(!match(chartOf(x.seed).marks,x.marks)){
     x.errors=Math.min(99,x.errors+1)
     act(r,p,'wrong',id)
     error(p,'Схема не сходится. Проверьте каждый отрезок по горизонтали и вертикали.','route')
     return update(r)
    }
    x.decoded=true;delete x.draft
    if(x.errors===0)award(r,'esAtlas')
    stage(r,p,'map','Маршрут прочитан. Теперь переведите будильник.',87,12,'map-pinned')
    return update(r)
   }
  }
  if(x.decoded&&!x.ready){
   const controls=jobs(x,n),required=[...new Set(controls)]
   if(a==='turn'&&Array.isArray(v)&&valid(v[0],0,2)&&[-1,1].includes(v[1])){
    if(id!==controls[v[0]])return error(p,'Этот вал поворачивают с другого поста.','cog')
    x.hands=turnClock(x.hands,v[0],v[1])
    clearWind(x)
    return update(r)
   }
   if(a==='wind'){
    if(!required.includes(id))return
    if(!match(clockOf(x.seed).target,x.hands))return error(p,'Сначала совместите все три стрелки с сигналом.','clock-3')
    if(!required.every(place=>activeAt(x,place)))return error(p,'Нужны дежурные у компьютера и будильника.','users-round')
    if(x.wind<=now){clearWind(x);x.wind=now+14000}
    if(x.wound.includes(id))return
    x.wound.push(id)
    if(guessEnd(x,required)){
     clearWind(x)
     x.ready=true;x.openedAt=now
     act(r,p,'alarm','escapeClock')
     stage(r,p,'alarm','Тайник Бруно открыт!',79,11,'alarm-clock')
     if(required.length===3)award(r,'esClock')
    }else{
     const missing=required.filter(k=>!x.wound.includes(k)).map(k=>stationName[k]).join(', ')
     note(r,'Заводите часы! Остались посты · '+missing,'alarm-clock')
    }
    return update(r)
   }
  }
 }
 const local={stage,seat,unseat,award,error}
 extra.push(require('./escapeBalcony.cjs')(api,local))
 extra.push(require('./escapeShaft.cjs')(api,local))
 extra.push(require('./escapeDelivery.cjs')(api,local))
 extra.push(require('./escapeForge.cjs')(api,local))
 extra.push(require('./escapePlatter.cjs')(api,local))
 extra.push(require('./escapeFilm.cjs')(api,local))
 const needsStory=new Set(['panel','window','post','phone','vent','escapeWash','bag'])
 function first(r,p,id){
  if(!r.s.escape?.ready&&needsStory.has(id)){
   seat(r,p,id,'escapeReminder')
   return true
  }
 }
 function interact(r,p,m){
  const s=r.s
  if(s.zone)return
  const x=ensure(s),id=m.id
  if(!s.open)return
  if(first(r,p,id))return true
  if(posts.includes(id)){seat(r,p,id);return true}
  return extra.some(mod=>mod.interact?.(r,p,m))
 }
 // Near a guarded route, leave unrelated calls (warp, shout, dash) alone.
 const routePowers={window:[0,5],panel:[5],vent:[4,5],phone:[3]}
 function ability(r,p,id){
  if(r.s.zone||!r.s.open)return
  if(routePowers[id]?.includes(p.bird)&&first(r,p,id))return true
  return extra.some(mod=>mod.ability?.(r,p,id))
 }
 function packet(r,p,m){
  if(r.s.zone||!r.s.open)return m.t==='escape'
  const x=ensure(r.s)
  if(m.t!=='escape'){
   if(m.t==='style'&&unseat(r,p))update(r)
   return extra.some(mod=>mod.packet?.(r,p,m))
  }
  const now=Date.now(),id=x.stations[p.id]
  if(!id||id!==m.id)return true
  if(m.a==='leave'){
   if(unseat(r,p))update(r)
   return true
  }
  if(!Object.hasOwn(sites,id)||!closeTo(p,id,.35)){
   unseat(r,p);send(p.ws,{t:'esLeave'});update(r);return true
  }
  p.esCredit=Math.min(22,(p.esCredit??22)+Math.max(0,now-(p.esLast??now))*.022)
  p.esLast=now
  if(p.esCredit<1)return true
  p.esCredit--
  if(typeof m.a!=='string'||m.a.length>32)return true
  if(m.a==='choose'&&x.ready&&['balcony','courier','shaft'].includes(m.v)){
   x.branch=m.v;update(r);return true
  }
  if(!extra.some(mod=>mod.play?.(r,p,id,m.a,m.v,now)))common(r,p,id,m.a,m.v,now)
  return true
 }
 function tick(r,now){
  if(r.s.zone||!r.s.open)return
  const x=ensure(r.s)
  let dirty=false
  if(x.wind&&x.wind<=now&&!x.ready){
   clearWind(x);dirty=true
   note(r,'Пружина ослабла. Положение стрелок сохранилось.','alarm-clock')
  }
  for(const [pid,id]of Object.entries(x.stations)){
   const p=r.list.get(pid)
   if(!p){delete x.stations[pid];dirty=true;continue}
   if(!closeTo(p,id,.46)||api.party?.busy?.(r,p)){
    unseat(r,p);send(p.ws,{t:'esLeave'});dirty=true
   }
  }
  for(const module of extra)if(module.tick?.(r,now))dirty=true
  if(!x.triple&&r.s.window&&r.s.vent&&x.shop?.packed){
   x.triple=true;award(r,'esMachine');dirty=true
  }
  if(dirty)update(r)
 }
 function save(r,s){
  if(!s.escape)return
  s.escape={...s.escape,stations:{},wind:0,wound:[]}
  for(const module of extra)module.save?.(r,s)
 }
 function clear(r){
  const x=ensure(r.s);x.stations={};clearWind(x)
  for(const module of extra)module.clear?.(r)
  // Returning to a room should not resume a previous player's held switch,
  // approval or timed throw. Keep exactly the progress a save would retain.
  for(const p of r.list.values()){
   p.esPressure=0;p.esMagnet=false;p.esLine=false
  }
  save(r,r.s)
 }
 return {
  interact,ability,packet,tick,save,
  join(r,p){ensure(r.s);unseat(r,p)},
  leave(r,p){unseat(r,p)},
  zone(r,from,to){clear(r)}
 }
}
