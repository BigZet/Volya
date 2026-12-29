const test=require('node:test'),assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/flight';export * from '../src/landing';export * from '../src/airspace';export {initial} from '../src/shared';export {Vector3,PerspectiveCamera} from 'three'"},
 platform:'node',bundle:true,write:false})
let m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Flight,initial,Vector3,PerspectiveCamera,cast,indexAirspace,localTo,findRail,aimAtSeat,tryPerch}=m.exports
const near=(x,y,e=.00001)=>assert.ok(Math.abs(x-y)<e,x+' != '+y)
function scene(pos=[0,5,4],boxes=[],perches=[],species=0,yaw=0){
 const s=initial();s.open=true;s.zone=1
 const events=[]
 const f=new Flight({limits:[-60,0,-60,60,55,60],boxes,perches},s,pos,species,[yaw,0],(kind,label)=>events.push([kind,label]))
 const cam=new PerspectiveCamera(72,1.7,.01,215)
 f.camera(cam,.016,{cam:0,fov:72})
 const g={flight:f,cam,s,overlay:{label(){}}}
 function step(n,input={},dt=.01){for(let i=0;i<n;i++)f.stepPhysics(dt,input,s)}
 return {g,f,cam,s,events,step}
}
test('Flight buckets include every collidable point and return identical ray distances',()=>{
 let seed=9324
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const list=Array.from({length:1605},()=>{
  let x=112*R()-56,y=19*R(),z=112*R()-56
  return [x,y,z,x+7*R(),y+10*R(),z+5*R()]
 })
 const ref=list.slice(),{f}=scene([0,5,0],list)
 indexAirspace(list,3.8)
 for(let i=0;i<680;i++){
  const p=new Vector3(110*R()-55,21*R(),110*R()-55)
  const d=new Vector3(R()-.5,R()-.5,R()-.5).normalize()
  const cap=R()**3*12,rad=.18*R()
  const here=localTo(list,p,.15)
  assert.ok(here.length<list.length/2)
  near(cast(list,f.limits,p,d,cap,rad),cast(ref,f.limits,p,d,cap,rad))
  f.p.copy(p);f.boxes=ref;let floor=f.below();f.boxes=list
  near(f.below(),floor)
 }
 list.push([0,0,0,1,1,1])
 assert.equal(localTo(list,f.p,.2),list)
})
test('Landing on a roof cannot grab a distant perch at the same elevation',()=>{
 const rod=Object.assign([-2,3.91,-8,2,4,-7.95],{perch:true})
 const roof=[-2,3,2,2,4,8]
 const {f,events,step}=scene([0,4.031,4],[rod,roof])
 f.fly=true;f.v.y=-4.75
 step(18)
 assert.ok(!f.fly&&!f.perched&&!f.seat)
 near(f.p.z,4)
 assert.equal(events.filter(x=>x[0]==='land').length,1)
})
test('Only the rod under the feet takes the weight of the bird',()=>{
 const a=Object.assign([-1,1.955,8,1,2,8.05],{perch:true})
 const b=Object.assign([-1,1.955,4,1,2,4.05],{perch:true})
 const {f,step}=scene([0,2.035,4.026],[a,b])
 f.fly=true;f.v.y=-4.75;step(15)
 assert.equal(f.perched,b)
 near(f.p.z,4.025,.003)
})

const rail=(a,b,label='Ветка')=>[a,b,label]
test('Braking at a moving target keeps the camera under the player and extends claws before contact',()=>{
 for(let bird=0;bird<6;bird++)for(let hz of [100,120,165]){
  const branch=rail([-1,4.65,0],[1,4.67,0],'Ветка клёна')
  const {f,g,step,events}=scene([.2,5,4],[],[branch],bird)
  f.v.set(2,-.81,-9);f.drive.phase=2.15
  const pick=findRail(f,g.cam)
  assert.ok(pick&&pick.label===branch[2])
  assert.ok(tryPerch(g,pick))
  const dt=1/hz
  const total=f.dock.duration,poses=[]
  for(let i=0;i<Math.ceil((total+.2)*hz);i++){
   const wasDock=!!f.dock
   step(1,{forward:1},dt)
   if(wasDock)poses.push({pos:f.p.clone(),vy:f.v.y,reach:f.drive.reach,t:i*dt})
   near(f.yaw,0)
  }
  assert.equal(f.seat?.label,branch[2])
  assert.ok(poses[0].pos.x>.2,'side velocity carries into turn')
  assert.ok(poses[0].reach<.01&&poses.at(-4).reach>.95)
  const half=poses.find(v=>v.t>=total-.142)
  assert.ok(half.reach>.22&&half.reach<.91)
  assert.ok(f.drive.supportRadius>.01&&f.drive.supportRadius<.06)
  assert.ok(Math.abs(poses.at(-2).vy)<.34)
  assert.equal(events.filter(x=>x[0]==='seat').length,1)
  near(f.p.distanceTo(pick.q),0)
  const x=f.p.x
  step(1,{},dt);step(15,{right:1},dt)
  assert.ok(f.p.x>x,'sidestep after landing')
  assert.ok(f.packet().motion[15]>.9&&f.packet().motion[16]>.01)
  f.flap();step(2,{up:1},dt)
  assert.ok(f.seat&&f.drive.launch>0&&!f.fly)
  assert.ok(f.launchLength<=.18)
  step(Math.ceil(f.launchLength/dt)-2,{up:1},dt)
  assert.ok(!f.seat&&f.fly&&f.v.y>0)
 }
})
test('Approach sweep catches a thin pane between samples and rejects a low overhang',()=>{
 const glass=[-.7,4.62,-1.408,.7,6,-1.407]
 const q=[0,5,-2]
 const {f}=scene([0,5,4],[glass])
 assert.equal(f.settle(q,null,{label:'Rail'}),false)
 assert.ok(!f.dock)
 const {f:small}=scene([0,5,4],[[-1,5.30,-3,1,7,-.11]],0,0)
 assert.equal(small.settle(q,null,{label:'Step'}),false)
 const {f:smallBird}=scene([0,5,4],[[-1,5.30,-3,1,7,-.11]],[],2)
 assert.equal(smallBird.settle(q,null,{label:'Step'}),true)
 assert.ok(smallBird.dock.rise<.11)
})
test('Landing can be broken off with a stroke and does not rotate the camera',()=>{
 const {g,f,step}=scene([.4,6,3],[],[rail([-1,5,0],[1,5,0])])
 assert.ok(tryPerch(g))
 step(21);f.look(.13,.21)
 f.flap();step(39,{up:1})
 near(f.yaw,-.13)
 assert.ok(!f.seat&&!f.dock&&f.fly&&f.v.y>0)
})
test('A branch behind a bird that is already leaving does not catch it',()=>{
 const {f,cam}=scene([.0,5,3],[],[rail([-1,4.87,3.38],[1,4.87,3.38])])
 f.v.z=-2
 assert.equal(findRail(f,cam,true),null)
})
test('Perch selection and Z use the same point when two lines cross the reticle',()=>{
 const {g,f,cam}=scene([.0,5,3],[],[rail([-1,5.24,.21],[1,5.24,.21]),rail([-1,5.26,-1],[1,5.26,-1],'Трос')])
 g.rail=findRail(f,cam)
 const choice=aimAtSeat(g)
 assert.equal(g.rail.line,choice.line)
 near(g.rail.q.distanceTo(choice.q),0)
 assert.ok(tryPerch(g))
 near(f.dock.to.distanceTo(choice.q),0)
})

test('Toes find the true intercept on a sloped branch even though the camera faces sideways',()=>{
 for(let bird=0;bird<6;bird++){
  const {f,events,step}=scene([.2,2.088,.072],[],[rail([-1,1.94,0],[1,2.06,0])],bird,1.38)
  f.v.set(.128,-.724,-.667);f.airAge=.5
  step(1)
  assert.ok(f.dock?.choice.toes)
  assert.ok(f.drive.reach>.6)
  step(57)
  assert.ok(!f.fly&&f.seat)
  near(f.p.y,2+f.p.x*.06);near(f.p.z,0)
  assert.equal(events.filter(x=>x[0]==='seat').length,1)
  near(f.yaw,1.38)
 }
})
test('Flying on, diving, flapping, passing a tip or a blocked support do not engage automatic grip',()=>{
 for(const cmd of [{forward:1},{down:1},{up:1},{right:1},{fastPass:true},{tip:true},{wall:true}]){
   const {f,step}=scene([cmd.tip?1.32:0,2.064,.086],cmd.wall?[[-1,.3,.001,1,2.601,.018]]:[],[rail([-1,2,0],[1,2,0])])
   f.v.set(0,-.725,cmd.fastPass?-12:-1)
   f.airAge=2
   step(6,cmd)
   assert.ok(!f.dock&&!f.seat,JSON.stringify(cmd))
 }
})
test('Along a perch a bird accelerates, settles at the edge and makes a bounded half-turn',()=>{
 const {f,step}=scene([0,2.082,.041],[],[rail([-.3,2,0],[.3,2,0])])
 f.v.set(0,-.63,-.39);f.airAge=.8
 step(45)
 assert.ok(f.seat)
 step(1,{right:1})
 const dx=f.p.x
 step(26,{right:1})
 assert.ok(f.p.x>dx*33&&f.p.x>.05)
 step(92,{right:1});near(f.p.x,.264,.001)
 const tip=f.p.clone()
 f.yaw=Math.PI-.01
 for(let i=0;i<60;i++){
  const t=f.heading
  step(1)
  assert.ok(Math.abs(m.exports.wrap(f.heading-t))<.122)
 }
 assert.ok(tip.distanceTo(f.p)<1e-5&&Math.abs(f.heading)>3.125)
})
