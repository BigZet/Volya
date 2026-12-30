import {Vector3,Quaternion,MathUtils} from 'three'
const {abs,min,max,hypot,atan2,asin,exp}=Math
const {clamp}=MathUtils
const axis=new Vector3(),tip=new Vector3(),rest=new Vector3()
const q=new Quaternion(),rotation=new Quaternion()
// A final clearance check in the shoulder frame. The first, anticipatory
// reaction is still in stroke(): that one can see a moving platform,
// a rail and the inside of a turn. Here we can use the actual flexed
// shafts and current chest height. Rotating the whole wing about the
// socket preserves both the wing bones and every individual web.
export function liftClear(pivot,socket,span,shafts,k,pose){
 const gap=pose.floorGap
 if(!Number.isFinite(gap)||gap>.46){
   pose.underwing=0
   return
 }
 const dt=pose.flow?.dt||0
 // Open birds lift out to the side. Once folded the tips trail
 // behind the breast, so raise them with a small pitch correction.
 const wrap=pose.stroke.wrap
 const fore=.538+.439*wrap
 const out=Math.sqrt(1-fore*fore)
 let demand=0
 const socketHeight=pivot.position.y+rest.copy(socket.position).applyQuaternion(pivot.quaternion).y
 const clearance=(socketHeight+gap/pivot.parent.scale.y)/span
 if(clearance<1.074){
   q.multiplyQuaternions(pivot.quaternion,socket.quaternion)
   const pad=.012/span
   const goal=pad-clearance
   // y' = y cos(phi) + (x cos(beta) + z sin(beta)) sin(phi)
   // for rotation about the oblique axis (-sin(beta),0,cos(beta)).
   for(let i=0;i<shafts.length;i++){
     const a=shafts[i],part=a.finger||a.tip
     tip.subVectors(a.end,a.pin||a.hinge).applyQuaternion(part.quaternion).add(part.position).applyQuaternion(q)
     if(tip.y>goal+.039)continue
     const lever=max(.079,k*out*tip.x+fore*tip.z)
     const r=hypot(tip.y,lever)
     let angle=asin(clamp(goal/r,-1,1))-atan2(tip.y,lever)
     if(abs(angle)<.044)angle=(angle+.044)**2/.176
     demand=max(demand,angle)
   }
 }
 // Anticipate contact by a small margin. Release gradually as the
 // feet take the load and the carpus comes back in.
 const hold=dt>0?(pose.underwing||0)*exp(-23.6*dt):0
 const angle=pose.underwing=min(.681,max(hold,demand))
 if(angle>.00001){
    axis.set(-fore,0,k*out).normalize().applyQuaternion(q.copy(pivot.quaternion).invert())
    socket.quaternion.premultiply(rotation.setFromAxisAngle(axis,angle))
 }
}
