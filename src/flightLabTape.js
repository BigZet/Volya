import * as T from 'three'
import {Bird} from './birds'
import {rollBody} from './stunts'
import {motionReel,labHz,labFrames,Pilot} from './flightLabMotion'
import {remex} from './flightSound'

const {min,max,abs,hypot}=Math
const delta=1/labHz
const point=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const matrixOrigin=o=>point().setFromMatrixPosition(o.matrixWorld)
const midpoint=(a,b)=>a.clone().lerp(b,.5)
const tilt=(a,b)=>Math.atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z))
const transform=(o,x,y,z)=>point(x,y,z).applyMatrix4(o.matrixWorld)
const length=11
function write(o,a,k){
 o.position.toArray(a,k);o.quaternion.toArray(a,k+3);o.scale.toArray(a,k+7)
 a[k+10]=+o.visible
}
function differs(o,a){
 const {position:p,quaternion:q,scale:s}=o
 return p.x!==a[0]||p.y!==a[1]||p.z!==a[2]||q.x!==a[3]||q.y!==a[4]||q.z!==a[5]||q.w!==a[6]||
  s.x!==a[7]||s.y!==a[8]||s.z!==a[9]||+o.visible!==a[10]
}
// Record transforms only after they first change. Dense feather geometry
// remains on the GPU. A backward seek restores joints, translucent lids,
// vanes and folded-wing material blending from exactly the same instant.
class BoneTrack{
 constructor(o){
  this.o=o
  this.initial=new Float64Array(length)
  this.values=null
  this.start=labFrames
  write(o,this.initial,0)
 }
 capture(i,rolling=false){
  if(!this.values){
   if(!differs(this.o,this.initial))return
   this.start=rolling?0:i
   this.values=new Float32Array(length*(labFrames-this.start))
   // A bone may first move after the live window has already wrapped.
   // Its earlier stored poses must still restore the exact bind pose.
   if(rolling)for(let k=0;k<min(i,labFrames);k++)this.values.set(this.initial,k*length)
  }
  write(this.o,this.values,length*(i%labFrames-this.start))
 }
 pose(i){
  const o=this.o,original=i<this.start,v=original?this.initial:this.values,k=original?0:length*(i-this.start)
  o.position.fromArray(v,k);o.quaternion.fromArray(v,k+3).normalize();o.scale.fromArray(v,k+7)
  o.visible=!!v[k+10]
 }
}
function shaders(actor){
 const vectors=new Set()
 const add=u=>{if(u?.value?.toArray&&u.value.fromArray)vectors.add(u.value)}
 for(const eye of actor.eyes||[]){add(eye.gaze);add(eye.veil)}
 for(const k of ['wind','movement','eddy'])add(actor.windFeathers?.[k])
 for(const surface of [actor.model?.material,actor.coat,actor.skin])add(surface?.userData?.molt)
 return [...vectors].map(v=>{
  const n=v.toArray().length,a=new Float32Array(labFrames*n)
  return {capture:i=>v.toArray(a,n*i),pose:i=>v.fromArray(a,n*i)}
 })
}
function movingObject(o){
 return o?.children?.find(v=>v.isSkinnedMesh)?.skeleton?.bones
}
function tip(w){
 if(w.rig){
  if(!w.pivot.visible)return null
  const p=w.rig.data[0]
  return p?.tip?point().subVectors(p.end,p.hinge).applyMatrix4(p.tip.matrixWorld):null
 }
 const bone=movingObject(w.pivot)?.[3]
 return bone?transform(bone,.254,0,0):null
}
function pad(a,k){
 const digit=a.digits?.[k]||a.legs?.[k]?.userData?.digits
 if(digit)return matrixOrigin(digit)
 const base=movingObject(a.legs?.[k]?.leg)?.[2]
 return base?matrixOrigin(base):point()
}
function marks(a){
 const eyes=a.eyes?.map(v=>matrixOrigin(v.pivot))||a.pins?.map(matrixOrigin)||[]
 const [leftEye,rightEye]=eyes
 const head=matrixOrigin(a.head)
 const eye=leftEye&&rightEye?midpoint(leftEye,rightEye):head.clone()
 const thorax=a.trunk?transform(a.trunk,0,.235,0):matrixOrigin(a.body)
 const [leftFoot,rightFoot]=[pad(a,0),pad(a,1)]
 const [leftWing,rightWing]=a.wings.map(tip)
 const tail=a.tail?matrixOrigin(a.tail):transform(a.body,0,-.17,.304)
 const eyeTilt=leftEye&&rightEye?tilt(leftEye,rightEye):0
 const span=leftWing&&rightWing?leftWing.distanceTo(rightWing):0
 const feet=midpoint(leftFoot,rightFoot)
 const axis=transform(a.head,0,0,-.114).sub(head).normalize()
 return {head,eye,leftEye,rightEye,thorax,tail,leftWing,rightWing,leftFoot,rightFoot,feet,axis,
  eyeTilt,span,blink:a.blink||0,bank:a.pose.bank,open:a.open,
  leg:a.pose.m.legs.map(v=>({lift:v.lift,toe:v.toe,curl:v.curl,rest:v.rest,pinned:v.pinned})),
  wing:a.pose.m.wings?.map(v=>({open:v.open})),flex:a.wings.map(remex),
  arrival:a.pose.r?.arrival,bounding:a.pose.m.bounding,gait:{active:a.footCycle?.active,returning:a.footCycle?.returning},
  chest:a.pose.tilt,phase:a.clock}
}
const directions=[point(1),point(0,1),point(0,0,1),point(1,1),point(1,-1),point(0,1,1),point(0,1,-1),point(1,0,1),point(1,0,-1)]
const extremal=new WeakMap()
function supportPoints(geometry){
 const cached=extremal.get(geometry)
 if(cached)return cached
 const pos=geometry.attributes.position
 const stride=Math.max(1,Math.floor(pos.count/6000))
 const result=new Set(),v=point()
 for(const direction of directions){
  let low=Infinity,high=-Infinity,a=0,b=0
  for(let i=0;i<pos.count;i+=stride){
   const value=v.fromBufferAttribute(pos,i).dot(direction)
   if(value<low){low=value;a=i}
   if(value>high){high=value;b=i}
  }
  result.add(a);result.add(b)
 }
 const list=[...result]
 extremal.set(geometry,list)
 return list
}
// Sample the *skinned* extremities. A static bind-pose bound would crop
// a wing during the upstroke or let a long tail go through the timeline.
function surfaces(a){
 const out=[]
 a.obj.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!o.geometry.attributes.position||o===a.fringe)return
  const geo=o.geometry
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  if(!o.isSkinnedMesh&&geo.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()<.021)return
  out.push({o,ids:supportPoints(geo)})
 })
 return out
}
function envelope(surfaces,markers){
 const box=new T.Box3()
 const p=point()
 for(const {o,ids} of surfaces){
  let visible=true
  for(let ancestor=o;ancestor;ancestor=ancestor.parent)if(!ancestor.visible){visible=false;break}
  if(!visible)continue
  for(const id of ids){
   o.getVertexPosition(id,p)
   box.expandByPoint(p.applyMatrix4(o.matrixWorld))
  }
 }
 for(const v of Object.values(markers))if(v?.isVector3&&v!==markers.axis)box.expandByPoint(v)
 return box
}
const up=point(0,1,0)
// Frame the whole stroke, including the next apex. Looking ahead and
// smoothing only the camera's envelope avoids pumping at wing frequency.
// The stored pose and all measurement points are never interpolated.
function framing(frames){
 const shells=frames.map((f,i)=>{
  const box=new T.Box3()
  for(let k=max(i-16,0);k<=min(i+16,frames.length-1);k++){
   const next=frames[k]
   if(next.bounds)box.union(next.bounds)
   if(next.points.leftWing)box.expandByPoint(next.points.leftWing)
   if(next.points.rightWing)box.expandByPoint(next.points.rightWing)
  }
  const x=max(box.max.x,-box.min.x)
  box.min.x=-x;box.max.x=x
  return box
 })
 for(const f of frames){
  const box=new T.Box3(point(),point())
  let weight=0
  for(let n=-17;n<=17;n++){
   const s=shells[max(0,min(f.i+n,frames.length-1))]
   const w=1+Math.cos(Math.PI*n/18)
   box.min.addScaledVector(s.min,w);box.max.addScaledVector(s.max,w);weight+=w
  }
  box.min.multiplyScalar(1/weight);box.max.multiplyScalar(1/weight)
  f.shell=box
 }
}
function follow(car,f){
 car.rotation.y=-f.heading
 car.position.copy(f.p).multiplyScalar(-1).applyAxisAngle(up,-f.heading)
}
function update(a,f,i,dt=delta){
 a.obj.position.copy(f.p);a.obj.rotation.set(0,f.heading,0)
 const t=i<0?(i+120)*delta:2+(f.time??i*delta)
 a.update(t,dt,f.fly,f.walk,f.fast,f.pitch,f.lean,f.glide,f.land,f.drive)
 const invert=f.drive.invert||0
 rollBody(a.obj,invert?Math.PI*invert:f.drive.twist,(a.b===5?.29:.31))
}
export class PoseTape{
 constructor(parent,b,skin,mode=0,weather=0,strength=100,room=0,other=false){
  this.live=mode===2
  if(this.live){
   this.pilot=new Pilot(b,weather,strength,room,other)
   this.reel=this.pilot.reel
   this.pilot.prime()
  }else this.reel=motionReel(b,mode,weather,strength)
  this.frames=this.reel.frames
  this.car=new T.Group()
  parent.add(this.car)
  const a=this.actor=new Bird(this.car,b,skin)
  a.phase=.681+b*.221
  a.target=[.041,-.131,.013];a.next=2.21
  this.tracks=[];this.uniforms=shaders(a)
  this.next=0;this.pre=-17;this.ready=false
  this.last=-1;this.isolated=-1
  this.bounds={ground:new T.Box3(),perch:new T.Box3(),air:new T.Box3()}
 }
 // Room resets keep the same skeleton, geometry, material uniforms and
 // bounded ring buffer. Only the flight integrator and take are new.
 retake(weather,strength,other){
  if(!this.live||!this.ready||!this.reel.room)return false
  const {b,room}=this.reel,a=this.actor
  this.pilot=new Pilot(b,weather,strength,room,other)
  this.reel=this.pilot.reel;this.frames=this.reel.frames
  this.pilot.prime()
  this.last=-1;this.next=0;this.pre=-24;this.ready=false
  a.actions={};a.clock=0;a.next=2.21;a.blink=0
  a.glance=[0,0,0];a.target=[.041,-.131,.013]
  for(const key of Object.keys(this.bounds))this.bounds[key].makeEmpty()
  return true
 }
 capture(f,dt=delta,save=true){
  const i=f.i,a=this.actor
  follow(this.car,f)
  update(a,f,i,dt)
  this.car.updateMatrixWorld(true)
  f.points=marks(a)
  if(!save)return
  if(!i&&!this.tracks.length){
   a.obj.traverse(o=>this.tracks.push(new BoneTrack(o)))
   this.surfaces=surfaces(a)
  }
  for(const track of this.tracks)track.capture(i,this.live)
  for(const channel of this.uniforms)channel.capture(f.slot??i)
  if(i%4===0){
   const kind=f.fly||f.points.open>.15||f.shift?'air':f.seat?'perch':'ground'
   f.bounds=envelope(this.surfaces,f.points)
   this.bounds[kind].union(f.bounds)
  }
 }
 stepLive(keys,dt=delta,save=true){
  const f=this.pilot.step(keys,dt,save)
  this.capture(f,dt,save)
  return f
 }
 seal(){
  if(!this.live||!this.ready)return
  const offset=this.frames[0].i
  while(this.reel.events.length&&this.reel.events.at(-1).i>this.frames.at(-1).i)this.reel.events.pop()
  for(const e of this.reel.events)e.i-=offset
  for(const f of this.frames)f.i-=offset
  this.live=false;this.pilot=null
  this.finish()
 }
 finish(){
  framing(this.frames)
  this.tracks=this.tracks.filter(t=>t.values)
  this.surfaces=null
 }
 advance(budget=12){
  if(this.ready)return true
  const stop=performance.now()+budget
  const a=this.actor
  do{
   if(this.pre<0){
    update(a,this.frames[0],this.pre++)
    continue
   }
   this.capture(this.frames[this.next])
   if(++this.next===this.frames.length){
    if(!this.live)this.finish()
    this.ready=true
    return true
   }
  }while(performance.now()<stop)
  return false
 }
 pose(i){
  const f=this.frames[i]
  if(this.live||this.last===i)return f
  this.last=i
  follow(this.car,f)
  const slot=f.slot??i
  for(const track of this.tracks)track.pose(slot)
  for(const channel of this.uniforms)channel.pose(slot)
  this.car.updateMatrixWorld(true)
  return f
 }
 dispose(){
  this.actor?.dispose()
  this.car.removeFromParent()
  this.tracks=[];this.uniforms=[];this.frames=[];this.actor=this.reel=this.car=this.pilot=null
 }
}
