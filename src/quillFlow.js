import {MathUtils,Quaternion,Vector3,Vector4} from 'three'
const {abs,atan2,cos,exp,hypot,max,min,sin,sqrt}=Math
const {clamp}=MathUtils
const tempo=[1,1.176,1.291,1.069,1.028]
const channel=()=>({value:new Vector4(0,0,0,0),rate:new Vector4(0,0,0,0)})

// The vane bed, the air moving through it and the moving tips have different
// inertia. Integrate the damped oscillator in closed form so that a dropped
// frame cannot send the coat through the skin or amplify a nod.
function response(out,w,z,dt,reset){
 if(reset)return out.set(0,0,0,0)
 const r=w*z,k=w*sqrt(1-z*z),decay=exp(-r*dt)
 const c=decay*cos(k*dt),s=decay*sin(k*dt)/k
 return out.set(c+r*s,s,-w*w*s,c-r*s)
}

function follow({value:p,rate:v},a,x,y,z,w){
 const u=p.x-x,b=p.y-y,c=p.z-z,d=p.w-w
 p.set(x+a.x*u+a.y*v.x,y+a.x*b+a.y*v.y,z+a.x*c+a.y*v.z,w+a.x*d+a.y*v.w)
 v.set(a.z*u+a.w*v.x,a.z*b+a.w*v.y,a.z*c+a.w*v.z,a.z*d+a.w*v.w)
}

export function plumeState(b){
 const p=b.profile
 return {
  // Six vec4s are shared by rendering and both tapes. wind = phase, loft,
  // flight, wetness. movement/eddy = slow/fast air with shake/gust. crest
  // = head air and jolt; breast = breath, call, yaw, pitch; mantle = left
  // and right shoulder loads, head roll, foot contact.
  wind:{value:new Vector4(0,0,0,0)},movement:channel(),eddy:channel(),crest:channel(),breast:channel(),mantle:channel(),
  // Skin space has its origin at the foot in the scan and at the top
  // left of the species atlas for the other four birds.
  frame:{value:p?new Vector4(1/p.foot,1,-p.center/p.foot,1):new Vector4(1/.614,0,0,1.249)},
  supply:channel(),beat:0,tempo:tempo[b.b]||1,
  bed:new Vector4(),current:new Vector4(),quill:new Vector4(),
  previous:new Quaternion(),relative:new Quaternion(),inverse:new Quaternion(),
  flow:new Vector3(),omega:new Vector3()
 }
}

function shoulder(w){
 // Scapular feathers rise as the shoulder rolls backwards during recovery.
 // Read the two actual socket loads, including single-wing gestures.
 return w?.open>.047?clamp(.142*(w.recover||0)-.071*(w.press||0)+.054*(w.puff||0)+.043*(w.brush||0),-.116,.181):0
}

export function plumeStep(b,t,dt,care){
 const s=b.windFeathers,p=b.pose,{m,r,air,spread,call,preen,love,weather:q}=p
 const initial=s.time===undefined,reset=initial||dt>.24||t<s.time-.01||t-s.time>.36
 s.time=t
 const wet=clamp(max(care?.wet||0,q.wet),0,1)
 const rate=s.tempo*(1-.23*wet)
 const bed=response(s.bed,16.3*rate,.655+.199*wet,dt,reset)
 const current=response(s.current,25.9*rate,.716+.166*wet,dt,reset)
 const quill=response(s.quill,36.1*rate,.544+.281*wet,dt,reset)
 const speed=clamp(air*(.568+.211*(r.flow?.hold||0))+.255*spread+.162*max(r.push,r.braking),0,1.25)
 const gust=clamp(hypot(q.across,q.back,.91*q.rise)+.671*speed+.19*abs(q.ripple),0,1.44)

 // Weather arrives in heading coordinates. Sample the same field in the
 // torso's and skull's own frames. The crown can face into the wind while
 // the breast is still turned away from it.
 const body=s.relative.copy(b.trunk?.quaternion||b.body.quaternion).premultiply(b.root.quaternion)
 const flow=s.flow.set(q.across+.265*r.turn,q.rise-.431*air*r.vy,q.back+speed)
 flow.applyQuaternion(s.inverse.copy(body).invert())
 follow(s.eddy,current,flow.x,flow.y,flow.z,gust)
 flow.applyQuaternion(s.inverse.copy(b.head.quaternion).invert())

 // Local angular velocity uses the short quaternion arc. Head stabilization
 // should leave the crown quiet even on a large change of body pitch.
 const head=body.multiply(b.head.quaternion),rot=s.inverse.copy(s.previous).invert().multiply(head)
 const n=hypot(rot.x,rot.y,rot.z),spin=s.omega
 const gain=reset||n<1e-8||dt<1e-5?0:min(11.5,2*atan2(n,abs(rot.w))/dt)*(rot.w<0?-1:1)/n
 spin.set(rot.x,rot.y,rot.z).multiplyScalar(gain)
 s.previous.copy(head)
 const jolt=min(1,spin.length()*.193)
 const ruffle=.102*jolt+.077*(m.flick||0)+.052*(m.yawn||0)
 follow(s.crest,current,flow.x,flow.y,flow.z,ruffle)

 const load=clamp(.039+.423*q.ruffle+.207*m.puff+.093*m.nap+.057*m.helloWing+
    .074*love+.066*preen-.028*speed,0,.373)
 const inhale=sin(b.chest?.breath??((t+b.phase)*3.49))
 const breath=(.034+.016*(b.chest?.energy||0))*inhale
 const note=.159*call+.104*(m.coo||0)+.064*(m.yawn||0)
 const impact=.178*(r.pressure||0)+.056*min(1,abs(p.squash||0))+.07*r.windup
 follow(s.supply,bed,load,breath,note,speed)
 const supply=s.supply.value
 // Vertebrae turn the coat; the stored angular speed pushes each tip in
 // the opposite direction in proportion to its distance from the neck.
 follow(s.breast,quill,supply.y,supply.z,.289*spin.y,.289*spin.x)
 const bank=.082*r.turn
 follow(s.mantle,quill,shoulder(m.wings[0])-bank,shoulder(m.wings[1])+bank,.289*spin.z,impact)

 // Retain a delayed sample of the same three-dimensional flow. Soft,
 // sheltered and downstream vanes use different combinations of the two
 // samples, instead of an entire body panel responding on the same frame.
 const airNow=s.eddy.value
 follow(s.movement,quill,airNow.x,airNow.y,airNow.z,m.shiver+.52*(care?.shake||0))

 // Continuous phase, never wrapped. Both replays interpolate it linearly.
 // Wind changes phase speed, not phase itself, so a gust cannot hard-cut
 // from one crest to the next.
 if(initial)s.beat=2.327*b.phase
 s.beat+=(reset?min(.061,dt):dt)*rate*(3.25+6.23*max(0,s.eddy.value.w)+3.4*speed+2.21*abs(m.shiver))
 s.wind.value.set(s.beat,supply.x,clamp(supply.w,0,1.3),wet)
}
