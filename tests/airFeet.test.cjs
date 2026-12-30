const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Group,Vector3,Quaternion} from 'three'
 export {wallPad,wallAngle} from '../src/clingPose'
 export {pose} from '../src/posture'
 export {profiles} from '../src/profiles'
 export {scanHock,splitHock,sweepAnkle} from '../src/hock'
 export {clawSurface,articulatedFoot,clutch} from '../src/claws'
 export {ankle,sideUnit,deepUnit} from '../src/footwork'
 export {forecast,launchSpeed} from '../src/bound'
 export {Flight} from '../src/flight'
 export {initial} from '../src/shared'
`},platform:'node',bundle:true,write:false})
const m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Group,Vector3,Quaternion,wallPad,wallAngle,pose,profiles,scanHock,splitHock,sweepAnkle,
 clawSurface,articulatedFoot,clutch,Flight,initial,ankle,sideUnit,deepUnit}=m.exports
const {forecast,launchSpeed}=m.exports
const {abs,min,max,sin,cos,hypot}=Math
const close=(a,b,tol=1e-6)=>assert.ok(abs(a-b)<=tol,a+' vs '+b)
function actor(b=0){
 const obj=new Group(),root=new Group()
 obj.add(root)
 return {b,obj,root,actions:{},glance:[0,0,0],target:[0,0,0],next:1e6,
  clock:0,open:0,phase:.514,air:0}
}
function motion(b,rate=120){
 const a=actor(b),dt=1/rate
 let t=0
 function tick(d,fly=true){
   t+=dt
   return pose(a,t,dt,fly,false,false,0,0,d.glide||0,0,d)
 }
 return {a,dt,tick}
}

// Measure in the body's level travel frame. The scan has a different
// pivot and scale from the four generated species.
function airLink(b,k,exposure,pitch,bank){
 const p=profiles[b],h=b?p.foot:.614
 const body=new Group(),leg=new Group(),shaft=new Group()
 const a={b,body,profile:p}
 body.rotation.set(pitch,.041,bank)
 body.position.set(.03*h,.42*h,-.06*h)
 const l={tuck:1,flightTuck:1,poseTuck:0,trailHock:1,crosswind:0,
  airReach:exposure,airPitch:exposure*.19,rest:0,hold:0,lift:0,take:0,setDown:0}
 const shank=h*[0,.062,.069,.061,.058][b]
 const center=b?h*[0,1.391,1.507,1.427,1.317][b]*.015:-.125
 const origin=new Vector3(0,center,0)
 Object.assign(leg.userData,{origin,shank,thigh:new Group(),shaft,restRise:.159*h})
 sweepAnkle(a,leg,k,l)
 const pad=origin.clone().applyQuaternion(leg.quaternion).add(leg.position)
 let heel
 if(b){
   splitHock(a,leg,k,l,0,0)
   heel=new Vector3(0,shank*shaft.scale.y,0).applyQuaternion(shaft.quaternion)
     .add(shaft.position).applyQuaternion(leg.quaternion).add(leg.position)
 }else{
   scanHock(leg,new Group(),shaft,k,l,new Quaternion())
   heel=shaft.position.clone()
 }
 for(const v of [heel,pad]){
   if(b)v.sub(body.position).applyQuaternion(body.quaternion.clone().invert())
   else v.y-=.235
   v.multiplyScalar(1/h).applyAxisAngle(new Vector3(1,0,0),[-.868,-1.069,-1.096,-1.054,-1.086][b])
 }
 close(heel.distanceTo(pad),b?shank*.961/h:.0528/h)
 return {heel,pad}
}

test('Both tarsi stay nearly parallel to the slipstream and turn with the breast',()=>{
 for(let b=0;b<5;b++)for(const k of [-1,1]){
   const level=airLink(b,k,0,-.8,0),roll=airLink(b,k,0,-1.29,.754)
   const {pad,heel}=level
   close(pad.distanceTo(roll.pad),0)
   close(heel.distanceTo(roll.heel),0)
   assert.ok(k*pad.x>.048&&k*pad.x<.08)
   assert.ok(pad.z>.18&&pad.z<.29&&pad.z-heel.z>.049)
   assert.ok(abs(pad.y-heel.y)<.122*(pad.z-heel.z))
   const brake=airLink(b,k,.89,-.68,-.316)
   assert.ok(brake.pad.y<pad.y-.038&&brake.pad.z<pad.z-.009)
 }
})

test('All fourteen phalanges stay connected while opposite toes fold into the airflow',()=>{
 const mesh=articulatedFoot(new Group(),1,1),bones=mesh.skeleton.bones
 const {digits}=clawSurface()
 for(const radius of [0,.005,.023,.067])for(const relax of [0,.139,.31])for(let n=0;n<=32;n++){
   const t=n/32
   clutch(mesh,{airClasp:t,curl:.164+.75*t,tuck:t,relax},radius,.535)
   for(const d of digits)for(const j of d.joints){
     const bone=bones[j.id]
     const end=j.delta.clone().applyQuaternion(bone.quaternion).add(bone.position)
     close(bone.quaternion.length(),1)
     close(end.distanceToSquared(bone.position),j.lengthSq,1e-9)
     if(j!==d.joints.at(-1))close(end.distanceTo(bones[j.id+1].position),0)
     else if(n===32&&relax===0){
       assert.ok(end.y<-.026&&end.x*d.lateral>0)
       assert.ok(abs(end.z)<.03)
     }
   }
 }
 mesh.skeleton.dispose()
})

test('The sole stays planted while the hock crosses the fully compressed position',()=>{
 const leg=new Group(),shin=new Group(),calf=new Group(),up=new Quaternion()
 const l={flightTuck:0,poseTuck:0,tuck:0,setDown:0,hold:0,rest:0,hockDt:1/120}
 let prev
 for(let i=0;i<127;i++){
   leg.position.set(.0645,.317,.103*sin(i*.051))
   const planted=leg.position.clone()
   sweepAnkle({b:0},leg,1,l)
   close(leg.position.distanceTo(planted),0)
   scanHock(leg,calf,shin,1,l,up)
   const delta=shin.position.clone().sub(leg.position)
   delta.y+=.125
   close(delta.length(),.0528)
   if(prev)assert.ok(prev.angleTo(delta)<.153)
   prev=delta
 }
})

test('Aiming opens the toes before the pads arrive and closes the nails after contact',()=>{
 for(let b=0;b<5;b++)for(const radius of [.005,.022,.068]){
   const {tick}=motion(b)
   for(let i=0;i<76;i++)tick({landingTime:2,cruise:1})
   for(let i=34;i>0;i--){
     const p=tick({landingTime:i/120,supportRadius:radius,grade:.412,rodYaw:.74,reach:min(1,(34-i)/20)})
     for(const l of p.m.legs){
       if(i===28)assert.ok(l.airClasp>.99&&l.flightTuck>.65)
       if(i===6)assert.ok(l.airClasp<.16&&l.tuck<.045)
       if(i===1)assert.ok(l.point<.028&&l.curl>.073&&l.curl<.33)
     }
   }
   for(let i=0;i<42;i++){
     const p=tick({perch:true,supportRadius:radius,grade:.412,rodYaw:.74,landingTime:0},false)
     for(const l of p.m.legs){
       close(l.flightTuck,0);close(l.airClasp,0)
       if(i===0)assert.ok(l.curl>.125&&l.curl<.339)
       if(i===7)assert.ok(l.curl>.825)
       if(i>=30)close(l.curl,1)
     }
   }
 }
})

test('The outer digits splay around a wire without a one-frame flick or a sliding palm',()=>{
 const mesh=articulatedFoot(new Group(),1,1)
 const {bones}=mesh.skeleton
 const {digits}=clawSurface()
 const sample=s=>digits.map(d=>{
   const j=d.joints.at(-1),q=bones[j.id]
   return j.delta.clone().applyQuaternion(q.quaternion).add(q.position).multiplyScalar(s)
 })
 for(const hz of [30,60,120])for(let k=0;k<2;k++)for(let b=0;b<5;b++)for(const r of [.005,.009,.023,.063]){
   const unit=b?profiles[b].size*profiles[b].foot*[0,1.391,1.507,1.427,1.317][b]*1.06:.535
   const {tick,a}=motion(b,hz)
   const d={supportRadius:r,grade:-.315,rodYaw:.453}
   for(let j=hz*.5;j>=1;j--)tick({...d,landingTime:j/hz,reach:min(1,1.6-j*4/hz)})
   let prior,tips
   for(let i=0;i<.23*hz;i++){
     const l=tick({...d,perch:true,landingTime:0},false).m.legs[k]
     clutch(mesh,l,a.support,unit)
     const now=sample(unit)
     if(prior){
       for(let j=0;j<bones.length;j++)assert.ok(hz*prior[j].angleTo(bones[j].quaternion)<43)
       for(let j=0;j<tips.length;j++)assert.ok(hz*tips[j].distanceTo(now[j])<.987)
     }
     close(bones[0].position.length(),0)
     prior=bones.map(x=>x.quaternion.clone())
     tips=now
   }
 }
 mesh.skeleton.dispose()
})

test('The target of an X hop predicts first footfall across rates and obstacles without moving the live bird',()=>{
 const marks=Array.from({length:14},()=>new Vector3())
 for(const hz of [30,60,120])for(let b=0;b<6;b++){
   for(const kind of ['floor','step','perch','wall','slope']){
     const s=initial();s.open=true
     const boxes=[],terrain=kind==='slope'?((x,z)=>-.106*z):undefined
     if(kind==='step')boxes.push([2,0,-6,6,.138,-.318])
     if(kind==='wall')boxes.push([2,0,-1.02,6,1,-.974])
     if(kind==='perch'){
       const bar=[2,.137,-.862,6,.149,-.849]
       bar.perch=true;boxes.push(bar)
     }
     const world={limits:[-60,0,-60,60,55,60],terrain,perches:[],boxes}
     let hit
     const events=[]
     const f=new Flight(world,s,[4,0,0],b,[kind==='floor'?1.142:0,0],key=>{
       events.push(key)
       if(key==='land')hit=f.p.clone()
     })
     const dt=1/hz
     assert.ok(f.hop())
     const charge=kind==='wall'?.634:kind==='perch'?.557:.453
     for(let i=0;i<Math.round(hz*charge);i++)f.stepPhysics(dt,{down:1},s)
     const live=()=>JSON.stringify([f.p,f.v,f.drive,f.bound,f.wings,f.energy,events])
     const before=live(),end=forecast(f,marks)-1
     assert.equal(live(),before)
     assert.ok(end>2&&marks.slice(0,end+1).every(p=>Number.isFinite(p.lengthSq())))
     if(kind==='floor'){
       const {x,z,span}=launchSpeed(f)
       close(marks[end].z,z*span)
       close(marks[end].x,4+x*span)
     }
     for(let i=0;i<hz&&!hit;i++)f.stepPhysics(dt,{},s)
     assert.ok(hit)
     close(marks[end].x,hit.x,.0002)
     close(marks[end].y,hit.y+.014,.0002)
     close(marks[end].z,hit.z,.0002)
   }
 }
})

test('Held hop previews use the same result until aim, charge or supporting geometry changes',()=>{
 const s=initial();s.open=true
 let probes=0
 const world={limits:[-60,0,-60,60,55,60],terrain(){probes++;return 0},perches:[],boxes:[]}
 const f=new Flight(world,s,[4,0,0],4,[0,0],()=>{})
 assert.ok(f.hop())
 for(let i=0;i<36;i++)f.stepPhysics(1/120,{down:1},s)
 const marks=Array.from({length:14},()=>new Vector3())
 const target=()=>marks[forecast(f,marks)-1]
 probes=0
 const a=target().clone()
 assert.ok(probes>0)
 for(const point of marks)point.setScalar(-1)
 probes=0
 close(target().distanceTo(a),0)
 assert.equal(probes,0)
 f.stepPhysics(1/120,{down:1},s)
 const b=target().clone()
 assert.ok(b.z<a.z)
 f.yaw=Math.PI*.5
 f.stepPhysics(1/120,{down:1},s)
 const c=target().clone()
 assert.ok(c.x<b.x&&c.z>b.z)
 world.boxes.push([3,0,-1,3.719,.087,1])
 f.attach(s)
 close(target().y,.101)
})

test('On a turning approach the raised branch clears the tail and the camera stays independent',()=>{
 // Two points on the outboard tail vanes during the transition to
 // final heading. Offsets measured relative to the feet, in metres.
 for(const b of [0,1])for(const side of [-1,1])for(const reverse of [false,true]){
   const s=initial();s.open=true
   const f=new Flight({limits:[-60,0,-80,60,8,50],perches:[],boxes:[]},s,[0,1,0],b,[0,0],()=>{})
   const angle=-.79*side,slope=.641*side,view=.917*side
   const q=new Vector3(.029*side,1.571,-.82)
   const delta=new Vector3(cos(angle)*cos(slope),sin(slope),-sin(angle)*cos(slope)).multiplyScalar(reverse?-1.2:1.2)
   const normal=new Vector3(-cos(angle)*sin(slope),cos(slope),sin(angle)*sin(slope))
   const across=new Vector3(sin(angle),0,cos(angle))
   const line={start:q.clone().addScaledVector(delta,-.5),delta,width:1.2,radius:.025,label:'Ветка'}
   f.seat={released:true,t:.5,q:new Vector3(0,1,0),line:{start:new Vector3(-.6,1,0),delta:new Vector3(1.2,0,0),width:1.2,radius:.022}}
   f.fly=false;f.yaw=view
   f.settle(q.toArray(),null,{t:.5,q,time:0,label:'Ветка',line})
   assert.ok(f.dock)
   let nearest=Infinity
   for(let i=0;i<165&&f.dock;i++){
     f.stepPhysics(1/120,{},s)
     const d=f.dock
     if(!d||d.crouch)continue
     const phase=d.time/d.duration
     if(phase<.567||phase>.671)continue
     const p=new Vector3(side*(b?-.01:.0159),b?-.0734:-.0557,b?.2318:.3462)
     p.applyAxisAngle(new Vector3(0,1,0),f.heading).add(f.p).sub(q)
     if(abs(p.dot(delta))<.72)nearest=min(nearest,hypot(p.dot(across),p.dot(normal)+.025)-.025)
   }
   assert.ok(Number.isFinite(nearest)&&nearest>.004)
   assert.ok(f.seat)
   close(f.p.distanceTo(q),0)
   close(f.yaw,view)
 }
})

test('An inverted step sets each palm on the actual height of the roof or raised sliding hatch',()=>{
 const height=[.318,.26,.204,.289,.31]
 for(let b=0;b<5;b++)for(const panel of [false,true]){
   const {tick,a,dt}=motion(b)
   a.obj.position.set(panel?.304:-.532,2.612-height[b],3.127)
   a.obj.rotation.y=Math.PI*.5
   const d={invert:1,perch:true,supportRadius:.005,grabY:1}
   const rest=panel?-.006:0
   for(let j=0;j<20;j++)tick({...d,grabY:0},false)
   for(let j=0;j<19;j++){
     const u=d.grabPhase=j/48
     const f=Math.max(0,Math.min(1,(u-.21)/.53))
     a.obj.position.x=(panel?.304:-.532)-.076*f*f*(3-2*f)
     const p=tick(d,false)
     const fixed=p.m.legs.find(l=>l.curl>.99&&l.lift<1e-6)
     close(fixed.barLift,rest)
     close(fixed.barRadius,.005)
     const center=a.obj.position.x+deepUnit[b]*fixed.z
     close(center/.076,Math.round(center/.076))
   }
   const oldRock=a.manner.rock
   let xz=a.manner.legs.map(l=>deepUnit[b]*l.z)
   for(let j=0;j<60;j++){
     const t=(j+1)*dt
     const inv=Math.max(0,1-t/.29)
     a.obj.position.y-=.34*dt
     const p=tick({invert:inv*inv*(3-2*inv),landingTime:2,supportRadius:0,perch:false})
     if(!j)assert.ok(abs(p.m.rock-oldRock)<.044)
     p.m.legs.forEach((l,i)=>{
       const z=deepUnit[b]*l.z
       if(j<5)assert.ok(abs(z-xz[i])<.009)
       xz[i]=z
       if(j===59){
         close(l.barSpin,0);close(l.barLift,0)
         assert.ok(l.airClasp>.99&&l.flightTuck>.99)
       }
     })
   }
 }
})

test('Vertical wire grip stays centered through the first outward turn, with the nails physically on the bar',()=>{
 const mesh=articulatedFoot(new Group(),1,1)
 for(let b=0;b<5;b++){
   const {tick,a}=motion(b)
   const gap=b?.086:.095
   const d={climb:1,perch:false,gripDistance:gap,landingTime:0}
   const unit=b?profiles[b].size*profiles[b].foot*[0,1.391,1.507,1.427,1.317][b]*1.06:.535
   a.obj.position.set(0,1.538,3.941-gap);a.obj.rotation.y=Math.PI
   const pads=[new Vector3(),new Vector3()]
   for(let j=0;j<18;j++)tick(d,false)
   for(let k=0;k<2;k++){
     const l=a.manner.legs[k],p=pads[k]
     wallPad(a,k,p);a.obj.localToWorld(p)
     close(p.z,3.95-.0052)
     close(abs(p.x),.038)
     const q=new Quaternion()
     wallAngle(a,k,q)
     q.premultiply(a.obj.getWorldQuaternion(new Quaternion()))
     clutch(mesh,l,.008,unit)
     for(const digit of clawSurface().digits){
       const end=digit.joints.at(-1),bone=mesh.skeleton.bones[end.id]
       const v=end.delta.clone().applyQuaternion(bone.quaternion).add(bone.position)
         .multiplyScalar(unit).applyQuaternion(q).add(p)
       close(hypot(v.x-p.x,v.z-3.95),.0052,.00002)
     }
   }
   a.obj.position.z-=.006
   a.obj.rotation.y-=.073
   tick({...d,landingTime:2,climb:.861})
   for(let k=0;k<2;k++){
     const p=new Vector3()
     wallPad(a,k,p);a.obj.localToWorld(p)
     close(pads[k].distanceTo(p),0,.00002)
   }
 }
 mesh.skeleton.dispose()
})

test('The fading wall grip never causes a second take-off or a nonfinite first contact',()=>{
 for(let b=0;b<5;b++){
   const {tick}=motion(b)
   for(let i=0;i<60;i++)tick({landingTime:2})
   for(const climb of [.00005,.04,.48,.933,1]){
     const p=tick({climb,grabPhase:.207,grabY:1,landingTime:2})
     const leg=p.m.legs[0]
     assert.ok(Number.isFinite(p.tilt+p.bank+leg.curl+leg.tuck))
   }
   for(let j=0;j<57;j++){
     const climb=j<39?Math.exp(-.15*j):0
     const {m}=tick({climb,grabPhase:.207,grabY:1,landingTime:2})
     for(const l of m.legs){
       if(j>=36)assert.ok(l.airClasp>.97&&l.flightTuck>.97)
       if(!climb)close(l.poseTuck,0)
     }
   }
 }
})

test('Feet follow water entry, a missed shelf and the next free stroke without a single-frame snap',()=>{
 for(let b=0;b<5;b++){
   const {tick,dt}=motion(b)
   let lastFold=0,lastAir=0
   for(let i=0;i<204;i++){
     const water=i>66&&i<99
     const eta=water?0:i>148&&i<169?(170-i)*dt:2
     const d={landingTime:eta,surf:water?1:0,clearance:min(1,eta),reach:eta<.23?1:0,cruise:1}
     const l=tick(d).m.legs[1]
     if(i>58){
       assert.ok(abs(l.flightTuck-lastFold)<.125)
       assert.ok(abs(l.airClasp-lastAir)<.184)
     }
     if(i===90)assert.ok(l.flightTuck<.065&&l.airClasp<.022)
     if(i===201)assert.ok(l.flightTuck>.97&&l.airClasp>.975)
     lastFold=l.flightTuck;lastAir=l.airClasp
   }
 }
})

test('The last running step clears the ground before translating, at different frame rates',()=>{
 for(let b=0;b<5;b++)for(const rate of [30,60,120])for(const offset of [.322,.414,.522,.541]){
   const f0=initial(),dt=1/rate,a=actor(b)
   f0.open=true
   const f=new Flight({limits:[-60,0,-80,60,8,50],boxes:[],perches:[]},f0,[0,0,0],b,[0,0],()=>{})
   const key={up:0,run:true,forward:1,right:0,down:0,assist:2}
   const release=Math.round(offset*rate)
   const prev=[{},{}]
   let planted=false
   for(let i=0;i<release+rate*.4;i++){
     if(i===release)f.flap()
     f.stepPhysics(dt,key,f0);f.shoulders(dt)
     f.drive.perch=false
     a.obj.position.copy(f.p);a.obj.rotation.set(0,f.heading,0)
     const p=pose(a,i*dt,dt,f.fly,f.walk,f.fast,f.pitch,f.lean,f.glide,f.land,f.drive)
     if(f.fly)break
     planted=false
     for(let j=0;j<2;j++){
       const l=p.m.legs[j],old=prev[j]
       const x=(j?1:-1)*ankle[b]+sideUnit[b]*l.x,z=deepUnit[b]*l.z
       const px=f.p.x+x*cos(f.heading)+z*sin(f.heading)
       const pz=f.p.z+z*cos(f.heading)-x*sin(f.heading)
       const fixed=p.m.hop<.002&&l.lift<.031
       if(i>=release){
         const travel=hypot(px-old.px,pz-old.pz)
         assert.ok(travel*rate<4.08)
         if(fixed&&old.fixed)assert.ok(travel<.0005)
       }
       Object.assign(old,{px,pz,fixed})
       planted||=fixed
     }
   }
   assert.ok(f.fly&&planted)
 }
})
