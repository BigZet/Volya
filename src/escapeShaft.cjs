const {birds}=require('./shared')
const {activeAt,mod}=require('./escapeRules.js')
const {initialShaft,shaftPosts,shipmates,catchRole,washRole,basket,compatible,spinning,captain,here,openSide,ahead,gateOf,blades,routeNames}=require('./escapeShaftRules.js')

module.exports=function(api,{stage,seat,award,error}){
 const mail=require('./escapePost.cjs')(api,{stage,award,error})
 const {all,say,note,valid,act,update,progress}=api
 const shaft=r=>r.s.escape.duct??=initialShaft()
 const enter=(r,p,id)=>{
  const x=r.s.escape,d=shaft(r)
  x.branch='shaft'
  if(d.gone.length===10&&d.caught<2&&!d.spin)d.spin=Date.now()+390
  seat(r,p,id,id==='vent'?'escapeVent':'escapeWash')
  return true
 }
 function interact(r,p,m){
  const {s}=r,id=m.id
  if(!shaftPosts.includes(id))return
  if(id==='vent'&&s.vent){api.depart(r,p,'Вентиляция');update(r);return true}
  return enter(r,p,id)
 }
 function ability(r,p,id){
  if(id!=='vent'||![4,5].includes(p.bird))return
  const d=shaft(r)
  if(r.s.vent)return error(p,'Решётка снята, путь свободен. Нажмите E у вытяжки.','fan')
  if(!d.ties){
   p.cool=Date.now()+birds[p.bird].cool*1000*(1-.12*progress.skill(p,'voice'))
   act(r,p,'skill','vent',{mode:'open',cool:p.cool})
   d.ties=true
   stage(r,p,'ties',p.bird===4?'Стяжки перекушены. В канале застрял носок!':'Решётка откручена. В канале застрял носок!',27,3,'fan')
  }
  return enter(r,p,id)
 }
 function laundry(r,p,id,a,v,now){
  const d=shaft(r),x=r.s.escape,n=r.list.size,role=washRole(id)
  const owner=catchRole(n,d)
  if(role===1&&!d.ties)return true
  if(d.gone.length<10){
   if(a!=='sort'||!valid(v,0,10)||d.gone.includes(v))return true
   if(n===1&&id!=='escapeWash')return error(p,'Перелетите к стиральной машине. На люке видно оба узора.','washing-machine')
   if(!shipmates(x,n))return error(p,'Нужны две птицы. Одна у вытяжки, вторая у стиральной машины.','users-round')
   if(now<(p.esSort||0))return true
   const list=d.marked[role]
   if(list.includes(v))list.splice(list.indexOf(v),1)
   else{
    if(list.length===2)list.shift()
    list.push(v)
   }
   if(list.length===2&&(n===1||compatible(list,d.marked[1-role]))){
    const [first,second]=list,{values}=basket(x.seed)
    d.marked=[[],[]]
    if(values[first]===values[second]){
     d.gone.push(first,second)
     act(r,p,'tick',id)
     if(d.gone.length===10){
      d.spin=now+1250
      stage(r,p,'pairs','Пять пар на верёвке. Ловите последний носок!',43,6,'washing-machine')
     }
    }else{
     d.snags++
     p.esSort=now+400
     note(r,'Узоры разные. Сверьте и манжеты, и пятки.','washing-machine')
     act(r,p,'wrong',id)
    }
   }
   update(r)
   return true
  }
  if(a==='brake'){
   if(!d.spin||d.port>now||now<(p.esBrake||0))return true
   if(n>1&&owner===role)return error(p,'Пусть тормоз подержит напарник.','users-round')
   p.esBrake=now+4200
   d.spin=now;d.port=now+6300
   act(r,p,'switch',id)
   update(r);return true
  }
  if(a!=='snatch'||!d.spin||now<(p.esSnatch||0))return true
  if(role!==owner)return error(p,n===1?'Ловите носок у стиральной машины.':'Сейчас ловит напарник. Помогите ему тормозом.','washing-machine')
  if(!shipmates(x,n))return error(p,'Партнёр должен занять второй пост.','users-round')
  p.esSnatch=now+420
  const spin=spinning(d,now-65)
  if(!spin.go){
   say(p,'Мимо! Подождите, пока манжета пройдёт через верхний сектор.','rotate-cw')
   act(r,p,'wrong',id);return true
  }
  d.caught++
  d.spin=now+670;d.port=0
  if(d.caught===2){
   stage(r,p,'drain','Сетка очищена. Носок, кажется, стал немного длиннее.',32,5,'washing-machine')
   award(r,'esSock')
  }else{
   note(r,n===1?'Манжета снаружи. Теперь за пятку!':'Сенсор переключён. Ловит птица у вытяжки.','washing-machine')
   act(r,p,'tick',id)
  }
  update(r)
  return true
 }
 function move(r,p,value,now){
  if(!valid(value,0,3)||now<(p.esMove||0))return true
  const x=r.s.escape,{d,maze}=here(x)
  const yaw=value===1||value===3
  if(yaw){
   d.face=mod(d.face+value,4)
   p.esMove=now+218
  }else{
   const dir=mod(d.face+value,4)
   if(!openSide(maze,d.cell,dir)){
    p.esMove=now+198
    return error(p,'Тут стенка. Повернитесь клавишей A или D.','move')
   }
   const dest=ahead(d.cell,dir)
   const gate=gateOf(maze,d.cell,dest)
   if(gate>=0){
    const clear=blades(x.seed,gate,now,d.boost)
    if(!clear.go&&!blades(x.seed,gate,now-135,d.boost).go){
     p.esMove=now+430
     all(r,{t:'esGust',by:p.id})
     return error(p,'Сильная тяга! Дождитесь зелёного огня или попросите остановить турбину.','wind')
    }
   }
   d.cell=dest
   p.esMove=now+314
  }
  d.step++
  update(r)
  return true
 }
 function crawl(r,p,id,a,v,now){
  const x=r.s.escape,n=r.list.size,lead=captain(x)===p.id
  const {d,maze,index,console:atPanel}=here(x)
  if(!d.ties)return true
  if(a==='into'){
   if(!lead||d.flying)return true
   if(!shipmates(x,n))return error(p,'Штурман открывает план на стиральной машине.','washing-machine')
   d.flying=true;d.step=0
   stage(r,p,'duct','Вперёд, по трубам! Включите три клапана по порядку.',21,3,'route')
   update(r);return true
  }
  if(!d.flying)return true
  if(a==='sonar'){
   if(now>d.signal+1400){d.signal=now+4200;update(r)}
   return true
  }
  if(a==='blower'){
   if(n>1&&id!=='escapeWash'||now<=d.boost+3700)return true
   d.boost=now+5200
   act(r,p,'switch',id);update(r)
   return true
  }
  if(a==='stride'&&lead)return move(r,p,v,now)
  if(a==='valve'){
   if(!atPanel||index>2||index<0||!valid(v,0,5))return true
   if(n>1&&id!=='escapeWash')return error(p,'Кнопки клапана у штурмана.','washing-machine')
   if(!captain(x))return error(p,'В тоннеле никого. Позовите пилота к вытяжке.','users-round')
   d.lights^=maze.boards[index].valves[v]
   act(r,p,'tick',id);update(r)
   return true
  }
  if(a==='purge'){
   if(!lead||!atPanel||now<(p.esPurge||0))return true
   if(!shipmates(x,n))return error(p,'Штурман должен занять пост у барабана.','washing-machine')
   p.esPurge=now+520
   if(index===3){
    r.s.vent=true
    d.flying=false
    stage(r,p,'exhaust','Шахта открыта! Все к вытяжке.',68,11,'wind')
    update(r);return true
   }
   if(index<0||d.lights!==maze.boards[index].target)return error(p,'Проверьте контрольные лампы. Давление не совпадает.','gauge')
   d.done++;d.lights=0
   act(r,p,'switch',id)
   stage(r,p,'purge'+index,'Есть тяга! Дальше · '+routeNames[d.done],25,3,'fan')
   update(r)
   return true
  }
  return true
 }
 return {
  interact,ability,tick:mail.tick,clear:mail.clear,
  play(r,p,id,a,v,now){
   if(!shaftPosts.includes(id))return
   if(!r.s.escape.ready)return true
   if(mail.play(r,p,id,a,v,now))return true
   if(r.s.vent)return true
   if(shaft(r).caught<2)return laundry(r,p,id,a,v,now)
   return crawl(r,p,id,a,v,now)
  },
  unseat(r,p,id){
   mail.unseat(r,p,id)
   const d=r.s.escape?.duct
   if(!d||!shaftPosts.includes(id)||activeAt(r.s.escape,id))return
   d.marked[washRole(id)]=[]
   if(!captain(r.s.escape)&&!activeAt(r.s.escape,'escapeWash')){d.spin=d.port=0}
  },
  save(r,s){
   if(s.escape.duct)s.escape.duct={...s.escape.duct,marked:[[],[]],signal:0,boost:0,spin:0,port:0}
   mail.save(r,s)
  }
 }
}
