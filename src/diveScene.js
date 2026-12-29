import * as T from 'three'
import {V,C,PI,TAU,group,dispose} from './geo'
import {heights} from './flight'
import {detailLevel} from './birdLod'
import {clamp,curve,blend,wrap,ease,smoothAngle,delta,distance,horizontal,near,heading,along,add,sub,length,normal,
 offset,drydock,nowSeconds,pulleys,hatchOpen,glass} from './diveRules'
import {cameraLine} from './diveSound'
import {divingKit,dapple} from './diveMaterials'
import {glasshouse} from './diveGlass'
import {lightWater,hullWake} from './diveWater'
import {reefGarden} from './diveLagoon'
import {steamer} from './diveShip'
import {equipment} from './divePort'
import {hull} from './diveHull'
import {school} from './diveFish'
import {instruments} from './diveTools'
const {cos,sin,abs,pow,hypot}=Math

function extrapolate(v,last,dt,age,allow=true){
 if(!v||!last||distance(v.q,last.q)>2.683)return v
 const next=allow&&v.v?add(v.q,v.v,age):v.q
 const hz=v.line?.type==='capstan'?27.4:23.7
 const f=1-Math.exp(-dt*hz)
 const out={...v,q:along(last.q,next,f),yaw:smoothAngle(last.yaw,wrap(v.yaw+(v.w||0)*age),dt,hz)}
 for(const k of ['bank','tilt','rpm'])if(k in v)out[k]=blend(last[k],v[k],f)
 return out
}
export function instrumentsData(d,prev,dt,age){
 if(!prev||d.sid!==prev.sid||d.phase!==prev.phase)return d
 const allow=d.phase!=='inquest'&&d.phase!=='feast'
 const crew=d.crew.map(u=>extrapolate(u,prev.crew.find(w=>w.id===u.id),dt,age,allow))
 return {...d,crew,fish:extrapolate(d.fish,prev.fish,dt,age,allow),cargo:extrapolate(d.cargo,prev.cargo,dt,age,allow)}
}
class SubCamera{
 constructor(){
  this.cam=new T.PerspectiveCamera(59,1,.022,96)
  this.reset()
 }
 reset(){
  this.height=0;this.orbit=0;this.distance=1;this.mode=0;this.drag=0;this.resetPosition()
 }
 resetPosition(){this.look=this.eye=null;this.anchor=''}
 rotate(dx,dy,t){
  this.orbit=wrap(this.orbit-dx*.004382)
  this.height=clamp(this.height+dy*.00412,-.831,.811)
  this.drag=t
 }
 zoom(direction){this.distance=clamp(this.distance+direction*.109,.61,1.362)}
 cycle(){this.mode=(this.mode+1)%3;this.resetPosition();this.height=this.orbit=0}
 frame(g,d,u,t,now,dt){
  const k=this.cam,zoom=this.distance
  const mode=this.mode
  const eye=u.q
  const hatch=hatchOpen(d,now),tow=u.line?.type==='cargo'
  let pos,look,fov=mode===1?73:mode===2?47:tow?62:58
  const id=[mode,d.phase,!!u.line].join('/')
  if(id!==this.anchor){this.anchor=id;this.eye=this.look=null}
  const elapsed=t-this.drag
  if(elapsed>1.82&&mode!==2){
   this.orbit=ease(this.orbit,0,dt,3.447)
   this.height=ease(this.height,0,dt,2.966)
  }
  if(d.phase==='feast'||d.phase==='result'){
   const a=.883+sin(t*.346)*.329
   pos=[drydock[0]+5.461*cos(a),drydock[1]+1.378,drydock[2]+4.457*sin(a)]
   look=add(drydock,[.264,.687,0]);fov=47
  }else if(d.phase==='inquest'){
   pos=[-4.348+1.273*sin(t*.126),8.567,6.664]
   look=[3.278,4.417,.276];fov=56
  }else if(mode===1){
   pos=offset(eye,u.yaw,0,.496,-.029)
   look=offset(pos,u.yaw+this.orbit,0,4*Math.tan(u.tilt-.032-this.height),4)
  }else if(u.line?.type==='capstan'&&mode===0){
   const q=pulleys[u.line.i].q
   const yaw=heading(eye,q)+this.orbit
   pos=offset(q,yaw,0,4.807*zoom,-4.883*zoom)
   pos=cameraLine(eye,pos,hatch)
   look=along(q,eye,.39)
   fov=61
  }else{
   const face=mode===2
   const yaw=u.yaw+this.orbit+(face?PI:0)
   const distance=(face?3.251:tow?6.751:4.827)*zoom
   const pitch=(face?.207:tow?.476:.316)+this.height
   const shift=face?.228:0
   pos=cameraLine(eye,offset(eye,yaw,shift,distance*sin(pitch),-distance*cos(pitch)),hatch)
   look=offset(eye,yaw,0,(face?.253:tow?-.568:.193)-.201*this.height,face?.026:.886)
   if(tow&&d.cargo&&distance>3.1)look=along(look,d.cargo.q,.173)
   if(u.turbo)fov+=4.13
  }
  const instant=!this.eye||distance(this.eye,pos)>4.717||mode===1
  if(instant){this.eye=pos;this.look=look}
  else{
   const factor=1-Math.exp(-dt*(mode===2?14.116:u.line?11.8:13.17))
   this.eye=along(this.eye,pos,factor)
   this.look=along(this.look,look,1-Math.exp(-dt*19.714))
   if(mode!==1&&d.phase!=='feast'&&d.phase!=='result'&&d.phase!=='inquest')this.eye=cameraLine(eye,this.eye,hatch)
  }
  const aspect=g.canvas.width/g.canvas.height
  if(abs(k.fov-fov)>.003||abs(k.aspect-aspect)>.001){
   k.fov=instant?fov:ease(k.fov,fov,dt,7.99)
   k.aspect=aspect;k.updateProjectionMatrix()
  }
  const near=distance(this.eye,eye)
  k.position.fromArray(this.eye)
  k.lookAt(...this.look)
  const hit=clamp(1-(now-u.hit)/311)
  const impact=hit*sin((now-u.hit)*.043)
  k.rotateZ((mode===1?u.bank*.631:0)+impact*.022)
  k.updateMatrixWorld(true)
  return mode!==1&&near<1.334
 }
}
export class Aquarium{
 constructor(g){
  this.g=g
  this.scene=new T.Scene()
  this.sight=new SubCamera()
  this.cam=this.sight.cam
  this.scene.add(this.cam)
  this.boats=new Map()
  this.pilots=[]
  this.water=lightWater(this.scene,g.world,g.canvas,g.renderer.shadowMap.enabled===false)
  const m=this.m=divingKit()
  const z=this.stage=group(this.scene)
  this.outside=glasshouse(z,m,g.world)
  this.garden=reefGarden(z)
  this.ship=steamer(z,m)
  this.port=equipment(z,m)
  this.fish=school(z,m)
  this.tools=instruments(z,m)
  dapple(z,this.water.time)
 }
 boat(slot){
  if(!this.boats.has(slot)){
   const v=hull(this.scene,slot,this.m,this.water.time)
   v.wake=hullWake(v.boat,this.water.time,this.water.pixels)
   this.boats.set(slot,v)
  }
  return this.boats.get(slot)
 }
 event(m){this.tools.event(m)}
 frame(d,now,dt){
  const {g}=this,u=d.crew.find(v=>v.id===g.id)
  if(!u)return
  const t=nowSeconds(d,now)
  this.d=d
  this.water.update(d,u,t,now)
  this.outside.update(d,now,dt)
  this.ship.update(d,t,now,dt)
  this.port(d,t,now)
  this.fish.update(d,t,now,dt)
  this.tools.update(d,t,now)
  const clip=this.sight.frame(g,d,u,g.t,now,dt)
  for(const v of this.boats.values())v.root.visible=false
  for(const v of d.crew){
   if(v.offline)continue
   const me=v.id===g.id
   const boat=this.boat(v.slot)
   boat.root.visible=!(me&&clip)&&d.phase!=='feast'&&d.phase!=='result'
   if(!boat.root.visible)continue
   boat.update(v,t,dt,me?this.sight.mode:0)
   boat.wake(v)
  }
 }
 // Borrow the existing animated body, plumage, hat and eye rig for this
 // single render pass. Restore everything before the next overworld tick.
 begin(){
  if(!this.d)return
  if(this.pilots.length)this.after()
  for(const v of this.d.crew){
   if(v.offline)continue
   const b=this.boats.get(v.slot)
   if(!b?.root.visible||v.id===this.g.id&&this.sight.mode===1)continue
   const a=this.g.players.get(v.id)?.actor
   if(!a?.obj?.parent)continue
   const o=a.obj
   this.pilots.push({o,a,tier:a.detailTier??0,origin:o.parent,position:o.position.clone(),quaternion:o.quaternion.clone(),scale:o.scale.clone(),visible:o.visible})
   const range=this.cam.position.distanceTo(b.root.position)
   detailLevel(a,range<2.1?0:range<4.2?1:range<8.614?2:3)
   b.pilot.add(o)
   o.position.set(0,0,0);o.quaternion.identity()
   o.scale.multiplyScalar((v.bird===5?.451:.426)/(heights[v.bird]||.3))
   o.visible=true;o.updateMatrix()
  }
  return {scene:this.scene,cam:this.cam}
 }
 after(){
  for(const k of this.pilots){
   k.origin.add(k.o)
   k.o.position.copy(k.position);k.o.quaternion.copy(k.quaternion)
   k.o.scale.copy(k.scale);k.o.visible=k.visible
   detailLevel(k.a,k.tier)
   k.o.updateMatrix();k.o.updateWorldMatrix(true,true)
  }
  this.pilots.length=0
 }
 close(){
  this.after()
  this.fish.dispose();this.outside.dispose();this.water.dispose()
  this.scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
  dispose(this.scene)
  this.boats.clear()
 }
}
