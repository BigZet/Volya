const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Group,Vector3,Quaternion,Euler} from 'three'
 export {pose} from '../src/posture'
 export {clawSurface,articulatedFoot,clutch} from '../src/claws'
 export {padAt,padAngle,circularFoot} from '../src/sway'
 export {ankle,sideUnit,deepUnit} from '../src/footwork'
 export {bindLeaf,followLeaves} from '../src/nevaLeafContact'
 export {profiles} from '../src/profiles'
 export {Flight} from '../src/flight'
 export {approachPoint,thickness} from '../src/flare'
 export {initial} from '../src/shared'
 export {toolLeg} from '../src/clockwork'
`},platform:'node',bundle:true,write:false})
const m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {Group,Vector3,Euler,pose,clawSurface,articulatedFoot,clutch,Flight,initial,toolLeg,approachPoint,thickness,
       padAt,padAngle,circularFoot,ankle,sideUnit,deepUnit,bindLeaf,followLeaves,profiles}=m.exports
const {abs,cos,sin,hypot,min,max,PI}=Math
const close=(a,b,tol=1e-6)=>assert.ok(abs(a-b)<=tol,a+' vs '+b)
function actor(b=0){
 const obj=new Group(),root=new Group()
 obj.add(root)
 return {b,obj,root,actions:{},glance:[0,0,0],target:[0,0,0],next:1e6,
  clock:0,open:0,phase:.514,air:0}
}
function end(mesh,j){
 const bone=mesh.skeleton.bones[j.id]
 return j.delta.clone().applyQuaternion(bone.quaternion).add(bone.position)
}
const unit=b=>b?profiles[b].size*profiles[b].foot*[0,1.391,1.507,1.427,1.317][b]*1.06:.535
const step=(a,t,d,fly=false,walk=false,glide=0)=>pose(a,t,1/120,fly,walk,false,0,0,glide,0,d)

test('All four nail tips and pads follow twig, roost and broad rail radii',()=>{
 const mesh=articulatedFoot(new Group(),1,1)
 const p=new Vector3()
 for(let b=0;b<5;b++)for(const r of [0,.005,.009,.017,.023,.043,.071]){
  const scale=unit(b)
  clutch(mesh,{curl:r?1:0},r,scale)
  mesh.updateMatrixWorld(true)
  const distance=p=>r?hypot(p.y*scale+r,p.z*scale)-r:p.y*scale
  let deepest=1
  for(let i=0;i<mesh.geometry.attributes.position.count;i++)
    deepest=min(deepest,distance(mesh.getVertexPosition(i,p)))
  assert.ok(deepest>-.00009,'Nail below support by '+(-1000*deepest)+' mm')
  for(const d of clawSurface().digits){
   const tip=end(mesh,d.joints.at(-1))
   close(distance(tip),0,.000018)
   assert.ok(d.direction*tip.z>0)
   for(let i=0;i<d.joints.length-1;i++){
    const j=d.joints[i],next=d.joints[i+1]
    close(end(mesh,j).distanceTo(mesh.skeleton.bones[next.id].position),0,.000002)
   }
  }
 }
 mesh.skeleton.dispose()
})

test('Pitched oblique branches stay circular through each non-uniform bird scale',()=>{
 for(let b=1;b<5;b++){
  const a=actor(b),size=a.root.scale.set(1.09,1,1.06),k=new Group(),pad=new Group()
  a.root.add(k);k.add(pad)
  const mesh=articulatedFoot(pad,1,1)
  for(const angle of [-1.12,-.66,.214,1.19])for(const grade of [-.47,.038,.373]){
    const d={perch:true,supportRadius:.014,rodYaw:angle,grade}
    step(a,1,d)
    const s=a.sway
    const u=padAt(a,new Vector3(ankle[b]/size.x,0,0),size).multiply(size)
    close(u.x,ankle[b]*cos(angle));close(u.z,-ankle[b]*sin(angle))
    close(u.y,ankle[b]*Math.tan(grade))
    k.quaternion.identity();padAngle(a,k.quaternion)
    circularFoot(mesh,size)
    a.obj.updateMatrixWorld(true)
    const expected=new Vector3(.009,.027,.014).multiply(size).applyQuaternion(s.angle)
    const p=new Vector3(.009,.027,.014).applyMatrix4(mesh.matrixWorld)
    close(p.distanceTo(expected),0,1e-6)
  }
  mesh.skeleton.dispose()
 }
})

test('A ledge catches only outward toes and keeps the centre of each sole inboard',()=>{
 const edge=articulatedFoot(new Group(),1,1)
 let hooks=0
 for(const yaw of [-2.932,-1.544,-.762,0,.359,1.232,2.117,3.141]){
  const a=actor(0),d={lip:.019,lipYaw:yaw,supportRadius:0,perch:true}
  const {m}=step(a,1,d)
  const leg=m.legs[1],x=ankle[0]+leg.x*sideUnit[0],z=leg.z*deepUnit[0]
  assert.ok(-sin(yaw)*x-cos(yaw)*z<=d.lip-.009)
  close(leg.curl,0)
  clutch(edge,leg,.022,.535)
  for(const digit of clawSurface().digits){
    const p=end(edge,digit.joints.at(-1)).multiplyScalar(.535)
    const gap=-sin(yaw)*(p.x+x)-cos(yaw)*(p.z+z)-d.lip
    assert.ok(max(gap,p.y)>-.00042)
    if(p.y<-.001&&gap>=-.00042)hooks++
  }
 }
 assert.ok(hooks>=4)
 edge.skeleton.dispose()
})

test('The branch releases from the rear digits and the ankle carries the previous inclination',()=>{
 const a=actor(),mesh=articulatedFoot(new Group(),1,1)
 const d={perch:true,supportRadius:.022,rodYaw:.857,grade:.304}
 const {digits}=clawSurface()
 const front=digits[1].joints.at(-1),rear=digits[0].joints.at(-1)
 let prior,gap=0
 for(let i=0;i<=30;i++){
   d.launch=i/30
   const l=step(a,i/120,d).m.legs[0]
   clutch(mesh,l,.022,.535)
   const distance=j=>{const p=end(mesh,j).multiplyScalar(.535);return hypot(p.y+.022,p.z)-.022}
   if(i===2)prior=distance(rear)
   if(i===22){
    assert.ok(distance(rear)>prior+.001)
    assert.ok(distance(front)<distance(rear))
   }
   gap=distance(front)
 }
 assert.ok(gap>.003)
 const first=step(a,.26,{landingTime:2,push:1},true)
 const l=first.m.legs[0]
 close(a.sway.axis,d.rodYaw)
 assert.ok(l.toeKick>0&&l.toeKick<.24&&l.kick>.38)
 for(let n=0;n<27;n++)step(a,.27+n/120,{landingTime:2,push:.5},true)
 close(a.sway.axis,0)
 mesh.skeleton.dispose()
})

test('A rolling support does not disturb planted toes or leave a stale shadow on the next frame',()=>{
 const world={},strips=[[],[]],rot=new Euler()
 bindLeaf(world,strips,0,2,0,3,-1,7,rot)
 const a=actor(),p={id:1,actor:a},f={p:new Vector3(),drive:{supportRadius:0}}
 p.shade=new Group()
 p.shade.place=(point,yaw)=>{
   p.shade.position.copy(point)
   p.shade.rotation.set(0,yaw,0,'YXZ')
   p.shade.quaternion.multiply(a.sway.angle)
 }
 const g={id:1,world,players:new Map([[1,p]]),flight:f}
 const facing=.612
 a.obj.rotation.y=facing
 for(let n=1;n<52;n++){
  rot.x=n*.022
  f.p.set(.13,3+4*sin(rot.x)+.051,-4*cos(rot.x))
  a.obj.position.copy(f.p)
  strips[0].leaf.plane(f.drive,f.p,facing)
  step(a,n/120,f.drive)
  const saves=[]
  followLeaves(g,{},false,saves)
  const v=a.obj.position
  close((v.y-3)*cos(rot.x)+v.z*sin(rot.x),0)
  const pad=new Vector3(0,1,0).applyQuaternion(a.sway.angle).applyQuaternion(a.obj.quaternion)
  close(pad.y,cos(rot.x));close(pad.z,sin(rot.x))
  const normal=new Vector3(0,1,0).applyQuaternion(p.shade.quaternion)
  close(normal.distanceTo(pad),0)
  const [obj,order,x,z,saved,yaw]=saves[0]
  obj.rotation.set(x,yaw,z,order);obj.position.copy(saved)
  close(obj.rotation.y,facing)
 }
})

test('The wrench parrot closes independently hinged steel fingers without stretching them',()=>{
 const a=actor(5),pivot=new Group(),body=new Group()
 a.root.scale.setScalar(.762);a.root.add(pivot);pivot.add(body)
 const carrier=toolLeg(a.root,1,1),mesh=carrier.leg.children[0]
 const point=new Vector3()
 for(const radius of [0,.005,.009,.017,.022,.037,.043,.073]){
  const d={perch:radius>0,supportRadius:radius,grade:0,rodYaw:0}
  let q
  for(let i=0;i<92;i++)q=step(a,i/120,d)
  pivot.position.set(0,.14,0)
  carrier.update(body,pivot,q,1,a)
  a.obj.updateMatrixWorld(true)
  const id=mesh.geometry.attributes.skinIndex
  const gap=new Array(11).fill(1)
  for(let i=0;i<id.count;i++){
   mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
   const h=radius?hypot(point.y+radius,point.z)-radius:point.y
   const j=id.getX(i)
   gap[j]=min(gap[j],h)
  }
  close(gap[2],0,.000026)
  for(let i=3;i<11;i++){
   close(mesh.skeleton.bones[i].scale.x,1)
   assert.ok(gap[i]>-.000085)
   if(!(i%2))assert.ok(gap[i]<.00067)
  }
 }
 carrier.dispose()
})

test('A running departure finishes the last planted stride before the first airborne frame',()=>{
 for(let b=0;b<=5;b++)for(const run of [false,true])for(const rate of [30,120]){
  const s=initial();s.open=true
  const dt=1/rate,a=actor(b)
  const f=new Flight({limits:[-60,0,-80,60,8,50],boxes:[],perches:[]},s,[0,0,0],b,[0,0],()=>{})
  const key={up:0,run,forward:1,right:0,down:0,assist:2}
  const when=Math.floor(rate*.537)
  let down=false,prior=[]
  for(let n=0;n<when+rate*.4;n++){
    if(n===when)f.flap()
    f.stepPhysics(dt,key,s)
    f.shoulders(dt)
    f.drive.perch=false
    a.obj.position.copy(f.p);a.obj.rotation.set(0,f.heading,0)
    const q=pose(a,n*dt,dt,f.fly,f.walk,f.fast,f.pitch,f.lean,f.glide,f.land,f.drive)
    if(f.fly)break
    down=false
    for(let j=0;j<2;j++){
      const leg=q.m.legs[j]
      const x=(j?1:-1)*ankle[b]+sideUnit[b]*leg.x,z=deepUnit[b]*leg.z
      const wx=f.p.x+x*cos(f.heading)+z*sin(f.heading)
      const wz=f.p.z+z*cos(f.heading)-x*sin(f.heading)
      const floor=q.m.hop<.002&&leg.lift<.031
      if(n>=when&&floor&&prior[j]?.floor)
        assert.ok(hypot(wx-prior[j].x,wz-prior[j].z)<.0019)
      prior[j]={floor,x:wx,z:wz}
      down||=floor
    }
  }
  assert.ok(f.fly&&down,'No final contact in '+b+' at '+rate+' Hz')
 }
})

test('A crosswind deflects the folded feet and braking exposes them before landing',()=>{
 for(let b=0;b<=5;b++){
  const a=actor(b)
  a.surround={across:.971,back:.066,rise:.2,rain:0,time:0}
  const d={rate:16,cruise:1,landingTime:2}
  let l
  for(let i=0;i<75;i++){
    a.surround.time=i/120
    l=step(a,i/120,d,true,false,.92).m.legs
  }
  assert.ok(l[0].crosswind>.21&&l[1].airReach>l[0].airReach+.192)
  const height=l[0].airReach
  d.brake=.81;d.cruise=.21
  for(let i=75;i<118;i++)l=step(a,i/120,d,true,false,.92).m.legs
  assert.ok(l[0].airReach>height+.27)
  l=step(a,1,{perch:false}).m.legs
  assert.ok(l.every(p=>!p.airReach&&!p.crosswind&&!p.peel))
 }
})

function guideLine(x,y,z,azimuth,slope,radius=.022){
 const q=new Vector3(x,y,z)
 const delta=new Vector3(cos(azimuth)*cos(slope),sin(slope),-sin(azimuth)*cos(slope)).multiplyScalar(1.2)
 const line={start:q.clone().addScaledVector(delta,-.5),delta,width:1.2,radius,label:'Ветка'}
 return {q,line,t:.5,label:line.label}
}
function guideBird(b=0,yaw=0){
 const s=initial();s.open=true
 const world={limits:[-60,0,-80,60,8,50],boxes:[],perches:[]}
 const f=new Flight(world,s,[0,1,0],b,[0,0],()=>{})
 f.seat={...guideLine(0,1,0,0,0),released:true,time:0};f.fly=false;f.yaw=yaw
 return {f,s}
}

test('A transfer keeps the old support during the crouch and opens over the tilted target',()=>{
 for(let b=0;b<=5;b++)for(const target of [
   [-.261,1.153,-.793,-1.177,.517,2.466],
   [.029,1.571,-.82,-.79,.641,.917],
   [0,1.173,-1.349,1.216,-.474,0],
   [.124,1.06,-.264,1.44,.362,.671]
 ]){
  const [x,y,z,angle,slope,look]=target
  const {f,s}=guideBird(b,look)
  const c=guideLine(x,y,z,angle,slope)
  assert.ok(f.settle(c.q.toArray(),null,c),'Failed to plan for '+target+' on bird '+b)
  const d=f.dock,point=new Vector3(),u=new Vector3()
  close(approachPoint(d,0,point).distanceTo(d.from),0)
  close(approachPoint(d,1,point).distanceTo(c.q),0)
  const normal=new Vector3(-cos(angle)*sin(slope),cos(slope),sin(angle)*sin(slope))
  const across=new Vector3(sin(angle),0,cos(angle))
  for(let i=1;i<125;i++){
   approachPoint(d,i/125,point)
   u.copy(point).sub(c.q)
   if(abs(u.dot(c.line.delta))>.72)continue
   const gap=hypot(u.dot(normal)+.022,u.dot(across))-.022
   assert.ok(gap>=-.00003,'A toe passed through the tilted support')
  }
  let load=0,flight=0
  for(let i=0;i<200&&f.dock;i++){
   f.stepPhysics(1/120,{},s)
   if(f.dock?.crouch){
    close(f.drive.grade,0);close(f.p.y,1)
    load++
   }else if(f.fly)flight++
  }
  assert.ok(load>3&&flight>8&&!f.fly)
  assert.equal(f.seat?.line,c.line)
  close(f.p.distanceTo(c.q),0)
  close(abs(f.drive.grade),abs(slope))
 }
})

test('A low ceiling allows a lateral approach when there is no room to clear the high end',()=>{
 const {f}=guideBird()
 const c=guideLine(0,1.173,-1.349,1.216,-.474)
 f.limits[4]=c.q.y+f.height+.104
 assert.ok(f.settle(c.q.toArray(),null,c))
 const point=new Vector3()
 let offset=0
 for(let k=0;k<=180;k++){
   const t=k/180
   approachPoint(f.dock,t,point)
   offset=max(offset,abs(point.x))
   assert.ok(point.y+f.height*(.844+.153*Math.min(1,Math.max(0,(t-.68)/.31)))<=f.limits[4]+.003)
 }
 assert.ok(offset>.073)
 assert.equal(thickness({...c.line,data:[]}),.022)
 const log=[]
 log.broadTop=true
 assert.equal(thickness({...c.line,data:log}),0)
})

test('An aborted landing releases a banked perch gradually and cannot pin a claw in midair',()=>{
 for(let b=0;b<=5;b++){
  const a=actor(b)
  const d={landingTime:.152,grade:.491,rodYaw:.74,reach:.47,supportRadius:.022}
  let l
  for(let i=0;i<22;i++){
   d.landingTime=.239-i/120
   d.reach=Math.min(1,i*.061)
   l=step(a,i/120,d,true).m.legs[0]
  }
  const axis=a.sway.axis,grade=a.sway.grade,point=l.point
  const fly={landingTime:2,supportRadius:0,reach:.015,cruise:.513}
  l=step(a,22/120,fly,true).m.legs[0]
  assert.ok(abs(a.sway.axis-axis)<.026&&abs(a.sway.grade-grade)<.021)
  assert.ok(abs(l.point-point)<.036)
  for(let i=23;i<68;i++){
   l=step(a,i/120,fly,true).m.legs[0]
   assert.ok(!l.pinned)
  }
  close(a.sway.axis,0);close(a.sway.grade,0)
  assert.ok(l.tuck>.86)
 }
})

test('A last-moment go-around unloads both feet at the actual contact, then folds them away',()=>{
 for(const b of [0,1,2,3,4,5]){
  const {f,s}=guideBird(b)
  const c=guideLine(0,1.173,-1.349,1.216,-.474)
  assert.ok(f.settle(c.q.toArray(),null,c))
  const a=actor(b),dt=1/120
  let interrupted=false,contact=0
  for(let n=0;n<226;n++){
   const k={assist:2}
   if(!interrupted&&f.fly&&f.dock&&f.drive.landingTime<.034){
     interrupted=true;f.flap();k.up=1
   }
   f.stepPhysics(dt,k,s)
   f.drive.perch=!!f.seat
   a.obj.position.copy(f.p);a.obj.rotation.set(0,f.heading,0)
   const {m}=pose(a,n*dt,dt,f.fly,f.walk,f.fast,f.pitch,f.lean,f.glide,f.land,f.drive)
   if(!interrupted)continue
   if(!f.dock&&!contact){
     contact=n
     assert.ok(f.fly&&!f.seat)
     close(f.p.distanceTo(c.q),0,.00027)
     for(const l of m.legs){
      assert.ok(l.tuck<.024&&l.lift<.014&&l.toeKick<.077)
      assert.ok(!l.pinned)
     }
   }
   if(contact&&n-contact===21){
     assert.ok(f.p.y>c.q.y+.017)
     assert.ok(m.legs.every(l=>l.tuck>.38))
     break
   }
  }
  assert.ok(contact)
 }
})

test('Curved approaches preserve incoming airspeed, miss the raised end and finish on the exact pad',()=>{
 for(let b=0;b<=5;b++)for(const target of [
   [-.053,1.624,-1.384,-.881,.502,.857,.26,.41,-2.287],
   [.151,.66,-1.75,1.212,-.502,.42,.52,-1.36,-2.58],
   [1.112,1.17,-.625,.042,-.497,-.422,1.29,-.144,-1.79],
   [.212,1.021,-.384,1.556,-.257,.542,.094,-.114,-.64]
 ]){
  const [x,y,z,az,slope,look,vx,vy,vz]=target
  const {f}=guideBird(b,look)
  f.fly=true;f.seat=null;f.v.set(vx,vy,vz)
  const c=guideLine(x,y,z,az,slope)
  assert.ok(f.settle(c.q.toArray(),null,c))
  const d=f.dock,point=new Vector3()
  const derivative=approachPoint(d,1e-6,point).sub(f.p).divideScalar(d.duration*1e-6)
  close(derivative.distanceTo(f.v),0,.0001)
  const normal=new Vector3(-cos(az)*sin(slope),cos(slope),sin(az)*sin(slope))
  const transverse=new Vector3(sin(az),0,cos(az))
  for(let n=1;n<155;n++){
   approachPoint(d,n/155,point).sub(c.q)
   if(abs(point.dot(c.line.delta))>.72)continue
   const gap=hypot(point.dot(normal)+.022,point.dot(transverse))-.022
   assert.ok(gap>=-.000031)
  }
  close(approachPoint(d,1,point).distanceTo(c.q),0)
 }
})
