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

// The skull and jaw should rotate as a unit. Blend a root's weight down
// the throat and further back across the nape, in local profile units.
// A near-linear ramp distributes torsion through the whole collar. Round
// its ends with matching slopes to join the skull and mantle smoothly.
export function cervicalInfluence(p,rootY,rootZ){
 const h=p.foot
 const brow=Math.max(p.neckZ-h*.161,p.beakPivot[0]-h*.032)
 const nape=T.MathUtils.smoothstep(rootZ,brow,p.neckZ+h*.204)
 const shoulder=T.MathUtils.smoothstep(rootZ,p.neckZ-h*.17,p.neckZ+h*.229)
 const high=T.MathUtils.lerp(p.chin+h*.012,p.neckY-h*.167,nape)
 const low=T.MathUtils.lerp(p.chin+h*.307,p.neckY+h*.253,shoulder)
 const f=T.MathUtils.clamp((low-rootY)/(low-high),0,1)
 const d=Math.min(f,1-f),k=.123
 const weight=(d<k?d*d/(2*k):d-k*.5)/(1-k)
 return f<.5?weight:1-weight
}

const direction=new T.Vector3(),axis=new T.Vector3(0,1,-.28)
const unit=new T.Vector3(1,1,1)
export function neckPose(bones,head,height=.614,puff=0,pose=null,macaw=false){
 // During preening the mantle slides under the jaw. Compress only the
 // middle vertebrae across the twist so the throat never folds inside out.
 const tuck=macaw?Math.max(pose?.preen||0,pose?.m?.doze||0)*
   T.MathUtils.smoothstep(Math.abs(head.quaternion.y),.356,.603):0
 const forward=pose?.streamline||0
 // In a sitting bird the neck is folded and most rotation takes place
 // in the middle. Spread the load along the chain as it extends in flight.
 const rest=macaw?0:.773*(1-(pose?.air||0))
 const theta=forward?(pose?.attitude||0)*.64-(pose?.tilt||0):0
 const lift=macaw&&forward ? .623+.377*T.MathUtils.smoothstep(theta,.514,.869):0
 const dy=forward*height*Math.cos(theta),dz=forward*height*Math.sin(theta)
 // The upper tangent follows the skull while the lower end remains
 // fixed at the shoulders, even when the head stays level in a bank.
 direction.copy(axis).applyQuaternion(head.quaternion).sub(axis)
 for(let i=0;i<bones.length;i++){
  const level=(i+1)/segments,b=bones[i]
  const n=rest?T.MathUtils.lerp(level,T.MathUtils.smoothstep(level,.112,1),rest):level
  const middle=n*(1-n)
  const seat=-n*middle*height*.115
  const stretch=macaw?seat:T.MathUtils.lerp(seat,middle*height*.103,forward)
  b.position.lerpVectors(b.userData.rest,head.position,n)
    .addScaledVector(direction,stretch)
  if(forward){
   // As the atlas travels forward the lower neck keeps its volume. The
   // scanned nape needs a second tangent nearer the base of the skull.
   const arc=(macaw?.068:.041)*16*middle*middle+lift*(.035+.382*n*n*n*n)*n*middle
   b.position.y+=arc*dy
   b.position.z+=arc*dz
  }
  b.quaternion.identity().slerp(head.quaternion,n)
  b.scale.lerpVectors(unit,head.scale,n)
  const collar=middle*puff*.317,settle=4*middle*tuck
  b.scale.x+=collar-.058*settle
  b.scale.z+=collar-.273*settle
  if(settle)b.rotateX(-.068*settle)
 }
}
export function neckWeights(ids,weights,offset,amount,root=1,extra=0,extraId=0){
 const x=Math.min(segments,Math.max(0,amount*segments)),i=Math.floor(x),t=x-i
 const frame=n=>n<=0?0:n>=segments?1:n+offset-1
 ids.push(frame(i),frame(i+1),extraId,0)
 weights.push((1-t)*root,t*root,extra,0)
}
