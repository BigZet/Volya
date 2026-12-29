const test=require('node:test'),assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/flight';export * from '../src/climbing';export * from '../src/remote';export {initial} from '../src/shared';export {Vector3} from 'three'"},
 platform:'node',bundle:true,write:false})
let m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Flight,initial,Vector3,climbTarget,meshFace,remember,samplePath}=m.exports
function scene(b=0,pos=[0,0,0],angle=0,z=0){
 const s=initial();s.zone=z;s.open=true
 const events=[]
 const f=new Flight({limits:[-60,0,-60,60,55,60],boxes:[],perches:[]},s,pos,b,[angle,0],(kind,label)=>events.push([kind,label]))
 const step=(ms,k={},rate=120)=>{for(let i=0;i<Math.round(ms*rate/1000);i++)f.stepPhysics(1/rate,k,s)}
 return {f,s,step,events}
}
test('A tap on the ground loads the feet once, then takes off in the requested direction',()=>{
 for(let b=0;b<6;b++){
  const {f,events,step}=scene(b)
  f.flap();step(43,{forward:1})
  assert.ok(!f.fly&&f.drive.launch>0&&f.p.y===0)
  assert.ok(f.launchLength<=.18)
  const ticks=Math.ceil(f.launchLength*120)
  step((ticks-6)*1000/120,{forward:1})
  assert.ok(!f.fly&&f.p.y===0&&f.drive.launch>.90)
  assert.ok(f.drive.phase/(2*Math.PI)>.172)
  step(1000/120,{forward:1})
  assert.ok(f.fly&&f.v.z<0&&f.p.y>0&&f.drive.push>0)
  assert.equal(events.filter(x=>x[0]==='jump').length,1)
  assert.equal(events.filter(x=>x[0]==='beat').length,1)
  assert.ok(f.packet().motion.every(Number.isFinite))
 }
})
test('Approach from a support winds up before breaking contact and keeps the camera under mouse control',()=>{
 const {f,events,step}=scene()
 f.boxes.push([-.36,0,-1.23,.36,.5,-.87])
 const q=new Vector3(0,.5,-1)
 assert.ok(f.settle(q.toArray(),1.523,{q,label:'Скамейка'}))
 step(70)
 assert.ok(!f.fly&&f.drive.launch>.22)
 assert.deepEqual(f.p.toArray(),[0,0,0])
 f.look(-.31,-.23);step(195)
 assert.ok(f.fly&&f.p.y>0)
 step(760)
 assert.ok(Math.abs(f.yaw-.31)<.00001)
 assert.equal(events.filter(x=>x[0]==='jump').length,1)
 assert.equal(events.filter(x=>x[0]==='land').length,1)
})
test('Climbing holds a stable gap through each completed reach and pushes away from the bars',()=>{
 for(let b=0;b<6;b++){
  const {f,s,step,events}=scene(b,[-.54,1.52,3.38],Math.PI*.5)
  s.open=false;f.attach(s)
  const c=climbTarget(f)
  assert.ok(c?.cling)
  assert.ok(f.settle(c.q.toArray(),null,c))
  step(843)
  assert.ok(f.seat?.cling)
  const p=f.p.clone()
  step(1153,{forward:1})
  assert.ok(f.p.y>p.y+.125&&Math.abs(f.p.x-p.x)<.001)
  assert.ok(f.drive.climb>.96)
  step(720,{right:1})
  step(561)
  assert.ok(f.p.z<p.z-.03)
  assert.ok(events.some(e=>e[0]==='grip'))
  assert.ok(f.packet().motion.every(Number.isFinite))
  f.flap();step(1000*f.launchLength+7)
  assert.ok(f.fly&&!f.seat&&f.p.x>p.x&&f.v.x>0)
  step(170)
  assert.ok(f.drive.climb<.07)
 }
})
test('An open door removes its bars, including under a bird already hanging on them',()=>{
 const {f,s,step}=scene(2,[0,1.345,2.733])
 s.open=false;f.attach(s)
 const c=climbTarget(f)
 assert.ok(c?.cling.door)
 f.settle(c.q.toArray(),null,c)
 step(790)
 assert.ok(f.seat?.cling)
 s.open=true;f.attach(s)
 step(30)
 assert.ok(!f.seat&&f.fly&&!climbTarget(f))
})
test('A climbing route stops below a beam and X drops the grip',()=>{
 const {f,step}=scene(1,[0,1,.28],0,1)
 f.world.climbFaces=[meshFace(0,0,0,1,1,.15,4,'Сетка','rope')]
 f.boxes.push([-.7,1.495,-.1,.7,1.517,.56])
 const c=climbTarget(f)
 assert.ok(c?.cling)
 f.settle(c.q.toArray(),null,c)
 step(732)
 step(3281,{forward:1})
 assert.ok(f.p.y<1.293&&f.p.y>1.18)
 step(145,{down:1})
 assert.ok(f.fly&&!f.seat&&f.p.y<1.15)
})
test('Remote grip, heading and stroke travel through the wrap point on the same display clock',()=>{
 const p={goal:new Vector3(0,2,0),turn:3.1,tilt:.4,flags:32,motion:{climb:1,grabPhase:.91,phase:6.14,rate:9.6}}
 remember(p,1110,1110,2110,1)
 p.goal.y=2.124;p.motion.grabPhase=.09;p.motion.phase=.24;p.turn=-3.12
 remember(p,1210,1210,2210,1)
 const out=new Vector3()
 assert.ok(samplePath(out,p,2241))
 assert.ok(Math.abs(out.y-2.062)<.0001)
 assert.ok(p.onScreen.grabPhase<.01||p.onScreen.grabPhase>.99)
 assert.ok(Math.abs(p.onScreen.turn)>3)
 assert.ok(p.onScreen.phase<.165)
})
