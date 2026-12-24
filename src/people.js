import * as T from 'three'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {V,group,ao} from './geo'
import {loadCharacter,recolorPerson} from './worldActors'

// The hands and hat sockets are defined in the unposed model's coordinates.
// Rotate around a joint in the actor's axes, before the final scene transform.
export function body(w,parent,tone,appear,spec='walker'){
 loadCharacter(w,spec,source=>{
  const actor=cloneRig(source)
  if(tone)recolorPerson(actor,tone)
  const bones={},bind={}
  actor.traverse(o=>{
   if(o.isSkinnedMesh)w.cleanup.push(()=>o.skeleton.dispose())
   if(o.isBone)bones[o.name]=o
  })
  actor.updateMatrixWorld(true)
  const coords=new T.Quaternion(),rotation=new T.Quaternion(),axis=V()
  function rotate(id,x=0,y=0,z=0){
   const b=bones[id]
   if(!b)return
   b.quaternion.copy(bind[id])
   if(x||y||z){
    b.parent.getWorldQuaternion(coords)
    coords.invert()
    if(actor.parent)coords.multiply(actor.getWorldQuaternion(rotation))
    for(const [n,angle] of [x,y,z].entries())if(angle){
     axis.set(Number(!n),Number(n===1),Number(n===2)).applyQuaternion(coords)
     b.quaternion.premultiply(rotation.setFromAxisAngle(axis,angle))
    }
   }
   b.updateMatrixWorld(true)
  }
  for(let [name,b]of Object.entries(bones))bind[name]=b.quaternion.clone()
  function socket(id,x=0,y=0,z=0){const o=group(actor,x,y,z);bones[id].attach(o);return o}
  function loc(id){return actor.worldToLocal(bones[id].getWorldPosition(V()))}
  appear({actor,bind,bones,rotate,socket,loc})
  parent.add(actor)
  ao(parent,0,.0016,0,.95,.62,.62)
 })
}
export function gait(rotate,step,stride=1){
 const s=Math.sin(step),c=Math.cos(step)
 for(let sign of [-1,1]){
  let k=sign===1?'Left':'Right'
  rotate(k+'UpLeg',-.378*sign*s*stride,0,-.109*sign)
  rotate(k+'Leg',Math.max(0,c*sign)*.528*stride)
  rotate(k+'Foot',Math.max(0,c*sign)*-.18*stride)
  rotate(k+'Arm',sign*s*stride*.325,0,-.461*sign)
  rotate(k+'ForeArm',-.204-Math.max(0,-sign*s)*stride*.288)
 }
 rotate('Spine01',.065*stride,.096*s*stride,.02*c)
}
