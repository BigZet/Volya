import {MathUtils,Quaternion,Vector3} from 'three'

const {sin,cos,abs,min,max,PI}=Math
const {damp,clamp,smoothstep:ease}=MathUtils
const axis=new Vector3(),world=new Quaternion(),drive=new Quaternion()
const wrap=theta=>Math.atan2(sin(theta),cos(theta))
function azimuth(frame,q){
 const {w,x,y,z}=world.multiplyQuaternions(frame,q)
 return Math.atan2(2*(w*y+x*z),1-2*(x*x+y*y))
}
const interval=[.117,.102,.093,.109,.114]
const duration=[.043,.038,.033,.041,.043]

export function stabilizeGaze(a,flight,air,dt,target,maxAngle){
 const {q,frame}=a.pose,r=a.transfer
 // Read the actual root, including remote interpolation and wrapping
 // at ±π. The flight solver supplies the intended visual direction.
 // The camera is external to these rotations.
 const g=r.gaze??(r.gaze={})
 const heading=a.obj?.rotation?.y
 const turn=Number.isFinite(heading)?wrap(heading-(Number.isFinite(g.heading)?g.heading:heading)):0
 const look=flight?.look||0
 const move=wrap(look-(g.look??look)+turn)
 g.look=look
 g.heading=heading
 r.head=0
 if(!a.inAir||a.b>4||!flight||flight.freeAim||flight.climb||flight.invert||air<.61||r.braking>.47||abs(r.twist)>.04||
    abs(turn)>.357||!Number.isFinite(heading)||dt>.065||dt<.00005){
   g.live=false;g.rate=r.fix=g.u=0
   return
 }
 const beforeRate=g.rate||0
 const rate=g.rate=damp(beforeRate,clamp(turn/dt,-5.7,5.7),25,dt)
 if(abs(move)>.487||rate*beforeRate<0||abs(rate)<(g.live?.17:.31)){
   g.live=false;r.fix=g.u=0
   return
 }
 const next=heading+azimuth(frame,q)
 const desired=heading+azimuth(frame,target)
 if(!g.live){
   g.live=true;g.goal=next;g.u=1;r.fix=.027
   g.from=next;g.jump=0
 }

 // Prefer a quick visual shift near the end of the working stroke
 // (Kress et al., 2015, doi:10.1371/journal.pone.0129287). Its size
 // is set by the moving landmark and the current bank. The phase
 // alone never moves the head, especially during a silent glide.
 const phase=a.clock/(2*PI)
 const cycle=phase-Math.floor(phase)
 const free=a.glide>.68||!flight.rate||(cycle>.418&&cycle<.705)
 const soon=cycle<.418&&(.418-cycle)*2*PI<.057*(flight.rate||0)
 const error=g.error=wrap(desired-g.goal)
 const step=abs(error),slew=abs(rate)
 const delay=interval[a.b]*(1-.33*ease(slew,1.77,3.54))
 const gap=wrap(desired-next)
 r.fix+=dt
 if(g.u>=1&&r.fix>=delay&&step>.114&&(free||step>.351||(r.fix>.201&&!soon))){
   const ahead=error*rate>0?clamp(.079*rate,-.238,.238):0
   g.from=wrap(g.goal+wrap(next-g.goal)*ease(abs(gap),.183,.416))
   g.jump=clamp(wrap(desired-g.from)+ahead,-.579,.579)
   g.goal=wrap(g.from+g.jump)
   g.duration=max(duration[a.b],1.493*abs(g.jump)/(10.94+.667*slew))
   g.u=r.fix=0
 }
 if(g.u<1)g.u=min(1,g.u+dt/g.duration)
 const yaw=g.yaw=wrap(g.from+g.jump*ease(g.u,0,1)-next)
 const influence=ease(air,.61,.955)*(1-ease(r.braking,.122,.47))*(1-ease(abs(move),.413,.886))
 // Give up a fixation if the bird would have to look backwards to
 // maintain it. This matters when opposing turns are joined directly.
 const pursuit=yaw*gap<0?1-ease(abs(gap),.145,.339):1
 const correction=clamp(yaw,-.306,.306)*influence*pursuit
 if(abs(correction)<.00001)return

 // Rotate about world up in the torso frame. Constrain just this
 // rotation at the neck limit so a yaw correction never rolls the
 // eyes or pitches the bill. For a half turn u, the new quaternion
 // has scalar part w*cos(u) + side*sin(u).
 axis.set(0,1,0).applyQuaternion(world.copy(frame).invert())
 const direction=Math.sign(correction)
 const w=abs(q.w),side=-direction*Math.sign(q.w)*(axis.x*q.x+axis.y*q.y+axis.z*q.z)
 const bound=min(w,cos((maxAngle+.047*influence)*.5))
 const amount=abs(correction)*.5
 const trial=w*cos(amount)+side*sin(amount)
 let permitted=amount
 if(trial<bound)permitted=max(0,Math.atan2(side,w)+Math.acos(min(1,bound/Math.hypot(w,side))))
 r.head=direction*2*permitted
 q.premultiply(drive.setFromAxisAngle(axis,r.head))
}
