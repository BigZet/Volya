const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('../src/diveHost.cjs')
const {divePost,diveTag,diveHat,distance,horizontal,near,add,sub,normal,delta,heading,fieldCount,along,
 runGates,pulleys,capstan,parcel,slip,species}=require('../src/diveRules.js')
const {bottlesByArea,bottleAt,targetFor,collide,clearLine}=require('../src/diveSound.js')
const {bases,testimony,validate,rowsByPilot}=require('../src/diveLetters.cjs')
const {resident}=require('../src/diveFishLogic.js')

function session(n,task){
 const original=Date.now
 let now=612791
 const room={list:new Map(),s:{zone:0,open:true,freight:{}}},events=[],states=[]
 const api={
  send(ws,m){
   if(m.op==='state'){states[ws.i]=m;return}
   events.push({...structuredClone(m),p:ws.i})
  },
  all(r,m){for(const p of r.list.values())api.send(p.ws,m)},note(){},
  progress:{give(p,xp,title,shells,key){p.stats.xp+=xp;if(key)p.stats.seen.push(key)}},
  grantHat(p,id){if(p.hats.includes(id))return false;p.hats.push(id);return true}
 }
 const game=build(api)
 const players=Array.from({length:n},(_,i)=>{
  const id='dive-'+i,p={id,name:'Лоцман '+i,bird:i,zone:0,p:divePost.slice(),rot:[0,0],ws:{id,i},stats:{seen:[],best:{},xp:0},hats:[]}
  room.list.set(id,p)
  return p
 })
 const send=(i,op,extra={})=>game.packet(room,players[i],{t:'dive',op,sid:room.dive?.sid,...extra})
 function time(ms=100){
  const to=now+ms
  while(to>now){now=Math.min(to,now+50);game.tick(room,now)}
 }
 const who=i=>room.dive?.crew.get(players[i].id)
 function place(i,q,yaw=-Math.PI*.5){
  const u=who(i)
  u.q=q.slice();u.yaw=yaw;u.v=[0,0,0];u.w=0
 }
 const drive=(i,bits,ms=120)=>{
  while(ms>0){const t=Math.min(ms,280);send(i,'controls',{bits});time(t);ms-=t}
 }
 function start(hard=false,free=false){
  send(0,'open')
  for(let i=1;i<n;i++)send(i,'enter')
  if(hard){send(0,'hard');time(190)}
  if(free){send(0,'trip');time(190)}
  send(0,'start');time(205)
  return room.dive.d
 }
 function disconnect(i){
  room.list.delete(players[i].id)
  game.leave(room,players[i])
 }
 function rejoin(i){
  const p=players[i]
  room.list.set(p.id,p);game.join(room,p)
 }
 try{
  Date.now=()=>now
  return task({game,room,players,events,states,send,time,who,place,drive,start,disconnect,rejoin,now:()=>now})
 }finally{Date.now=original}
}
const unit=i=>[[-21.08,6.11,.02],[-12.56,6.62,.11],[-12.16,7.83,-5.431]][i]
function survey(e,d){
 const total=e.players.length,delay=total===1?1500:190
 for(let i=0;i<3;i++){
  const pilot=i%Math.min(3,total)
  if(i>=total)e.time(1509)
  e.place(pilot,unit(i));e.send(pilot,'sonar')
  assert.equal(d.marks.length,i+1)
  e.time(delay)
 }
 e.time(1723)
 assert.ok(d.bottles.every(b=>b.q&&b.on<=e.now()))
}
function extract(e,d){
 for(const b of d.bottles){
  const i=b.i%e.players.length
  e.place(i,targetFor(b.q));e.send(i,'magnet')
  assert.equal(e.who(i).line?.type,'mail',JSON.stringify(b))
  e.drive(i,16|256,1509)
  assert.ok(b.found,'Failed to recover '+JSON.stringify(b))
 }
 assert.equal(d.phase,'inquest')
}
function solve(e,d){
 const target=e.room.dive.case.target
 for(let k=0;k<3;k++){
  e.send(0,'pick',{k,n:target[k]});e.time(117)
 }
 for(let i=0;i<e.players.length;i++)if(e.who(i)&&!e.who(i).watch&&!e.who(i).offline)e.send(i,'sign',{revision:d.judge.revision})
 assert.equal(d.phase,'chase')
}
function capture(e,d){
 const berth=()=>{
  const q=d.fish.q
  for(const height of [.33,-.31,1.377])for(let i=0;i<12;i++){
   const p=add(q,[1.483*Math.sin(Math.PI*i/6),height,1.483*Math.cos(Math.PI*i/6)])
   if(collide(p.slice(),null,.661,0)<0&&clearLine(p,q,.038,0))return p
  }
  throw Error('Fish stranded at '+q.join(',')+' '+d.answer.join(','))
 }
 e.place(0,berth())
 e.send(0,'call',{i:d.answer[2]})
 e.time(291)
 const i=e.players.length>1?1:0
 e.place(i,berth());e.send(i,'magnet')
 assert.equal(d.phase,'turn')
 e.time(328)
}
function wheels(e,d){
 for(let i=0;i<2;i++){
  const actor=i%e.players.length
  e.place(actor,add(pulleys[i].q,[.14,0,-1.936]))
  e.send(actor,'magnet')
  assert.equal(e.who(actor).line?.type,'capstan')
  const w=d.wheels[i]
  for(let k=0;k<99&&!w.open;k++){
   const shift=w.drift>.237?32:w.drift<-.237?16:0
   e.drive(actor,(capstan(d,i)>0?4:8)|shift,163)
  }
  assert.ok(w.open,JSON.stringify(w))
 }
 assert.equal(d.phase,'raising')
 e.time(2913)
}
function runToCargo(e,hard=false,route){
 const d=e.start(hard)
 if(route!==undefined)d.tide=route
 survey(e,d);extract(e,d);solve(e,d);capture(e,d);wheels(e,d)
 return d
}
test('Aquarium • every acoustic log has exactly one solution, and no bottle can be omitted',()=>{
 for(const hard of [false,true])for(const i of bases[+hard].keys()){
  const {rows,target}=testimony(hard,i),n=fieldCount(hard)
  const all=Array.from({length:n*n*n},(_,j)=>[Math.floor(j/n/n),Math.floor(j/n)%n,j%n])
  assert.deepEqual(all.filter(k=>validate(rows,k)),[target])
  for(let q=0;q<rows.length;q+=2){
   const rest=rows.filter(v=>v.i!==q&&v.i!==q+1)
   assert.ok(all.filter(k=>validate(rest,k)).length>1)
  }
  for(let m=1;m<=6;m++){
   const crew=Array.from({length:m},(_,id)=>({id}))
   const deal=rowsByPilot(rows,crew)
   assert.ok(crew.every(v=>deal.get(v.id).length>0))
   assert.equal(new Set([...deal.values()].flat()).size,rows.length)
  }
 }
})
test('Aquarium • soundings, hold, posts and both freight routes have free water',()=>{
 for(let i=0;i<6;i++)assert.equal(collide(slip(i),null,.661,0),-1)
 for(const xz of bottlesByArea.flat()){
  const q=bottleAt(xz),p=targetFor(q)
  assert.equal(collide(p.slice(),null,.661,0),-1)
  assert.ok(clearLine(q,p,.034,0))
  assert.ok(clearLine(p,[p[0],3.71,p[2]],.661,0))
 }
 assert.equal(collide(parcel.slice(),null,.71,1),-1)
 assert.equal(clearLine(parcel,[3.28,7,.1],.13,0),false)
 assert.ok(clearLine(parcel,[3.28,7,.1],.71,1))
 for(const hard of [false,true])for(const t of [0,1])for(const k of runGates(hard,t))assert.equal(collide(k.q.slice(),null,.71,1),-1)
})
test('Aquarium • the triangle must include actual lateral motion. An echo cannot be forged.',()=>session(1,e=>{
 const d=e.start(true)
 e.send(0,'sonar',{q:[0,0,0]});e.time(1700);e.send(0,'sonar')
 assert.equal(d.marks.length,1)
 e.time(1596)
 e.place(0,add(d.marks[0].q,[7,0,0]));e.send(0,'sonar');e.time(1596)
 e.place(0,add(d.marks[0].q,[13,0,0]));e.send(0,'sonar')
 assert.equal(d.marks.length,2)
 assert.equal(e.states[0].data.bottles[0].q,null)
 assert.equal(e.states[0].data.answer,null)
 e.send(0,'magnet');assert.equal(e.who(0).line,null)
}))
test('Aquarium • inquest transmits only assigned rows, changes hands, checks fresh signatures',()=>session(3,e=>{
 const d=e.start()
 survey(e,d);extract(e,d)
 assert.equal(e.states[0].rows.length,2)
 assert.equal(e.states[1].rows.length,2)
 assert.equal(e.states[2].rows.length,2)
 assert.equal(e.states[0].data.answer,null)
 assert.equal(e.states[0].data.judge.target,undefined)
 e.send(0,'hail',{i:e.states[2].rows[0].i})
 assert.equal(d.judge.signal,null)
 e.send(1,'sign',{revision:d.judge.revision})
 assert.equal(e.who(1).signature,false)
 const stale=d.judge.revision
 e.disconnect(1)
 assert.equal(e.states[0].rows.length+e.states[2].rows.length,6)
 e.rejoin(1)
 assert.ok(d.judge.revision>stale)
 e.send(0,'sign',{revision:stale});e.time(382)
 assert.equal(e.who(0).signature,false)
 e.send(2,'watch');e.time(211)
 assert.equal(e.who(2).watch,true)
 assert.equal(e.states[2].rows.length,0)
 solve(e,d)
 assert.equal(d.phase,'chase')
}))
test('Aquarium • all player counts can find the key and turn both shipboard winches',()=>{
 for(let i=1;i<=6;i++)session(i,e=>runToCargo(e,!!(i%2),i))
})
module.exports={session,runToCargo,survey,extract,solve,capture,wheels}

function towSolo(e,d){
 const u=e.who(0),route=runGates(d.hard,d.tide)
 e.place(0,add(parcel,[0,2.796,0]),Math.PI*.5)
 e.send(0,'magnet')
 assert.equal(u.line?.type,'cargo')
 // No warping the boat or parcel beyond this point. Use only its helm,
 // ballast and winch. Both low channels and the high inlet must work.
 for(let k=0;k<700&&d.phase==='raising';k++){
  const c=d.cargo,g=route[c.gate]
  const to=add(g.q,normal(c.q,g.q),distance(c.q,g.q)<1.675?.78:1.923)
  const target=[to[0],g.q[1]+1.394,to[2]]
  const turn=delta(heading(u.q,target),u.yaw)
  let bits=256
  if(!c.gate)bits|=16
  else{
   if(Math.abs(turn)>.134)bits|=turn>0?4:8
   if(Math.abs(turn)<.29&&horizontal(u.q,target)>.516)bits|=1
   const dy=target[1]-u.q[1]-.186*u.v[1]
   if(Math.abs(dy)>.216)bits|=dy>0?16:32
  }
  e.drive(0,bits,153)
 }
 assert.equal(d.phase,'feast')
 assert.equal(d.cargo.gate,route.length)
 assert.equal(d.snaps,0)
 e.time(5223)
 assert.equal(d.phase,'result')
 assert.deepEqual(e.players[0].hats,[diveHat])
 assert.ok(e.players[0].stats.seen.includes(diveTag))
 assert.equal(e.players[0].stats.best['dive:'+Number(d.hard)],d.time)
}
test('Aquarium • salvage under real strokes, through the pump and stone arch, to a rewarded finish',()=>{
 for(let t=0;t<4;t++)session(1,e=>towSolo(e,runToCargo(e,!!(t&2),t)))
})
test('Aquarium • shared sling retains one cable on partner disconnect and cannot be recalled remotely',()=>session(2,e=>{
 const d=runToCargo(e,true,11)
 for(let i=0;i<2;i++){
  e.place(i,add(parcel,[0,2.537,i?.872:-.872]))
  e.send(i,'magnet')
 }
 assert.equal(d.cargo.liftedBy.length,2)
 e.send(0,'rescue')
 assert.equal(d.rescues,0)
 for(let n=0;n<8;n++){
  for(let i=0;i<2;i++)e.send(i,'controls',{bits:272})
  e.time(154)
 }
 assert.ok(d.cargo.q[1]>parcel[1]+1.6)
 assert.ok(d.cargo.max===2&&d.joint>0)
 e.disconnect(0)
 assert.deepEqual(d.cargo.liftedBy,[e.players[1].id])
 assert.equal(d.leader,e.players[1].id)
 e.rejoin(0)
 assert.equal(e.who(0).line,null)
 e.send(1,'rescue')
 assert.equal(d.rescues,1)
 assert.equal(d.cargo.liftedBy.length,0)
}))
test('Aquarium • a remote pilot can launch after the first captain disconnects',()=>session(2,e=>{
 e.players[1].p=[2,2,2]
 e.send(0,'open');e.send(1,'enter')
 const d=e.room.dive.d
 e.send(1,'start');e.time(142)
 assert.equal(d.phase,'lobby')
 e.disconnect(0)
 assert.equal(d.leader,e.players[1].id)
 e.send(1,'start');e.time(181)
 assert.equal(d.phase,'bottles')
 e.rejoin(0)
 assert.equal(e.who(0).offline,0)
 assert.equal(d.leader,e.players[1].id)
}))
test('Aquarium • a stale sid, forged motion or forged achievement cannot replace the helm',()=>session(1,e=>{
 e.players[0].p=[0,0,0];e.send(0,'open');assert.equal(e.room.dive,undefined)
 e.players[0].p=divePost.slice()
 const d=e.start(),u=e.who(0)
 e.send(0,'controls',{bits:129,sid:'old'})
 e.send(0,'controls',{bits:Infinity})
 e.send(0,'controls',{bits:65535})
 e.send(0,'feast',{p:parcel,gate:6});e.time(463)
 assert.equal(d.phase,'bottles')
 assert.deepEqual(u.q,slip(0))
 assert.equal(e.players[0].stats.xp,0)
 e.send(0,'controls',{bits:129});e.time(1495)
 assert.ok(distance(u.q,slip(0))>.5&&distance(u.q,slip(0))<4.2)
 assert.equal(u.brake,true)
 e.game.zone(e.room)
 assert.equal(e.room.dive,undefined)
}))
test('Aquarium • the field guide requires a steady, close approach to a moving fish',()=>session(1,e=>{
 const d=e.start(false,true)
 const {nowSeconds}=require('../src/diveRules.js')
 e.drive(0,256,1722)
 assert.equal(d.phase,'free')
 assert.equal(e.who(0).photos,0)
 for(let i=0;i<5;i++){
  for(let trial=0;trial<54&&!d.album[i].by;trial++){
   const q=resident(i,nowSeconds(d,e.now())).q
   const p=[[0,1.08,-2.723],[0,.524,2.814],[2.535,1.18,0],[-2.542,1.16,0]]
    .map(v=>add(q,v)).find(v=>collide(v.slice(),null,.661,1)<0&&clearLine(v,q,.06,1))
   if(p){e.place(0,p,heading(p,q));e.drive(0,320,164)}
   else e.time(220)
  }
  assert.ok(d.album[i].by,species[i].name)
 }
 assert.equal(e.who(0).photos,5)
 assert.equal(e.players[0].hats.length,0)
}))
