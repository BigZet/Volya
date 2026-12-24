import {ferries,boatAt,boatReleases} from './nevaRoutes'
import {inList,roads,skate,inBuilding} from './nevaPlan'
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
 return {at,len,a,c,s}
}
const inner=loop(-8.75,-34.5,30.75,53.5,6)
const outer=loop(-87.12,-64.57,34.25,95.91,5.5)
export const stops=['Почтамт','Обсерватория','Рыбный рынок','Стадион']
const stations=[47.5-8.62,inner.a+inner.s+13.55,inner.len*.5+55.14,inner.len*.5+inner.a+inner.s+19.95]
const busV=9.4,ramp=2.65,dwell=5.65
const times=stations.map((d,i)=>( (i===3?stations[0]+inner.len:stations[i+1])-d)/busV+ramp+dwell)
export const schedule=times.reduce((a,b)=>a+b,0)
export function busAt(now){
 let t=mod(now*.001,schedule),i=0
 while(t>times[i]&&i<3)t-=times[i++]
 const u=t-dwell,travel=times[i]-dwell,left=travel-u
 let v=busV*clamp(min(u,left)/ramp)
 let d=u<0?0:u<ramp?u*v*.5:left<ramp?(travel-ramp)*busV-left*v*.5:busV*(u-ramp*.5)
 let [x,z,yaw]=inner.at(stations[i]+d)
 return {id:'bus',kind:'bus',name:'Автобус № 17',x,y:6.351,z,yaw,speed:v,w:2.48,l:9.85,stop:i,rest:max(0,-u),eta:left}
}
export const stationAt=i=>inner.at(stations[i])
export const busAim=now=>{const q=busAt(now);return [q.x,q.y,q.z]}
export const carCount=9
export const paints=[0xeab320,0x546b82,0x841b1c,0xd4d9da,0xb8832d,0x33423e,0xc9cacc,0x252f3d,0x214758]
export const carAt=(i,now)=>{
 const d=-now*.001*10.85+(i+.17)*outer.len/carCount
 const [x,z,yaw]=outer.at(d)
 return {id:'cab'+i,kind:'car',name:'Автомобиль',x,y:4.514,z,yaw:yaw+PI,speed:10.85,w:1.49,l:1.81,car:i}
}
export const ferryAt=(i,now)=>{
 const f=ferries[i], [x,y,z]=boatAt(i,now)
 return {id:'boat'+i,kind:'boat',name:'Катер «'+f.name+'»',x,y,z,yaw:f.speed>0?-H:H,speed:abs(f.speed),w:f.width,l:f.length,edge:boatReleases(i,now)}
}
export function toyAt(id){
 if(id==='deck'||id==='rc'){
  const skate=id==='deck'
  return {id,kind:id,name:skate?'Скейтборд':'Радиомашинка',x:-31,y:skate?3.304:3.428,z:skate?25:33,yaw:skate?H:-H,speed:0,w:.356,l:.929}
 }
 if(id==='seat0'||id==='seat1')return {id,kind:'swing',name:'Качели',x:id==='seat0'?15.05:16.85,y:3.755,z:3.25,yaw:0,angle:0,rate:0,speed:0,w:.56,l:.314}
}
export const toyNames=['deck','rc','seat0','seat1']
export const rideList=['bus',...toyNames,...Array.from({length:carCount},(_,i)=>'cab'+i),...ferries.map((_,i)=>'boat'+i)]
export function getRide(id,now){
 if(id==='bus')return busAt(now)
 if(id.startsWith('cab'))return carAt(+id.at(-1),now)
 if(id.startsWith('boat'))return ferryAt(+id.at(-1),now)
 return toyAt(id)
}
export function locate(q,dx=0,dz=0,dy=0){
 const c=cos(q.yaw),s=sin(q.yaw)
 return [q.x+c*dx+s*dz,q.y+dy,q.z-s*dx+c*dz]
}
export function localPt(q,p){
 let dx=p[0]-q.x,dz=p[2]-q.z,c=cos(q.yaw),s=sin(q.yaw)
 return [c*dx-s*dz,p[1]-q.y,c*dz+s*dx]
}
export function footSpot(q,p){
 const [x,,z]=localPt(q,p),dx=max(.02,q.w*.5-.16),dz=max(.02,q.l*.5-.19)
 return [clamp(x,-dx,dx),clamp(z,-dz,dz)]
}
export function reachable(q,p,margin=0){
 if(!q||q.edge)return false
 let [x,y,z]=localPt(q,p)
 const toy=toyNames.includes(q.id),h=toy?.85:q.kind==='bus'?3.41:1.64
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
 let car=q.kind==='car',board=q.kind==='deck'
 let top=car?(boost?19.82:14.6):board?(boost?10.55:8.28):(boost?14.62:11.5)
 let acc=car?8.67:board?6.37:11.9
 let v=q.speed,rev=gas*v<0,road=.0
 let loss=brake?(car?16.6:13.84):gas?0:car?1.896:board?.839:3.5
 const slope=board?max(0,abs(q.x+31)-10.2)*.205*sign(q.x+31):0
 if(q.height<=.005){
  v+=dt*(gas*acc*(rev?1.99:1)+slope*sin(q.yaw)*8.66)
  v=sign(v)*max(0,abs(v)-dt*loss)
  v=clamp(v,-top*(board?.79:.47),top)
 }
 let power=car?clamp(abs(v)/3.3,.31,1)*(v<-.065?-1:1)*(brake?2.58:2.04):board?(q.height>0?3.77:2.79):3.88
 q.lean=smooth(q.lean,steer,9.6,dt)
 q.yaw-=q.lean*power*dt
 let x=q.x-v*dt*sin(q.yaw),z=q.z-v*dt*cos(q.yaw)
 if(car){

  // Slide along the kerb, including when either axle crosses the corner
  // of a T junction. Align the bonnet gently but never force a chosen turn.
  if(!onRoad(x,z,q.yaw)){
    let nearest=streetPoint(x,z,q.yaw)
    if(nearest){
      const [nx,nz]=nearest
      let sx=nx-x,sz=nz-z,away=atan2(-sx,-sz)
      const amount=abs(turn(q.yaw,away))
      if(abs(v)>1.6&&amount>.496&&amount<PI-.496){
        const target=turn(q.yaw,away)>0?away-H:away+H
        q.yaw+=turn(q.yaw,target)*clamp(dt*11)
      }
      if(hypot(sx,sz)>.18||abs(v)>6.28&&abs(cos(amount))>.63)q.bump=now
      v*=1-clamp(dt*(abs(cos(amount))**3*16+.8))
      x=nx;z=nz
    }else{
     x=q.x;z=q.z
     if(!q.bump||now-q.bump>430){q.bump=now;v*=-.29}else v=0
    }
  }
  if(state)for(let other of state){
   if(other.id===q.id)continue
   let [u,,w]=localPt(other,[x,0,z])
   let big=other.kind==='bus',h=big?1.285:.947,b=big?5.063:2.236
   if(abs(u)>h+1.08||abs(w)>b+2.166)continue
   let dx=abs(u)-h-1.059,dz=abs(w)-b-2.148
   let [nx,,nz]=dx>dz?locate(other,(sign(u)||1)*(h+1.059),w):locate(other,u,(sign(w)||1)*(b+2.148))
   if(onRoad(nx,nz,q.yaw)){x=nx;z=nz}
   else{x=q.x;z=q.z}
   if(!q.bump||now-q.bump>400){q.bump=now;v*=-.286}
  }
 }else{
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
  q.y=ground+(board?.104:.228)+q.height
 }
 q.x=x;q.z=z;q.speed=v;q.distance+=abs(dt*v)
}
function streetPoint(x,z,yaw){
 let opts=[],c=cos(yaw),s=sin(yaw)
 for(const [l,n,r,b]of roads){
   if(x<l-1.71||x>r+1.71||z<n-1.71||z>b+1.71)continue
   const mx=min((r-l)*.5,.085+1.21*abs(s)),mz=min((b-n)*.5,.085+1.21*abs(c))
   const u=clamp(x,l+mx,r-mx),v=clamp(z,n+mz,b-mz)
   if(onRoad(u,v,yaw))opts.push([u,v,(x-u)**2+(z-v)**2])
 }
 opts.sort((a,b)=>a[2]-b[2])
 return opts[0]
}
export function onRoad(x,z,yaw){
 if(x< -114||x>128||z< -159||z>151||inBuilding(x,z,1.24))return false
 if(!inList(roads,x,z))return false
 const c=cos(yaw),s=sin(yaw)
 for(let i of [-1,1]){
  let u=x+s*1.21*i,v=z+c*1.21*i
  if(!inList(roads,u,v)||inBuilding(u,v,.8))return false
 }
 return true
}
// The short road rally never asks for an arbitrary point in open space.
// Pick junctions which can also be reached in the reverse direction.
export const rally=[[34.25,4.5,54.5,'Крюков мост'],[-10.48,4.5,53.46,'Стадион'],[-10.58,4.5,-35.12,'Почтамт'],[31.63,4.5,-35.12,'Отель'],[32.32,4.5,-62.74,'Нева'],[-86.14,4.5,-63.36,'Васильевский'],[-86.14,4.5,55.61,'Депо'],[-10.37,4.5,55.61,'Стадион']]
export function rallyFirst(q){let best=0,dist=Infinity;for(let [index,[x,y,z]] of rally.entries()){let d=hypot(x-q.x,z-q.z);if(d<dist){dist=d;best=index}}return best}
export const rallyPoint=q=>rally[((q.rally||0)+(q.score||0))%rally.length]
export const cabSays=['KeyA','KeyD','KeyW','KeyS']
export const cabLetters=['A','D','W','S']
export const punch=(time,seed)=>.5+.5*sin((time-seed)*.0047)
export const trickNames=['Кикфлип','Хилфлип','Поп-шовит','Вертолёт','Бочка','Сальто']
export const tricks=[0,1,2,3,4,5]

export const rcGates=[[-37.8,30],[-37.8,19.14],[-29.44,20.63],[-22.98,28.64],[-31.22,34.51],[-37.9,39.13],[-24.65,39.57],[-26.62,26.97],[-32.72,26.2],[-38.2,29.76]]
export const rideIcon={deck:'bike',rc:'gamepad-2',swing:'move-vertical',bus:'bus',boat:'ship',car:'car'}
export function trickIndex(q,action){return (action==='jump'?0:3)+(q.lean<-.34?0:q.lean>.34?1:2)}
export const busStops=[.27,.65,.39,.77]
export const punchHit=(q,time)=>q.rest>.04&&Math.abs(punch(time,0)-busStops[q.stop])<.153
