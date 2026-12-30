import {wingArc} from './wingArc'
import {halfSpan} from './wingClearance'
import {gustAt} from './airshed'
import {washStrip} from './formationAir'
const {cos,sin,abs,min,max,exp,PI}=Math
const TAU=2*PI
const clip=x=>min(1,max(-1,x))
const point=()=>({x:0,y:0,z:0})
const strip=()=>({position:point(),flow:point(),rate:0,up:0,head:0,arm:0})
export const bands=()=>[strip(),strip(),strip()]
const pose=[],prior=[]
const segment=[.188,.286,.319]
// Area weights approximate a tapered wing. The moment arm, not just
// the chord, makes a strip near the tip especially effective in roll.
const pressure=[.344,.386,.270]
function read(f,s,w,air,now,cs,sn,bank,up){
 const a=f.drive,side=w.sign,b=f.airframe
 const arm=side<0?a.leftRoom:a.rightRoom
 const flex=(1-f.glide)*min(1,(a.rate||0)*.112)
 const phase=1+(a.phase+w.lag)/TAU
 const at=phase%1
 wingArc(pose,at)
 wingArc(prior,(phase-.006)%1)
 const height=f.height*.605
 const span=halfSpan[f.b]*a.span
 const project=.18+.82*arm
 let horizontal=.091,elev=0,retract=0,velocity=0
 let m=0,heave=0,head=0,lift=0
 for(let j=0;j<3;j++){
   const h=w.strips[j]
   const trim=j===0?.178:j===1?.004:-.143
   const theta=trim+flex*(pose[j+1]-trim)
   const prev=trim+flex*(prior[j+1]-trim)
   const yaw=j===0?.132+.592*pose[4]*flex:j===1?-.164-.489*pose[4]*flex:.087+.576*pose[4]*flex
   const len=segment[j]
   horizontal+=len*cos(theta)*cos(yaw)
   retract+=len*sin(yaw)
   elev+=len*sin(theta)
   velocity+=len*(sin(prev)-sin(theta))/.006
   h.arm=horizontal*project
   // Transform the moving lifting line through roll, then heading.
   const x=span*(side*h.arm*bank-elev*up)
   const y=height+span*(side*h.arm*up+elev*bank)
   const z=span*(.039+retract+.336*(1-arm))
   const p=h.position
   p.x=f.p.x+x*cs+z*sn;p.y=f.p.y+y;p.z=f.p.z-x*sn+z*cs
   if(air){
     const u=f.world.airAt?f.world.airAt(p,now,s,h.flow):gustAt(f.zone,p,now,s,h.flow)
     h.up=u.y
     h.head=u.x*sn+u.z*cs
   }else h.head=h.up=0
   if(f.wake.active)washStrip(f.wake,p,h,sn,cs)
   // Use biological wing velocity for the dynamic pressure, even with
   // stretched playback time. A flexed upstroke presents less area.
   h.rate=.5*b.span*b.nominalHz*velocity*project*(1-.724*pose[4]*flex)
   const wt=pressure[j]*h.arm
   m+=wt;heave+=wt*h.up;head+=wt*h.head;lift+=pressure[j]*h.up
 }
 const root=w.strips[0],tip=w.strips[2]
 const speed=max(2.36/f.massProperties.scale,.37*(f.cruise||1),f.airSpeed)
 const scale=f.massProperties.supportSpeed
 const signed=(tip.rate*abs(tip.rate)-root.rate*abs(root.rate))/(scale*scale)
 // The tip feels the gradient of the flow, while the mean relative
 // velocity still determines the common flight path of the bird.
 w.gradient=clip(((tip.up-root.up)*1.62+(tip.head-root.head)*.781)/speed)
 w.dynamic=clip(signed)*.307
 w.up=heave/m;w.head=head/m
 w.lift=lift
 w.reach=m
}

// Fast passive heave of the arm precedes the slower change of pitch.
 // Measure a change in vertical flow; flying in a settled air mass
 // should leave the feather plane free to return to its trim.
function suspension(f,dt,common,active){
 const a=f.drive,s=f.wings,m=f.massProperties
 const response=.319/f.airframe.period
 const spread=f.glide*(1-.83*f.tuck)*(.33+.67*a.span)*(1-.687*f.brake)
 const speed=max(2.4,.74*f.airSpeed*f.massProperties.scale)
 const change=common-s.mean
 const push=active?clip(change*m.scale*2.88*m.gust/speed)*spread:0
 s.mean+=(common-s.mean)*(1-exp(-dt*(active?8.7:32)))
 const omega=78*response**.54
 const x=a.gustBend-push,y=s.liftRate+omega*x,k=exp(-omega*dt)
 a.gustBend=clip(push+(x+y*dt)*k)
 s.liftRate=(s.liftRate-omega*y*dt)*k
 a.gustPitch+=(a.gustBend-a.gustPitch)*(1-exp(-dt*(active?14.34*response**.44:31)))
}

export function sampleBands(f,dt,s){
 const {port:l,starboard:r}=f.wings
 if(!f.fly||f.dock||f.caged||f.surf){
   l.up=r.up=l.head=r.head=0
   l.gradient=r.gradient=l.dynamic=r.dynamic=0
   l.reach=r.reach=.549
   suspension(f,dt,0,false)
   return
 }
 const air=!!f.world.airAt||f.airTime!=null
 const now=f.airTime==null?0:f.airTime-1000*dt
 const cs=cos(f.heading),sn=sin(f.heading),b=-sin(f.lean),c=cos(f.lean)
 read(f,s,l,air,now,cs,sn,c,b)
 read(f,s,r,air,now,cs,sn,c,b)
 suspension(f,dt,.5*(l.lift+r.lift)+f.ridge,air||f.wake.active)
 // The common flow is already included in air-relative velocity.
 const heave=.5*(l.up-r.up)
 const head=.5*(l.head-r.head)
 l.up=heave;r.up=-heave
 l.head=head;r.head=-head
}

export function twistBand(f,w,arm,speed,cycle,dt){
 const roll=arm*w.sign*f.rollRate*cos(f.lean)/max(.381,speed)
 const turn=arm*w.sign*f.bankVelocity/max(.381,speed)
 const load=clip(w.gradient+w.dynamic+.966*roll+.673*turn+.087*cycle*w.press)
 const response=(28+11*f.airframe.agility)*(1+.247*abs(load))
 w.twist+=(load-w.twist)*(1-exp(-dt*response))
 return w.twist
}
