import {V} from './geo'
const {cos,sin,max}=Math

// Leading points of the six upper jaws in their individual skull
// frames. The cheek marker sits below the orbit, never on a hat.
const lips=[
 V(0,.0763,-.1743),V(0,10.06,-227.04),V(0,9.64,-325.88),
 V(0,-5.98,-296.23),V(0,29.66,-212.81),V(0,.041,-.137)]
// In the four lofted heads the upper beak rotates independently.
export function billTip(a,out){
 out.copy(lips[a.b])
 const u=a.upper
 if(u)out.sub(u.parent.position).sub(u.position).applyQuaternion(u.quaternion)
   .add(u.position).add(u.parent.position)
 return out
}
const jaw=V(),point=V(),to=V(),delta=V(),local=V()
export function greetSteps(a,m){
 const d=a.duet,level=d.mix,root=a.stepsRoot
 const now=a.obj.rotation.y
 const x=d.shift.x*level,z=d.shift.z*level
 root.position.set(cos(now)*x-sin(now)*z,0,sin(now)*x+cos(now)*z)
 root.rotation.y=d.bodyAngle+level*Math.atan2(sin(d.origin-now),cos(d.origin-now))
 m.stow*=1-level
 m.nap*=1-level
 m.beat+=((d.beat||0)-m.beat)*level
 const dance=d.dance
 for(let i=0;i<2;i++){
  const k=i?1:-1,w=m.wings[i],leg=m.legs[i]
  const rise=max(0,d.foot*k),kick=max(0,d.beat*k)
  leg.lift=max(leg.lift,rise*.55+.768*kick)
  leg.curl*=1-.88*leg.lift
  leg.x+=.166*rise*d.role
  leg.z+=.033*rise
  if(d.on){
   // A bird can lean across a perch but the feet still straddle it.
   const gap=[.064,.052,.059,.041,.039,.082][a.b]
   leg.z+=k*gap*sin(root.rotation.y)
   leg.yaw=-root.rotation.y
  }
  if(k===d.role){
   if(dance>.001){
     w.salute=max(w.salute,d.drape);w.flick+=.65*d.beat
     w.raise=max(w.raise,d.drape)
   }
   w.puff+=d.drape
  }
 }
}
function marker(a,side){
 if(!side)return billTip(a,jaw)
 if(a.b===0)return jaw.set(side*.067,.098,-.06)
 if(a.b===5)return jaw.set(side*.031,.001,0)
 const p=a.profile,[z,y,r,x]=p.eye
 return jaw.set(side*x,p.neckY-y-r*1.18,z-p.neckZ+r)
}
export function reachFriend(a){
 const d=a.duet
 if(!d||!d.touch)return
 // Match the endpoints in world space, then transfer just the residual
 // into the upper neck. For a wrench the casting moves as one part.
 point.copy(marker(a,d.side))
 a.head.localToWorld(point)
 to.copy(d.goal).addScaledVector(d.pair.axis,-d.gap*d.role)
 to.y+=d.thrust
 delta.subVectors(to,point)
 delta.clampLength(0,a.b===5?.049:.037).multiplyScalar(d.touch)
 const joint=a.b===5?a.body:a.head
 local.copy(point).add(delta)
 joint.parent.worldToLocal(local)
 joint.parent.worldToLocal(point)
 joint.position.add(local.sub(point))
}
