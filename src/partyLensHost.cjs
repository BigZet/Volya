const {sceneAt,photoMeter,film,poseSpan,crops,eyeLines}=require('./partyLens.js')
const {poses}=require('./partyEcho.js')
const {dist,delta,sum,look,clamp,unit}=require('./partyTracks.js')
const {blocked}=require('./partyWalls.cjs')
const {randomInt}=require('node:crypto')
const shuffled=items=>{
 const result=items.slice()
 for(let i=result.length-1;i>0;i--){
  const j=randomInt(i+1)
  ;[result[i],result[j]]=[result[j],result[i]]
 }
 return result
}
module.exports=function makeLens(s){
 const {a}=s,z=a.zone,d=a.data
 let bot,scenes=[],order=[],formats=[],directions=[],frame,roundOver=false,shootAt=0,change=0
 const photographers=()=>s.humans.filter(v=>v.id!==d.model)
 function stage(){
  const roster=s.humans
  if(!roster.length)return
  const artist=roster.length===1||a.opt.pvp?bot:roster[(a.round-1)%roster.length]
  if(!artist){
   bot=s.bot(3,'Жорик');bot.static=true;bot.m.bird=3;bot.m.shots=0;bot.m.top=0
   return stage()
  }
  d.team=artist!==bot
  d.model=artist.id;d.site=scenes[(a.round-1)%scenes.length]
  d.bird=artist.m.bird
  d.pose=directions[(a.round-1)%directions.length];d.fmt=formats[(a.round-1)%formats.length]
  d.action=-1;d.at=0;d.tell=0;d.applause=0;d.liveAt=0
  change=0;shootAt=0;roundOver=false
  frame=sceneAt(z,d.site,d.bird)
  for(let v of s.humans){
   const star=v===artist
   Object.assign(v.m,{card:0,film,cover:false,helpAt:0,poseAt:0})
   v.lastPrint=0
   if(star)s.teleport(v,frame.p,[frame.yaw,0])
   else s.teleport(v,sum(frame.eye,[0,-.188,0]),[frame.pan+(a.round%2?.076:-.081),frame.tilt-.042])
  }
  s.mark()
 }
 function start(){
  a.total=a.opt.length?12:6
  d.saved=0
  for(let v of s.humans)Object.assign(v.m,{shots:0,top:0,helps:0,portrait:0,film})
  if(s.humans.length===1||a.opt.pvp){
   bot=s.bot([1,3,4,2][randomInt(4)],'Киви')
   bot.static=true;bot.m.shots=0;bot.m.top=0
  }
  scenes=shuffled(eyeLines[z].map((_,i)=>i))
  formats=[0,...shuffled([1,2,3,4,5])]
  directions=shuffled(poses.map((_,i)=>i))
  stage()
 }
 function go(){
  s.phase('live',15000)
  d.liveAt=s.now;shootAt=s.now+940
 }
 function perform(i){
  d.action=i;d.at=s.now
  s.event('pose',{id:d.model,i})
  s.mark()
 }
 function shutter(u,x){
  if(!u.m.film||s.now-u.lastPrint<563)return
  const {aim,seq}=x
  if(!Array.isArray(aim)||aim.length!==4||!aim.every(Number.isFinite)||!Number.isInteger(seq)||seq<1||seq>512)return
  const [yaw,pitch,fov,ratio]=aim
  if(Math.abs(pitch)>1.48||Math.abs(yaw)>Math.PI*4||fov<6||fov>79||ratio<.44||ratio>3.5)return
  if(blocked(z,frame.eye,frame.target))return
  const at=Number.isFinite(x.at)?clamp(x.at,s.now-230,s.now):s.now
  const grade=photoMeter(frame,d,frame.eye,aim,at)
  const value=grade.pts
  u.m.film--;u.m.shots++;u.m.participated=true;u.lastPrint=s.now
  const fresh=value>u.m.top
  u.m.top=Math.max(u.m.top,value)
  if(value>u.m.card){u.m.score+=value-u.m.card;u.m.card=value}
  if(grade.match&&value>=72){
   const actor=s.place(d.model)
   if(actor&&!actor.bot){
    const r=actor.m,earned=Math.round(value*.96)
    if(earned>r.card){r.score+=earned-r.card;r.card=earned}
   }
  }
  s.event('exposed',{id:u.id,seq,value,fresh,site:d.site,caption:frame.caption,pose:grade.match},u)
  s.mark()
 }
 function input(u,x){
  if(a.phase!=='live'||roundOver||x.round!==a.round)return
  const star=u.id===d.model,me=u.m
  if(star){
   if(x.action!=='gesture'||!Number.isInteger(x.i)||x.i<0||x.i>=poses.length||me.poseAt>s.now)return
   me.poseAt=s.now+877;me.participated=true
   if(x.i===d.pose)me.helps++
   perform(x.i);return
  }
  if(x.action==='hint'&&d.team&&s.now>=me.helpAt&&s.now>d.tell+1260){
   me.helpAt=s.now+2160;d.tell=s.now
   s.event('tip',{id:u.id,i:d.pose});s.mark()
  }
  if(x.action==='snap')shutter(u,x)
 }
 function conclude(){
  const max=Math.max(0,...photographers().map(v=>v.m.card))
  if(max>=72)d.saved++
  d.applause=max
  for(let u of s.humans)if(u.m.card>=72)u.m.portrait++
  s.event('photoRound',{best:max})
  change=s.now+1390;roundOver=true
  s.phase('gap',1590)
 }
 function finish(){
  const target=Math.ceil(a.total*.66)
  const success=d.saved>=target
  const score=Math.max(...s.humans.map(u=>u.m.score))
  const winners=s.humans.filter(u=>a.opt.pvp?u.m.score===score&&u.m.score>0:success).map(u=>u.id)
  s.finish({success:a.opt.pvp?score>0:success,winners,title:success?'Материал на обложку!':'Плёнка закончилась',
   detail:'Удачных сюжетов '+d.saved+' из '+a.total+' · За кадр с 72 баллами и выше журнал даёт звезду.'})
 }
 function tick(){
  if(a.phase==='gap'&&s.now>=change){
   if(a.round>=a.total)return finish()
   a.round++
   if(bot)bot.m.bird=(bot.m.bird+1)%5
   stage();go()
   return
  }
  if(a.phase!=='live')return
  if(!d.team&&s.now>=shootAt){
   const t=15-(a.end-s.now)/1000
   const matching=t<1.8||t>10.6||randomInt(3)!==1
   perform(matching?d.pose:(d.pose+2+randomInt(3))%poses.length)
   shootAt=s.now+poseSpan+430+randomInt(530)
  }
  const users=photographers()
  if(s.now>=a.end||users.length&&users.every(x=>x.m.film===0||x.m.card>=88))conclude()
 }
 function check(){
  if(!s.humans.length||a.phase==='gap')return
  if(!s.active.some(u=>u.id===d.model)||photographers().length===0){
   const phase=a.phase
   stage()
   if(phase==='live')go()
  }
 }
 return {start,go,input,tick,leave:check,offline:check}
}
