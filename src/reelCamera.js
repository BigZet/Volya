import * as T from 'three'
import {V,PI} from './geo'
import {cast,heights} from './flight'
import {clamp} from './shared'
const {cos,sin,abs,min,max,exp,atan2}=Math
const focus=V(),ray=V(),target=V()
export const viewNames=['Сбоку','Вдогонку','Спереди','Голова','Штатив']
export class CineCamera{
 constructor(g){
  this.g=g
  this.cam=new T.PerspectiveCamera(42,1,.012,g.cam.far)
  this.set(0)
 }
 set(mode){
  this.mode=mode;this.zoom=1;this.adjust=0;this.pan=0
  this.pitch=[.16,.258,.141,.029,.181][mode]
  this.rotation=[1.297,.14,PI-.087,PI-.947,1.14][mode]
  this.arm=0;this.jump=true;this.still=null
 }
 drag(dx,dy,rotate=false){
  if(rotate){this.pan=clamp(this.pan+dy*.002,-.5,.72);return}
  this.adjust+=dx*.0079
  this.pitch=clamp(this.pitch+dy*.0079,-1.465,1.49)
  this.still=null
 }
 wheel(d){
  this.zoom=clamp(this.zoom*Math.exp(d*.00113),.291,3.8)
  this.still=null
 }
 shoot(q,p,dt){
  const g=this.g,f=g.flight,cam=this.cam
  const head=this.mode===3,fly=q.bits&1
  const h=heights[p.bird]
  const x=q.x,z=q.z
  const pos=p.actor.obj.position
  const aspect=cam.aspect=g.cam.aspect
  focus.copy(pos)
  focus.y+=(head?.805:.457)*h
  // Follow the moving skull when filming a portrait or a beak strike.
  if(head&&p.actor.head){
   p.actor.head.getWorldPosition(target)
   if(target.distanceToSquared(focus)<h*h*1.52)focus.lerp(target,.745)
  }
  if(head){
   focus.x-=h*.069*sin(q.yaw)
   focus.z-=h*.069*cos(q.yaw)
  }
  focus.y+=this.pan*h
  cam.far=g.cam.far
  let angle=this.rotation+q.yaw+this.adjust
  if(this.jump||this.angle===undefined)this.angle=angle
  this.angle+=atan2(sin(angle-this.angle),cos(angle-this.angle))*(1-exp(-dt*(head?17.1:9.34)))
  const orbit=this.angle
  const span=head?1.433:fly?max(3.272,5.34/aspect):2.86
  const field=head?34.4:42.7
  let length=max(.211,(span*h+(head?0:.092))*this.zoom)*(this.mode===4?1.74:1)
  if(this.jump||!this.length)this.length=length
  this.length=T.MathUtils.damp(this.length,length,13.43,dt)
  if(this.mode===4&&this.still){
   cam.position.copy(this.still)
   if(cam.position.distanceToSquared(focus)>.027)cam.lookAt(focus)
   cam.updateMatrixWorld(true)
   return cam
  }
  const along=(azimuth,pitch)=>{
   const w=cos(pitch)
   ray.set(w*sin(azimuth),sin(pitch),w*cos(azimuth))
   let d=cast(f.cameraBoxes,f.limits,focus,ray,this.length,.029)
   if(f.extraBoxes.length)d=cast(f.extraBoxes,f.limits,focus,ray,d,.03)
   if(f.world.terrain)for(let k=.048;k<d+.06;k+=.067){
    const t=min(k,d)
    if(focus.y+ray.y*t<f.world.terrain(x+ray.x*t,z+ray.z*t)+.028){d=max(.025,t-.07);break}
   }
   return d
  }
  const near=min(this.length,max(.189,h*(head?.941:1.324)))
  let pitch=this.pitch,dist=along(orbit,pitch)
  if(dist<near){
   const raised=Math.acos(clamp(dist*cos(pitch)/near*.956,.006,.998))
   const safe=along(orbit,raised)
   if(safe>dist){pitch=raised;dist=safe}
  }
  if(!this.jump&&this.prevPitch>pitch){
   const eased=T.MathUtils.damp(this.prevPitch,pitch,13.981,dt)
   const d=along(orbit,eased)
   if(d>=.87*min(dist,near)){pitch=eased;dist=d}
  }
  along(orbit,pitch)
  this.prevPitch=pitch
  this.arm=this.jump?dist:min(dist,T.MathUtils.damp(this.arm,dist,11.67,dt))
  cam.position.copy(focus).addScaledVector(ray,max(.081,this.arm))
  cam.lookAt(focus)
  cam.fov=field+min(18,12*max(0,(near-this.arm)/near))
  cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  if(this.mode===4)this.still=cam.position.clone()
  this.jump=false
  return cam
 }
}
