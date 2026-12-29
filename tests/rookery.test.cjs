const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('../src/rookeryHost.cjs')
const {watchPost,nestPos,lampPos,relative,ground,blend,toward,gap,horizontal,shoreline,netX,reefExit,Z}=require('../src/rookeryRules.js')

function session(count,fn){
 let now=231000
 const original=Date.now
 const sent=[],room={list:new Map(),s:{zone:2,freight:{}}}
 const api={
  send(ws,m){if(m.op!=='state')sent.push({for:ws.id,...structuredClone(m)})},
  all(r,m){for(const p of r.list.values())api.send(p.ws,m)},
  note(){},act(){},
  progress:{give(p,xp,title,shells,key){p.stats.xp+=xp;if(key)p.stats.seen.push(key)}},
  grantHat(p,id){if(p.hats.includes(id))return false;p.hats.push(id);return true}
 }
 const game=build(api),players=Array.from({length:count},(_,i)=>{
  const id='watch-'+i,p={id,name:'Дозорный '+i,p:watchPost.slice(),rot:[0,0],zone:2,bird:i,ws:{id},flags:0,hats:[],stats:{best:{},seen:[],xp:0}}
  room.list.set(id,p);game.join(room,p);return p
 })
 const send=(i,op,extra={})=>game.packet(room,players[i],{t:'rookery',op,sid:room.rookery?.d.sid,...extra})
 function time(ms=70){
  const to=now+ms
  while(now<to){
   now=Math.min(to,now+50)
   game.tick(room,now)
  }
 }
 const who=i=>room.rookery.crew.get(players[i].id)
 function start(hard=false,nest=0,trip=false){
  send(0,'open')
  const d=room.rookery?.d
  assert.ok(d)
  for(let i=1;i<count;i++)send(i,'enter')
  if(trip)send(0,'free')
  else if(nest)send(0,'nest',{i:nest})
  time(200)
  if(hard){send(0,'hard');time(200)}
  send(0,'start');time(200)
  return d
 }
 function move(i,q,yaw=-Math.PI*.5){
  const p=players[i]
  p.p=q.slice();p.rot=[yaw,0]
  game.move(room,p,now)
 }
 function quit(i,offline=true){
  const p=players[i]
  if(offline){room.list.delete(p.id);game.leave(room,p)}
  else send(i,'quit')
 }
 function rejoin(i){
  const p=players[i]
  p.ws={id:p.id};room.list.set(p.id,p);game.join(room,p)
 }
 const env={game,players,room,sent,who,start,send,time,move,quit,rejoin,now:()=>now}
 try{Date.now=()=>now;return fn(env)}
 finally{Date.now=original}
}
const pilot=(e,i,bits=0,light=true)=>e.send(i,'pilot',{bits,light})
function cover(e,d,who=0){
 const {time,move}=e
 for(let i=0;i<d.screens.length;i++){
  const screen=d.screens[i]
  const a=lampPos(screen.i),b=nestPos(d.nest)
  const [x,y,z]=blend(a,b,.51)
  move(who,ground(x,z),toward(b,a));time(90)
  for(let k=0;k<8&&!screen.done;k++){pilot(e,who);time(358)}
  assert.ok(screen.done)
 }
 assert.equal(d.phase,'hatch')
 time(4479);assert.equal(d.phase,'shore')
}
function drive(e,d){
 const {time,move,send}=e
 const milestones=[[-24.55,Z-1.153],[-22,Z-.967],[-18.685,Z-.968],[-16.873,Z-.968],[-14.279,Z-.463],[-11.3,Z+.09],[-10.498,Z]]
 let k=0
 const moveSpot=(q,who=0)=>{
  const point=ground(q[0]-.578,q[1])
  move(who,point)
  pilot(e,who)
 }
 function status(msg=''){
  return msg+': '+d.phase+' '+k+' '+d.babies.map(v=>[...v.q.map(x=>+x.toFixed(2)),v.afloat?'wet':'dry',v.lead,v.flip?'upside':''].join(',')).join(' ')
 }
 const knots=()=>{
  pilot(e,0,0,false);time(224)
  for(const k of d.knots){
   move(0,k.handle)
   send(0,'grip')
   assert.equal(e.who(0).grip,k.i)
   const q=k.q.slice();q[0]-=1.41
   move(0,q)
   time(d.hard?2480:1631)
   assert.ok(k.latched)
   move(0,k.q)
   send(0,'peck');time(351)
   assert.ok(k.cut)
  }
 }
 for(let step=0;step<450;step++){
  if(d.phase==='result')return
  if(d.phase==='ropes'&&!d.babies.some(v=>v.q[0]<-18.2)){knots();k=4}
  const group=d.babies.filter(v=>!v.freed&&(d.phase!=='shore'||!v.afloat))
  if(!group.length){time(223);continue}
  const rear=group.reduce((a,b)=>a.q[0]<b.q[0]?a:b)
  const lost=group.find(v=>v.flip)
  if(lost){move(0,lost.q);send(0,'peck');time(220);continue}
  const [x,y,z]=rear.q
  if(x>milestones[k][0]-.621&&k<6&&(k!==3||d.phase==='release'))k++
  const target=[milestones[k][0],y,milestones[k][1]]
  const r=horizontal(target,rear.q)
  const goal=blend(rear.q,target,Math.min(1,1.79/r))
  moveSpot([goal[0],goal[2]])
  if(d.phase==='shore'&&d.crabs.some(c=>c.prey>=0&&horizontal(c.q,goal)<1.36))send(0,'flap')
  time(278)

 }
 throw Error(status('stuck'))
}

test('Moonwatch • three nests, two tides, all hatchlings reach the reef and earn the profile reward',()=>{
 for(let n=0;n<3;n++)for(const hard of [false,true])session(1,e=>{
  const d=e.start(hard,n)
  d.tide=17
  cover(e,d)
  drive(e,d)
  assert.equal(d.phase,'result')
  assert.ok(d.babies.every(v=>v.freed&&v.gone))
  assert.equal(d.babies.length,hard?5:3)
  const p=e.players[0]
  assert.deepEqual(p.hats,[24])
  assert.ok(p.stats.seen.includes('moonwatch'))
  const xp=p.stats.xp
  e.send(0,'start');e.time(500)
  assert.equal(p.stats.xp,xp)
  assert.equal(p.stats.best['moonwatch:'+n+':'+Number(hard)],d.time)
 })
})

test('Moonwatch • someone must physically block each lamp, and a missing key-up expires',()=>session(2,e=>{
 const d=e.start()
 const a=lampPos(d.screens[0].i),b=nestPos(d.nest)
 const spot=blend(a,b,.494)
 const pos=ground(spot[0],spot[2]),yaw=toward(b,a)
 e.move(0,pos,yaw+Math.PI*.5)
 for(let i=0;i<5;i++){pilot(e,0);e.time(343)}
 assert.equal(d.screens[0].strength,0,'a leaf edge-on leaves the beam lit')
 e.move(0,pos,yaw);pilot(e,0);e.time(3000)
 assert.equal(d.screens[0].strength,0,'dropped input cannot complete a stake')
 e.move(1,pos,yaw)
 for(let i=0;i<4;i++){pilot(e,0);pilot(e,1);e.time(274)}
 assert.ok(d.screens[0].done)
 assert.equal(d.screens[1].done,0)
 assert.equal(e.who(0).leaves,1)
 assert.equal(e.who(1).leaves,1)
 assert.equal(d.joint,1)
}))

test('Moonwatch • a partner pecks the taut knot immediately, but the same bird cannot do both jobs at once',()=>session(3,e=>{
 const d=e.start()
 d.phase='ropes'
 const k=d.knots[0],q=k.q.slice()
 q[0]-=1.316
 e.move(0,k.handle);e.move(1,k.q)
 e.send(0,'grip')
 e.move(0,q);e.time(275)
 assert.ok(k.ready)
 e.send(0,'peck');assert.ok(!k.cut)
 e.send(1,'peck');assert.ok(k.cut)
 assert.equal(e.who(0).pulls,1);assert.equal(e.who(1).clips,1)
 assert.equal(e.who(0).grip,-1)
 assert.equal(d.joint,1)
 e.time(347)
 const other=d.knots[1]
 e.move(0,other.handle);e.send(0,'grip')
 e.move(0,[other.q[0]-1.243,.438,other.q[2]]);e.time(512)
 assert.ok(other.ready)
 e.quit(0)
 assert.equal(other.who,'');assert.equal(other.ready,false)
 assert.equal(d.leader,e.players[1].id)
 e.rejoin(0);assert.equal(e.who(0).grip,-1)
}))

test('Moonwatch • six rays, braking, heading and packet bounds are server owned',()=>session(6,e=>{
 const d=e.start(false,0,true)
 assert.equal(d.phase,'free')
 for(let i=0;i<6;i++){
  e.move(i,[-21.677,.34,Z-.876+.207*i]);e.send(i,'board')
  assert.ok(e.who(i).ray)
 }
 e.time(882)
 const r=e.who(1).ray
 const before=r.q.slice()
 for(let n=0;n<4;n++){pilot(e,1,4,false);e.time(308)}
 assert.ok(r.q[0]>before[0]+.68)
 pilot(e,1,16,false);e.time(371)
 const stopped=r.q.slice()
 pilot(e,1,192,false);e.move(1,[89,50,45],0);e.time(1198)
 assert.ok(horizontal(stopped,r.q)<.018,'the station lock holds against side currents')
 assert.ok(horizontal(e.players[1].p,r.q)<.19,'a forged move cannot jump the ray across the map')
 e.quit(0);e.rejoin(0)
 assert.equal(e.who(0).ray,null)
 assert.equal(d.crew.length,6)
 e.game.zone(e.room,2,0)
 assert.equal(e.room.rookery,undefined)
 assert.equal(e.game.busy(e.room,e.players[2]),false)
}))

test('Moonwatch • no remote start, forged conclusion, stale room or spectator rewards',()=>session(2,e=>{
 const p=e.players[0]
 e.move(0,[0,8,0]);e.send(0,'open');assert.equal(e.room.rookery,undefined)
 e.move(0,watchPost)
 const d=e.start(false)
 e.send(1,'result',{time:0,reward:9999});e.send(1,'quit',{sid:'wrong'})
 assert.equal(d.phase,'shade');assert.equal(d.crew.length,2)
 d.tide=17
 cover(e,d)
 drive(e,d)
 assert.ok(p.stats.xp>0);assert.equal(e.players[1].stats.xp,0)
 assert.deepEqual(e.players[1].hats,[])
}))

test('Moonwatch • overlapping mirror spots extend the guiding range',()=>{
 const {reflections}=require('../src/rookeryWild.js')
 const d={crew:[{id:'one',light:true,grip:-1},{id:'two',light:true,grip:-1}]}
 const positions=new Map([['one',{q:ground(-27.6,Z),yaw:-Math.PI*.5}],['two',{q:ground(-27.4,Z+.334),yaw:-Math.PI*.5}]])
 const together=reflections(d,positions,0)
 assert.ok(together.every(p=>p.team))
 d.crew[1].light=false
 const apart=reflections(d,positions,0)
 assert.equal(apart.length,1);assert.ok(apart[0].r<together[0].r-1)
})
