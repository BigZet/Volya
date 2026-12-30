import {MathUtils,Vector3,Quaternion} from 'three'
const {abs,min,max}=Math
const {smoothstep:ease,clamp}=MathUtils
const v=()=>new Vector3()
const a=v(),b=v(),dir=v(),n=v(),d=v(),e=v(),f=v(),r=v(),arm=v()
const turn=new Quaternion(),bend=new Quaternion()

// The aerodynamic springs in vaneAir respond to the ambient flow. This
// is a different constraint: where inner and outer webs actually overlap,
// the inboard feather rests on the adjacent outboard feather. Evaluate
// two stations on each lip with the *same* weights as the rendered vane.
// The tips past the emargination stay free.
export function lip(position,row,side,split){
 const t=row/28
 const u=split?ease(t,.252,.838):ease(t,.327,.923)
 const w=split?ease(t,.612,1):0
 return {p:v().fromBufferAttribute(position,row*13+side),base:1-u,tip:u-w,free:w}
}
export function lockState(q,vane){
 q.lips=vane.lips
 q.lead=v()
 q.up=v()
 q.moment=v()
 q.joint={}
}
function station(dst,part,q){
 const {p,base,tip,free}=part
 dst.subVectors(p,q.root).applyQuaternion(q.base.quaternion).add(q.base.position).multiplyScalar(base)
 r.subVectors(p,q.hinge).applyQuaternion(q.tip.quaternion).add(q.tip.position)
 dst.addScaledVector(r,tip)
 if(free){
   r.subVectors(p,q.pin).applyQuaternion(q.finger.quaternion).add(q.finger.position)
   dst.addScaledVector(r,free)
 }
}
function cut(a,b,x){
 const u=a.dot(dir)
 a.lerp(b,clamp((x-u)/max(.001,b.dot(dir)-u),0,1))
}
// Each contact is a scalar constraint on the normal gap. Each feather
// can flex and roll. Interactions are nearest-neighbour so the matrix
// of the resulting least-work correction is tridiagonal. One forward
// and one backward pass, no iterations and no allocation during flight.
// Relative compliance for inclination vs axial rotation. The rolling
// contact advances toward the shoulder as the hand bends on recovery.
const span=12,soft=.29,spin=1
export function webContact(data,c,k){
 const engage=(1-ease(c.wrap,.003,.473))*(1-ease(c.vent,.046,.64))
 if(engage<.0001)return
 for(let i=0;i<=span;i++){
   const q=data[i]
   q.lead.copy(q.tangent).applyQuaternion(q.base.quaternion)
   q.up.copy(q.normal).applyQuaternion(q.tip.quaternion)
   q.moment.copy(q.axis).applyQuaternion(q.base.quaternion)
 }
 let last
 for(let i=0;i<span;i++){
   const p=data[i],q=data[i+1],m=p.joint
   station(a,p.lips[0],p);station(e,p.lips[1],p)
   station(b,q.lips[2],q);station(f,q.lips[3],q)
   dir.subVectors(e,a).add(f).sub(b).normalize()
   n.addVectors(p.up,q.up)
   d.crossVectors(dir,n).normalize()
   n.crossVectors(d,dir)
   const start=max(a.dot(dir),b.dot(dir)),end=min(e.dot(dir),f.dot(dir))
   const x=start+(.463-.099*c.vent)*(end-start)
   cut(a,e,x);cut(b,f,x)
   r.subVectors(a,b)
   const overlap=k*r.dot(d)
   const support=engage*ease(overlap,-.022,.013)*ease(end-start,.002,.048)
   const error=clamp(r.dot(n)+.0016+.028*max(0,overlap),-.047,.047)*support
   // The edge velocities from a small rotation are axis × lever.
   // Their normal components form one row of the contact matrix.
   arm.subVectors(a,p.base.position).cross(n)
   m.la=-soft*arm.dot(p.moment);m.lb=-spin*arm.dot(p.lead)
   arm.subVectors(b,q.base.position).cross(n)
   m.ra=soft*arm.dot(q.moment);m.rb=spin*arm.dot(q.lead)
   const left=last?last.ra*m.la+last.rb*m.lb:0
   const diag=m.la*m.la+m.lb*m.lb+m.ra*m.ra+m.rb*m.rb+.0002
   const off=last?left*last.inv:0
   m.inv=1/(diag-off*left)
   m.j=(error-left*(last?.j||0))*m.inv
   m.off=off
   last=m
 }
 for(let i=span-1;i>0;i--)data[i-1].joint.j-=data[i].joint.off*data[i].joint.j
 for(let i=0;i<=span;i++){
   const q=data[i],l=i&&data[i-1].joint,h=q.joint
   const da=soft*((l?l.j*l.ra:0)+(i<span?h.j*h.la:0))
   const db=spin*((l?l.j*l.rb:0)+(i<span?h.j*h.lb:0))
   const slew=clamp(da,-.085,.085),roll=clamp(db,-.381,.381)
   if(abs(slew)+abs(roll)<1e-7)continue
   turn.setFromAxisAngle(q.moment,slew).multiply(bend.setFromAxisAngle(q.lead,roll))
   q.base.quaternion.premultiply(turn)
   q.tip.quaternion.premultiply(turn)
   q.tip.position.subVectors(q.hinge,q.root).applyQuaternion(q.base.quaternion).add(q.base.position)
   if(q.finger){
     q.finger.quaternion.premultiply(turn)
     q.finger.position.subVectors(q.pin,q.hinge).applyQuaternion(q.tip.quaternion).add(q.tip.position)
   }
 }
}
