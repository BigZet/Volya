import * as T from 'three'
// The shaft of a feather has one root. Interpolate between five cervical
// frames in rotation space; don't stretch the vane by weighting its tip.
const segments=6
export function neckPath(trunk,head){
 const rest=head.position.clone(),bones=[]
 for(let i=1;i<segments;i++){
  const b=new T.Bone()
  b.position.copy(rest);trunk.add(b)
  b.userData.rest=rest
  bones.push(b)
 }
 return bones
}
const direction=new T.Vector3(),axis=new T.Vector3(0,1,-.28)
const unit=new T.Vector3(1,1,1)
export function neckPose(bones,head,height=.614,puff=0){
 // The upper tangent follows the skull while the lower end remains
 // fixed at the shoulders. Bending along this arc avoids a single hard
 // crease on the throat, even when the head stays level in a bank.
 direction.copy(axis).applyQuaternion(head.quaternion).sub(axis)
 for(let i=0;i<bones.length;i++){
  const n=(i+1)/segments,b=bones[i]
  b.position.lerpVectors(b.userData.rest,head.position,n)
    .addScaledVector(direction,n*n*(n-1)*height*.115)
  b.quaternion.identity().slerp(head.quaternion,n)
  b.scale.lerpVectors(unit,head.scale,n)
  const collar=n*(1-n)*puff*.317
  b.scale.x+=collar;b.scale.z+=collar
 }
}
export function neckWeights(ids,weights,offset,amount,root=1,extra=0,extraId=0){
 const x=Math.min(segments,Math.max(0,amount*segments)),i=Math.floor(x),t=x-i
 const frame=n=>n<=0?0:n>=segments?1:n+offset-1
 ids.push(frame(i),frame(i+1),extraId,0)
 weights.push((1-t)*root,t*root,extra,0)
}
