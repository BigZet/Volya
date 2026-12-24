import {paceWing} from './wingLine'
import {rails,seatStep,freeSpace} from './landing'
import {neutral,integrate,jump,land} from './air'
import * as T from 'three'
import {V,mix} from './geo'
import {birds,cage,clamp,home,startPositions,rings,vortex} from './shared'

const damp=T.MathUtils.damp
export const heights=[.318,.26,.204,.289,.31,.292]
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const toward=(a,b,rate,dt)=>a+wrap(b-a)*(1-Math.exp(-rate*dt))
const axes=['x','y','z']
const r=.062,eps=.0001
const wall=(x,y,z,w,h,d)=>[x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2]
const cageBox=[
 wall(-.95,1.81,3.15,.035,1.74,1.62),wall(.95,1.81,3.15,.035,1.74,1.62),
 wall(0,1.81,3.95,1.9,1.74,.027),
 wall(-.692,1.81,2.35,.514,1.74,.033),wall(.692,1.81,2.35,.514,1.74,.033),
 wall(0,1.025,2.35,.88,.17,.035),wall(0,2.471,2.35,.88,.4,.035)
]
const glazing=[-.08,.825,-4.584,1.42,3.11,-4.48]
const door=wall(0,1.69,2.35,.88,1.16,.039)
const openDoor=wall(-.547,1.69,1.925,.105,1.16,.807)

export function cast(boxes,limits,p,v,cap=1e4,radius=0){
 let nearest=cap
 for(let a=0;a<3;a++){
   const q=p[axes[a]],d=v[axes[a]]
   if(d>eps)nearest=Math.min(nearest,(limits[a+3]-radius-q)/d)
   if(d<-eps)nearest=Math.min(nearest,(limits[a]+radius-q)/d)
 }
 for(let box of boxes){
  let min=0,max=nearest
  for(let a=0;a<3;a++){
    const q=p[axes[a]],d=v[axes[a]],l=box[a]-radius,h=box[a+3]+radius
    if(Math.abs(d)<eps){if(q<=l||q>=h){max=-1;break}continue}
    let i=(l-q)/d,j=(h-q)/d
    min=Math.max(min,Math.min(i,j));max=Math.min(max,Math.max(i,j))
    if(max<min)break
  }
  if(max>=min&&min>eps)nearest=Math.min(nearest,min)
 }
 return Math.max(.01,nearest)
}
export class Flight{
 constructor(world,s,p,b,rot,on){
  this.p=V(...p);this.v=V();this.b=b;this.zone=s.zone;this.world=world
  this.on=on
  this.yaw=this.heading=rot?.[0]||0;this.pitch=rot?.[1]||0;this.lean=0
  this.fly=false;this.walk=false;this.fast=false;this.energy=1;this.land=0
  this.glide=0;this.dash=0;this.rise=0;this.flaps=0;this.feathers=0;this.step=0;this.slip=0
  this.updraft=false;this.limits=world.limits;this.attach(s)
  this.ground=this.below()
  this.fly=this.p.y>this.ground+.08
  this.arm=.6;neutral(this);this.occlude=false
  this.aimAssist=V();this.center=null;this.breath=0
 }
 attach(s){
   this.boxes=this.zone?this.world.boxes:[...this.world.boxes,...cageBox,s.open?openDoor:door,...(s.window?[]:[glazing])]
   this.cameraBoxes=this.zone?this.boxes:[...this.boxes,wall(-.588,1.873,2.689,.19,1.13,.19),wall(.65,1.671,3.641,.156,.78,.121),wall(-.651,1.177,2.732,.297,.29,.306),wall(.68,1.153,2.88,.274,.221,.279)]
   this.rails=null
   this.extraBoxes=this.world.cameraBoxes||[]
   // A perch catches descending feet. It is too slender to act as a ceiling
   // for the entire bird: it can be stepped over or flown up past.
   this.rods=new Set(this.boxes.filter(b=>b.perch||!this.zone&&Math.abs((b[2]+b[5])*.5-3.38)<.004&&Math.abs(b[4]-1.52)<.003||!this.zone&&Math.abs((b[2]+b[5])*.5-2.675)<.004&&Math.abs(b[4]-1.321)<.003))
 }
 get height(){return heights[this.b]}
 get viewHeight(){return this.height*(this.fly?.716:.846)}
 get caged(){
  const p=this.p
  return !this.zone&&Math.abs(p.x)<1.03&&p.y>.8&&p.y<2.62&&p.z>2.275&&p.z<4.015
 }
 get headingVector(){let t=this.yaw,a=this.pitch;return V(-Math.sin(t)*Math.cos(a),Math.sin(a),-Math.cos(t)*Math.cos(a))}
 below(){
  const {x,y,z}=this.p
  let alt=Math.max(this.limits[1],this.world.terrain?.(x,z)??-100)
  for(let q of this.boxes){
   if(q[4]>y+.007||q[4]<=alt)continue
   const near=this.rods.has(q)?.129:r
   if(x+r>q[0]+eps&&x-r<q[3]-eps&&z+near>q[2]+eps&&z-near<q[5]-eps)alt=q[4]
  }
  return alt
 }
 reset(p){
  this.p.fromArray(p||startPositions[this.zone]);this.v.set(0,0,0);this.heading=this.yaw=this.pitch=this.lean=this.land=0
  this.energy=1;this.rise=this.dash=this.bounce=this.flaps=this.glide=this.feathers=0;this.arm=.46
  this.seat=this.dock=this.perched=null;this.ignoreSeat=.12;neutral(this);this.center=null;this.ground=this.below();this.fly=this.p.y>this.ground+.08
 }
 look(x,y){
  if(this.freeAim){this.orbit=wrap(this.orbit-x);this.orbitPitch=clamp(this.orbitPitch-y,-1.23-this.pitch,1.23-this.pitch);return}
  this.yaw=wrap(this.yaw-x)
  this.pitch=clamp(this.pitch-y,-1.47,1.47)
 }
 moveAxis(a,d){
  if(!d)return
  const {p,v,limits}=this
  const key=axes[a],h=this.height*(this.fly?.859:1),pd=p[key]
  const lo=a===1?0:r,hi=a===1?h:r
  let target=clamp(pd+d,limits[a]+lo,limits[a+3]-hi)
  for(let b of this.boxes){
    const rod=this.rods.has(b)
    if(rod&&(a!==1||d>=0))continue
    const depth=rod?.129:r
    if(a!==0&&(p.x+r<=b[0]+eps||p.x-r>=b[3]-eps))continue
    if(a!==1&&(p.y+h<=b[1]+eps||p.y>=b[4]-eps))continue
    if(a!==2&&(p.z+depth<=b[2]+eps||p.z-depth>=b[5]-eps))continue
    const next=d>0?b[a]-hi:b[a+3]+lo
    if((d>0&&pd<=next+eps&&target>next)||(d<0&&pd>=next-eps&&target<next)){
     if(a!==1&&!this.fly&&b[4]-p.y<.046&&b[4]-p.y>eps){p.y=b[4];continue}
     target=next
    }
  }
  if(Math.abs(target-pd-d)>.00001){
   if(a===1&&d<0){
    if(this.fly)for(const pole of this.rods)if(Math.abs(target-pole[4])<.001){this.perched=pole;break}
    land(this,target)
   }
   else v[key]=0
  }
  p[key]=target
 }
 skill(mode){
   if(this.seat&&['rise','dash'].includes(mode))this.unseat()
   if(mode==='dash'){
    this.dash=.34;this.fly=true
    this.v.copy(this.headingVector).multiplyScalar([4.3,20,9][this.zone]);this.v.y+=.38
   }else if(mode==='rise'){
    this.rise=.48;this.fly=true
   }else if(mode==='restore'){this.energy=1;this.slip=5}
 }
 unseat(kick=false){
  if(!this.seat)return
  this.seat=this.perched=null
  this.ignoreSeat=.442
  if(kick)this.takeoff()
 }
 takeoff(){this.unseat();jump(this)}
 flap(){
  this.dock=null
  if(!this.fly)this.takeoff()
  this.queued=true
 }
 settle(place,yaw=null,choice=null){
  const to=V(...place)
  const distance=this.p.distanceTo(to)
  if(distance>(choice?(this.zone?11.46:3.94):this.zone?3.38:1.85))return false
  if(distance<.039&&this.fly===false)return true
  this.unseat()
  let rise=clamp(distance*.149,.037,this.zone?.61:.257)
  const duration=clamp(.187+distance*(this.zone?.111:.301),.235,.92)
  const margin=Math.max(0,this.limits[4]-Math.max(this.p.y,to.y)-this.height-.016)
  rise=Math.min(margin,rise)
  const from=this.p.clone()
  // Test the arc at body height, then flatten it under low ceilings.
  if(choice){
   let pos=V()
   for(let pass=0;pass<2;pass++){
    let clear=true
    for(let j=1;j<=14;j++){
     let u=j/14;pos.lerpVectors(from,to,u);pos.y+=rise*Math.sin(Math.PI*u)
     if(!freeSpace(this,pos)){clear=false;break}
    }
    if(clear)break
    if(pass)return false
    rise=0
   }
  }
  this.dock={from,to,yaw,time:0,angle:this.yaw,choice,duration,rise,speed:this.speed}
  this.queued=this.walk=false
  this.fly=true
  this.stroke=-1
  this.v.set(0,0,0)
  this.dash=this.rise=0
  return true
 }
 glideToPerch(dt,keys){
  const d=this.dock
  if(!d)return false
  if(keys.up||!d.choice&&(keys.down||keys.forward||keys.right)){this.dock=null;return false}
  d.time+=dt
  const t=clamp(d.time/d.duration,0,1)
  const easeOut=t*(1.376-.376*t)
  const u=1-(1-easeOut)**1.206
  const before=this.p.clone()
  this.p.lerpVectors(d.from,d.to,u)
  this.p.y+=d.rise*Math.sin(Math.PI*u)
  if(d.yaw!=null)this.yaw=this.heading=wrap(d.angle+wrap(d.yaw-d.angle)*u)
  this.lean*=.931;this.glide=.028;this.fly=true
  this.land=T.MathUtils.smoothstep(t,.355,.91)
  this.drive.phase=(t-.092)*Math.PI*3.83+.595;this.drive.rate=3.83*Math.PI/d.duration
  this.drive.span=1
  this.drive.path=clamp((this.p.y-before.y)/dt*.32,-.56,.49)
  this.drive.look=0;this.drive.brake=this.land
  this.v.subVectors(this.p,before).divideScalar(dt)
  this.speed=Math.hypot(this.v.x,this.v.z);this.drive.cruise=this.speed/Math.max(this.zone?6:1.2,this.cruise)
  this.ground=this.below()
  if(t>=1){
   this.p.copy(d.to)
   land(this,d.to.y)
   this.seat=d.choice?.line?{...d.choice,time:0,released:false}:null
   this.dock=null;this.land=0;this.drive.phase=0
   this.v.set(0,0,0)
   if(this.seat){this.ground=this.p.y;this.on('seat',this.seat.label)}
  }
  return true
 }
 formation(dt,players,id){
  // A narrow wake that broadens a little behind either wing. Test alignment
  // against velocity as well as gaze so braking or flying past won't qualify.
  let best=Infinity,leader=null
  if(this.fly&&!this.caged&&this.speed>.47*this.cruise&&this.brake<.48&&this.tuck<.65){
   const span=[2.71,13.48,8.61][this.zone]
   for(const mate of players.values()){
    if(mate.id===id||!(mate.flags&1)||!mate.motion||mate.motion.cruise<.49)continue
    const dx=mate.goal.x-this.p.x,dy=mate.goal.y-this.p.y,dz=mate.goal.z-this.p.z
    const sx=-Math.sin(mate.turn),sz=-Math.cos(mate.turn)
    const along=dx*sx+dz*sz,lateral=Math.abs(dx*sz-dz*sx)
    if(along<span*.057||along>span||along>best||lateral>span*.14+.25*along)continue
    if(Math.abs(dy)>span*.127+.18*along||this.v.x*sx+this.v.z*sz<this.speed*.74)continue
    const sight=V(dx,dy,dz),d=sight.length()
    if(cast(this.boxes,this.limits,this.p,sight.normalize(),d)<d-.1)continue
    leader=mate;best=along
   }
  }
  if(leader){
   this.draft=.46;this.leader=leader.name
   this.wakeSpeed=leader.motion.cruise*birds[leader.bird].speed/birds[this.b].speed
  }
  this.slipstream=damp(this.slipstream,this.draft>0?1:0,5,dt)
  if(this.draft<=0)this.leader=''
 }
 shoulders(dt){
  const a=this.drive
  if(!this.fly){this.room=1;return}
  const origin=this.p.clone().add(V(0,this.height*.492,0))
  const axis=V(Math.cos(this.heading),0,-Math.sin(this.heading))
  const wide=[.528,.341,.214,.391,.498,.232][this.b]
  let gap=Math.min(cast(this.boxes,this.limits,origin,axis,wide),cast(this.boxes,this.limits,origin,axis.negate(),wide))
  const ceiling=cast(this.boxes,this.limits,origin,V(0,1,0),wide)
  const room=clamp(Math.min(gap,ceiling*1.64)/wide,.483,1)
  this.room=damp(this.room??1,room,room<this.room?20:8,dt)
  a.span=Math.min(a.span,this.room)
 }
 // While aimed through an open door the bird levels off before the
 // lintel. Divert excess lift into forward motion. The feet and wings still
 // have to clear the physical gap, and the player can always turn away.
 doorway(dt,keys){
  const {p,v}=this
  if(!this.fly||keys.down||!(keys.forward>.08)||p.z<2.12||p.z>3.83||p.y<.917||p.y>2.613)return
  const x=p.x,d=p.z-2.35,side=keys.right||0
  const ahead=Math.cos(this.yaw),across=Math.sin(this.yaw)
  if(ahead<.712||Math.abs(this.pitch)>.79||Math.abs(side)>.31)return
  const aim=x-across*Math.max(0,d)/ahead
  if(Math.abs(aim)>.56||Math.abs(x)>.69)return
  const w=T.MathUtils.smoothstep(p.z,2.12,2.294)*(1-T.MathUtils.smoothstep(p.z,3.314,3.83))
  const safeY=1.704+(.318-this.height)*.64
  const maxRate=Math.max(-1.42,(safeY-p.y)*4.78)
  const extra=Math.max(0,v.y-maxRate)
  if(extra>0){
   v.y-=extra*w
   v.z-=Math.min(Math.max(0,.33+v.z*.15),extra*dt*1.47)*w
  }
  if(d>-.043&&p.y>1.054&&v.z<-.046){
   const near=Math.max(.18,d)
   const wish=-x/near*Math.max(.335,-v.z)
   const adjust=clamp(Math.abs(aim)*2.12,0,.89)
   const align=clamp(wish,-.83,.83)
   v.x=damp(v.x,align,w*adjust*8.83,dt)
  }
  if(d>-.055&&p.y<1.191&&p.y>1.11&&v.y<0)v.y=Math.max(-.592,(1.125-p.y)*3.7)
 }
 stepPhysics(dt,keys,s){
  const {p,v,zone}=this
  this.ignoreSeat=Math.max(0,(this.ignoreSeat||0)-dt)
  if(this.glideToPerch(dt,keys)||seatStep(this,dt,keys))return
  integrate(this,dt,keys,s)
  if(keys.line)paceWing(this,dt,keys.line)
  if(!zone&&s.open)this.doorway(dt,keys)
  const stride=v.length()*dt,sub=Math.max(1,Math.ceil(stride/(zone?.178:.038)))
  for(let j=0;j<sub;j++){
   this.moveAxis(0,v.x*dt/sub);this.moveAxis(2,v.z*dt/sub);this.moveAxis(1,v.y*dt/sub)
   if(this.world.terrain){
    const base=this.world.terrain(p.x,p.z)
    if(p.y<base){
     if(this.fly&&v.y<=0&&!this.world.waterAt?.(p.x,p.z))land(this,base)
     p.y=base;v.y=Math.max(0,v.y)
    }
    if(p.y<=this.world.waterLevel+.047&&this.world.waterAt?.(p.x,p.z)&&!this.bounce){
     this.bounce=.353;this.fly=true;this.flaps=.31;this.rise=this.dash=0
     p.y=this.world.waterLevel+.05;v.y=zone===1?6.75:4.66
     this.on('water')
    }
   }
  }
  if(!this.fly&&!this.walk&&!this.perched){
   for(let pole of this.rods)if(Math.abs(p.y-pole[4])<.003&&p.x>pole[0]-.034&&p.x<pole[3]+.034&&Math.abs(p.z-(pole[2]+pole[5])*.5)<.222)this.perched=pole
  }
  if(this.perched){
   let b=this.perched
   if(this.fly||this.walk||Math.abs(p.y-b[4])>.003)this.perched=null
   else p.z=damp(p.z,(b[2]+b[5])*.5,13,dt)
  }
  this.ground=this.below()
  const above=p.y-this.ground
  this.land=this.fly?this.flare:0
  if(this.fly&&!this.dash&&!this.flaps&&!keys.up&&!this.queued&&!this.grace&&above<.014&&v.y<-.029&&!this.world.waterAt?.(p.x,p.z))land(this,this.ground)
  if(!this.zone&&!s.open){
    p.x=clamp(p.x,-.866,.866);p.y=clamp(p.y,.94,2.618-this.height*.857);p.z=clamp(p.z,2.435,3.866)
  }
  if(!zone&&s.window&&p.z<-5.78&&this.fly&&keys.forward>.18&&!s.depart&&this.feathers>.05&&!this.windowCheck){this.windowCheck=.92;this.on('exit')}
  this.windowCheck=Math.max(0,(this.windowCheck||0)-dt)
  if(zone===1&&s.beacon&&s.vanes.every(Boolean)&&rings[s.rings]&&p.distanceTo(V(...rings[s.rings]))<4.12)this.on('ring',s.rings)
  if(!Number.isFinite(p.lengthSq()))this.reset()
 }
 get flags(){return 32*Number(!!(this.seat||this.perched))+Number(this.fly)+2*Number(this.walk)+4*Number(this.fast)+8*Number(this.glide>.4)+16*Number(this.land>.1)}
 packet(){
  const p=this.p,{phase,rate,path,look,brake,impact,cruise,span}=this.drive
  return {t:'move',zone:this.zone,a:[p.x,p.y,p.z,this.heading,this.pitch,this.flags].map(v=>Math.round(v*10000)*.0001),
    motion:[phase,rate,path,look,brake,impact,cruise,span,this.lean,this.land,this.glide,this.drive.across??0,this.drive.along??1,this.drive.strideSpeed??19,Number(!!this.perched?.id)].map(v=>Math.round(v*1000)/1000)}
 }
 frontCamera(cam,dt,prefs,t,bob,radius){
  // Camera only. The bird and its controls stay on their original bearing.
  const h=this.height,focus=this.p.clone()
  focus.y+=h*(this.fly?.544:.555)+bob+(this.hat?.015:0)
  const sin=Math.sin(t),cos=Math.cos(t)
  const pitch=clamp(.17+this.pitch*.6+this.orbitPitch,-.91,1.30)
  const size=this.fly?Math.max(2.74,4.46/Math.max(.85,cam.aspect)):2.02
  const length=Math.max(.355,h*size*radius)
  const out=V()
  const clearance=(elevation)=>{
    const horiz=Math.cos(elevation)
    out.set(-sin*horiz,Math.sin(elevation),-cos*horiz)
    let d=cast(this.cameraBoxes,this.limits,focus,out,length,.029)
    if(this.extraBoxes.length)d=cast(this.extraBoxes,this.limits,focus,out,d,.029)
    if(this.world.terrain){
     for(let k=.06;k<d+.08;k+=.08){
      const n=Math.min(k,d)
      if(focus.y+out.y*n<this.world.terrain(focus.x+out.x*n,focus.z+out.z*n)+.036){d=Math.max(.01,n-.08);break}
     }
    }
    return d
  }
  // When a wall is close to the beak, lift the boom towards the crown
  // instead of switching to the opposing first-person view.
  const near=Math.min(length,Math.max(.335,h*1.48))
  let angle=pitch,space=clearance(angle)
  if(space<near){
    const lift=Math.acos(clamp(space*Math.cos(pitch)/near*.98,0,1))
    const raised=clearance(lift)
    if(raised>space){angle=lift;space=raised}
    else clearance(angle)
  }
  if(this.frontAngle!=null&&angle<this.frontAngle){
    const eased=damp(this.frontAngle,angle,11,dt)
    const room=clearance(eased)
    if(room>=Math.min(near,space)*.94){angle=eased;space=room}
    else clearance(angle)
  }
  this.frontArm=Math.min(space,damp(this.frontArm??space,space,10,dt))
  this.frontAngle=angle
  this.arm=this.frontArm;this.subject=true;this.occlude=false
  cam.position.copy(focus).addScaledVector(out,this.arm)
  cam.rotation.set(-angle,t+Math.PI,0,'YXZ')
  cam.fov=clamp(prefs.fov*.72,45,72)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 camera(cam,dt,prefs,hittime=1,soft=1){
  const q=this.p,close=this.caged
  if(!this.freeAim){
    this.orbit=toward(this.orbit,0,11,dt)
    this.orbitPitch=damp(this.orbitPitch,0,11,dt)
  }
  const a=clamp(this.pitch+this.orbitPitch,-1.489,1.489),t=this.yaw+this.orbit
  const h=this.viewHeight
  const peck=hittime<=.351?Math.sin(Math.PI*clamp(hittime/.351,0,1))**2:0
  const bob=prefs.sway?(this.walk?Math.abs(Math.sin(this.step))*.0031:this.fly?-.00164*Math.sin(this.drive.phase)*(1-this.glide):.00075*Math.sin(this.breath*3.52)):0
  this.breath+=dt
  let origin=V(q.x,q.y+h+bob,q.z),subj=prefs.cam===1
  const dash=this.fly?Math.max(this.dash*16,clamp(this.speed/Math.max(.7,this.cruise)-.71,0,1.33)*5.5):0
  const shift=prefs.sway?dash:0
  const view=V(-Math.sin(t)*Math.cos(a),Math.sin(a),-Math.cos(t)*Math.cos(a))
  const radius=clamp((prefs.zoom??100)/100,.56,1.86)
  if(prefs.cam===2)return this.frontCamera(cam,dt,prefs,t,bob,radius)
  this.frontAngle=this.frontArm=null
  const frames=[1.068,.878,.696,.937,1.037,.927]
  const tracking=this.fly?.991+clamp(this.speed/(this.cruise||12),.15,1.64)*.04:.957
  const requested=(close?.786:[1.018,1.096,1.071][this.zone])*radius*tracking*(this.pairZoom?1.576:frames[this.b])
  this.camDistance=damp(this.camDistance||requested,requested,10,dt)
  if(subj){
   // Offset along camera up so the avatar stays below the reticle even
   // looking steeply down. Start all camera rays on the bird's side of walls.
   const up=V(Math.sin(a)*Math.sin(t),Math.cos(a),Math.sin(a)*Math.cos(t))
   const cap=this.hat?this.height*([0,.136,.077,.093,.081,.142,.097,.079,.122,.148,.217,.121,.172,.104,.138,.118,.121,.162][this.hat]??.119):0
   this.liftCam=damp(this.liftCam??Number(this.fly),Number(this.fly),13,dt)
   const ownRise=this.height*(.231-.094*this.liftCam)+.037+cap
   const offset=(ownRise+Math.min(.066,this.camDistance*.048))*clamp(radius,.86,1.12)*clamp(this.arm/.551,.724,1)
   origin.y-=this.height*(.089-.019*this.liftCam)
   const height=cast(this.cameraBoxes,this.limits,origin,up,offset,.026)
   origin.addScaledVector(up,height)
   origin.y=clamp(origin.y,this.limits[1]+.028,this.limits[4]-.032)
   const aft=view.clone().negate()
   let max=cast(this.cameraBoxes,this.limits,origin,aft,this.camDistance,.059)
   if(this.extraBoxes.length)max=cast(this.extraBoxes,this.limits,origin,aft,max,.045)
   if(this.world.terrain){
    // Keep the boom on the near side of hills and waterfall cliffs.
    for(let n=.154;n<max+.1;n+=.139){
     let k=Math.min(n,max),floor=this.world.terrain(origin.x+aft.x*k,origin.z+aft.z*k)
     if(origin.y+aft.y*k<floor+.076){max=Math.max(.04,k-.135);break}
    }
   }
   this.arm=Math.min(max,damp(this.arm,max,8.4,dt))
   const tooNear=this.height*(this.occlude?1.436:1.153)
   if(this.arm<Math.max(.253,tooNear)&&(!this.occlude||this.arm<.342))this.occlude=true
   else if(this.arm>Math.max(.36,this.height*1.5))this.occlude=false
   subj=!this.occlude
   if(subj)cam.position.copy(origin).addScaledVector(view,-this.arm)
  }
  if(!subj){
   origin.set(q.x,q.y+h+bob-peck*.02,q.z)
   this.occlude=!!prefs.cam
   const push=cast(this.cameraBoxes,this.limits,origin,view,this.height*(this.fly?.295:.226),.024)
   cam.position.copy(origin).addScaledVector(view,push)
  }
  const bank=prefs.sway?-this.lean*(subj?.097:.081):0
  this.camBank=damp(this.camBank||0,bank,11,dt)
  cam.fov=damp(cam.fov,prefs.fov+shift,6,dt)
  cam.rotation.set(a-peck*(subj?.014:.061),t,this.camBank,'YXZ')
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  this.subject=subj
 }
}
