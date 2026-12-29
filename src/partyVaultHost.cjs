const {vaultGenerate,vaultPlan}=require('./partyVaultPuzzle.cjs')
const {vaultDistance,vaultLeader}=require('./partyVault.js')
const openMember=m=>!m.offline&&!m.left&&!m.trust
module.exports=function bank(s){
 const {a}=s,d=a.data,hard=!!a.opt.hard
 let count=0,puzzle=null,history=[],wait=0,blueprint=0
 function owners(){
  const all=s.humans
  let working=all.filter(u=>!u.m.trust)
  if(!working.length&&all.length){all[0].m.trust=false;working=[all[0]]}
  const seats=Array.from({length:count},()=>[])
  for(const u of working)seats[u.m.place%count].push(u.m.place)
  for(let i=0;i<seats.length;i++)if(!seats[i].length&&working.length){
   // A missing shift is covered by the player who has the fewest panels.
   const load=u=>seats.reduce((n,x)=>n+Number(x.includes(u.m.place)),0)
   const first=working.slice().sort((x,y)=>load(x)-load(y))[0]
   seats[i]=[first.m.place]
  }
  d.seats=seats
  d.revision=++blueprint
  for(const u of all)u.bankRead=0
  s.mark()
 }
 function sendPlan(u){
  if(u.bankRead>s.now)return
  u.bankRead=s.now+353
  const sheets=puzzle.panels.map((o,i)=>a.opt.glass||d.seats[i].includes(u.m.place)?o.walls:null)
  // The slot map is public. Each set of brass walls goes only to the
  // player holding its plate; no random seed is part of a room snapshot.
  s.event('vault-sheet',{sheets,revision:d.revision,round:a.round},u)
 }
 function resetTurn(){
  d.previews=Array.from({length:count},()=>null)
  d.totalVotes=0;d.lead=-1;d.release=0;d.clamp=0
  wait=0
  for(const u of s.people){u.m.vote=-1;u.m.chose=0}
 }
 function setup(){
  puzzle=vaultGenerate(a.round,count,hard)
  history=[]
  const {w,start,finish,par}=puzzle
  Object.assign(d,{w,par,pos:start.slice(),goal:finish.slice(),spent:0,depth:0,busy:0,motion:null,
   seal:0,clues:0,help:null,step:0,clearAt:0,previous:null,complete:0,undo:0,awaiting:0})
  resetTurn()
  for(const u of s.people){u.m.trust=false;u.m.effort=0;u.lastVote=0}
  owners()
 }
 function start(){
  count=Math.max(2,Math.min(3,s.humans.length))
  a.total=a.opt.length?6:3
  Object.assign(d,{count,completed:0,stars:0,steps:0,joint:0,hints:0})
  for(const u of s.humans)Object.assign(u.m,{moves:0,pins:0})
  setup()
 }
 function go(){
  const timeout=hard?135000+d.par*9400:108000+d.par*8880
  s.phase('live',timeout)
 }
 function tally(immediate=false){
  const active=a.members.filter(openMember)
  const lead=vaultLeader(active)
  d.lead=lead
  d.totalVotes=lead<0?0:active.filter(u=>u.vote===lead).length
  d.awaiting=active.length
  if(lead<0)wait=0
  else if(!wait)wait=s.now
  if(lead>=0&&d.totalVotes===active.length){
   if(!d.release||immediate)d.release=s.now+(immediate?74:active.length===1?737:795)
  }else d.release=0
  for(let i=0;i<count;i++){
   const id=d.seats[i].find(k=>a.members[k].vote>=0)
   const ballot=a.members[id]?.vote??-1
   const dest=(d.clamp&1<<i)?d.pos[i]:ballot===4?d.previous?.[i]:puzzle.panels[i].paths[ballot]?.[d.pos[i]]
   d.previews[i]=ballot<0?null:[ballot,dest??d.pos[i]]
  }
  s.mark()
 }
 function votes(u,dir,quick=false){
  if(dir===4&&!history.length){s.help(u,'Это исходная позиция.','undo-2');return}
  if(!quick&&u.m.vote===dir)dir=-1
  if(u.m.trust){u.m.trust=false;owners()}
  u.m.vote=dir;u.m.chose=s.now
  if(dir>=0)u.m.participated=true
  d.release=0
  tally(quick)
 }
 function pin(u,i){
  if(!Number.isInteger(i)||i<0||i>=count)return
  if(!d.seats[i].includes(u.m.place)){
   s.help(u,'Зажимом управляет птица над этой доской.','magnet');return
  }
  if(d.seal&(1<<i)){s.help(u,'Зажим этой доски уже использован.','magnet');return}
  const proposed=d.clamp^(1<<i)
  if(proposed===(1<<count)-1){s.help(u,'Оставьте хотя бы один орех свободным.','magnet');return}
  d.clamp=proposed;d.release=0
  s.event('vault-pin',{i,on:!!(proposed&1<<i)})
  tally()
 }
 function clue(u){
  if(d.help?.step===d.step)return
  if(d.clues>=2){s.help(u,'Две подсказки для этого сейфа уже взяли.','circle-help');return}
  if(s.now<a.from+6400){s.help(u,'Сначала попробуйте сами.','clock-3');return}
  const next=vaultPlan(puzzle.panels,d.pos,d.goal)
  const dir=next?.[0]??4
  d.help={dir,dist:next?.length||0,step:d.step}
  d.clues++;d.hints++
  s.event('vault-hint',{dir})
  s.mark()
 }
 function input(u,m){
  if(m.round!==a.round||d.clearAt)return
  if(m.action==='read'&&m.revision===d.revision)return sendPlan(u)
  if(a.phase!=='live'||s.now>=a.end||s.now<d.busy||m.step!==d.step||s.now<u.lastVote)return
  const dir=m.dir
  if(m.action==='vote'&&Number.isInteger(dir)&&dir>=0&&dir<=4)votes(u,dir)
  else if(m.action==='agree'){
   const lead=vaultLeader(a.members,u.m.place)
   const vote=lead>=0?lead:u.m.vote
   if(vote>=0)votes(u,vote,true)
   else s.help(u,'Сначала предложите направление на WASD.','move')
  }else if(m.action==='pin')pin(u,m.index)
  else if(m.action==='hint')clue(u)
  else return
  u.lastVote=s.now+105
 }
 function tilt(){
  const from=d.pos.slice(),dir=d.lead,revert=dir===4
  if(dir<0||revert&&!history.length)return
  let locks=0,to
  if(revert){
   const previous=history.pop()
   to=previous.pos;d.seal=previous.seal
   d.undo++
  }else{
   to=puzzle.panels.map((o,i)=>{
    const dest=o.paths[dir][from[i]]
    if(d.clamp&(1<<i)&&dest!==from[i]){locks|=1<<i;return from[i]}
    return dest
   })
   if(to.every((cell,i)=>cell===from[i])){
    resetTurn();d.step++
    s.event('vault-stuck',{})
    s.mark();return
   }
   history.push({pos:from,seal:d.seal})
   d.seal|=locks
  }
  for(const u of s.humans)if(u.m.vote===dir){
   u.m.effort++
   if(!revert)u.m.moves++
   if(locks&&d.seats.some((seat,i)=>locks&1<<i&&seat.includes(u.m.place)))u.m.pins++
  }
  const span=Math.max(...to.map((cell,i)=>vaultDistance(from[i],cell,d.w)))
  d.motion={from,to,dir,locks,at:s.now,duration:299+span*74}
  d.busy=s.now+d.motion.duration
  d.pos=to;d.depth=history.length;d.previous=history.at(-1)?.pos??null
  d.complete=to.filter((cell,i)=>cell===d.goal[i]).length
  d.step++;d.steps++;d.spent++
  if(d.totalVotes>1)d.joint++
  d.help=null
  resetTurn()
  s.event('vault-roll',{revert,span})
  s.mark()
 }
 function clear(){
  const score=d.spent<=d.par&&!d.clues?3:d.spent<=d.par+5&&d.clues<2?2:1
  d.completed++;d.stars+=score;d.clearAt=s.now+2950;a.end=d.clearAt+510
  for(const u of s.humans)if(u.m.effort)u.m.score+=12+score*14+Math.max(0,d.par-d.spent)*4
  s.event('vault-open',{score})
  s.mark()
 }
 function finish(success){
  s.finish({success,title:success?'Банк перешёл к попугаям!':'Голуби сменили замки',
   detail:'Сейфы '+d.completed+' из '+a.total+' · Звёзды '+d.stars+' из '+a.total*3+' · Совместных ходов '+d.joint+' · Подсказки '+d.hints})
 }
 function tick(){
  if(a.phase!=='live')return
  if(d.clearAt){
   if(s.now>=d.clearAt){
    if(a.round>=a.total)return finish(true)
    a.round++;s.phase('ready',2360);setup()
   }
   return
  }
  if(d.busy){
   if(s.now<d.busy)return
   d.busy=0
   if(d.complete===count)return clear()
   s.mark()
  }
  if(s.now>=a.end)return finish(false)
  if(d.release&&s.now>=d.release){tilt();return}
  if(wait&&s.now-wait>18500){
   // A player away from the keyboard won't hold a puzzle hostage. Never
   // override an opposing vote. The next arrow immediately reclaims a seat.
   const absent=s.humans.filter(u=>!u.m.trust&&u.m.vote<0&&s.now-u.lastVote>16500)
   if(absent.length){
    for(const u of absent)u.m.trust=true
    owners();tally()
    s.event('vault-shift',{})
   }
  }
 }
 function changed(u){
  u.m.vote=-1;u.m.trust=false
  d.release=0;d.clamp=0
  owners();tally()
 }
 return {start,go,input,tick,leave:changed,offline:changed,rejoin:changed}
}
