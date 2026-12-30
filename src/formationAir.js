import {replayStroke} from './remote'
import {airframes} from './morphometry'
import {halfSpan,heights} from './wingClearance'
import {birds} from './shared'
const {cos,sin,abs,min,max,hypot,exp,PI,atan2}=Math
const clip=(x,l,h)=>min(h,max(l,x))
function ramp(x,l,h){
 const u=clip((x-l)/(h-l),0,1)
 return u*u*(3-2*u)
}
export function wakeState(){
 return {dip:0,turn:0,through:0,strength:0,x:0,y:0,z:0,xWind:0,zWind:0,active:false,leaderId:null,history:{},plane:{},pair:{}}
}

// The nearest segment may have been flown one or two entire strokes
// ago. Use the actual wing and body samples from that segment. Never
// extrapolate a pulse through a teleport, a landing or a missing packet.
const fields=['cruise','groundSpeed','bank','span','strokeForce','load','gliding',
              'rate','power','recoil','windHead','windCross','leftRoom','rightRoom','leftLoad','rightLoad']
export function emission(at,p,mate,along){
 const path=mate.path?.points
 let first=null,next,u=0,best=Infinity
 if(path)for(let i=path.length-2;i>=0;i--){
   const a=path[i],b=path[i+1]
   if(!(a.pose?.flags&1)||!(b.pose?.flags&1)||b.s-a.s>238)break
   const x=b.x-a.x,z=b.z-a.z
   const l=x*x+z*z
   if(l<1e-7)continue
   const t=((p.x-a.x)*x+(p.z-a.z)*z)/l
   if(t<0||t>1)continue
   const d=(p.x-a.x-x*t)**2+(p.z-a.z-z*t)**2+.45*(p.y-a.y-(b.y-a.y)*t)**2
   if(d<best){best=d;first=a;next=b;u=t}
 }
 if(!first){
   at.x=mate.goal.x;at.y=mate.goal.y;at.z=mate.goal.z
   at.turn=mate.turn;at.sample=mate.motion;at.distance=along
   at.age=-1
   return
 }
 const a=first.pose,b=next.pose
 at.x=first.x+u*(next.x-first.x);at.y=first.y+u*(next.y-first.y);at.z=first.z+u*(next.z-first.z)
 const d=(b.turn??mate.turn)-(a.turn??mate.turn)
 at.turn=(a.turn??mate.turn)+u*atan2(sin(d),cos(d))
 at.distance=hypot(mate.goal.x-at.x,mate.goal.z-at.z)
 at.age=.001*(path[path.length-1].s-(first.s+u*(next.s-first.s)))
 const q=at.sample=at.pose??={}
 for(let i=0;i<fields.length;i++){
   const k=fields[i],v=a[k],w=b[k]
   q[k]=v==null?w:w==null?v:v+(w-v)*u
 }
 if(Number.isFinite(a.phase)&&Number.isFinite(b.phase)){
   replayStroke(q,a,b,u,.001*(next.s-first.s))
 }else q.phase=0
}

// Roll-up into two finite cores. L = rho U Gamma b_eff gives the
// circulation of the equivalent lifting line. Evaluate it at biological
// scale, then map both core spacing and velocity to the current room.
// This is a reduced model; it does not simulate vortex breakdown.
export function shed(pair,b,pose,age,scale=1,sampled=true){
 const shape=airframes[b],span=halfSpan[b]
 const speed=pose.groundSpeed>0?pose.groundSpeed*scale:12.15*birds[b].speed*(pose.cruise||1)
 const air=clip(speed+(pose.windHead||0)*scale,5.6,32)
 const t=max(0,age)
 const exposure=sampled?1:1-ramp(t,.03,.24)
 const flutter=clip((1-(pose.gliding??1))*min(1,(pose.rate||0)*.106),0,1)
 const phase=pose.phase||0
 const stroke=(pose.strokeForce||0)*exposure
 const height=.357*span*flutter*exposure*sin(phase+.286)
 const drive=clip(.617+.383*(pose.load??1)+.453*stroke-.158*flutter,.45,1.93)
 const width=clip(pose.span??1,.45,1)
 const bank=pose.bank||0
 const contracted=(.879-.084*ramp(t,0,.46))*width
 const spanRatio=2*span/shape.span
 const force=shape.mass*9.81*drive/(1.225*air*shape.span*contracted)
 const spread=span*(contracted+.103*t)
 const arm=spread*cos(bank),rise=spread*sin(bank)
 const drift=clip((pose.windCross||0)*t,-span*2.7,span*2.7)
 const sink=force/(4*PI*shape.span*contracted)*t*spanRatio
 const strength=(1-ramp(t,.43,1.187))*(1-exp(-t*48))
 const v=force*spanRatio*strength/(2*PI*scale)
 const core=span*(.191+.472*t)+.019
 pair.core=core*core
 const l=.46+.54*(pose.leftRoom??1),r=.46+.54*(pose.rightRoom??1)
 pair.rx=drift+arm*r;pair.lx=drift-arm*l
 pair.ry=height-rise*r-sink;pair.ly=height+rise*l-sink
 pair.r=v*clip(1+.26*((pose.rightLoad??1)-1),.519,1.33)*r
 pair.l=v*clip(1+.26*((pose.leftLoad??1)-1),.519,1.33)*l
 pair.power=strength
 return pair
}
export function induced(pair,x,y,out){
 const a=x-pair.rx,b=x-pair.lx,h=y-pair.ry,k=y-pair.ly
 const r=pair.r/(pair.core+a*a+h*h),l=pair.l/(pair.core+b*b+k*k)
 out.across=k*l-h*r
 out.rise=a*r-b*l
 return out
}
export function washStrip(w,p,h,sn,cs){
 const x=(p.x-w.x)*w.cs-(p.z-w.z)*w.sn
 const u=induced(w.pair,x,p.y-w.y,w.plane)
 h.up+=u.rise
 // Project the transverse return flow into the following bird’s
 // along-track axis. It vanishes when the headings match.
 h.head+=u.across*(w.cs*sn-w.sn*cs)
}

// The common component changes the air mass seen by the fuselage.
// Individual wing strips sample the same field at their actual positions.
// Steering, camera orientation and the wingbeat clock remain player-owned.
export function wakeFrom(f,mate,distance,dt,latency=0){
 const w=f.wake
 let heave=0,roll=0,gain=0,strength=0,vx=0,vz=0
 w.active=false;w.leaderId=null
 if(mate&&mate.motion?.cruise>.22){
   const b=mate.bird??0,at=w.history
   emission(at,f.p,mate,distance)
   const scale=f.zone===1?1:f.zone===2?12.15/7.75:12.15/2.78
   const pose=at.sample
   const v=pose.groundSpeed>0?pose.groundSpeed:12.15*birds[b].speed*pose.cruise/scale
   const age=latency+(at.age>=0?at.age:at.distance/max(1.37,v))
   const pair=shed(w.pair,b,pose,age,scale,at.age>=0||!mate.path?.points?.length)
   w.cs=cos(at.turn);w.sn=sin(at.turn)
   w.x=at.x;w.y=at.y+heights[b]*.605;w.z=at.z
   w.active=pair.power>.0001
   if(w.active)w.leaderId=mate.id??null
   const x=(f.p.x-w.x)*w.cs-(f.p.z-w.z)*w.sn,y=f.p.y+f.height*.605-w.y
   const arm=.521*halfSpan[f.b]*(f.drive.span||1)
   const offset=arm*cos(f.lean||0)*cos(f.heading-at.turn)
   const lift=arm*sin(f.lean||0)
   const l=induced(pair,x-offset,y+lift,w.plane)
   const left=l.rise,cross=l.across
   const r=induced(pair,x+offset,y-lift,w.plane)
   const right=r.rise,lateral=clip(.5*(cross+r.across),-.89,.89)
   vx=lateral*w.cs;vz=-lateral*w.sn
   heave=clip(.5*(left+right),-.91,.739)
   roll=clip((left-right)*.128,-.113,.113)
   strength=clip(.746*(abs(left)+abs(right))+.311*abs(lateral),0,1)
   gain=ramp(heave*scale,-.012,.253)*pair.power
 }
 const k=1-exp(-dt*(w.active?14.3:8.31))
 w.xWind+=k*(vx-w.xWind)
 w.zWind+=k*(vz-w.zWind)
 w.dip+=k*(heave-w.dip)
 w.turn+=k*(roll-w.turn)
 w.strength+=k*(strength-w.strength)
 w.through+=k*(gain-w.through)
}
