// Small real WebSocket clients for the apartment regression tests.
// The routes only use the same move, use, skill and station commands as the game.
const assert=require('node:assert/strict')
const {sites}=require('../src/shared.js')
const {chartOf,optics,clockOf,clockSteps,turnClock,jobs}=require('../src/escapeRules.js')
const {committee,assembly,forgeOf}=require('../src/escapeForgeRules.js')
const {swim,menu,network,rot,roller}=require('../src/escapeWindowRules.js')
const orders=require('../src/escapeOrderRules.js')
const {assignment,bagOf,arrangements}=require('../src/escapePackRules.js')
const vent=require('../src/escapeShaftRules.js')
const url=process.env.TEST_URL||'ws://127.0.0.1:4192/flock'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fn,ms=3700){
 const start=Date.now()
 while(!fn()){
  if(Date.now()-start>ms)throw Error('Timeout waiting for '+fn.toString())
  await wait(12)
 }
}
async function join(t,bird,code='',token='',name='Птица',prize=''){
 const ws=new WebSocket(url)
 let last=0
 const a={
  ws,all:[],live:{},players:[],
  get x(){return this.s.escape},
  send(m){ws.send(JSON.stringify(m))},
  go(id,flags=0){
   const xyz=Array.isArray(id)?id:sites[id].pos
   this.send({t:'move',a:[...xyz,0,0,flags],zone:this.s.zone})
  },
  async use(id,v){await wait(99);this.go(id);this.send({t:'use',id,v});await wait(20)},
  skill(id){this.go(id);this.send({t:'skill',id})},
  has(type){return this.all.some(m=>m.t===type)},
  achieved(id){return this.all.some(m=>m.t==='medal'&&m.id===id)},
  async station(id){await this.use(id);await until(()=>this.x.stations[this.id]===id)},
  async leave(){
   if(!this.x.stations[this.id])return
   await this.tap('leave')
   await until(()=>!this.x.stations[this.id])
  },
  async tap(action,value,id=this.x.stations[this.id]){
   assert.ok(id,'Lost station before '+action)
   const elapsed=Date.now()-last
   if(elapsed<49)await wait(49-elapsed)
   last=Date.now()
   this.send({t:'escape',a:action,v:value,id})
   await wait(10)
  },
  async close(){ws.close();await until(()=>ws.readyState===3)}
 }
 t.after(()=>ws.close())
 ws.addEventListener('open',()=>a.send({t:'join',code,bird,name,token,prize}))
 ws.addEventListener('message',e=>{
  const m=JSON.parse(e.data)
  if(m.s)a.s=m.s
  if(m.t==='hello')Object.assign(a,m)
  if(m.t==='prize')a.prize=m.prize
  if(m.t==='info')a.players=m.players
  if(m.t==='frame')return
  if(m.t==='esTV'||m.t==='esLift'||m.t==='esTalk'){a.live[m.t]=m.data;return}
  a.all.push(m)
  if(a.all.length>600)a.all.shift()
 })
 await until(()=>a.id||a.has('error'))
 return a
}

async function song(a,b=a){
 assert.deepEqual(a.s.seq,b.s.seq)
 await a.use('toy');await until(()=>b.s.seen)
 await b.use('lock',(b.s.seq[0]+1)%3)
 assert.deepEqual(a.s.notes,[])
 for(let i=0;i<4;i++)await (i%2?a:b).use('lock',b.s.seq[i])
 await until(()=>a.s.solved)
 await a.use('latch')
 await until(()=>b.s.open)
}
async function counterweight(a,b){
 await a.use('weight');await a.use('latch')
 assert.ok(!a.s.open)
 await b.use('latch')
 await until(()=>a.s.open)
}
async function route(scope,desk,clock){
 const team=[scope,desk,clock].filter(Boolean)
 const {seed}=scope.x
 assert.ok(scope.s.open&&!scope.x.ready)
 await scope.station('window')
 assert.ok(scope.all.some(m=>m.t==='modal'&&m.id==='escapeReminder'))
 await scope.tap('startLift')
 assert.ok(!scope.s.window)
 await scope.station('escapeScope')
 if(desk)await desk.station('escapePC')
 if(clock)await clock.station('escapeClock')
 if(desk){
  await scope.tap('pan',[171,101])
  await until(()=>desk.all.some(m=>m.t==='esPan'&&m.by===scope.id&&m.u===171&&m.v===101))
 }
 await scope.tap('read',{i:0,x:.4,y:.4,zoom:1,focus:0})
 assert.equal(scope.x.count,0)
 for(let i=0;i<3;i++){
  const {x,y,target}=optics(seed,i)
  await scope.tap('read',{i,x,y,zoom:4,focus:target})
  await until(()=>scope.x.signals[i])
 }
 const pc=desk||scope
 const marks=chartOf(seed).marks
 await scope.tap('pencil',[0,marks[0]])
 if(desk)await desk.tap('pencil',[0,marks[0]])
 if(clock)await clock.tap('pencil',[0,marks[0]])
 const mask=clock?7:desk?3:1
 await until(()=>team.every(p=>p.x.draft?.[marks[0]]===mask))
 await scope.tap('pencil',[0,-1])
 await until(()=>team.every(p=>(p.x.draft?.[marks[0]]??0)===(mask-1)))
 await scope.tap('pin',[0,marks[0]])
 assert.deepEqual(scope.x.marks,[-1,-1,-1])
 if(!desk)await scope.station('escapePC')
 for(let i=0;i<3;i++)await pc.tap('pin',[i,marks[i]])
 await until(()=>scope.x.marks.join()===marks.join())
 await pc.tap('check');await until(()=>team.every(p=>p.x.decoded))
 assert.ok(scope.achieved('esAtlas'))
 assert.equal(scope.x.draft,undefined)
 return team
}
async function wind(timepiece,pc,scope){
 const team=[timepiece,pc,scope].filter(Boolean)
 for(const [k,p]of team.entries()){
  const id=['escapeClock','escapePC','escapeScope'][k]
  if(p.x.stations[p.id]!==id)await p.station(id)
 }
 const x=timepiece.x,target=clockOf(x.seed).target
 const steps=clockSteps(x.hands,target)
 const controls=jobs(x,team.length)
 let hands=x.hands
 if(pc){
  await timepiece.tap('turn',[1,1])
  assert.deepEqual(timepiece.x.hands,hands)
 }
 for(let i=0;i<3;i++){
  const player=team.find(p=>x.stations[p.id]===controls[i])
  assert.ok(player)
  for(let j=0;j<Math.abs(steps[i]);j++){
   const d=Math.sign(steps[i])
   await player.tap('turn',[i,d])
   hands=turnClock(hands,i,d)
   await until(()=>timepiece.x.hands.join()===hands.join())
  }
 }
 assert.deepEqual(hands,target)
 for(const p of team)await p.tap('wind')
 await until(()=>team.every(p=>p.x.ready))
 if(scope)assert.ok(timepiece.achieved('esClock'))
 await Promise.all(team.map(p=>p.leave()))
}

async function carry(a,id,to){
 await a.use(id)
 await until(()=>a.s.freight[id]?.who===a.id)
 await a.use(to)
 await until(()=>!a.s.freight[id])
}
async function bench(a,b){
 const team=[a,b]
 for(const [i,id]of ['handlePart','gearPart','jawPart'].entries())await carry(team[i%2],id,'bench')
 await b.use('bench',[0,2,1])
 await until(()=>b.x.stations[b.id]==='bench')
 assert.ok(!a.s.secret)
 await a.station('bench')
 await until(()=>team.every(p=>p.x.stations[a.id]&&p.x.stations[b.id]))
 const goal=forgeOf(a.x.seed).target
 for(let i=0;i<4;i++){
  const owner=team.find(p=>committee(a.x,2,p.id).mine(i))
  await owner.tap('stampSelect',[i,goal[i]])
 }
 await until(()=>b.x.forge.picked.join()===goal.join())
 await b.tap('stampTest')
 await until(()=>a.x.forge.fixed)
 async function calibrate(){
  for(const index of [0,2,1]){
   const plan=assembly(a.x,2,a.id)
   const meter=plan.meters[index]
   if(!meter||meter.ok)continue
   const who=team.find(p=>assembly(a.x,2,p.id).meters[index].mine)
   const before=a.x.forge[meter.id]
   await who.tap('gauge',[index,meter.target])
   await until(()=>a.x.forge[meter.id]!==before||a.x.forge.clamped)
  }
 }
 for(let i=0;i<3;i++){
  await calibrate()
  for(const p of team)await p.tap('squeeze',true)
  await until(()=>a.x.forge.torque)
  for(let j=0;!a.x.forge.clamped&&j<26;j++)await calibrate()
  await until(()=>a.x.forge.bolt===i+1)
 }
 await until(()=>a.prize&&b.prize)
 await Promise.all(team.map(p=>p.leave()))
}
async function fish(a,b){
 await a.use('handle')
 assert.ok(!a.s.handle&&!a.s.freight.handle)
 await a.station('remote')
 if(b)await b.station('escapeTower')
 const start=Date.now()
 for(let i=0;i<3;i++){
  if(b)await b.tap('laser')
  while(a.x.bal.tuned===i){
   if(Date.now()-start>19000)throw Error('TV tracking failed at fish '+i)
   const {seed,bal}=a.x
   const p=swim(seed,menu(seed,i),Date.now()-bal.since)
   await a.tap('follow',[p.x,p.y,1])
  }
 }
 assert.ok(a.s.distracted>Date.now())
 if(b)await b.leave()
 await a.leave();await carry(a,'handle','window')
 assert.ok(a.s.handle)
}
async function wires(a,b){
 await a.station('panel')
 if(b)await b.station('escapePC')
 const {target,copper}=network(a.x.seed)
 for(let i=0;i<25;i++){
  const p=copper[i]||!b?a:b
  for(let j=0;j<3&&a.x.bal.grid[i]!==target[i];j++){
   const next=rot(a.x.bal.grid[i])
   await p.tap('twist',[i,1])
   await until(()=>a.x.bal.grid[i]===next)
  }
 }
 await until(()=>a.s.power)
 await a.leave();if(b)await b.leave()
}
async function lift(a,b){
 const team=[a,b].filter(Boolean)
 for(const p of team)await p.station('window')
 for(const p of team)await p.tap('ease')
 await a.tap('startLift')
 await until(()=>a.live.esLift)
 const start=Date.now()
 while(!a.s.window){
  if(Date.now()-start>32000)throw Error('Frame timed out at latch '+a.x.bal.stages)
  const shot=a.live.esLift
  if(!shot){await wait(35);continue}
  const {actors,cursors,speeds,since}=shot
  await Promise.all(team.map(p=>{
   const side=actors.indexOf(p.id)
   const goal=roller(Date.now()-since,a.x.bal.stages,side)
   const value=cursors[side]+speeds[side]*.21<goal?1:0
   return p.tap('grip',value)
  }))
 }
 await Promise.all(team.map(p=>p.leave()))
}


async function delivery(grey,clerk,weigher){
 const team=[grey,clerk,weigher].filter(Boolean)
 const {seed}=grey.x,words=grey.s.address
 await clerk.station('post')
 await clerk.use('phone',[...words,1])
 assert.ok(!grey.s.delivery)
 assert.notEqual(clerk.x.stations[clerk.id],'phone')
 await clerk.station('post')
 await grey.use('phone',[...words,1])
 // Subscribe before dialing even when a server frame takes over 20 ms.
 await until(()=>grey.x.stations[grey.id]==='phone')
 assert.ok(!grey.s.delivery)
 await grey.tap('dial',words)
 await until(()=>grey.x.shop.address)
 const {grid}=orders.postmark(seed)
 const cells=grid.flatMap((v,i)=>v===1?[i]:[])
 for(let i=0;i<cells.length;i+=8){
  const actor=i%16?clerk:grey
  await actor.tap('ink',[1,...cells.slice(i,i+8)])
 }
 await until(()=>orders.sealCorrect(orders.postmark(seed),grey.x.shop.ink))
 await clerk.tap('approve')
 assert.ok(!grey.x.shop.sealed)
 await grey.tap('approve')
 await until(()=>grey.x.shop.sealed)
 // A partner leaving during the countdown must not strand the next attempt.
 await grey.tap('call')
 await clerk.tap('call')
 await until(()=>grey.x.shop.speaking>0)
 await clerk.leave()
 await until(()=>!grey.x.shop.speaking)
 await clerk.station('post')
 for(let index=0;index<2;index++){
  const words=orders.speech(seed,index)
  await grey.tap('call');await clerk.tap('call')
  await until(()=>grey.x.shop.speaking>0)
  const start=grey.x.shop.speaking
  while(grey.x.shop.speaking){
   const delta=Date.now()-start
   if(delta>words.total+2200)throw Error('Operator still on the line')
   if(delta<0){await wait(116);continue}
   await Promise.all([
    grey.tap('speak',+orders.hitWord(words.speech,delta)),
    clerk.tap('speak',+orders.hitWord(words.noise,delta))
   ])
   await wait(57)
  }
  assert.equal(grey.x.shop.call,index+1)
 }
 if(weigher)await weigher.station('escapeFridge')
 const items=orders.orderOf(seed).items
 for(const i of items)await grey.tap('cart',i)
 await until(()=>grey.x.shop.cart.length===6)
 for(const actor of team)await actor.tap('pay')
 await until(()=>grey.s.delivery)
 assert.ok(grey.s.delivery>Date.now())
 await Promise.all(team.map(p=>p.leave()))
 await grey.use('bag')
 assert.ok(!grey.x.stations[grey.id])
 await wait(Math.max(0,grey.s.delivery-Date.now()+65))
 for(const p of team)await p.station('bag')
 await until(()=>team.every(p=>grey.x.stations[p.id]==='bag'))
 const goal=arrangements(bagOf(seed))[0]
 for(let i=0;i<6;i++){
  const actor=team.find(p=>assignment(grey.x,team.length,p.id).mine(i))
  assert.ok(actor)
  if(!i){
   const other=team.find(p=>p!==actor)
   await other.tap('parcel',[i,...goal[i]])
   assert.equal(grey.x.shop.tray[i],null)
  }
  await actor.tap('parcel',[i,...goal[i]])
  await until(()=>grey.x.shop.tray[i])
 }
 await grey.tap('zip')
 await until(()=>clerk.x.shop.packed)
 await Promise.all(team.map(p=>p.leave()))
}

async function laundry(pilot,operator){
 pilot.skill('vent')
 await until(()=>pilot.x.duct.ties)
 assert.ok(!pilot.s.vent)
 await operator.station('escapeWash')
 await until(()=>pilot.x.stations[operator.id]==='escapeWash')
 const pairs=vent.morePairs(pilot.x.seed,pilot.x.duct)
 for(const pair of pairs){
  const old=pilot.x.duct.gone.length
  for(const p of [operator,pilot])for(const i of pair)await p.tap('sort',i)
  await until(()=>pilot.x.duct.gone.length===old+2)
 }
 for(let i=0;i<2;i++){
  const actor=i===0?operator:pilot
  const other=i===0?pilot:operator
  await other.tap('brake')
  await until(()=>{
   const spin=vent.spinning(pilot.x.duct,Date.now())
   return Math.min(spin.phase,1-spin.phase)<.038
  },6000)
  await actor.tap('snatch')
  await until(()=>pilot.x.duct.caught>i)
 }
 assert.ok(pilot.achieved('esSock'))
}
async function duct(pilot,operator){
 await pilot.tap('into')
 await until(()=>pilot.x.duct.flying)
 const {seed}=pilot.x,maze=vent.ductOf(seed)
 let allowed=0
 async function step(turn){
  if(Date.now()<allowed)await wait(allowed-Date.now())
  const n=pilot.x.duct.step
  await pilot.tap('stride',turn)
  await until(()=>pilot.x.duct.step>n)
  allowed=Date.now()+(turn%2?225:321)
 }
 async function turn(dir,canBack){
  const k=(dir-pilot.x.duct.face+4)%4
  if(k===2&&canBack)return 2
  if(k===2){await step(1);await step(1)}
  else if(k!==0)await step(k)
  return 0
 }
 for(let index=0;index<4;index++){
  const route=vent.bestRoute(maze,pilot.x.duct.cell,maze.goals[index])
  for(let j=1;j<route.length;j++){
   const from=route[j-1],to=route[j],movement=await turn(vent.direction(from,to),true)
   const gate=vent.gateOf(maze,from,to)
   if(gate>=0){
    await operator.tap('blower')
    await until(()=>{
     const b=vent.blades(seed,gate,Date.now(),pilot.x.duct.boost)
     return b.go&&b.remaining>525
    },6300)
   }
   await step(movement)
   assert.equal(pilot.x.duct.cell,to)
  }
  await turn(maze.door[index],false)
  assert.ok(vent.here(pilot.x).console)
  if(index<3){
   const b=maze.boards[index]
   await pilot.tap('valve',0)
   assert.equal(pilot.x.duct.lights,0)
   for(const n of vent.stepsTo(b.valves,0,b.target))await operator.tap('valve',n-1)
   await until(()=>pilot.x.duct.lights===b.target)
  }
  await pilot.tap('purge')
  await until(()=>index<3?pilot.x.duct.done===index+1:pilot.s.vent)
 }
 await pilot.leave();await operator.leave()
}

module.exports={join,until,wait,song,counterweight,route,wind,carry,bench,fish,wires,lift,delivery,laundry,duct}
