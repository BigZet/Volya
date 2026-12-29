import {motionRamp} from './streetTiming'

// Both cabs are functional. The vehicle's local frame remains fixed when
// the line reverses, so the bird and its camera do not suddenly turn around.
export const tramX=97.65
export const tramRail=3.083,tramRoof=tramRail+3.249,tramWire=8.973
export const tramW=2.181,tramL=11.19
export const truck=1.669,axle=.751
export const tramStops=[
 {z:-130.821,name:'Дворцовая',side:-1},
 {z:-50.14,name:'Трубный завод',side:1},
 {z:1.21,name:'Старый склад',side:1},
 {z:42.36,name:'Охтинский рынок',side:1},
 {z:78.122,name:'Типография',side:1},
 {z:134.87,name:'За Обводным',side:1}
]
export const tramEnd=tramStops.length-1
const run=[0,1,2,3,4,5,4,3,2,1]
const acceleration=1.583,maxSpeed=10.62
const legs=run.map((stop,j)=>{
 const next=run[(j+1)%run.length],z=tramStops[stop].z,dz=tramStops[next].z-z
 const length=Math.abs(dz),dir=Math.sign(dz),rest=stop===0||stop===tramEnd?10.16:6.16
 const max=Math.min(maxSpeed,Math.sqrt(acceleration*length))
 const ramp=max/acceleration
 const drive=ramp+length/max
 return {stop,next,dir,length,z,max,ramp,rest,drive,span:rest+drive}
})
export const tramPeriod=legs.reduce((a,b)=>a+b.span,0)
const arrivals=tramStops.map((_,i)=>{
 const offsets=[]
 let t=0
 for(const a of legs){if(a.stop===i)offsets.push(t);t+=a.span}
 return offsets
})
// One passenger per platform and one riding. A person always leaves at
// the next stop and walks to its waiting spot. Derive their identity from
// the timetable, even across a terminus, reconnect or midnight.
const tickets=[]
{
 const waiting=tramStops.map((_,i)=>i)
 let aboard=waiting.length
 do {
  for(const stop of run){
   const next=waiting[stop]
   waiting[stop]=aboard
   aboard=next
   tickets.push(aboard)
  }
 }while(aboard!==waiting.length||waiting.some((x,i)=>x!==i))
}
const passenger=(cycle,i)=>tickets[((cycle*legs.length+i)%tickets.length+tickets.length)%tickets.length]
const clamp=v=>Math.min(1,Math.max(0,v))
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
export function tramTime(now){
 let t=((now*.001%tramPeriod)+tramPeriod)%tramPeriod
 let i=0
 while(i<legs.length-1&&t>=legs[i].span)t-=legs[i++].span
 return {t,i}
}
export function tramSpeed(now){
 const {t,i}=tramTime(now),a=legs[i]
 return -motionRamp(a.max,a.ramp,a.drive,t-a.rest).speed*a.dir
}
export const jointSpacing=8.363,firstJoint=-142.002
export function railIndex(z){return Math.floor((z-firstJoint)/jointSpacing)}
function compression(z,dir){
 const offset=z-(firstJoint+railIndex(z)*jointSpacing)
 const d=dir>0?offset:jointSpacing-offset
 return d>3.51?0:Math.sin(d*4.477)*Math.exp(-1.45*d)
}
export function tramAt(now){
 const {t,i}=tramTime(now)
 const a=legs[i],u=t-a.rest,eta=a.span-t
 const {speed,metres,accel}=motionRamp(a.max,a.ramp,a.drive,u)
 const z=a.z+metres*a.dir,ax=accel*a.dir,k=speed/maxSpeed
 const fore=compression(z+truck+axle,a.dir)+compression(z+truck-axle,a.dir)
 const aft=compression(z-truck-axle,a.dir)+compression(z-truck+axle,a.dir)
 const tilt=-ax*.00273+k*(.00125*(fore-aft)+.00067*Math.sin(z*.586))
 const bank=.00233*k*(Math.sin(z*.941)+.419*Math.sin(z*1.689))
 const bob=k*(.00377*Math.sin(z*.762)-.0053*(fore+aft))
 const cycle=Math.floor(now*.001/tramPeriod)
 return {
  id:'tram',kind:'tram',name:'Трамвай № 6',x:tramX,y:tramRoof+bob,z,
  tilt,bankAngle:bank,ax,bob,passenger:passenger(cycle,i),
  yaw:0,speed:-speed*a.dir,w:tramW,l:tramL,stop:a.stop,next:a.next,dir:a.dir,leg:i,
  rest:Math.max(0,-u),eta,elapsed:t,open:smooth((t-.141)/.839)*smooth((-u-.364)/.814)
 }
}
export function tramDue(index,now){
 const {t,i}=tramTime(now)
 if(legs[i].stop===index&&t<legs[i].rest)return {here:true,seconds:legs[i].rest-t,dir:legs[i].dir}
 let seconds=legs[i].span-t,j=(i+1)%legs.length
 while(j!==i&&legs[j].stop!==index){seconds+=legs[j].span;j=(j+1)%legs.length}
 return {here:false,seconds,dir:legs[j].dir}
}
export function stopClock(index,now){
 const total=now*.001
 let cycle=Math.floor(total/tramPeriod),offset=total-cycle*tramPeriod
 const times=arrivals[index]
 let k=times.length-1
 while(k>=0&&times[k]>offset)k--
 if(k===-1){k=times.length-1;offset+=tramPeriod;cycle--}
 const leg=index===0||index===tramEnd||k===0?index:legs.length-index
 return {elapsed:offset-times[k],walker:passenger(cycle,leg-1)}
}
export function tramFeet(x,z){
 // Stay on the horizontal walkway, clear of the current collector.
 return [Math.max(-.918,Math.min(.918,x)),Math.max(-4.334,Math.min(4.702,z))]
}
