import {MathUtils,Vector3} from 'three'
const {max,sin,PI}=Math
const {damp,clamp,smoothstep:ease}=MathUtils
const scale=[1,.928,.868,.962,1.012,.854]
const number=(n,otherwise)=>Number.isFinite(n)?n:otherwise
const difference=(l,r)=>Number.isFinite(l)&&Number.isFinite(r)?clamp(.5*(l-r),-1,1):0

// Keep the mass and reaction terms in the animal's frame. The simulator
// moves the centre of mass; moving the shoulder girdle relative to that
// centre is what makes the impulse visible, even with a tracking camera.
export function thrustResponse(a,r,flight,fly,air,glide,dt){
 const f=r.flow
 const phase=a.clock/(2*PI)
 const cycle=phase-Math.floor(phase)
 const contact=(fly?1:air)*(1-.839*r.surf)*(1-.762*r.arrival)
 const driving=contact*(1-glide)
 const pull=ease(cycle,.172,.403)*(1-ease(cycle,.453,.679))
 const spring=.429+.563*max(0,sin((cycle-.656)*2.21*PI))
 const load=number(flight?.strokeForce,driving*pull)
 const torque=number(flight?.recoil,driving*clamp(1.37*pull-.541*spring,-.63,1))
 const beat=f.force=clamp(load,0,1.55)*contact
 const recoil=f.recoil=clamp(torque,-1,1)*contact
 const k=scale[a.b]
 const pace=clamp(dt,.0001,.05)
 // Pressure rises before the forearm crosses the horizontal. Carry
 // the sternum up and forward, then let it sink beneath the recovering
 // hands. Inertial reversal already comes damped from wingPulse.
 r.bodyShift=k*(.0338*recoil+.0116*beat-.006*driving)
 r.bodyPitch=k*(.103*recoil+.036*beat-.011*driving)
 r.bodyLead=k*(.024*recoil+.009*beat-.004*driving)
 const filter=1+2*air
 f.headWind=damp(f.headWind||0,clamp(number(flight?.windHead,0)/4.3,-1,1),filter*4,pace)
 f.drift=damp(f.drift||0,clamp(number(flight?.windCross,0)/4.3,-1,1),filter*4,pace)
 f.upflow=damp(f.upflow||0,clamp(number(flight?.upflow,0)/4.3,-1,1),filter*5,pace)
 r.bodyPitch+=air*(.033*f.headWind-.028*f.upflow)
 r.bodyShift+=air*.007*f.upflow
 // The flight solver supplies the actual bank. The breast twists
 // slightly relative to the hips while only one hand is taking load.
 // Carry the same differential back to the tail with a slower response.
 const available=air*(1-.83*r.arrival)*(1-.68*r.surf)
 const lift=difference(flight?.leftLoad,flight?.rightLoad)
 const drag=difference(flight?.leftDrag,flight?.rightDrag)
 f.asymmetry=damp(f.asymmetry||0,available*lift,31*f.speed,pace)
 f.yawLoad=damp(f.yawLoad||0,available*drag,21*f.speed,pace)
 r.bodyRoll=air*(.032*f.drift+.013*f.slip*recoil-.059*f.asymmetry+.026*f.yawLoad)
 r.translate-=r.bodyLead
}

const n=new Vector3(),p=new Vector3(),x=new Vector3(1,0,0)
// Crown drop and reach, as fractions of standing height. The long
// macaw neck straightens in the slipstream. The shorter species carry
// a more upright forehead. Translation preserves the rigid skull.
const reach=[.054,.034,.027,.039,.037],drop=[.058,.076,.057,.068,.092]
// Dissociate the eyes from the pectoral impulse. Counter-flex at the
// base of the neck around the thoracic pivot, then take up the small
// remaining translation in the S-curve of the cervical bones.
export function headBrace(a){
 const {r,air,tilt}=a.pose
 a.pose.streamline=0
 if(air<.001)return
 const spec=a.profile,h=spec?.foot||.614
 const pivot=spec?-.53*h:.235
 const head=a.head.position
 n.set(head.x,head.y-pivot,head.z-(spec?.center||0))
 p.copy(n).applyAxisAngle(x,-r.bodyPitch).sub(n)
 head.addScaledVector(p,.723)
 n.set(0,h*r.bodyShift,-h*r.bodyLead).applyAxisAngle(x,-tilt)
 head.addScaledVector(n,-.727*air)
 const w=a.pose.m?.wings?.[0]
 if(!w||a.b>4||!Number.isInteger(a.b))return
 const unloaded=1-ease(a.pose.flare||0,.042,.818)
 const extend=ease(air,.09,.92)*unloaded*(.424+.576*ease(w.speed||0,.18,.961))
 a.pose.streamline=extend
 // Work against the path, independently of the upward rotation of the
 // chest under load. A fixed local offset would dip the bill in a dive.
 const angle=(a.pose.attitude||0)*.64-tilt
 // On a shallow descent the shoulder rises behind the skull. The
 // macaw opens the S-bend a little further, while a steep dive keeps
 // the skull on the axis of the accelerating torso.
 const brace=a.b===0?.016*ease(-tilt,.861,.948)*(1-ease(-tilt,.991,1.219)):0
 n.set(0,brace-drop[a.b],-reach[a.b]).applyAxisAngle(x,angle)
 head.addScaledVector(n,h*extend)
}
