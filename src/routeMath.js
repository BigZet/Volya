import {ferries,boatAt,boatReleases} from './nevaRoutes'
import {tramAt} from './nevaTramRoute'
import {sealIds,sealPose,sealLane} from './nevaTaxiRules'
import {driveCab,roadLegal,parkCab,parkedId} from './nevaCabRules'
import {speedPlan} from './streetTiming'
import {boardIds,deckAt,skateDrive} from './nevaSkateRules'
import {clampFeet} from './nevaFooting'
import {skate} from './nevaPlan'
const {PI,cos,sin,atan2,hypot,max,min,abs,sign,sqrt}=Math
const clamp=(v,a=0,b=1)=>min(b,max(a,v))
const mod=(v,n)=>((v%n)+n)%n,lerp=(a,b,t)=>a+(b-a)*t
const H=PI/2
// Metres on an unwrapped kerb. Split bends from straights so the same
// arclength works for wheels, feet, doors and the server's stop timetable.
function loop(l,t,r,b,radius){
 const a=b-t-2*radius,c=r-l-2*radius,s=H*radius
 const lens=[a,s,c,s,a,s,c,s],len=2*(a+c+2*s)
 function at(d){
  d=mod(d,len)
  let index=0
  while(index<7&&d>lens[index])d-=lens[index++]
  const u=d/radius,h=cos(u)*radius,k=sin(u)*radius
  switch(index){
   case 0:return [l,b-radius-d,0]
   case 1:return [l+radius-h,t+radius-k,-u]
   case 2:return [l+radius+d,t,-H]
   case 3:return [r-radius+k,t+radius-h,-H-u]
   case 4:return [r,t+radius+d,-PI]
   case 5:return [r-radius+h,b-radius+k,-PI-u]
   case 6:return [r-radius-d,b,H]
   case 7:return [l+radius-k,b-radius+h,H-u]
  }
 }
 // Heading follows a chord between axle contacts. Curvature enters and
 // leaves the bend progressively while the centreline stays on the road.
 function frame(d,wheelbase,dir){
  const [x,z]=at(d),half=.5*wheelbase*dir
  const [ax,az,a]=at(d-half),[bx,bz,b]=at(d+half)
  const yaw=atan2(ax-bx,az-bz),bend=turn(a,b)/wheelbase
  const approach=at(d+dir*6.67)[2]
  return {x,z,yaw,bend,signal:Math.abs(bend)>.008||Math.abs(turn(b,approach))>.06}
 }
 return {at,frame,len,a,c,s}
}
const inner=loop(-8.75,-34.5,30.75,53.5,6)
const outer=loop(-87.12,-64.57,34.25,95.91,5.5)
export const stops=['Почтамт','Обсерватория','Рыбный рынок','Стадион']
const stations=[47.5-8.62,inner.a+inner.s+13.55,inner.len*.5+55.14,inner.len*.5+inner.a+inner.s+19.95]
const busV=9.4,dwell=5.65,busTurn=3.63
const busArc=[inner.a,inner.a+inner.s+inner.c,inner.len*.5+inner.a,inner.len-inner.s]
const legs=stations.map((d,i)=>{
 const stop=i===3?stations[0]+inner.len:stations[i+1],arc=busArc[i]
 return speedPlan([
  [arc-d,0,busTurn,busV,1.763],
  [inner.s,busTurn,busTurn,busTurn,1],
  [stop-arc-inner.s,busTurn,0,busV,1.963]
 ])
})
const times=legs.map(p=>p.duration+dwell)
export const schedule=times.reduce((a,b)=>a+b,0)
const starts=times.map((_,i)=>times.slice(0,i).reduce((a,b)=>a+b,0))
const visitor=(cycle,i)=>mod(cycle*4+i,5)
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
export function busClock(i,now){
 const t=now*.001,cycle=Math.floor(t/schedule)
 const elapsed=t-cycle*schedule-starts[i]
 if(elapsed<0)return {elapsed:elapsed+schedule,passenger:visitor(cycle-1,i-1)}
 return {elapsed,passenger:visitor(cycle,i-1)}
}
export function busAt(now){
 const elapsed=now*.001,cycle=Math.floor(elapsed/schedule)
 let t=elapsed-cycle*schedule,i=0
 while(i<3&&t>=times[i])t-=times[i++]
 const u=t-dwell,left=times[i]-t
 const {metres,speed,accel}=legs[i].at(u)
 const d=stations[i]+metres
 const {x,z,yaw,bend,signal}=inner.frame(d,5.352,1)
 const side=bend*speed*speed,ride=speed/busV
 const sink=ease(t/.637)*ease(-u/.604)
 const bob=-.039*sink+ride*(.0028*sin(d*1.428)+.00162*sin(d*3.721))
 const tilt=.00391*accel+ride*.00107*sin(d*.91)
 const bankAngle=-.014*sink-.0097*side+ride*.00131*sin(d*1.681)
 return {id:'bus',kind:'bus',name:'Автобус № 17',x,y:6.351+bob,z,yaw,speed,w:2.48,l:9.85,
   stop:i,rest:max(0,-u),eta:left,elapsed:t,next:(i+1)%4,passenger:visitor(cycle,i),
   tilt,bankAngle,bob,bend,ax:accel,signal:signal||left<1.78||t<.42?1:t>4.72&&t<7.248?-1:0,
   open:ease((t-.163)/.651)*ease((-u-.223)/.589)}
}
export const stationAt=i=>inner.at(stations[i])
export const busAim=now=>{const q=busAt(now);return [q.x,q.y,q.z]}
export const carCount=9
const cabTurn=4.435,cabV=10.85
const ring=speedPlan([outer.a,outer.c,outer.a,outer.c].flatMap(d=>[
 [d,cabTurn,cabTurn,cabV,2.77],[outer.s,cabTurn,cabTurn,cabTurn,1]
]))
export const paints=[0xeab320,0x546b82,0x841b1c,0xd4d9da,0xb8832d,0x33423e,0xc9cacc,0x252f3d,0x214758,0xffbb25]
export const carAt=(i,now)=>{
 const t=mod(-now*.001+(i+.17)*ring.duration/carCount,ring.duration)
 const {metres,speed,accel}=ring.at(t),{x,z,yaw,bend,signal}=outer.frame(metres,2.81,-1)
 const ax=-accel,tilt=ax*.00396
 const bankAngle=-bend*speed*speed*.0069
 return {id:'cab'+i,kind:'car',name:'Автомобиль',x,y:4.514,z,yaw,speed,w:1.49,l:1.81,
  car:i,ax,bend,tilt,bankAngle,signal:signal?-1:0}
}
export const ferryAt=(i,now)=>{
 const f=ferries[i], [x,y,z,tilt,bankAngle]=boatAt(i,now)
 return {id:'boat'+i,kind:'boat',name:(i?'Катер «':'Пароход «')+f.name+'»',x,y,z,tilt,bankAngle,yaw:f.speed>0?-H:H,speed:abs(f.speed),w:f.width,l:f.length,edge:boatReleases(i,now)}
}
export function toyAt(id){
 if(boardIds.includes(id))return deckAt(id)
 if(id==='rc')return {id,kind:id,name:'Радиомашинка',x:-31,y:3.428,z:33,yaw:-H,speed:0,w:.356,l:.929}
 if(id==='seat0'||id==='seat1')return {id,kind:'swing',name:'Качели',x:id==='seat0'?15.05:16.85,y:3.755,z:3.25,yaw:0,angle:0,rate:0,speed:0,w:.56,l:.314}
}
export const toyNames=[...boardIds,'rc','seat0','seat1']
export const rideList=['bus',...toyNames,...Array.from({length:carCount},(_,i)=>'cab'+i),parkedId,...ferries.map((_,i)=>'boat'+i),'tram',...sealIds]
export function getRide(id,now){
 if(id==='bus')return busAt(now)
 if(id==='tram')return tramAt(now)
 if(id===parkedId)return parkCab()
 if(sealIds.includes(id))return sealPose(sealLane(id),now)
 if(id.startsWith('cab'))return carAt(+id.at(-1),now)
 if(id.startsWith('boat'))return ferryAt(+id.at(-1),now)
 return toyAt(id)
}
export function locate(q,dx=0,dz=0,dy=0){
 const c=cos(q.yaw),s=sin(q.yaw)
 const pitch=q.tilt||0,roll=q.bankAngle||0
 return [q.x+c*dx+s*dz,q.y+dy+dx*roll-dz*pitch,q.z-s*dx+c*dz]
}
export function localPt(q,p){
 let dx=p[0]-q.x,dz=p[2]-q.z,c=cos(q.yaw),s=sin(q.yaw)
 const u=c*dx-s*dz,v=c*dz+s*dx
 return [u,p[1]-q.y-u*(q.bankAngle||0)+v*(q.tilt||0),v]
}
export function footSpot(q,p){
 const [x,,z]=localPt(q,p)
 return clampFeet(q,x,z)
}
export function reachable(q,p,margin=0){
 if(!q||q.edge)return false
 let [x,y,z]=localPt(q,p)
 if(q.kind==='seal')return hypot(x,z,y*.812)<3.322+margin
 const toy=toyNames.includes(q.id),h=toy?.85:q.kind==='bus'||q.kind==='tram'?3.41:1.64
 return y>=-h-margin&&y<=(toy?3.45:6.5)+margin&&hypot(max(0,abs(x)-q.w*.5),max(0,abs(z)-q.l*.5),max(0,y)*.74)<(toy?3.52:6.32)+margin
}
export function rideName(q){return q.kind==='car'&&q.owner?'Такси стаи':q.name}
export function knobs(a={}){return {gas:clamp(Number(a.gas)||0,-1,1),steer:clamp(Number(a.steer)||0,-1,1),brake:!!a.brake,boost:!!a.boost}}
export function turn(a,b){return atan2(sin(b-a),cos(b-a))}
const smooth=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt))
export function drive(q,dt,input,now,state){
 const {gas,steer,brake,boost}=input
 q.lean??=0;q.speed??=0;q.distance??=0;q.height??=0;q.dy??=0;q.angle??=0
 if(q.kind==='swing'){
  const {rate,angle}=q
  // Accelerate by shifting weight on the upward half of each stroke.
  let pump=gas*1.46*cos(angle)
  q.rate=clamp(rate+dt*(pump-4.66*sin(angle)-(.185+.17*abs(rate)+(brake?3.41:0))*rate),-3.3,3.3)
  q.angle=clamp(angle+q.rate*dt,-1.23,1.23)
  if(abs(q.angle)>=1.23&&q.angle*q.rate>0)q.rate*=-.54
  q.z=3.25-2.105*sin(q.angle)
  q.y=5.86-2.105*cos(q.angle)
  q.speed=2.105*q.rate*cos(q.angle)
  q.dy=2.105*q.rate*sin(q.angle)
  return
 }
 if(q.kind==='car')return driveCab(q,dt,input,now,state)
 if(q.kind==='deck')return skateDrive(q,dt,input,now)
 let top=boost?14.62:11.5
 let acc=11.9
 let v=q.speed,rev=gas*v<0
 let loss=brake?13.84:gas?0:3.5
 const slope=0
 if(q.height<=.005){
  v+=dt*(gas*acc*(rev?1.99:1)+slope*sin(q.yaw)*8.66)
  v=sign(v)*max(0,abs(v)-dt*loss)
  v=clamp(v,-top*.47,top)
 }
 const power=3.88
 q.lean=smooth(q.lean,steer,9.6,dt)
 q.yaw-=q.lean*power*dt
 let x=q.x-v*dt*sin(q.yaw),z=q.z-v*dt*cos(q.yaw)
 {
  const old=skate(q.x,q.z),bounce=(a,lo,hi)=>clamp(a,lo,hi)
  if(z<17.49||z>41.51){z=bounce(z,17.49,41.51);v*=-.73;q.bump=now}
  const ramp=z<21.86||z>37.14,limit=ramp?13.75:9.77
  if(abs(x+31)>limit){
   if(ramp&&abs(v)>3.4&&q.height<=.01){
    q.dy=clamp(1.4+abs(v)*.52,3.77,6.28);q.take=now;q.bank=(q.bank||0)+1
   }
   x=-31+limit*sign(x+31)
   v*=-.836
   q.bump=now
  }
  let ground=skate(x,z)
  if(ground>old+q.height+.081){x=q.x;z=q.z;ground=old;v*=-.52}
  if(q.height>0||q.dy>0||old>ground+.123){
   q.height=max(0,q.height+old-ground+q.dy*dt);q.dy-=dt*11.57
   if(!q.height){q.dy=0;if(q.take)q.land=now}
  }
  q.angle=smooth(q.angle,atan2(-slope*sin(q.yaw),1),13,dt)
  q.y=ground+.228+q.height
 }
 q.x=x;q.z=z;q.speed=v;q.distance+=abs(dt*v)
}
export const onRoad=roadLegal
// Continuous loops. No checkpoint requires a U-turn in a live lane.
export const rally=[
 [-10.48,4.5,53.46,'Стадион'],[-10.5,4.5,13.04,'Переулок'],[-10.58,4.5,-35.12,'Почтамт'],
 [31.63,4.5,-35.12,'Отель'],[32.32,4.5,-62.74,'Нева'],[-86.14,4.5,-63.36,'Васильевский'],
 [-86.14,4.5,55.61,'Депо'],[-43.52,4.5,55.25,'Главные ворота']
]
export const cabCircuits=['Васильевский','Белые ночи','Южное кольцо']
const itineraries=[rally,[
 [32.5,4.5,55.25,'Крюков мост'],[32.5,4.5,-36.25,'Гостиница'],[32.5,4.5,-63.38,'Разводной мост'],
 [32.5,4.5,-111.47,'Музей механики'],[97.65,4.5,-111.47,'Пристань'],[97.65,4.5,-36.25,'Вокзал'],
 [97.65,4.5,11.53,'Трамвайная линия'],[97.65,4.5,55.25,'Рыбный рынок']
],[
 [-10.5,4.5,94.4,'Променад'],[32.5,4.5,94.4,'Крыши'],[32.5,4.5,122,'Южный порт'],
 [97.65,4.5,122,'Верфь'],[97.65,4.5,94.4,'Шлюз'],[97.65,4.5,55.25,'Рыбный рынок'],
 [32.5,4.5,55.25,'Крюков мост'],[-10.5,4.5,55.25,'Стадион']
]]
export function rallyFirst(q){let best=0,dist=Infinity;for(let [index,[x,y,z]] of itineraries[q.route||0].entries()){let d=hypot(x-q.x,z-q.z);if(d<dist){dist=d;best=index}}return best}
export const rallyPoint=q=>itineraries[q.route||0][((q.rally||0)+(q.score||0))%rally.length]
export const cabSays=['KeyA','KeyD','KeyW','KeyS']
export const cabLetters=['A','D','W','S']
export const punch=(time,seed)=>.5+.5*sin((time-seed)*.0047)
export const trickNames=['Кикфлип','Хилфлип','Поп-шовит','Вертолёт','Бочка','Сальто']
export const tricks=[0,1,2,3,4,5]

export const rcGates=[[-37.8,30],[-37.8,19.14],[-29.44,20.63],[-22.98,28.64],[-31.22,34.51],[-37.9,39.13],[-24.65,39.57],[-26.62,26.97],[-32.72,26.2],[-38.2,29.76]]
export const rideIcon={deck:'bike',rc:'gamepad-2',swing:'move-vertical',bus:'bus',boat:'ship',car:'car',tram:'cable-car',seal:'waves'}
export function trickIndex(q,action){return (action==='jump'?0:3)+(q.lean<-.34?0:q.lean>.34?1:2)}
export const busStops=[.27,.65,.39,.77]
export const punchHit=(q,time)=>q.rest>.04&&Math.abs(punch(time,0)-busStops[q.stop])<.153
