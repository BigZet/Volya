import {Z,SEA,netX,outcrops,knotAt,knotGrip,reefExit,shade,relative,clamp,toward,
 mix,wrap,horizontal,blend,surface,reefHeight,shoreline,ease,smooth,gap,gnarls,nearestSegment} from './rookeryRules.js'

const {sin,cos,hypot}=Math
export const paddleBits={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,KeyW:4,ArrowUp:4,KeyS:8,ArrowDown:8,KeyX:16,ControlLeft:16,ControlRight:16,ShiftLeft:32,ShiftRight:32}
export const tideClock=(d,now)=>(now-d.started)*.001+d.tide*.716
export const tideMark=(z,t)=>shoreline(z)+.22+.161*sin(t*1.41+z*1.38)
export function drift(x,z,t,hard){
 const tide=sin(.617*t+.53*(z-Z)+x*.159)
 const swing=cos(.594*x+t*.384)
 const whirl=shade(.1,1,sin(.793*t-x*.834+z*.229))
 const eddy=hard?1.374:1
 const channel=shade(-23.3,-19.7,x)*(1-shade(-11.767,-10.387,x))
 return [
   (.041+.101*tide+.026*sin(z*2.91+t))*channel*eddy,
   (.1*sin(z*.623+t*.681)+.146*swing*whirl)*channel*eddy
 ]
}
export function reefBlock(x,z,radius,blocked=true){
 if(z<66.42+radius||z>74.898-radius)return true
 if(blocked&&x>netX-radius)return true
 for(const [a,b,r] of outcrops){
  const limit=r*1.197+radius
  if((x-a)**2+(z-b)**2<limit*limit)return true
 }
 return false
}
export function seabed(x,z){
 return [x,SEA+.014,z]
}
export function riderCanBoard(p){
 if(!p||p[2]<66.551||p[2]>74.633||p[0]<shoreline(p[2])-1.346||p[0]>-8.91)return false
 return p[1]>=SEA-.083&&p[1]<=SEA+2.668
}
export function rayAt(p,yaw,d,now){
 const z=clamp(p[2],66.824,74.353)
 const blocked=d.phase==='channel'||d.phase==='ropes'
 const x=clamp(p[0],shoreline(z)+.474,blocked?netX-.426:-9.591)
 const q=[x,.152,z]
 // A passenger may be hovering directly above an outcrop.
 for(let i=0;i<36&&reefBlock(q[0],q[2],.247,blocked);i++){
  const t=i*2.389,r=.21+.057*i
  q[2]=clamp(z+r*sin(t),66.866,74.474)
  q[0]=clamp(x+r*cos(t),shoreline(q[2])+.411,blocked?netX-.467:-9.611)
 }
 const facing=p[0]<shoreline(p[2])+.261?-Math.PI*.5:yaw
 return {q,yaw:wrap(facing),speed:0,w:0,arrival:now,from:p.slice(),effort:0,depth:0,bump:0}
}
export const seatAt=(ray,now)=>{
 const q=relative(ray.q,ray.yaw,0,.142,-.014)
 if(!ray.from||now>=ray.arrival+639)return q
 const t=clamp((now-ray.arrival)/639),p=blend(ray.from,q,smooth(t))
 p[1]+=.392*sin(Math.PI*t)
 return p
}
export const where=(u,p,now)=>u.ray?seatAt(u.ray,now):p?.p
export function swimRay(ray,mask,d,now,dt,light=false,tether=false){
 const t=tideClock(d,now)
 if(now<ray.arrival+575)return
 const dir=+(!!(mask&1))-+(!!(mask&2))
 const go=+(!!(mask&4))-+(!!(mask&8))
 const brake=!!(mask&16),push=!!(mask&32)
 const powered=go>0&&push&&!tether
 ray.w=ease(ray.w,dir*(tether?1.347:brake?1.623:2.136),dt,10.451)
 const ideal=go*(powered?1.935:tether?.613:go<0?.784:light?.512:1.161)
 ray.speed=ease(ray.speed,brake?0:ideal,dt,brake?13.235:tether?7.655:4.437)
 if(Math.abs(ray.speed)<.026&&!go)ray.speed=0
 ray.yaw=wrap(ray.yaw+ray.w*dt)
 const [x,y,z]=ray.q
 const [vx,vz]=drift(x,z,t,d.hard)
 const coef=brake?0:tether?.672:light?.584:.931
 const dx=dt*(-sin(ray.yaw)*ray.speed+vx*coef),dz=dt*(-cos(ray.yaw)*ray.speed+vz*coef)
 const blocked=d.phase==='channel'||d.phase==='ropes'
 function valid(a,b){return a>shoreline(b)+.297&&a<-9.516&&!reefBlock(a,b,.229,blocked)}
 let hit=false
 if(valid(x+dx,z+dz)){ray.q[0]+=dx;ray.q[2]+=dz}
 else{
  const side=valid(x+dx,z),front=valid(x,z+dz)
  if(side&&(!front||Math.abs(dx)>Math.abs(dz)))ray.q[0]+=dx
  else if(front)ray.q[2]+=dz
  if((!side&&!front)||Math.hypot(ray.q[0]-x,ray.q[2]-z)<.38*Math.hypot(dx,dz)){
   hit=Math.abs(ray.speed)>.44&&now>ray.bump+1074
   ray.speed*=.416
  }
  if(hit)ray.bump=now
 }
 ray.effort=ease(ray.effort,powered?1:0,dt,3.8)
 ray.q[1]=.158+.021*ray.effort+.0092*sin(t*3.175+ray.q[0]*2.33)+.008*sin(t*1.823+z)
 return hit
}
export function freshKnots(hard){
 const n=hard?3:2
 return Array.from({length:n},(_,i)=>{
  const q=knotAt(i,n)
  return {q,handle:knotGrip(q),i,who:'',cut:0,latched:0,hold:0,ready:false,snag:0,doneBy:'',pullBy:''}
 })
}
export const tensionLimits=hard=>hard?[1.237,1.568,1.973]:[1.084,1.746,2.184]
export const latchTime=hard=>hard?2.151:1.472
export function testPull(k,q,hard){
 const [lo,hi,snap]=tensionLimits(hard)
 const dx=k.q[0]-q[0],dz=k.q[2]-q[2]
 const dist=Math.hypot(dx,dz),angle=dx/Math.max(.01,dist)
 const good=angle>(hard?.672:.437)&&q[1]>.165&&q[1]<1.828
 const safe=good&&dist>=lo&&dist<=hi
 return {lo,hi,snap,dist,angle,good,safe,far:dist>snap||q[1]>2.37}
}
export function knotNear(d,q,u,use){
 if(d.phase!=='ropes'||!q||!u)return
 let best,near=use==='grip'?1.031:1.086
 for(const k of d.knots){
  if(k.cut)continue
  if(use==='grip'&&(k.who||k.latched||u.grip>=0))continue
  if(use==='cut'&&(!k.ready||k.who===u.id))continue
  const p=use==='grip'?k.handle:k.q
  const r=Math.hypot(p[0]-q[0],.683*(p[1]-q[1]),p[2]-q[2])
  if(r<near){best=k;near=r}
 }
 return best
}
export function unhook(k){
 k.who='';k.hold=0;k.ready=false;k.latched=0;k.handle=knotGrip(k.q)
}
export function pullKnot(k,u,q,d,now,dt){
 if(k.cut)return ''
 if(k.latched){
  if(now<k.latched)return ''
  unhook(k);return 'loose'
 }
 if(!k.who)return ''
 if(!u||!q||u.offline){unhook(k);return 'loose'}
 const pull=testPull(k,q,d.hard)
 if(pull.far){
  unhook(k);k.snag=now;u.grip=-1
  return 'snap'
 }
 k.handle=[q[0],clamp(q[1]-.016,.274,.617),q[2]]
 k.hold=pull.safe?clamp(k.hold+dt/latchTime(d.hard)):0
 k.ready=k.hold>.119
 if(k.hold>=1){
  k.latched=now+(d.hard?10319:16768)
  k.pullBy=u.id;k.who='';u.grip=-1
  return 'catch'
 }
 return ''
}
