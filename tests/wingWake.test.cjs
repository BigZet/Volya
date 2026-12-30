const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:`
 export {wakeFrom,flowAt} from '../src/current'
 export {Flight} from '../src/flight'
 export {Pilot} from '../src/flightLabMotion'
 export {TunnelTracers} from '../src/tunnelTracers'
 export {aimWing,readLeader} from '../src/wingLine'
 export {wingFlow} from '../src/wingDynamics'
 export {initial} from '../src/shared'
`},bundle:true,platform:'node',write:false}).outputFiles[0].text
const box={}
Function('module','exports',js)(box,{})
const {Flight,initial,flowAt,wingFlow,wakeFrom,Pilot,aimWing,readLeader,TunnelTracers}=box.exports
const near=(x,y,n=1e-5)=>assert.ok(Math.abs(x-y)<n,x+' differs from '+y)

function scene(b=0,b0=0,x=0){
 const s=initial();s.open=true;s.zone=1
 const f=new Flight({terrain:()=>0,limits:[-500,0,-500,500,200,500],boxes:[],perches:[]},
    s,[x,38,0],b,[0,0],()=>{})
 f.v.z=-12;f.speed=f.cruise=f.airSpeed=12;f.glide=1;f.thermals=[]
 f.drive.span=f.drive.gliding=1
 const lead={goal:{x:0,y:38,z:-2.4},id:'lead',name:'A',flags:1,turn:0,bird:b0,
  motion:{flags:1,span:1,load:1,cruise:1,groundSpeed:12,gliding:1,turn:0}}
 function step(t=1,hz=120){
   for(let i=0;i<Math.round(hz*t);i++){
     wakeFrom(f,lead,2.4,1/hz)
     flowAt(f,1/hz,s)
     wingFlow(f,1/hz,s)
   }
   return f
 }
 return {lead,f,step,s}
}

test('A ribbon of descending air and two rising edges act on individual strips even in still air',()=>{
 const mid=scene().step(),left=scene(0,0,-.85).step(),right=scene(0,0,.85).step()
 assert.ok(mid.wind.y<-.17,'No downwash in calm air '+mid.wind.y)
 near(mid.wake.turn,0)
 assert.ok(left.wind.y>.04&&right.wind.y>.04,'Upwash '+left.wind.y)
 near(left.wind.y,right.wind.y)
 assert.ok(Math.abs(left.wings.starboard.gradient)>.023,'No gradient under the wing')
 near(left.wings.starboard.gradient,right.wings.port.gradient)
 near(left.wings.port.up,right.wings.starboard.up)
 assert.ok(left.wake.through>mid.wake.through+.25)
 assert.equal(left.yaw,0)
})
test('Wake strength reflects weight and airspeed, the tip spacing reflects the leading species',()=>{
 const macaw=scene(2).step(),love=scene(2,2).step()
 const quick=scene(2)
 quick.lead.motion.groundSpeed=21;quick.lead.motion.cruise=1.74
 const fast=quick.step()
 assert.ok(macaw.wake.dip<love.wake.dip-.048)
 assert.ok(fast.wake.dip>macaw.wake.dip+.061)
 assert.ok(scene(2,0,.36).step().wake.dip<-.046)
 assert.ok(scene(2,2,.36).step().wake.dip>.002)
})
test('A stroke reaches a follower when it crosses the place of emission, not on the newest network packet',()=>{
 const sample=(old,now)=>{
   const {lead,step}=scene()
   lead.motion.strokeForce=now
   lead.path={points:Array.from({length:7},(_,i)=>({
     x:0,y:38,z:1.2-.60*i,s:i*50,pose:{...lead.motion,strokeForce:i===2?old:now}
   }))}
   return step().wake.dip
 }
 near(sample(.6,0),sample(.6,1))
 assert.ok(sample(1.2,0)<sample(0,0)-.083)
})
test('Bank tilts the two cores in opposite directions and the transverse velocity reverses across the wake',()=>{
 const sample=(x,h,bank=0)=>{
   const {lead,step}=scene(2,0,x)
   lead.goal.y-=h;lead.motion.bank=bank
   return step()
 }
 const up=sample(.516,.31),down=sample(.516,-.31)
 assert.ok(up.wind.x*down.wind.x<-.001,'Missing return flow')
 const tilt=sample(.61,.24,.52),reverse=sample(-.61,.24,-.52)
 near(tilt.wake.dip,reverse.wake.dip)
 assert.ok(Math.abs(tilt.wake.dip-sample(-.61,.24,.52).wake.dip)>.02)
})
test('Formation assist rewards the rising flank. The sinking centre no longer supplies free power',()=>{
 function beat(x){
   const {lead,step,s}=scene(0,0,x)
   const f=step()
   f.formation(1/60,new Map([['lead',lead]]),'follower')
   f.energy=.56
   f.flap()
   f.stepPhysics(1/120,{forward:1,up:true},s)
   return f.strokeCost
 }
 const centre=beat(0),edge=beat(.87)
 assert.ok(edge>0&&centre>edge*1.07,'Paid for beat: '+[centre,edge])
})

test('K places the inboard hand in the rising flank for both species, in both directions',()=>{
 for(const b of [0,2])for(const leader of [0,2])for(const sign of [-1,1]){
   const {f,lead}=scene(b,leader)
   const q=readLeader(null,0,38,-2.4,0,0,0)
   const keys={assist:2,up:0}
   aimWing(q,f,sign,0,1/60,keys,leader)
   assert.equal(keys.up,0)
   assert.ok(q.side*sign>0)
   f.p.x=q.side
   f.p.z=lead.goal.z+q.back
   for(let i=0;i<120;i++)wakeFrom(f,lead,q.back,1/120)
   assert.ok(f.wake.dip>.038,'Missing upwash '+[b,leader,q.side,q.back,f.wake.dip])
   aimWing(q,f,-sign,0,1/60,keys,leader)
   assert.ok(q.side*sign>0,'Reversed in a single frame')
 }
})

test('The empty wind tunnel can reproduce both the broad macaw wake and the much narrower lovebird wake',()=>{
 function field(index,x=0){
   const t=new Pilot(0,index,100,3),f=t.flight
   const out={x:0,y:0,z:0}
   const probe={x:f.p.x+x,y:f.p.y+f.height*.605,z:f.p.z}
   f.world.airAt(probe,f.airTime,t.s,out)
   return out.y
 }
 const big=field(10),small=field(11)
 assert.ok(big<-.15&&small<-.1,'The middle sinks '+[big,small])
 assert.ok(field(10,.33)<-.06&&field(11,.33)>.01)
 near(field(11,.4),field(11,-.4))
 const pf=new Pilot(2,10,100,3)
 pf.prime()
 for(let n=0;n<40;n++)pf.step()
 assert.ok(pf.latest.wind.y<-.062)
 pf.weather(1,100)
 for(let n=0;n<80;n++)pf.step()
 near(pf.latest.wind.y,0,.001)
})

test('Crossing a trailing vortex in a turn changes local headwind over the inner hand',()=>{
 function flight(yaw){
   const {f,lead,step}=scene(0,0,.49)
   f.heading=yaw
   lead.goal.y-=.162
   const {wings:{port,starboard},wake}=step()
   near(port.head,-starboard.head)
   return {port,starboard,wake}
 }
 const straight=flight(0),inward=flight(.57),outward=flight(-.57)
 near(straight.port.head,0)
 assert.ok(Math.abs(inward.port.head)>.004,'No along-axis component at the hand')
 // port.head has the common mode subtracted. Check the actual
 // section velocities before that subtraction. The fore/aft position
 // of the wing also shifts its tip sideways when yaw changes.
 for(let j=0;j<3;j++){
   near(straight.port.strips[j].head,0)
   const a=inward.port.strips[j].head,b=outward.port.strips[j].head
   assert.ok(a<-.01&&b>.01,'Wrong return flow at '+[j,a,b])
 }
})

test('The tunnel jet is visible off axis and tracers rise only in the actual air column',()=>{
 const t=new Pilot(0,8,100,3),f=t.flight
 const flow=f.world.airAt
 assert.ok(flow.jet,'An off-axis nozzle should not disappear when the body is in still air')
 const points=new Float32Array([0,5,0,-6,5,0,6,5,0])
 const out=new Float32Array(2*points.length)
 const dye=new TunnelTracers({w:16,h:12},points,out)
 // Window centred at zero 0.873 s after the start.
 f.airTime=t.s.start+10873
 dye.step(f)
 near(out[3],0)
 assert.ok(out[4]-out[1]>.11,'The centreline should have positive vertical velocity')
 near(out[7],out[10])
 near(out[13],out[16])
 f.airTime+=12
 dye.step(f)
 assert.ok(out[4]>5.039&&out[4]<5.043)
 near(out[10],5)
 const held=out.slice()
 dye.step(f)
 assert.deepEqual(out,held)
 f.airTime+=760
 dye.step(f)
 near(out[4],out[1])
 assert.ok(out[16]-out[13]>.023,'The rising plume should now be on the other side')
})
test('Wake tracers advect even at a wrapped fractional Z and return to the same seed after a take',()=>{
 const t=new Pilot(0,10,100,3),f=t.flight
 const out=new Float32Array(6)
 const dye=new TunnelTracers({w:16,h:12},new Float32Array([-5.91,2.411,.18631]),out)
 f.airTime=514001
 dye.step(f)
 const initial=out.slice()
 const speed=()=>{const r={};f.world.airAt({x:out[3],y:out[4],z:out[5]},0,null,r);return Math.hypot(r.x,r.y)}
 assert.ok(speed()>.002)
 for(let i=0;i<8;i++){f.airTime+=8;dye.step(f)}
 const shift=Math.hypot(out[3]-initial[3],out[4]-initial[4])
 assert.ok(shift>.044*speed(),'The float32 position reset at the tunnel seam')
 f.airTime=514001
 dye.step(f)
 assert.deepEqual(out,initial)
})

test('The age of the same shed vortex includes the fraction of a packet still in transit',()=>{
 function delayed(ms){
   const {f,lead}=scene(2,2,.41)
   lead.goal.z=12*(ms*.001-.075)
   lead.path={points:Array.from({length:6},(_,i)=>({
     x:0,y:38,z:lead.goal.z+.6*(5-i),s:81000-50*(5-i),pose:{...lead.motion}
   }))}
   const team=new Map([['lead',lead]])
   for(let j=0;j<90;j++)f.formation(1/120,team,'self',81000+ms)
   return f.wake
 }
 const just=delayed(0)
 for(let hold of [10,33,50,62]){
   const w=delayed(hold)
   assert.ok(w.active,'The newest visible sample is still close '+hold)
   near(w.pair.core,just.pair.core)
   near(w.dip,just.dip)
   near(w.through,just.through)
 }
 assert.ok(just.dip>.02)
})
test('A stalled network peer cannot keep supplying free lift at a fixed point',()=>{
 const {f,lead}=scene(0,0,.865)
 lead.path={points:[{x:0,y:38,z:-2.4,s:37000,pose:lead.motion}]}
 const team=new Map([['lead',lead]])
 f.formation(1/60,team,'self',37042)
 assert.ok(f.wake.active)
 for(let n=0;n<120;n++)f.formation(1/60,team,'self',37420+n*1000/60)
 assert.ok(!f.wake.active&&f.wake.through<.0001)
})
test('A follower feels the same between-packet power pulse as the visible flight feathers',()=>{
 const {f,lead}=scene(2,2,.41)
 lead.goal.z=-.30
 lead.path={points:[.287,.582].map((t,i)=>({
   x:0,y:38,z:.3-.6*i,s:81000+50*i,pose:{...lead.motion,
     phase:t*2*Math.PI,rate:.295*2*Math.PI/.05,landingTime:2,power:1,strokeForce:.14,recoil:0,gliding:0}
 }))}
 f.formation(1/60,new Map([['lead',lead]]),'self',81082)
 const h=f.wake.history
 assert.ok(h.sample?.strokeForce>.55,'Missing peak of downstroke '+h.sample?.strokeForce)
})

test('The wake survives headwind on a slow ground track, but not hovering, hard braking or a following gust',()=>{
 const {lead,f}=scene(0,2,.56)
 const team=new Map([['lead',lead]])
 f.v.z=-4.8;f.speed=4.8;f.airSpeed=8.87
 lead.goal.z=-.823
 Object.assign(lead.motion,{cruise:.414,groundSpeed:5.3,windHead:4.15})
 function active(){
   f.formation(1/120,team,'self')
   return f.wake.active
 }
 assert.equal(active(),true)
 assert.equal(f.wake.leaderId,'lead')
 lead.motion.windHead=-1.24
 assert.equal(active(),false)
 assert.equal(f.wake.leaderId,null)
 lead.motion.windHead=4.15
 f.brake=.8
 assert.equal(active(),false)
 f.brake=0;lead.motion.brake=.91
 assert.equal(active(),false)
 lead.motion.brake=0
 f.speed=1.1;f.v.z=-1.1
 assert.equal(active(),false)
 f.speed=9;f.v.z=-9;f.airSpeed=3.1
 assert.equal(active(),false)
 f.airSpeed=8.87
 assert.equal(active(),true)
})
