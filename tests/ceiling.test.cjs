const assert=require('node:assert/strict'),test=require('node:test')
const src=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/flight';export * from '../src/ceiling';export * from '../src/ceilingLock';export * from '../src/bound';export {initial} from '../src/shared';export {Vector3,PerspectiveCamera} from 'three';export {default as mod} from '../src/ceilingHost.cjs'"},
 platform:'node',bundle:true,write:false})
let m={}
Function('module','exports',src.outputFiles[0].text)(m,{})
const {Flight,initial,Vector3,PerspectiveCamera,heights,mod,screws,turnGear,nearestCog,ceilingTarget,forecast}=m.exports
function ground(b=0,cage=false){
 const s=initial();s.open=!cage
 const pos=cage?[0,1.52,3.38]:[4,0,0]
 const cover=[-.95,2.618,2.35,.95,2.68,3.95]
 cover.lid=true
 const boxes=cage?[[-.95,1.458,3.295,.95,1.52,3.465],cover]:[]
 const events=[]
 const f=new Flight({limits:[-60,0,-60,60,55,60],boxes,perches:[]},s,pos,b,[0,0],(kind,label)=>events.push([kind,label]))
 const step=(ms,k={},rate=120)=>{for(let i=0;i<Math.round(ms*rate/1000);i++)f.stepPhysics(1/rate,k,s)}
 return {s,f,step,events}
}
test('An inverted bird steps along the actual crossbars and releases without rotating the camera',()=>{
 for(let b=0;b<6;b++){
  const {f,events,step}=ground(b,true)
  f.pitch=1.347
  const d=ceilingTarget(f)
  assert.ok(d?.ceiling)
  assert.ok(f.settle(d.q.toArray(),null,d))
  step(1198)
  assert.ok(f.seat?.ceiling)
  assert.ok(Math.abs(f.p.y+f.height-2.612)<1e-4)
  assert.equal(f.drive.invert,1)
  assert.equal(f.packet().motion[35],1)
  assert.equal(f.flags,32)
  assert.equal(events.filter(x=>x[0]==='ceiling').length,1)
  step(427,{right:1})
  step(430)
  assert.ok([.076,.152].some(x=>Math.abs(f.p.x-x)<1e-5))
  assert.equal(f.yaw,0)
  const cam=new PerspectiveCamera(65,1.4,.01,100)
  for(let i=0;i<40;i++)f.camera(cam,.02,{cam:2,fov:65})
  assert.ok(f.arm>.329)
  assert.ok(cam.position.y<f.p.y)
  f.flap();step(90)
  assert.ok(!f.seat&&f.fly&&f.drive.invert>0)
  step(364)
  assert.equal(f.drive.invert,0)
  assert.equal(f.yaw,0)
  assert.ok(f.packet().motion.every(Number.isFinite))
 }
})
test('The sliding lid blocks flight until the puzzle is solved and then permits vertical takeoff',()=>{
 const {s,f}=ground(0,true)
 f.moveAxis(1,1.7)
 assert.ok(f.p.y<2.4)
 s.open=s.skylight=true;f.attach(s);f.moveAxis(1,1)
 assert.ok(f.p.y>2.7)
})
test('Every arrangement of the six wheels has a unique net turn vector, including the fork',()=>{
 const states=new Set()
 for(let n=0;n<729;n++){
  let a=[0,0,0,0,0,0]
  for(let i=0;i<6;i++)a=turnGear(a,i,Math.floor(n/3**i)%3)
  states.add(a.join(''))
 }
 assert.equal(states.size,729)
 for(let i=0;i<6;i++){
  const [x,z]=screws[i]
  assert.equal(nearestCog([x,2.38,z]),i)
 }
 assert.equal(nearestCog([0,2.31,3]),-1)
})
test('A supporting bird can decouple one turn. Proximity, pose and a second bird are required',()=>{
 let sent=[]
 const worker={id:'a',p:[-.456,2.612-heights[1],2.733],flags:32,bird:1,motion:Array(37).fill(0)}
 const helper={id:'b',p:[0,1.52,3.38],flags:32,bird:0}
 const s=initial(),r={s,list:new Map([['a',worker],['b',helper]])}
 s.rafters=[2,2,2,0,0,0]
 const h=mod({all:(r,m)=>sent.push(m),send(){},act(){},update(){},note(){},progress:{give(){return true}}})
 const turn=i=>{worker.raftersAt=0;h.packet(r,worker,{t:'ceiling',op:'twist',dir:1,i})}
 const help=()=>{helper.raftersAt=0;h.packet(r,helper,{t:'ceiling',op:'brace'})}
 help();turn(0)
 assert.equal(sent.length,0)
 worker.motion[35]=1
 turn(1)
 assert.equal(sent.length,0)
 help();turn(0)
 assert.equal(sent.at(-1).lock,true)
 assert.deepEqual(s.rafters,[0,2,2,0,0,0])
 worker.p[2]=screws[1][1];turn(1)
 assert.equal(sent.at(-1).lock,false)
 assert.ok(s.skylight&&s.open&&s.solved)
})
test('The X jump travels on a physical arc with no wingbeat, predicted range matches contact',()=>{
 for(let b=0;b<6;b++){
  const {f,step,events}=ground(b)
  assert.ok(f.hop());step(453,{down:1})
  assert.ok(f.p.y===0&&!f.fly)
  const marks=Array.from({length:14},()=>new Vector3())
  const n=forecast(f,marks)
  assert.ok(n>6)
  step(186);assert.ok(f.fly&&f.p.y>.18&&f.packet().motion[36]>0)
  step(520)
  assert.ok(!f.fly&&!f.bound&&f.p.y===0)
  assert.ok(Math.abs(marks[n-1].z-f.p.z)<.027)
  assert.equal(events.filter(x=>x[0]==='land').length,1)
  assert.equal(events.filter(x=>x[0]==='beat').length,0)
  assert.equal(f.packet().motion[36],-1)
 }
})
test('Short hops chain into flight cleanly when the player beats the wings',()=>{
 const {f,step,events}=ground()
 f.hop();step(188)
 assert.ok(f.fly&&f.bound)
 f.flap();step(97,{up:1})
 assert.equal(f.drive.hopTime,-1)
 assert.equal(events.filter(x=>x[0]==='beat').length,1)
})
