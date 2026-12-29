import {Matrix4,Quaternion,Vector3 as Vector} from 'three'

// Fixed-length two-bone poses in the pedestrian's frame. Transform out
// the parent scale before solving: the crowd has different leg lengths
// and is not uniformly scaled. No bone stretch or shoe translation.
const inv=new Matrix4(),m=new Matrix4()
const start=new Vector(),elbow=new Vector(),end=new Vector(),axis=new Vector()
const guide=new Vector(),up=new Vector(),lower=new Vector(),side=new Vector(),towards=new Vector()
const dummy=new Vector(),scale=new Vector(),goal=new Vector(),hint=new Vector()
const change=new Quaternion(),base=new Quaternion(),local=new Quaternion()
const desired=new Quaternion(),yaw=new Quaternion(),twist=new Quaternion()
const marks=[0,1].map(()=>({ankle:new Vector(),rotation:new Quaternion()}))
const xAxis=new Vector(1,0,0),yAxis=new Vector(0,1,0)
const left=['LeftUpLeg','LeftLeg','LeftFoot'],right=['RightUpLeg','RightLeg','RightFoot']
const arms=[['LeftArm','LeftForeArm','LeftHand'],['RightArm','RightForeArm','RightHand']]
function point(out,bone){
 return out.setFromMatrixPosition(bone.matrixWorld).applyMatrix4(inv)
}
function align(bone,from,to,weight){
 change.setFromUnitVectors(from.normalize(),to.normalize())
 local.copy(base).invert().multiply(change).multiply(base).multiply(bone.quaternion)
 bone.quaternion.slerp(local,weight)
 base.multiply(bone.quaternion)
}
function reach(p,limbs,target,pole,weight=1,orientation=null){
 const [a,b,c]=limbs,upper=p.bones[a],fore=p.bones[b],tip=p.bones[c]
 tip.updateWorldMatrix(true,false)
 inv.copy(p.root.matrixWorld).invert()
 point(start,upper);point(elbow,fore);point(end,tip)
 up.subVectors(elbow,start)
 lower.subVectors(end,elbow)
 const l=up.length(),r=lower.length()
 axis.subVectors(target,start)
 const len=Math.max(Math.abs(l-r)+.001,Math.min(axis.length(),l+r-.001))
 axis.normalize()
 const k=(l*l-r*r+len*len)/(2*len)
 const h=Math.sqrt(Math.max(0,l*l-k*k))
 side.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize()
 guide.copy(axis).multiplyScalar(k).addScaledVector(side,h)
 towards.copy(axis).multiplyScalar(len).sub(guide)
 m.multiplyMatrices(inv,upper.parent.matrixWorld).decompose(dummy,base,scale)
 align(upper,up,guide,weight)
 lower.applyQuaternion(change)
 align(fore,lower,towards,weight)
 if(orientation)tip.quaternion.slerp(local.copy(base).invert().multiply(orientation),weight)
}
export function armReach(p,k,x,y,z,weight){
 goal.set(x/p.width,y/p.height,z/p.width)
 hint.set(k?-.964:.964,-.651,-.521)
 reach(p,arms[k],goal,hint,weight)
}
export function shoeMap(bones){
 return [bones.LeftFoot,bones.RightFoot].map(foot=>({
  ankle:foot.getWorldPosition(new Vector()),
  bind:foot.getWorldQuaternion(new Quaternion())
 }))
}
function shoe(p,k,x,y,z,pitch,angle,weight=1){
 const sign=k?-1:1,rest=p.rig.shoes[k]
 goal.set(x,y,z)
 hint.set(.076*sign+Math.sin(.57*angle),.05,1)
 yaw.setFromAxisAngle(yAxis,angle)
 twist.setFromAxisAngle(xAxis,pitch)
 desired.copy(yaw).multiply(twist).multiply(rest.bind)
 reach(p,k?right:left,goal,hint,weight,desired)
}
export function treads(p,steps){
 for(let k=0;k<2;k++){
  const leg=steps[k],ankle=p.rig.shoes[k].ankle
  const y=ankle.y-p.profile.idle+.003+(leg.y-p.root.position.y)/p.height
  shoe(p,k,ankle.x,y,ankle.z+leg.z/p.width,leg.roll,0)
 }
}
export function crouch(p,depth){
 // Cache both ankle frames before lowering the pelvis. A startled walker
 // bends at the knees and keeps the loaded shoe in its contact patch.
 for(let k=0;k<2;k++){
  const foot=p.bones[k?'RightFoot':'LeftFoot']
  foot.updateWorldMatrix(true,false)
  inv.copy(p.root.matrixWorld).invert()
  m.multiplyMatrices(inv,foot.matrixWorld).decompose(marks[k].ankle,marks[k].rotation,scale)
 }
 p.actor.position.y-=depth
 for(let k=0;k<2;k++){
  hint.set(k?-.114:.114,.03,1)
  reach(p,k?right:left,marks[k].ankle,hint,1,marks[k].rotation)
 }
}
export function pivot(p,t,angle=Math.PI){
 // Feet alternate between stationary contact and a short arc. Each heel
 // rotates only while airborne, then waits for the pelvis to pass it.
 const count=Math.abs(angle)>2.24?4:3
 const j=Math.min(count-1,Math.floor(t*count)),v=t*count-j
 const at=i=>i<0?0:i>=count-2?1:(i+1.5)/count
 for(let k=0;k<2;k++){
  const foot=(angle<0?1-k:k),move=j%2===foot
  const prev=at(j-2),next=at(j)
  const a=(move?prev+(next-prev)*v*v*(3-2*v):at(j-1))-t
  const lift=move?Math.sin(v*Math.PI)**2:0
  const {x,y,z}=p.rig.shoes[k].ankle
  const u=Math.cos(angle*a),w=Math.sin(angle*a)
  shoe(p,k,u*x+w*z,y-p.profile.idle+.003+.076*lift,u*z-w*x,.102*lift,a*angle)
 }
}
