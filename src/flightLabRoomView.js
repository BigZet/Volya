import * as T from 'three'
import {V,PI,TAU,rng,ao,dispose} from './geo'
import {firstPerson} from './birds'
import {prefs} from './ui'
import {cast} from './flight'
import {TipSmoke} from './tipSmoke'
import {WindSight} from './windSight'
import {monitorFlight} from './sound'
import {buildFlightRoom} from './flightLabBuilding'
import {rooms,aimRoomRail} from './flightLabRooms'
import {TunnelTracers} from './tunnelTracers'

const {max,min,sin,cos}=Math
const {damp,clamp}=T.MathUtils
const up=V(0,1,0)
const d=V(),target=V(),from=V(),to=V()
// The tunnel tufts represent the moving air mass, in world space.
// They stop in a vacuum, independently of the velocity of the bird.
class Trails{
 constructor(scene,def){
  this.def=def
  const n=458,next=rng(7951),g=new T.BufferGeometry()
  const tracks=this.points=new Float32Array(n*3)
  const colour=new Float32Array(n*6)
  this.positions=new Float32Array(n*6)
  for(let i=0;i<n;i++){
   tracks[i*3]=next()*def.w-def.w*.5;tracks[i*3+1]=.173+next()*(def.h-.346);tracks[i*3+2]=next()*def.l-def.l*.5
   const c=new T.Color(i%5?0xa4ecf7:0xffcb75)
   colour.set([c.r*.132,c.g*.165,c.b*.181,c.r,c.g,c.b],i*6)
  }
  g.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage))
  g.setAttribute('color',new T.BufferAttribute(colour,3))
  const m=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.617,depthWrite:false,blending:T.AdditiveBlending})
  const obj=this.obj=new T.LineSegments(g,m)
  obj.frustumCulled=false;scene.add(obj)
  this.offset=V();this.last=V()
  this.tracers=new TunnelTracers(def,tracks,this.positions)
 }
 step(f,dt,visible){
  const field=f.world.airAt
  if(field?.wake||field?.jet){
    this.obj.visible=visible
    if(visible){
      this.tracers.step(f)
      this.obj.geometry.attributes.position.needsUpdate=true
    }
    return
  }
  this.tracers.previous=null
  const {w,h,l}=this.def,q=this.last
  q.copy(f.wind)
  if(!f.fly&&f.world.airAt)f.world.airAt(f.p,f.airTime,{start:504000},q)
  this.obj.visible=visible&&q.lengthSq()>.025
  if(!this.obj.visible)return
  const array=this.positions,phase=this.offset.addScaledVector(q,dt)
  const mod=(a,z)=>a-z*Math.floor(a/z)
  const a=this.points
  for(let i=0;i<a.length;i+=3){
   const x=mod(a[i]+phase.x+w*.5,w)-w*.5
   const y=mod(a[i+1]+phase.y,h)
   const z=mod(a[i+2]+phase.z+l*.5,l)-l*.5
   const lag=.102+.048*sin(i*.774)
   array[2*i]=x-q.x*lag
   array[2*i+1]=y-q.y*lag
   array[2*i+2]=z-q.z*lag
   array[2*i+3]=x;array[2*i+4]=y;array[2*i+5]=z
  }
  this.obj.geometry.attributes.position.needsUpdate=true
 }
}
function roomLights(scene,def){
 const small=def.id===1,lab=def.id===3
 const sky=new T.HemisphereLight(lab?0xd4e7ef:0xfffdf5,small?0xffe4c9:0xc2ded9,small?1.468:lab?1.734:1.528)
 const key=new T.DirectionalLight(small?0xffeedc:0xfaf8f3,small?2.281:lab?2.133:2.195)
 const rim=new T.DirectionalLight(lab?0xb7e8ff:0xe9f9ff,small?1.137:1.215)
 const under=new T.DirectionalLight(small?0xffebcc:0xfef1dc,small?.435:.587)
 rim.position.set(1.47,1.116,-1.69)
 under.position.set(-.252,-.429,.693)
 scene.add(sky,key,key.target,rim,under)
 const r=small?5.25:3.165,cam=key.shadow.camera
 Object.assign(cam,{left:-r,right:r,bottom:-r,top:r,near:.063,far:24})
 cam.updateProjectionMatrix()
 key.shadow.mapSize.set(small?1536:1024,small?1536:1024)
 key.shadow.bias=-.000087;key.shadow.normalBias=.00148;key.shadow.radius=3
 key.castShadow=true
 return key
}
function observer(camera,f,view,zoom,dt,room){
 // Additional tracking cameras leave the game's view vector untouched.
 const top=view===4
 const radius=(f.fly?f.height*5.87:f.height*3.59)*zoom*max(1,1.191/camera.aspect)
 const yaw=f.heading+(top?0:-PI*.5)+f.orbit
 const pitch=clamp((top?1.502:.082)+f.orbitPitch,-1.33,1.536)
 target.copy(f.p);target.y+=f.height*(f.fly?.586:.492)
 d.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
 let length=cast(f.cameraBoxes,f.limits,target,d,radius,.062)
 if(length<.33){
  d.y=max(d.y,1.36);d.normalize()
  length=cast(f.cameraBoxes,f.limits,target,d,radius,.062)
 }
 room.arm=min(length,damp(room.arm||radius,length,9,dt))
 camera.position.copy(target).addScaledVector(d,room.arm)
 camera.lookAt(target)
 camera.fov=top?58:54
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 f.subject=true;f.occlude=false
}
class ContactShadow{
 constructor(scene){
  this.layers=Array.from({length:6},()=>ao(scene,0,0,0,.2,.3,.38))
 }
 draw(f,sample){
  const q=sample.points,b=f.height
  for(const s of this.layers)s.visible=false
  if(f.p.y>2.91||!f.subject)return
  const axis=sample.heading
  const paint=(slot,point,w,l,strength,reach,angle=0)=>{
   if(!point)return
   const o=this.layers[slot]
   to.copy(point).applyAxisAngle(up,axis).add(f.p)
   const h=max(0,to.y)
   if(h>=reach)return
   o.visible=true;o.position.set(to.x,.0038+slot*.00013,to.z)
   o.rotation.set(-PI*.5,axis+angle,0,'YXZ')
   const spread=.51*h
   o.scale.set(w+spread,l+spread,1)
   const t=h/reach
   o.material.opacity=strength*(1-t*t*(3-2*t))/(1+3.46*h)
  }
  paint(0,q.thorax,b*1.03,b*1.86,.456,2.904)
  paint(1,q.tail,b*.711,b*1.42,.273,.797)
  paint(2,q.leftFoot,b*.321,b*.388,.536,.19)
  paint(3,q.rightFoot,b*.321,b*.388,.536,.19)
  for(let k=0;k<2;k++){
   const p=k?q.rightWing:q.leftWing
   if(!p)continue
   paint(k+4,from.lerpVectors(q.thorax,p,.648),b*.498,b*1.287,.391,1.396,
    Math.atan2(p.x-q.thorax.x,p.z-q.thorax.z))
  }
 }
}
export class RoomView{
 constructor(tape,skin){
  this.def=rooms[tape.reel.room]
  const scene=this.scene=new T.Scene()
  const indoor=this.def.id===1,tunnel=this.def.id===3
  const cam=this.cam=new T.PerspectiveCamera(73,1,.012,261)
  scene.add(cam)
  scene.background=new T.Color(indoor?0xf9efdf:tunnel?0x344c5c:0xc9dce1)
  if(!indoor)scene.fog=new T.FogExp2(tunnel?0x43707e:0xc9dce1,tunnel?.0075:.00327)
  this.key=roomLights(scene,this.def)
  this.building=buildFlightRoom(scene,this.def)
  const f=tape.pilot.flight
  this.bill=firstPerson(cam,f.b,skin)
  this.bill.rotation.y=0
  this.shadow=new ContactShadow(scene)
  this.sight=new WindSight(scene,f.zone)
  this.trace=new TipSmoke(scene)
  if(tunnel)this.tufts=new Trails(scene,this.def)
  this.player={id:'review',actor:tape.actor,bird:f.b}
  this.game={s:tape.pilot.s,world:f.world,flight:f,cam,players:new Map([[this.player.id,this.player]]),id:this.player.id,studio:true}
  this.cameraConfig={...prefs}
  this.lastFrame=-1
  this.peck=-100
 }
 move(name,tape){
  const q=(tape.pilot.i+119)/60
  tape.actor.move?.(name,q)
  if(name==='peck')this.peck=q
 }
 retake(tape){
  this.game.flight=tape.pilot.flight
  this.game.world=tape.pilot.flight.world
  this.game.s=tape.pilot.s
  this.aim=null;this.lastFrame=-1;this.peck=-100;this.arm=0
  this.sight.u.drift.value.set(0,0,0)
  this.sight.u.flow.value.y=0
  this.tufts?.offset.set(0,0,0)
 }
 perch(m,tape){
  const f=tape.pilot.flight
  if(f.dock)return
  if(f.seat){f.flap();return}
  const choice=this.aim||aimRoomRail(f,this.cam,m.viewMode===0)
  if(choice&&f.settle(choice.q.toArray(),null,choice))return
  if(!m.bare)m.ui.flash(this.def.id===1?'Подлетите ближе и наведитесь на жёрдочку':'Для посадки тормозите и опускайтесь на пол')
 }
 updateCamera(f,t,m,dt){
  const cfg=this.cameraConfig
  cfg.cam=m.viewMode<3?m.viewMode:1
  cfg.zoom=m.roomZoom
  f.camera(this.cam,dt,cfg,t-this.peck)
  if(m.viewMode>2)observer(this.cam,f,m.viewMode,m.roomZoom/100,dt,this)
  this.aim=aimRoomRail(f,this.cam,m.viewMode===0)
 }
 render(renderer,tape,m){
  const {cam,game,scene,bill,def,key}=this
  const f=game.flight,a=tape.actor,car=tape.car
  const sample=tape.pilot.latest,first=this.lastFrame<0
  const dt=first?1/60:clamp(sample.time-this.lastFrame,.0001,.089),t=sample.time+2
  this.lastFrame=sample.time
  cam.aspect=renderer.domElement.clientWidth/max(1,renderer.domElement.clientHeight)
  this.updateCamera(f,t,m,first?.083:dt)
  scene.add(car)
  car.position.set(0,0,0);car.rotation.y=0
  car.updateMatrixWorld(true)
  a.obj.visible=f.subject
  bill.visible=!a.obj.visible
  if(bill.userData.animate)bill.userData.animate(f,t,t-this.peck,prefs.sway,a)
  else{
   const hit=Math.sin(PI*clamp((t-this.peck)/.33,0,1))
   bill.rotation.x=(f.b===5?-.15:.258)+hit*.295+f.pitch*.035
   bill.position.set(-f.lean*.012,-.249*Math.tan(cam.fov*PI/360)-(f.b===5?.001:.017)+hit*.011,-.191+hit*.021)
   bill.scale.setScalar(.75)
  }
  const p=f.p
  if(def.id===1){
   key.target.position.set(def.x,.86,.27)
   key.position.copy(key.target.position).add(from.set(-6.14,7.83,-2.681))
  }else{
   key.target.position.copy(p)
   key.position.copy(p).add(from.set(-3.75,8.48,2.248))
  }
  this.shadow.draw(f,sample)
  game.sense=m.inspect&&!m.bare
  this.sight.update(game,dt,prefs.quality)
  if(m.bare)this.sight.mesh.visible=false
  this.tufts?.step(f,dt,!m.bare)
  this.trace.step(tape,sample,game.sense&&f.subject)
  game.timeScale=m.roomClock.rate
  if(m.sound&&m.play)monitorFlight(game,dt,cam)
  renderer.setScissorTest(false)
  const size=renderer.getSize(this.size??=new T.Vector2())
  renderer.setViewport(0,0,size.x,size.y)
  const exposure=renderer.toneMappingExposure
  renderer.toneMappingExposure=def.id===1?1.014:1.021
  renderer.shadowMap.needsUpdate=true
  renderer.clear(true,true,true)
  try{renderer.render(scene,cam)}
  finally{
   renderer.toneMappingExposure=exposure
   a.obj.visible=true
   car.removeFromParent()
  }
 }
 dispose(){
  this.key.shadow.dispose()
  dispose(this.scene)
 }
}
