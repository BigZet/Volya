// Empty test volumes. Origin is offset from the authored apartment so
// its real indoor locomotion can be exercised without enclosing bars.
import {rails,findRail} from './landing'
import {Flight} from './flight'
import {setWeather} from './flightLabAir'
import {Vector3} from 'three'

export const rooms=[null,
 {id:1,name:'Павильон',icon:'bird',zone:0,x:24,w:7.6,h:3.85,l:9.6,wind:1,
  label:'Посадка и ходьба',pole:{z:.8,h:1.04,r:.024,span:2.41},launch:'Жёрдочка',alternate:'На полу'},
 {id:2,name:'Лётный зал',icon:'ruler',zone:1,x:0,w:36,h:24,l:160,wind:1,
  label:'Высота и дальность',launch:'На полу',alternate:'В воздухе'},
 {id:3,name:'Аэротруба',icon:'wind',zone:1,x:0,w:16,h:12,l:72,wind:2,
  label:'Поток воздуха',launch:'В воздухе',alternate:'На полу'}
]
export const roomCameras=['От первого лица','За спиной','Лицом к себе','Профиль','Сверху']
export const roomWeather=(r,weather,strength)=>[weather??rooms[r]?.wind??0,strength??100]
export const nextStart=(room,spot)=>(Number(spot)+1)%(room===1?2:3)
export const startLabel=(room,spot)=>spot===2?'Низкий проход':spot?rooms[room].alternate:rooms[room].launch

export const roomRates=[1,.5,.25,.125]
export const rateLabels=['1×','½','¼','⅛']
export function readRate(value){
 const t=String(value??'').trim().replace(',','.').replace(/[x×]$/i,'')
 const named=['1','1/2','1/4','1/8'].indexOf(t)
 if(named>=0)return roomRates[named]
 const n=Number(t)
 return roomRates.includes(n)?n:1
}

// Keep a single physical timeline. Fast monitors and slow motion can
// show several *live* poses within a 60 Hz recording interval. Only its
// final pose gets a tape slot. A small remainder carries across rate
// changes and no substep ever has near-zero duration.
const units=16
export class RoomClock{
 constructor(hz,rate=1){
  this.hz=hz
  this.rate=readRate(rate)
  this.reset()
 }
 reset(){
  this.frozen=false;this.remainder=0;this.done=0
 }
 cycle(dir=1){
  const i=roomRates.indexOf(this.rate)
  this.rate=roomRates[(i+dir+roomRates.length)%roomRates.length]
 }
 advance(dt,emit){
  if(this.frozen)return false
  this.remainder+=dt*this.rate*this.hz*units
  let ticks=Math.floor(this.remainder+1e-8)
  if(ticks<1)return false
  this.remainder=Math.max(0,this.remainder-ticks)
  while(ticks>0){
   const run=Math.min(units-this.done,ticks)
   this.done+=run
   ticks-=run
   const record=this.done===units
   emit(run/(units*this.hz),record)
   if(record)this.done=0
  }
  return true
 }
 // Stop on a real captured frame. Stepping advances to the very next
 // frame, never stepping over a partially completed one.
 hold(emit,step=false){
  if(this.done||step)emit((units-this.done)/(units*this.hz),true)
  this.remainder=this.done=0
  this.frozen=true
 }
}
export function makeRoomFlight(b,index,other,weather,strength,on){
 const def=rooms[index]
 const {zone,x,w,h,l,pole}=def
 // Bounds stop at the inside face of the framing, rather than the
 // hidden wall behind it. The two sills and braces get local colliders.
 const dx=index===1?.121:index===2?.583:.49
 const dz=index===1?.12:index===2?.595:.435
 const ceiling=index===1?.122:index===2?.397:.522
 const limits=[x-w/2+dx,0,-l/2+dz,x+w/2-dx,h-ceiling,l/2-dz]
 const s={zone,open:true,skylight:true,ring:0,vanes:[],depart:0}
 const world={boxes:[],limits,perches:[],terrain:()=>0}
 // Keep the updraft in the playable volume. Its core crosses the
 // central line at a marked distance, independently of camera angle.
 world.labLift={x,z:index===1?0:l*.5-(index===2?20:10),r:index===1?3.7:index===2?24:11}
 const low=index>1&&other===2
 const airborne=low||(index===2?other:index===3&&!other)
 const pos=[x,low?.125:airborne?h*.528:0,l/2-(index===1?1.86:index===2?8:6.25)]
 if(pole){
  const {h:y,r,z,span}=pole
  const rest=[x-span*.5,y-r*2,z-r,x+span*.5,y,z+r]
  rest.perch=true
  world.boxes.push(rest)
  for(const side of [-1,1]){
   const u=x+(span*.5-.026)*side
   world.boxes.push([u-.035,0,z-.035,u+.035,y-r*.91,z+.035])
   world.boxes.push([u-.092,0,z-.291,u+.092,.049,z+.291])
   const stop=side*l*.5
   world.boxes.push([x-2.253,1.538,stop-(side>0?.267:0),x+2.253,1.608,stop+(side<0?.267:0)])
  }
  for(const z0 of [-2.8,0,2.8])world.boxes.push([x-w*.5,.919,z0-1.228,x-w*.5+.268,.98,z0+1.228])
  if(!other){pos[1]=y;pos[2]=z}
 }else{
  const span=index===2?10:4,brace=index===2?2.081:.796
  for(let u=span;u<l;u+=span)for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    const inward=.319+brace*(j+1)/3
    const x0=side*(w*.5-inward)-.1,x1=side*(w*.5+.05)+.1
    const height=h-brace+brace*j/3-.16
    world.boxes.push([Math.min(x0,x1),height,l*.5-u-.169,Math.max(x0,x1),h,l*.5-u+.169])
   }
  }
 }
 const f=new Flight(world,s,pos,b,[0,low?0:index===1&&!other?-.096:.026],on)
 f.thermals=[]
 if(pole){
  rails(f)
  if(!other){
   const line=f.rails[0]
   f.seat={line,q:f.p.clone(),t:.5,label:line.label,time:.716,released:true,facing:0}
   f.perched=line.data;f.fly=false;f.ground=pole.h
   f.drive.perch=true;f.drive.supportRadius=pole.r
  }
 }
 if(airborne){
  if(low){
   f.fly=true;f.v.set(0,0,-12.3)
   f.speed=f.airSpeed=f.drive.groundSpeed=12.3
   f.drive.clearance=pos[1]
  }else f.v.set(0,-.213,index===3?-8.56:-12.61)
  f.glide=.963;f.drive.landingTime=2
 }
 setWeather(f,s,...roomWeather(index,weather,strength))
 return {f,s,def,low}
}
const aimOrigin=new Vector3()
export function aimRoomRail(f,cam,firstPerson){
 if(!f?.world||!f.rails?.length||f.dock||f.seat)return null
 const aim=firstPerson?cam:{
  position:aimOrigin.copy(f.p).addScaledVector({x:0,y:1,z:0},f.viewHeight),
  getWorldDirection:v=>v.copy(f.headingVector)
 }
 return findRail(f,aim,false)||findRail(f,aim,true)
}
