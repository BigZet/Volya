const {skills,items,maxLevel,threshold,levelOf,points,capacity,newProfile,summary,milestones}=require('./progression')
const {dist,clamp,pairWin}=require('./shared')
module.exports=function(api){
 const {send,say,note,act}=api
 function sync(p,gain){
  if(p.ws)send(p.ws,{t:'profile',data:summary(p.stats),gain})
 }
 function give(p,xp,title,shells=0,once=''){
  const u=p.stats
  if(!u||once&&u.seen.includes(once))return false
  if(once)u.seen.push(once)
  const previous=levelOf(u.xp)
  const prev=u.xp
  u.xp=clamp(Math.floor(u.xp+xp),0,999999)
  u.shells=Math.max(0,Math.floor(u.shells+shells))
  if(title&&xp>=10){
   u.log.unshift([title,xp,shells]);u.log.length=Math.min(8,u.log.length)
  }
  sync(p,{xp:u.xp-prev,title,shells,level:previous!==levelOf(u.xp)?levelOf(u.xp):0})
  return true
 }
 function team(r,xp,title,shells=0,key=''){
  for(let p of r.list.values())give(p,xp,title,shells,key)
 }
 function flag(r,id,xp,title,shells=0){
  const earned=r.s.rewards??=[]
  if(!earned.includes(id)){
   earned.push(id)
   team(r,xp,title,shells,'m:'+id)
   return true
  }
  return false
 }
 function progress(r){
  const s=r.s
  for(let [key,title,condition,xp,n]of milestones)if(condition(s))flag(r,key,xp,title,n)
  for(let id of s.pairs)flag(r,'pair'+id,73,pairWin[id],9)
  for(let i=0;i<s.plumes.length;i++)flag(r,'feather'+i,23,'Золотое перо',4)
  for(let id of s.parts)flag(r,id,18,'Деталь из мастерской',2)
 }
 function start(p){
  p.stats=p.stats||newProfile()
  p.stepAt=0;p.syncAt=0;p.following=null;p.lastMeal=0
 }
 function skill(p,name){
  return p.stats?.skills?.[name]||0
 }
 function meal(p,amount){
  const u=p.stats
  u.food=clamp(Math.ceil(u.food+amount),1,100);sync(p)
 }
 function eat(r,p,id){
  let now=Date.now()
  if(now-(p.lastMeal||0)<710)return
  p.lastMeal=now
  if(['seed','food','flower','bakery'].includes(id)){
   let u=p.stats
   u.food=100
   u.bag.nuts=Math.min(capacity(u),u.bag.nuts+1)
   if(!give(p,10,id==='seed'?'Первая семечка':'Пикник',0,'food:'+id))sync(p)
  }else if(id.startsWith('fruit'))meal(p,77)
  else if(['water','bath','spring','fountain'].includes(id))give(p,9,'Свежесть',1,'water:'+id)
  act(r,p,'eat',id)
 }
 function share(r,p,q){
  if(!p.stats.bag.nuts)return say(p,'В запасе нет корма. Возьмите порцию из кормушки или купите в лавке.','wheat')
  p.stats.bag.nuts--
  p.stats.helped++
  meal(q,51)
  if(!give(p,18,'Угощение для друга',2,'share:'+q.id))sync(p)
  act(r,p,'share',q.id)
 }
 function movement(p,now,next,flags){
  const u=p.stats,dt=clamp((now-p.stepAt)*.001,0,.28)
  if(!p.stepAt){p.stepAt=now;return}
  p.stepAt=now
  if(dt<=0)return
  const d=Math.min(dist(next,p.p),dt*[6.5,30,18][p.zone]+.055)
  const air=!!(flags&1)
  if(flags&32&&!(p.flags&32)&&p.flags&1){
   u.perches++
   if(u.perches===1||[5,15,32,50,100].includes(u.perches))give(p,15,'Точная посадка',1,'seat:'+u.perches)
  }
  u.played+=dt
  const active=air||flags&2
  const loss=(air?.094:active?.043:0)*(1-.15*skill(p,'meal'))
  u.food=Math.max(0,u.food-dt*loss)
  if(air&&d>.001){
   const mark=Math.trunc(u.flown/180)
   u.flown+=d
   if(Math.trunc(u.flown/180)>mark)give(p,8,'За пройденный путь',1)
  }
  if(now>p.syncAt){p.syncAt=now+4600;sync(p)}
 }
 function packet(r,p,m){
  const u=p.stats
  if(m.t==='train'){
   const item=skills.find(q=>q[0]===m.skill)
   if(!item||points(u)<1||skill(p,m.skill)>=3)return true
   u.skills[m.skill]=skill(p,m.skill)+1
   sync(p);say(p,item[1]+' · '+u.skills[m.skill]+'/3','badge-check')
   return true
  }
  if(m.t==='snack'){
   if(!u.bag.nuts){say(p,'Корм закончился. Проверьте кормушку, кухню или городскую лавку.','wheat');return true}
   if(Date.now()-(p.lastMeal||0)<730)return true
   if(u.food>=98&&m.full){say(p,'Вы сыты. Приберегите порцию на дорогу.','wheat');return true}
   u.bag.nuts--;p.lastMeal=Date.now();meal(p,45);act(r,p,'eat','snack')
   return true
  }
  return false
 }
 return {give,team,sync,start,progress,flag,meal,skill,share,eat,movement,packet}
}
