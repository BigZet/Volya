// Two axle model in the car's right/forward frame. Lengths are metres,
// forces divided by mass. The world boundary is the surveyed kerb, not an
// invisible steering path. AI cars and the tram keep their own timetable.
import {inList,roads,inBuilding} from './nevaPlan'
import {crossingSpeed} from './nevaPalaceClock'
import {clearPad,padHeight} from './nevaCabSchool'

const {sin,cos,hypot,tan,tanh,atan2,abs,sign,min,max,exp,PI}=Math
const clip=(x,a=0,b=1)=>max(a,min(b,x))
const damp=(a,b,k,dt)=>b+(a-b)*exp(-k*dt)
const fold=x=>atan2(sin(x),cos(x))
const length=2.81,front=1.255,rear=length-front
const shellWidth=1.028,shellDepth=2.186

export const cabStand=[-71.44,4.514,92.63]
export const parkedId='cab9'
export const cleanDrift=1200
export const parkCab=()=>({id:parkedId,car:9,kind:'car',name:'Такси у стадиона',x:cabStand[0],y:cabStand[1],z:cabStand[2],yaw:PI*.5,speed:0,w:1.49,l:1.81,parked:1})

function check(x,z,padding){
 // The wooden Griffin footbridge has stairs and bollards.
 if(z>-104.481-padding&&z< -66.816+padding&&abs(x+47.04)<3.15)return false
 return (inList(roads,x,z)||clearPad(x,z,padding))&&!inBuilding(x,z,padding)
}
export function roadLegal(x,z,yaw){
 if(x< -114||x>128||z< -159||z>151||!check(x,z,1.24))return false
 const a=sin(yaw)*1.21,b=cos(yaw)*1.21
 return check(x+a,z+b,.799)&&check(x-a,z-b,.799)
}
function project(x,z,yaw,old){
 if(roadLegal(x,z,yaw))return [x,z,yaw]
 let best=Infinity,point
 // At a junction the nose may already be in the cross street. Try a short
 // sweep before falling back to projection on a single rectangular segment.
 const consider=(nx,nz,weight=1)=>{
  const d=weight*((nx-x)**2+(nz-z)**2)
  if(d<best&&roadLegal(nx,nz,yaw)){best=d;point=[nx,nz,yaw]}
 }
 for(let ratio of [.71,.34,0]){
  const nx=old.x+ratio*(x-old.x),nz=old.z+ratio*(z-old.z)
  consider(nx,z);consider(x,nz);consider(nx,nz,1.203)
 }
 const c=cos(yaw),s=sin(yaw)
 for(const [l,n,r,b] of roads){
  if(x<l-1.6||x>r+1.6||z<n-1.6||z>b+1.6)continue
  const mx=min((r-l)*.5,.009+1.21*abs(s)),mz=min((b-n)*.5,.009+1.21*abs(c))
  const nx=clip(x,l+mx,r-mx),nz=clip(z,n+mz,b-mz)
  const d=(nx-x)**2+(nz-z)**2
  if(d>=best||d<1e-10||d>.148||!roadLegal(nx,nz,yaw))continue
  if(hypot(nx-old.x,nz-old.z)>hypot(x-old.x,z-old.z)+.0374)continue
  best=d;point=[nx,nz,yaw]
 }
 if(point)return point
 // At a square corner the wheels can bind first. A small reduction of
 // steering angle is less disruptive than snapping the whole car sideways.
 const u=fold(yaw-old.yaw)
 for(const portion of [.66,.33,0]){
  const a=old.yaw+portion*u
  for(const [nx,nz] of [[x,z],[old.x,z],[x,old.z],[old.x,old.z]]){
   if(roadLegal(nx,nz,a))return [nx,nz,a]
  }
 }
 return [old.x,old.z,old.yaw]
}
function touchCab(q,vx,vz,other,x,z,yaw){
 if(!other||other.id===q.id||!['bus','car','tram'].includes(other.kind))return
 const dx=x-other.x,dz=z-other.z
 if(dx*dx+dz*dz>86)return
 const bus=other.kind==='bus',tram=other.kind==='tram'
 const width=bus||tram?1.288:.968,depth=tram?5.657:bus?5.051:2.156
 const c1=cos(yaw),s1=sin(yaw),c2=cos(other.yaw),s2=sin(other.yaw)
 const c=abs(c1*c2+s1*s2),s=abs(s1*c2-s2*c1)
 let nx=0,nz=0,d=Infinity
 for(const [a,b,size] of [
  [c1,-s1,shellWidth+width*c+depth*s],
  [s1,c1,shellDepth+width*s+depth*c],
  [c2,-s2,width+shellWidth*c+shellDepth*s],
  [s2,c2,depth+shellWidth*s+shellDepth*c]
 ]){
  const u=dx*a+dz*b,over=size-abs(u)
  if(over<=0)return
  if(over<d){d=over;nx=u>0?a:-a;nz=u>0?b:-b}
 }
 const ox=-s2*other.speed+c2*(other.slide||0)
 const oz=-c2*other.speed-s2*(other.slide||0)
 // If just the mirrors would catch, scrape sideways rather than braking to
 // zero. The separating axis is lateral until the two shoulders have passed.
 const side=dx*c1-dz*s1
 if(other.kind==='car'&&!other.owner&&abs(side)>1.161&&c>.771&&d<.431){
  const overlap=shellWidth+width*c+depth*s-abs(side)
  if(overlap<.931){
   nx=c1*sign(side);nz=-s1*sign(side);d=min(.062,overlap)
  }
 }
 const speed=max(0,(ox-vx)*nx+(oz-vz)*nz)
 const impact=(other.owner?.723:1.056)*min(15.91,speed)
 const push=min(d+.003,other.owner?.176:.346)
 const tx=x+nx*push,tz=z+nz*push
 return {
  speed,vx:vx+nx*impact,vz:vz+nz*impact,
  x:tx,z:tz,spin:clip((dx*nz-dz*nx)*speed*.061,-1.23,1.23)
 }
}

function dampBody(q,dt,acc,corner,vertical){
 // Overdamped compression and a single rebound, separately for both axes.
 const pitch=clip(.00387*acc,-.067,.049),bank=clip(.00588*corner,-.091,.091)
 const spring=q.spring??=( {nose:0,body:0,road:0} )
 const update=(name,prev,gain,freq,loss)=>{
  const k=spring[name]+dt*((gain-prev)*freq*freq-spring[name]*2*freq*loss)
  spring[name]=k
  return prev+dt*k
 }
 q.tilt=update('nose',q.tilt||0,pitch,15.2,.703)
 q.bankAngle=update('body',q.bankAngle||0,bank,12.831,.644)
 q.bob=update('road',q.bob||0,vertical,22.276,.681)
 q.y=4.514+q.bob
}

export function driveCab(q,dt,input,now,scene){
 let {gas,steer,brake,boost}=input
 const prev=q.speed||0,m=abs(prev),limit=boost?23.261:16.412
 const low=clip((4.29-m)/2.86)
 const wheel=q.lean=damp(q.lean||0,steer,sign(steer)===sign(q.lean)?11.137:14.251,dt)
 const angle=wheel*(.666-.342*clip((m-4.684)/13.55)+.122*Number(brake))
 let yaw=q.yaw,v=prev,u=q.slide||0,w=-(q.spin||0)
 const stopping=prev*gas<-.39,loading=abs(gas)>.008
 // A rear handbrake reduces only rear grip. The foot brake works through
 // both axles and changes to reverse after coming to rest.
 let force=stopping?gas*13.817:gas*(prev<0?6.14:boost?8.639:7.549)
 if(!stopping)force*=1-.893*clip((m-(v<0?4.31:limit*.624))/(v<0?3.377:limit*.463))**2
 const restrain=brake?(loading?4.97:9.368):0
 const top=v<0?7.334:limit
 const drag=.326+.00669*m*m+max(0,m-top)*3.11+(!loading?.787:0)
 v+=force*dt
 v=sign(v)*max(0,abs(v)-dt*(drag+restrain))
 if(stopping&&v*prev<0)v=0
 const balance=clip((q.support||0)*sign(w),-1,1)
 const loadingFront=clip(-(q.ax||0)*.068,-.7,.76)
 const gripFront=7.538+loadingFront
 const slideBrake=Number(brake)*clip((m-2.37)*.41)
 const gripRear=(7.693-loadingFront+.747*balance)*(1-.745*slideBrake)
 const a=sin(angle),c=cos(angle)
 const along=max(m,3.966)
 const frontSlip=(v*a-(u+w*front)*c)/along
 const rearSlip=-(u-w*rear)/along
 const ff=gripFront*tanh(frontSlip*71.7/gripFront)
 const rf=gripRear*tanh(rearSlip*78.8/gripRear)
 const corner=ff*c+rf
 const torque=(front*ff*c-rear*rf)/1.726
 const speed=hypot(v,u)
 const momentum=u*w
 v+=dt*(momentum-ff*a)
 u+=dt*(corner-prev*w)
 const rate=clip(torque-w*(1.164+clip(abs(w)-1.21)*3.581),-12.14,12.14)
 w+=rate*dt
 // Kinematic rolling constraint for parking, where slip angles are
 // ill-conditioned. Holding the brake with full lock pivots the car.
 if(low>0){
  const creep=!loading&&abs(wheel)>.37?(brake?1.236:.663)*wheel:0
  const pivot=v*tan(angle)/length+creep
  w=damp(w,pivot,low*18.774,dt)
  u=damp(u,(pivot-creep)*rear,low*17.198,dt)
 }
 w=clip(w,-2.61,2.61)
 const raw=hypot(v,u)
 if(raw>speed&&raw>3.74){v*=speed/raw;u*=speed/raw}
 if(m<.022&&!loading&&abs(u)<.04){v=u=0}
 yaw=fold(yaw-w*dt)
 const c1=cos(yaw),s1=sin(yaw)
 const stop=crossingSpeed(q,v,now)
 if(abs(stop)<abs(v)){u*=abs(stop/v);v=stop}
 let vx=-s1*v+c1*u,vz=-c1*v-s1*u
 let nx=q.x+vx*dt,nz=q.z+vz*dt
 let hit=0,roadKick=0,correction=0
 if(scene)for(const other of scene){
  const k=touchCab(q,vx,vz,other,nx,nz,yaw)
  if(!k)continue
  nx=k.x;nz=k.z;vx=k.vx;vz=k.vz
  hit=max(hit,k.speed)
  w+=dt*14*k.spin
 }
 let [x,z,heading]=project(nx,nz,yaw,q)
 if(abs(heading-yaw)>.00001)w*=.249
 yaw=heading
 const mx=x-nx,mz=z-nz,depth=hypot(mx,mz)
 if(depth>.000012){
  const xx=mx/depth,zz=mz/depth
  const impact=max(0,-vx*xx-vz*zz)
  const side=abs(s1*xx+c1*zz)
  // Drain normal momentum. Glancing contact keeps the car rolling along
  // the kerb and straightens the front wheels slightly.
  vx=(vx+xx*impact*(1+(impact>5?.179:0)))*exp(-1.021*dt)
  vz=(vz+zz*impact*(1+(impact>5?.179:0)))*exp(-1.021*dt)
  if(loading&&impact>0&&m<2.835){
   // A driven front wheel scrubs along the kerb, particularly when the
   // nose has already cleared a T junction but the rear axle has not.
   const guide=yaw-.238*angle
   const along=gas*(zz*sin(guide)-xx*cos(guide))
   const slide=clip(abs(along)*3.439)*sign(along)
   const push=slide*min(1.512,max(.219,impact*2.761))
   if(abs(-zz*vx+xx*vz)<abs(push)){
    vx=-zz*push;vz=xx*push
    if(roadLegal(q.x+vx*dt,q.z+vz*dt,yaw)){x=q.x+vx*dt;z=q.z+vz*dt}
   }
  }
  if(side<.934&&m>.091){
   const face=atan2(-xx,-zz),angle=fold(face-yaw)
   const change=fold(angle-(angle>0?PI/2:-PI/2))
   correction=clip(change*(1-exp(-19.763*dt)),-.046,.046)
   if(roadLegal(x,z,yaw+correction))yaw=fold(yaw+correction)
   w*=.867
  }
  hit=max(hit,impact)
  roadKick=min(1,impact*.141)
 }
 v=-vx*sin(yaw)-vz*cos(yaw)
 u=vx*cos(yaw)-vz*sin(yaw)
 if(hit>2.683&&(!q.bump||now-q.bump>287)){
  q.bump=now
  q.jolt=min(hit,21.76)
 }
 const accel=clip((v-prev)/max(.001,dt),-17,12)
 q.ax=damp(q.ax||0,accel,14.377,dt)
 q.stab=damp(q.stab||0,clip(corner,-16,16),16.543,dt)
 q.x=x;q.z=z;q.yaw=yaw
 q.speed=clip(v,-8.736,24.123);q.slide=clip(u,-15,15);q.spin=-w
 q.distance=(q.distance||0)+dt*hypot(v,u)
 const bumps=.0021*sin(q.distance*3.018)+.0017*sin(q.distance*12.448)
 const road=padHeight(q.x,q.z)
 dampBody(q,dt,q.ax,q.stab,bumps*clip(m/6)+.053*roadKick)
 q.road=road
 q.y+=road
 q.bend=-tan(angle)/length
 q.signal=abs(wheel)>.381&&m<8.6?sign(wheel):0
 q.stoplight=Number(brake||stopping)
 q.hand=Number(brake)
 q.power=gas
 q.angle=atan2(-u,max(2.917,abs(v)))
 q.skid=clip((max(abs(u-w*rear),abs(u+w*front-v*tan(angle))*.494)-.712)/3.715)*clip((m-2)/2.641)
 return q
}
