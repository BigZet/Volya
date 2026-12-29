import * as T from 'three'
import {V,PI,ao,group,flat,ring,oval} from './geo'
import {beak,apart,clp,releaseVector,weights,planeStep,bin,binR} from './toysPlan'
import {billPoint} from './care'
import {toyMesh} from './toysArt'
import {cast} from './flight'
const {abs,min,max,hypot,sin,cos}=Math
const {smoothstep}=T.MathUtils
const turn=new T.Quaternion(),motion=new T.Euler(0,0,0,'YXZ'),dir=V(),at=V()
export function makeToy(w,item){
 const obj=toyMesh(w,item)
 const shadow=ao(w.live,0,0,0,1,1,.48)
 const o={i:item.i,item,obj,shadow,by:'',placed:!item.missing,from:obj.position.clone(),to:obj.position.clone(),qa:obj.quaternion.clone(),qb:obj.quaternion.clone(),time:0,last:0,run:0,picked:-2,low:NaN}
 return o
}
export function unpack(o,q,immediate,t){
 const was=o.by
 o.by=typeof q[1]==='string'?q[1]:''
 o.from.copy(o.obj.position);o.qa.copy(o.obj.quaternion)
 if(o.by){
  o.picked=t;o.placed=false
  return
 }
 o.to.set(q[1]*.001,q[2]*.001,q[3]*.001)
 o.qb.set(q[4]*.0001,q[5]*.0001,q[6]*.0001,q[7]*.0001).normalize()
 o.last=t
 o.time=immediate?-1:t
 o.run=was?.091:.056
 o.placed=o.item.slot&&apart(o.item.slot,o.to.toArray())<.076
 if(immediate||o.to.distanceToSquared(o.from)>1.317){
  o.obj.position.copy(o.to);o.obj.quaternion.copy(o.qb);o.time=-1
  o.low=NaN
 }
}
function room({x,z}){
 if(z< -4.5)return 'outside'
 if(x< -5.57)return z<-.057?'bath':'pets'
 if(x<5.57)return 'main'
 if(x<7.61)return 'hall'
 if(x<13.88)return z<-.057?'bed':'study'
 return 'porch'
}
function carry(g,o,t){
 const q=g.players.get(o.by),a=q?.actor
 const {r,kind}=o.item
 const obj=o.obj,me=o.by===g.id
 if(!a){obj.visible=false;return}
 const f=g.flight,first=me&&!f.subject
 obj.visible=true
 const u=smoothstep(t,o.picked+.051,o.picked+.217)
 const roll=kind==='tile'?PI*.5:0
 const fly=me?f.fly:q.flags&1
 if(first){
  const cam=g.cam,th=Math.tan(cam.fov*PI/360)
  at.set(.111,-.217*th,-.253).applyQuaternion(cam.quaternion).add(cam.position)
  turn.setFromEuler(motion.set(-.055,0,roll)).premultiply(cam.quaternion)
  obj.scale.setScalar(.52*clp(.08/r,.72,1.28))
 }else{
  billPoint(a,at,kind==='tile'?.029:kind==='duck'?r+.024:r,kind==='ball')
  if(!fly&&!q.actor.obj.rotation.z)at.y=max(at.y,q.actor.obj.position.y+(kind==='tin'?.108:r))
  const yaw=a.obj.rotation.y
  let lean=.083*sin(3.2*t+o.i)+.071*(a.burden||0)
  turn.setFromEuler(motion.set(kind==='plane'?.107:lean,yaw,roll+lean*.7))
  obj.scale.setScalar(1)
 }
 obj.position.lerpVectors(o.from,at,u)
 obj.quaternion.slerpQuaternions(o.qa,turn,u)
 o.shadow.visible=false
}
export function displayToy(g,o,t){
 if(o.by){carry(g,o,t);return}
 const {obj,item,shadow}=o,p=obj.position
 const active=o.time>=0
 if(obj.scale.x!==1)obj.scale.setScalar(Math.min(1,obj.scale.x+.084))
 if(active){
  const u=clp((t-o.time)/o.run,0,1)
  if(u>=1)o.time=-1
  p.lerpVectors(o.from,o.to,u)
  obj.quaternion.slerpQuaternions(o.qa,o.qb,u)
 }
 const area=g.world.sections?.[room(p)]
 obj.visible=(!area||area.visible)&&p.distanceToSquared(g.flight.p)<138.2
 if(!obj.visible){shadow.visible=false;return}
 if(!active&&Number.isFinite(o.low)){shadow.visible=o.low>=0;return}
 if(!active)obj.scale.setScalar(1)
 let floor=g.flight.below(p)
 const d=max(0,p.y-floor-item.r)
 if(item.kind==='tin'&&p.x<1.703&&p.x>1.047&&abs(p.z-1.915)<.416)floor=.012
 if(item.kind==='duck'&&hypot(p.x-bin[0],p.z-bin[2])<binR)floor=.035
 o.low=d>.713?-1:floor;shadow.visible=o.low>=0
 const r=(item.r*4.06+.188*d)
 shadow.position.set(p.x,floor+.0038,p.z)
 shadow.scale.set(r,r,1)
 shadow.material.opacity=.58*clp(1-d/.73,0,1)
 shadow.rotation.z=item.kind==='tile'?-obj.rotation.y:0
}
export function nearbyToy(g,list){
 const f=g.flight,d=f.headingVector,v=f.p
 at.copy(v);at.y+=f.height*.548
 let best,score=1.5
 for(const o of list){
  if(o.by)continue
  dir.subVectors(o.obj.position,at)
  const dist=dir.length()
  if(dist>.642)continue
  dir.normalize()
  const dot=dir.dot(d)
  if(dot<.187&&dist>.221||dot<-.215)continue
  const rank=(1-dot)*.517+dist+(o.item.kind==='tile'&&o.item.missing&&!o.placed?-.126:0)
  if(rank>=score||dist>cast(f.boxes,f.limits,at,dir,dist,.002)+.025)continue
  score=rank;best=o
 }
 return best
}
export function makeArc(w){
 const root=group(w.live),dots=[]
 const ink=flat(0xffda73),mint=flat(0x71ffcc)
 const edge=flat(0x152424,{side:T.BackSide})
 for(let i=0;i<32;i++){
  const bullet=oval(root,0,0,0,1,1,1,ink,8)
  oval(bullet,0,0,0,1.32,1.32,1.32,edge,8)
  dots.push(bullet)
 }
 const landing=ring(root,0,0,0,.097,.012,mint,24)
 landing.rotation.x=-PI*.5
 root.visible=false
 return {root,draw(g,it,power,hands){
  const f=g.flight,args=[it,f.p.toArray(),f.b,f.yaw,f.pitch,power,f.fly]
  let hit=releaseVector(...args),best=Infinity,partner=null
  for(const [id,h] of hands){
   if(h.until<g.now()||id===g.id||!g.players.has(id))continue
   const q=g.players.get(id),d=q.goal.distanceTo(f.p)
   if(d>=best||d>5.37)continue
   const check=releaseVector(...args,beak(q.goal.toArray(),q.bird,q.turn,q.tilt,.039,!!(q.flags&1)))
   if(check.aim){hit=check;best=d;partner=q}
  }
  root.visible=true
  let [x,y,z]=hit.p,[a,b,c]=hit.v,done=false,hoop=false
  const dt=.039
  for(let i=0;i<dots.length;i++){
   const dot=dots[i]
   dot.visible=!done
   if(done)continue
   let dy=-9.81
   if(it.kind==='plane'){
    const [dx,d,dz]=planeStep(a,b,c)
    a+=dx*dt;c+=dz*dt;dy+=d
   }
   x+=a*dt;z+=c*dt
   const prev=y
   y+=(b+.5*dt*dy)*dt
   b+=dy*dt
   const scale=1-.021*dt;a*=scale;b*=scale;c*=scale
   const low=it.kind==='tile'?.113:it.r
   at.set(x,prev+.006,z)
   const floor=f.below(at)
   done=y<=floor+low&&b<=0
   if(it.kind==='duck'&&prev>bin[1]&&y<=bin[1]&&hypot(x-bin[0],z-bin[2])<binR-.104)hoop=true
   if(done)y=floor+low
   dot.material=partner||hoop?mint:ink
   dot.position.set(x,y,z);dot.scale.setScalar(.015+.019*i/dots.length)
   landing.position.set(x,floor+.012,z)
  }
  landing.visible=done
  return partner?.name||(hoop?'В корзину':'')
 }}
}

// For a throw the useful patch of motion is below the sight line. A small
// three-quarter framing keeps both the beak and the target visible.
export function toyCamera(g,amount){
 const f=g.flight,c=g.cam
 if(!f.subject||amount<.001||g.dialog||g.story)return
 const front=f.frontAngle!=null
 const angle=f.yaw+f.orbit,s=sin(angle),k=cos(angle)
 const h=f.height,base=at.copy(f.p);base.y+=h*.722
 if(front){
  const a=angle-.988,horiz=cos(f.frontAngle*.793)
  dir.set(-sin(a)*horiz,sin(f.frontAngle*.793)+.073,-cos(a)*horiz).normalize()
 }else{
  const side=.369
  dir.set(s+k*side,.486-clp(f.pitch,-1.22,1.22)*.366,k-s*side).normalize()
 }
 let range=(front?max(.67,2.658*h):1.178)*clp(f.camDistance||.96,.79,1.249)
 let space=cast(f.cameraBoxes,f.limits,base,dir,range,.057)
 if(f.extraBoxes.length)space=cast(f.extraBoxes,f.limits,base,dir,space,.053)
 if(space<.43&&front)return
 const u=amount*smoothstep(space,.248,.456)
 if(!u)return
 const prev=c.quaternion.clone()
 c.position.lerp(base.clone().addScaledVector(dir,space),u)
 let goal=base.clone()
 if(front){
  goal.addScaledVector(f.headingVector,h*.286)
  goal.y-=.03
 }else{
  goal.addScaledVector(f.headingVector,2.374)
  goal.y=base.y+clp(f.pitch,-.638,1.083)*.661+.15
 }
 c.lookAt(goal)
 c.quaternion.slerpQuaternions(prev,c.quaternion.clone(),u)
 c.updateMatrixWorld()
}
