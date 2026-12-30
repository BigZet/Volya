import * as T from 'three'
import {stroke} from './stroke'
import {attachSheet,marker,follow,sheetJoints,drape} from './wingFold'
import {hinge} from './hinges'
import {marginalFlow,pressureFront,ventralAngle} from './covertFlow'
import {lockState,webContact} from './webContact'
import {section,slipstream} from './vaneAir'
import {scapulaWeights,shoulderTract,coverShoulder} from './scapulars'
import {resilient,outerVane} from './upstroke'
const {cos,sin,abs}=Math
const {lerp:mix,smoothstep:ease,clamp}=T.MathUtils
const v=()=>new T.Vector3(),quat=()=>new T.Quaternion()
const x=v(),y=v(),z=v(),tmp=v(),point=v()
const matrix=new T.Matrix4(),euler=new T.Euler()
const cross=quat(),air=quat(),rotation=quat()
const startNormal=v(),endNormal=v(),direction=v(),ray=v(),normal=v()
const gap=v(),transverse=v()
const joints=[0,.228,.416,.634]
const thumb=4,start=5
const furl=[.283,.589,.79,.991,.948,.679,.318,.08]
const arch=[.319,.491,.661,.823,.755,.612,.396,.175]
const offset=[-.151,-.061,.012,.074,.127,.121,.078,.039]
function arc(q,pitch,sweep,rise,k){
 return q.setFromEuler(euler.set(pitch,-k*sweep,k*rise,'YZX'))
}
function weights(p){
 // A cubic partition of unity distributes the bending term over both
 // sides of the elbow and wrist. A narrow, independent smoothstep at
 // each joint lets the surface reverse when the wrist comes inboard.
 const d=abs(p.x)
 const i=d<joints[1]?0:d<joints[2]?1:2
 const u=clamp((d-joints[i])/(joints[i+1]-joints[i]),0,1),v=1-u
 const w=[0,0,0,0]
 w[Math.max(i-1,0)]+=v**3/6
 w[i]+=(4-6*u*u+3*u*u*u)/6
 w[i+1]+=(4-6*v*v+3*v*v*v)/6
 w[Math.min(i+2,3)]+=u**3/6
 return w
}
function basis(q,d,normal){
 x.copy(d).normalize()
 z.crossVectors(x,normal).normalize()
 y.crossVectors(z,x)
 return q.setFromRotationMatrix(matrix.makeBasis(x,y,z))
}
// Carry the feather bed between the elbow and the hand. It stretches
// over both joints instead of doubling back through the ulna. During
// the last part of the fold the lattice rolls around the ribcage.
function mantles(arm,covert,k,fold,recovery){
 const soften=ease(fold+.298*recovery,.011,.323)
 for(let i=0;i<4;i++){
   const bone=covert[i],source=arm[i]
   bone.position.copy(source.position)
   if(soften>.001&&(i===1||i===2)){
     point.copy(arm[3].position).multiplyScalar(joints[i]/joints[3])
     bone.position.lerp(point,.683*soften)
   }
 }
 for(let i=0;i<4;i++){
   const bone=covert[i],source=arm[i]
   direction.set(1,0,0).applyQuaternion(source.quaternion)
   if(soften>.001){
     const prev=covert[Math.max(i-1,0)].position
     const next=covert[Math.min(i+1,3)].position
     point.subVectors(next,prev).normalize().multiplyScalar(k)
     direction.lerp(point,.72*soften)
   }
   normal.set(0,1,0).applyQuaternion(source.quaternion)
   basis(bone.quaternion,direction,normal)
 }
}

export function plumeWeights(geo,vane,quills,k){
 const surface=start+2*quills.length
 const over=quills.coat.concat(quills.lining)
 const pos=geo.attributes.position,index=[],skin=[]
 for(let i=0;i<pos.count;i++){
   const j=vane[i*4+3],t=vane[i*4+2]
   if(j>=0&&j<quills.length){
    // Rigid basal shafts, flexible outer thirds. No vertex on a
    // primary can be pulled away by a neighbouring flight feather.
    const tip=quills[j].pin?ease(t,.252,.838):ease(t,.327,.923)
    const free=quills[j].pin?ease(t,.612,1):0
    index.push(start+j,start+quills.length+j,quills[j].pin?surface+4+j:0,0)
    skin.push(1-tip,tip-free,free,0)
   }else if(j>=28){
    scapulaWeights(index,skin,tmp.fromBufferAttribute(pos,i),surface+4+8+over.length+35,k)
   }else if(j>=25){
    index.push(thumb,0,0,0)
    skin.push(1,0,0,0)
   }else{
    attachSheet(index,skin,tmp.fromBufferAttribute(pos,i),surface+4+8+over.length)
   }
 }
 // Bind each free covert to its own shaft. The contiguous base
 // underneath still uses the four span guides at every detail level.
 let pivot=surface+4+8
 for(const q of over){
   for(let j=q.first*4;j<(q.first+q.count)*4;j+=4){
     index[j]=pivot;skin[j]=1
     index[j+1]=index[j+2]=index[j+3]=0
     skin[j+1]=skin[j+2]=skin[j+3]=0
   }
   pivot++
 }
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skin,4))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
}

function attached(bone,root,amount,arm,side){
 let total=0
 bone.position.set(0,0,0)
 for(let i=0;i<4;i++){
   const w=amount[i]
   if(w<.00001)continue
   const frame=arm[i]
   tmp.copy(root);tmp.x-=side*joints[i]
   tmp.applyQuaternion(frame.quaternion).add(frame.position)
   bone.position.addScaledVector(tmp,w)
   total+=w
   if(total===w)bone.quaternion.copy(frame.quaternion)
   else bone.quaternion.slerp(frame.quaternion,w/total)
 }
}

const sensor={position:v(),quaternion:quat()}
// A spanwise pressure wave lifts the trailing edge of the greater
// coverts first. Median coverts follow with a shorter, stiffer stroke.
// Sample the patagium at two points, preserving the length of the
// small feather even above the moving crease of the elbow.
function wingCoat(coat,bed,c,w,k,front){
 const f=w.flow,dt=f?.dt||0
 const open=(1-c.fold)**2
 const speed=f?.omega||60
 const stall=(f?.stall||0)*c.underLoad
 const gust=(f?.upflow||0)*.417+(f?.drift||0)*k*.134
 const blow=clamp(.042*c.charge+.075*stall+.031*c.buffet+
  .034*c.recovery*c.drive+.031*c.hingePull+.027*gust,0,.129)
 const hingeRate=1+.193*c.strain
 for(const q of coat){
   const b=q.bone
   follow(b,q.base,bed)
   follow(sensor,q.free,bed)
   ray.copy(q.tangent).applyQuaternion(b.quaternion)
   direction.subVectors(sensor.position,b.position)
   if(direction.lengthSq()>.0001){
     direction.normalize().lerp(ray,.194).normalize()
     b.quaternion.premultiply(rotation.setFromUnitVectors(ray,direction))
   }
   const turn=.048*q.x*c.ballast-.018*c.wristRate
   const ripple=c.airWake*(.021+.016*sin(c.pulseA-3.624*q.x)+.013*sin(c.pulseB-8.611*q.x+q.rate*13.39))
   const target=q.below?ventralAngle(front,q.x):
     open*clamp(blow+turn+.016*c.fluting+ripple,.001,.183)
   const loaded=hinge(q,target*q.flex,speed*q.rate*hingeRate,.573+.073*q.x,dt,c.fold>.819)
   b.quaternion.multiply(rotation.setFromAxisAngle(q.axis,q.below?-loaded:loaded))
   const flutter=clamp(.019*q.velocity/speed,-.023,.023)+.086*loaded*k
   b.quaternion.multiply(rotation.setFromAxisAngle(q.tangent,flutter))
 }
}

export function featherRig(wing,k,quills,span=1){
 const bones=[],offsets=[],control={},wake={}
 const joint=p=>{
  const bone=new T.Bone()
  bone.position.copy(p)
  wing.add(bone);bones.push(bone)
  offsets.push(new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z))
  return bone
 }
 const arm=joints.map(d=>joint(v().set(k*d,0,0)))
 const thumbPoint=v().set(k*.41,.049,-.051)
 const alula=joint(thumbPoint),thumbMass=marker(thumbPoint)
 const data=quills.map(({root,end,hinge},i)=>({
   root,hinge,base:joint(root),mid:v(),end,src:basis(quat(),tmp.subVectors(end,root),point.set(0,1,0)).invert(),
   tangent:tmp.subVectors(end,root).normalize().clone(),
   seat:marker(root),mass:weights(root),hand:1-ease(i,3,13),radius:1-ease(i,1,12),spread:(i-8)/12,
   u:i/(quills.length-1)
 }))
 data.forEach(item=>{item.tip=joint(item.hinge)})
 const covert=joints.map(d=>joint(v().set(k*d,0,0)))
 for(let i=0;i<data.length;i++){
   const q=data[i]
   q.axis=v().crossVectors(q.tangent,tmp.set(0,1,0)).normalize()
   q.normal=v().crossVectors(q.axis,q.tangent).normalize()
   section(q,i)
   if(quills[i].lips)lockState(q,quills[i])
   if(i<8){
     q.pin=quills[i].pin
     q.finger=joint(q.pin)
   }
 }
 const small=({root,end,x,row},i)=>{
   const tangent=v().subVectors(end,root).normalize()
   const axis=v().crossVectors(tangent,tmp.set(0,1,0)).normalize()
   return {bone:joint(root),root,end,x,tangent,axis,base:marker(root),free:marker(end),
     below:row===0,
     flex:(row===2?.987:row===0?.978:.621)*(.876+.124*cos(i*4.793)),
     rate:(row===2?.891:1.291)*(.913+.17*x+.044*sin(i*3.771))}
 }
 const coat=quills.coat.map(small),lining=quills.lining.map(small)
 const coverts=coat.concat(lining)
 const {bed,lane,thumb:stowed}=sheetJoints(k,quills.species,span,joint,weights,quills.dorsal)
 const leader=quills[0].root.distanceTo(quills[0].end)
 for(let i=0;i<data.length;i++)data[i].stack=lane(quills[i],i,leader)
 const tract=shoulderTract(k,quills.species,span,joint,quills.dorsal)
 const thumbSpring=marginalFlow()
 const skeleton=new T.Skeleton(bones,offsets)
 wing.bind(skeleton,new T.Matrix4())
 function update(phase,open,lift,pitch,bank,glide,flare,pose){
  const c=stroke(control,phase,open,lift,glide,flare,bank,k,pose)
  pose.stroke=c
  phase+=pose.lag||0
  const folded=c.fold
  const f2=folded*folded
  const basePitch=mix(c.pitch,.641,folded)
  const tipPitch=mix(c.pitch-.084-.216*c.recovery-c.wash+.086*glide*lift,.441,folded)
  // Arm, ulna and hand are a fixed-length chain. All rotations below
  // are absolute in the shoulder frame. The elbow leads the carpus.
  arc(arm[0].quaternion,basePitch,c.armYaw,c.upper,k)
  arc(arm[1].quaternion,mix(basePitch,tipPitch,.41),c.foreYaw,c.ulna,k)
  arc(arm[2].quaternion,tipPitch,c.handYaw,c.hand,k)
  arc(arm[3].quaternion,tipPitch-.071,c.handYaw+.067*c.recovery,c.hand+c.flex*.384,k)
  for(let i=1;i<4;i++){
   arm[i].position.set(k*(joints[i]-joints[i-1]),0,0).applyQuaternion(arm[i-1].quaternion).add(arm[i-1].position)
  }
  // Smooth the patagium across the elbow. This distributes the change
  // of direction over both sides of the joint, leaving the bone
  // endpoints and hence the actual span unchanged.
  cross.copy(arm[1].quaternion)
  arm[1].quaternion.slerp(arm[0].quaternion,.438)
  arm[2].quaternion.slerp(cross,.191)
  arm[0].quaternion.slerp(cross,.171)
  const wrap=c.wrap=folded*(.827+.173*folded)
  mantles(arm,covert,k,folded,c.recovery)
  drape(bed,covert,k,wrap,attached)
  // Locate the thumb after the wrist and the outermost rachis.
  // Between extension and rest the two turn through the same arc.
  for(let i=0;i<data.length;i++){
    const q=data[i],u=q.u,sign=q.spread,hand=q.hand
    const base=q.base,tip=q.tip
    attached(base,q.root,q.mass,covert,k)
    const q0=arm[0].quaternion,q1=arm[1].quaternion
    air.copy(q0).slerp(q1,.615)
    const blend=.941*(1-ease(i,3,13))
    air.slerp(arm[2].quaternion,blend)
    base.quaternion.slerp(air,.82)
    const spread=sign*c.fan-(.6-u)*.079*c.recovery-.199*c.recovery*(1-hand)*u
    const rake=(.18*c.recovery+.087*c.tuck+c.fluting)*hand+(offset[i]||0)*c.slots
    const lever=.041*sign-.014*c.wheel+.089*(furl[i]||0)*c.slots
    const roll=.053*sign+.117*c.recovery*hand
    const drift=.031*c.drive*sin(phase-.297+.153*i)
    base.quaternion.multiply(arc(cross,roll,rake+spread,lever+drift,k))
    if(wrap>0){
      const last=q.stack
      // Centre and outer shafts swing home along a shallow arc. The
      // wrist always arrives before the free ends follow it inwards.
      const bend=wrap*(1-wrap)
      const close=wrap-bend*(.092+.321*hand)
      base.position.lerp(last.p,wrap)
      // Fold the follicle with the skin. A free interpolation of the
      // bone's position can carry the cut end right through the turning
      // wrist. Let the root slide tangentially under its own coverts.
      follow(sensor,q.seat,bed)
      const seating=ease(wrap,0,.108)*(1-ease(wrap,.819,.976))
      startNormal.set(0,1,0).applyQuaternion(sensor.quaternion)
      const height=tmp.subVectors(base.position,sensor.position).dot(startNormal)
      base.position.addScaledVector(startNormal,-seating*Math.max(0,height+.006))
      base.position.lerp(sensor.position,.24*seating)
      direction.copy(q.tangent).applyQuaternion(base.quaternion)
      ray.copy(q.tangent).applyQuaternion(last.base)
      direction.lerp(ray,close)
      direction.x+=k*bend*(.211+.27*hand)
      startNormal.set(0,1,0).applyQuaternion(base.quaternion)
      endNormal.set(0,1,0).applyQuaternion(last.base)
      normal.lerpVectors(startNormal,endNormal,close);normal.y+=bend*1.379
      basis(base.quaternion,direction,normal).multiply(q.src)
    }
    // The short secondaries stack against the flank instead of
    // passing through the tail during a hard turn.
    if(i>11){
      ray.subVectors(q.end,q.root).applyQuaternion(base.quaternion)
      const reach=(ray.x+base.position.x)*k
      if(reach<.013){
        const len=ray.length()
        direction.copy(ray);direction.x=0;direction.normalize()
        const side=mix(.013,reach,ease(reach,-.023,.013))
        const f=clamp((side-k*base.position.x)/len,-.942,.942)
        direction.multiplyScalar(Math.sqrt(1-f*f));direction.x=k*f
        base.quaternion.premultiply(rotation.setFromUnitVectors(ray.normalize(),direction))
      }
    }
    q.mid.subVectors(q.end,q.root).multiplyScalar(.743).applyQuaternion(base.quaternion).add(base.position)
  }
  slipstream(wake,data,c,pose,k)
  pressureFront(thumbSpring,c,pose)
  wingCoat(coverts,bed,c,pose,k,thumbSpring)
  // The broad vane of each remex overlaps its neighbour. As the fan
  // narrows it turns around its own shaft to follow the local surface;
  // otherwise individual vanes can become edge-on and open large gaps.
  for(let i=0;i<data.length;i++){
    const q=data[i],sign=q.spread,hand=q.hand
    const base=q.base,tip=q.tip
    ray.copy(q.tangent).applyQuaternion(base.quaternion)
    normal.set(0,1,0).applyQuaternion(base.quaternion)
    transverse.crossVectors(ray,normal).normalize()
    normal.crossVectors(transverse,ray)
    const next=data[Math.min(i+1,data.length-1)].mid
    const last=data[Math.max(i-1,0)].mid
    gap.subVectors(next,last).multiplyScalar(k)
    const up=gap.dot(normal),across=gap.dot(transverse)
    // In a closed fan the projected distance between two shafts
    // approaches zero. Their webs still have a finite breadth, so
    // oppose a roll onto the underside with that remaining support.
    const pack=ease(folded,.126,.754)
    const swivel=Math.atan2(-up,Math.max(.011,across)+.094*pack/span)
    const agency=ease(gap.lengthSq(),.00021,.0024)*(1-ease(folded,.723,.963))
    // The short inner secondaries tuck under the shoulder. The
    // neighbour vector here changes sides during a tight fold. Leave
    // those vanes close to the skin instead of snapping edge-on.
    const tuck=1-.833*ease(i,12,20)*ease(folded,.146,.619)
    const follow=(.241+.528*ease(folded,.028,.277)+.132*c.recovery)*agency*tuck
    const slit=(.021+.317*hand+.081*Math.sin(i*.579))*c.vent*hand
    const blade=slit*(.869+.131*Math.sin(i*.994+phase))
    base.quaternion.premultiply(rotation.setFromAxisAngle(ray,swivel*follow+k*(blade+(.29*q.radius-.197)*(1-c.vent)*c.slots*hand)))
    const ripple=.021*c.drive*sin(phase*3+.816*i)+.0074*c.flutter
    const buffeting=c.buffet*(.013+.018*q.radius)*sin(phase*4.143-.792*i)
    const slot=(furl[i]||0)*c.slots
    const spring=resilient(q,c.flex*(.182+.816*q.radius)+ripple+buffeting+.174*slot+q.bend,pose,open)
    const rakeTip=.048*c.recovery*hand-.071*sign*c.fan+.084*c.tension*hand-q.drift
    const twistTip=.045*hand*c.swing*c.drive+.098*c.recovery*hand-.56*c.wash*q.radius+blade*.312+q.twist
    tip.position.subVectors(q.hinge,q.root).applyQuaternion(base.quaternion).add(base.position)
    // Resolve bend, streamwise sweep and torsion in the individual
    // shaft frame. The oblique secondaries do not bend around the
    // same model axis as the almost transverse first primary.
    const give=1-wrap
    q.curve=give*spring
    q.rate=give*q.velocity
    tip.quaternion.copy(base.quaternion)
      .multiply(rotation.setFromAxisAngle(q.normal,-k*give*rakeTip))
      .multiply(rotation.setFromAxisAngle(q.axis,give*spring))
      .multiply(rotation.setFromAxisAngle(q.tangent,k*give*twistTip))
    if(wrap)tip.quaternion.multiply(rotation.identity().slerp(q.stack.hinge,wrap))
    if(q.finger){
       const distal=outerVane(q,arch[i],c,spring,pose)
       const torsion=clamp(q.terminal.velocity/q.omega,-.278,.278)
       const slot=(offset[i]||0)*c.slots
       const spiral=.117*c.wristRate-.069*c.strain+.31*torsion+.091*blade+.417*q.twist
       q.rate+=give*.316*q.terminal.velocity
       q.curve+=give*.419*distal
       q.finger.position.subVectors(q.pin,q.hinge).applyQuaternion(tip.quaternion).add(tip.position)
       q.finger.quaternion.copy(tip.quaternion)
         .multiply(rotation.setFromAxisAngle(q.axis,give*distal))
         .multiply(rotation.setFromAxisAngle(q.normal,-k*give*slot*.589))
         .multiply(rotation.setFromAxisAngle(q.tangent,k*give*spiral))
       if(wrap)q.finger.quaternion.multiply(rotation.identity().slerp(q.stack.finger,wrap))
    }
  }
  webContact(data,c,k)
  follow(alula,thumbMass,bed)
  const peel=clamp(thumbSpring.peel.angle,0,1),reach=clamp(thumbSpring.reach.angle,0,1)
  const slide=ease(wrap,.024,.314),rest=ease(wrap,.659,.989)
  alula.quaternion.slerp(covert[2].quaternion,.867*(1-wrap))
  if(slide>0){
    // Slide over the outer primary as the carpus disappears under
    // the mantle. Slerping directly to a resting thumb would sweep
    // it under the chest at the steepest angle of the elbow.
    const lead=data[0].base
    ray.copy(data[0].tangent).applyQuaternion(lead.quaternion)
    normal.set(0,1,0).applyQuaternion(lead.quaternion)
    // As the wrist turns toward the breast, park the quills between
    // the carpal coverts. The free ends stay over the outer primary.
    const tuck=ease(wrap,.076,.42)
    tmp.copy(lead.position).addScaledVector(ray,-.057+.058*tuck).addScaledVector(normal,.008-.024*tuck)
    tmp.z-=.007*(1-tuck)
    alula.position.lerp(tmp,slide).lerp(stowed.position,rest)
    alula.quaternion.slerp(lead.quaternion,slide).slerp(stowed.quaternion,rest)
  }
  alula.quaternion.multiply(arc(cross,-.119*peel,-.203*reach,.173*peel+.038*reach,k))
 }
 function mantle(offset,rotation,pose,trim){coverShoulder(tract,bed,control.wrap,offset,rotation,pose,trim)}
 return {update,skeleton,arm,covert,data,coat,lining,thumbSpring,bed,tract,mantle}
}
