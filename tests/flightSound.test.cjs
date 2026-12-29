const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/flightSound';export {planforms} from '../src/airSense';export {PerspectiveCamera,Vector3} from 'three'"},
 bundle:true,platform:'node',write:false}).outputFiles[0].text
const pkg={}
Function('module','exports',js)(pkg,{})
const {contactMaterial,FlightVoice,FlightSound,voiceLimit,planforms,Vector3,PerspectiveCamera}=pkg.exports
const cycle=Math.PI*2
const drive=()=>({rate:18,phase:0,perch:false,pressure:.883,power:.917,load:1,launch:0,push:0,leftRoom:1,rightRoom:1,
 groundSpeed:7,verticalSpeed:0,landingTime:2,hopTime:-1})
function scene(bird=0,own=true){
 const cam=new PerspectiveCamera()
 cam.position.set(0,.15,0);cam.updateMatrixWorld()
 const f={heading:0,fly:true,walk:false,p:new Vector3(),v:new Vector3(0,0,-7),airSpeed:7,drive:drive()}
 const a={obj:{position:new Vector3(.21,0,-.55)},open:1,clock:0,pose:{m:{legs:[{lift:0},{lift:0}]}}}
 const p={id:'a',actor:a,bird,flags:0,motion:drive(),onScreen:{...drive(),flags:1}}
 const g={id:own?'a':'z',cam,world:{},flight:f,players:new Map([[p.id,p]]),s:{zone:2}}
 const v=new FlightVoice(p,own)
 const notes=[],out={play:(s,kind,gain,rate,side,late,material)=>notes.push({kind,gain,rate,side,late,material,phase:s.phase})}
 function tick(t,dt=1/60){
  v.listen(g,cam,dt,t)
  v.advance(g,dt,t,out)
 }
 return {a,g,p,f,cam,v,tick,notes}
}
test('An actual downstroke sounds once across display rates and all species',()=>{
 for(const fps of [24,30,60,90,120,165,240])for(let b=0;b<6;b++){
  const {a,f,tick,notes}=scene(b)
  const hz=1/planforms[b][0]
  f.drive.rate=cycle*hz
  for(let i=0;i/fps*hz<7;i++){
   a.clock=f.drive.phase=(cycle*hz*i/fps)%cycle
   tick(i/fps,1/fps)
  }
  const msg='b='+b+' @ '+fps
  assert.equal(notes.filter(q=>q.kind==='pull').length,7,msg)
  assert.equal(notes.filter(q=>q.kind===(b===5?'ratchet':'return')).length,7,msg)
  assert.ok(notes.every(q=>q.gain>0&&Number.isFinite(q.rate)),msg)
 }
})
test('Motion waits for the displayed remote joint and ignores stale packets and silent glides',()=>{
 const {a,p,tick,notes}=scene(0,false)
 tick(0)
 for(let i=1;i<=27;i++){
  p.motion.phase=(i*.551)%cycle
  tick(i/60)
 }
 assert.equal(notes.length,0)
 a.clock=.225*cycle;tick(28/60)
 assert.equal(notes.length,1)
 assert.equal(notes[0].kind,'pull')
 p.onScreen.rate=0
 for(let i=29;i<150;i++){a.clock=(.556*i)%cycle;tick(i/60)}
 assert.equal(notes.length,1)
 p.onScreen.rate=19;a.clock=.33*cycle;tick(4)
 assert.equal(notes.length,1)
})
test('Power, primary deflection and the free wrist all change a beat',()=>{
 function level(force,flex,right){
  const {a,f,tick,notes}=scene()
  f.drive.power=force;f.drive.rightRoom=right
  a.wings=[-1,1].map(()=>({pivot:{visible:true},rig:{data:Array(7).fill({rate:flex,curve:flex/25})}}))
  tick(0);a.clock=.237*cycle;tick(.071,.071)
  return notes[0]
 }
 const easy=level(.43,0,1),normal=level(1,0,1),hard=level(1,7,1),tight=level(1,7,.13)
 assert.ok(easy.gain<normal.gain&&normal.gain<hard.gain&&tight.gain<hard.gain)
 assert.equal(normal.side,0)
 assert.ok(tight.side<0)
})
test('Two moving toes are independent and one bounding contact never becomes two',()=>{
 const {a,f,g,tick,notes}=scene()
 f.fly=false;f.walk=true;f.drive.rate=0;f.drive.groundSpeed=.61
 g.s.zone=0
 const [l,r]=a.pose.m.legs
 tick(0);l.lift=.56;tick(.04)
 assert.equal(notes.length,0)
 l.lift=0;l.pinned=true;tick(.081);tick(.108)
 r.lift=.87;tick(.162);r.lift=0;tick(.211)
 assert.deepEqual(notes.map(q=>Math.sign(q.side)),[-1,1])
 assert.equal(notes[0].material,'wood')
 a.pose.m.bounding=.86;l.pinned=false;l.lift=r.lift=.46;tick(.293)
 f.p.y=.016;l.lift=r.lift=0;tick(.363)
 assert.equal(notes.length,3)
 assert.equal(notes[2].material,'cloth')
 f.walk=false;tick(.485);tick(.667)
 assert.equal(notes.length,3)
})
test('A thrust and landing each use their own supporting material and contact load',()=>{
 function jump(impact){
  const {f,g,tick,notes}=scene()
  f.fly=false;f.drive.rate=0;tick(0)
  f.seat={label:'Ветка дерева'};f.drive.launch=.51;tick(.05)
  f.seat=null;f.fly=true;f.drive.launch=0;f.drive.push=1;tick(.083)
  f.drive.push=0;tick(.19)
  f.fly=false;f.drive.impact=impact;f.seat={label:'Чугунная решётка'};tick(.23);tick(.27)
  assert.deepEqual(notes.map(q=>q.kind),['open','push','land','fold'])
  assert.equal(notes[1].material,'branch')
  assert.equal(notes[2].material,'steel')
  return notes[2].gain
 }
 assert.ok(jump(.91)>jump(.228))
})
test('Remote foot and wind position use the camera, distance and intervening wall',()=>{
 const {a,g,cam,v,p,tick,f}=scene(2,false)
 a.obj.position.set(.56,0,0);tick(0)
 const close=v.level
 assert.ok(v.pan>.82)
 cam.rotation.y=Math.PI;cam.updateMatrixWorld()
 tick(.017);assert.ok(v.pan<-.82)
 a.obj.position.x=4;tick(.035)
 assert.ok(v.level<close*.34)
 a.obj.position.x=.91
 f.boxes=[[.34,-2,-1,.49,2,1]];f.limits=[-10,-9,-10,10,9,10]
 for(let i=0;i<42;i++)tick(.05+i/60)
 assert.ok(v.wall>.95&&v.level<close*.41)
 a.obj.position.x=12;tick(.77)
 assert.equal(v.level,0)
 assert.equal(contactMaterial(g,new Vector3(0,0,0),p.onScreen),'soil')
 g.s.zone=1
 assert.equal(contactMaterial(g,new Vector3(0,0,0),p.onScreen),'stone')
 f.rails=[{start:new Vector3(-1,0,0),delta:new Vector3(2,0,0),label:'Провод у башни'}]
 assert.equal(contactMaterial(g,new Vector3(.3,0,0),{perch:true,supportRadius:.03}),'steel')
})

test('Oncoming air is a physical vector with a source that follows camera orientation',()=>{
 const {airMix}=pkg.exports
 const {f,cam}=scene()
 f.wind={x:2.6,y:.1,z:0}
 const right=airMix(f,cam)
 assert.ok(right.flank>.93&&right.pan<-.95)
 f.drive.windCross=-3
 assert.ok(airMix(f,cam).pan>.98,'the actual force overrides raw global wind')
 cam.rotation.y=Math.PI;cam.updateMatrixWorld()
 assert.ok(airMix(f,cam).pan<-.98,'front camera changes the listening side')
 cam.rotation.y=Math.PI/2;cam.updateMatrixWorld()
 f.drive.windHead=2.26;f.drive.windCross=0
 const head=airMix(f,cam)
 f.drive.windHead=-2.26
 const tail=airMix(f,cam)
 assert.ok(head.pan>.98&&head.face>.89&&tail.face<-.89&&tail.pan<-.98)
 f.drive.upflow=2;assert.ok(airMix(f,cam).lift>.9)
 f.drive.upflow=-2;assert.equal(airMix(f,cam).lift,0)
})
test('Studio slow motion keeps its pressure peak on the work stroke',()=>{
 for(const speed of [1,.5,.25,.125]){
  const {g,f,a,tick,notes}=scene()
  g.timeScale=speed
  const hz=1/planforms[0][0]
  f.drive.rate=cycle*hz
  for(let i=0;i<60/hz/speed*3;i++){
   a.clock=f.drive.phase=(cycle*hz*speed*i/60)%cycle
   tick(i/60)
  }
  const pulls=notes.filter(x=>x.kind==='pull')
  assert.equal(pulls.length,3)
  for(const p of pulls){
   const peak=p.phase+(.061-p.late)*hz*speed
   assert.ok(Math.abs(peak-.41)<.057)
  }
 }
})

test('The loaded wing catches first on a shared stroke, also for a remote bird',()=>{
 function beat(side,own){
  const {a,p,f,v,tick,notes}=scene(0,own)
  const d=own?f.drive:p.onScreen
  Object.assign(d,{rightLoad:1+.64*side,leftLoad:1-.64*side,
   leftDrag:.24-.22*side,rightDrag:.24+.22*side,
   leftLag:-.083*side,rightLag:.083*side})
  for(let i=0;i<20;i++){a.clock=d.phase=cycle*i/20;tick(i/60)}
  assert.deepEqual(notes.map(q=>q.kind),['pull','return'])
  return {beat:notes[0],release:notes[1],edge:v.edge}
 }
 for(const own of [true,false]){
  const l=beat(-1,own),r=beat(1,own),base=beat(0,own)
  assert.ok(l.beat.side<-.4&&r.beat.side>.4)
  assert.ok(l.release.side<0&&r.release.side>0)
  assert.ok(Math.abs(l.beat.side+r.beat.side)<1e-8)
  assert.ok(base.beat.gain<l.beat.gain&&base.beat.rate<l.beat.rate)
  assert.equal(base.beat.side,0)
 }
})
test('Steady wing shear pans with the camera, respects landing, and keeps the original wind tracks',()=>{
 const {cam,g,f}=scene()
 const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v}})
 const node=()=>({connect(to){return to},disconnect(){}})
 let made=0,stopped=0
 const c={currentTime:0,createGain:()=>({...node(),gain:param()}),
  createStereoPanner:()=>({...node(),pan:param()}),
  createBiquadFilter:()=>({...node(),Q:param(),frequency:param()}),
  createBufferSource:()=>({...node(),playbackRate:param(),start(){made++},stop(){stopped++}})}
 const m=new FlightSound(c,{slip:{}},node())
 m.air=m.rush={duration:3.74}
 const d=f.drive
 const draw=()=>{c.currentTime+=.02;m.draw(g,.02,cam)}
 Object.assign(d,{leftLoad:1.75,rightLoad:.26,leftDrag:.53,rightDrag:.04,leftLag:.107,rightLag:-.071,rate:0})
 draw()
 assert.equal(made,3)
 const {audio:base}=m.wind[0],{audio:edge}=m.wind[4]
 assert.ok(base.spatial.pan.value<0&&edge.spatial.pan.value<-.5)
 const gain=edge.gain.gain.value
 cam.rotation.y=Math.PI;cam.updateMatrixWorld();draw()
 assert.ok(base.spatial.pan.value>0&&edge.spatial.pan.value>.5)
 Object.assign(d,{leftLoad:1,rightLoad:1,leftDrag:.12,rightDrag:.12,leftLag:0,rightLag:0})
 draw()
 assert.ok(edge.gain.gain.value<gain&&Math.abs(edge.spatial.pan.value)<1e-6)
 for(let i=0;i<150;i++){d.leftLoad=1+Math.sin(i*.08);draw()}
 assert.equal(made,3)
 f.fly=false;g.dialog=true
 for(let i=0;i<46;i++)draw()
 assert.equal(stopped,3)
 assert.ok(m.wind.every(w=>!w.audio))
 assert.equal(m.voices.size,1)
 m.quiet();m.quiet()
 assert.equal(stopped,3)
 assert.equal(m.voices.size,0)
})

test('Neighbour flow is relative to the air, not packet timing or direction of the camera',()=>{
 const {a,p,v,tick,cam}=scene(0,false)
 p.onScreen.windHead=2.5
 tick(0);assert.equal(v.speed,9.5)
 cam.rotation.y=Math.PI;cam.updateMatrixWorld()
 a.obj.position.z-=.12
 p.onScreen.windHead=-2.5
 tick(.018);assert.equal(v.speed,4.5)
 p.onScreen.windHead=0;p.onScreen.windCross=2.5
 a.obj.position.x+=.12
 tick(.035);assert.equal(v.speed,4.5)
 a.obj.position.x-=.12
 tick(.054);assert.equal(v.speed,9.5)
 p.onScreen.windCross=0
 p.onScreen.upflow=2;p.onScreen.verticalSpeed=2
 tick(.07);assert.equal(v.speed,7)
})
