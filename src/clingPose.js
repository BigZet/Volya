import * as T from 'three'
import {V} from './geo'
import {billTip} from './duetPose'
const {abs,sin,cos,hypot,max,min,PI}=Math
const {lerp:mix,smoothstep:ease,clamp}=T.MathUtils
const step=[.124,.094,.078,.106,.114,.098]
const gap=[.095,.071,.056,.078,.084,.102]
const height=[.069,.0585,.045,.067,.077,.054]
const spacing=[.042,.029,.026,.031,.034,.036]
const angle=[.231,.194,.181,.251,.182,.289]
const hook=[.263,.203,.161,.232,.255,.194]
const chest=[.007,.009,.014,.009,.004,.021]

const block=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
const spot=V(),to=V(),offset=V(),before=V(),after=V()
const quat=new T.Quaternion(),inverse=new T.Quaternion(),face=new T.Euler()

// The front door, front jamb, side walls and back have different
// pitches. Anchor to the actual bars of the home cage. Elsewhere the
// substrate is a continuous surface (bark or woven net).
function wireGrid(a,s,d){
 const o=a.obj
 if(!o?.position||!o.rotation)return null
 const {x,y,z}=o.position
 if(y<.897||y>2.69||abs(x)>1.16||abs(z-3.15)>1.05)return null
 const right=cos(o.rotation.y),along=sin(o.rotation.y)
 const u=x-d*along,v=z-d*right
 const r=s.grid??(s.grid={})
 if(right<-.97&&abs(u+.361)<.178&&abs(v-3.87)<.021){
   r.origin=-.361;r.space=.047;r.at=x;r.axis=right;r.depth=abs(z-3.874)
 }else if(abs(along)>.968&&abs(abs(u)-.95)<.031){
   r.origin=2.35;r.space=.08;r.at=z;r.axis=-along
   r.depth=abs(x-Math.sign(u)*.95)
 }else if(abs(right)>.968&&abs(abs(v-3.15)-.8)<.026){
   r.depth=abs(z-(v>3.15?3.95:2.35));r.axis=right;r.at=x
   if(v>3.15){r.origin=-.95;r.space=1.9/25}
   else if(abs(u)<.44){r.origin=-.435;r.space=.87/11}
   else{r.origin=Math.sign(u)*.435;r.space=.515/7}
 }else return null
 return r
}
function nearest(r,dx){
 if(!r)return dx
 const n=Math.round((r.at+r.axis*dx-r.origin)/r.space)
 return (r.origin+n*r.space-r.at)/r.axis
}

// A climbing parrot pulls with its hooked bill. Its two feet release
// in succession. The body, progressing through the stroke, is not the
// reference frame of a planted claw or mandible.
export function scrabble(a,m,flight){
 const b=a.b,s=a.clamber??(a.clamber={delta:V(),target:V(),pads:[{p:V()},{p:V()}],side:1})
 const active=s.weight=clamp(flight?.climb||0,0,1)
 m.cling=s
 if(!active){
   s.delta.set(0,0,0)
   s.phase=s.catch=s.gape=s.lock=s.reach=s.wired=0
   for(const p of s.pads)p.attached=false
   return
 }
 const x=flight.grabX||0,y=flight.grabY||0
 const length=step[b]/max(.001,hypot(x/.59,y))
 const dx=x*length,dy=y*length
 const phase=clamp(flight.grabPhase||0,0,1)
 if(s.phase>.61&&phase<.26)s.side*=-1
 s.phase=phase
 const forward=abs(x)>.271?Math.sign(x):s.side
 const distance=flight.gripDistance||gap[b]
 const grid=wireGrid(a,s,distance)
 const dt=a.footCycle?.dt||1/60
 const eta=flight.landingTime??2
 const wired=s.wired=grid?(s.wired||0)+dt:0
 const join=grid?ease(wired,0,min(.059,wired+max(0,a.inAir?eta:0))):0
 const depth=grid?.depth||distance
 const cord=grid?.space===.047
 const rail=grid?(cord?.0032:grid.space===.515/7?.0053:grid.space===.87/11?.0051:.0052):.004
 // Use the same centre-of-mass curve as the actual traversal. The
 // first foot advances a little earlier to clear the supporting one.
 const carry=.789*ease(phase,.23,.571)+.211*ease(phase,.45,.79)
 const reach=s.reach=block(phase,.028,.218,.574,.807)
 const catchBill=s.catch=block(phase,.146,.231,.57,.707)
 const stroke=block(phase,.126,.343,.561,.861)
 const lift=(.419-carry)*reach
 const hang=sin(PI*phase)**2
 const fixed=dx*(.419-carry)
 const reachAcross=(nearest(grid,fixed)-fixed)*reach
 s.lock=catchBill*active
 s.gape=active*(.87*block(phase,.069,.154,.218,.274)+.619*block(phase,.512,.592,.632,.731))
 s.tilt=angle[b]-.117*reach+.076*stroke+.041*y*lift
 s.bank=-.091*x*lift+.031*forward*sin(2*PI*phase)*hang-reachAcross*.437
 s.nod=.071+.541*y*lift-.067*stroke
 s.yaw=-.583*x*lift-Math.atan2(.741*reachAcross,.533*hook[b])
 s.roll=-.051*forward*hang
 // Smaller birds can be closer to a bar than the capsule centre.
 // Keep the capsule still and offset only the posed torso.
 const shift=chest[b]+gap[b]-distance
 s.delta.set(.47*dx*lift+.035*step[b]*forward*hang+.388*reachAcross,
   .547*dy*lift+.032*step[b]*hang,shift+step[b]*(.076-.115*reach+.034*stroke))
   .multiplyScalar(active)
 s.target.set(dx*lift+reachAcross,hook[b]+dy*lift,-depth+.0022)
 m.stow*=1-active
 for(let i=0;i<2;i++){
   const k=i?1:-1,p=s.pads[i],leg=m.legs[i],w=m.wings[i]
   const first=k===forward
   const lo=first?.279:.431,hi=first?.527:.719
   const wiredPad=b!==5&&!!grid
   const advance=wiredPad?ease(phase,lo+.021,hi-.021):ease(phase,lo,hi)
   const toe=clamp((phase-lo)/(hi-lo),0,1),high=sin(PI*toe)**1.234
   const release=wiredPad?block(phase,lo-.137,lo+.037,hi-.044,hi+.14):block(phase,lo-.031,lo+.047,hi-.07,hi+.032)
   p.high=high;p.loose=release
   const x0=k*spacing[b]-dx*carry
   const start=nearest(grid,x0),end=nearest(grid,x0+dx)
   const sameStart=abs(start-nearest(grid,x0-2*k*spacing[b]))<.017
   const sameEnd=abs(end-nearest(grid,x0+dx-2*k*spacing[b]))<.017
   const shared=mix(sameStart?1:0,sameEnd?1:0,advance)
   p.p.set(mix(start,end,advance)+k*(.112*step[b]*high+.004*shared),
     height[b]+dy*(advance-carry)+step[b]*.091*high+k*.014*shared,
     -depth+rail+step[b]*.223*high)
   p.pitch=1.472-.317*high
   p.roll=-k*((grid?1.212:.623)+.183*release)-.132*x*hang
   p.swivel=.184*high*k
   leg.pinned=false;leg.wall=active
   leg.curl=mix(leg.curl,.921-.824*release,active)
   p.grasp=p.straight=active;p.spin=0
   if(b!==5&&a.inAir&&!p.attached&&eta<.23){
     const angle=1-ease(eta,.003,.042)
     leg.curl=mix(leg.curl,.058+.842*angle,ease(active,.018,.624))
   }
   if(b!==5&&a.inAir&&p.attached){
     // The bar may leave the detection volume on the first frame of
     // take-off. Keep its world contact until the talons unfold.
     const time=p.age+=dt
     const hold=1-ease(time,.018,.161)
     const opening=ease(time,-.006,.065)
     const here=a.obj.position,yaw=a.obj.rotation.y
     const xx=p.x-here.x,zz=p.z-here.z
     p.spin=p.fixedYaw-yaw
     const clear=.012*ease(time,.018,.068)
     p.p.set(xx*cos(yaw)-zz*sin(yaw)+clear*sin(p.spin),p.y-here.y,
       xx*sin(yaw)+zz*cos(yaw)+clear*cos(p.spin))
     p.pitch=p.fixedPitch
     p.swivel=p.fixedSwivel
     p.roll=p.fixedRoll
     p.grasp=hold
     p.straight=1-ease(time,.027,.156)
     leg.curl=mix(leg.curl,mix(.059,p.load,(1-opening)*(1-.679*opening)),hold)
     leg.barRadius=mix(.008,p.radius,hold)
   }else if(wiredPad){
     const fresh=x0+dx*advance
     p.p.x=mix(fresh,mix(start,end,advance),join)+k*.112*step[b]*high
     p.p.y+=k*(spacing[b]*.893-.014)*shared*join
     const reach=cord?.009*ease(high,.013,.342):0
     p.p.z=mix(-distance+.004,-depth+rail,join)+step[b]*.223*high+reach
     if(a.inAir)p.p.z+=join*.008*ease(eta,.013,.069)
     p.pitch=mix(1.472,.5*PI,join)-(cord?.181:.317)*high
     if(cord)p.swivel*=.729
     p.roll=-k*mix(.623,.5*PI,join)-.183*k*high-.132*x*hang*high
     const close=a.inAir?.22*(1-ease(eta,.005,.052)):.22+.78*ease(a.landingAge,-.004,.063)
     const wrap=mix(.059,.058+.942*(1-release)*(1-.64*release),close)
     leg.curl=mix(leg.curl,wrap,join)
     leg.barRadius=mix(mix(a.support||.022,.008,active),rail,join)
     if(!a.inAir){
       const here=a.obj.position,yaw=a.obj.rotation.y
       p.x=here.x+p.p.x*cos(yaw)+p.p.z*sin(yaw)
       p.y=here.y+p.p.y
       p.z=here.z-p.p.x*sin(yaw)+p.p.z*cos(yaw)
       p.fixedYaw=yaw;p.fixedPitch=p.pitch;p.fixedSwivel=p.swivel;p.fixedRoll=p.roll
       p.attached=true;p.age=0;p.load=leg.curl;p.radius=rail
     }
   }else if(!a.inAir)p.attached=false
   leg.tuck*=1-max(active,p.grasp)
   leg.hold*=1-active
   w.puff+=active*(.224+.299*high+.341*stroke)
   w.shiver+=.188*active*k*high
 }
}

// Place a toe pad in metres. In all three source rigs the pad frame
// has -Z towards the forward toes and +Y normal to the surface.
export function wallPad(a,i,p){
 const s=a.manner.cling
 const dy=a.manner.legs?.[i]?.barLift
 if(dy)p.add(spot.set(0,dy,0).applyQuaternion(inverse.copy(a.root.quaternion).invert()).divide(a.root.scale))
 if(!s.weight)return
 const v=s.pads[i].p,scale=a.root.scale
 spot.copy(v).sub(a.root.position).applyQuaternion(inverse.copy(a.root.quaternion).invert()).divide(scale)
 p.lerp(spot,s.pads[i].grasp)
}
export function wallAngle(a,i,out){
 const s=a.manner.cling
 const spin=a.manner.legs?.[i]?.barSpin
 if(spin)out.premultiply(quat.setFromEuler(face.set(0,0,spin,'XYZ')))
 if(!s.weight)return
 const p=s.pads[i]
 quat.setFromEuler(face.set(p.pitch,p.swivel,p.roll,'ZXY'))
 if(p.spin)quat.premultiply(inverse.setFromEuler(face.set(0,p.spin,0,'XYZ')))
 quat.premultiply(inverse.copy(a.root.quaternion).invert())
 out.slerp(quat,p.straight)
}
export function hookBill(a){
 const s=a.manner.cling
 if(s.weight<.001)return
 const head=a.head,joint=a.b===5?a.body:head
 billTip(a,spot)
 head.localToWorld(spot)
 to.copy(s.target)
 a.obj.localToWorld(to)
 offset.subVectors(to,spot)
 // In the pause between steps the head can glance about freely, as
 // long as the hook cannot penetrate the wall. In the loaded phase
 // anchor the bill while the body swings underneath it.
 before.copy(spot);a.obj.worldToLocal(before)
 const avoid=clamp((to.distanceTo(spot)+.001)*28,0,1)
 const push=max(0,s.target.z-before.z)
 deltaToWorld(a.obj,before,push)
 offset.multiplyScalar(s.lock)
 offset.addScaledVector(after,(1-s.catch)*s.weight*avoid)
 offset.clampLength(0,step[a.b]*(a.b===5?.811:.514))
 before.copy(spot);after.copy(spot).add(offset)
 joint.parent.worldToLocal(before)
 joint.parent.worldToLocal(after)
 joint.position.add(after.sub(before))
}
function deltaToWorld(parent,pushFrom,amount){
 before.copy(pushFrom)
 after.copy(before);after.z+=amount
 parent.localToWorld(after)
 parent.localToWorld(before)
 after.sub(before)
}
