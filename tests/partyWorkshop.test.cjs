// Public room protocol with a simulated clock. No server, files or sockets.
const test=require('node:test')
const assert=require('node:assert/strict')
const makeParty=require('../src/partyHost.cjs')
const {cakeRoute,cakePoint}=require('../src/partyCake.js')
const {hushStage,hushRing}=require('../src/partyHush.js')
const {spoonProfiles,spoonEye,spoonDial,spoonLooks}=require('../src/partySpoons.js')
const {badges}=require('../src/partySpoonsHost.cjs')
const {blocked}=require('../src/partyWalls.cjs')
const {dist,delta,lerp,look}=require('../src/partyTracks.js')
function session(size,play){
 const originalNow=Date.now
 let time=91726253
 Date.now=()=>time
 const msgs=[]
 const room={list:new Map(),away:new Map(),s:{zone:0,open:true,freight:{}}}
 const api={
  send(ws,message){if(ws&&message.op!=='pose'&&message.op!=='state')msgs.push({to:ws.id,...structuredClone(message)})},
  say(p,text){api.send(p.ws,{t:'say',text})},
  all(r,message){for(const p of r.list.values())api.send(p.ws,message)},
  act(){},update(){},info(){},
  progress:{give(p,amount){p.stats.xp+=amount}},
  grantHat(p,index){if(p.hats.includes(index))return false;p.hats.push(index);return true}
 }
 const game=makeParty(api)
 const flock=Array.from({length:size},(_,i)=>{
  const id='peach'+i,p={id,name:'Зефир '+i,p:[.1*i,1,1],rot:[0,0],zone:0,bird:i%6,ws:{id},flags:0,hats:[],stats:{best:{},seen:[],xp:0}}
  room.list.set(id,p);game.join(room,p);return p
 })
 const send=(i,op,extra={})=>game.packet(room,flock[i],{t:'party',op,sid:room.party?.a.sid,...extra})
 function input(i,action,options){send(i,'input',{action,round:room.party.a.round,...options})}
 function advance(ms){
  const end=time+ms
  while(time<end){time=Math.min(end,time+50);game.tick(room,time)}
 }
 function open(mode,opt={}){
  send(0,'open',{mode,opt})
  if(size>1){for(let i=1;i<size;i++)send(i,'in');send(0,'begin')}
  const a=room.party.a
  assert.equal(a.phase,'ready')
  advance(a.end-time+50)
  assert.equal(a.phase,'live')
  return a
 }
 function offline(i){
  const p=flock[i];p.ws=null
  room.away.set(p.id,p);room.list.delete(p.id);game.leave(room,p)
 }
 function rejoin(i){
  const p=flock[i];p.ws={id:p.id}
  room.away.delete(p.id);room.list.set(p.id,p);game.join(room,p)
 }
 const now=()=>time
 function fly(i,to,face=to){
  const p=flock[i],from=p.p.slice(),n=Math.ceil(dist(from,to)/.674)||1
  for(let k=1;k<=n;k++){
   advance(71);p.p=lerp(from,to,k/n);p.rot=look(delta(face,p.p));p.flags=1;game.move(room,p,time)
  }
 }
 try{play({room,flock,msgs,open,send,input,advance,offline,rejoin,now,fly})}
 finally{Date.now=originalNow}
}

test('Cat watches one spot, can be diverted and never strands an abandoned rope',()=>{
 session(2,({open,room,input,advance,offline,rejoin,now})=>{
  const a=open('paw'),d=a.data,s=room.party
  const side=hushStage(d.index,d.variation),ring=hushRing(side,0,-1,0)
  const [runner,friend]=s.humans
  Object.assign(runner.pilot,{x:ring.x,y:ring.y})
  input(0,'peck',{round:99})
  assert.equal(d.doors[0].held,'')
  input(0,'peck')
  assert.equal(d.doors[0].held,runner.id)
  offline(0)
  assert.equal(d.doors[0].held,'')
  rejoin(0)
  advance(8200)
  assert.equal(d.cat.phase,'watch')
  assert.equal(d.cat.victim,runner.id)
  input(1,'call')
  assert.equal(d.cat.victim,friend.id)
  const pinned=d.cat.x
  input(1,'drive',{bits:2});advance(200)
  assert.equal(d.cat.x,pinned)
  assert.ok(d.assists>=1)
  advance(d.cat.due-now()+50)
  assert.equal(runner.m.knots,0)
  assert.equal(d.cat.phase,'paw')
 })
})

test('Flock controls create roll, braking has a cooldown and a stale move ends',()=>{
 session(3,({room,open,input,advance,offline,rejoin,now})=>{
  const a=open('cake'),d=a.data
  input(0,'drive',{bits:333})
  input(1,'drive',{bits:15,round:0})
  advance(200)
  assert.deepEqual(d.controls,[0,0,0])
  input(0,'drive',{bits:6})
  advance(451)
  assert.ok(d.pose[0]>50&&d.pose[4]<-80)
  input(1,'brace')
  const brake=d.braced
  assert.ok(brake>now())
  input(0,'brace')
  assert.equal(a.members[0].brake,0,'one hand on the brake is enough')
  offline(0)
  assert.equal(room.party.humans.length,2)
  advance(1420);rejoin(0)
  input(1,'brace')
  assert.equal(brake,d.braced)
  input(2,'drive',{bits:4})
  advance(850)
  assert.deepEqual(d.controls,[0,0,0])
  assert.ok(d.pose.every(Number.isFinite))
 })
})

function serve(t,a){
 let round=0,route,last=0,previous=-1
 const {flock,input,advance,now}=t
 for(let k=0;k<2000&&a.phase!=='results';k++){
  if(a.phase!=='live'||a.data.clearAt){advance(100);continue}
  const d=a.data
  if(round!==a.round){
   round=a.round;route=cakeRoute(d.index,d.seed,!!a.opt.hard)
   last=0;previous=-1
  }
  const station=route.points[d.next]
  const [x,y,vx,vy]=d.pose.map(v=>v*.001)
  const near=route.obstacles.find(o=>o.x<station.x&&o.x-x>-.987&&o.x-x<2.8)
  const aim=near?(near.kind==='pot'?1.32:near.kind==='pin'?.115:.604):cakePoint(station,now()-d.start)
  const gap=station.x-x,dy=aim-y-.168*vy
  const forward=gap>.228&&vx<Math.min(1.82,Math.sqrt(Math.max(0,gap-.075)*3.54))
  const bits=(forward?2:0)|(dy>.029?4:dy<-.15?8:0)
  if(previous!==bits||now()-last>=210){
   flock.forEach((p,i)=>input(i,'drive',{bits}))
   previous=bits;last=now()
  }
  if(gap<.24&&Math.abs(vx)>.821&&a.members[0].brake<=now())input(0,'brace')
  advance(50)
 }
 assert.equal(a.phase,'results')
 assert.equal(a.result.success,true)
}
test('A solo bird and a full flock can finish three orders by ordinary input',()=>{
 for(const size of [1,6])session(size,t=>{
  const a=t.open('cake',{length:1,hard:size===6?1:0})
  serve(t,a)
  assert.equal(a.data.items,8)
  assert.equal(a.data.completed,3)
  for(const p of t.flock){
   assert.ok(p.stats.seen.includes('pwin:cake'))
   assert.ok(p.stats.xp>0)
  }
 })
})

test('Workshop medal survives separate games and has a single payout',()=>{
 session(1,t=>{
  const me=t.flock[0]
  me.stats.seen.push('pwin:paw','pwin:vault')
  const a=t.open('cake')
  t.advance(a.end-t.now()+200)
  assert.equal(a.result.success,false)
  assert.deepEqual(me.hats,[])
  serve(t,t.open('cake'));serve(t,t.open('cake'))
  assert.deepEqual(me.hats,[19])
  assert.equal(t.msgs.filter(e=>e.t==='medal'&&e.id==='cutlery').length,1)
  assert.equal(me.stats.seen.filter(w=>w==='pwin:cake').length,1)
 })
})

const {vaultRoll}=require('../src/partyVault.js')
const {vaultPlan,vaultGenerate}=require('../src/partyVaultPuzzle.cjs')
const panelsFrom=(sheets,w)=>sheets.map(walls=>({
 walls,paths:Array.from({length:4},(_,i)=>walls.map((_,cell)=>vaultRoll(walls,cell,i,w)))
}))
function sheets(t,i){
 const d=t.room.party.a.data
 t.input(i,'read',{revision:d.revision})
 const note=t.msgs.findLast(e=>e.to===t.flock[i].id&&e.what==='vault-sheet'&&e.revision===d.revision)
 assert.ok(note,'private blueprint arrived')
 return note.sheets
}
test('Bank route is solvable by simultaneous tilts on every difficulty',()=>{
 for(const size of [2,3])for(const hard of [false,true])for(let n=1;n<7;n++)for(const seed of [0,19,879213]){
  const b=vaultGenerate(n,size,hard,seed)
  const plan=vaultPlan(b.panels,b.start,b.finish)
  assert.equal(plan.length,b.par)
  assert.ok(b.par>=3)
  const end=plan.reduce((p,k)=>p.map((cell,i)=>vaultRoll(b.panels[i].walls,cell,k,b.w)),b.start)
  assert.deepEqual(end,b.finish)
 }
})

test('No secret walls in public snapshots; reconnect and a hanging vote are recoverable',()=>{
 session(3,t=>{
  const a=t.open('vault'),d=a.data
  assert.equal('walls' in d,false)
  assert.equal('seed' in d,false)
  for(let i=0;i<3;i++)assert.deepEqual(sheets(t,i).map(Boolean),[0,1,2].map(j=>i===j))
  t.offline(1)
  const following=[sheets(t,0),sheets(t,2)]
  assert.ok(following.some(f=>f[1]))
  t.rejoin(1)
  assert.deepEqual(sheets(t,1).map(Boolean),[false,true,false])
  t.input(0,'pin',{index:1,step:0})
  assert.equal(d.clamp,0)
  t.advance(178)
  t.input(0,'vote',{dir:2,step:-1})
  t.input(1,'vote',{dir:0,round:2,step:0})
  t.input(2,'vote',{dir:22,step:0})
  assert.equal(d.lead,-1)
  t.input(0,'vote',{dir:3,step:0})
  t.input(1,'vote',{dir:1,step:0})
  t.advance(19100)
  assert.equal(d.step,0,'the third seat can be covered but a dissenting vote remains')
  assert.equal(a.members[2].trust,true)
  assert.ok(sheets(t,0)[2]||sheets(t,1)[2])
  t.input(2,'vote',{dir:0,step:0})
  assert.equal(a.members[2].trust,false)
  assert.deepEqual(sheets(t,2).map(Boolean),[false,false,true])
 })
})

test('A clamp holds one nut only, undo returns the unused clamp and the entire state',()=>{
 session(1,t=>{
  const a=t.open('vault'),d=a.data
  const p=panelsFrom(sheets(t,0),d.w)
  const start=d.pos.slice()
  const dir=[0,1,2,3].find(k=>p.every((o,i)=>o.paths[k][start[i]]!==start[i]))
  const turn=dir??vaultPlan(p,d.pos,d.goal)[0]
  const lock=dir==null?p.findIndex((o,i)=>o.paths[turn][start[i]]===start[i]):0
  t.input(0,'pin',{index:lock,step:d.step})
  t.advance(177)
  t.input(0,'vote',{dir:turn,step:d.step})
  t.advance(1698)
  assert.equal(d.pos[lock],start[lock])
  assert.equal(d.depth,1)
  assert.notDeepEqual(d.pos,start)
  t.input(0,'vote',{dir:4,step:d.step})
  t.advance(1798)
  assert.deepEqual(d.pos,start)
  assert.equal(d.seal,0)
  assert.equal(d.depth,0)
 })
})
test('Two clients use complementary plans and spacebar consent to win the three safes',()=>{
 session(2,t=>{
  const a=t.open('vault'),d=a.data
  for(let round=1;round<=3;round++){
   assert.equal(a.round,round)
   const left=sheets(t,0),right=sheets(t,1)
   const steps=vaultPlan(panelsFrom([left[0],right[1]],d.w),d.pos,d.goal)
   for(let j=0;j<steps.length;j++){
    const proposal=j%2
    t.input(proposal,'vote',{dir:steps[j],step:d.step})
    t.advance(240)
    assert.equal(d.depth,j)
    t.input(1-proposal,'agree',{step:d.step})
    t.advance(844)
    assert.equal(d.depth,j+1)
   }
   t.advance(5400)
  }
  assert.equal(a.result.success,true)
  assert.equal(d.stars,9)
  assert.equal(d.joint,d.steps)
  for(const p of t.flock)assert.ok(p.stats.seen.includes('pwin:vault'))
 })
})

function spoonActions(t){
 const {input,fly,flock,advance,room,now}=t
 const a=room.party.a,d=a.data,map=spoonProfiles[a.zone]
 const moveEye=(i,eye,target=eye)=>{
  const y=spoonEye([0,0,0],flock[i].bird,true)[1]
  fly(i,[eye[0],eye[1]-y,eye[2]],target)
 }
 const start=(i,j)=>{
  const p=d.posts[j]
  moveEye(i,p.q)
  input(i,'tap',{i:j})
  assert.equal(p.reading,flock[i].id)
 }
 const finish=(i,j)=>{
  const p=d.posts[j]
  for(let n=0;n<(a.opt.hard?3:2);n++){
   let wait=393
   while(wait<3000&&!spoonDial(p,j,now()+wait,a.opt.hard).match)wait+=21
   advance(wait)
   input(i,'tap',{i:j,hit:p.hits,stamp:p.since,at:now()})
  }
  assert.equal(p.carrier,flock[i].id)
 }
 const give=i=>{
  const j=a.members[i].load
  assert.ok(j>=0)
  const eye=map.center.slice();eye[2]+=1.23
  assert.equal(blocked(0,eye,map.center,true),false)
  moveEye(i,eye,map.center)
  advance(522)
  input(i,'toss',{dir:[0,0,-1]})
  assert.equal(d.posts[j].shot?.hit,true)
  advance(721)
  assert.ok(d.posts[j].shown>=0)
 }
 return {start,finish,give,moveEye}
}

test('Four seals always identify the magpie even when a single mark lies',()=>{
 for(let n=3;n<=6;n++)for(let turn=0;turn<40;turn++){
  const cards=badges(n).map(marks=>({marks}))
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){
   const posts=cards[i].marks.map((x,j)=>({shown:j===k?(x+1)%3:x}))
   assert.equal(spoonLooks(cards[i],posts),3)
   assert.equal(cards.filter(p=>spoonLooks(p,posts)>=3).length,1)
  }
 }
})

test('A private role, one forgery, a physical crossing, a tied vote and runoff',()=>{
 session(3,t=>{
  const {input,advance,msgs,open,now,flock}=t
  const a=open('spoons',{hard:1}),d=a.data
  const {start,finish,give,moveEye}=spoonActions(t)
  for(let i=0;i<3;i++)input(i,'read')
  const roles=msgs.filter(p=>p.what==='spoon-role')
  const spy=flock.findIndex(p=>roles.some(msg=>msg.spy&&msg.to===p.id))
  assert.ok(spy>=0)
  assert.equal(roles.filter(p=>p.spy).length,1)
  assert.ok(!JSON.stringify(a).match(/"spy"|"thief"|"guilty"|"inked"|"counterfeit"/))
  const detective=(spy+1)%3,other=(spy+2)%3
  start(spy,0)
  input(spy,'forge')
  assert.equal(msgs.filter(e=>e.what==='spoon-ink').length,1)
  input(spy,'tap',{i:0,stamp:-1,hit:0,at:now()})
  assert.equal(d.posts[0].hits,0)
  finish(spy,0)
  const qa=[.27,1.43,.768]
  moveEye(detective,qa)
  input(detective,'gate')
  assert.equal(d.gates.length,1)
  advance(452)
  moveEye(spy,qa);advance(100)
  assert.equal(d.posts[0].checked,flock[detective].id)
  const proof=msgs.filter(e=>e.what==='spoon-role'&&e.clues[0]>=0)
  assert.ok(proof.length===1&&proof[0].to===flock[detective].id)
  give(spy)
  assert.equal(d.posts[0].shown,d.suspects[spy].marks[0])
  for(let j=1;j<4;j++){
   start(other,j);finish(other,j);give(other)
  }
  assert.equal(d.complete,4)
  advance(a.end-now()+31)
  assert.equal(d.stage,'vote')
  for(let i=0;i<3;i++)input(i,'vote',{runoff:0,index:i})
  advance(4650)
  assert.equal(d.runoff.length,3)
  input(spy,'vote',{runoff:0,index:0})
  assert.equal(d.votes,0)
  for(let i=0;i<3;i++)input(i,'vote',{runoff:1,index:spy})
  advance(4700)
  assert.equal(d.found.guilty,spy)
  assert.equal(d.found.fake,-1)
  assert.equal(d.found.solved,true)
  advance(7100)
  assert.equal(a.phase,'results')
  assert.deepEqual(a.result.winners.sort(),[flock[detective].id,flock[other].id].sort())
 })
})

test('Investigators reset a dropped lock on disconnect and switch to four witnesses in pairs',()=>{
 session(2,t=>{
  const {open,input,advance,offline,rejoin,now}=t
  const a=open('spoons'),d=a.data,{start,finish,give}=spoonActions(t)
  assert.equal(a.opt.roster,1)
  assert.equal(d.bots,true)
  start(1,2);offline(1)
  assert.equal(d.posts[2].reading,'')
  rejoin(1)
  start(0,2);finish(0,2)
  offline(0)
  assert.equal(d.posts[2].carrier,'')
  rejoin(0)
  for(let j=0;j<4;j++){
   const i=j%2
   start(i,j);finish(i,j);give(i)
  }
  advance(a.end-now()+100)
  const match=d.suspects.findIndex(p=>spoonLooks(p,d.posts)>=3)
  assert.ok(match>=0)
  input(0,'vote',{runoff:0,index:match})
  input(1,'vote',{runoff:0,index:match})
  advance(4400)
  assert.equal(d.found.solved,true)
  assert.ok(d.found.fake>=0)
 })
})
