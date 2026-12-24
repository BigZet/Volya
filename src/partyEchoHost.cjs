const {poses,verseRounds,beatLength}=require('./partyEcho.js')
const {randomInt}=require('node:crypto')
module.exports=function echo(s){
 const {a}=s,d=a.data,hard=a.opt.hard,beat=beatLength(hard),rolling=!!a.opt.plan
 let row=[],line='',step=0,due=0,waiting=new Map(),snags=0
 function freshPose(){
  const max=hard||a.round>=3?poses.length:4
  let i=randomInt(max)
  if(i===row.at(-1))i=(i+1+randomInt(max-1))%max
  return i
 }
 function stage(key,duration){
  d.stage=key;d.glyph=-1;d.beat=beat
  s.phase('live',duration)
  s.mark()
 }
 function start(){
  a.total=verseRounds
  if(s.humans.length===1){
   const b=s.bot(s.humans[0].m.bird===1?4:1,'Маэстро')
   b.static=true;b.m.judge=true
  }
  Object.assign(d,{stage:'ready',lives:hard?3:5,max:hard?3:5,encores:hard?1:2,count:3,beat,flawless:0,rolling:rolling&&s.humans.length>=2,hits:0,solved:0,dancers:[]})
  for(let u of s.active)Object.assign(u.m,{chain:0,streak:0,done:0,stun:0,moves:''})
  for(let j=0;j<3;j++)row.push(freshPose())
 }
 function actors(){
  let list=s.humans
  if(!list.length)return []
  return row.map((x,i)=>list[(a.round-1+i)%list.length].id)
 }
 function watch(){
  for(let u of s.humans){u.m.done=0;u.m.moves='';u.m.stun=0;u.next=0}
  d.dancers=actors();d.owner='';d.count=row.length;d.index=-1;d.moves=''
  step=0;line='';due=s.now+638
  stage('watch',row.length*beat+1210)
 }
 function copy(){
  d.owner=d.rolling?d.dancers[0]:''
  d.index=0
  stage('copy',Math.round((hard?5110:7300)+row.length*(hard?1190:1710)*(d.rolling?1.162:1)))
  s.event('repeat',{owner:d.owner})
 }
 function finish(won){
  const hits=d.hits,detail='Танцев выучено '+d.solved+' из '+a.total+' · Верных жестов '+hits+' · Без ошибок '+d.flawless
  s.finish({title:won?'На бис!':'Конец выступления',detail,success:won,winners:won?s.humans.map(x=>x.id):[]})
 }
 function applause(){
  d.solved=a.round
  if(!snags){
   d.flawless++
   for(let u of s.humans)u.m.score+=2
  }
  stage('cheer',1950)
  s.event('applause',{perfect:!snags})
  snags=0
 }
 function choose(){
  const actors=s.humans
  if(!actors.length)return
  d.owner=actors[(a.round-1)%actors.length].id
  stage('add',6540)
 }
 function extend(id){
  row.push(id)
  if(row.length<15)row.push(freshPose())
  a.round++;watch()
 }
 function stumble(u){
  d.lives--;snags++
  if(u){u.m.stun=s.now+620;u.m.streak=0;u.m.participated=true}
  s.event('error',{id:u?.id||'',lives:d.lives})
  s.mark()
  if(!d.lives){finish(false);return}
  if(!u){
   for(let v of s.humans)v.m.streak=0
   watch()
  }
 }
 function input(u,x){
  if(a.phase!=='live')return
  if(x.action==='encore'&&d.stage==='copy'&&d.encores>0){
   d.encores--;snags++
   s.event('encore',{id:u.id});watch()
   return
  }
  if(x.action!=='pose'||!Number.isInteger(x.i)||x.i<0||x.i>=poses.length||u.m.stun>s.now||u.next>s.now)return
  const i=x.i
  if(d.stage==='add'&&u.id===d.owner){
   u.m.participated=true;u.m.score+=2
   s.event('pose',{id:u.id,i,extra:true});extend(i)
   return
  }
  if(d.stage!=='copy'||d.rolling&&d.owner!==u.id||u.m.done>=row.length)return
  const n=d.rolling?line.length:u.m.done
  u.next=s.now+116;u.m.participated=true
  if(i!==row[n])return stumble(u)
  s.event('pose',{id:u.id,i})
  u.m.score+=1;u.m.done++;u.m.streak++;u.m.chain=Math.max(u.m.chain,u.m.streak)
  d.hits++
  if(d.rolling){
   line+=i;d.index=line.length;d.moves=line;d.owner=d.dancers[d.index]||''
  }else u.m.moves+=i
  s.mark()
  if(d.rolling?line.length>=row.length:s.humans.every(u=>u.m.done===row.length))applause()
 }
 function tick(){
  if(a.phase!=='live')return
  if(d.stage==='watch'&&step<row.length&&s.now>=due){
   const solo=s.active.find(u=>u.m.judge)
   d.glyph=row[step];d.index=step;d.owner=solo?.id||d.dancers[step]
   due+=beat;step++
   d.beatAt=s.now
   s.event('pose',{id:d.owner,i:d.glyph,demo:true})
   s.mark()
  }
  if(s.now<a.end)return
  if(d.stage==='watch')copy()
  else if(d.stage==='copy')stumble(null)
  else if(d.stage==='cheer'){
   if(a.round>=a.total)finish(true)
   else choose()
  }else if(d.stage==='add')extend(freshPose())
 }
 function lineup(){
  if(a.phase!=='live'||!s.humans.length)return
  d.dancers=actors()
  if(d.stage==='add')d.owner=s.humans[(a.round-1)%s.humans.length].id
  if(d.stage==='copy'){
   if(d.rolling)d.owner=d.dancers[d.index]
   else if(s.humans.every(u=>u.m.done===row.length))applause()
  }
  s.mark()
 }
 return {start,go:watch,tick,input,leave:lineup,offline:lineup,rejoin:lineup}
}
