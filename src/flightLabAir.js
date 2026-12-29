// The studio changes the air field only. Forces, wake response,
// energy and drift are still evaluated twice per frame by Flight.
import {Vector3} from 'three'
import {gustAt as natural} from './airshed'
const {cos,sin,exp,max,min,tanh,hypot}=Math
const vert=new Vector3(0,1,0)
const clock=504000
export const labWeather=[
 ['Как в игре','Порывы на высоте. Одинаковое время старта для всех птиц'],
 ['Штиль','Неподвижный воздух'],
 ['Встречный','3 м/с с севера. На старте бьёт в клюв'],
 ['Попутный','3 м/с с юга. На старте дует в спину'],
 ['Слева','3 м/с с запада. На старте сносит вправо'],
 ['Справа','3 м/с с востока. На старте сносит влево'],
 ['Подъём','Столб тёплого воздуха с плавным входом и выходом'],
 ['Шквалы','Чередование порывов, затишья и бокового сноса']
]
function field(index,amount,lift){
 const k=amount/100
 const x=lift?.x??-5,z=lift?.z??-33,r=lift?.r??24
 if(index===0&&k===1)return null
 return (p,time,s,w)=>{
  if(index===0){
   const wind=natural(s.zone,p,time,s,w)
   wind.x*=k;wind.y*=k;wind.z*=k
   return wind
  }
  const t=(time-s.start)*.001-10
  w.x=w.y=w.z=0
  switch(index){
   case 2:w.z=3;break
   case 3:w.z=-3;break
   case 4:w.x=3;break
   case 5:w.x=-3;break
   case 6:{
    const radius=hypot(p.x-x,p.z-z)
    const v=max(0,min(1,2*(r-radius)/r))
    w.x=.21*sin(.58*t);w.y=3.843*v*v*(3-2*v)
    break
   }
   case 7:{
    const time=t-p.z*.013+p.x*.027
    const front=.5+.5*tanh(2.36*sin(1.924*time-.814))
    w.x=front*3.897*sin(2.086*t)+.406*cos(3.127*time)
    w.z=front*(2.891+.986*sin(1.16*t))-.629
    w.y=front*(1.027*cos(3.06*t)+.434*sin(5.633*time))
    break
   }
  }
  w.x*=k;w.y*=k;w.z*=k
  return w
 }
}
export function setWeather(f,s,index=0,amount=100){
 if(f.airTime==null){s.start=clock;f.airTime=s.start+10000}
 f.world.airAt=field(index,amount,f.world.labLift)
}
// Rigid camera with a critically damped velocity follower. A constant
// translation drifts by zero, but wing acceleration moves the subject
// *through* frame. The response is causal, so a replay and live flight
// agree to the last millimetre. The camera never alters a rig transform.
export class TrackingRig{
 constructor(hz){
  this.vel=new Vector3()
  this.offset=new Vector3()
  this.delta=new Vector3()
  this.tmp=new Vector3()
  this.hz=hz;this.half=.5/hz
 }
 integrate(omega){
  const gap=this.half,decay=exp(-omega*gap)
  const spring=this.tmp.copy(this.vel).addScaledVector(this.offset,omega)
  this.offset.addScaledVector(spring,gap).multiplyScalar(decay)
  this.vel.addScaledVector(spring,-omega*gap).multiplyScalar(decay)
 }
 sample(f,q,previous,seconds=1/this.hz){
  this.half=seconds*.5
  const delta=this.delta.set(0,0,0)
  if(previous)delta.subVectors(q.v,previous.v)
  const height=f.height,g=f.zone===0?5.86:f.zone===1?11.8:9.52
  const impulse=delta.clone().multiplyScalar(1/(seconds*g))
  impulse.y+=1
  const air=q.v.clone().sub(q.wind)
  const unit=air.clone().normalize()
  const normal=impulse.clone().addScaledVector(unit,-unit.dot(impulse))
  if(!q.air||!previous?.air)normal.set(0,0,0)
  // Resolve directions against actual airspeed, never against aim.
  // Stored in the same yaw-neutral space as the model and its markers.
  const local=v=>v.applyAxisAngle(vert,-q.heading)
  q.normal=local(normal)
  q.flow=local(air).multiplyScalar(-1)
  q.current=local(new Vector3(q.wind.x,q.drive.upflow,q.wind.z))
  q.power=local(new Vector3(-sin(q.heading)*q.pushRun,q.pushRise,-cos(q.heading)*q.pushRun).multiplyScalar(1/(seconds*g)))
  const omega=16.78+3.46*max(0,1-height/.29)
  this.integrate(omega)
  if(q.air||previous?.air)this.vel.add(delta)
  this.integrate(omega)
  const limit=max(.024,height*.235),bias=local(this.offset.clone())
  bias.x*=.419;bias.z*=.721
  // Bound framing around a hard brake without clipping vertical pulses.
  bias.y=limit*tanh(bias.y/limit)
  bias.x=limit*tanh(bias.x/limit)
  bias.z=limit*tanh(bias.z/limit)
  q.bias=bias
 }
}
