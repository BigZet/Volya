// Run with Node 22+ using node --test tests/escape.test.cjs
const test=require('node:test'),assert=require('node:assert/strict')
const {chartOf,possibilities,clockOf,clockSteps,turnClock,optics,alignScope,lensRatio,jobs,cluesFor}=require('../src/escapeRules.js')
const {network,inspect,circuits,rot,swim,menu,tapFish,canSolder}=require('../src/escapeWindowRules.js')

test('Generated charts have one solution; all stations are within optical reach',()=>{
 for(let i=0;i<700;i++){
  let seed=Math.imul(i,14840993)>>>0
  const map=chartOf(seed)
  assert.deepEqual(possibilities(map,2),[map.marks])
  for(let j=0;j<3;j++){
   const {x,y,target}=optics(seed,j),zoom=4
   assert.ok(x>.5/zoom/lensRatio&&x<1-.5/zoom/lensRatio)
   assert.ok(y>.5/zoom&&y<1-.5/zoom)
   assert.equal(alignScope(seed,{x,y,focus:target,zoom},j).ready,true)
   assert.equal(alignScope(seed,{x,y,focus:target,zoom:1},j).ready,false)
  }
 }
})
test('All alarm gears can be rewound to the requested signal, even after arbitrary clicks',()=>{
 for(let seed=0;seed<500;seed++){
  let {target,start}=clockOf(seed)
  let random=start
  for(let j=0;j<20;j++)random=turnClock(random,(j+seed)%3,(j*13+seed)%2?1:-1)
  let play=random.slice()
  clockSteps(random,target).forEach((step,k)=>{play=turnClock(play,k,step)})
  assert.deepEqual(play,target)
 }
})
test('Desk and scope split the controls, then transfer them when friends leave',()=>{
 const x={stations:{a:'escapeClock',b:'escapePC',c:'escapeScope'},seed:234}
 const all=jobs(x,3)
 assert.equal(new Set(all).size,3)
 assert.deepEqual([...new Set(all.flatMap(id=>cluesFor(x,3,id)))].sort(),[0,1,2])
 delete x.stations.c
 const pair=jobs(x,2)
 assert.deepEqual(pair,['escapeClock','escapePC','escapePC'])
 assert.deepEqual(jobs(x,1),['escapeClock','escapeClock','escapeClock'])
 for(let i=0;i<25;i++){
  assert.notEqual(canSolder(x,2,'escapePC',i),canSolder(x,2,'panel',i))
  assert.ok(canSolder(x,1,'panel',i))
 }
})
test('Every randomized window board is connected, leak-free and uniquely solvable',()=>{
 for(let i=1;i<=700;i++){
  const board=network(Math.imul(i,73939)>>>0)
  assert.equal(inspect(board.target).ok,true)
  assert.deepEqual(circuits(board.position),[board.target])
  for(let j=0;j<25;j++)assert.equal(rot(board.position[j],4),board.position[j])
 }
})
test('Cartoon fish can be tracked without hitting the edges or another overlapping target',()=>{
 for(let i=0;i<100;i++){
  const seen=new Set([menu(i,0),menu(i,1),menu(i,2)])
  assert.equal(seen.size,3)
  for(let t=0;t<12500;t+=115)for(let id of seen){
   const {x,y}=swim(i,id,t)
   assert.ok(x>.09&&x<.91&&y>.09&&y<.91)
   assert.equal(tapFish(id,x,y,i,t,false),1)
  }
 }
})

const shaft=require('../src/escapeShaftRules.js')
test('Laundry has five nontrivial pairs, a single orphan and a fair catch window at both speeds',()=>{
 for(let i=0;i<250;i++){
  const seed=Math.imul(i+1,186193)>>>0,d=shaft.initialShaft()
  const {odd,values,edge,base}=shaft.basket(seed)
  for(const prop of [edge,base])for(const k of prop)assert.ok(prop.filter(v=>v===k).length>=3)
  assert.equal(values.filter(v=>v===values[odd]).length,1)
  for(let j=0;j<5;j++){
   const pairs=shaft.morePairs(seed,d)
   assert.equal(pairs.length,5-j)
   d.gone.push(...pairs[0])
  }
  assert.equal(d.gone.length,10)
  d.spin=18620
  for(d.port of [0,d.spin+3500])for(d.caught of [0,1]){
   const period=shaft.spinTime(d.caught,!!d.port)
   assert.equal(shaft.spinning(d,d.spin).go,false)
   assert.equal(shaft.spinning(d,d.spin+.735*period).go,true)
  }
 }
})
test('Service shafts have bidirectional passages, reachable stations, legal fan positions and unique pressure settings',()=>{
 for(let i=1;i<=400;i++){
  const maze=shaft.ductOf((Math.imul(i,18138233)>>>0)+1)
  assert.ok(shaft.distanceMap(maze,shaft.startCell).every(d=>d<=62))
  for(let j=0;j<63;j++)for(const d of shaft.from(maze,j)){
   const k=shaft.ahead(j,d)
   assert.ok(shaft.openSide(maze,k,(d+2)%4))
  }
  assert.equal(maze.goals.length,4)
  assert.equal(maze.gates.length,6)
  for(const id of maze.gates){
   const a=Math.floor(id/100),b=id%100
   assert.ok(shaft.openSide(maze,a,shaft.direction(a,b)))
  }
  assert.equal(new Set([...maze.goals,shaft.startCell]).size,5)
  let last=shaft.startCell
  for(let j=0;j<4;j++){
   const cell=maze.goals[j]
   const route=shaft.bestRoute(maze,last,cell)
   assert.equal(route.at(-1),cell)
   assert.ok(!shaft.openSide(maze,cell,maze.door[j]))
   last=cell
   if(j>=3)continue
   const {valves,target}=maze.boards[j]
   assert.equal(new Set(Array.from({length:64},(_,n)=>shaft.toggles(valves,n))).size,64)
   assert.ok(shaft.stepsTo(valves,0,target).length>=3)
  }
 }
})


const post=require('../src/escapePostRules.js')
test('Pneumatic dispatch requires one exact legal route, with both the desk and the pilot able to contribute',()=>{
 for(let s=1;s<205;s++){
  let seed=Math.imul(s,1184519)>>>0
  const maze=shaft.ductOf(seed),office=post.office(seed)
  assert.ok(!maze.goals.includes(office.cell))
  assert.ok(!shaft.openSide(maze,office.cell,office.door))
  for(let i=0;i<3;i++){
   const b=post.postBoard(seed,i)
   assert.equal(post.sendCapsule(b,b.start).ok,false)
   const legal=Array.from({length:256},(_,n)=>n).filter(n=>post.sendCapsule(b,n).ok)
   assert.deepEqual(legal,[b.solution])
   assert.ok(b.leaks.length>0)
  }
 }
})


const orders=require('../src/escapeOrderRules.js'),luggage=require('../src/escapePackRules.js')
test('Every torn postmark is solvable by crossing the printed clues, no guessing',()=>{
 for(let i=0;i<orders.motifs.length;i++)for(let flip of [true,false]){
  const stamp=orders.imprint(i,0,flip),result=orders.derive(stamp)
  assert.equal(result.ok,true,stamp.name)
  assert.deepEqual(result.next,stamp.grid)
  assert.equal(orders.sealCorrect(stamp,result.next),true)
  assert.equal(orders.sealCorrect(stamp,result.next.map(n=>-n)),false)
 }
})
test('Delivery discounts, quantities and weights give exactly one valid basket; neither receipt fits alone',()=>{
 for(let i=1;i<=535;i++){
  const order=orders.orderOf(Math.imul(i,715831)>>>0)
  assert.deepEqual(order.matches.filter(q=>orders.correctOrder(order,q.items)).map(q=>q.items),[order.items])
  for(let q of ['mass','amount'])assert.ok(order.matches.filter(x=>x[q]===order[q]).length>=3)
  assert.ok(!orders.correctOrder(order,[0,1,2,2,2,2]))
  for(let line of [0,1])for(let slow of [false,true]){
   const scenario=orders.speech(i,line,slow)
   for(let key of ['speech','noise']){
    let last=0
    for(let {start,end}of scenario[key]){
     assert.ok(start>last&&end>start&&end<scenario.total)
     assert.equal(orders.hitWord(scenario[key],(start+end)*.5),true)
     last=end
    }
   }
  }
 }
})
test('Every courier bag packs exactly once after rotation and reflection, without taking any space from the birds',()=>{
 for(let i=1;i<=240;i++){
  const board=luggage.bagOf(Math.imul(i,98621)>>>0)
  const answers=luggage.arrangements(board)
  assert.equal(answers.length,1)
  assert.equal(luggage.packDone(board,answers[0]),true)
  const partial=Array(6).fill(null)
  for(let j of [1,5,3,0,2,4]){
   const [at,turn]=answers[0][j]
   assert.ok(luggage.bagFits(board,partial,j,at,turn))
   partial[j]=[at,turn]
  }
  assert.equal(luggage.packDone(board,partial),true)
 }
})


const forge=require('../src/escapeForgeRules.js')
test('Every forge log needs all five impressions and both halves of the book',()=>{
 for(let i=0;i<forge.patterns.length;i++){
  const q=forge.forgeOf(i*73099,i)
  assert.deepEqual(forge.forgeCandidates(q.clues),[q.target])
  for(let side of [0,1])assert.ok(forge.forgeCandidates(q.clues,side).length>=4)
  for(let j=0;j<5;j++){
   const rows=q.clues.filter((_,k)=>k!==j)
   assert.ok(forge.forgeCandidates(rows).length>=2)
  }
 }
})
test('Torque limits and rotating roles are playable for any crew size',()=>{
 for(let seed=1;seed<200;seed++)for(let n of [1,2,3,4]){
  const ids=['l','m','n','o'].slice(0,n)
  const f=forge.newForge(),x={stations:Object.fromEntries(ids.map(i=>[i,'bench'])),forge:f,seed}
  for(f.bolt=0;f.bolt<3;f.bolt++){
   const [gap,angle,pressure]=forge.calibrate(x)
   Object.assign(f,{gap,angle,pressure,torque:false})
   const roles=ids.map(i=>forge.assembly(x,n,i))
   assert.ok(roles[0].ready)
   for(const m of roles[0].meters)assert.equal(roles.filter(r=>r.turn(m.i)).length,1)
   f.torque=true
   const target=forge.thread(x).values[1]
   assert.notEqual(forge.turnLimit(x,target,roles[0].count),target)
   for(let j=0;j<28;j++){
    const r=forge.assembly(x,n,ids[0])
    if(r.ready)break
    for(let m of r.meters)if(m.i!==1){
     assert.ok(m.min<=m.target&&m.target<=m.max)
     f[m.id]=m.target
    }
    f.angle=forge.turnLimit(x,target,r.count)
   }
   assert.ok(forge.assembly(x,n,ids[0]).ready)
  }
 }
})
test('Workbench ignores foreign levers, releases on disconnect and unlocks through three turns only',()=>{
 let wins=0
 const api={valid:(v,l,h)=>Number.isInteger(v)&&l<=v&&v<=h,update(){},note(){},unlock(r){wins++;r.s.secret=true}}
 const srv=require('../src/escapeForge.cjs')(api,{stage(){},error(){}})
 const a={id:'a'},b={id:'b'},f=forge.newForge()
 const x={seed:77112,stations:{a:'bench',b:'bench'},forge:f}
 const r={s:{escape:x,parts:['x','y','z']},list:new Map([['a',a],['b',b]])}
 let t=1
 const play=(p,k,v)=>srv.play(r,p,'bench',k,v,t+=180)
 const goal=forge.forgeOf(x.seed).target
 play(a,'stampSelect',[3,goal[3]])
 assert.equal(f.picked[3],-1)
 for(let i=0;i<4;i++)play(i%2?b:a,'stampSelect',[i,goal[i]])
 play(b,'stampTest')
 assert.ok(f.fixed)
 play(a,'gauge',[1,16])
 assert.equal(f.angle,0)
 const align=()=>{
  for(const p of r.list.values()){
   const q=forge.assembly(x,r.list.size,p.id)
   for(let m of q.meters)if(m.mine)play(p,'gauge',[m.i,m.target])
  }
 }
 align()
 for(let p of [a,b])play(p,'squeeze',true)
 assert.ok(f.clamped)
 delete x.stations.b;r.list.delete('b');srv.unseat(r,b,'bench')
 srv.tick(r,t+=1550)
 assert.equal(f.torque,false)
 for(let k=0;k<3;k++){
  align();play(a,'squeeze',true);srv.tick(r,t+=1550)
  assert.equal(f.torque,true)
  for(let i=0;i<18&&!f.clamped;i++)align()
  assert.ok(f.clamped)
  if(k===1){
   const copy={escape:{...r.s.escape}};srv.save(r,copy)
   assert.equal(copy.escape.forge.clamped,0)
   assert.ok(f.clamped)
   f.clamped=0;srv.tick(r,t+=200)
   assert.ok(f.clamped)
  }
  srv.tick(r,t+=1110)
  assert.equal(f.bolt,k+1)
  assert.equal(wins,k===2?1:0)
 }
})


const platter=require('../src/escapePlatterRules.js')
test('The breakfast table never traps an ingredient, and a legal pot position catches every lane',()=>{
 for(let level=0;level<3;level++){
  const menu=platter.courses[level]
  let rebounds=0
  for(let k=0;k<1800;k++){
   const time=k*.063
   const path=platter.trackLine(level,time,8)
   const end=path.at(-1)
   assert.ok(end.x>=platter.potX)
   assert.ok(Math.abs(end.y)<=platter.maxY+platter.mouth)
   if(end.hits)rebounds++
   const snack=platter.recipe(k*17337,level)
   assert.equal(snack.length,menu.order)
   assert.ok(snack.every(q=>q>=0&&q<3))
  }
  assert.ok(rebounds>150)
 }
})


test('A live chef calls ingredients privately, takes the DJ seat after a disconnect and finishes practice',()=>{
 const node=require('../src/escapePlatter.cjs')
 const a={id:'a'},b={id:'b'},packets=[]
 const r={s:{escape:{stations:{a:'radio',b:'pot'},platter:platter.newPlatter(),seed:13},music:false},list:new Map([['a',a],['b',b]])}
 a.ws=a;b.ws=b
 const mod=node({send(p,m){packets.push([p.id,m])},valid:(k,a,b)=>Number.isInteger(k)&&k>=a&&k<=b,update(){},say(){}},{stage(){}})
 const d=r.s.escape.platter
 let t=15000
 const play=(p,k,v)=>mod.play(r,p,p===a?'radio':'pot',k,v,t)
 play(a,'cook');play(b,'cook')
 assert.equal(d.started,18100)
 assert.ok(packets.find(([id,m])=>id==='b'&&m.order?.length===6))
 assert.equal(packets.some(([id,m])=>id==='a'&&m.order),false)
 t=d.started
 for(let i=0;i<6;i++){
  const u=r.esPlatter
  play(b,'request')
  assert.equal(u.flag,u.order[i])
  if(i===1){
   delete r.s.escape.stations.a;r.list.delete('a');mod.unseat(r,a,'radio')
   assert.deepEqual(d.roles,['b','b'])
  }
  const j=i===0?a:b
  const destination=platter.trackLine(0,u.t,2).at(-1).y
  play(j,'shoot',u.flag)
  assert.equal(u.food.k,u.order[i])
  play(b,'rail',destination)
  for(let k=0;k<37;k++)mod.tick(r,t+=50)
  assert.equal(u.done,i+1)
 }
 assert.equal(d.summary?.won,true)
 assert.equal(d.summary?.team,false)
 assert.ok(d.personal[0]>500)
 assert.equal(r.s.music,false)
})



const film=require('../src/escapeFilmRules.js')
test('The overhead projector has consistent parallax at all three perches, even on moving shots',()=>{
 for(let index=0;index<4;index++){
  const f={...film.filmStock(),index,started:1205}
  for(let n=0;n<275;n++){
   const t=1606+n*53,poses=film.targets(f,t)
   assert.equal(poses.length,new Set(poses.map(p=>p.row)).size)
   for(let pose of poses){
    const {row,u,v,d}=pose
    const q=film.foot(row,u)
    assert.ok(film.inStudio(...q))
    assert.ok((1.058-Math.abs(u))*d>.04)
    assert.ok(q[1]+.46<3.25)
    const shadow=film.project(...q)
    assert.equal(shadow.row,row)
    assert.ok(Math.abs(shadow.u-u)<1e-8&&Math.abs(shadow.v-v)<1e-8)
    assert.ok(film.alignment(f,t,...q).ok)
    assert.ok(!film.alignment(f,t,...film.foot(row,u+.21)).ok)
   }
  }
 }
})
test('Film exposures are physical. Two simultaneous seats require the same instant, lost seats stop blocking',()=>{
 let medals=0
 const room={s:{escape:{}},list:new Map()}
 const api={note(){},act(){},update(){},say(){}}
 const node=require('../src/escapeFilm.cjs')(api,{stage(){},award(){medals++}})
 const players=[0,1,2].map(i=>({id:String(i),flags:32,p:[9,2.4,4.16],bird:i}))
 const [a,b,c]=players
 const call=p=>{p.esPicture=0;node.packet(room,p,{t:'action',a:'call'})}
 const mount=(p,index,offset=0)=>{
  p.p=film.foot(index.row,index.u+offset)
  room.list.set(p.id,p)
 }
 node.interact(room,a,{id:'escapeFilm'})
 const f=room.s.escape.film
 for(let index=0;index<4;index++){
  const poses=film.targets(f,Date.now())
  mount(a,poses[0]);a.flags=0;call(a)
  assert.equal(f.printed.length,0)
  a.flags=32
  if(index===1){
   mount(b,poses[1]);call(a)
   assert.equal(f.pairs,1)
  }else if(index===2){
   mount(b,poses[1],.384)
   call(a)
   assert.equal(f.printed.length,0)
   room.list.delete(b.id)
   call(a)
   assert.equal(f.printed.length,1)
   const saved={escape:{...room.s.escape}}
   node.save(room,saved)
   assert.equal(saved.escape.film.lit,false)
   assert.equal(saved.escape.film.printed.filter(Boolean).length,1)
   assert.equal(f.lit,true)
   mount(a,poses[1]);call(a)
  }else if(index===3){
   mount(b,poses[1]);mount(c,poses[2]);call(c)
   assert.equal(f.pairs,2)
  }else call(a)
  assert.ok(f.next>0)
  assert.equal(f.done,index+1)
  assert.equal(f.album[index].filter(Boolean).length,poses.length)
  const saved={escape:{...room.s.escape}}
  node.save(room,saved)
  assert.equal(saved.escape.film.index,(index+1)%4)
  assert.ok(node.tick(room,f.next+1))
 }
 assert.equal(medals,1)
 assert.equal(room.s.escape.film.lit,false)
 assert.equal(room.s.escape.film.done,4)
})


const {roomAt,doorway,homeRoute}=require('../src/escapeDoors.js')
test('Route arrows use real doors and avoid the glazed panels of the loggia',()=>{
 const scope=[15.71,1.42,-2.4],pc=[11.6,1.12,3.92],alarm=[11.6,.85,-3.58],sofa=[0,1.24,.5]
 assert.equal(doorway(sofa,scope).to,'hall')
 assert.equal(doorway(pc,scope).to,'porch')
 assert.equal(doorway(pc,scope).pos[2],.965)
 assert.equal(doorway(alarm,scope).pos[2],-.902)
 assert.equal(doorway(scope,pc).to,'study')
 assert.equal(doorway([8,1.25,-3],pc).to,'hall')
 assert.equal(doorway([13,1.25,-3],pc).to,'porch')
 assert.equal(doorway([-3,1.13,-1],sofa),undefined)
 assert.equal(doorway([12,1,.93],[15,1,1]),undefined)
 assert.equal(doorway([12,2.94,.93],[15,2.88,1]).to,'porch')
 assert.equal(doorway([-9,1,3],alarm).to,'main')
 assert.equal(doorway(sofa,[-10,1,-2.39]).to,'pets')
 assert.equal(roomAt([14.31,1.25,-.82]),'porch')
 assert.equal(doorway([1.3,.53,-5.94],alarm).to,'main')
 assert.deepEqual(homeRoute(pc,alarm).map(q=>q[2]),[.965,.965,-.902,-.902])
 assert.deepEqual(homeRoute(sofa,scope).map(q=>q[2]),[2.975,1.716,.965])
 assert.deepEqual(homeRoute([10,1,1],[14.6,1,1]),[])
})

const {sketch,votes,agreed}=require('../src/escapePencilRules.js')
test('All three posts can annotate a board while only clearing their own working colours',()=>{
 const x={seed:822998,decoded:false,marks:[-1,-1,-1]}
 const {marks,blocks,anchors}=chartOf(x.seed)
 const a='escapeScope',b='escapeClock',c='escapePC'
 assert.equal(sketch(x,a,0,marks[0]),true)
 assert.equal(agreed(votes(x,0,marks[0])),false)
 assert.equal(sketch(x,b,0,marks[0]),true)
 assert.equal(agreed(votes(x,0,marks[0])),true)
 assert.equal(sketch(x,c,0,marks[0]),true)
 assert.equal(votes(x,0,marks[0]),7)
 assert.equal(sketch(x,c,2,marks[0]),true)
 assert.equal(sketch(x,b,0,marks[1]),true)
 assert.equal(sketch(x,c,0,-1),true)
 assert.equal(sketch(x,a,0,-1),true)
 assert.equal(sketch(x,a,0,-1),false)
 assert.equal(votes(x,0,marks[0]),4)
 assert.equal(votes(x,2,marks[0]),2)
 assert.equal(votes(x,0,marks[1]),4)
 assert.equal(agreed(votes(x,0,marks[0])),false)
 assert.equal(sketch(x,'vent',1,marks[1]),false)
 assert.equal(sketch(x,'toString',1,marks[1]),false)
 for(const item of [-2,NaN,null,false,51,1.1,anchors[0],...blocks])assert.equal(sketch(x,b,1,item),false)
 assert.deepEqual(x.marks,[-1,-1,-1])
 x.decoded=true
 assert.equal(sketch(x,b,0,marks[1]),false)
 assert.equal(votes(x,0,marks[1]),4)
})

const {movements}=require('../src/escapeDial.js')
test('Clock is spring loaded, crosses twelve without reversing and can be re-engaged mid-step',()=>{
 const from=[330,330,30,30,60,-60]
 const fx={from,to:from.slice(),target:[11,11,1],start:0,end:0,duration:202}
 const first=[0,0,1]
 assert.deepEqual(movements(fx,first,300),from)
 assert.deepEqual(fx.to,[360,360,30,60,60,-60])
 const mid=movements(fx,first,371)
 assert.ok(mid[0]>330&&mid[0]<365)
 const second=[1,0,11]
 assert.deepEqual(movements(fx,second,371),mid)
 assert.deepEqual(movements(fx,second,575),[390,360,-30,60,60,-30])
})

test('With a missing winder, the waiting bird can continue immediately and keeps the right time',()=>{
 const {escapeInitial}=require('../src/escapeShared.js')
 const api={closeTo:()=>true,note(){},say(){},send(){},act(){},all(){},update(){},progress:{flag:()=>true}}
 const host=require('../src/escapeHost.cjs')(api)
 for(let players of [2,3]){
  const x=escapeInitial(),a={id:'a'},b={id:'b'},c={id:'c'}
  const r={s:{zone:0,open:true,escape:x},list:new Map([['a',a],['b',b]])}
  x.decoded=true;x.hands=clockOf(x.seed).target
  x.stations={a:'escapeClock',b:'escapePC'}
  if(players===3){x.stations.c='escapeScope';r.list.set('c',c)}
  const wind=p=>host.packet(r,p,{t:'escape',id:x.stations[p.id],a:'wind'})
  wind(a)
  if(players===3)wind(b)
  assert.ok(x.wind>0&&!x.ready)
  const gone=players===3?c:b
  r.list.delete(gone.id)
  host.leave(r,gone)
  assert.equal(x.wind,0)
  assert.deepEqual(x.wound,[])
  assert.deepEqual(x.hands,clockOf(x.seed).target)
  wind(a)
  if(players===3)wind(b)
  assert.ok(x.ready)
 }
})
