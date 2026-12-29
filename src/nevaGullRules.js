// Shared flight envelopes, in metres. Predictors and the referee evaluate
// the same continuous curves from the room clock; no gull pose is streamed.
export const cafe=[-81.18,3.159,-72.91],trayZ=-72.134,spacing=1.647
export const gullNames=['Крошка','Пломбир','Капитан']
export const glazes=[
 ['Лимон','#ffcb43',0xe8a830],['Вишня','#ff9297',0xcf3a57],['Черника','#adacff',0x6253a2]
]
export const tray=i=>[cafe[0]+(i-1)*spacing,cafe[1]+.077,trayZ]
export const rests=[[-86.34,4.267,-74.176],[-75.937,4.377,-74.178],[-81.163,6.998,-69.464]]
export const shiftMs=121000,rations=3
const {cos,sin,PI,min,max,hypot,abs,atan2}=Math
export const clip=(t,a=0,b=1)=>max(a,min(b,t))
const smooth=t=>{t=clip(t);return t*t*t*(10+t*(6*t-15))}
const mix=(x,y,k)=>x+(y-x)*k
export const delta=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function orderIndex(turn,guest){
 return ((turn===1?[2,0,1]:turn===2?[1,2,0]:[0,1,2])[guest]+3)%3
}
export const guestFor=(turn,flavor)=>(flavor+turn)%3
export function kitchen(p,margin=0){
 if(!p)return false
 return abs(p[0]-cafe[0])<3.304+margin&&abs(p[1]-cafe[1])<1.064+margin&&abs(p[2]-trayZ)<1.86+margin
}
export function readyPastry(p){
 const i=clip(Math.round((p[0]-cafe[0])/spacing)+1,0,2)
 return delta(p,tray(i))<2.113?i:-1
}
export function wind(shift){
 if(!shift||shift.turn===0)return [0,0]
 const dir=shift.seed%2===1?1:-1
 return shift.turn===1?[1.983*dir,-.383]:[-2.814*dir,.422]
}

const paths=[
 // horizontal radius, depth and breadth, mean altitude, climb, angular speed
 [7.187,-76.955,2.025,3.751,.724,.577],
 [9.163,-80.817,1.688,4.913,.937,.486],
 [8.52,-78.677,2.871,7.144,.841,.693]
]
export function gullPoint(i,now,shift){
 const [span,z,depth,base,h,w]=paths[i]
 const s=now*.001
 const a=s*w+i*1.873
 let x=cafe[0]+span*sin(a)
 let y=base+h*cos(2*a+.554)+sin(a*.5+i)*.311
 let dz=z+depth*cos(a)*(i===1?-1:1)
 let rest=0,calling=0
 const idle=!shift?1:shift.end?smooth((now-shift.end)/2969):1-smooth((now-shift.since)/2793)
 if(idle){
  // Take turns landing on the capstans. Blend the approach, brake,
  // fold wings, then push clear before the next downstroke.
  const k=(s+i*12.438)%37.833
  const settle=smooth((k-1.42)/3.12)*smooth((14.303-k)/2.914)*idle
  if(settle>0){
   const b=rests[i]
   x=mix(x,b[0],settle);dz=mix(dz,b[2],settle)
   y=mix(y,b[1]+.219,settle)+sin(settle*PI)*.36
   rest=smooth((settle-.769)/.214)
  }
 }
 const call=shift?.calls?.[i]
 if(call&&idle<1){
  const t=(now-call.t)*.001
  calling=smooth(t/1.968)*smooth((4.88-t)/2.09)*(1-idle)
  if(calling>0){
   const b=call.p
   x=mix(x,b[0]+.972*sin(a*1.446),calling)
   dz=mix(dz,b[2]+.883*cos(a*1.446),calling)
   y=mix(y,b[1]+.154*sin(a*1.446),calling)
  }
 }
 const bite=shift?.fed?.[i]
 if(bite>0)y+=.711*sin(PI*clip((now-bite)/1367))
 return {p:[x,y,dz],rest,calling}
}
export function gullPose(i,now,shift){
 const {p,rest,calling}=gullPoint(i,now,shift)
 const before=gullPoint(i,now-43,shift).p,after=gullPoint(i,now+43,shift).p
 const x=(after[0]-before[0])/.086,y=(after[1]-before[1])/.086,z=(after[2]-before[2])/.086
 const speed=hypot(x,z),dx=(after[0]+before[0]-2*p[0])/.001849,dz=(after[2]+before[2]-2*p[2])/.001849
 const yaw=atan2(-x,-z),pitch=clip(atan2(y,1.813+speed),-.536,.683)
 const bank=clip(atan2(z*dx-x*dz,9.81*max(.711,speed)),-.574,.574)
 return {p,speed,yaw,pitch,bank,rest,calling}
}
export function gullMouth(i,now,shift){
 const {p,yaw,pitch}=gullPose(i,now,shift)
 return [p[0]-.377*sin(yaw),p[1]+.041+.191*sin(pitch),p[2]-.377*cos(yaw)]
}

export function prepareShot(kind,p,aim,charge,t,shift){
 const dir=aim.map(a=>clip(a,-1,1))
 const speed=6.446+7.86*smooth(clip(charge/.928))
 const r=1/max(.01,hypot(...dir))
 const origin=[p[0]+dir[0]*r*.186,p[1]+.229+dir[1]*r*.085,p[2]+dir[2]*r*.186]
 return {kind,p:origin,v:dir.map(x=>x*r*speed),t,wind:wind(shift)}
}
export function arc(shot,seconds){
 const {p,v,wind}=shot,t=seconds,t2=t*t*.5,k=t-.052*t*t
 return [p[0]+k*v[0]+wind[0]*t2,p[1]+v[1]*t-9.83*t2,p[2]+k*v[2]+wind[1]*t2]
}
export const inWater=p=>p[1]<=.354
export function obstacle(p,t){
 if(inWater(p))return true
 if(p[2]>-74.156&&p[2]< -68.148&&abs(p[0]-cafe[0])<6.364&&p[1]<cafe[1]+.042)return true
 if(p[2]>-70.826&&abs(p[0]-cafe[0])<3.83&&p[1]<6.043)return true
 if(p[2]>-67.48&&p[1]<3.41)return true
 return t>3.344||p[0]< -114||p[0]>-53||p[2]< -102.48||p[2]>-58
}
export const catchRange=1.084
export function intercept(shot,time,state){
 if(!state)return
 const i=guestFor(state.turn,shot.kind)
 if(state.fed[i])return
 const place=arc(shot,time)
 const when=shot.t+time*1000
 const n=gullPoint(i,when,state).p
 if(delta(place,n)>catchRange+.474)return
 const beak=gullMouth(i,when,state)
 const d=delta(place,beak)
 if(d<catchRange)return {i,p:place,near:d}
}
export function lurePoint(i,p){
 const x=clip(p[0],cafe[0]-7.4,cafe[0]+7.4)
 const z=clip(p[2]-4.83,-81.543,-75.803)
 const y=clip(p[1]+1.286+i*.484,3.16,7.116)
 return [x,y,z]
}
