const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),esbuild=require('esbuild')
const built=esbuild.buildSync({stdin:{contents:"export * from '../src/routeMath';export {default as service} from '../src/ridesHost.cjs'",resolveDir:__dirname},platform:'node',bundle:true,write:false})
const box={};Function('module','exports','require',built.outputFiles[0].text)(box,{},require)
const {getRide,rideList,drive,onRoad,knobs,rally,rcGates,stationAt,busAt,schedule,locate,localPt,service}=box.exports
test('The passenger and the roof agree on every bend and on both banks',()=>{
 for(let id of rideList){
  let prev
  for(let ms=0;ms<87000;ms+=47){
   let q=getRide(id,ms)
   let [x,y,z]=localPt(q,locate(q,.243,-.113,.042))
   assert.ok(Math.abs(x-.243)+Math.abs(y-.042)+Math.abs(z+.113)<1e-6)
   if(id.startsWith('cab'))assert.ok(onRoad(q.x,q.z,q.yaw))
   if(prev&&!q.edge)assert.ok(Math.hypot(q.x-prev.x,q.z-prev.z)<.54,id)
   prev=q
  }
 }
})
test('Line 17 has exactly four stops per revolution and opens for 5.65s',()=>{
 let ticks=[0,0,0,0]
 for(let i=0;i<schedule*1000;i+=20){
  const bus=busAt(i)
  if(bus.rest>0){
    ticks[bus.stop]++
    const [x,z]=stationAt(bus.stop)
    assert.ok(Math.hypot(x-bus.x,z-bus.z)<1e-6)
    assert.equal(bus.speed,0)
  }
 }
 assert.ok(ticks.every(t=>Math.abs(t*.02-5.65)<.026))
})
test('Swing pumping builds amplitude, can launch and can brake',()=>{
 let q=getRide('seat0',0),duo=getRide('seat1',0),seconds=0,launch=0
 for(let i=0;i<2500;i++){
   const gas=q.rate>=0?1:-1,brake=i>1700
   drive(q,.01,knobs({gas:brake?0:gas,brake}),i*10)
   drive(duo,.01,knobs({gas:brake?0:-gas,brake}),i*10)
   if(Math.abs(q.rate)+Math.abs(q.angle)>1.31)seconds+=.01
   if(Math.abs(q.angle)>.53&&q.dy>1.61)launch++
   assert.ok(Math.abs(q.rate+duo.rate)<.001&&Math.abs(q.angle+duo.angle)<.01)
   assert.ok(Math.abs(q.angle)<=1.231)
 }
 assert.ok(launch>60&&seconds>3.4);assert.ok(Math.abs(q.angle)<.005)
})
for(let [name,gates]of [['rc',rcGates],['cab0',rally.map(([x,y,z])=>[x,z])]]){
 test(name+' can complete every gate by using throttle and steering only',()=>{
  let q=getRide(name,0),score=0,dt=.016,elapsed=0
  if(name!=='rc')Object.assign(q,{x:32,z:51,yaw:Math.PI,speed:6})
  for(let i=0;i<8000&&score<gates.length;i++){
   let [x,z]=gates[score],dx=x-q.x,dz=z-q.z
   let ang=Math.atan2(-dx,-dz)-q.yaw,turn=Math.atan2(Math.sin(ang),Math.cos(ang))
   let d=Math.hypot(dx,dz)
   let ideal=Math.min(name==='rc'?8:13,d*.64+2.6)
   const ctrl=knobs({gas:q.speed<ideal&&Math.abs(turn)<.78?1:0,steer:-turn*3,brake:Math.abs(turn)>.923||q.speed>ideal+1})
   drive(q,dt,ctrl,i*dt*1000)
   if(d<(name==='rc'?1.48:4.571))score++
   elapsed+=dt
  }
  assert.equal(score,gates.length)
  if(name==='rc')assert.ok(elapsed<36.5)
 })
}
test('No remote seats, no double driving, room is free on disconnect',()=>{
 const r={s:{zone:1},list:new Map()}
 const make=(id,p)=>{let q={p,id,ws:{},stats:{}};r.list.set(id,q);return q}
 const host=service({party:{busy:()=>false},progress:{give(){}},all(){},send(){},act(){},note(){}})
 const a=make('A',[81,40,21]),b=make('B',[-31,3.5,25])
 host.packet(r,a,{t:'ride',a:'on',id:'deck'});assert.ok(!host.busy(r,a))
 host.packet(r,b,{t:'ride',a:'on',id:'deck'});assert.ok(host.busy(r,b))
 a.p=b.p.slice()
 host.packet(r,a,{t:'ride',a:'on',id:'deck'});assert.ok(!host.busy(r,a))
 host.packet(r,a,{t:'ride',a:'input',gas:1})
 assert.equal(r.garage.units.deck.ctrl.gas,0)
 host.leave(r,b)
 host.packet(r,a,{t:'ride',a:'on',id:'deck'});assert.ok(host.busy(r,a))
 host.zone(r);assert.ok(!host.busy(r,a))
})
