import * as T from 'three'
import {V,mesh,group,canvasTex,tex} from './geo'
import {billTip} from './duetPose'
import {cafePier} from './nevaGullCafe'
import {gull} from './nevaGullRig'
import {cafe,gullNames,gullPose,gullMouth,orderIndex,clip,arc,obstacle,intercept} from './nevaGullRules'

const {sin,min,hypot}=Math
function throwSight(parent){
 const root=group(parent)
 const path=new T.BufferGeometry()
 const positions=new T.Float32BufferAttribute(new Float32Array(54*3),3)
 path.setAttribute('position',positions)
 const map=tex('gull-shots',()=>canvasTex(32,32,c=>{
  const bloom=c.createRadialGradient(16,16,2,16,16,16)
  bloom.addColorStop(0,'#fff');bloom.addColorStop(.42,'#fff');bloom.addColorStop(.57,'#ffffff8e')
  bloom.addColorStop(1,'#ffffff00')
  c.fillStyle=bloom;c.fillRect(0,0,32,32)
 }))
 const cream=new T.PointsMaterial({map,color:0xffdf8e,transparent:true,opacity:.874,size:.073,depthWrite:false})
 const points=new T.Points(path,cream)
 points.frustumCulled=false;root.add(points)
 const icona=new T.MeshBasicMaterial({color:0xffdf8e,transparent:true,opacity:.936,side:T.DoubleSide,depthWrite:false})
 const cone=mesh(root,new T.RingGeometry(.193,.221,32),icona)
 cone.castShadow=cone.receiveShadow=false
 root.visible=false
 return (shot,s,cam)=>{
  root.visible=!!shot
  if(!shot)return
  let n=0,cross,tip
  for(let j=0;j<54;j++){
   const t=.048+j*.035
   const p=arc(shot,t)
   tip=p
   if(t>.104)positions.setXYZ(n++,...p)
   cross=intercept(shot,t,s)
   if(cross||t>.09&&obstacle(p,t))break
  }
  positions.needsUpdate=true
  path.setDrawRange(0,n)
  cone.position.fromArray(tip)
  cone.quaternion.copy(cam.quaternion)
  cone.scale.setScalar(cross?1.661:.832)
  const hue=cross?0x63ffbf:0xffcb58
  cream.color.setHex(hue);icona.color.setHex(hue)
  return cross?.i
 }
}
function racks(parent,pastries){
 const pool=pastries.map(p=>{
  const rack=new T.InstancedMesh(p.geometry,p.material,48)
  rack.count=0;rack.frustumCulled=false;rack.castShadow=false;rack.receiveShadow=true
  rack.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(rack)
  return rack
 })
 const tmp=new T.Object3D()
 const foot=V()
 function drop(i,pos,r=.966,pitch=0,roll=0,yaw=0){
  const rack=pool[i]
  if(!rack||rack.count>=48)return
  tmp.position.copy(pos);tmp.rotation.set(pitch,yaw,roll,'YXZ');tmp.scale.setScalar(r)
  tmp.updateMatrix()
  rack.setMatrixAt(rack.count++,tmp.matrix)
 }
 function update(g,s,now,hit){
  for(const rack of pool)rack.count=0
  if(s&&!s.end){
   for(const [id,hold] of Object.entries(s.trays)){
    const actor=g.players.get(id)?.actor
    if(!actor?.head)continue
    if(id===g.id&&!g.flight.subject){
     foot.set(0,-.115,-.223).applyQuaternion(g.cam.quaternion).add(g.cam.position)
     drop(hold.kind,foot,.354,g.flight.pitch+.437,0,g.flight.yaw)
    }else{
     billTip(actor,foot);actor.head.localToWorld(foot)
     foot.y-=.036
     drop(hold.kind,foot,.746,.334,1.392)
    }
   }
   for(const toss of s.toss){
    const t=clip((now-toss.t)*.001,0,3.54)
    const p=arc(toss,t)
    if(p[1]<.262||t>3.491)continue
    drop(toss.kind,foot.fromArray(p),1.122,t*5.22,.241*sin(t*4.77),t*4.97)
   }
   for(let i=0;i<3;i++){
    const bite=hit[i],t=bite?(now-bite.now)*.001:1
    if(t>=.561)continue
    const p=gullMouth(i,now,s)
    const u=clip(t/.232)
    foot.fromArray(bite.p).lerp(V(...p),u)
    drop(orderIndex(s.turn,i),foot,1.126*(1-clip((t-.213)/.316)),.866-u*.477,.721)
   }
  }
  for(const obj of pool){
   obj.visible=obj.count>0
   if(obj.visible)obj.instanceMatrix.needsUpdate=true
  }
 }
 return update
}
export function gullStage(w,m){
 const pastries=cafePier(w,m)
 const cargo=racks(w.live,pastries)
 const sight=throwSight(w.live)
 const guests=gullNames.map((name,i)=>gull(w,i))
 const hit=[],poses=[]
 let shift=null
 const origin=V(...cafe),last=V()
 function motion(t,dt,s,p,now){
  const d=origin.distanceTo(p)
  const step=p.distanceTo(last)
  const speed=step>1.237?0:step/Math.max(.006,dt)
  last.copy(p)
  if(d>87){
   for(const a of guests){a.obj.visible=false;a.startle=0}
   return
  }
  for(let i=0;i<3;i++){
   const q=gullPose(i,now,shift)
   // Scatter idle birds from a low swoop. During service their exact flight
   // paths are shared with the host for fair catches by all team members.
   if(!shift||shift.end){
    const animal=guests[i]
    const x=q.p[0]-p.x,z=q.p[2]-p.z
    const distance=hypot(x,q.p[1]-p.y-.181,z)
    if(distance<.643||speed>3.113&&distance<2.541)animal.flush=now+1344
    const near=now<(animal.flush||0)?1:0
    animal.startle=(animal.startle||0)+(near-(animal.startle||0))*(1-Math.exp(-dt*(near?3.116:1.764)))
    const spring=animal.startle*animal.startle*(3-2*animal.startle)
    q.p[1]+=spring*2.446
    q.rest*=1-clip(animal.startle*2.411)
    q.p[0]+=spring*(i===0?-.761:.743)
    q.p[2]-=spring*(.671+sin(t*.583)*.364)
    q.pitch+=spring*.111
   }
   poses[i]=q
   guests[i].pose(q,p,now*.001,min(.081,dt),hit[i])
  }
 }
 w.tick(motion)
 return {guests,poses,hit,sight,
  set(s){shift=s},
  bite(m){hit[m.i]={...m,time:m.now*.001}},
  frame(g,s,now){shift=s;cargo(g,s,now,hit)}
 }
}
