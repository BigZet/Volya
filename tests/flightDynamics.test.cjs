const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/flight';export {initial} from '../src/shared';export * from '../src/airSense';export * from '../src/motionWire';export * from '../src/remote';export {readPlane} from '../src/supportPlane';export {Vector3} from 'three'"},
 bundle:true,platform:'node',write:false}).outputFiles[0].text
const m={}
Function('module','exports',js)(m,{})
const {Flight,Vector3,initial,poseLengths,acceptMotion,unpackMotion,readPlane,wrapped,remember,samplePath}=m.exports
function flight({b=0,zone=1,pos=[0,68,0],v=[0,0,-12],boxes=[],wind=false,terrain}={}){
 const s=initial();s.open=true;s.zone=zone;s.start=239000
 const events=[]
 const f=new Flight({terrain,limits:[-300,.3,-300,300,120,300],boxes,perches:[]},s,pos,b,[0,0],(kind,...v)=>events.push([kind,...v]))
 f.thermals=[]
 f.v.fromArray(v)
 if(wind)f.airTime=s.start+5520
 let t=0
 const tick=(input={},dt=1/120)=>{
   f.stepPhysics(dt,input,s);t+=dt
 }
 const run=(seconds,inputs=()=>({}),hz=120)=>{
   const count=Math.round(seconds*hz)
   for(let i=0;i<count;i++)tick(inputs(t,f),1/hz)
 }
 return {f,s,tick,run,events}
}
const close=(a,b,tol=1e-4)=>assert.ok(Math.abs(a-b)<tol,'expected '+a+' ≈ '+b)
const energy=f=>f.p.y+f.v.lengthSq()/(2*(f.zone===1?11.8:9.52))

test('Glide, pitch pumping and repeated tight turns cannot create energy in still air',()=>{
 for(let b=0;b<6;b++)for(let hz of [100,144,200]){
  const {f,run,events}=flight({b})
  const initial=energy(f)
  let gain=0,prev=initial
  run(5,t=>{
   const e=energy(f)
   gain+=Math.max(0,e-prev);prev=e
   f.pitch=t<1.17?-.39:Math.sin(7.84*t)*.697
   f.yaw=Math.sin(1.7*t)*.53
   return {forward:1,run:t<2.8,down:t<.94,assist:2}
  },hz)
  assert.ok(f.p.y>3&&f.fly)
  assert.ok(gain<.03&&energy(f)<initial-1.6,'gain '+gain.toFixed(5)+' species '+b)
  assert.equal(events.filter(x=>x[0]==='beat').length,0)
 }
})

test('Dive, load the wings and climb on the stored speed even in manual mode',()=>{
 for(let b=0;b<6;b++){
  const {f,run,events}=flight({b})
  let fastest=0,highestLoad=0,bottom=100
  run(3.91,t=>{
   f.pitch=t<1.44?-.48:.858
   fastest=Math.max(fastest,f.speed)
   highestLoad=Math.max(highestLoad,f.drive.load)
   bottom=Math.min(bottom,f.p.y)
   return {down:t<1.44,forward:1,assist:2}
  })
  assert.ok(fastest>14&&highestLoad>1.8&&f.p.y>bottom+3.1)
  assert.ok(f.speed<fastest&&f.drive.power<.001)
  assert.ok(!events.some(([k])=>k==='beat'))
 }
})
test('Lift, a bank, and low-speed stall have independent outputs, with no camera yaw edits',()=>{
 const {f,run}=flight()
 f.yaw=.975
 const initial=f.yaw;let bank=0
 run(.86,()=>{
  bank=Math.max(bank,Math.abs(f.lean))
  return {forward:1}
 })
 assert.ok(bank>.52&&f.p.x<-.34&&f.drive.pressure>.12)
 assert.equal(f.yaw,initial)
 const slow=flight({v:[0,.16,-2.324]})
 slow.f.pitch=1.27
 slow.run(.33,()=>({forward:1,assist:2}))
 assert.ok(slow.f.stall>.52&&slow.f.v.y<0)
 slow.f.pitch=-.14;slow.run(.8,()=>({up:true,forward:1}))
 assert.ok(slow.f.stall<.05&&slow.f.drive.power>.23)
})
test('One shot is one stroke. A buffered second tap is preserved across push-off.',()=>{
 for(let b=0;b<6;b++){
  const {f,events,run}=flight({b,pos:[0,.3,0],v:[0,0,0]})
  f.flap()
  run(.07,()=>({forward:1,assist:2}))
  f.flap()
  run(.984,()=>({forward:1,assist:2}))
  assert.equal(events.filter(x=>x[0]==='beat').length,2,b+' queue')
  assert.ok(f.p.z<-.4&&f.fly)
 }
})
test('A running launch does not freeze the bird or stop at the old ground point during windup',()=>{
 const {f,run}=flight({pos:[0,.3,0],v:[0,0,0]})
 const keys=()=>({forward:1,run:1,assist:2})
 run(.41,keys)
 const before=f.p.z
 f.flap();run(.057,keys)
 assert.ok(f.drive.launch>.21&&!f.fly&&f.p.z<before-.075)
 run(.09,keys)
 assert.ok(f.fly&&f.drive.push>0&&f.v.z<0)
})
test('Arrival keeps the incoming trajectory, positions the feet, and completes the last beat',()=>{
 const {f,s,tick}=flight({v:[1.24,-.87,-12.1]})
 const q=new Vector3(.3,66.8,-5.77)
 const line={start:q.clone().add(new Vector3(-.69,-.04,0)),delta:new Vector3(1.38,.08,0),width:1.382,radius:.018}
 const v=f.v.clone()
 assert.ok(f.settle(q.toArray(),null,{line,t:.5,q}))
 tick()
 assert.ok(f.v.distanceTo(v)<.056)
 let rate=0,old=f.drive.phase,turned=0
 for(let i=0;i<164;i++){
   tick()
   const delta=wrapped(f.drive.phase-old)
   assert.ok(delta>=-.00001&&delta<.321)
   rate=Math.max(rate,f.drive.rate);old=f.drive.phase
   if(!f.fly)turned+=delta
 }
 assert.ok(turned>.4&&rate>4)
 assert.ok(!f.fly&&f.seat&&f.p.distanceTo(q)<.001)
 assert.ok(f.drive.grade>.042&&f.drive.grade<.073&&f.drive.supportRadius===.018)
})
test('The front wall flares the tail, a passing wall is not a frontal impact',()=>{
 const boxes=[[-2,35,-3,2,70,-2.96]]
 const {f,run}=flight({boxes})
 let alert=0,braked=0
 run(.32,()=>{
  alert=Math.max(alert,f.cushion)
  braked=Math.max(braked,f.drive.brake)
  return {forward:1}
 })
 assert.ok(alert>.28&&braked>.19&&f.p.z>=-2.901&&f.speed<9.5)
 assert.equal(f.yaw,0)
 const along=flight({boxes:[[.18,62,-4,1,80,5]]})
 along.run(.21,()=>({forward:1}))
 assert.ok(along.f.cushion<.01&&along.f.speed>10)
})
test('Air-relative acceleration and feather signals are deterministic between clients',()=>{
 const a=flight({wind:true}),b=flight({wind:true}),c=flight()
 for(let sim of [a,b,c])sim.run(2.15,()=>({forward:1}))
 close(a.f.p.distanceTo(b.f.p),0)
 assert.ok(Math.abs(a.f.p.x-c.f.p.x)>.15)
 assert.ok(Math.abs(a.f.drive.slip-b.f.drive.slip)<1e-9)
})
test('Foot support ignores coplanar seams, has a direction and follows the branch on a partner',()=>{
 const {f}=flight({boxes:[[-2,1,-1,0,2,1],[0,1,-1,2,2,1]],pos:[-.01,2,.973],v:[0,0,0]})
 readPlane(f)
 close(f.drive.lip,.027);close(Math.abs(f.drive.lipYaw),Math.PI)
 f.p.z=0;readPlane(f);close(f.drive.lip,.35)
 f.seat={line:{delta:new Vector3(2,-.12,1),width:Math.sqrt(5.0144)},t:.971}
 readPlane(f)
 assert.ok(f.drive.grade<0&&f.drive.rodYaw<0)
 const packet=acceptMotion(f.packet().motion)
 assert.equal(packet.length,poseLengths.at(-1))
 const remote=unpackMotion(null,packet)
 close(remote.rodYaw,f.drive.rodYaw,.001);close(remote.grade,f.drive.grade,.001)
 for(const len of poseLengths){
  const valid=acceptMotion(packet.slice(0,len))
  assert.ok(valid&&unpackMotion({},valid))
 }
 assert.equal(acceptMotion([...packet.slice(0,-1),NaN]),null)
 assert.equal(acceptMotion(packet.concat(2)),null)
 assert.equal(acceptMotion(Array(48).fill(2222)).at(37),1.6)
 const mate={goal:f.p,turn:0,tilt:0,flags:32,motion:remote}
 Object.assign(remote,{rodYaw:1.52,grade:.22})
 remember(mate,1110,1100,2110,1)
 Object.assign(remote,{rodYaw:-1.52,grade:-.22})
 remember(mate,1160,1150,2160,1)
 assert.ok(samplePath(new Vector3(),mate,2206))
 assert.ok(Math.abs(mate.onScreen.grade)>.21&&Math.abs(mate.onScreen.rodYaw)>1.51)
})

test('A fast glance behind, reversing a bank or using A/D cannot rotate the body broadside to the wind',()=>{
 for(let bird=0;bird<6;bird++)for(let mode=0;mode<3;mode++){
  const {f,tick}=flight({b:bird})
  let slip=0,eye=0
  for(let i=0;i<321;i++){
    const t=Math.max(0,i-15)/120
    f.yaw=mode===0?t?3.14:0:mode===1?2.36*Math.sin(5.23*t):0
    tick({up:1,forward:mode===2?0:1,right:mode===2?1:0})
    const direction=Math.atan2(-f.v.x,-f.v.z)
    slip=Math.max(slip,Math.abs(wrapped(f.heading-direction)))
    eye=Math.max(eye,Math.abs(f.drive.look))
  }
  assert.ok(slip<.35,'sideways '+slip+' bird '+bird+' mode '+mode)
  assert.ok(eye>.45&&eye<=1.02)
 }
})

test('Manual key pressure changes power, work and height within exactly one physical beat',()=>{
 for(let b=0;b<6;b++){
  const attempt=seconds=>{
   const {f,events,run}=flight({b,v:[0,0,-6]})
   let power=0
   run(.736,t=>{
    power=Math.max(power,f.drive.power)
    return {assist:2,up:t<seconds,forward:1}
   },144)
   assert.equal(events.filter(x=>x[0]==='beat').length,1)
   return [energy(f),1-f.energy,power]
  }
  const short=attempt(.012),full=attempt(.55)
  assert.ok(full[0]>short[0]+.13)
  assert.ok(full[1]>short[1]+.0008&&full[2]>short[2]+.16)
 }
})
test('Early second tap retains its own pressure, the first stroke no longer reads its key',()=>{
 const {f,tick}=flight()
 let primary,secondary
 for(let i=0;i<176;i++){
  const press=i<3||i>21&&i<56
  tick({forward:1,up:press,assist:2})
  if(i===23)primary=f.effort
  if(i===59)secondary=f.effort
 }
 assert.equal(f.strokes,2)
 assert.ok(primary<.76&&secondary>1)
})
