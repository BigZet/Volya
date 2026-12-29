import {motionRamp} from './streetTiming'
const {abs,min,max,hypot,sin,cos,atan2,PI}=Math
const clip=(x,r)=>max(-r,min(r,x))
const angle=(a,b)=>atan2(sin(b-a),cos(b-a))
const gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t)=>a+(b-a)*t
const toward=(a,b,len)=>{
 const k=min(1,len/gap(a,b))
 return [mix(a[0],b[0],k),mix(a[1],b[1],k)]
}
function line(a,b){
 const len=gap(a,b),yaw=atan2(b[0]-a[0],b[1]-a[1])
 return {len,at:d=>({x:mix(a[0],b[0],d/len),z:mix(a[1],b[1],d/len),yaw})}
}
// Trim the two adjacent kerbs equally. A small table of measured arc
// lengths lets the stride travel in metres through each quadratic bend.
function bend(a,b,c){
 const n=16,table=[0]
 const point=(axis,u)=>mix(mix(a[axis],b[axis],u),mix(b[axis],c[axis],u),u)
 let x=a[0],z=a[1]
 for(let j=1;j<=n;j++){
  const u=j/n,nx=point(0,u),nz=point(1,u)
  table[j]=table[j-1]+hypot(nx-x,nz-z)
  x=nx;z=nz
 }
 function at(d){
  let j=0
  while(j<n-1&&table[j+1]<d)j++
  const u=(j+(d-table[j])/(table[j+1]-table[j]))/n
  const dx=mix(b[0]-a[0],c[0]-b[0],u)
  const dz=mix(b[1]-a[1],c[1]-b[1],u)
  return {x:point(0,u),z:point(1,u),yaw:atan2(dx,dz)}
 }
 return {len:table[n],at}
}
function pave(points){
 const pieces=[]
 let a=points[0]
 for(let j=1;j<points.length-1;j++){
  const prev=points[j-1],c=points[j],next=points[j+1]
  const trim=min(1.19,gap(prev,c)*.386,gap(c,next)*.386)
  const enter=toward(c,prev,trim),leave=toward(c,next,trim)
  pieces.push(line(a,enter),bend(enter,c,leave))
  a=leave
 }
 pieces.push(line(a,points[points.length-1]))
 const len=pieces.reduce((v,p)=>v+p.len,0)
 function at(d){
  d=max(0,min(len,d))
  let j=0
  while(j<pieces.length-1&&d>pieces[j].len)d-=pieces[j++].len
  return pieces[j].at(d)
 }
 return {len,at}
}
export function promenade(id,source,r){
 const path=pave(source)
 const speed=1.121+r()*.639,delay=1.78+r()*3.26
 const ramp=.82+.098*speed,run=path.len/speed+ramp
 const half=run+delay,start=half*2*r()
 const duration=1.108+.313*r(),shoulder=duration*.267
 function at(now){
  const t=(now*.001+start)%(2*half),back=t>half,u=t%half
  const motion=motionRamp(speed,ramp,run,u,.25)
  const rest=max(0,u-run),dir=back?-1:1
  const d=back?path.len-motion.metres:motion.metres
  const q=path.at(d),ahead=path.at(d+dir*.532),behind=path.at(d-dir*.322)
  const enter=angle(q.yaw,ahead.yaw),leave=angle(behind.yaw,q.yaw)
  const stride=Math.sqrt(motion.speed/speed)
  const rotate=motionRamp(1/(duration-shoulder),shoulder,duration,rest-delay+duration,.284)
  const turn=rotate.metres,turnBy=PI*(id%2===0?1:-1)
  const anticipation=.485*sin(PI*Math.sqrt(turn))
  q.yaw+=(back?PI:0)+turnBy*turn
  q.look=clip(.613*enter+.117*leave,.377)*stride+anticipation*Math.sign(turnBy)
  q.bank=clip(-.116*(enter+leave)*motion.speed,.107)
  q.speed=motion.speed;q.accel=motion.accel
  q.phase=motion.metres*PI*2/1.421
  q.rest=rest;q.turn=turn;q.turnBy=turnBy;q.stride=stride
  return q
 }
 at.period=half*2
 return at
}
