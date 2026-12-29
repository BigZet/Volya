const {randomInt}=require('node:crypto')
const {clamp,dist,sum,delta,unit,dot,look,len}=require('./partyTracks.js')
const {inside}=require('./partyHideSpots.js')
const {blocked}=require('./partyWalls.cjs')
const {spoonProfiles,spoonStation,spoonStart,spoonEye,spoonLook,spoonAim,spoonDial,spoonSweep,spoonReady}=require('./partySpoons.js')

const shuffle=list=>{
 for(let i=list.length-1;i>0;i--){
  const j=randomInt(i+1),t=list[j]
  list[j]=list[i];list[i]=t
 }
 return list
}
// Any two of the badges differ on exactly three station marks. There is
// always a unique best match across four delivered spoons, even if the
// magpie has substituted one of the impressions.
function badges(n){
 const perm=Array.from({length:4},()=>shuffle([0,1,2]))
 const rows=shuffle(Array.from({length:9},(_,i)=>i))
 const cols=shuffle([0,1,2,3])
 const cards=rows.map(k=>{
  const x=k%3,y=Math.floor(k/3)
  const signs=[x,y,(x+y)%3,(x+2*y)%3]
  return cols.map((j,i)=>perm[i][signs[j]])
 })
 // Don't give three players a column made up of only one sign.
 if(n===3&&cols.some(j=>cards[0][j]===cards[1][j]&&cards[1][j]===cards[2][j])){
  const t=cards[2];cards[2]=cards[3];cards[3]=t
 }
 return cards.slice(0,n)
}
const witnesses=['Семён','Плюшка','Манго','Марфа','Сырок','Аркадий']
const take=values=>values[randomInt(values.length)]
const validRay=dir=>Array.isArray(dir)&&dir.length===3&&dir.every(Number.isFinite)&&Math.abs(len(dir)-1)<.071
const departureLimit=3040

module.exports=function casebook(s){
 const {a}=s,zone=a.zone,layout=spoonProfiles[zone],hard=!!a.opt.hard,d=a.data
 let thief='',turns=[],guilty=-1,real=[],fake=-1,counterfeit=-1
 const eye=u=>spoonEye(u.p,u.m.bird,!!(u.flags&1))
 const insideMap=u=>inside(u.p,layout.bounds,.078*layout.scale)
 const sight=(p,q)=>!blocked(zone,p,q,true)
 const total=()=>s.humans.length
 function card(u,force=false){
  if(!force&&u.readAgain>s.now)return
  u.readAgain=s.now+370
  s.event('spoon-role',{
   round:a.round,spy:u.id===thief,inked:u.id===thief?fake:-1,
   vote:u.ballot,clues:u.findings
  },u)
 }
 function reset(u){
  const m=u.m
  Object.assign(m,{post:-1,load:-1,stamp:0,awayAt:0,gate:s.humans.length===1&&!hard?2:1,chosen:false})
  u.lastTap=0;u.lastScan=0;u.doneAt=0;u.readAgain=0;u.lastEye=null;u.findings=[-1,-1,-1,-1]
  u.ballot=-1;u.spokeAt=0;u.round=a.round
 }
 function resetPosition(u){
  const start=spoonStart(layout,u.m.place)
  const q=d.posts[u.m.place%4].q
  s.teleport(u,start,look(delta(q,start)))
  u.m.awayAt=0;u.lastEye=null
 }
 function layoutCase(){
  const crew=s.humans
  const bots=a.opt.roster===1||crew.length<3
  const size=bots?4:crew.length
  const marks=badges(size)
  const colors=shuffle([2,4,0,3,1]),names=shuffle(witnesses.slice())
  const suspects=Array.from({length:size},(_,i)=>{
   const m=crew[i]?.m
   return {id:bots?'witness-'+i:m.id,name:bots?names[i]:m.name,bird:bots?colors[i]:m.bird,marks:marks[i]}
  })
  thief=''
  if(!bots){
   const current=turns.splice(0).filter(id=>suspects.some(x=>x.id===id))
   if(!current.length)current.push(...shuffle(suspects.map(c=>c.id)))
   thief=current.shift()
   turns=current
  }
  guilty=bots?randomInt(size):suspects.findIndex(o=>o.id===thief)
  real=marks[guilty].slice()
  const posts=layout.slots.map(slot=>{
   const index=take(slot),station=spoonStation(zone,index)
   return {index,q:station.q,area:station.area,reading:'',hits:0,since:0,carrier:'',doneAt:0,shot:null,shown:-1,checked:'',arrived:0}
  })
  Object.assign(d,{suspects,bots,posts,gates:[],stage:'field',complete:0,rush:0,votes:0,runoff:[],voteLock:0,found:null})
  fake=-1;counterfeit=-1
  if(bots)forge(randomInt(4))
  for(const u of s.people)if(!u.bot&&!u.m.left){
   reset(u)
   if(!u.m.offline)resetPosition(u)
  }
  s.phase('ready',a.round===1?7680:5840)
 }
 function start(){
  a.total=a.opt.length?3:1
  Object.assign(d,{recovered:0,caught:0,truth:0,suspects:[],posts:[],past:[]})
  for(const u of s.humans)Object.assign(u.m,{parcels:0,inspected:0,wonCases:0,accurate:0})
  layoutCase()
 }
 function go(){
  const seconds=layout.clock+(total()===1?34:0)+(total()===2?14:0)
  s.phase('live',Math.round(seconds*(hard?778:1000)))
 }
 function forge(index){
  const choices=d.suspects.map(p=>p.marks[index]).filter(x=>x!==real[index])
  fake=index;counterfeit=take(choices)
 }
 function trick(u){
  if(u.id!==thief||fake>=0||u.lastScan>s.now)return
  u.lastScan=s.now+505
  let i=u.m.load>=0?u.m.load:u.m.post
  if(i<0){
   const e=eye(u)
   i=d.posts.findIndex(p=>p.shown<0&&!p.shot&&dist(p.q,e)<layout.reach*1.272&&sight(e,p.q))
  }
  const p=d.posts[i]
  if(!p||p.shown>=0||p.shot||p.checked){
   s.help(u,p?.checked?'На ложке уже есть контрольная печать.':'Подлетите к стойке или возьмите ложку.','stamp');return
  }
  forge(i)
  u.m.participated=true
  card(u,true)
  s.event('spoon-ink',{i},u)
 }
 function release(u){
  const p=d.posts[u.m.post]
  if(p&&p.reading===u.id){p.reading='';p.since=0;p.hits=0}
  u.m.post=-1
  s.mark()
 }
 function drop(u){
  const i=u.m.load,p=d.posts[i]
  if(!p||p.carrier!==u.id||p.shot?.hit)return
  p.carrier='';p.shot=null;p.doneAt=0
  u.m.load=-1;u.m.stamp=0
  s.event('spoon-drop',{i})
  s.mark()
 }
 function carry(u,p,i){
  release(u)
  u.m.load=i
  u.m.stamp=s.now+(hard?24700:33300)
  p.carrier=u.id
  p.doneAt=u.m.stamp
  u.lastEye=eye(u)
  u.m.participated=true
  s.event('spoon-taken',{id:u.id,i})
  s.mark()
 }
 function tap(u,m){
  if(u.m.load>=0||u.lastTap>s.now||!Number.isInteger(m.i)||m.i<0||m.i>=4)return
  const i=m.i,p=d.posts[i]
  if(!p||!spoonReady(p))return
  const e=eye(u)
  if(dist(e,p.q)>layout.reach*1.098||!sight(e,p.q)){
   s.help(u,'Приблизьтесь к ложке с открытой стороны.','utensils')
   return
  }
  if(p.reading&&p.reading!==u.id){s.help(u,'Здесь уже работает другая птица.','users-round');return}
  if(u.m.post!==i){
   release(u);u.m.post=i
   p.reading=u.id;p.hits=0;p.since=s.now+149
   u.lastTap=s.now+172;u.doneAt=s.now+15400
   s.event('spoon-dial',{id:u.id,i})
   s.mark();return
  }
  if(m.hit!==p.hits||m.stamp!==p.since)return
  const at=Number.isFinite(m.at)?clamp(m.at,s.now-167,s.now):s.now
  if(at<p.since)return
  u.lastTap=s.now+262
  const status=spoonDial(p,i,at,hard)
  if(status.error<=status.arc+.084){
   p.hits++
   u.m.participated=true;u.doneAt=s.now+11400
   if(p.hits>=(hard?3:2)){carry(u,p,i);return}
   p.since=s.now+192
   s.event('spoon-touch',{id:u.id,i,hits:p.hits})
  }else{
   s.event('spoon-rattle',{id:u.id,i})
   u.lastTap=s.now+481
  }
  s.mark()
 }
 function toss(u,m){
  if(u.lastTap>s.now||!validRay(m.dir))return
  const i=u.m.load,p=d.posts[i]
  if(!p||p.carrier!==u.id||p.shot)return
  const e=eye(u),dir=unit(m.dir),aim=spoonAim(layout,e,dir)
  if(!aim.near){s.help(u,'Подлетите ближе к чашке.','cup-soda');return}
  if(!sight(e,layout.center)){s.help(u,'Между вами и чашкой преграда.','eye-off');return}
  if(aim.range>layout.arc*2.35&&dot(dir,spoonLook(u.rot))<-.23)return
  const hit=aim.ok
  const to=hit?layout.center:sum(e,dir,Math.min(aim.range,layout.throw*.82))
  const span=hit?Math.round(244+aim.level*341):768
  u.lastTap=s.now+span+149
  p.shot={from:e,to,at:s.now,span,hit}
  s.event('spoon-lob',{id:u.id,i,hit})
  s.mark()
 }
 function delivery(p,i){
  const u=s.place(p.carrier)
  if(u){
   u.m.load=-1;u.m.stamp=0
   u.m.parcels++;u.m.score+=12
   u.m.participated=true
  }
  p.shown=fake===i&&!p.checked?counterfeit:real[i]
  p.arrived=s.now;p.doneAt=0
  p.shot=null;p.carrier=''
  d.complete++;d.recovered++
  if(p.checked)d.truth++
  if(d.complete===3){d.rush=s.now+(hard?16300:23800);a.end=Math.min(a.end,d.rush)}
  if(d.complete===4)a.end=Math.min(a.end,s.now+3150)
  s.event('spoon-delivery',{id:u?.id||'',i,mark:p.shown,checked:!!p.checked})
  s.mark()
 }
 function gate(u){
  if(!u.m.gate||u.lastScan>s.now)return
  const q=eye(u)
  if(dist(q,layout.center)<layout.ring*1.54||d.posts.some(p=>dist(p.q,q)<layout.ring*1.35)){
   s.help(u,'Поставьте рамку на пути между уликой и чашкой.','scan-line');return
  }
  if(d.gates.some(g=>dist(q,g.q)<layout.ring*1.46)){
   s.help(u,'Здесь уже есть рамка.','scan-line');return
  }
  u.m.gate--
  u.lastScan=s.now+1040
  d.gates.push({id:u.id,q,yaw:u.rot[0],at:s.now,until:s.now+45000})
  s.event('spoon-gate',{id:u.id})
  s.mark()
 }
 function inspect(u){
  const i=u.m.load,p=d.posts[i]
  const e=eye(u),before=u.lastEye||e
  u.lastEye=e
  if(!p||p.checked||p.shot||!d.gates.length)return
  for(const g of d.gates){
   if(g.until<=s.now||s.now<g.at+370||u.id===g.id&&total()>1)continue
   if(!spoonSweep(before,e,g.q,layout.ring)||!sight(e,g.q))continue
   const owner=s.place(g.id)
   if(!owner)continue
   g.until=s.now
   owner.m.score+=7;owner.m.inspected++;owner.m.participated=true
   owner.findings[i]=real[i]
   p.checked=g.id
   s.event('spoon-proved',{id:u.id,owner:g.id,i})
   card(owner,true)
   s.mark();break
  }
 }
 function ask(runoff=[]){
  d.stage='vote'
  d.runoff=runoff;d.votes=0;d.voteLock=0
  for(const u of s.people){
   u.ballot=-1;u.m.chosen=false
   if(u.m.post>=0)release(u)
   if(u.m.load>=0)drop(u)
  }
  s.phase('gap',runoff.length?12900:hard?24400:36100)
  s.event('spoon-trial',{runoff:!!runoff.length})
 }
 function countVotes(){
  const n=s.humans.filter(u=>u.ballot>=0).length
  d.votes=n
  if(n===total()&&n){
   if(!d.voteLock)d.voteLock=s.now+(n===1?2580:4250)
  }else d.voteLock=0
  s.mark()
 }
 function vote(u,m){
  const k=m.index
  if(!Number.isInteger(k)||k<0||k>=d.suspects.length||u.spokeAt>s.now)return
  if(d.runoff.length&&!d.runoff.includes(k))return
  u.spokeAt=s.now+146
  u.ballot=k;u.m.chosen=true
  u.m.participated=true
  countVotes();card(u,true)
 }
 function reveal(deny=false){
  const active=s.humans
  const tally=d.suspects.map((p,i)=>active.filter(u=>u.ballot===i).length),best=Math.max(...tally)
  const leaders=tally.map((sum,i)=>sum===best&&sum>0?i:-1).filter(i=>i>=0)
  if(leaders.length>1&&!d.runoff.length)return ask(leaders)
  const choice=leaders.length===1?leaders[0]:-1
  const solved=choice===guilty
  const votes=active.map(u=>({id:u.id,index:u.ballot}))
  d.stage='reveal'
  if(solved)d.caught++
  const altered=fake>=0&&d.posts[fake].shown>=0&&d.posts[fake].shown!==real[fake]
  const winners=[]
  for(const u of active){
   const spy=u.id===thief
   const correct=u.ballot===guilty
   const win=spy?!solved:solved
   if(!spy&&correct){u.m.accurate++;u.m.score+=12}
   if(win){
    winners.push(u.id)
    if(u.m.participated){
     u.m.wonCases++
     u.m.score+=spy?39:28
    }
   }
  }
  d.found={choice,guilty,real:real.slice(),fake:altered?fake:-1,tie:leaders.length>1,solved,votes,winners,deny}
  d.past.push({id:d.suspects[guilty].id,name:d.suspects[guilty].name,solved})
  s.phase('gap',6820)
  s.event('spoon-truth',{solved})
 }
 function final(){
  const active=s.humans,soloCase=a.total===1
  const victors=Math.max(0,...active.map(u=>u.m.wonCases))
  const ids=soloCase?d.found.winners:active.filter(u=>victors>0&&u.m.wonCases===victors).map(u=>u.id)
  const title=soloCase?(d.found.solved?'Сороку вычислили!':'Сорока ушла с добычей'):'Следствие окончено'
  const detail='Сорока · '+d.past.map(q=>q.name).join(', ')+' · Раскрыто '+d.caught+' из '+a.total+' · Ложки '+d.recovered+' из '+(4*a.total)
  s.finish({success:ids.length>0,title,detail,winners:ids})
 }
 function input(u,m){
  if(m.round!==a.round||u.round!==a.round)return
  if(m.action==='read')return card(u)
  if(s.now>=a.end)return
  if(d.stage==='vote'){
   if(m.action==='vote'&&m.runoff===Number(!!d.runoff.length))vote(u,m)
   return
  }
  if(a.phase!=='live'||d.stage!=='field'||!insideMap(u))return
  switch(m.action){
   case'tap':tap(u,m);break
   case'toss':toss(u,m);break
   case'cancel':
    if(u.m.post>=0)release(u)
    else if(u.m.load>=0)drop(u)
    break
   case'gate':gate(u);break
   case'forge':trick(u);break
  }
 }
 function advanceBird(u){
  const m=u.m
  if(!insideMap(u)){
   if(!m.awayAt){m.awayAt=s.now+departureLimit;s.mark()}
   if(s.now>=m.awayAt){
    if(m.load>=0)drop(u)
    if(m.post>=0)release(u)
    resetPosition(u)
    s.event('spoon-return',{},u)
    s.mark()
   }
   return
  }
  if(m.awayAt){m.awayAt=0;s.mark()}
  if(m.post>=0){
   const p=d.posts[m.post]
   if(s.now>u.doneAt||dist(p.q,eye(u))>layout.reach*1.294)release(u)
  }
  if(m.load>=0&&s.now>m.stamp)drop(u)
  inspect(u)
 }
 function tick(){
  if(a.phase==='ready')return
  if(d.stage==='vote'){
   if(s.now>=a.end||d.voteLock&&s.now>=d.voteLock)reveal()
   return
  }
  if(d.stage==='reveal'){
   if(s.now>=a.end){
    if(a.round>=a.total)return final()
    a.round++
    layoutCase()
   }
   return
  }
  for(const [i,p]of d.posts.entries())if(p.shot&&s.now>=p.shot.at+p.shot.span){
   if(p.shot.hit)delivery(p,i)
   else {p.shot=null;s.mark()}
  }
  if(s.now>=a.end){
   // A good throw made inside the limit still counts while it is in flight.
   for(const [i,p]of d.posts.entries())if(p.shot?.hit)delivery(p,i)
   if(d.complete<2)reveal(true)
   else ask()
   return
  }
  for(const u of s.humans)advanceBird(u)
  if(d.gates.some(g=>g.until<=s.now)){
   d.gates=d.gates.filter(g=>g.until>s.now)
   s.mark()
  }
 }
 function offline(u){
  if(u.m.post>=0)release(u)
  if(u.m.load>=0)drop(u)
  u.lastEye=null
  if(d.stage==='vote')countVotes()
 }
 function rejoin(u){
  if(u.round!==a.round){reset(u);resetPosition(u)}
  if(d.stage==='vote')countVotes()
  card(u,true)
  s.mark()
 }
 return {start,go,input,tick,leave:offline,offline,rejoin}
}
module.exports.badges=badges
