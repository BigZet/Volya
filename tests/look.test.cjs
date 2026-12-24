const test=require('node:test'),assert=require('node:assert/strict')
const esbuild=require('esbuild')
const built=esbuild.buildSync({stdin:{contents:"export {aimAtSeat} from '../src/landing';export {Session} from '../src/session';export {Flight} from '../src/flight';export {prefs} from '../src/ui';export {initial} from '../src/shared';export {PerspectiveCamera,Vector3} from 'three'",resolveDir:__dirname},platform:'node',bundle:true,write:false,define:{__DEV__:'false'}})
const box={}
Function('module','exports','window','document',built.outputFiles[0].text)(box,{},{matchMedia:()=>({matches:false})},{})
const {Session,Flight,prefs,initial,PerspectiveCamera,Vector3,aimAtSeat}=box.exports

// Exercise the real input, flight and camera path. No renderer or browser is required.
function flying(cam=0,look=68,yaw=.42){
 const s=initial();s.zone=1;s.open=true
 const f=new Flight({limits:[-180,0,-180,180,100,180],boxes:[]},s,[4,31,14],0,[yaw,0],()=>{})
 const g=Object.assign(Object.create(Session.prototype),{flight:f,keys:new Set(),active:true,modules:[],locked:true,cam:new PerspectiveCamera(75,1.6,.01,500)})
 Object.assign(prefs,{cam,look})
 function frame(dt=1/60,now=performance.now()){
  const active=Math.min(dt,.075),keys=g.controls(active,now,dt)
  keys.forward=1
  const n=Math.ceil(active*110)
  for(let j=0;j<n;j++)f.stepPhysics(active/n,keys,s)
  f.camera(g.cam,active,prefs)
  return g.cam.getWorldDirection(new Vector3())
 }
 frame()
 return {f,g,frame}
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7, a+' differs from '+b)
test('A single cursor warp does not flip the view or redirect a moving bird',()=>{
 for(const cam of [0,1])for(const dx of [960,-960,686,-686]){
  const {f,g,frame}=flying(cam,Math.abs(dx)===960?68:100)
  const facing=frame()
  g.moveLook(dx,0)
  assert.ok(frame().dot(facing)>.9999,'view changed after '+dx)
  for(let i=0;i<20;i++)frame()
  close(f.yaw,.42);close(f.heading,.42)
  assert.ok(f.v.clone().setY(0).normalize().dot(facing)>.9999)
 }
})
test('A coalesced jump and a vertical warp preserve adjacent small movements',()=>{
 const {f,g,frame}=flying()
 g.moveLook(2,1);g.moveLook(960,0);g.moveLook(0,540);g.moveLook(3,-3)
 frame()
 close(f.yaw,.40366);close(f.pitch,.006536)
})
test('A stalled frame cannot replay a whole half-turn all at once or on later frames',()=>{
 for(const dt of [.016,.09,.22,.56]){
  const {f,g,frame}=flying(1,43)
  const facing=frame()
  for(let i=0;i<14;i++)g.moveLook(100,0)
  assert.ok(frame(dt).dot(facing)>.9999)
  for(let i=0;i<10;i++)frame()
  close(f.yaw,.42)
  assert.ok(f.p.distanceTo(new Vector3(4,31,14))<5)
 }
})
test('Late mouse events do not accumulate while the tab or renderer has stopped',()=>{
 const {g,f,frame}=flying(0,43)
 const t=performance.now()
 g.moveLook(61,5,1,t-245)
 frame(.25,t)
 close(f.yaw,.42);close(f.pitch,0)
 g.moveLook(32,-4,1,t+2)
 frame(.016,t+16)
 close(f.yaw,.348224);close(f.pitch,.008972)
})
test('Changing lock or releasing orbit cannot feed an old movement into the next mode',()=>{
 const {g,f,frame}=flying(1)
 f.freeAim=true
 g.moveLook(-90,4)
 f.freeAim=false
 frame()
 close(f.yaw,.42);close(f.orbit,0)
})
test('Fast deliberate mouse turns remain one-to-one across the angle seam and input frequencies',()=>{
 for(const hz of [30,60,120])for(const cam of [0,1]){
  const {g,f,frame}=flying(cam,43,-3)
  for(let i=0;i<hz/5;i++){
   for(let j=0;j<8;j++)g.moveLook(1400/(8*(hz/5)),0)
   frame(1/hz)
  }
  close(f.yaw,2*Math.PI-3-3.1402)
  for(let i=0;i<15;i++)frame()
  close(f.yaw,2*Math.PI-3-3.1402)
 }
})
test('Invalid deltas cannot wipe the flight position or poison the orientation',()=>{
 const {g,f,frame}=flying(1,43)
 for(let v of [NaN,Infinity,-Infinity])g.moveLook(v,1)
 frame()
 close(f.yaw,.42);close(f.pitch,0);assert.ok(f.p.y>30.5)
})
test('Front view faces the bird from ahead without changing heading or network controls',()=>{
 for(let b=0;b<6;b++)for(const yaw of [0,Math.PI-.05,-1.96]){
  const {f,g}=flying(2,43,yaw)
  f.b=b
  for(const up of [false,true]){
   f.fly=up
   const start=f.packet()
   f.camera(g.cam,.02,prefs)
   const front=f.headingVector
   const sight=g.cam.getWorldDirection(new Vector3())
   assert.equal(f.subject,true)
   assert.ok(g.cam.position.clone().sub(f.p).dot(front)>.21)
   assert.ok(sight.dot(front)<-.90)
   const breast=f.p.clone().add(new Vector3(0,f.height*.55,0)).project(g.cam)
   assert.ok(Math.abs(breast.x)<.1&&Math.abs(breast.y)<.3)
   assert.deepEqual(f.packet(),start)
  }
 }
})
test('Front zoom, orbit and close walls keep the bird visible without a backward flip',()=>{
 const {f,g,frame}=flying(2,43,0)
 prefs.zoom=60
 for(let i=0;i<40;i++)frame()
 const near=f.arm
 prefs.zoom=165
 for(let i=0;i<40;i++)frame()
 assert.ok(f.arm>near*1.7)
 f.freeAim=true;g.moveLook(165,22);frame()
 close(f.yaw,0);assert.ok(f.orbit<-.3)
 f.orbit=f.orbitPitch=0;f.freeAim=false
 f.p.set(0,6,1)
 f.cameraBoxes=[[-10,0,.65,10,22,.87]]
 f.camera(g.cam,.016,prefs)
 const v=g.cam.getWorldDirection(new Vector3())
 assert.ok(v.z>0&&g.cam.position.z>.87&&g.cam.position.z<=1)
 assert.ok(g.cam.position.distanceTo(f.p)>.28)
 assert.equal(f.subject,true)
 prefs.zoom=100
})
test('Front view keeps Z aimed at the perch ahead of the beak, even when orbiting',()=>{
 for(const cam of [2,1,0]){
  const {f,g}=flying(cam,43,0)
  g.s={zone:1,beacon:false}
  const [x,y,z]=f.p.toArray()
  f.world.perches=[
   [[x-.5,y+.24,z-2],[x+.5,y+.24,z-2],'ahead'],
   [[x-.5,y+.24,z+2],[x+.5,y+.24,z+2],'behind']
  ]
  f.camera(g.cam,.016,prefs)
  assert.equal(aimAtSeat(g)?.label,'ahead','camera '+cam)
  if(cam===2){
   f.freeAim=true;f.orbit=Math.PI*.5;f.camera(g.cam,.016,prefs)
   assert.equal(aimAtSeat(g)?.label,'ahead')
  }
 }
})
