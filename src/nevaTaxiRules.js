// The southern canal is 15 metres wide. The two outside lanes leave
// the centre navigable in both directions, including at the tight turns.
const {cos,sin,PI,min,max,abs,atan2,exp}=Math
const H=PI/2
export const berth=-79.04,turnAt=114.236
export const sealIds=['nerpa0','nerpa1']
export const sealNames=['Плюшка','Пончик']
export const lanes=[104.027,113.081]
export const seatZ=[-.173,.177]
export const taxiIcons=['flag','circle-dot','waves']
export const taxiNames=['Створ','Кольцо','Нырок']
export const sealWater=.302,sealHeight=.658
const radius=1.334
export const oneWay=turnAt-berth,bendEnd=oneWay+PI*radius,course=bendEnd+oneWay
const clamp=(t,lo=0,hi=1)=>max(lo,min(hi,t))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const slope=x=>x<=0||x>=1?0:x*(6-6*x)
const damp=(a,b,n,dt)=>a+(b-a)*(1-exp(-dt*n))
const east=[
 [-67,0,0],[-52,1,1.08],[-37,2,-.796],[-23,1,.49],[-2,2,-1.05],[12,1,.63],
 [24,0,-1.09],[44,2,.97],[58,1,-.77],[74,0,1.22],[87,1,-1.18],[104,0,.03]
]
const west=[
 [104,0,.17],[87,2,-1.07],[74,1,.836],[58,2,-1.076],[44,1,.27],[24,2,1.047],
 [12,1,-.476],[-2,0,-1.261],[-23,1,.756],[-37,0,-1.152],[-52,2,.87],[-67,1,-.79]
]
const gates=[...east,...west]
export const legGates=east.length,gateCount=gates.length,qualify=14
export const sealLane=id=>sealIds.indexOf(id)
export function buoy(i,j,seed=0){
 if(!gates[j])return
 const [x,kind,base]=gates[j]
 const reverse=j>=legGates
 const direction=reverse?-1:1
 const mirror=((seed+i)%2?1:-1)*(reverse?-1:1)
 const wiggle=seed&&abs(base)>.31?.105*sin(seed*.91+j*2.83):0
 const offset=(base+wiggle)*mirror
 const d=reverse?bendEnd+turnAt-x:x-berth
 return {x,z:lanes[i]+offset,kind,offset,d,direction,j}
}
export function heat(i){
 return {i,d:0,v:0,side:0,drift:0,h:0,dy:0,charge:0,cool:0,boost:0,heading:-H,tilt:0,
    next:0,points:0,combo:0,clean:0,done:0,park:0,splash:0,joint:0,wet:0}
}
export function dimBridge(d){
 const x=d<=oneWay?berth+d:turnAt-(d-bendEnd),dir=d<oneWay?1:-1
 for(const x0 of [-10.5,32.5,97.6]){
  const lead=(x0-x)*dir
  if(lead>-6.7&&lead<14.62)return true
 }
 return false
}
export function launchSpeed(q){
 const base=3.814+min(1,q.charge/.593)*1.782
 return dimBridge(q.d)?min(4.137,base):base
}
export const gravity=10.283
export function jumpLine(q){
 return q.v*launchSpeed(q)/gravity
}
export function scoreGate(gate,x,z,h,charge){
 const offset=abs(gate.z-z)
 const cross=gate.kind===1?.862:1.034
 const pass=offset<cross
 const height=gate.kind===1?h>.587:gate.kind===2?charge>.196&&h<.092:true
 const fine=pass&&height&&offset<.341&&(gate.kind!==1||h>.97)
 return {points:pass&&height?1:0,fine,reason:pass?height?'':gate.kind===1?'high':'deep':'wide'}
}
export function coast(q){
 return q.d>oneWay-6&&q.d<bendEnd+3.45||q.d>course-4.9
}
function stage(i,d,side,drift,v,park){
 const mid=lanes[i],sign=i?-1:1
 if(d>=oneWay&&d<=bendEnd){
  const u=(d-oneWay)/radius
  return {x:turnAt+radius*sin(u),z:mid+sign*radius*cos(u),yaw:-H+sign*u}
 }
 if(d>=course)return {x:berth,z:mid,yaw:H+sign*PI*smooth(park/1.94)}
 const east=d<oneWay,dir=east?1:-1
 const x=east?berth+d:turnAt-(d-bendEnd)
 const t=(east?d-oneWay+8.54:bendEnd+8.54-d)/8.54
 const outer=east?sign*radius:-sign*radius
 const edge=mix(side,outer,smooth(t)),cut=(d-course+9.34)/9.34
 const offset=edge*(1-smooth(cut))
 const change=drift*(1-smooth(t))+slope(t)*dir*(outer-side)*v/8.54
 const derivative=change*(1-smooth(cut))-edge*slope(cut)*v/9.34
 return {x,z:mid+offset,yaw:-dir*(H+atan2(derivative,max(1.34,v)))}
}
export function sealPose(i,now,q=null){
 const t=now*.001+i*3.47,run=!!q&&q.d>0&&q.d<course
 const speed=run?q.v:0
 const place=q?stage(i,q.d,q.side,q.drift,speed,q.park):{x:berth,z:lanes[i],yaw:-H}
 if(q)place.yaw=q.heading
 const stride=sin(t*3.02+(q?.d||0)*.846),swell=.012*sin(t*1.78)+.0041*stride
 const wet=q?.wet||0
 const y=sealHeight+(q?.h||0)+swell-.206*wet-.026*sin((q?.splash||0)*PI)
 const tilt=.018*stride+(q?.tilt||0)
 const turn=run?smooth((q.d-oneWay+1.6)/1.6)*smooth((bendEnd+1.6-q.d)/1.6):0
 const bankAngle=.019*sin(t*2.34)+.046*(q?.drift||0)*((q?.d||0)>oneWay?-1:1)+.188*turn*(i?1:-1)
 return {id:sealIds[i],kind:'seal',name:'Нерпа '+sealNames[i],seal:i,...place,y,speed,
  tilt,bankAngle,dy:q?.dy||0,w:.497,l:.768,ride:q}
}
// The movement is server-simulated. A press compresses the shoulders into
// the wave, release converts the stored stroke into a ballistic breach.
function posture(q,dt){
 const {yaw}=stage(q.i,q.d,q.side,q.drift,q.v,q.park)
 const gap=atan2(sin(yaw-q.heading),cos(yaw-q.heading))
 q.heading+=clamp(gap*(1-exp(-dt*12.77)),-2.638*dt,2.638*dt)
 const pitch=q.h>0?clamp(q.dy*.173,-.474,.497):-.144*q.wet
 q.tilt=damp(q.tilt,pitch,8.438,dt)
}
export function raceStep(q,dt,cmd,seed,onGate){
 if(q.done){q.park=min(3,q.park+dt);posture(q,dt);return}
 const nearTurn=q.d<oneWay?oneWay-q.d:max(0,q.d-bendEnd)
 const onCurve=q.d>=oneWay&&q.d<=bendEnd
 const exit=course-q.d
 q.cool=max(0,q.cool-dt)
 q.boost=max(0,q.boost-dt)
 q.splash=max(0,q.splash-2.719*dt)
 const low=cmd.down&&q.h<=0&&!onCurve
 const drive=cmd.gas>0?6.81:cmd.gas<0?3.77:5.713
 const extra=(q.boost>.44?1.463:q.boost*3.326)+(cmd.duet?.316:0)
 const limit=mix(2.346,8.739,smooth((nearTurn-1.638)/9.163))
 const home=mix(1.438,8.739,smooth(exit/9.648))
 const target=min(limit,home,(drive+extra)*(1-.161*q.wet))
 q.v=damp(q.v,target,q.v>target?5.071:2.153,dt)
 const old=q.d
 q.d=min(course,old+q.v*dt)
 const desired=clamp(cmd.steer||0,-1,1)*(q.d>oneWay?-1:1)
 const nearWall=smooth((1.91-q.side*Math.sign(desired))/.761)
 const fin=onCurve?0:desired*(q.h>0?1.178:2.676)*nearWall
 q.drift=damp(q.drift,fin,q.h>0?2.871:6.817,dt)
 q.side=clamp(q.side+q.drift*dt,-1.791,1.791)
 if(abs(q.side)>=1.79&&q.drift*q.side>0)q.drift=0
 if(low&&!q.cool){
  q.charge=min(.887,q.charge+dt)
  if(cmd.joint)q.joint=min(.53,q.joint+dt)
 }else if(q.charge>0){
  if(q.charge>=.044&&!onCurve&&q.h<=.00001&&exit>10.9&&nearTurn>3.189){
   q.dy=launchSpeed(q)
   if(q.joint>.217)q.boost=max(q.boost,1.576)
   q.cool=.164
  }
  q.charge=0;q.joint=0
 }
 const was=q.h
 if(q.dy||q.h){
  q.h+=q.dy*dt-.5*gravity*dt*dt;q.dy-=gravity*dt
  if(q.h<=0){
   q.dy=q.h=0;q.cool=.16
   if(was>0)q.splash=1
  }
 }
 q.wet=damp(q.wet,q.h>0?0:smooth(q.charge/.272),q.h>0?8.21:11.86,dt)
 const gate=buoy(q.i,q.next,seed)
 if(gate&&old<gate.d&&q.d>=gate.d){
  const {x,z}=stage(q.i,q.d,q.side,q.drift,q.v,0)
  const score=scoreGate(gate,x,z,q.h,q.charge)
  q.next++
  if(score.points){
   q.points++;q.combo++
   if(score.fine){q.clean++;q.boost=max(q.boost,1.584)}
  }else q.combo=0
  onGate?.(gate,score)
 }
 if(q.d>=course){
  q.done=1;q.v=q.h=q.side=q.drift=q.charge=q.dy=q.wet=0
 }
 posture(q,dt)
}
export function automatic(q,seed,assist=0){
 const target=buoy(q.i,q.next,seed)
 if(!target)return {gas:0,steer:0,down:false}
 const left=target.d-q.d,dir=target.direction
 const drift=assist?0:Math.sin(q.next*3.41+seed*.968)*1.341
 const offset=(target.offset+drift)-q.side
 const steer=dir*clamp(offset*2.426-.274*q.drift,-1,1)
 const down=target.kind===1?left<12.146&&left>jumpLine(q)+.022:target.kind===2&&left<4.983
 const gas=assist?1:Math.cos(q.next*1.453+seed)>-.237?1:0
 return {steer,gas,down}
}
// A pair of small numeric arrays is enough for the entire race. Commands,
// spectator data and the co-drivers' key states never enter this stream.
const channels=['d','v','side','drift','h','dy','charge','wet','heading','tilt','splash','boost','park']
const counters=['next','points','combo','clean','done']
export function taxiPack(q){
 const result=[]
 for(const name of channels)result.push(Math.round(q[name]*1000))
 for(const name of counters)result.push(q[name])
 return result
}
export function taxiUnpack(i,data){
 const q=heat(i)
 let j=0
 for(const name of channels)q[name]=.001*data[j++]
 for(const name of counters)q[name]=data[j++]
 return q
}
