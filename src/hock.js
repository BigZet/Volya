import {Vector3,Quaternion,MathUtils} from 'three'
import {clamp} from './shared'
const {sqrt,max,min,abs,sin,cos,atan2}=Math
const {smoothstep}=MathUtils
const v=()=>new Vector3()
const pad=v(),knee=v(),heel=v(),down=v(),back=v(),tangent=v(),end=v(),up=v()
const restCalf=v().set(0,.108,-.052).normalize()
const restAnkle=v().set(0,-.05,-.017).normalize()

// Feet are the fixed reference. Fold the shanks under the flank in
// quiet stance, then extend them through the push-off, never moving
// the digits or counting this change as head-stabilisation travel.
export const macawStance=.0645
const lowered=[.037,.044,.009,.047,.049,.015]
const roost=[.018,.014,.002,.008,.009,.009]
const forward=[.006,.052,.009,.031,.023,.009]
export function legSettle(a,dt,m,r,h,grip,steps,air,peck,wall,duet){
 const gait=a.footCycle
 const short=1-.78*smoothstep(Math.max(m.stow||0,m.nap||0),.082,.989)
 const transit=1-.82*smoothstep(Math.max(air,r.arrival||0),.024,.437)
 const height=short*transit*(1-.49*steps)*(1-.91*peck)*(1-.89*wall)*(1-.87*duet)*
   (1-.77*Math.max(h.ceiling||0,h.board||0))*(1-.58*smoothstep(r.pressure,0,.91))
 const standing=gait.settle=MathUtils.damp(gait.settle??height,height,18.75,dt)
 const load=standing*(1-r.light)
 const b=a.b
 m.translate-=load*forward[b]*(1-.91*grip)
 return load*MathUtils.lerp(lowered[b],roost[b],grip)
}

// Resolve the real length of each shank. The femur is mobile inside the
// flank, so the hidden knee can travel with the foot. The exposed hock
// bends back, independently of the direction of the toe pad.
function solve(knee,pad,back,thigh,ankle,heel){
 const chord=down.subVectors(knee,pad)
 let d=chord.length()
 if(d<1e-6)chord.set(0,1,0)
 else chord.multiplyScalar(1/d)
 d=clamp(d,abs(thigh-ankle)+.042*ankle,thigh+.977*ankle)
 knee.copy(pad).addScaledVector(chord,d)
 const along=(ankle*ankle-thigh*thigh+d*d)/(.000001+2*d)
 const offset=sqrt(max(0,ankle*ankle-along*along))
 tangent.copy(back).addScaledVector(chord,-back.dot(chord)).normalize()
 heel.copy(pad).addScaledVector(chord,along).addScaledVector(tangent,offset)
}

// In level flight the exposed tarsus lies along the underside of the
// tail. These are hock coordinates in a level body frame, in units of
// crown height. The actual chest angle can change throughout a stroke.
const heelX=[.072,.061,.063,.059,.056]
const heelY=[.032,-.231,-.249,-.245,-.245]
const heelZ=[.18,.157,.133,.138,.133]
const trail=[.108,.022,.037,.028,.011]
const trim=[-.868,-1.069,-1.096,-1.054,-1.086]
const sole=v(),goal=v(),soleAngle=new Quaternion(),positiveX=v().set(1,0,0)
export function sweepAnkle(a,leg,k,l){
 const amount=l.flightTuck
 if(!amount)return
 const b=a.b,h=b?a.profile.foot:.614
 const exposure=clamp(l.airReach,-.221,1.172)
 const extension=exposure*(.17+.59*smoothstep(exposure,.306,.974))
 const fold=l.poseTuck||0
 const d=b?leg.userData.shank*.961*(1-.07*fold):.0528*(1-.214*fold)
 const axis=trim[b],ca=cos(axis),sa=sin(axis)
 const y=heelY[b]-.029*extension
 const z=heelZ[b]-.019*extension
 const x=k*heelX[b]+.02*l.crosswind
 const angle=axis+trail[b]-.808*extension-.196*l.airPitch
 // Interpolate at the plantar pad. Blending the mesh origins instead
 // would swing the digits through the belly as the ankle rotated.
 const shift=b?leg.userData.origin.y:-.125*leg.scale.y
 sole.set(0,shift,0).applyQuaternion(leg.quaternion).add(leg.position)
 goal.set(x*h,h*(ca*y+sa*z)+d*sin(angle),h*(ca*z-sa*y)+d*cos(angle))
 soleAngle.setFromAxisAngle(positiveX,-Math.PI/2-angle)
 if(b){
   goal.applyQuaternion(a.body.quaternion).add(a.body.position)
   soleAngle.premultiply(a.body.quaternion)
 }else goal.y+=.235
 leg.quaternion.slerp(soleAngle,amount)
 leg.position.copy(sole.lerp(goal,amount)).sub(tangent.set(0,shift,0).applyQuaternion(leg.quaternion))
}
const direction=new Quaternion(),arc=new Quaternion()
function sweepHock(pose,length,axis){
 const amount=pose.trailHock
 const grip=pose.wall||pose.ceiling
 if(!grip)pose.swingAxis=null
 if(!amount&&!grip)return
 end.subVectors(heel,pad).normalize()
 if(amount)end.lerp(axis,amount).normalize()
 // When the bill takes over on a wall, a planted toe can be directly
 // above the hip. The ankle orbits the foot through that singularity.
 if(grip){
   const prior=pose.swingAxis??(pose.swingAxis=v())
   const span=min(Math.PI,19.73*(pose.hockDt??.165))
   if(prior.lengthSq()>.9&&prior.dot(end)<cos(span)){
     direction.setFromUnitVectors(prior,end)
     arc.identity().rotateTowards(direction,span)
     end.copy(prior).applyQuaternion(arc)
   }
   prior.copy(end)
 }
 heel.copy(pad).addScaledVector(end,length)
}

// During a loaded sprint the hidden knee can pass under the centre of
// the palm. The two analytic bends meet there. Keep the hock on its
// rearward arc instead of crossing atan2's ±π seam for a single frame.
function bend(pose,back,rise,low,high){
 const length=sqrt(back*back+rise*rise)
 const aim=clamp(atan2(back,rise),low,high)
 const upright=smoothstep(rise/max(length,.000001),.019,.496)
 const angle=.685+upright*(aim-.685)
 const limit=17.24*(pose.hockDt??.1)
 const prior=Number.isFinite(pose.hockAngle)?pose.hockAngle:angle
 return pose.hockAngle=clamp(angle,prior-limit,prior+limit)
}

// The lower contour in the scan includes the entire leg and foot in a
// single skin. Keep the toes rigid and give the hock its own two frames.
// The existing neck frames occupy indices 8..12 in the shared skeleton.
export function legSkin(ids,weights,x,y,z,w,tail,wing){
 const right=x>=0,foot=right?3:4,side=right?0:1
 const inner=smoothstep(.126-abs(x),.008,.042)*smoothstep(.124-z,.011,.058)*smoothstep(abs(x),.008,.043)
 const amount=w*(1-(1-inner)*smoothstep(y,.062,.105))
 const pad=1-smoothstep(y,.021,.047)
 const calf=smoothstep(y,.038,.077)
 const shin=1-pad-calf*(1-pad)
 const back=max(0,min(1-amount,tail+wing))
 // No folds or tail lie on the exposed ankle. Above the ankle the bone
 // for the toes is free to carry a back feather during a deep crouch.
 if(y>.047){
   ids.push(0,15+side,13+side,tail>wing?5:right?6:7)
   weights.push(max(0,1-amount-back),amount*shin,amount*calf,back)
 }else{
   ids.push(0,foot,15+side,13+side)
   weights.push(1-amount,amount*pad,amount*shin,amount*calf*(1-pad))
 }
}

const stowed=v(),upright=v().set(0,1,0),resting=new Quaternion()
export function scanHock(leg,calf,shin,k,pose,inverse,shaft,cuff){
 const {tuck,hold,rest:fold,wall=0}=pose
 pad.set(0,.015-.14,0).multiply(leg.scale)
   .applyQuaternion(leg.quaternion).add(leg.position)
 const stretch=clamp(pad.z-.005,-.159,.162)
 const length=1-.214*tuck-.036*fold
 knee.set(k*.062+.43*(pad.x-k*macawStance),.206+.044*hold,-.018+stretch*.416)
 back.set(0,-.043,1)
 solve(knee,pad,back,.1199*length,.0528*length,heel)
 // The tarsometatarsus cannot fold under the sole. Limit the angle
 // in the support frame, then let the upper leg absorb the difference.
 up.set(0,1,0).applyQuaternion(inverse)
 back.set(0,0,1).applyQuaternion(inverse)
 end.subVectors(heel,pad)
 const angle=bend(pose,end.dot(back),end.dot(up),-.558,.771+.251*pose.setDown+.389*wall)
 const d=.0528*(1-.214*(pose.poseTuck??tuck)-.036*fold)
 end.copy(pad).addScaledVector(up,d*cos(angle)).addScaledVector(back,d*sin(angle))
 heel.lerp(end,(1-tuck)*(1-hold)*(1-.58*wall))
 sweepHock(pose,d,up.set(0,1,0).applyQuaternion(leg.quaternion))
 calf.position.copy(heel);shin.position.copy(heel)
 calf.quaternion.setFromUnitVectors(restCalf,end.subVectors(knee,heel).normalize())
 shin.quaternion.setFromUnitVectors(restAnkle,end.subVectors(pad,heel).normalize())
 calf.scale.set(1.082-.129*tuck,length,1.139-.206*tuck)
 shin.scale.setScalar(d/.0528)
 if(!shaft)return
 shaft.position.copy(heel);shaft.quaternion.copy(shin.quaternion);shaft.scale.copy(shin.scale)
 const carry=smoothstep(max(hold,pose.ceiling||0,wall),.022,.48)
 cuff.visible=carry>.002
 if(cuff.visible){
   cuff.position.copy(heel)
   cuff.quaternion.setFromUnitVectors(upright,end.subVectors(knee,heel).normalize())
   cuff.scale.set(.174+.856*carry,.76+.21*carry,.174+.856*carry)
   stowed.set(k*.062,.133,.003)
   calf.position.lerp(stowed,carry);shin.position.copy(calf.position)
   calf.quaternion.slerp(resting,carry);shin.quaternion.slerp(resting,carry)
 }
}

const inverse=new Quaternion(),vertical=v().set(0,1,0)
const local=v(),world=v()
export function splitHock(a,leg,k,pose,peck,squash){
 const {thigh,shaft,restRise,shank,origin}=leg.userData
 const {tuck,hold,rest:fold,extend,take,lift}=pose
 const body=a.body,f=a.profile.foot
 inverse.copy(leg.quaternion).invert()
 // Solve in the pad frame. The axes of the exposed tarsus and of the
 // feathered thigh remain free to turn independently of the digits.
 pad.copy(origin)
 knee.set(k*a.profile.legX*.796,-.131*f,-.041*f)
   .applyQuaternion(body.quaternion).add(body.position)
   .sub(leg.position).applyQuaternion(inverse)
 knee.x*=.831;knee.z=knee.z*.783-.026*f*(1-tuck)*(1-hold)
 knee.y+=f*(.051*lift+.031*fold)
 back.set(0,0,1)
 const length=1-.29*tuck-.204*fold-.089*squash-.166*hold-.041*lift-.11*peck
 const aLength=shank*.961*(1-.07*(pose.poseTuck??tuck))
 const bLength=restRise*1.131*length
 solve(knee,pad,back,bLength,aLength,heel)
 end.subVectors(heel,pad)
 const angle=bend(pose,end.z,end.y,-.598,.841+.211*pose.setDown)
 local.copy(pad).addScaledVector(up.set(0,cos(angle),sin(angle)),aLength)
 heel.lerp(local,(1-tuck)*(1-hold))
 sweepHock(pose,aLength,vertical)
 shaft.position.copy(pad)
 shaft.quaternion.setFromUnitVectors(vertical,end.subVectors(heel,pad).normalize())
 shaft.scale.y=aLength/shank
 thigh.quaternion.setFromUnitVectors(vertical,end.subVectors(knee,heel).normalize())
 thigh.scale.set(1+.074*take-.049*tuck,bLength/restRise,1.054-.081*tuck)
 thigh.position.copy(heel).sub(world.set(0,shank*.81,(restRise+.81*shank)*.036)
    .multiply(thigh.scale).applyQuaternion(thigh.quaternion))
}
