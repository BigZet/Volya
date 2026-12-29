const test=require('node:test'),assert=require('node:assert/strict')
const {sourceFrame,FormationClock}=require('../src/formationClock.js')
const {samplePath,remember}=require('../src/remote.js')
const {Vector3}=require('three')
const TAU=Math.PI*2
test('Shared time does not jump under jitter, a long pong, or application state updates',()=>{
 let time=new FormationClock(),prev=0
 time.receive(10,8750)
 for(let i=1;i<950;i++){
   let t=10+16*i
   const late=i%4===0
   if(i%33===0)time.receive(t,t+8740,late?960:58)
   if(i%5===0)time.receive(t,t+8740-(i%10)*17)
   let r=time.read(t)
   if(prev)assert.ok(r-prev>=15.5&&r-prev<=16.5)
   prev=r
 }
 assert.ok(Math.abs((prev-10-949*16)-8769)<1)
})
test('Source timestamp smooths upstream jitter, never goes into the future and resets when a page restarts',()=>{
 let p={},last,delta=[]
 for(let i=0;i<80;i++){
   const source=i*40,delay=[23,51,36,26,32,55][i%6]
   const stamp=sourceFrame(p,source,source+76021+delay,1)
   if(last)delta.push(stamp-last)
   assert.ok(stamp<=source+76021+delay)
   last=stamp
 }
 assert.ok(delta.every(x=>Math.abs(x-40)<3))
 assert.equal(sourceFrame(p,0,81077,1),81077)
 assert.equal(sourceFrame(p,9,81167,2),81167)
 assert.equal(sourceFrame(p,Infinity,81277,2),81277)
 assert.equal(sourceFrame(p,undefined,81303,2),81303)
})
test('Remote primary feathers can advance a full beat between packets and a missed packet cannot rewind them',()=>{
 const p={goal:new Vector3(),turn:0,tilt:0,flags:1,motion:{rate:35,phase:.2}}
 remember(p,1110,1110,2110,1)
 p.motion.phase=(.2+.22*35)%TAU;p.goal.x=2.2
 remember(p,1330,1330,2330,1)
 const out=new Vector3()
 samplePath(out,p,2301)
 assert.ok(Math.abs(p.onScreen.phase-4.05)<.001,p.onScreen.phase)
 let last=0,phase=0
 for(let t=2310;t<2541;t+=5){
   assert.ok(samplePath(out,p,t))
   const next=p.onScreen.phase
   if(last){
    assert.ok(out.x>=last-.001)
    assert.ok(Math.atan2(Math.sin(next-phase),Math.cos(next-phase))>=-.001)
   }
   phase=next;last=out.x
 }
 assert.ok(last<2.66)
})
test('A perched bird with a raised foot stays put when a network frame is late',()=>{
 let p={goal:new Vector3(0,1.9,0),flags:1}
 remember(p,1001,1000,2001,1)
 p.goal.set(.57,1.3,0);p.flags=32;p.motion={rate:0,phase:0}
 remember(p,1051,1050,2051,1)
 let out=new Vector3()
 assert.ok(samplePath(out,p,2186))
 assert.deepEqual(out.toArray(),[.57,1.3,0])
})
test('Adaptive delay remains bounded, smooth and monotone over reordered arrival times',()=>{
 const p={goal:new Vector3(),flags:1,motion:{rate:31,phase:0}},out=new Vector3()
 let clock=1400,next=1000,seq=0,last=0,peak=0,latency=0,frames=0
 for(let frame=0;frame<1450;frame++){
   const now=1400+frame*1000/120
   while(clock<=now){
    p.goal.x=(next-1000)*.009;p.motion.phase=(next*.031)%TAU
    remember(p,next,next,clock,1)
    if(seq%19===8)next+=100
    else next+=50
    seq++
    const lag=seq<50?0:seq<145?[4,13,39,99,51,18,3][seq%7]:0
    clock=Math.max(clock+.22,next+400+lag)
   }
   if(!samplePath(out,p,now))continue
   if(last){
    const speed=(out.x-last)*120
    assert.ok(speed>=-.00001,'rewind '+speed)
    peak=Math.max(peak,speed)
   }
   if(frame>80){latency+=now-1400-out.x/.009;frames++}
   last=out.x
 }
 assert.ok(peak<17.5,peak)
 assert.ok(latency/frames<141)
 assert.ok(p.path.held<94)
})
