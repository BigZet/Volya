const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Group,Vector3,BufferGeometry,Float32BufferAttribute} from 'three'
 export {strideLength} from '../src/gait'
 export {legSkin} from '../src/hock'
 export {SkinnedMesh} from 'three'
 export {airfoil} from '../src/wings'
 export {detailLevel} from '../src/birdLod'
 export {bindScan} from '../src/rig'
 export {mandible} from '../src/mandible'
 export {InterleavedBuffer,InterleavedBufferAttribute,BufferAttribute,Mesh} from 'three'
 export {featherRig} from '../src/remiges'
 export {stroke} from '../src/stroke'
 export {hinge} from '../src/hinges'
 export {rectrices} from '../src/rectrices'
 export {steerTail} from '../src/tailRig'
 export {pose} from '../src/posture'
 export {gustAt} from '../src/airshed'
 export {eyeRig} from '../src/cockpit'
 export {chestRig,chestPose,breastWeights,shoulderTravel} from '../src/breast'
 export {exposure} from '../src/weatherPose'
 export {deepUnit,sideUnit} from '../src/footwork'
 export {billPoint} from '../src/care'
 export {remember} from '../src/disposition'
 export {tossAtBill} from '../src/nutPlay'
 export {neckPath,neckPose,neckWeights} from '../src/neck'
 export {clawSurface,articulatedFoot,clutch} from '../src/claws'
 export {follicles} from '../src/featherMotion'
 export {duetCue,duetStep} from '../src/duet'
`},platform:'node',bundle:true,write:false})
const m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Group,Vector3,BufferGeometry,Float32BufferAttribute,pose,neckPath,neckPose,neckWeights,
 clawSurface,articulatedFoot,clutch,follicles,duetCue,duetStep}=m.exports
function actor(b=0){
 const obj=new Group(),root=new Group()
 obj.add(root)
 return {b,obj,root,actions:{},glance:[0,0,0],target:[0,0,0],next:1e6,
  clock:0,open:0,phase:.514,air:0}
}
const close=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,`${a} vs ${b}`)

test('Head stabilization is bounded through a reverse turn, flap and landing',()=>{
 for(let b=0;b<6;b++){
  const a=actor(b),dt=1/60
  let previous
  for(let n=0;n<214;n++){
   const flying=n>=28&&n<158,reach=n<136?0:1
   const drive={perch:n>=158,supportRadius:.029,remote:n>=93,phase:n*.46,rate:24,
     look:n%26<13?1.12:-1.12,path:flying?(n<97?1.21:-.98):0,
     reach,brake:reach,impact:n===158?.79:0,span:n>=103&&n<114?.3:1}
   const p=pose(a,n*dt,dt,flying,n<20,false,drive.path,n%38<19?.87:-.91,n>91&&n<126?1:0,reach,drive)
   close(p.q.length(),1)
   if(previous)assert.ok(previous.angleTo(p.q)<=10.94*dt+.0001,'Broken neck transition')
   previous=p.q.clone()
   assert.ok(p.m.wings.every(w=>w.open>=0&&w.open<=1))
   if(n===127)assert.ok(p.m.legs.every(l=>l.tuck>.976))
   if(n===157)assert.ok(p.m.legs.every(l=>l.reach>.937&&l.tuck<.04))
   if(n===212)assert.ok(p.m.legs.every(l=>l.curl>.995))
  }
 }
})
test('Cervical frame weights and skin pose remain normalized',()=>{
 const trunk=new Group(),head=new Group()
 head.position.set(0,.327,-.1)
 const frames=neckPath(trunk,head)
 head.rotation.set(.72,.18,-.21)
 neckPose(frames,head,.614,.6)
 let before=0
 for(const f of frames){
   assert.ok(f.quaternion.angleTo(trunk.quaternion)>before)
   before=f.quaternion.angleTo(trunk.quaternion)
   assert.ok(f.scale.x>=1&&f.scale.z>=1)
 }
 for(let n=0;n<100;n++){
   const indices=[],weights=[]
   neckWeights(indices,weights,8,n/99,.81,.19,7)
   close(weights.reduce((u,v)=>u+v),1)
   assert.ok(indices.every(i=>i>=0&&i<13))
 }
})
test('Four opposing toes keep their segment length throughout release, support and tuck',()=>{
 const {geo,digits}=clawSurface()
 const m=articulatedFoot(new Group(),1,1)
 const {bones}=m.skeleton
 assert.equal(bones.length,15)
 assert.deepEqual(digits.map(d=>d.joints.length),[2,3,4,5])
 assert.deepEqual(digits.map(d=>d.direction),[1,-1,-1,1])
 const w=geo.attributes.skinWeight
 for(let i=0;i<w.count;i++)close(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i),1)
 for(const radius of [.004,.008,.013,.022,.041,.067,.112])
 for(const curl of [0,.16,.52,.84,1])for(const point of [0,1]){
  clutch(m,{curl,point,lift:point*.875},radius,.535)
  for(const d of digits)for(const j of d.joints){
    const b=bones[j.id]
    const tip=j.delta.clone().applyQuaternion(b.quaternion).add(b.position)
    close(b.quaternion.length(),1)
    if(j!==d.joints.at(-1)){
      const q=bones[j.id+1].position
      close(b.position.distanceToSquared(q),j.lengthSq,1e-8)
      close(tip.distanceTo(q),0)
    }else if(curl===1){
      const R=Math.max(d.radius,radius/.535)
      close(Math.hypot(tip.y+R,tip.z),R,1e-5)
    }
  }
 }
})
test('Each contour feather has an independent rigid hinge across the whole vane',()=>{
 const geo=new BufferGeometry(),pos=[],ns=[]
 for(const k of [0,1]){
   const cols=2+k
   for(let j=0;j<3+k;j++)for(let i=0;i<cols;i++){
      pos.push((i-(cols-1)/2)*.018,.14*k,.014*j)
      ns.push(0,1,0)
   }
 }
 geo.setAttribute('position',new Float32BufferAttribute(pos,3))
 geo.setAttribute('normal',new Float32BufferAttribute(ns,3))
 follicles(geo,.614,[6,12])
 const {shaftBase,shaftAxis,position}=geo.attributes
 for(const [first,last] of [[0,5],[6,17]]){
   const axis=new Vector3().fromBufferAttribute(shaftAxis,first)
   const root=new Vector3().fromBufferAttribute(shaftBase,first)
   const base=new Vector3().fromBufferAttribute(position,first)
   close(axis.length(),1,.00004)
   for(let i=first;i<=last;i++){
     close(axis.distanceTo(new Vector3().fromBufferAttribute(shaftAxis,i)),0)
     close(root.distanceTo(new Vector3().fromBufferAttribute(shaftBase,i)),0)
     close(shaftAxis.getW(first),shaftAxis.getW(i))
     const p=new Vector3().fromBufferAttribute(position,i)
     const length=p.distanceTo(base)
     const rotate=x=>x.clone().sub(root).applyAxisAngle(axis,.742).add(root)
     close(rotate(p).distanceTo(rotate(base)),length)
   }
 }
 assert.notEqual(shaftBase.getY(0),shaftBase.getY(6))
 assert.notEqual(shaftAxis.getW(0),shaftAxis.getW(6))
})
function pair(distance=.32,on=false){
 const p={id:'a',actor:actor(0)},q={id:'b',flags:on?32:0,actor:actor(2)}
 q.actor.obj.position.z=0;q.actor.obj.position.x=distance
 const g={id:p.id,t:7,flight:{p:new Vector3(),heading:0,seat:on},players:new Map([[p.id,p],[q.id,q]])}
 return {g,p,q}
}
test('A duet holds feet on the same rail and releases on movement without moving the player',()=>{
 const {g,p,q}=pair(.286,true)
 duetCue(g,{a:'heart',id:p.id})
 assert.ok(p.actor.duet&&q.actor.duet)
 g.t+=1.3;duetStep(g)
 for(const pl of [p,q]){
   const a=pl.actor
   pose(a,g.t,.016,false,false,false,0,0,0,0,{perch:true})
   assert.ok(a.duet.touch>.99)
   close(a.stepsRoot.position.z,0)
 }
 assert.ok(p.actor.stepsRoot.position.x>0)
 close(g.flight.p.length(),0)
 close(q.actor.obj.position.x,.286)
 q.flags=2;duetStep(g)
 g.t+=.25;duetStep(g)
 for(const pl of [p,q]){
   assert.equal(pl.actor.duet,null)
   close(pl.actor.stepsRoot.position.length(),0)
   close(pl.actor.stepsRoot.rotation.y,0)
 }
})
test('No duets across walls, in flight, between different supports or out of reach',()=>{
 for(const prevent of [
  ({q})=>{q.actor.obj.position.x=1.28},
  ({g})=>{g.flight.fly=true},
  ({q})=>{q.flags=32},
  ({g})=>{g.flight.drive={climb:.61}},
  ({q})=>{q.onScreen={climb:.73}},
  ({q})=>{q.actor.obj.position.y=.12},
  ({g})=>{g.flight.boxes=[[.13,-1,-1,.16,1,1]];g.flight.limits=[-3,-3,-3,3,3,3]}
 ]){
   const f=pair();prevent(f)
   duetCue(f.g,{a:'hug',id:'a',target:'b'})
   assert.ok(!f.p.actor.duet&&!f.q.actor.duet)
 }
})
test('Joining the dance extends the same beat and cleanup survives a species change',()=>{
 const {g,p,q}=pair()
 duetCue(g,{a:'dance',id:'a'})
 const start=p.actor.duet.pair.start,length=p.actor.duet.pair.length
 g.t+=1.241;duetStep(g)
 duetCue(g,{a:'dance',id:'b'})
 close(q.actor.duet.pair.start,start)
 close(p.actor.duet.beat,-q.actor.duet.beat)
 assert.ok(q.actor.duet.pair.length>length)
 q.actor=actor(3);duetStep(g)
 g.t+=.24;duetStep(g)
 assert.equal(p.actor.duet,null)
 assert.equal(g.duetPairs.size,0)
})


test('The planted foot stays fixed in the world and the partner clears it at all six paces',()=>{
 const height=[.612*.535,.25389*1.06,.201655*1.06,.292774*1.06,.33722*1.06,.362*.762]
 const dt=1/120
 for(let b=0;b<6;b++){
  const a=actor(b),speed=.42,length=m.exports.strideLength(b,speed)
  const d={perch:false,groundSpeed:speed,across:0,along:1,strideSpeed:2*Math.PI*speed/length}
  const pin=[null,null],events=[0,0]
  for(let n=0;n<200;n++){
    a.obj.position.z-=speed*dt
    d.stride=(d.strideSpeed*dt*n)%(2*Math.PI)
    const p=pose(a,n*dt,dt,false,true,false,0,0,0,0,d)
    assert.ok(p.m.legs.every(f=>Number.isFinite(f.z)&&f.lift>=0&&f.lift<=1))
    for(let i=0;i<2;i++){
      const leg=p.m.legs[i],contact=a.obj.position.z+leg.z*height[b]
      if(leg.pinned&&pin[i]!==null){close(contact,pin[i]);events[i]++}
      pin[i]=leg.pinned?contact:null
    }
  }
  assert.ok(events.every(n=>n>67))
 }
})

test('Bound, countermovement, release, brake and grip are distinct phases of one gesture',()=>{
 const dt=1/120
 for(let b=0;b<6;b++){
   const a=actor(b)
   let p
   const speed=2.8,length=m.exports.strideLength(b,speed),cycle=2*Math.PI*speed/length
   let apex=0,steps=0
   for(let n=0;n<124;n++){
    p=pose(a,n*dt,dt,false,true,true,0,0,0,0,{groundSpeed:speed,stride:cycle*n*dt,strideSpeed:cycle})
    apex=Math.max(apex,p.m.hop)
    if(p.m.hop>.09&&p.m.legs.every(leg=>leg.lift>.03))steps++
   }
   assert.ok(apex>.174&&steps>11)
   let before
   for(let n=0;n<66;n++){
    const launch=Math.max(0,n-52)/13
    p=pose(a,2+n*dt,dt,false,false,false,0,0,0,0,{launch,perch:true,supportRadius:.022})
    if(n===58)before=p.bob
   }
   assert.ok(before<-.042&&p.bob>0)
   assert.ok(p.m.wings.every(w=>w.open>.79))
   assert.ok(p.m.legs.every(l=>l.curl>.996))
   p=pose(a,3,dt,true,false,false,0,0,0,0,{push:1,landingTime:2})
   assert.ok(p.m.legs.every(l=>l.kick>.4))
   for(let n=0;n<90;n++)p=pose(a,3+n*dt,dt,true,false,false,0,0,0,0,{landingTime:2})
   assert.ok(p.m.legs.every(l=>l.tuck>.986))
   for(let n=0;n<30;n++){
    const eta=(29-n)*dt
    p=pose(a,4+n*dt,dt,true,false,false,0,0,.62,.9,{landingTime:eta,reach:Math.min(1,n/22)})
    if(n===21)assert.ok(p.m.legs.every(l=>l.point>.47&&l.tuck<.42))
   }
   assert.ok(p.m.legs.every(l=>l.point<.003))
   // The wrists keep the balancing sweep beyond the first footfall
   // and continue tucking until the shoulder slicks down at 0.46 s.
   let width=p.spread
   for(let n=0;n<62;n++){
    p=pose(a,5+n*dt,dt,false,false,false,0,0,0,0,{perch:true,supportRadius:.03,impact:n===0?.81:0})
    assert.ok(p.spread<=width+.001&&p.spread>width-.059)
    width=p.spread
    if(n===23)assert.ok(width>.351&&width<.649)
    if(n===0)assert.ok(p.m.legs.every(l=>l.curl<.042))
    if(n===11)assert.ok(p.m.legs.every(l=>l.curl>.945)&&p.spread>.711)
   }
   assert.ok(p.spread<.019)
 }
})

test('All scanned leg bindings stay convex across the ankle and toe seam',()=>{
 for(let n=0;n<100;n++){
   const ids=[],weights=[],u=n/99
   m.exports.legSkin(ids,weights,.064,.136*u,.035,1-u*u,.012*u,.013*u)
   close(weights.reduce((a,b)=>a+b),1)
   assert.ok(weights.every(w=>w>=-1e-10&&w<=1))
   assert.ok(ids.every(id=>id>=0&&id<17))
 }
})

test('22 rooted remiges follow a fixed-length elbow, wrist and hand through a complete loaded cycle',()=>{
 const {SkinnedMesh,airfoil,featherRig}=m.exports
 for(const sign of [-1,1]){
  const {geo,quills}=airfoil(sign)
  const {skinIndex:ids,skinWeight:mass,pennon:s}=geo.attributes
  assert.equal(quills.length,22)
  for(let n=0;n<s.count;n++){
   const j=s.getW(n)
   close(mass.getX(n)+mass.getY(n)+mass.getZ(n)+mass.getW(n),1)
   if(j<0||j>=22)continue
   assert.equal(ids.getX(n),5+j)
   assert.equal(ids.getY(n),27+j)
   if(j<8){assert.equal(ids.getZ(n),53+j);assert.equal(mass.getW(n),0)}
   else assert.equal(mass.getZ(n)+mass.getW(n),0)
  }
  const rig=featherRig(new SkinnedMesh(geo),sign,quills)
  const last=[],initial=[]
  const start=[0,.228,.416,.634]
  for(let n=0;n<=120;n++){
    rig.update(n/120*Math.PI*2,1,1,.083,0,0,0,{})
    const joints=rig.arm
    for(let i=1;i<4;i++)close(joints[i].position.distanceTo(joints[i-1].position),start[i]-start[i-1])
    for(const [i,p] of rig.data.entries()){
      close(p.base.position.distanceTo(p.tip.position),p.hinge.distanceTo(p.root))
      close(p.tip.quaternion.length(),1)
      if(i<8){
        close(p.finger.position.distanceTo(p.tip.position),p.pin.distanceTo(p.hinge))
        close(p.finger.quaternion.length(),1)
      }
      if(!n)initial[i]=p.tip.quaternion.clone()
      else assert.ok(p.tip.quaternion.angleTo(last[i])<.182)
      if(n===120)close(p.tip.quaternion.angleTo(initial[i]),0,.0001)
      last[i]=p.tip.quaternion.clone()
    }
  }
  rig.skeleton.dispose()
 }
})
test('The leading arm lifts before the hand, while a roll closes only the inside hand',()=>{
 const {stroke}=m.exports
 const sample=(t,side,opts={})=>stroke({},t*Math.PI*2,1,1,0,0,0,side,opts)
 const up=sample(.154,1),down=sample(.638,1),back=sample(.864,1)
 assert.ok(up.hand>.942&&down.hand<-.754)
 assert.ok(back.ulna>.626&&back.hand<-.491)
 for(const spin of [-1,1]){
   const inside=sample(.3,-spin,{barrel:spin}),outside=sample(.3,spin,{barrel:spin})
   assert.ok(inside.fold>outside.fold+.38)
   assert.ok(inside.handYaw>outside.handYaw+.57)
 }
})

test('Near-wall folding is local to the constrained side and clears smoothly even with no room channels',()=>{
 const dt=1/120
 for(let b=0;b<6;b++){
  for(const key of ['leftRoom','rightRoom']){
   const confined=+(key==='rightRoom')
   const a=actor(b)
   let p
   const frame=(n,signal)=>pose(a,n*dt,dt,true,false,false,0,0,.7,0,{phase:n*.15,span:1,...signal})
   for(let n=0;n<56;n++)p=frame(n)
   const {wings}=p.m
   assert.ok(wings.every(w=>w.open>.998&&w.room===1))
   let before=wings[confined].open
   for(let n=56;n<116;n++){
     const room=Math.max(.204,1-.022*(n-56))
     frame(n,{[key]:room})
     const w=wings[confined]
     assert.ok(w.open<=before+.00001&&w.open>=0)
     close(wings[1-confined].open,1,.00011)
     before=w.open
   }
   assert.ok(before<.245)
   for(let n=116;n<193;n++){
     frame(n,n<121?{[key]:NaN}:undefined)
     const w=wings[confined]
     assert.ok(w.open>=before-.00001&&w.open<=1)
     assert.ok(w.open-before<.173)
     before=w.open
   }
   close(before,1,.00011)
  }
 }
})

test('The bill and both feet hold independent points on the ladder through a climbing cycle',()=>{
 const smooth=(x,lo,hi)=>{let r=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return r*r*(3-2*r)}
 for(let b=0;b<6;b++){
  const step=[.124,.094,.078,.106,.114,.098][b]
  const gap=[.095,.086,.086,.086,.086,.102][b]
  for(const [x,y] of [[0,1],[0,-1],[.59,0],[-.295,Math.sqrt(.75)]]){
   const a=actor(b),dt=1/120
   const locked=[null,null]
   let bill
   a.obj.rotation.y=Math.PI
   let release=[0,0]
   for(let n=0;n<=100;n++){
    const u=n/100
    const carry=.789*smooth(u,.23,.571)+.211*smooth(u,.45,.79)
    a.obj.position.set(-.361-x*step*carry,1.71+y*step*carry,3.87-gap)
    const p=pose(a,n*dt,dt,false,false,false,0,0,0,0,
      {perch:false,climb:1,grabX:x,grabY:y,grabPhase:u,gripDistance:gap})
    const s=p.m.cling
    if(n>=24&&n<=57){
     close(s.lock,1)
     const grip=a.obj.localToWorld(s.target.clone())
     if(!bill)bill=grip
     close(grip.distanceTo(bill),0)
     close(grip.z,3.874-.0022)
     close((grip.x+.361)/.047,Math.round((grip.x+.361)/.047))
    }
    for(const [i,pad] of s.pads.entries()){
     if(pad.loose>.999){release[i]++;assert.ok(p.m.legs[i].curl<.108)}
     const pin=a.obj.localToWorld(pad.p.clone())
     if(pad.high<1e-6){
      if(locked[i])close(locked[i].distanceTo(pin),0)
      locked[i]=pin
      close(pin.z,3.874-.0032)
     }else locked[i]=null
    }
   }
   assert.ok(release.every(v=>v>9))
  }
 }
})
test('A requested nap includes the yawn, one-foot rest and clean release on movement',()=>{
 const dt=1/60
 for(let b=0;b<6;b++){
   const a=actor(b)
   a.actions.rest=0
   let p
   for(let i=0;i<423;i++){
     p=pose(a,i*dt,dt,false,false,false,0,0,0,0,{perch:true})
     const m=p.m
     if(i===33)assert.ok(m.yawn>.86)
     if(i===146){
       assert.ok(m.nap>.96&&m.doze>.94&&Math.abs(m.tuck)>.97)
       assert.equal(m.legs.filter(l=>l.rest>.95).length,1)
       assert.equal(m.legs.filter(l=>l.curl>.9).length,2)
     }
     close(p.q.length(),1)
   }
   assert.ok(!a.snooze&&p.m.nap<.012&&p.m.doze<.012)
   a.actions.rest=8
   pose(a,9.43,dt,false,false,false,0,0,0,0,{perch:true})
   assert.ok(a.snooze)
   pose(a,9.44,dt,true,false,false,0,0,0,0,{})
   pose(a,9.71,dt,false,false,false,0,0,0,0,{perch:true})
   assert.equal(a.snooze,null)
 }
})
test('Bathing does not accumulate coat inflation at high frame rates and the wet plumage dries',()=>{
 for(const hz of [30,60,120]){
   const a=actor(1),dt=1/hz
   a.actions.bathe=0
   let p,immersed=0,shake=0
   for(let n=0;n<4*hz;n++){
     p=pose(a,n*dt,dt,false,false,false,0,0,0,0,{perch:false})
     if(p.care.plunge>.78)immersed++
     if(Math.abs(p.care.shake)>.72)shake++
     assert.ok(p.m.puff<=1.06)
   }
   assert.ok(immersed>0&&shake>0)
   assert.ok(!a.care&&p.care.wet>.8)
   p=pose(a,21,dt,false,false,false,0,0,0,0,{perch:false})
   close(p.care.wet,0)
 }
})
test('Alarm orients the skull, braces on the rail and gives the wings back to flight',()=>{
 for(let b=0;b<6;b++){
   const a=actor(b)
   m.exports.remember(a,'startle',.35,-.84)
   let p
   for(let n=0;n<56;n++){
     p=pose(a,n/60,1/60,false,false,false,0,0,0,0,{perch:true})
     if(n===6)close(p.mood.focus,0)
     if(n===32)assert.ok(p.mood.flare>.8&&p.m.wings.every(w=>w.raise>.27))
     if(n===45){
       assert.ok(p.mood.yaw<-.77)
       assert.ok(new Vector3(0,0,-1).applyQuaternion(p.q).x>.6)
       close(p.m.hop,0)
     }
   }
   for(let n=56;n<70;n++)p=pose(a,n/60,1/60,true,false,false,0,0,0,0,{phase:n*.314})
   assert.ok(p.mood.focus<.004)
   p=pose(a,1.24,1/60,false,false,false,0,0,0,0,{perch:true})
   close(p.mood.focus,0)
   m.exports.remember(a,'startle',1.25,2.117)
   p=pose(a,1.47,1/60,false,false,false,0,0,0,0,{perch:true})
   assert.ok(p.mood.yaw>1&&p.mood.yaw<1.3)
 }
})
test('Two free trajectories meet the moving bill, then a grasp and clean cancellation',()=>{
 for(let b=0;b<6;b++){
   const a=actor(b)
   a.head=new Group()
   a.profile={foot:644}
   a.obj.position.set(.66,.21,-.831)
   a.obj.rotation.y=1.18
   a.root.add(a.head)
   a.root.scale.setScalar(b===0?.535:b===5?.78:.0004)
   const {remember,billPoint,tossAtBill}=m.exports
   remember(a,'juggle',0)
   for(const time of [.439,.749,.969,1.19,1.452,1.701,1.953,2.541,2.712,3.54]){
     pose(a,time,.026,false,false,false,0,0,0,0,{perch:true})
     a.head.position.x=.056*Math.sin(time*8)
     tossAtBill(a)
     if(time<2.1){
       const marker=a.obj.worldToLocal(billPoint(a,undefined,a.nut.r*.719))
       const nut=a.nutProp.shell.position
       if(a.nut.time>.499){
         const duration=a.nut.arc===1?.44:.498
         close(nut.y-marker.y,9.81*duration*duration/8)
       }else close(nut.distanceTo(marker),0)
     }
     if(time===2.541)assert.equal(a.pose.m.legs.some(l=>l.hold>.95),b!==2&&b!==5)
     if(time===2.712)assert.equal(a.nutProp.core.visible,b!==5)
   }
   assert.ok(!a.nut&&!a.nutProp.root.visible)
   remember(a,'juggle',4)
   pose(a,4.52,.026,false,false,false,0,0,0,0,{perch:true})
   tossAtBill(a)
   assert.ok(a.nut&&a.nutProp.root.visible)
   pose(a,4.56,.026,true,false,false,0,0,0,0,{})
   pose(a,5.12,.026,false,false,false,0,0,0,0,{perch:true})
   assert.ok(!a.nut&&!a.nutProp.root.visible)
 }
})
test('Three grooming strokes switch shoulders with a bounded neck and one free foot',()=>{
 const dt=1/60
 for(let b=0;b<6;b++){
   const a=actor(b)
   a.actions.preen=0
   let previous,closed=0,last=false
   for(let frame=0;frame<158;frame++){
     const p=pose(a,frame*dt,dt,false,false,false,0,0,0,0,{perch:true})
     const full=p.preen>.9&&p.nibble>.78
     if(full&&!last)closed++
     if(previous)assert.ok(previous.angleTo(p.q)<8.61*dt+.0001)
     previous=p.q.clone()
     last=full
     if(frame===60){
       assert.equal(a.brush.side,-1)
       assert.equal(p.m.wings[0].brush,1)
       assert.equal(p.m.wings[1].brush,0)
       assert.ok(a.brush.shift.length()<.119)
     }
   }
   assert.equal(closed,3)
   a.actions.preen=2.65
   pose(a,3.32,dt,false,false,false,0,0,0,0,{perch:true})
   assert.equal(a.brush.side,1)
   if(b===5)continue
   a.actions.scratch=6
   for(let n=0;n<124;n++){
     const p=pose(a,6+n*dt,dt,false,false,false,0,0,0,0,{perch:true})
     if(n===51){
       assert.equal(p.m.legs.filter(l=>l.hold>.96).length,1)
       assert.equal(p.m.legs.filter(l=>l.curl>.9).length,1)
       assert.ok(a.scratch.blink>.61)
     }
   }
   assert.ok(!a.scratch)
 }
})

test('An inverted step retains one locked contact while the other clears the ceiling',()=>{
 const {deepUnit,sideUnit}=m.exports
 for(let b=0;b<6;b++)for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const a=actor(b)
   const f={perch:true,supportRadius:.005,invert:1,grabX:x,grabY:y}
   const side=[.093,.078,.073,.085,.093,.083][b]*x
   const forward=.076*y
   let separated=0
   for(let n=0;n<=120;n++){
     const u=f.grabPhase=n/120
     const k=Math.max(0,Math.min(1,(u-.21)/.53))
     const shift=k*k*(3-2*k)
     const p=pose(a,1+u*.42,.42/120,false,true,false,0,0,0,0,f)
     const legs=p.m.legs
     assert.ok(legs.some(l=>l.curl>.99&&l.lift<1e-6))
     if(legs.some(l=>l.curl<.18))separated++
     for(const leg of legs)if(leg.lift<.000001){
       const dx=side*shift-leg.x*sideUnit[b]
       const dz=forward*shift-leg.z*deepUnit[b]
       assert.ok(Math.min(Math.hypot(dx,dz),Math.hypot(dx-side,dz-forward))<.0001)
     }
     close(p.spread,0)
   }
   assert.ok(separated>19)
 }
})

test('A feet-only jump releases, curls and recovers without an airborne wingbeat',()=>{
 for(let b=0;b<6;b++){
   const a=actor(b),dt=1/120
   let p
   for(let i=0;i<120;i++){
     const air=i>=13&&i<67
     const hopTime=i<13?0:air?(i-13)/54:-1
     p=pose(a,i*dt,dt,air,false,false,0,0,0,0,{hopTime,launch:i<13?i/13:0,push:air?1-hopTime:0})
     close(p.spread,0)
     close(p.air,0)
     if(i===40)assert.ok(p.m.legs.every(l=>l.curl>.72&&l.lift>.41))
     if(i===76)assert.ok(p.r.pressure>.51)
   }
   close(p.r.compression,0)
 }
})
test('Distant plumage reuses attributes and does not change the nearby bird or its pose',()=>{
 const {detailLevel,airfoil,SkinnedMesh}=m.exports
 const {geo}=airfoil(1)
 const a=actor(),b=actor()
 const wing=new SkinnedMesh(geo),other=new SkinnedMesh(geo)
 a.obj.add(wing);b.obj.add(other)
 let last=geo
 for(const n of [1,2,3]){
   detailLevel(a,n)
   const reduced=wing.geometry
   assert.equal(other.geometry,geo)
   assert.strictEqual(reduced.attributes.position,geo.attributes.position)
   assert.strictEqual(reduced.attributes.skinWeight,geo.attributes.skinWeight)
   assert.ok(reduced.index.count<last.index.count)
   assert.ok(reduced.index.array.every(i=>i<geo.attributes.position.count))
   last=reduced
 }
 detailLevel(b,3)
 assert.equal(other.geometry,last)
 detailLevel(a,0)
 assert.equal(wing.geometry,geo)
 assert.equal(other.geometry,last)
})

test('World-space bill sockets turn with the head, not the camera',()=>{
 for(let b=0;b<6;b++){
  const a=actor(b)
  a.head=new Group()
  a.obj.position.set(1,2,-3)
  a.obj.rotation.y=.432
  a.root.add(a.head)
  a.head.rotation.set(-.135,.646,.187)
  a.root.scale.setScalar(b===0?.535:b===5?.78:.0004)
  const p=new Vector3()
  assert.equal(m.exports.billPoint(a,p),p)
  const front=new Vector3(0,-.214,-1).transformDirection(a.head.matrixWorld)
  const large=m.exports.billPoint(a,undefined,.028)
  close(large.sub(p).distanceTo(front.multiplyScalar(.019)),0)
  a.obj.position.x+=4
  close(m.exports.billPoint(a).x,p.x+4)
 }
})

test('A pass opens the bill, loads the chest and releases without a second ground peck',()=>{
 const {remember}=m.exports
 for(let b=0;b<6;b++){
   const a=actor(b),dt=1/120
   const frame=i=>pose(a,i*dt,dt,false,false,false,.11,0,0,0,{perch:true})
   let p,peak=0,kick=0
   a.anticipate=1
   for(let i=0;i<48;i++)p=frame(i)
   assert.ok(p.load.gape>.437&&p.load.look>.978)
   a.anticipate=0;a.burden=1
   remember(a,'catch',48*dt)
   for(let i=48;i<114;i++){
     p=frame(i)
     peak=Math.max(peak,p.load.press)
   }
   assert.ok(peak>.98&&p.load.gape<.3&&p.load.gape>.18)
   assert.ok(p.m.wings.every(w=>w.weight>.99))
   a.toss=1
   for(let i=114;i<177;i++)p=frame(i)
   assert.ok(p.load.shift>.052&&p.load.reach<-.051)
   a.burden=0;a.toss=0
   remember(a,'throw',177*dt)
   for(let i=177;i<250;i++){
     p=frame(i)
     close(p.peck,0)
     close(p.q.length(),1)
     kick=Math.max(kick,p.load.push)
   }
   assert.ok(kick>.99)
   assert.equal(a.load,null)
   close(p.load.gape,0)
   assert.ok(p.m.wings.every(w=>w.weight===0))
 }
})

test('First contact and stopping steps transfer weight without dragging both feet home',()=>{
 const {strideLength,deepUnit}=m.exports
 for(let b=0;b<6;b++){
   const a=actor(b),dt=1/120
   const speed=.431,length=strideLength(b,speed),cycle=2*Math.PI*speed/length
   const previous=[null,null]
   let phase=0,steps=0
   for(let i=0;i<164;i++){
     const walk=i>=11&&i<122
     const direction=i>80?-1:1
     if(walk){phase+=cycle*dt;a.obj.position.z-=speed*direction*dt}
     const p=pose(a,i*dt,dt,false,walk,false,0,0,0,0,{
       stride:phase,along:direction,groundSpeed:walk?speed:0,strideSpeed:cycle
     })
     for(let j=0;j<2;j++){
       const leg=p.m.legs[j]
       const prior=previous[j],at=a.obj.position.z+leg.z*deepUnit[b]
       if(prior?.pinned&&leg.pinned)close(prior.at,at)
       if(i>122&&leg.lift>.03)steps++
       if(i>152){close(leg.lift,0);close(leg.z,0)}
       previous[j]={at,pinned:leg.pinned}
     }
   }
   assert.ok(steps>2)
 }
})

test('Wind is coherent in server time, honours each windsock and stays out of the flat when closed',()=>{
 const {gustAt}=m.exports
 const s={start:1624381730091,direction:[0,1,3]}
 const out=new Vector3()
 const p=new Vector3(.611,1.53,-4.13)
 assert.equal(gustAt(0,p,s.start,s,out),out)
 close(out.length(),0)
 s.window=true
 assert.ok(gustAt(0,p,s.start,s,out).z>.14)
 close(gustAt(0,p.set(0,1.6,3),s.start,s,out).length(),0)
 for(let i=0;i<580;i++){
   const now=s.start+i*94
   assert.ok(gustAt(1,p.set(1,3.8,2),now,s,out).length()<=2.80001)
   assert.ok(gustAt(1,p.set(23,39,12),now,s,out).length()<=5.30001)
   const common=gustAt(1,p,now,s)
   close(out.x,common.x);close(out.y,common.y);close(out.z,common.z)
   assert.ok(gustAt(1,p.set(-15,18,-3),now,s,out).z>0)
   assert.ok(gustAt(1,p.set(15,22,-24),now,s,out).x<0)
   assert.ok(gustAt(1,p.set(-7,27,-47),now,s,out).x>0)
 }
})
test('Wet plumage can shake out while standing but the gesture yields to the next takeoff',()=>{
 const a=actor(4),dt=1/60,p={id:1,actor:a},start=1777311000435
 let frame=0,wet=0,shake=0,count=0
 const g={id:1,s:{start,zone:1,direction:[0,1,3]},now:()=>start+frame*dt*1000,
  world:{rainAt:()=>frame<293?.94:0},
  flight:{p:new Vector3(15,22,-24),heading:0,walk:false,fly:false}}
 for(;frame<1170;frame++){
   m.exports.exposure(g,p)
   const fly=frame>371
   const q=pose(a,frame*dt,dt,fly,false,false,0,0,0,0,{perch:!fly})
   const h=q.weather
   close(q.q.length(),1)
   if(frame===201){
     assert.ok(h.across<-.111)
     assert.ok(q.m.wings.every(w=>w.cross===0))
   }
   if(h.drops?.live)count++
   shake=Math.max(shake,Math.abs(h.shake))
   wet=Math.max(wet,h.wet)
   if(frame>433){
     assert.ok(h.level<.0003)
     assert.ok(Math.abs(q.m.wings[0].cross)>.045)
     close(q.m.wings[0].cross,-q.m.wings[1].cross)
   }
 }
 assert.ok(shake>.753&&count>13)
 assert.ok(wet>.649&&a.weather.wet<.171)
})

test('Skating on a banked deck keeps both feet planted until a trick lifts them',()=>{
 for(let b=0;b<6;b++){
   const a=actor(b),dt=1/60
   for(let i=0;i<176;i++){
     const airborne=i>=90&&i<111
     const p=pose(a,i*dt,dt,false,true,false,.082,-.263,0,0,{
       skate:i<50?.069:.76,skateAir:airborne?Math.sin((i-90)*Math.PI/21):0,
       groundSpeed:8,stride:i*.31,strideSpeed:17
     })
     if(i===74)assert.ok(Math.abs(p.m.wings[0].open-p.m.wings[1].open)>.084)
     if(i===101)assert.ok(p.m.legs.every(f=>f.curl>.39&&f.lift>.41))
     if(i>22&&(i<90||i>124))for(const leg of p.m.legs){
        close(leg.lift,0)
        close(leg.curl,0)
        assert.ok(Math.abs(leg.z)>.091)
     }
   }
 }
})

test('Actual macaw scan has rigid cranium and independent lower horn at every detail level',()=>{
 const {bindScan,mandible,detailLevel,Mesh,InterleavedBuffer,InterleavedBufferAttribute,BufferAttribute}=m.exports
 // Read the two geometry streams directly. Loading the associated
 // photographic maps would need a browser, unrelated to articulation.
 function glb(name){
   const data=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/plumage/'+name+'.glb'))
   const end=20+data.readUInt32LE(12),json=JSON.parse(data.toString('utf8',20,end))
   function read(id){
     const attr=json.accessors[id],view=json.bufferViews[attr.bufferView]
     const from=data.byteOffset+end+8+(view.byteOffset||0)
     if(attr.type==='SCALAR'){
       const Type=attr.componentType===5123?Uint16Array:Uint32Array
       return new BufferAttribute(new Type(data.buffer,from+(attr.byteOffset||0),attr.count),1)
     }
     const xyz=new InterleavedBuffer(new Float32Array(data.buffer,from,view.byteLength/4),view.byteStride/4)
     return new InterleavedBufferAttribute(xyz,Number(attr.type.at(-1)),(attr.byteOffset||0)/4)
   }
   return {json,read}
 }
 const scan=glb('scarlet'),lod=glb('macaw-lod')
 const {indices,attributes:{POSITION,NORMAL,TEXCOORD_0}}=scan.json.meshes[0].primitives[0]
 const {levels,count,faces}=lod.json.extras
 const source={attributes:{position:scan.read(POSITION),normal:scan.read(NORMAL),uv:scan.read(TEXCOORD_0)},index:scan.read(indices)}
 const face=bindScan(source,0,{indices:levels.map(lod.read),count,faces})
 const a=actor(),head=new Group(),jaw=new Group(),model=new Mesh(face)
 a.root.add(model,head);head.add(jaw);jaw.userData.rest=new Vector3()
 mandible(jaw)
 const lower=jaw.getObjectByName('Mandible'),tiers=new Set()
 assert.ok(lower&&!lower.isSkinnedMesh)
 for(let t=0;t<4;t++){
   detailLevel(a,t)
   const {position,skinWeight,skinIndex}=model.geometry.attributes
   const active=new Set(model.geometry.index.array)
   tiers.add(active.size)
   let hook=0
   for(const i of active){
     const z=position.getZ(i),y=position.getY(i)
     if(z<-.19&&y>.414&&y<.469)hook++
     if(z<-.164&&y>.431||z<-.106&&y>.455){
       assert.equal(skinIndex.getX(i),1,'Skull alone must drive the whole cheek and recurved beak')
       assert.equal(skinWeight.getX(i),1)
     }
   }
   assert.ok(hook>0,'Missing hook at level '+t)
   const pts=lower.geometry.attributes.position
   const v1=new Vector3().fromBufferAttribute(pts,0),v2=new Vector3().fromBufferAttribute(pts,pts.count-1)
   const length=v1.distanceTo(v2)
   for(const u of [-1.15,.0,1.15]){
     head.rotation.set(.34,u,.41)
     jaw.rotation.x=-Math.abs(u)*.61
     close(lower.localToWorld(v1.clone()).distanceTo(lower.localToWorld(v2.clone())),length)
   }
 }
 assert.equal(tiers.size,4)
})

test('Footfalls stay fixed to the roof while its vehicle translates and turns',()=>{
 const {strideLength}=m.exports,dt=1/120
 for(let b=0;b<6;b++){
   const staticBird=actor(b),rider=actor(b),speed=.398
   const rate=2*Math.PI*speed/strideLength(b,speed)
   for(let i=0;i<224;i++){
     const t=dt*i,angle=1.38*t
     const reference={stride:t*rate,strideSpeed:rate,along:1,groundSpeed:speed,perch:false}
     const car={id:'bus',x:10+6*t,z:-11+2*t,yaw:angle,
       lateral:.62*Math.cos(4*t),forward:.29,pitch:.16,roll:-.085}
     const z=-speed*t
     staticBird.obj.position.z=z
     rider.obj.position.set(car.x+z*Math.sin(angle),0,car.z+z*Math.cos(angle))
     rider.obj.rotation.y=angle
     const a=pose(staticBird,t,dt,false,true,false,0,0,0,0,reference)
     const r=pose(rider,t,dt,false,true,false,0,0,0,0,{...reference,platform:car})
     for(let j=0;j<2;j++)for(const key of ['x','z','yaw','lift'])close(a.m.legs[j][key],r.m.legs[j][key])
     if(i===159){
       assert.ok(Math.abs(a.tilt-r.tilt)>.01)
       assert.ok(r.m.wings.some(w=>w.open>.11))
       close(rider.sway.gradeX,Math.tan(car.roll))
       close(rider.sway.gradeZ,-Math.tan(car.pitch)/Math.cos(car.roll))
     }
   }
   pose(rider,2,dt,true,false,false,0,0,0,0,{})
   assert.equal(rider.sway.flat,true)
 }
})
test('Shoulder coverts face out during folding on both sides of the chest',()=>{
 const {airfoil,featherRig,SkinnedMesh}=m.exports
 for(const sign of [-1,1]){
   const {geo,quills}=airfoil(sign),wing=new SkinnedMesh(geo)
   const rig=featherRig(wing,sign,quills)
   const {normal,skinIndex,skinWeight,pennon}=geo.attributes,ix=geo.index
   const a=new Vector3(),b=new Vector3(),c=new Vector3()
   const n=new Vector3(),tmp=new Vector3()
   for(const open of [.072,.114,.19,.26,.38,.45,.52,.67,.91]){
     rig.update(0,open,0,0,0,0,0,{restTilt:-.364})
     wing.updateMatrixWorld(true)
     let area=0,inverted=0
     for(let j=0;j<ix.count;j+=21){
       const i=ix.getX(j)
       if(pennon.getW(i)>=0)continue
       wing.getVertexPosition(i,a)
       wing.getVertexPosition(ix.getX(j+1),b)
       wing.getVertexPosition(ix.getX(j+2),c)
       b.sub(a).cross(c.sub(a))
       n.setScalar(0)
       for(let p=0;p<4;p++){
         const joint=wing.skeleton.bones[skinIndex.getComponent(i,p)]
         n.addScaledVector(tmp.fromBufferAttribute(normal,i).applyQuaternion(joint.quaternion),skinWeight.getComponent(i,p))
       }
       if(n.dot(b)<0)inverted+=b.length()
       area+=b.length()
     }
     assert.ok(inverted/area<.003,'Shoulder inverted by '+inverted/area+' at '+open)
   }
 }
})

test('World gaze stays steady while the toes release, the chest pitches and the perch falls away',()=>{
 for(let b=0;b<5;b++)for(const hz of [60,120]){
   const a=actor(b),dt=1/hz
   let prior
   for(let i=-hz;i<hz*.19;i++){
     const fly=i>=0,t=i*dt
     const launch=fly?0:Math.max(0,1+t/.128)
     const push=fly?1-t/.21:0
     const drive={perch:!fly,supportRadius:fly?0:.021,phase:fly?t*20:0,launch,push,
       clearance:fly?t*2:0,cruise:fly?.7:0,path:fly?.137:0,landingTime:fly?2:0}
     const p=pose(a,t+3,dt,fly,false,false,0,0,0,0,drive)
     const q=p.frame.clone().multiply(p.q)
     if(fly&&prior)assert.ok(prior.angleTo(q)<2.948*dt,'Liftoff rotates an otherwise fixed gaze')
     prior=q
   }
 }
})

test('First-person wings support scene precompile before player spawn; live skin and skeleton then follow the actor',()=>{
 const {eyeRig,SkinnedMesh}=m.exports
 const camera=new Group()
 camera.fov=75;camera.aspect=1.67
 const bill=eyeRig(camera,0,g=>{const b=new Group();g.add(b);return b},true)
 const visible=bill.children.slice(-2).map(o=>o.children[0])
 const warm=o=>{
   const shader={vertexShader:'#include <project_vertex>'}
   o.material.onBeforeCompile(shader)
   assert.ok(shader.vertexShader.includes('gl_Position.z='))
   return shader
 }
 for(const o of visible){assert.ok(!o.visible);warm(o)}
 const a=actor(5),drive={phase:.83,span:1},f={fly:true,land:0,lean:0,pitch:0,drive}
 a.wings=[-1,1].map(side=>{
   const surface=new SkinnedMesh(new BufferGeometry())
   surface.material.onBeforeCompile=s=>{s.tone=side}
   surface.material.customProgramCacheKey=()=>String(side)
   surface.skeleton={bones:[]}
   surface.position.set(.82,1.21,.418)
   surface.updateMatrixWorld()
   return {pivot:{visible:true},surface}
 })
 bill.userData.animate(f,1,1,true,a)
 for(const [i,o] of visible.entries()){
   assert.ok(o.parent.visible&&o.visible)
   assert.equal(o.skeleton,a.wings[i].surface.skeleton)
   assert.equal(warm(o).tone,i?1:-1)
   o.onBeforeRender()
   close(o.bindMatrixInverse.elements[12],-.82)
   assert.ok(o.matrix.elements.every(Number.isFinite))
 }
 drive.leftRoom=.2
 bill.userData.animate(f,1.016,1,true,a)
 assert.ok(!visible[0].parent.visible&&visible[1].parent.visible)
 bill.userData.animate(f,1.032,1,false,a)
 assert.ok(visible.every(o=>!o.parent.visible))
})
test('Left and right breast transfer conserve rigid skin weights at the shoulder overlap',()=>{
 const {breastWeights,chestRig,chestPose,shoulderTravel}=m.exports
 for(let b=0;b<5;b++){
   const a=actor(b)
   if(b)a.profile={foot:224,center:57}
   const x=[],weights=[],ids=[],geo=new BufferGeometry()
   const h=a.profile?.foot||.614
   for(let side of [-.21,-.087,-.03,0,.03,.087,.21]){
    for(let i=0;i<64;i++){
      x.push(side*h,(.423-(b?1:0))*h,(-.22+i*.005)*h+(a.profile?.center||0))
      ids.push(0,3,0,0);weights.push(.79,.21,0,0)
    }
   }
   for(const [key,data,n] of [['position',x,3],['skinIndex',ids,4],['skinWeight',weights,4]])geo.setAttribute(key,new Float32BufferAttribute(data,n))
   breastWeights(geo,a.profile)
   const {skinWeight:w,skinIndex:index}=geo.attributes
   for(let i=0;i<w.count;i++){
    const row=Array.from(w.array.slice(i*4,i*4+4))
    assert.ok(row.every(v=>v>=0&&v<=1),'Negative trunk influence')
    close(row.reduce((x,y)=>x+y),1)
    close(w.getY(i),.21);assert.equal(index.getY(i),3)
   }
   const parts=chestRig(a,a.root)
   const p=pose(a,2,.016,true,false,false,0,0,0,0,{phase:1.142})
   for(const [i,arm] of p.m.wings.entries()){
     arm.open=1
     arm.stroke={upper:i?.932:-.631,down:1-i,elevate:i,tension:.54,recovery:i}
     shoulderTravel(arm,1)
   }
   chestPose(a,2,.016)
   for(const part of parts)assert.ok([...part.position,...part.quaternion].every(Number.isFinite))
   const dy=part=>part.position.y-part.userData.rest.y
   assert.ok(dy(parts[3])-dy(parts[2])>.042*h)
   close(dy(parts[3])-dy(parts[2]),h*(p.m.wings[1].socketY-p.m.wings[0].socketY))
 }
})


test('Elastic hinge follows the same ramp on 30, 60 and 120 Hz clocks',()=>{
 const {hinge}=m.exports
 const run=hz=>{
   const s={},values=[]
   for(let i=0;i<=hz;i++){
     const x=i/hz,target=x<.2?x*2:x<.5?.4-3*(x-.2):x<.8?x-1:-.2
     hinge(s,target,56,.46,1/hz)
     if(i%(hz/10)===0)values.push([s.angle,s.velocity])
   }
   return values
 }
 const a=run(30)
 for(const hz of [60,120,240]){
   const b=run(hz)
   b.forEach(([angle,rate],i)=>{
     close(angle,a[i][0],1e-8)
     close(rate,a[i][1],1e-6)
   })
 }
})

test('Each shoulder takes its own phase, lift and drag, clearing old inputs on legacy motion',()=>{
 const {stroke}=m.exports
 const dt=1/120
 for(let b=0;b<6;b++){
   const a=actor(b)
   const d={phase:1.55,span:1,rate:24,pressure:1,incidence:.13,power:0,load:1,landingTime:2,
    leftLoad:1.81,rightLoad:.31,leftDrag:.654,rightDrag:-.318,leftLag:.163,rightLag:-.128}
   let both
   for(let n=0;n<95;n++){
     const p=pose(a,n*dt,dt,true,false,false,0,0,1,0,d)
     both=p.m.wings.map((w,i)=>stroke({},a.clock,w.open,p.air,p.slide,p.flare,p.bank,i?1:-1,w))
   }
   const [l,r]=both
   assert.ok(l.wave-r.wave>.044)
   assert.ok(l.strain>.76&&r.strain<-.65)
   assert.ok(l.hand-r.hand>.197)
   assert.ok(l.handYaw-r.handYaw>.167)
   for(let n=0;n<43;n++)pose(a,1+n*dt,dt,true,false,false,0,0,1,0,{phase:1.55,landingTime:2})
   for(const w of a.pose.m.wings){
     close(w.lag,0);close(w.stress,1);close(w.shear,0)
   }
 }
})

test('All five wing profiles retain the shafts and independent overlapping coverts through a pressure reversal',()=>{
 const {SkinnedMesh,airfoil,featherRig}=m.exports
 const chord=[]
 for(let b=0;b<5;b++){
   const {geo,quills}=airfoil(1,b)
   const {skinIndex,skinWeight}=geo.attributes
   const wing=new SkinnedMesh(geo),r=featherRig(wing,1,quills)
   chord.push(quills[6].end.z)
   assert.equal(r.coat.length,26)
   for(const [j,v] of quills.coat.entries()){
     const bone=skinIndex.getX(v.first)
     assert.equal(r.skeleton.bones[bone],r.coat[j].bone)
     for(let i=v.first;i<v.first+v.count;i++){
       assert.equal(skinIndex.getX(i),bone)
       assert.equal(skinWeight.getX(i),1)
     }
   }
   const a=actor(b),dt=1/120
   let lo=1e5,hi=-1e5,extension=0
   for(let i=0;i<75;i++){
     const phase=(i%26)/26*Math.PI*2
     const pulse=i%26>5&&i%26<15
     const input={phase,rate:29,pressure:1,power:1,load:1.12,span:1,landingTime:2,incidence:.22,
       rightLoad:pulse?1.88:.22,rightDrag:pulse?-.32:.284,rightLag:.032}
     const p=pose(a,i*dt,dt,true,false,false,0,0,0,0,input),w=p.m.wings[1]
     r.update(phase,w.open,p.air,p.wingPitch,p.bank,p.slide,p.flare,w)
     for(const q of r.data){
       close(q.base.position.distanceTo(q.tip.position),q.hinge.distanceTo(q.root))
       if(q.finger){
         close(q.finger.position.distanceTo(q.tip.position),q.pin.distanceTo(q.hinge))
         close(q.finger.quaternion.length(),1)
       }
     }
     for(const c of r.coat){
       close(c.bone.quaternion.length(),1)
       extension=Math.max(extension,c.angle)
     }
     const tip=r.data[3].terminal.angle
     hi=Math.max(hi,tip);lo=Math.min(lo,tip)
   }
   assert.ok(extension>.038)
   assert.ok(lo<-.12&&hi>.14)
   r.skeleton.dispose()
 }
 assert.equal(new Set(chord).size,5)
})

test('A late bounce keeps the braking sweep through the re-launch, then releases the head and wrists',()=>{
 const {stroke}=m.exports
 const dt=1/120
 for(let b=0;b<6;b++){
   const a=actor(b)
   let previous,first,contact
   for(let i=-61;i<39;i++){
     const eta=i<0?-dt*i:2,age=i*dt
     const d={phase:1.42+age*18,landingTime:eta,span:1,power:1,pressure:1,
       reach:i<1?1:0,load:1.1,push:i<0?0:Math.max(0,1-age/.2)}
     const p=pose(a,1+age,dt,true,false,false,0,0,0,i<0?1:0,d)
     const w=p.m.wings[1],s=stroke({},a.clock,w.open,p.air,p.slide,p.flare,p.bank,1,w)
     if(i===-1)previous=[p.tilt,p.r.translate,s.hand,s.upper]
     if(i===0){
       contact=p.r.arrival
       first=[p.tilt,p.r.translate,s.hand,s.upper]
       assert.ok(contact>.787)
       assert.ok(Math.abs(first[0]-previous[0])<.08)
       assert.ok(Math.abs(first[1]-previous[1])<.012)
       assert.ok(Math.abs(first[2]-previous[2])<.271&&Math.abs(first[3]-previous[3])<.271)
     }
   }
   assert.ok(a.pose.r.arrival<.002&&a.pose.r.bounce==null)
 }
})

test('The shoulder and steering feathers counter each other on an asymmetric gust',()=>{
 const {rectrices,steerTail}=m.exports,dt=1/120
 const run=side=>{
   const a=actor()
   a.tail=new Group()
   a.root.add(a.tail)
   a.steer=rectrices(a.tail,true)
   const d={phase:1.55,span:1,rate:24,pressure:1,incidence:.13,power:0,load:1,landingTime:2,
     leftLoad:1+.83*side,rightLoad:1-.83*side,leftDrag:-.53*side,rightDrag:.53*side}
   const state=[]
   for(let i=0;i<232;i++){
     if(i===101)for(const k of ['leftLoad','rightLoad','leftDrag','rightDrag'])delete d[k]
     const p=pose(a,i*dt,dt,true,false,false,0,0,1,0,d)
     steerTail(a,i*dt,dt,0)
     for(const bone of a.steer.skeleton.bones)close(bone.quaternion.length(),1)
     if(i===100||i===231)state.push([p.r.bodyRoll,a.rudder.roll,a.rudder.yaw,a.rudder.spread])
   }
   a.steer.skeleton.dispose()
   a.steer.material.dispose()
   return state
 }
 const l=run(1),r=run(-1),neutral=run(0)
 assert.ok(l[0][0]<-.051&&r[0][0]>.051)
 assert.ok(l[0][1]>.11&&r[0][1]<-.11)
 assert.ok(l[0][2]-r[0][2]>.066)
 assert.ok(l[0][3]-neutral[0][3]>.025)
 for(let i=0;i<4;i++)close(l[1][i],r[1][i],.0001)
})

test('An uphill hand clears the old rail while the floor sensor looks past it',()=>{
 const {stroke}=m.exports,dt=1/120
 for(const sign of [-1,1])for(let b=0;b<6;b++){
   const a=actor(b)
   let peak=0
   for(let i=-54;i<43;i++){
     const age=i*dt,grade=i<0?.474*sign:0
     const d={phase:1.42+age*18,landingTime:i<0?-age:2,span:1,power:1,pressure:1,
       reach:i<1?1:0,grade,groundRoll:grade,rodYaw:0,clearance:i<0?0:1.17,
       load:1.1,push:i<0?0:Math.max(0,1-age/.2)}
     const p=pose(a,1+age,dt,true,false,false,0,0,0,i<0?1:0,d)
     const [l,h]=p.m.wings.map((w,j)=>stroke({},a.clock,w.open,p.air,p.slide,p.flare,p.bank,j?1:-1,w))
     if(i>=2&&i<=10)peak=Math.max(peak,sign*(h.hand-l.hand))
     if(i>=2&&i<=7)assert.ok(p.r.low>.41)
   }
   assert.ok(peak>.21)
   for(const w of a.pose.m.wings)close(w.kick,0)
   close(a.pose.r.low,0)
 }
})

test('The lower wing keeps its ground clearance as touchdown removes flight authority',()=>{
 const {stroke}=m.exports,dt=1/60
 for(const sign of [-1,1])for(let b=0;b<6;b++){
   const a=actor(b)
   for(let i=-28;i<24;i++){
     const age=i*dt,fly=i<0
     const bank=sign*(fly?.76:.76*Math.exp(-age*12))
     const d={phase:6.283,landingTime:Math.max(-age,0),clearance:Math.max(-age*2,0),span:1,
       pressure:1,incidence:.17,cruise:1,power:0,perch:false,impact:i===0?.37:0}
     const p=pose(a,2+age,dt,fly,false,false,0,bank,fly?1:0,fly?1:0,d)
     for(const [j,w] of p.m.wings.entries()){
       const side=j?1:-1
       const sample=input=>stroke({},a.clock,w.open,p.air,p.slide,p.flare,p.bank,side,input)
       const high=sample({...w,plane:0,hinges:undefined}),guard=sample({...w,hinges:undefined})
       if(side===-sign){
         // The small bilateral brace protects the inner secondaries,
         // but the upper hand never takes the extra bank correction.
         assert.ok(Math.abs(guard.upper-high.upper)<.098)
         assert.ok(Math.abs(guard.ulna-high.ulna)<.047)
         assert.ok(Math.abs(guard.hand-high.hand)<.034)
       }
       if(i< -13||i>=16){
         close(guard.upper,high.upper)
         close(guard.ulna,high.ulna)
         close(guard.hand,high.hand)
       }
       if(i===2&&side===sign){
         close(w.plane,1)
         assert.ok(guard.upper>high.upper+.17)
         assert.ok(guard.ulna>high.ulna+.16)
         assert.ok(guard.hand>=high.hand&&guard.hand>.079)
       }
       sample(w)
     }
   }
   close(a.pose.r.low,0)
 }
})

test('A rail is not a flat landing surface and does not spread the floor correction under a folded wing',()=>{
 for(let b=0;b<6;b++){
   const a=actor(b),dt=1/60
   for(let i=-25;i<15;i++){
     const fly=i<0
     const d={landingTime:Math.max(0,-dt*i),clearance:Math.max(0,-.018*i),span:1,
       grade:.32,rodYaw:.71,groundRoll:.24,perch:!fly,supportRadius:fly?0:.023}
     const p=pose(a,1+i*dt,dt,fly,false,false,0,.51,1,1,d)
     for(const w of p.m.wings)close(w.plane,0)
     if(!fly)close(p.r.low,0)
   }
 }
})
