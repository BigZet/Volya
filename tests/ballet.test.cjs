const test=require('node:test'),assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/flight';export * from '../src/balletRules';export * from '../src/stunts';export {initial} from '../src/shared';export {Group} from 'three'"},
 platform:'node',bundle:true,write:false})
let m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Flight,initial,Group,newRoutine,gate,axis,trace,pairFinish,readyStunt,rollBody,restoreRoot}=m.exports
function flight(p,b){
 const s=initial();s.zone=1
 const f=new Flight({limits:[-100,.3,-125,100,66,100],boxes:[],perches:[]},s,p,b,[-Math.PI/2,0],()=>{})
 return {f,s}
}
test('Both hands fly the actual roll, displace sideways, hold the horizon and pass the server trace test',()=>{
 for(let b=0;b<6;b++)for(let lane=0;lane<2;lane++){
  let a=newRoutine(lane,0),[x,y,z]=gate(lane,0)
  const {f,s}=flight([x-4,y,z],b)
  f.v.x=10.4
  assert.equal(readyStunt(f,lane?3:1),null)
  let peak=0
  for(let i=0;i<122;i++){
   f.stepPhysics(1/120,{forward:1},s)
   const {flags}=f,motion=f.packet().motion
   assert.equal(motion.length,require('../src/motionWire.js').poseLengths.at(-1))
   assert.ok(motion[37]>=0&&motion[37]<=1.6&&motion[41]>=0&&motion[41]<=3)
   assert.ok(motion.every(Number.isFinite))
   if(i%6===0)trace(a,{p:f.p.toArray(),flags,motion},1000+i*1000/120)
   assert.equal(f.yaw,-Math.PI/2);peak=Math.max(peak,Math.abs(motion[31]))
  }
  assert.equal(a.act,1,[b,lane,a.reason,a.pulse].join(' '))
  assert.ok(peak>5.99&&f.drive.twist===0)
  assert.ok(lane?f.p.z>z+.43:f.p.z<z-.43)
  assert.ok(f.energy<.98)
 }
})
test('Altitude, energy and flight are prerequisites for a roll. The zoom climb recovers height.',()=>{
 const {f,s}=flight([2,.352,-87],0)
 assert.ok(readyStunt(f,1))
 f.fly=true;f.v.x=11
 assert.ok(readyStunt(f,1))
 f.energy=.02;assert.ok(readyStunt(f,2));f.energy=1
 const a=newRoutine(0,0);a.act=4
 const y=f.p.y
 assert.equal(readyStunt(f,2),null)
 for(let i=0;i<105;i++){
  f.stepPhysics(.01,{forward:1},s)
  if(i%5===0)trace(a,{p:f.p.toArray(),flags:f.flags,motion:f.packet().motion},1000+i*10)
 }
 assert.ok(f.p.y>y+3&&a.act===5)
})
test('A quick flip on the spot, a straight pass or a teleport never scores a gate',()=>{
 for(let kind=0;kind<3;kind++){
  const a=newRoutine(0,0),motion=Array(33).fill(0)
  for(let i=0;i<19;i++){
   motion[31]=kind===0?0:i<16?i*.39:0
   let [x,y,z]=gate(0,0)
   const p=[x+(kind===0?i*.54-4:kind===1?0:i%2*34),y,z]
   trace(a,{p,flags:1,motion},1000+i*50)
  }
  assert.equal(a.act,0)
 }
})
test('Counter-rotating half orbits count as a duet, a solo arc needs three quarters',()=>{
 let pilots=[newRoutine(0,0),newRoutine(1,0),newRoutine(1,0)]
 for(const a of pilots)a.act=2
 let progress
 for(let i=0;i<112;i++){
  let t=1000+i*50
  for(let [j,a] of pilots.entries()){
   let r=(j===0?1:-1)*.056*i
   const p=[axis[0]+9*Math.cos(r),axis[1],axis[2]+9*Math.sin(r)]
   trace(a,{p,flags:1,motion:[]},t)
   if(i===43)assert.equal(a.act,2)
  }
  if(!progress)progress=pairFinish(pilots[0],pilots[1],t)
  if(i===62){assert.equal(pilots[0].act,3);assert.equal(pilots[2].act,2)}
 }
 assert.equal(progress,'wreath')
 assert.equal(pilots[2].act,3)
})
test('A world-space body roll keeps its chest on the trajectory and does not drift under stalled network updates',()=>{
 let o=new Group();o.position.set(-2,8,7);o.rotation.y=1.493
 for(let i=0;i<20;i++){
  rollBody(o,-Math.PI*1.234,.29)
  const p=o.position
  assert.ok(p.y<8.29&&p.y>8.16)
  restoreRoot(o)
 }
 assert.ok(o.position.distanceTo({x:-2,y:8,z:7})<.000001)
})
