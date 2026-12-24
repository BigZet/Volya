const {courses,ingredients,slide,step,steer,maxY,mouth,recipe,launch,cooks,newPlatter}=require('./escapePlatterRules.js')

module.exports=function(api,{error,award,stage,seat}){
 const {valid,update,act,send}=api
 const isTable=id=>id==='radio'||id==='pot'
 function interact(r,p,{id}){
  if(!isTable(id))return
  if(api.actPair(r,p,id)){update(r);return true}
  r.s.escape.platter??=newPlatter()
  seat(r,p,id,'escapePlatter')
  return true
 }
 function message(r,ev=''){
  const x=r.s.escape,d=x.platter,u=r.esPlatter
  if(!d||!u)return
  const m={t:'esPlatter',ev,round:d.round,elapsed:u.t,y:u.y,v:u.v,food:u.food,until:u.free,
   score:u.score,streak:u.streak,done:u.done,mistakes:u.mistakes,asked:u.asked,flag:u.flag,bowl:u.order.slice(Math.max(0,u.done-6),u.done)}
  for(let pid of cooks(x).players){
   const p=r.list.get(pid)
   if(p)send(p.ws,x.stations[pid]==='pot'||d.roles[1]===pid?{...m,order:u.order}:m)
  }
 }
 function stop(r,won=false,reset=false){
  const d=r.s.escape.platter,u=r.esPlatter
  if(!d||!u)return
  const chrono=Math.max(0,courses[d.level].time-u.t)
  const score=u.score+(won?Math.floor(chrono*7):0)
  const team=!d.practice&&d.roles[0]!==d.roles[1]
  const winners=d.roles.slice(),best=team?d.together:d.personal
  if(!reset){
   const newBest=won&&score>best[d.level]
   d.summary={won,team,done:u.done,score,streak:u.highest,shots:u.shots,mistakes:u.mistakes,bonus:u.bank,level:d.level,newBest}
   if(newBest)best[d.level]=score
   const first=r.list.get(winners[0])
   if(won&&first){
    stage(r,first,'platter-'+d.level+'-'+(team?'two':'one'),'Салат готов! '+score+' очков за «'+courses[d.level].name+'».',35+25*d.level+(team?30:0),6+d.level*2,'disc-3')
    if(team)for(let pid of winners){
     const p=r.list.get(pid)
     if(p)send(p.ws,{t:'medal',id:'esVinyl'})
    }
   }
  }
  d.started=0;d.locked=[];d.roles=[];d.practice=false
  r.s.music=u.restore;delete r.esPlatter
 }
 function start(r,roles,now){
  const x=r.s.escape,d=x.platter
  d.roles=roles;d.round++;d.started=now+3100;d.practice=roles[0]===roles[1]
  d.locked=[];delete d.summary
  const order=recipe((x.seed^Math.imul(d.round,263399121))>>>0,d.level)
  r.esPlatter={restore:r.s.music,y:0,v:0,t:0,streak:0,highest:0,food:null,done:0,axis:0,target:null,
   mistakes:0,bank:0,shots:0,score:0,asked:-1,flag:-1,free:0,order,stamp:0}
  r.s.music=true
  update(r);message(r)
 }
 function prep(r,p,id,a,v,now){
  const x=r.s.escape,d=x.platter,{roles}=cooks(x)
  if(a==='vinyl'){
   if(now<(p.esMusic||0))return true
   p.esMusic=now+660
   if(id==='radio'){r.s.music=!r.s.music;act(r,p,'use',id);update(r)}
   else act(r,p,'drum',id)
   return true
  }
  if(!roles.includes(p.id))return true
  if(a==='course'&&valid(v,0,courses.length-1)){
   d.level=v;d.locked=[];delete d.summary
   update(r);return true
  }
  if(a==='practice'&&!roles.every(Boolean)){
   start(r,[p.id,p.id],now);return true
  }
  if(a==='cook'){
   if(!roles.every(Boolean))return error(p,'Повар садится на кухне у кастрюли, диджей слева от колонки.','cooking-pot')
   if(d.locked.includes(p.id))d.locked=d.locked.filter(k=>k!==p.id)
   else d.locked.push(p.id)
   if(roles.every(who=>d.locked.includes(who)))start(r,roles,now)
   else update(r)
  }
  return true
 }
 function play(r,p,id,a,v,now){
  if(!isTable(id))return
  const d=r.s.escape.platter,u=r.esPlatter
  if(!d)return true
  if(!u||!d.started)return prep(r,p,id,a,v,now)
  const dj=d.roles[0]===p.id,pot=d.roles[1]===p.id
  if(a==='shoot'&&dj){
   if(valid(v,0,2)&&now>=d.started&&!u.food&&u.t>=u.free){
    u.food=launch(d.level,u.t,v,++u.shots)
    message(r,'toss')
   }
  }else if(a==='pan'&&pot&&valid(v,-1,1)){
   u.target=null;u.axis=v;u.panAt=now
  }else if(a==='rail'&&pot&&Number.isFinite(v)){
   u.axis=0;u.target=Math.min(maxY,Math.max(-maxY,v))
  }else if(a==='request'&&(pot||id==='pot')){
   if(now>=(p.esFlag||0)){
    p.esFlag=now+450
    u.flag=u.order[u.done];u.asked=u.done
    message(r,'order')
   }
  }
  return true
 }


 function eat(u){
  const meal=u.food
  const off=Math.abs(u.y-meal.y)
  const hit=off<mouth
  let ev
  if(hit&&meal.k===u.order[u.done]){
   const points=100+Math.min(6,meal.hits)*17+Math.min(5,u.streak)*14+(off<.13?28:0)
   u.streak++;u.highest=Math.max(u.streak,u.highest)
   u.bank+=meal.hits?1:0
   u.score+=points
   u.done++;u.asked=-1;u.flag=-1
   ev='caught'
  }else{
   u.mistakes++
   u.streak=0;u.score=Math.max(0,u.score-(hit?40:10))
   ev=hit?'wrong':'miss'
  }
  u.food=null;u.free=u.t+(hit?.42:.36)
  return ev
 }
 function tick(r,now){
  const u=r.esPlatter
  if(!u)return
  const d=r.s.escape.platter,course=courses[d.level]
  const elapsed=Math.max(0,(now-d.started)/1000)
  if(u.axis&&now-u.panAt>880)u.axis=0
  let event=''
  const limit=Math.min(u.t+.35,elapsed,course.time)
  while(u.t+step<limit+.000001){
   u.t+=step
   ;[u.y,u.v]=steer(u.y,u.v,u.axis,u.target)
   if(u.food&&(slide(u.food,d.level,u.t)||u.food.age>7)){
    event=eat(u)
    if(u.done>=u.order.length)break
   }
  }
  if(event||now-u.stamp>=51){u.stamp=now;message(r,event)}
  const won=u.done>=u.order.length
  if(won||u.t>=course.time-.001){
   stop(r,won);return true
  }
 }
 function unseat(r,p,id){
  if(!isTable(id))return
  const x=r.s.escape,d=x.platter
  if(!d)return
  d.locked=d.locked.filter(k=>k!==p.id)
  if(!r.esPlatter||!d.roles.includes(p.id))return
  const {roles,players}=cooks(x)
  if(players.length===0){stop(r,false,true);return}
  const other=d.roles.find(k=>k!==p.id&&players.includes(k))||players[0]
  const replacement=roles.every(Boolean)?roles:[other,other]
  d.roles=replacement
  if(replacement[0]===replacement[1]){
   d.practice=true
   const pal=r.list.get(other)
   if(pal)api.say(pal,'Вам достались обе роли. Игра продолжается!','disc-3')
  }
  r.esPlatter.axis=0;r.esPlatter.target=null
 }
 function reset(d){return {...d,started:0,locked:[],roles:[],practice:false}}
 return {interact,play,unseat,tick,
  clear(r){
   const x=r.s.escape
   if(r.esPlatter)stop(r,false,true)
   if(x.platter)x.platter=reset(x.platter)
  },
  save(r,s){
   if(r.esPlatter)s.music=r.esPlatter.restore
   if(s.escape.platter)s.escape.platter=reset(s.escape.platter)
  }
 }
}
