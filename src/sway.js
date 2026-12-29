import {MathUtils,Euler,Quaternion,Matrix4,Vector3} from 'three'
const {abs,cos,sin,hypot,tan,atan,atan2,max,min}=Math
const {damp,clamp,smoothstep:ease}=MathUtils
const axes=new Euler(),local=new Quaternion()

// Ground contacts must be cached in the coordinates of the support.
// A vehicle accelerating and turning at the same time is still at rest
// relative to both feet.
export function footing(a,gait,source){
 const obj=a.obj
 if(!obj)return false
 const p=source&&Number.isFinite(source.x)&&Number.isFinite(source.z)?source:null
 const angle=p?.yaw||0
 const c=cos(angle),s=sin(angle),dx=obj.position.x-(p?.x||0),dz=obj.position.z-(p?.z||0)
 gait.x=c*dx-s*dz
 gait.z=c*dz+s*dx
 gait.heading=obj.rotation.y-angle
 const id=p?.id??(p?true:null)
 const changed=id!==gait.support
 gait.support=id
 return changed
}

// A sudden change of support velocity first loads the outer foot,
// then the trunk catches up. The head and the opposite wing correct
// the roll at different rates. A rider has its own wider stance.
export function brace(a,m,flight,dt){
 const h=a.tricks
 const p=a.inAir||h.hop||h.ceiling>.01||flight?.climb?null:flight?.platform
 const s=a.sway??(a.sway={side:0,run:0,lean:0,fore:0,load:0,angle:new Quaternion()})
 const active=flight&&!h.hop&&h.ceiling<.01&&!flight.climb
 const eta=flight?.landingTime??2
 const landing=a.inAir?1-ease(eta,.041,.207):1
 const elapsed=(a.footCycle?.aloft||0)+dt
 const leave=a.inAir&&landing<.1&&a.transfer?.push>.1?1-ease(elapsed,.009,.112):0
 let rail=(leave&&s.restRail)||active&&flight.supportRadius>0&&(flight.perch||a.inAir)
 const phase=a.footCycle?.rail?a.footCycle:undefined
 let axis=rail?(leave?(s.restAxis||0)*leave:(phase?.axis??flight.rodYaw??0)*landing):0
 let slope=rail?clamp(leave?(s.restGrade||0)*leave:(phase?.grade??flight.grade??0)*landing,-.824,.824):0
 if(rail&&!leave&&a.inAir&&landing>0&&!phase){
   // The gaze usually reaches the selected side before the shoulders.
   // Start turning the pads in that direction while still well clear.
   const az=flight.rodYaw||0
   const other=ease(-cos(az-(flight.look||0)),.019,.328)*ease(eta,.076,.138)
   axis-=Math.sign(az)*Math.PI*other*landing
   slope*=1-2*other
 }
 let aim=active?landing:0
 let roll=s.roll=clamp(p?.roll??aim*(flight?.groundRoll||0),-.659,.659)
 let pitch=s.pitch=clamp(p?.pitch??atan(tan(aim*(flight?.groundPitch||0))*cos(roll)),-.659,.659)
 // On a go-around the old rail is no longer available from the physics
 // step. Keep its world orientation for the first part of the recovery
 // stroke while the torso is already turning to the new heading.
 const heading=a.obj?.rotation?.y||0
 if(!a.inAir||!active||m.surf>.055||eta<.051)s.retreat=null
 else if(s.tracking&&eta-s.eta>max(.028,dt*1.14)&&!s.retreat){
   const rebound=s.eta<max(.041,dt*1.6)&&flight.push>.47
   s.retreat={age:rebound?-dt:0,heading:s.heading,axis:s.axis,grade:s.grade,aim:s.aim,rebound}
 }
 // The same rod has two equivalent axis directions. During the turn
 // into a short oblique landing the nearer one can swap sides. Roll
 // the ankles over gradually, leaving the last 28 ms for a firm plant.
 if(s.tracking&&a.inAir&&rail&&eta>.028&&eta<.24&&!s.retreat){
   const span=max(dt,eta-.028)
   const spin=s.heading-heading
   const prior=s.axis+atan2(sin(spin),cos(spin))
   const yawRate=max(10.61,1.314*abs(axis-prior)/span)
   const bankRate=max(7.716,1.28*abs(slope-s.grade)/span)
   axis=prior+clamp(axis-prior,-dt*yawRate,dt*yawRate)
   slope=s.grade+clamp(slope-s.grade,-dt*bankRate,dt*bankRate)
 }
 s.tracking=!!(a.inAir&&active&&rail&&eta<.242&&m.surf<.055)
 s.eta=eta
 const retreat=s.retreat
 if(retreat){
   retreat.age+=dt
   const retain=retreat.retain=(1-ease(retreat.age,0,.148))*(1-ease(landing,.11,1))
   if(retain>0){
     const delta=retreat.heading-heading
     const yaw=atan2(sin(delta),cos(delta))
     axis+=(retreat.axis+clamp(yaw,-.721,.721)-axis)*retain
     slope+=(retreat.grade-slope)*retain
     aim+=(retreat.aim-aim)*retain
     rail=true
   }else s.retreat=null
 }
 s.axis=axis;s.grade=slope;s.aim=aim;s.heading=heading
 s.right=cos(axis);s.forward=sin(axis)
 // Let the feet trail their last contact direction during the first
 // stroke. A turn away from a diagonal branch must not snap both
 // wrists to the horizontal in the frame that clears the support.
 if(leave&&!rail){
   pitch=s.pitch=(s.restPitch||0)*leave
   roll=s.roll=(s.restRoll||0)*leave
 }else if(!a.inAir){
   s.restRail=!!rail;s.restAxis=axis;s.restGrade=slope
   s.restRoll=roll;s.restPitch=pitch
 }
 if(rail){
   // The support is a tangent line. A turned foot and its opposite must
   // share this line, even when the head is looking along the branch.
   s.angle.setFromEuler(axes.set(0,axis,slope,'YXZ'))
   s.gradeX=tan(slope)*s.right
   s.gradeZ=-tan(slope)*s.forward
   roll=s.roll=atan(s.gradeX);pitch=s.pitch=atan(-s.gradeZ*cos(roll))
 }else{
   s.angle.setFromEuler(axes.set(pitch,0,roll,'ZXY'))
   s.gradeX=tan(roll)
   s.gradeZ=-tan(pitch)/cos(roll)
 }
 s.flat=abs(roll)+abs(pitch)+abs(axis)<.00001
 s.lip=active&&!rail?flight.lip??.35:.35
 s.lipYaw=active&&!rail?flight.lipYaw||0:0
 for(const leg of m.legs){
  leg.plane=!!active&&!rail&&!a.inAir&&!leg.hold&&!m.cling?.weight
 }
 const side=clamp(p?.lateral||0,-1,1)
 const forward=clamp(p?.forward||0,-1,1)
 const shock=clamp(p?.compression||0,0,1)
 s.side=damp(s.side,side,21,dt)
 s.run=damp(s.run,forward,21,dt)
 s.lean=damp(s.lean,s.side+.94*roll,11,dt)
 s.fore=damp(s.fore,s.run-.91*pitch,11,dt)
 s.load=damp(s.load,shock,s.load<shock?31:12,dt)
 const force=(p?1:(!s.flat?.674*aim:0))*(1-.633*h.board)
 if(!force){s.tilt=0;return}
 const response=force*(1-.86*m.doze)
 const dx=s.lean*response,dz=s.fore*response
 const lean=(s.side-s.lean)*response
 const strike=response*s.load
 const tip=min(1,hypot(dx,dz))
 const wing=clamp(.243*strike+.684*ease(tip,.102,.794)+.29*abs(lean),0,.87)
 s.tilt=-.196*dz-.077*strike+.297*pitch
 m.rock+=.088*lean-.209*dx+.277*roll
 m.pelvis-=.036*dx
 m.tilt+=.145*dx
 m.nod+=.113*dz+.046*strike
 m.transfer-=.271*dx
 m.crouch+=.046*strike+.028*tip
 m.rise-=.016*abs(lean)
 for(let i=0;i<2;i++){
   const k=i?1:-1,w=m.wings[i],leg=m.legs[i]
   const counter=-k*dx
   const spread=wing*(.84+.16*counter)
   if(!h.riding){w.skate=spread;w.bankDeck=counter}
   w.raise=max(w.raise,spread)
   w.puff+=.118*spread
   leg.take=clamp(leg.take+.39*k*lean,0,1)
 }
}

export function padHeight(a,x,z){
 const s=a.sway
 return !s||s.flat?0:s.gradeX*x+s.gradeZ*z
}

// Pin the centre of a pad in the contact frame. The scan uses uniform
// units, the smaller species use a separate scale on each local axis.
export function padAt(a,point,scale=null){
 const s=a.sway
 if(!s||s.flat)return point
 const sx=scale?.x||1,sy=scale?.y||1,sz=scale?.z||1
 const x=point.x*sx,z=point.z*sz
 const u=x*s.right+z*s.forward,v=z*s.right-x*s.forward
 point.x=u/sx;point.z=v/sz
 point.y+=(s.gradeX*u+s.gradeZ*v)/sy
 return point
}

// The smaller species use a separate rolled root for both legs,
// where the other skeletons use an independent world-facing ankle.
export function padAngle(a,q,rolled=0){
 const s=a.sway
 if(!s||s.flat)return
 if(!rolled)q.premultiply(s.angle)
 else{
   local.setFromEuler(axes.set(0,0,-rolled)).multiply(s.angle)
   local.multiply(yaw.setFromEuler(axes.set(0,0,rolled)))
   q.premultiply(local)
 }
}
const yaw=new Quaternion()

const bend=new Quaternion(),offset=new Matrix4(),counter=new Matrix4(),reverse=new Vector3()
// The four smaller birds have a different size correction along each
// axis of the trunk. Move that correction behind the rotation of the
// ankle or the wrist shears when the animal banks, lifting the thumb on
// a sloping support. In the foot frame the correction is Q⁻¹ D⁻¹ Q D.
export function circularFoot(mesh,size){
 const base=mesh.parent,leg=base.parent
 bend.multiplyQuaternions(leg.quaternion,base.quaternion)
 reverse.set(1/size.x,1/size.y,1/size.z)
 offset.makeRotationFromQuaternion(bend).scale(size)
 counter.makeRotationFromQuaternion(bend.invert()).scale(reverse)
 mesh.matrixAutoUpdate=false
 mesh.matrix.multiplyMatrices(counter,offset).scale(mesh.scale).setPosition(mesh.position)
 mesh.matrixWorldNeedsUpdate=true
}
