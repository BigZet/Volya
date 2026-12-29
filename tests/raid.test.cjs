// The tests use the same timed room API as a browser. The virtual clock
// permits a whole journey, including all 12 jumps, without a real socket.
const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('../src/raidHost.cjs')
const {routes,bells,board,rideMain,raidDock,raidHat,flatGap,heading,shortest,
 readSlots,fits,jumpPower,planJump,lerp,gap,itemCount,basket,dropPosition,roleSlots}=require('../src/raidRules.js')
const {manifest,allPositions}=require('../src/raidPuzzle.cjs')
const {floorRoute,clearFloor,roadOpen}=require('../src/raidRoad.js')

function session(count,fn){
 let now=123499987
 const old=Date.now
 const sent=[],room={list:new Map(),s:{zone:0,open:true,freight:{}}}
 const api={
  send(ws,m){if(m.op!=='state')sent.push({for:ws.id,...structuredClone(m)})},
  all(r,m){for(const p of r.list.values())api.send(p.ws,m)},
  note(){},act(){},
  progress:{give(p,xp,title,shells,key){p.stats.xp+=xp;if(key)p.stats.seen.push(key)}},
  grantHat(p,id){if(p.hats.includes(id))return false;p.hats.push(id);return true}
 }
 const game=build(api),players=Array.from({length:count},(_,i)=>{
  const id=' bird-'+i,p={id,name:'Стажёр '+i,p:[-.441,.007,-2.947],rot:[0,0],zone:0,bird:i,ws:{id},flags:0,hats:[],stats:{best:{},seen:[],xp:0}}
  room.list.set(id,p);game.join(room,p);return p
 })
 const send=(i,op,extra={})=>game.packet(room,players[i],{t:'raid',sid:room.raid?.d.sid,op,...extra})
 function time(ms=70){
  const to=now+ms
  while(now<to){
   now=Math.min(to,now+38)
   game.tick(room,now)
  }
 }
 const who=i=>room.raid.crew.get(players[i].id)
 function start(hard=false){
  send(0,'open',{hard})
  const d=room.raid?.d
  assert.ok(d,'A bird reaching the dock must receive a ticket')
  for(let i=1;i<players.length;i++)send(i,'enter')
  send(0,'start');time(64)
  assert.equal(d.phase,'relay')
  return d
 }
 function move(i,q,step=.832){
  const p=players[i],origin=p.p.slice(),n=Math.ceil(gap(origin,q)/step)||1
  for(let k=1;k<=n;k++){
   time(96);p.p=lerp(origin,q,k/n);p.flags=1;game.move(room,p,now)
  }
  p.flags=0;game.move(room,p,now)
 }
 function quit(i,offline=true){
  const p=players[i]
  if(offline){p.ws=null;room.list.delete(p.id);game.leave(room,p)}
  else send(i,'quit')
 }
 function rejoin(i){
  const p=players[i]
  p.ws={id:p.id};room.list.set(p.id,p);game.join(room,p)
 }
 const env={game,players,room,sent,who,start,send,time,move,quit,rejoin,now:()=>now}
 try{Date.now=()=>now;return fn(env)}
 finally{Date.now=old}
}

function onRoute(env,i,index){
 const {send,time,move,who,room,now}=env
 const d=room.raid.d,track=d.tracks[index],u=who(i)
 move(i,routes[index].posts[0].slice(0,3))
 send(i,'use',{what:'take'})
 assert.equal(u.mount,'hop')
 for(let k=0;k<4;k++){
  const position=u.at
  let best
  // Look for a centre hit when the pendulum crosses the jump axis.
  // Never send accuracy, target position, distance or a success bit.
  for(let wait=0;wait<2450&&!best;wait+=35){
   for(let ms=183;ms<1040;ms+=21){
    const t=now()+wait+ms
    const plan=planJump(index,k,t,0,ms/1040,d.hard,track)
    if(plan.good&&plan.error<plan.radius*.64){best=[wait,ms];break}
   }
  }
  assert.ok(best,'a timed release is sufficient for every pad')
  time(best[0]);send(i,'crouch',{at:now()});time(best[1]);send(i,'jump',{at:now()})
  assert.ok(u.jump?.good,'Expected a successful jump from pad '+k)
  time(u.jump.span+201)
  if(k<3)assert.equal(u.at,position+1)
 }
 assert.equal(u.item,index);assert.equal(u.mount,'')
 const p=d.ride.q
 move(i,[p[0],.337,p[2]+.463])
 time(297)
 send(i,'pass',{dir:[0,0,-1]})
 assert.equal(d.items[index].mode,'flying')
 time(670)
 assert.equal(d.items[index].mode,'stored')
}
function driveTo(env,index){
 const {send,time,room}=env
 const d=room.raid.d,v=d.ride,goal=bells[index].pos
 for(let k=0;k<1250&&d.bell===index&&['road','getaway'].includes(d.phase);k++){
  const point=floorRoute(v.q,goal)[1]||goal
  const gap=flatGap(v.q,goal)
  const diff=shortest(heading(v.q,point)-v.yaw-v.w*.074)
  const steer=Math.abs(diff)<.052?0:diff>0?1:2
  // Maintain a quiet pace near furniture, anticipating the braking distance.
  const slow=gap<.288||Math.abs(diff)>.29||v.v>.282
  const bits=(gap<.288?0:steer)|(slow?16:4)
  if(v.slots.length>1){
   send(0,'steer',{bits:bits&3})
   send(1,'steer',{bits:bits&28})
  }else send(0,'steer',{bits})
  time(65)
 }
 assert.ok(d.bell!==index||!['road','getaway'].includes(d.phase),'Station '+index+' missed at '+v.q.join(', ')+' with '+itemCount(d)+' tins')
}

function solve(env){
 const {room,send,time}=env
 const {d,sheet}=room.raid,b=d.desk
 const target=sheet.target
 for(let i=0;i<target.length;i++){
  const from=b.order.indexOf(target[i])
  if(i===from)continue
  send(0,'swap',{from,to:i,rev:b.rev})
  time(260)
 }
 assert.deepEqual(b.order,target)
 for(let page=0;page<3;page++){
  const agent=b.users.find(p=>p.books.includes(page))
  send(env.players.findIndex(p=>p.id===agent.id),'sign',{page,rev:b.rev})
  time(321)
 }
 assert.equal(d.phase,'crane')
}

function loading(env){
 const {room,send,time,who}=env
 const d=room.raid.d
 send(0,'use',{what:'hoist'})
 assert.equal(who(0).mount,'hoist')
 for(let n=0;n<3;n++){
  for(let k=0;k<57;k++){
   const h=d.hook
   const cmd=(h.radius<1.028?4:0)|(h.angle<.262?2:0)
   send(0,'steer',{bits:cmd})
   time(89)
   if(!cmd&&k>26)break
  }
  time(370)
  const miss=flatGap(dropPosition(d.hook).to,basket(d.ride))
  assert.ok(miss<.206,'Move the hook over the basket: '+miss)
  send(0,'drop')
  time(1450)
  assert.equal(itemCount(d),n+1)
 }
 assert.equal(d.phase,'getaway')
}

test('Express • an entire solo theft needs no progression flags or role bypass',()=>session(1,env=>{
 const {room,send,time,who,move,sent}=env,d=env.start()
 for(let n=0;n<3;n++)onRoute(env,0,n)
 assert.equal(d.phase,'road')
 assert.equal(who(0).hops,12)
 send(0,'use',{what:'ride'})
 assert.equal(who(0).mount,'drive')
 driveTo(env,0);driveTo(env,1)
 assert.equal(d.phase,'manifest')
 move(0,board);send(0,'use',{what:'desk'})
 assert.deepEqual(d.desk.users[0].books,[0,1,2])
 solve(env);loading(env)
 move(0,rideMain(d.ride));send(0,'use',{what:'ride'})
 driveTo(env,2);driveTo(env,3);driveTo(env,4)
 assert.equal(d.phase,'result')
 assert.deepEqual(env.players[0].hats,[raidHat])
 assert.ok(sent.some(m=>m.t==='medal'&&m.id==='sprats'))
 assert.equal(env.players[0].stats.best['raid:0'],d.time)
 send(0,'quit')
 assert.equal(room.raid,null)
}))

test('Express • three co-drivers can work separately and share only ledger notes',()=>session(3,env=>{
 const {room,players,time,sent,send,start,who,move,quit,rejoin}=env,d=start(true)
 for(let n=0;n<3;n++)onRoute(env,n,n)
 for(const i of [0,1])send(i,'use',{what:'ride'})
 assert.equal(d.ride.slots.length,2)
 const parked=d.ride.q.slice()
 send(0,'steer',{bits:4}) // first rider only has steering control
 time(330);assert.equal(flatGap(parked,d.ride.q),0)
 driveTo(env,0);driveTo(env,1)
 assert.equal(d.phase,'manifest')
 assert.ok(who(0).drive>1&&who(1).drive>1)
 move(0,board);send(0,'use',{what:'desk'})
 const pagesTo=i=>sent.filter(p=>p.for===players[i].id&&p.op==='pages').at(-1)?.pages.map(p=>p.index)
 assert.deepEqual(pagesTo(0),[0])
 const b=d.desk
 assert.ok(!JSON.stringify(d).includes('"target":['))
 send(0,'sign',{rev:b.rev,page:0})
 assert.equal(b.signs.length,0)
 send(1,'use',{what:'desk'});send(2,'use',{what:'desk'})
 assert.deepEqual([pagesTo(0),pagesTo(1),pagesTo(2)],[[0],[1],[2]])
 send(0,'note',{page:1,clue:0})
 assert.equal(b.notes.length,0)
 send(1,'note',{page:1,clue:0})
 assert.equal(b.notes.length,1)
 send(0,'sign',{rev:b.rev,page:2});assert.equal(b.signs.length,0)
 send(2,'sign',{rev:b.rev,page:2});assert.equal(b.signs.length,1)
 time(245)
 const revision=b.rev,order=b.order.slice()
 send(0,'swap',{rev:revision,from:1,to:0})
 assert.equal(b.signs.length,0)
 send(1,'swap',{rev:revision,from:1,to:0})
 assert.notDeepEqual(b.order,order,'a delayed old swap must not undo the current one')
 quit(1)
 assert.deepEqual([pagesTo(0),pagesTo(2)],[[0,2],[1]])
 quit(2)
 assert.deepEqual(pagesTo(0),[0,1,2])
 rejoin(1);rejoin(2);time(260)
 send(1,'use',{what:'desk'});send(2,'use',{what:'desk'});time(292)
 solve(env)
 assert.equal(d.crew.filter(p=>p.mount).length,0)
 loading(env)
 for(const i of [0,1]){
  move(i,rideMain(d.ride));send(i,'use',{what:'ride'})
 }
 driveTo(env,2);driveTo(env,3);driveTo(env,4)
 assert.equal(d.phase,'result')
 for(const p of players){
  assert.ok(p.stats.xp>100)
  assert.equal(p.stats.best['raid:1'],d.time)
 }
}))
test('Express • clocked release, helper freeze and disconnection recovery',()=>session(2,env=>{
 const {game,room,players,time,now,move,who,start,send,quit,rejoin}=env,d=start()
 const q=routes[0].posts[0].slice(0,3)
 move(0,q);move(1,q)
 send(0,'use');send(1,'use')
 assert.equal(d.tracks[0].user,players[0].id)
 assert.ok(d.tracks[0].hold>now())
 assert.equal(who(1).helps,1)
 send(0,'jump',{at:now(),ok:true});assert.equal(who(0).jump,null)
 send(0,'crouch',{at:now()-999999})
 send(0,'jump',{at:now()+999999,ok:true})
 assert.equal(who(0).jump.good,false)
 time(1500)
 assert.equal(who(0).at,0);assert.equal(who(0).falls,1)
 quit(0)
 assert.equal(d.leader,players[1].id)
 assert.equal(d.tracks[0].user,'')
 time(355)
 send(1,'use');assert.equal(who(1).mount,'hop')
 rejoin(0);assert.equal(game.busy(room,players[0]),true)
 assert.equal(who(0).mount,'')
 quit(0,true);time(37500)
 assert.equal(d.crew.length,1)
 send(1,'quit')
 assert.equal(room.raid,null)
}))
test('Express • a cargo relay needs a real throw and frees a dropped package',()=>session(3,env=>{
 const {who,room,players,move,start,send,time,quit}=env,d=start()
 const it=d.items[0],source=who(0)
 move(0,[.1,1.27,-1]);move(1,[.1,1.31,-2.14])
 Object.assign(it,{mode:'carried',who:source.id});source.item=it.id
 for(const dir of [[0,0,-13],[0,NaN,-1],[0,1,0],{},[0,-1]]){
  send(0,'pass',{dir})
  assert.equal(it.mode,'carried')
 }
 send(0,'pass',{dir:[0,0,-1]})
 assert.equal(it.mode,'flying');assert.equal(who(0).item,-1)
 time(517)
 assert.equal(who(1).item,0)
 quit(1)
 assert.equal(it.mode,'lost')
 move(2,it.q)
 send(2,'use',{what:'pick'})
 assert.equal(who(2).item,0)
 players[2].p=[3.03,1.8,1.415]
 env.game.move(room,players[2],env.now())
 assert.equal(it.mode,'lost')
 assert.equal(who(2).item,-1)
}))
test('Express • command ownership, zoning, fresh tickets and blocked seats',()=>session(2,env=>{
 const {players,start,send,room,game,who,time}=env
 const home=players[0].p
 players[0].p=[3,2,2]
 send(0,'open');assert.equal(room.raid,undefined)
 players[0].p=home;room.s.open=false
 send(0,'open');assert.equal(room.raid,undefined)
 room.s.open=true
 send(0,'open');send(1,'enter')
 send(1,'start');send(1,'hard')
 assert.equal(room.raid.d.phase,'lobby');assert.equal(room.raid.d.hard,false)
 const sid=room.raid.d.sid
 send(0,'quit');send(1,'quit')
 const d=start()
 send(0,'quit',{sid})
 assert.ok(who(0))
 assert.notEqual(sid,d.sid)
 assert.equal(game.packet(room,players[0],{t:'party',op:'open'}),true)
 send(0,'steer',{bits:777});send(0,'drop')
 assert.equal(d.items.length,3)
 room.s.zone=1;time(200)
 assert.equal(room.raid,null)
}))
test('Express • manifests have exactly one solution and cannot be solved by one private page',()=>{
 for(const hard of [false,true])for(let n=0;n<4;n++){
  const {order,pages,target}=manifest(hard),all=allPositions(target.length)
  assert.notDeepEqual(order,target)
  const fit=clues=>all.filter(pos=>clues.every(rule=>fits(rule,pos)))
  const solution=fit(pages.flat())
  assert.deepEqual(solution,[readSlots(target)])
  assert.equal(pages.length,3)
  for(const page of pages)assert.ok(fit(page).length>1)
 }
})
test('Express • every stop joins the same road network and every jump can land',()=>{
 let from=raidDock
 for(const bell of bells){
  const route=floorRoute(from,bell.pos)
  assert.ok(route.length>1)
  assert.equal(route.at(-1),bell.pos)
  for(let i=1;i<route.length;i++)assert.ok(roadOpen(route[i-1],route[i]))
  assert.ok(clearFloor(bell.pos))
  from=bell.pos
 }
 assert.equal(jumpPower(20,1060),1)
 assert.equal(jumpPower(20,2100),0)
 for(let n=1;n<=6;n++){
  const books=roleSlots(Array.from({length:n},(_,i)=>({id:i,mount:'desk'})),true)
  assert.deepEqual([...new Set(books.flatMap(a=>a.books))].sort(),[0,1,2])
 }
})

test('Express • joint newspaper roll and release when the team flies off',()=>session(2,env=>{
 const {paperMark}=require('../src/raidPress.js')
 const {inPaper}=require('../src/raidRoad.js')
 const {time,move,send,start,who}=env,d=start()
 for(const i of [0,1]){move(i,paperMark(1,i));send(i,'roll',{down:true})}
 assert.equal(d.presses[1].who.filter(Boolean).length,2)
 for(let step=1;step<=5;step++){
  for(const i of [0,1]){
   send(i,'roll',{down:true})
   move(i,paperMark(1,i+(i?-1:1)*.101*step))
  }
 }
 time(185)
 assert.ok(d.presses[1].done)
 assert.equal(inPaper(paperMark(1,.5),d.presses),false)
 assert.equal(who(0).press,1);assert.equal(who(1).press,1)
 move(0,paperMark(2,0));send(0,'roll',{down:true})
 move(0,paperMark(2,.3));time(190)
 assert.ok(d.presses[2].amount[0]>0)
 move(0,paperMark(2,.45,1.211));time(1513)
 assert.equal(d.presses[2].who[0],'');assert.equal(d.presses[2].amount[0],0)
 assert.equal(inPaper(paperMark(2,.5),d.presses),true)
}))
test('Express • the cat bats a real yarn ball and a grounded partner returns it',()=>session(2,env=>{
 const {volleyRoom,yarnAt}=require('../src/raidYarn.js')
 const {now,move,start,who,send,time}=env,d=start()
 move(1,[-4.12,.025,-1.69]);move(0,[-3.17,.03,-2.899])
 send(0,'lure',{yaw:.83,amount:0})
 const shot=d.cat.play
 assert.ok(shot)
 send(0,'lure',{yaw:-2.6,amount:1})
 assert.equal(d.cat.play,shot)
 send(1,'volley',{yaw:1})
 assert.equal(d.bestRally,undefined)
 for(let i=0;i<80&&!d.cat.play?.returning;i++)time(43)
 assert.ok(d.cat.play?.returning)
 const point=d.cat.play.to.slice();time(410)
 move(1,point)
 assert.ok(volleyRoom(d,who(1),point,now()))
 send(1,'volley',{yaw:-1.3})
 assert.equal(who(1).volleys,1)
 assert.equal(d.bestRally,1)
 assert.equal(d.cat.play.returning,false)
 assert.deepEqual(yarnAt(d.cat.play,now()+1611),d.cat.play.to)
}))
test('Express • a trailing two-wheeler stays behind the drawbar around corners',()=>{
 const {axleAt,trolleyLength,idleRide}=require('../src/raidRules.js')
 const {steer}=require('../src/raidRoad.js')
 const car=idleRide()
 for(let n=0;n<340;n++){
  steer(car,n*50,.05,[Math.sin(n*.18)>.57?1:0,n%130>94?-1:1,false],3)
  assert.ok(Math.abs(flatGap(axleAt(car),car.q)-trolleyLength)<.00001)
  assert.ok(clearFloor(axleAt(car),.158))
  assert.ok(Number.isFinite(car.roll))
 }
})
