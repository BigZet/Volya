// The same clock samples the board, its rider and the two judging windows.
// No fixed-step frame index is sent across the network.
import {skate,rampLift,rampSlope,WALK} from './nevaPlan'
const {abs,min,max,sign,sin,cos,atan2,PI,sqrt,hypot,floor}=Math
const clip=(x,l=0,h=1)=>max(l,min(h,x))
const ease=t=>t*t*(3-2*t)
const fit=(v,t,q,d)=>v+(t-v)*(1-Math.exp(-q*d))
const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
export const boardIds=['deck','deckB']
export const railX=11.808
export const lanes=[20.55,18.45]
export const classroom=[-31,3.319,19.5]
export const acts=6
export const flightMs=1290
const rollOut=2290,crossing=3490,finishRoll=2310
export const interval=flightMs+crossing
export const finalLand=rollOut+(acts-1)*interval+flightMs
export const finishRun=finalLand+finishRoll
export const deckTop=.119
const lip=13.976
const along=5.34
const freeEdge=12.886
const lipFloor=rampLift((lip-10.2)*.25)+WALK
const G=10.72
export function deckAt(id){
 const i=+!!boardIds.indexOf(id)
 return {id,kind:'deck',name:i?'Скейт «Волна»':'Скейт «Нева»',x:-31,y:WALK+deckTop,z:i?18.45:25,
  yaw:i?-.5*PI:.5*PI,speed:0,w:.356,l:.929}
}
export const station=q=>q.id==='deck'?0:1
export const gate=q=>[-31,WALK+deckTop,lanes[station(q)]]
export const entryDistance=q=>hypot(q.x+31,q.z-lanes[station(q)])
export const wheelRise=q=>q.rail?0:.104*(hypot(1,rampSlope(q.x,q.z))-1)*(1-clip((q.height||0)/.241))
export const flipLift=(q,t)=>{
 const f=clip((t-q.trickAt)/335)
 if(!q.trickAt||f>=1||f<=0)return 0
 return (.131+(q.trick===5?.118:.071))*sin(PI*f)
}
export const spanAt=(q,t)=>{
 const spin=flipLift(q,t)*2.814
 const h=clip((q.height||0)*1.11)
 return clip(h*.881+spin*.493+abs(q.lean||0)*.279+abs(q.angle||0)*.37+(q.rail?.469:0))
}
export const stageAt=(start,i)=>start+rollOut+i*interval
export function stunt(seed,i,side){
 // The two boards mirror each other on turns. Introduce modified tricks
 // only after both birds have rehearsed each of the three easier steps.
 const swap=(i<3?seed&1:seed&2)!==0
 const position=i%3===0?2:(i%3-1)^+swap^side
 return (i>=3?3:0)+position
}
export function beat(sk,now){
 if(!sk.start)return {i:0,inAir:false,until:Infinity,prelude:true,final:false}
 const t=now-sk.start,off=t-rollOut
 const i=clip(1+floor((off-flightMs)/interval),0,acts-1)
 const until=rollOut+i*interval-t,final=t>=finalLand
 const side=(i%2===0?-1:1)*(sk.seed&4?-1:1)
 return {t,i,until,final,side,inAir:until<=0&&!final,prelude:t<0,complete:t>=finishRun}
}
export const pumpCenter=498
export const trickCenter=599
export const pumpRange=481
export const trickRange=477
const hermite=(a,b,da,db,u)=>a+(b-a)*ease(u)+(da*(1-u)-db*u)*u*(1-u)
const gradient=(a,b,da,db,u)=>(b-a)*6*u*(1-u)+da*(1-u)*(1-3*u)+db*u*(3*u-2)

// Aerial arc starts tangent to the transition. Just beyond the last truck,
// the outside wheels clear the coping, turn smoothly and fall back inside.
function lipPose(q,side,origin,z,angle,duration,height,t,twist){
 const u=clip(t/duration),w=1-u,dist=min(u,w)*duration
 const exit=clip(dist/.171)
 const extra=.211*(1-(1-exit)**4)
 const bend=ease(u)
 const h=4*u*w*height
 q.x=-31+side*(lip+extra)
 q.z=origin+(z-origin)*bend
 q.y=lipFloor+deckTop+h
 q.height=max(0,q.y-deckTop-skate(q.x,q.z))
 q.dy=4*(1-2*u)*height/duration
 q.yaw=angle+twist*bend
 q.speed=along*1.487*(.309+.691*(1-4*u*w))
 q.vx=side*(u<.5?1:-1)*4*.211/.171*(1-exit)**3
 q.vz=(z-origin)*6*u*w/duration
 q.angle=.878*(1-2*u)**3+.091*sin(2*PI*u)
 q.edgeRoll=4*u*w
 q.bankAngle=-sign(twist)*.156*q.edgeRoll
}
export function skateShow(q,now){
 const sk=q.sk
 if(!sk)return
 const initial=(sk.seed&4?1:-1)
 const aim=-initial*PI*.5,z=lanes[sk.lane]
 const {start}=sk,t=now-start
 q.edgeRoll=q.dy=q.height=q.vz=q.bankAngle=q.slide=0
 if(!start||t<0){
  const [stamp,x,a,yaw,delay]=sk.from
  const u=clip((now-stamp)/delay),v=ease(u)
  q.x=x+(-31-x)*v
  q.z=a+(z-a)*v
  const velocity=6*u*(1-u)*1000/delay
  q.vx=(-31-x)*velocity;q.vz=(z-a)*velocity
  q.speed=hypot(q.vx,q.vz)
  const heading=q.speed>.033?atan2(x+31,a-z):yaw
  q.yaw=yaw+delta(yaw,heading)*ease(clip(u*4))
  q.yaw+=delta(q.yaw,aim)*ease(clip((u-.59)*2.4391))
  q.y=skate(q.x,q.z)+deckTop
  q.angle=0
  return
 }
 const turn=sk.lane===0?1:-1
 const b=beat(sk,now)
 if(b.inAir){
  const bonus=q.pumped===b.i?.416+.248*(q.accuracy||0):0
  const height=G*(flightMs*.001)**2/8-.496+bonus
  const angle=aim+turn*PI*b.i
  lipPose(q,b.side,z,z,angle,flightMs*.001,height,-b.until*.001,turn*PI)
  q.take=stageAt(start,b.i)
  return
 }
 let a=0,c=lip,da=0,dc=along,v=rollOut,u=t/v,dir=initial,index=0
 if(b.final){
  v=finishRoll;u=(t-finalLand)/v;dir=-b.side
  a=-lip;c=0;da=along;dc=0;index=acts
  q.land=start+finalLand
 }else if(b.i>0){
  v=crossing;u=1-b.until/v;dir=b.side
  a=-lip;da=along;index=b.i
  q.land=stageAt(start,b.i-1)+flightMs
 }
 u=clip(u)
 const seconds=v*.001
 const x=hermite(a,c,da*seconds,dc*seconds,u)*dir
 const vx=gradient(a,c,da*seconds,dc*seconds,u)/seconds*dir
 q.x=x-31;q.z=z;q.vx=vx
 const slope=rampSlope(q.x,z)
 q.y=skate(q.x,z)+deckTop
 q.yaw=aim+index*turn*PI
 q.speed=abs(vx)*hypot(1,slope)
 q.dy=vx*slope
 q.angle=atan2(dir*slope,1)
}
export function ollie(q,now){
 if(q.edgeHop||q.height>.025||now<=(q.take||-500)+315)return false
 if(q.rail){
  q.railHit=Math.round(abs(q.z-q.railStart)*100)
  q.rail=0;q.railUntil=now+380
 }
 const slope=rampSlope(q.x,q.z)
 const vy=-sin(q.yaw)*q.speed*slope/hypot(1,slope)
 q.dy=max(3.38,4.03+min(1.11,abs(q.speed)*.122)+vy*.643)
 q.take=now
 q.height=max(.001,q.y-skate(q.x,q.z)-deckTop)
 q.pop=.93
 return true
}
function kickturn(q,side,now){
 const launch=clip(2.35+abs(q.speed)*.516,4.928,7.62)
 const sec=2*launch/G
 const row=q.z<29.5?19.5:39.5
 const z=clip(q.z+q.vz*.367,row-1.96,row+1.96)
 const angle=q.yaw+(q.speed<0?PI:0)
 const outAngle=side*PI*.5
 const twist=delta(angle,outAngle)
 const orientation=abs(q.lean)>.185?-sign(q.lean):q.z>row?-side:side
 const rotation=twist+(sign(twist)!==orientation?2*PI*orientation:0)
 q.edgeHop={side,z0:q.z,z,angle,sec,rotation,height:launch*sec*.25}
 q.take=now;q.bank=(q.bank||0)+1;q.pop=0
}
function stepEdge(q,now){
 const {side,z0,z,angle,sec,rotation,height}=q.edgeHop
 const dt=(now-q.take)*.001
 lipPose(q,side,z0,z,angle,sec,height,dt,rotation)
 if(dt<sec)return
 q.land=now;q.edgeHop=null;q.speed=clip(2.14+sqrt(2*G*height)*.715,5.63,8.33)
 q.yaw=side*PI*.5
 q.dy=q.height=q.edgeRoll=q.bankAngle=0
 q.impact=clip(height*.381)
 q.fxStep=0
}
function grind(q,input,d,now){
 const {gas,brake,steer}=input
 q.lean=fit(q.lean,steer,7,d)
 q.wobble=clip((q.wobble||0)+d*(q.lean*2.39+sin(now*.0092)*.76),-1,1)
 q.speed=sign(q.speed)*max(0,abs(q.speed)-(brake?9.8:1.324)*d)
 const vz=(q.railDir||1)*abs(q.speed)
 q.x=-31+q.rail*railX;q.z+=vz*d
 q.y=WALK+.455
 q.yaw=q.railDir>0?PI:0
 q.height=q.vx=q.dy=0;q.vz=vz
 q.angle=.027*sin(now*.023)
 q.bankAngle=q.wobble*.124
 if(abs(q.z-29.5)>2.362||abs(q.wobble)>.98||abs(q.speed)<.751||gas<0){
  const off=abs(q.wobble)>.98
  q.railHit=off?-1:Math.round(abs(q.z-q.railStart)*100)
  q.rail=0;q.railUntil=now+471
  q.take=now;q.dy=off?.62:2.34;q.height=.336
  q.yaw-=q.wobble*.246
 }
}
export function skateDrive(q,d,input,now){
 if(q.sk){
  q.lean=fit(q.lean||0,input.steer,8.42,d)
  skateShow(q,now);return
 }
 q.impact=fit(q.impact||0,0,9.3,d)
 q.pop=fit(q.pop||0,0,9,d)
 q.railHit??=0
 if(q.edgeHop)return stepEdge(q,now)
 if(q.rail)return grind(q,input,d,now)
 const {steer,gas,boost,brake}=input
 const sx=sin(q.yaw),cx=cos(q.yaw)
 const startY=skate(q.x,q.z)+deckTop,air=q.height>.0001||q.dy>0&&q.take>(q.land||0)
 const slope=rampSlope(q.x,q.z)
 const rise=-slope*sx
 const scale=hypot(1,rise)
 const top=boost?10.31:8.164
 const x0=q.x,z0=q.z
 let v=q.speed
 q.lean=fit(q.lean||0,steer,air?7.81:10.23,d)
 if(!air){
  const push=gas&&gas*v>=0&&abs(v)<top-.02
  q.fxStep=push?(q.fxStep||0)+d*(abs(v)*.043+1.782):0
  const pump=push?.75+.25*cos(q.fxStep*PI*2):0
  const acc=gas*(gas*v<0?12.151:(boost?9.46:8.127)*pump)
  const drag=(brake?14.34:gas?.438:.958)+.007*v*v+abs(q.lean)*.493
  v+=d*(acc-G*rise/scale)
  v=sign(v)*max(0,abs(v)-drag*d)
  v=clip(v,-5.37,top+1.764)
  if(abs(v)>top)v=fit(v,sign(v)*top,1.321,d)
 }
 const curve=air?.36:.917+min(abs(v),6)*.286
 q.yaw-=q.lean*curve*d
 const yaw=q.yaw
 const drift=brake?1.194:.407
 q.slide=fit(q.slide||0,air?0:-q.lean*v*abs(v)*drift*.019,air?4.7:8.21,d)
 const vx=(-sin(yaw)*v+cos(yaw)*q.slide)/scale,vz=(-cos(yaw)*v-sin(yaw)*q.slide)/scale
 q.vx=vx;q.vz=vz
 let x=x0+vx*d,z=z0+vz*d
 const r=abs(x+31),side=sign(x+31)||1
 const ramp=z<21.91||z>37.09
 let bump=false
 if((z<17.394&&vz<0)||(z>41.606&&vz>0)){
  z=clip(z,17.394,41.606);bump=true
 }
 if(!ramp&&r>freeEdge&&abs(z-29.5)<5.76){x=-31+side*freeEdge;bump=true}
 if(r>=lip&&side*vx>0){
  if(ramp&&!air&&abs(v)>3.92&&abs(sin(yaw))>.71){
   q.x=-31+side*lip;q.z=z;q.speed=v
   kickturn(q,side,now)
   return stepEdge(q,now)
  }
  x=-31+side*lip;bump=true
 }
 let floorY=skate(x,z)+deckTop
 const above=q.y-floorY
 if(floorY>q.y+.084&&(!air||q.dy<0)){
  x=x0;z=z0;floorY=startY;bump=true
 }
 if(abs(r-railX)<.432&&abs(z-29.5)<2.441&&now>(q.railUntil||0)){
  const grab=abs(cos(yaw))>.746&&abs(v)>1.011&&abs(r-railX)<.402
  if(grab&&above<.425&&above>.082&&q.dy<.07){
   q.rail=side;q.railDir=sign(vz)||1;q.railStart=z;q.wobble=0;q.railHit=0
   q.speed=abs(v);q.land=now
   return grind(q,input,d,now)
  }
  if(above<.24&&abs(r-railX)<.169&&abs(z-29.5)<2.43){
   x=x0;z=z0;floorY=startY;bump=true
  }
 }
 if(bump){
  if(now>(q.bump||0)+173)q.bump=now
  v*=-.496;q.slide=0
 }
 const drop=above>.102
 if(air||drop){
  const y=q.y+q.dy*d-.5*G*d*d
  q.dy-=G*d
  q.height=max(0,y-floorY)
  if(q.height<=.00001){
   if(q.take)q.land=now
   q.impact=clip(-q.dy*.143)
   q.dy=0;q.height=0
  }
 }else{q.dy=0;q.height=0}
 const angle=q.height>0?clip(q.dy*.033,-.157,.19):atan2(-rampSlope(x,z)*sin(yaw),1)
 q.angle=fit(q.angle||0,angle,q.height?9:22.6,d)
 q.bankAngle=fit(q.bankAngle||0,-.116*q.lean,10.6,d)
 q.x=x;q.z=z;q.y=floorY+q.height;q.speed=v
 q.distance+=hypot(x-x0,z-z0)
}
