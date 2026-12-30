const test=require('node:test'),assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/poseTape';export * from '../src/wingClearance';export {Group,Vector3,Vector4} from 'three'"},
 platform:'node',bundle:true,write:false})
let m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Take,Group,Vector3,Vector4,spanLimit,halfSpan,reachSpace}=m.exports
const near=(x,y,n=1e-4)=>assert.ok(Math.abs(x-y)<n,x+' differs from '+y)
test('Wing clearance catches a moving primary at a thin doorpost on the left only, and eases back',()=>{
 for(let b=0;b<6;b++){
  const w=halfSpan[b]
  const f={b,height:.28,fly:true,heading:0,lean:0,drive:{},zone:1,boxes:[[-w*.53,4,-.54,-w*.49,6,-.52]],limits:[-160,0,-160,160,50,160],p:new Vector3(0,5,0),v:new Vector3(0,0,-12)}
  for(let i=0;i<5;i++)reachSpace(f,1/60)
  assert.ok(f.drive.leftRoom<.51)
  near(f.drive.rightRoom,1)
  f.boxes=[]
  const old=f.drive.leftRoom
  reachSpace(f,1/60)
  assert.ok(f.drive.leftRoom>old&&f.drive.leftRoom<.91)
  for(let i=0;i<60;i++)reachSpace(f,1/60)
  near(f.drive.leftRoom,1)
  f.boxes=[[w*.34,5.21,-.83,2,6,.12]]
  reachSpace(f,.1)
  assert.ok(f.drive.rightRoom<f.drive.leftRoom)
 }
})
test('Swept clearance rejects a slab outside the stroke plane, even if its projection overlaps both axes',()=>{
 near(spanLimit([.45,.45,-1,.58,.58,-.2],[0,0,0],[1,.21,0],[0,0,-1]),1)
 near(spanLimit([.45,.45,-1,.58,.58,-.2],[0,0,0],[1,1,0],[0,0,-1]),.45)
 near(spanLimit([-.81,-.2,-1,-.28,.2,-.92],[0,0,0],[-1,0,0],[0,0,-1]),.28)
 near(spanLimit([-.81,-.2,-1,-.28,.2,-.92],[0,0,0],[-1,0,0],[0,0,-.7]),1)
})
function specimen(){
 const actor={obj:new Group(),hat:null,windFeathers:{wind:{value:new Vector4()},movement:{value:new Vector4()}}}
 const pilot={id:'a',actor,shade:new Group()}
 const bone=new Group()
 bone.morphTargetInfluences=[0,0]
 actor.obj.add(bone)
 const g={id:'a',t:0,flight:{flags:1,heading:0,drive:{},zone:1},players:new Map([['a',pilot]]),now(){return 123000+g.t*1000}}
 return {g,pilot,bone,actor,tape:new Take()}
}
test('Late wing extension records motion without backfilling hundreds of unchanged scale and visibility keys',()=>{
 const {g,tape,bone}=specimen()
 // First movement lands on slot zero after the ring has wrapped.
 for(let n=0;n<670;n++){
   g.t=n/60
   if(n>=657){bone.position.x=.02*(n-656);bone.rotation.z=.12*(n-656)}
   if(n>=661)bone.scale.y=.61
   if(n>=664)bone.visible=false
   tape.record(g)
 }
 const player=tape.actors.get('a')
 const wing=player.body.find(k=>k.o===bone)
 const at=frame=>{
   const live=bone.position.x
   player.apply(tape.locate((frame-tape.first)/60))
   near(bone.position.x,Math.max(0,frame-656)*.02)
   near(bone.quaternion.z,Math.sin(.06*Math.max(0,frame-656)))
   near(bone.scale.y,frame<=660?1:frame>=661?.61:1-.39*(frame-660))
   assert.equal(bone.visible,frame<663.5)
   player.restore()
   near(bone.position.x,live)
   assert.ok(!bone.visible)
 }
 for(const i of [652.2,656.33,657,658,660.39,661.6,663.41,663.65,668.9])at(i)
 const buffers=Object.values(wing).filter(x=>ArrayBuffer.isView(x)&&x.length>40)
 assert.ok(buffers.length>=2,'Rigid pose should not force storage of all scale keys')
 // A slot that precedes the first movement but is inside the
 // recording window is read from the initial pose, not prefilled.
 for(const a of buffers)assert.ok(a.slice(-12).every(x=>x===0))
})

test('Replay interpolates joints over a wrap and returns body, visibility, uniforms and toe curls to their live values',()=>{
 const {g,tape,pilot,bone,actor}=specimen()
 actor.obj.visible=false
 bone.rotation.y=3.1;g.flight.heading=3.1
 tape.record(g)
 g.t=.1;g.flight.heading=-3.1
 bone.rotation.y=-3.1;bone.scale.y=1.5
 actor.obj.position.x=1;bone.morphTargetInfluences[0]=1
 actor.windFeathers.wind.value.z=.68
 tape.record(g)
 const a=tape.actors.get('a'),frame=tape.locate(.05)
 const p=a.apply(frame)
 near(p.x,.5);near(p.yaw,Math.PI)
 assert.ok(actor.obj.visible)
 near(actor.obj.position.x,.5);near(bone.scale.y,1.25)
 near(Math.abs(bone.quaternion.y),1,.001)
 near(bone.morphTargetInfluences[0],.5)
 near(actor.windFeathers.wind.value.z,.34)
 a.restore()
 near(bone.scale.y,1.5)
 near(actor.obj.position.x,1)
 assert.equal(actor.obj.visible,false)
 near(bone.morphTargetInfluences[0],1)
 near(actor.windFeathers.wind.value.z,.68)
})
test('Tape remains bounded, breaks rather than gliding through a teleport, and releases absent pilots',()=>{
 const {g,tape,actor}=specimen()
 for(let n=0;n<2000;n++){
  actor.obj.position.z=g.t=n/60
  tape.record(g)
 }
 near(tape.duration,10,.052)
 const a=tape.actors.get('a')
 near(a.apply(tape.locate(2)).z,g.t-tape.duration+2)
 a.restore()
 actor.obj.position.z=95;g.t+=.1;tape.record(g)
 near(a.apply(tape.locate(tape.duration-.054)).z,g.t-.1)
 a.restore()
 assert.ok(tape.slice(g.id).at(-1).cut)
 g.players.clear();g.t+=.1;tape.record(g)
 assert.equal(tape.actors.size,0)
 tape.clear();assert.equal(tape.duration,0)
})

test('The blink, fixation and free feather edge of both wings are replayed at the recorded time',()=>{
 const {g,tape,actor}=specimen()
 const u=()=>({value:new Vector4(0,0,0,0)})
 actor.eyes=[{gaze:u(),veil:u()},{gaze:u(),veil:u()}]
 actor.wings=[{web:u()},{web:u()}]
 const vectors=actor.eyes.flatMap(e=>[e.gaze,e.veil]).concat(actor.wings.map(w=>w.web)).map(q=>q.value)
 tape.record(g)
 g.t=.1
 for(const [j,v]of vectors.entries())v.set(.32+j,-.18,.81,.04)
 tape.record(g)
 const pilot=tape.actors.get('a')
 pilot.apply(tape.locate(.025))
 for(const [j,v]of vectors.entries()){
  near(v.x,.08+.25*j);near(v.y,-.045);near(v.z,.2025);near(v.w,.01)
 }
 pilot.restore()
 for(const [j,v]of vectors.entries()){near(v.x,.32+j);near(v.y,-.18);near(v.z,.81);near(v.w,.04)}
})
