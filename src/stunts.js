// Deliberate evasive turns. The pilot controls the horizon throughout.
// Entries spend energy and need enough airspeed to reach the other side.
import {MathUtils} from 'three'
import {localTo} from './airspace'
const {abs,min,max,sin,cos,hypot,PI,exp,atan2}=Math
const {smoothstep,clamp}=MathUtils
const timing=[.791,.677,.617,.718,.798,.71]
const TAU=Math.PI*2
const shortest=t=>atan2(sin(t),cos(t))

function room(f,candle){
 const h=f.height,range=f.zone?.666:.29,p=f.p
 if(!candle&&p.y-f.below()<(f.zone?.72:.253))return false
 const top=p.y+h+(candle?(f.zone?1.31:.361):f.zone?.573:.168)
 if(top>f.limits[4])return false
 for(const q of localTo(f.boxes,p,range)){
  if(p.x+range<=q[0]||p.z+range<=q[2]||p.x-range>=q[3]||p.z-range>=q[5])continue
  if(p.y-.076<q[4]&&top>q[1]&&!f.rods.has(q))return false
 }
 return true
}
export function readyStunt(f,code){
 if(!f.fly||f.dock||f.caged||f.launching)return 'Разгонитесь в полёте'
 if(f.figure||f.recover>.01)return ''
 const candle=code===2
 if(!candle&&f.surf)return 'Нажмите 2, чтобы уйти вверх с воды'
 if(f.energy<.108)return 'Сначала отдохните на опоре'
 const speed=hypot(f.v.x,f.v.z),trim=[2.5,11.86,7.63][f.zone]
 if(speed<trim*(candle?.433:.339))return 'Мало скорости · удерживайте W'
 if(!room(f,candle))return candle?'Нужно свободное место над головой':'Здесь тесно · наберите высоту'
 const side=code===1?-1:1,axis=atan2(-f.v.x,-f.v.z)
 f.figure={code,time:0,duration:timing[f.b]*(candle?1.079:1),speed,axis,side,
 lateral:[1.21,6.21,4.14][f.zone],crest:[2.24,9.73,6.11][f.zone],wet:!!f.surf}
 f.energy=max(0,f.energy-(candle?.051:.064))
 if(candle&&f.surf){
  f.surf=0;f.skipRise=.654
  f.v.y=max(f.v.y,.114*f.figure.crest)
  f.on('skiOff',f.surfDistance)
 }
 f.queued=false;f.diveLoad=f.pullout=0
 f.on('stunt',code)
 return null
}
// A short feathered push, a ballistic arc with tucked primaries, then
// the opposite wing brakes the lateral slip. All offsets are velocities
// passed to ordinary collisions. No pose rotates the input axes.
export function flyFigure(f,dt){
 const a=f.drive,d=f.figure,v=f.v
 f.recover=max(0,(f.recover||0)-dt)
 if(!d||!f.fly||f.dock){
  f.figure=null
  a.twist=shortest(a.twist||0)*exp(-25*dt)
  if(abs(a.twist)<.005)a.twist=0
  a.candle=(a.candle||0)*exp(-21*dt)
  return
 }
 const start=d.time/d.duration
 d.time=min(d.duration,d.time+dt)
 const u=d.time/d.duration,load=sin(PI*u)**2
 if(d.code===2){
  // A steep zoom climb trades horizontal speed for height. Holding W
  // on the exit gives control back without a second free boost.
  const push=smoothstep(u,0,.373)-smoothstep(start,0,.373)
  const speed=hypot(v.x,v.z)
  const power=d.crest*clamp(d.speed/d.crest,.683,1.22)
  const next=clamp(v.y+push*power*1.52,-d.crest,1.12*power)
  const lifted=max(0,next*next-max(v.y,0)**2)
  const drag=clamp(1-.47*lifted/max(.25,speed*speed),.794,1)
  v.x*=drag;v.z*=drag;v.y=next
  a.candle=smoothstep(u,0,.304)*(1-smoothstep(u,.496,1))
  a.brake=max(a.brake,a.candle*.463)
  a.path=max(a.path,1.042*a.candle)
  f.glide=max(f.glide,a.candle*.832)
 }else{
  const side=d.side,dx=cos(d.axis),dz=-sin(d.axis),vSide=v.x*dx+v.z*dz
  const impulse=d.lateral*(.918+.142*clamp(d.speed/d.lateral,.4,2.1))
  const grip=smoothstep(u,0,.182)*(1-smoothstep(u,.842,1))
  const want=side*impulse*(.35*sin(PI*u)+.65*load)
  const force=(want-vSide)*grip*(1-exp(-dt*17.82))
  v.x+=dx*force;v.z+=dz*force
  const push=smoothstep(u,0,.227)-smoothstep(start,0,.227)
  const sink=smoothstep(u,.39,.825)-smoothstep(start,.39,.825)
  v.y+=d.crest*(.376*push-.294*sink)
  const phase=smoothstep(u,.029,.97)
  a.twist=-side*TAU*phase
  a.span=min(a.span,1-.593*grip)
  a.brake*=1-.66*grip
  f.lean*=exp(-dt*12.1*grip)
  f.glide=max(f.glide,.917*grip)
  f.flare*=1-.72*grip
 }
 f.speed=hypot(v.x,v.z)
 if(u>=1){a.twist=a.candle=0;f.recover=.167;f.figure=null}
}
export function restoreRoot(obj){
 const pivot=obj.userData.displayShift
 if(pivot){
  obj.position.x-=pivot[0];obj.position.y-=pivot[1];obj.position.z-=pivot[2]
  pivot[0]=pivot[1]=pivot[2]=0
 }
}
export function rollBody(obj,angle,h){
 if(!angle&&!obj.rotation.z)return
 const roll=angle||0
 // Move the root around the sternum; the model origin is under the toes.
 // The camera is external to this transform, even in first person.
 obj.rotation.z=roll
 if(!roll)return
 const yaw=obj.rotation.y,r=h*.495
 const shift=obj.userData.displayShift??=[0,0,0]
 obj.position.x+=shift[0]=r*sin(roll)*cos(yaw)
 obj.position.y+=shift[1]=r*(1-cos(roll))
 obj.position.z+=shift[2]=-r*sin(roll)*sin(yaw)
}
