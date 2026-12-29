const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/flightLabMotion';export {RoomClock,readRate,roomRates,nextStart} from '../src/flightLabRooms';export {birds} from '../src/shared'"},
 platform:'node',bundle:true,write:false,define:{__DEV__:'false'}})
const m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {motionReel,labFrames,labHz,chapterMarks,chapterEntry,labChapter,birds}=m.exports
const films=birds.map((_,b)=>motionReel(b))

test('Flight review has distinct playback and still entry points within each chapter',()=>{
 assert.equal(labHz,60)
 for(const [k,[start]] of chapterMarks.entries()){
  assert.equal(chapterEntry(k,true),start)
  assert.equal(labChapter(chapterEntry(k,false)),k)
  assert.equal(labChapter(start),k)
  assert.equal(labChapter((chapterMarks[k+1]?.[0]??labFrames)-1),k)
 }
})
test('All aviary species leave the floor, sidestep on two supports and bank in free flight',()=>{
 for(const {b,frames,events,supports,peak} of films){
  assert.equal(frames.length,labFrames)
  assert.equal(supports.length,2)
  assert.deepEqual(events.filter(e=>e.kind!=='beat').map(e=>e.kind),['jump','land','seat','jump','land','seat'])
  assert.ok(events.filter(e=>e.kind==='beat').length>=6)
  assert.ok(frames[chapterEntry(0,false)].walk)
  assert.ok(frames[chapterEntry(2,false)].seat)
  assert.ok(frames[chapterEntry(5,false)].fly)
  assert.ok(frames[chapterEntry(6,false)].v.y<0)
  assert.ok(frames.at(-1).seat)
  assert.ok(frames.at(-1).p.distanceTo(supports[1].p)<.012,'Final grip for species '+b)
  assert.ok(peak.roll>.48&&peak.drop<-3&&peak.climb>2)
  for(const [i,f] of frames.entries()){
   assert.equal(i,f.i)
   assert.ok([...f.p,...f.v,f.heading,f.pitch,f.lean,f.speed,f.drive.phase].every(Number.isFinite))
   if(i)assert.ok(f.p.distanceTo(frames[i-1].p)<.36,'Unexpected jump at '+b+' frame '+i)
  }
 }
})
test('Review keeps different species on the same input timeline while respecting stroke cadence',()=>{
 const beats=films.map(f=>f.events.filter(e=>e.kind==='beat').length)
 assert.ok(beats[2]>beats[0])
 for(const reel of films){
  assert.ok(reel.frames[226].p.distanceTo(reel.frames[184].p)>.014)
  assert.notStrictEqual(reel.frames[100].drive,reel.frames[101].drive)
  assert.ok(reel.frames[339].strokes>0)
 }
})

test('The aerobatic pass reverses bank, dives and recovers on an inertial camera',()=>{
 for(let b=0;b<birds.length;b++){
  const {frames,events}=motionReel(b,1)
  assert.ok(frames.every(f=>f.air&&f.p.y>3))
  assert.ok(frames.slice(193,329).some(f=>f.lean>.61))
  assert.ok(frames.slice(359,439).some(f=>f.lean<-.56))
  const low=Math.min(...frames.slice(550,651).map(f=>f.p.y))
  assert.ok(Math.max(...frames.slice(645,797).map(f=>f.p.y))>low+4)
  assert.ok(frames.slice(472,562).some(f=>f.v.y<-7))
  assert.ok(frames.slice(578,648).some(f=>f.normal.y>1.3))
  assert.ok(frames.some(f=>f.bias.y>.008))
  assert.ok(frames.some(f=>f.bias.y<-.008))
  assert.ok(events.some(e=>e.kind==='beat'))
  for(const f of frames){
   assert.ok(f.bias.length()<.201)
   assert.ok(Math.abs(f.flow.dot(f.normal))<1e-5)
   assert.ok([...f.power,...f.normal,...f.flow,...f.current,...f.bias].every(Number.isFinite))
  }
 }
})
test('The selected air mass changes measured speed, drift and load while keeping the same controls',()=>{
 const films=Array.from({length:8},(_,id)=>motionReel(0,1,id))
 const ref=films[1].frames
 const at=(i,t=48)=>films[i].frames[t]
 assert.ok(at(2).drive.windHead>2.65&&at(3).drive.windHead< -2.65)
 assert.ok(at(4).drive.windCross>2.39&&at(5).drive.windCross< -2.39)
 assert.ok(at(2).p.z>at(3).p.z)
 assert.ok(at(4).p.x>at(5).p.x)
 assert.ok(films[6].frames.some(f=>f.drive.upflow>2))
 assert.ok(films[7].frames.some(f=>f.chop>.39))
 assert.ok(ref.every(f=>f.current.length()===0))
 for(const film of films)for(const [i,f] of film.frames.entries())assert.equal(f.bits,ref[i].bits)
})
test('A continuous pilot has a bounded, seekable last take and seamless changes of weather',()=>{
 const {Pilot}=m.exports
 const p=new Pilot(0,2,100)
 const keys=new Set(['KeyW'])
 for(let i=0;i<labFrames+147;i++){
  if(i===20)keys.add('ArrowRight')
  if(i===80){keys.delete('ArrowRight');keys.add('Space');p.flight.flap()}
  if(i===116)keys.delete('Space')
  if(i===185)p.weather(1,100)
  const f=p.step(keys)
  assert.equal(f.slot,i%labFrames)
  assert.equal(p.reel.frames.length,Math.min(i+1,labFrames))
  if(i===42)assert.ok(f.yaw<-.2)
  if(i===103)assert.ok(f.strokes>0)
  if(i===418)assert.ok(f.current.length()<.005)
 }
 assert.equal(p.reel.frames[0].i,147)
 assert.equal(new Set(p.reel.frames.map(f=>f.slot)).size,labFrames)
 assert.ok(p.reel.events.every(e=>e.i>=147))
})

test('The empty test rooms preserve initial support, measured wind and actual flight input for all birds',()=>{
 const {Pilot}=m.exports
 for(let b=0;b<birds.length;b++){
  const small=new Pilot(b,1,100,1),walk=new Pilot(b,1,100,1,true)
  const open=new Pilot(b,1,100,2),start=new Pilot(b,1,100,2,true)
  const tube=new Pilot(b,2,100,3),ground=new Pilot(b,2,100,3,true)
  assert.ok(small.step().seat)
  assert.equal(small.flight.rails.length,1)
  assert.ok(!walk.step().fly&&!walk.flight.seat)
  assert.ok(!open.step().fly&&!ground.step().fly)
  assert.ok(tube.step().fly&&start.step().fly)
  assert.equal(start.flight.rails?.length||0,0)
  assert.equal(open.flight.zone,1)
  const launch=new Set(['KeyW','Space'])
  open.flight.flap()
  let steps=0
  for(let i=0;i<48;i++){
   const interim=open.step(launch,1/120,false)
   assert.equal(interim.i,i+1)
   open.step(launch,1/120,true)
   steps+=open.latest.strokes>0?1:0
   tube.step()
  }
  assert.ok(steps>0&&open.latest.fly&&open.latest.p.y>.24)
  assert.equal(open.reel.frames.length,49)
  assert.ok(Math.abs(open.latest.time-.8)<1e-8)
  assert.ok(tube.latest.drive.windHead>2.42)
  for(const key of ['leftLoad','rightLoad','leftDrag','rightDrag','leftLag','rightLag']){
   assert.ok(Number.isFinite(open.latest.drive[key]),'Missing wing sample '+key)
  }
 }
})
test('Each lift column crosses the marked axis of the chosen volume and fades away outside the core',()=>{
 const {Pilot}=m.exports
 for(const room of [1,2,3]){
  const p=new Pilot(0,6,100,room,true),f=p.flight,w=f.world
  const q=f.p.clone(),[x,y,z,xx,yy,zz]=w.limits
  q.set(.5*(x+xx),.5*(y+yy),[0,.8,60,26][room])
  assert.ok(w.airAt(q,f.airTime,p.s,{}).y>3.7)
  p.weather(6,50)
  const half=w.airAt(q,f.airTime,p.s,{}).y
  assert.ok(half>1.8&&half<2)
  q.z=z+.1
  assert.equal(w.airAt(q,f.airTime,p.s,{}).y,0)
 }
})

test('Changing live room speed preserves the 60 Hz timeline and a paused step commits exactly one pose',()=>{
 const {RoomClock,readRate,roomRates,Pilot}=m.exports
 assert.deepEqual(['1','.5','1/4','0,125','wrong','0'].map(readRate),[1,.5,.25,.125,1,1])
 for(const fps of [30,60,144,240]){
  const clock=new RoomClock(labHz)
  const pilot=new Pilot(0,1,100,2)
  pilot.step()
  pilot.flight.flap()
  const held=new Set(['KeyW','Space'])
  const emit=(seconds,save)=>pilot.step(held,seconds,save)
  let physical=0
  for(const speed of roomRates){
   assert.equal(clock.rate,speed)
   for(let i=0;i<2*fps;i++)clock.advance(1/fps,emit)
   physical+=speed*2
   assert.equal(pilot.reel.frames.length,1+physical*labHz)
   assert.ok(Math.abs(physical-pilot.latest.time)<1e-8)
   clock.cycle()
  }
  assert.equal(clock.rate,1)
  clock.cycle(-1);assert.equal(clock.rate,.125)
  clock.advance(.04,emit)
  clock.hold(emit)
  const frozen=pilot.latest
  assert.ok(frozen.strokes>0)
  assert.equal(frozen,pilot.reel.frames.at(-1))
  assert.equal(clock.advance(2,emit),false)
  assert.equal(pilot.latest,frozen)
  clock.hold(emit,true)
  assert.equal(pilot.latest.i,frozen.i+1)
  assert.ok(Math.abs(pilot.latest.time-frozen.time-1/60)<1e-8)
  for(const [i,f] of pilot.reel.frames.entries()){
   assert.equal(f.i,i)
   assert.ok(Math.abs(f.time*60-i)<1e-6,'No gap or duplicate at '+fps+' Hz, frame '+i)
   assert.ok([...f.p,...f.v,...f.normal,...f.power].every(Number.isFinite))
  }
 }
})

test('Low pass starts hold the intended speed and clearance before the first physical step',()=>{
 const {Pilot,RoomClock,nextStart}=m.exports
 assert.deepEqual([nextStart(1,0),nextStart(1,1)],[1,0])
 for(const room of [2,3]){
  assert.deepEqual([0,1,2].map(n=>nextStart(room,n)),[1,2,0])
  for(let b=0;b<birds.length;b++){
   const p=new Pilot(b,1,100,room,2)
   const start=p.prime(),f=p.flight
   assert.equal(start.time,0)
   assert.equal(start.p.y,.125)
   assert.equal(start.fly,true)
   assert.equal(start.yaw,0)
   assert.equal(start.pitch,0)
   assert.equal(start.glide,.963)
   assert.equal(start.drive.landingTime,2)
   assert.deepEqual(start.v.toArray(),[0,0,-12.3])
   const gate=new RoomClock(labHz,.25)
   const input=new Set(['KeyA'])
   const emit=(dt,save)=>p.step(input,dt,save)
   gate.hold(emit)
   gate.advance(1.7,emit)
   assert.equal(p.reel.frames.length,1)
   assert.equal(f.p.y,.125)
   gate.hold(emit,true)
   assert.equal(p.reel.frames.length,2)
   assert.equal(p.latest.time,1/60)
   assert.ok(p.latest.p.z<start.p.z-.15)
   gate.frozen=false
   for(let i=0;i<48;i++)gate.advance(1/60,emit)
   assert.equal(p.reel.frames.length,14)
   assert.ok(p.reel.frames.every(q=>q.p.y>=0&&Number.isFinite(q.lean)))
  }
 }
})
