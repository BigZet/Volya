const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/flight';export * from '../src/wingPulse';export * from '../src/wingDynamics';export * from '../src/motionWire';export * from '../src/current';export {initial} from '../src/shared';export * from '../src/flightLabMotion'"},
 bundle:true,platform:'node',write:false}).outputFiles[0].text
const box={}
Function('module','exports',js)(box,{})
const {Flight,initial,delivered,strokeWork,initWings,deflect,wakeFrom,acceptMotion,unpackMotion,motionReel}=box.exports
const {abs}=Math
function testPilot(b=0,ground=false,hz=120){
 const s=initial();s.open=true;s.zone=1;s.start=120000
 const world={terrain:()=>0,limits:[-500,0,-500,500,200,500],boxes:[],perches:[]}
 const f=new Flight(world,s,[0,ground?0:68,0],b,[0,0],()=>{})
 f.thermals=[]
 if(!ground)f.v.z=-12
 let tick=0
 function step(keys={forward:1,assist:2}){
  f.stepPhysics(1/hz,keys,s);tick++
  const d=f.drive
  return {i:tick,air:f.fly,y:f.p.y,v:f.v.y,force:d.strokeForce,recoil:d.recoil,t:d.phase/(Math.PI*2),launch:d.launch,rise:f.flapRise,pressure:d.leftLoad}
 }
 return {f,world,step}
}
test('Six species spring off only once the visible primaries have reached the catch. Shoulder and velocity peaks follow force',()=>{
 for(let b=0;b<6;b++)for(const hz of [96,120,240]){
  const {f,step}=testPilot(b,true,hz)
  f.flap()
  const frames=Array.from({length:Math.round(.725*hz)},(_,i)=>step({forward:1,up:i<.58*hz,assist:2}))
  const i=frames.findIndex(x=>x.air)
  const peak=k=>frames.reduce((p,x)=>x[k]>p[k]?x:p)
  const force=peak('force'),body=peak('recoil'),velocity=peak('v')
  assert.ok(i>.095*hz&&i<.2*hz)
  assert.ok(frames[i-1].t>.175&&frames[i-1].t<=.216)
  assert.ok(frames.slice(0,i).every(x=>x.y===0&&x.force===0))
  assert.ok(frames[i].y<.021&&frames[i].v<1.6)
  assert.ok(force.t>.36&&force.t<.47&&force.force>.94)
  assert.ok(force.i<body.i&&body.i<=velocity.i)
  assert.ok(velocity.t>.56&&velocity.t<.67)
  const coast=frames.find(x=>x.i>velocity.i&&x.force===0)
  assert.ok(coast.v>1&&coast.y>velocity.y&&frames.at(-1).y>coast.y)
  assert.equal(f.strokes,1)
 }
})
test('Left and right phase offsets conserve stroke impulse, even at an uneven cadence',()=>{
 const f={drive:{}}
 initWings(f)
 for(let n of [11,25,37,120]){
  let mass=0,offset=0
  for(let i=0;i<n;i++){
   const l=f.wings.port,r=f.wings.starboard
   l.lag=.183*Math.cos(i*.77)
   r.lag=-.127*Math.sin(i*.51)
   mass+=strokeWork(f,i/n,(i+1)/n)
   offset+=abs(l.press-r.press)
  }
  assert.ok(abs(mass-delivered(0,1))<1e-10)
  assert.ok(offset>.024)
 }
})
test('Changing the air under just one wing generates a real moment. Opposite wings mirror without camera input',()=>{
 function trial(direction){
  const {f,world,step}=testPilot()
  world.airAt=p=>({x:0,y:p.x*direction<0?2:0,z:0})
  let early=0
  for(let i=0;i<31;i++){
   step()
   if(i===6)early=f.drive.leftLoad-f.drive.rightLoad
  }
  assert.equal(f.yaw,0)
  return [f.lean,f.p.x,early,f.drive.leftLag-f.drive.rightLag]
 }
 const left=trial(1),right=trial(-1),still=trial(0)
 assert.ok(left[0]>.025&&left[1]>0&&left[2]>.039)
 assert.ok(abs(left[3])>.002)
 for(let i=0;i<4;i++){assert.ok(abs(left[i]+right[i])<1e-5);assert.equal(abs(still[i]),0)}
})
test('A bank redirects positive lift instead of adding a horizontal acceleration to negative lift',()=>{
 for(const mode of [0,1]){
  const {frames}=motionReel(0,mode)
  const checks=mode?[237,290,404]:[561]
  for(const i of checks){
   const {lean,normal,liftAim}=frames[i]
   assert.ok(abs(lean)>.61&&liftAim>=0)
   assert.ok(normal.y>0)
   assert.ok(abs(Math.atan2(normal.x,normal.y)-lean)<.245,'roll at '+mode+' / '+i)
  }
 }
})
test('Air-relative glide, vertical displacement and powered compensation all use the same flow',()=>{
 const flight=(x,y,z,up=false,established=false)=>{
  const {f,step,world}=testPilot()
  world.airAt=()=>({x,y,z})
  if(established){Object.assign(f.wind,{x,y,z});f.v.x+=x;f.v.z+=z;f.v.y+=y}
  for(let i=0;i<600;i++)step({up,forward:1,assist:0})
  assert.equal(f.yaw,0)
  return f
 }
 const still=flight(0,0,0),head=flight(0,0,4),tail=flight(0,0,-4),cross=flight(4,0,0)
 // Equal ground velocity at entry, and equal initial airspeed once
 // travelling with a constant air mass, are different experiments.
 assert.ok(head.p.z>still.p.z+8&&tail.p.z<still.p.z)
 for(const z of [-4,4]){
   const stable=flight(0,0,z,false,true)
   assert.ok(abs(stable.p.z-still.p.z-z*5)<.01)
   assert.ok(abs(stable.p.y-still.p.y)<.01)
 }
 assert.ok(flight(0,2.1,0).p.y>71&&still.p.y<65)
 assert.ok(cross.p.x>13&&flight(4,0,0,true).p.x<cross.p.x*.63)
 assert.ok(abs(head.drive.windHead-4)<.05&&abs(tail.drive.windHead+4)<.05)
})
test('An obstacle has windward lift, lee sink and no effect beyond the roof',()=>{
 const {f}=testPilot()
 f.boxes=[[0,0,-6,9,18,6]]
 const w={x:3.47,z:0}
 f.p.set(-.6,18.3,0)
 assert.ok(deflect(f,w)>1)
 f.p.x=9.6
 assert.ok(deflect(f,w)<-.2)
 f.p.y=43
 assert.equal(deflect(f,w),0)
})
test('A wingtip wake differs from the sinking centre and decays when the other bird departs',()=>{
 const {f}=testPilot()
 const leader={goal:f.p.clone(),turn:0,bird:0,motion:{span:1,load:1.02,cruise:1.11}}
 leader.goal.z=-2
 for(let i=0;i<120;i++)wakeFrom(f,leader,2,1/120)
 const dip=f.wake.dip
 assert.ok(dip<-.01&&abs(f.wake.turn)<1e-6)
 f.p.x=.708
 for(let i=0;i<120;i++)wakeFrom(f,leader,2,1/120)
 assert.ok(f.wake.dip>dip+.07&&abs(f.wake.turn)>.002)
 for(let i=0;i<120;i++)wakeFrom(f,null,0,1/120)
 assert.ok(abs(f.wake.turn)<.0004&&abs(f.wake.dip)<.002)
})
test('The remote schema carries each wing separately and accepts previous clients',()=>{
 const {f,step}=testPilot()
 f.yaw=-1.38
 for(let i=0;i<18;i++)step({forward:1,up:1})
 const raw=f.packet().motion
 const parsed=unpackMotion(null,acceptMotion(raw))
 for(const k of ['leftLoad','rightLoad','leftDrag','rightDrag','leftLag','rightLag']){
  assert.ok(abs(parsed[k]-f.drive[k])<.001)
 }
 assert.ok(abs(parsed.leftLoad-parsed.rightLoad)>.01)
 assert.ok(unpackMotion(null,acceptMotion(raw.slice(0,53))).leftLoad===undefined)
 assert.deepEqual(acceptMotion([...raw.slice(0,53),3,-9,-5,7,1,-1]).slice(-6),[2.2,0,-1,1,.21,-.21])
})
test('Change of plan in the final flare: the claws rebound off the rail and the next tap is not duplicated',()=>{
 for(const b of [0,1,2,3,4,5])for(const zone of [0,1,2])for(const hz of [96,120,240]){
  const world={terrain:()=>0,limits:[-8,0,-8,8,7.5,8],boxes:[],perches:[]}
  const state={zone,open:true}
  const f=new Flight(world,state,[0,1,0],b,[0,0],()=>{})
  const q=f.p.clone().set(0,1.173,-1.349)
  const line={start:q.clone().setX(-.8),delta:q.clone().set(1.6,0,0),width:1.6,radius:.022}
  assert.ok(f.settle(q.toArray(),null,{line,q,t:.5}))
  const keys={assist:2}
  let count=0,touched=false
  while(f.dock&&f.dock.duration-f.dock.time>.031&&count++<hz*2)f.stepPhysics(1/hz,keys,state)
  f.flap()
  for(let i=0;i<.33*hz;i++){
   const phase=f.drive.phase
   f.stepPhysics(1/hz,{assist:2,up:true,forward:1},state)
   const arc=f.drive.phase-phase
   assert.ok(abs(Math.atan2(Math.sin(arc),Math.cos(arc)))<.63)
   if(abs(f.p.z-q.z)<.095)assert.ok(f.p.y>=q.y-1e-6)
   if(f.p.distanceTo(q)<1e-5)touched=true
  }
  assert.ok(touched&&f.fly&&!f.dock&&!f.seat&&f.p.y>q.y+.074)
  assert.equal(f.strokes,1)
 }
})

test('A launch from a moving perch preserves platform velocity and starts at the same catch as a fixed rail',()=>{
 const {f,step}=testPilot(0,true)
 f.takeoff({x:1.75,y:1.2,z:-3.75})
 assert.equal(f.v.x,1.75)
 assert.equal(f.v.z,-3.75)
 assert.ok(f.v.y>1.3&&f.v.y<2.45)
 const initial=f.drive.phase
 assert.ok(initial>1.2&&initial<1.46)
 const first=step()
 assert.ok(f.drive.phase>initial&&f.drive.phase-initial<.34)
 assert.ok(first.air&&first.force>0&&first.v<3)
 assert.equal(f.strokes,1)
})

function overSurface({b=0,height=.135,yaw=0,slab,velocity=12.3,forward=1,hz=120}={}){
 const {f,world,step}=testPilot(b,false,hz)
 f.p.y=height+(slab?10:0);f.v.z=-velocity;f.yaw=yaw
 if(slab)world.boxes.push(slab)
 const energy=()=>f.p.y+f.v.lengthSq()/23.6
 const initial=energy()
 for(let n=0;n<Math.round(.2*hz);n++){
   const before=energy()
   step({forward,assist:2})
   assert.ok(energy()<=before+1e-6,'No power stroke or wind in this pass')
 }
 const {port:l,starboard:r}=f.wings
 return {l:l.skirt,r:r.skirt,bias:f.drive.leftLoad-f.drive.rightLoad,roll:f.lean,
   skim:f.skim,loss:initial-energy(),yaw:f.yaw,fly:f.fly}
}
test('Only the portions of a roof beneath each wing reduce induced drag, and banking mirrors across its edge',()=>{
 for(let b=0;b<6;b++){
  const left=overSurface({b,slab:[-15,0,-30,-.025,10,5]})
  const right=overSurface({b,slab:[.025,0,-30,15,10,5]})
  const centre=overSurface({b,slab:[-15,0,-30,15,10,5]})
  const rail=overSurface({b,slab:[-.012,0,-30,.012,10,5]})
  assert.ok(left.l>.12&&right.r>.12&&left.r===0&&right.l===0)
  assert.ok(left.bias>.003&&right.bias<-.003)
  assert.ok(left.roll>.004&&abs(left.roll+right.roll)<1e-7)
  assert.equal(centre.roll,0)
  assert.ok(abs(centre.l-centre.r)<1e-8)
  assert.equal(rail.skim,0)
 }
})
test('Released steering preserves ground effect. It decays above a span and dissipates energy even near the surface',()=>{
 const low=overSurface({height:.11,forward:0})
 const high=overSurface({height:5,forward:0})
 assert.ok(low.fly&&low.skim>.34&&low.loss>0&&low.loss<high.loss)
 assert.equal(high.skim,0)
 assert.equal(overSurface({velocity:4}).skim,0)
})
test('A fast bird eases a low turn before a tip touches the floor. Looking around remains independent',()=>{
 for(const yaw of [-1,1])for(const hz of [96,120,240]){
  const low=overSurface({height:.125,yaw,hz})
  const high=overSurface({height:7,yaw,hz})
  assert.equal(low.yaw,yaw)
  assert.ok(low.fly&&abs(low.roll)<abs(high.roll)-.13)
  assert.ok((low.l-low.r)*yaw>.2)
 }
})

test('The first outdoor downstroke shares one finite force vector between height and forward speed',()=>{
 for(let b=0;b<6;b++)for(const hz of [96,120,240]){
  const launch=hold=>{
   const {f,step}=testPilot(b,true,hz)
   f.flap()
   let peak=0,height=0
   for(let i=0;i<Math.round(1.56*hz);i++){
    step({forward:1,up:i<hold*hz,assist:2})
    peak=Math.max(peak,Math.hypot(f.flapRise,f.flapRun)*hz/11.8)
    height=Math.max(height,f.p.y)
   }
   assert.equal(f.strokes,1)
   return {peak,height}
  }
  const tap=launch(.022),full=launch(.6)
  assert.ok(full.peak>3.1&&full.peak<6.65,'peak g '+full.peak)
  assert.ok(full.height<2.1&&full.height>tap.height+.19,'single stroke '+full.height)
  assert.ok(tap.height>.42&&tap.peak<full.peak)
 }
})
