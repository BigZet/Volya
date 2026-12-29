import {Euler,Quaternion,Vector3,MathUtils} from 'three'
const {abs,sin,cos,min,max,PI,asin,atan2}=Math
const {damp,clamp,smoothstep:ease,lerp}=MathUtils
const band=(x,a,b,c,d)=>ease(x,a,b)*(1-ease(x,c,d))
const tap=(x,t,d)=>sin(PI*clamp((x-t)/d,0,1))**2
const v=()=>new Vector3()
const rotation=new Euler(),twist=new Quaternion(),to=v(),normal=v(),bite=v(),focus=v()

// Bill socket in skull lengths, then the path from the lesser to the
// median coverts, measured in the shoulder frame. The grey's shoulder
// sits farther forward; the white cockatoo's beak has less reach.
const reach=[
 [.068,-.291,.221,.079,.053,.249,.137,.098, .0,.009,.029],
 [-.046,-.236,.171,.153,.028,.213,.206,.081, .023,-.019,.028],
 [-.051,-.232,.189,.154,.064,.233,.218,.113, .029,-.032,.053],
 [-.05,-.206,.151,.176,-.032,.199,.215,.014, .024,-.043,.009],
 [-.012,-.153,.118,.165,.022,.159,.205,.048, .024,-.055,.019]
]
function fix(g,b){
 const [y,z,x0,y0,z0,x1,y1,z1,cx,cy,cz]=reach[b]
 const side=g.side,f=g.stroke
 focus.set(side*lerp(x0,x1,f),-lerp(y0,y1,f),lerp(z0,z1,f))
 normal.set(side*cx,cy,cz)
 to.subVectors(focus,normal).normalize()
 bite.set(0,y,z)
 const len=bite.length()
 bite.multiplyScalar(1/len)
 const yaw=clamp(atan2(-to.x,-to.z),-1.938,1.938)
 const pitch=clamp(asin(to.y)-asin(bite.y),-1.08,.071)
 g.q.setFromEuler(rotation.set(pitch,yaw,0,'YXZ'))
 twist.setFromAxisAngle(bite,side*(.161+.234*f+.067*g.nibble))
 g.q.multiply(twist)
 bite.applyQuaternion(g.q)
 // Cushion the contact, draw along the vane, then lift away to take
 // a fresh bite. Only the small residual translates the upper neck.
 g.shift.copy(focus).addScaledVector(bite,-len-.019*(1-g.contact))
 g.shift.clampLength(0,b===4?.117:.097)
}
export function groom(a,t,dt,blocked){
 const stamp=a.actions.preen
 const age=t-stamp
 if(Number.isFinite(stamp)&&stamp!==a.cleaning&&age>=0){
  a.cleaning=stamp
  if(!blocked&&age<2.422){
    const side=a.cleanedSide=-(a.cleanedSide||1)
    a.brush={start:stamp,side,q:new Quaternion(),shift:v(),pressure:1}
  }
 }
 const g=a.brush
 if(!g)return
 if(blocked||Object.values(a.actions).some(u=>u>stamp&&u<=t))g.stop=true
 if(g.stop)g.pressure=damp(g.pressure,0,26,dt)
 if(age<0||age>2.422||g.pressure<.001){
   a.brush=null
   return
 }
 const lift=g.pressure*band(age,.038,.432,1.836,2.369)
 const t1=tap(age,.484,.369),t2=tap(age,.872,.519),t3=tap(age,1.433,.339)
 g.nibble=(.209+.791*max(t1,t2,t3))
 g.contact=band(age,.463,.57,.721,.91)+band(age,.883,1.006,1.314,1.413)+band(age,1.457,1.549,1.723,1.817)
 g.stroke=.438*band(age,.523,.761,.798,.934)+band(age,.962,1.285,1.374,1.538)+.624*band(age,1.546,1.737,1.909,2.177)
 g.mix=g.pressure*band(age,.162,.52,1.853,2.341)
 g.lift=lift
 g.ease=g.pressure*tap(age,1.932,.489)
 g.roll=g.ease*sin(42*age)
 if(a.b!==5)fix(g,a.b)
 return g
}
export function brushPose(a,m,g){
 const k=g.side
 m.puff+=.239*g.lift+.493*g.ease
 m.rock+=k*(.038*g.lift-.027*g.stroke*g.mix+.038*g.roll)
 m.rise+=-.011*g.mix+.022*g.ease
 m.shiver+=g.roll
 for(let i=0;i<2;i++){
   const w=m.wings[i],side=i?1:-1
   w.shiver+=side*g.roll
   if(side!==k)continue
   w.brush=g.lift
   w.puff+=g.lift*(.49+.239*g.contact)
   if(a.b===5){
     w.flick=g.nibble*g.mix
     w.raise=max(w.raise,(.438+.159*g.nibble)*g.lift)
     w.fan=.233*g.lift
   }
 }
}
export function reachShoulder(a){
 const g=a.brush
 if(!g)return
 const size=a.b===0?.614:a.profile.foot
 a.head.position.addScaledVector(g.shift,size*g.mix)
}

const ear=v()
function wipeFace(a,m,t,dt,quiet){
 const stamp=a.actions.scratch
 const begin=t-stamp
 const now=(a.still+a.phase*1.123)%32.17-23.851
 const idle=quiet&&a.still>3&&now>=0&&now<1.947
 const requested=Number.isFinite(stamp)&&begin>=0&&begin<1.947
 if(stamp!==a.lastItch&&requested){
   a.lastItch=stamp
   if(quiet)a.scratch={start:stamp,side:-(a.rubbedSide||1),pad:v(),q:new Quaternion(),request:true}
 }
 if(!a.scratch&&idle)a.scratch={start:t-now,side:-(a.rubbedSide||1),pad:v(),q:new Quaternion()}
 const h=a.scratch
 m.itch=0
 if(!h)return
 if(!quiet)h.stop=true
 if(a.care||a.nut){a.scratch=null;return}
 const age=t-h.start
 const strength=h.strength=h.stop?damp(h.strength??1,0,27,dt):1
 if(age>=1.947||age<0||strength<.001){
   a.scratch=null
   a.rubbedSide=h.side
   return
 }
 const k=h.side
 const lift=h.lift=strength*band(age,.148,.566,1.314,1.755)
 const head=m.itch=strength*band(age,.036,.448,1.322,1.852)
 const touch=band(age,.523,.64,1.24,1.395)*strength
 const pulse=touch*sin((age-.523)*[28,35,39.6,32,28.8,46][a.b])
 h.pulse=pulse
 h.blink=touch*(.819+.125*pulse)
 h.q.setFromEuler(rotation.set(-.382+.041*pulse,-k*(.162+.036*pulse),-k*(.749+.062*pulse),'YZX'))
 m.stow+=k*.648*head
 m.rise+=-.032*head+.009*pulse
 m.puff+=.324*head
 m.rock+=.088*head*k+.016*pulse
 m.tilt+=k*.038*pulse
 if(a.b===5)return
 const i=k>0?1:0,leg=m.legs[i],wing=m.wings[i]
 wing.puff+=.438*lift
 leg.hold=lift
 leg.curl=lerp(leg.curl,.393+.08*pulse,lift)
 leg.yaw+=k*.438*lift
 leg.scratch=lift
 leg.pinned=false
}

// Walk the ankle around the breast on the way up. An interrupted lift
// returns along the same arc instead of snapping to the rail on takeoff.
export function handPath(a,m,t,dt,quiet){
 wipeFace(a,m,t,dt,quiet)
 for(const leg of m.legs){
   const minimum=max(0,(leg.held||0)-dt*8.829)
   leg.returning=minimum>leg.hold+.01
   leg.held=leg.hold=max(minimum,leg.hold)
 }
}
export function reachCheek(a){
 const h=a.scratch
 if(!h||a.b===5)return
 const size=a.b===0?.614:a.profile.foot
 const k=h.side
 const head=a.head
 head.position.x+=size*k*.041*a.manner.itch
 head.position.y-=size*.071*a.manner.itch
 head.position.z-=size*.067*a.manner.itch
 if(a.b===0)ear.set(k*.07,.067,-.058)
 else{
   const p=a.profile,[z,y,r,x]=p.eye
   ear.set(k*x,p.neckY-y-r*1.563,z-p.neckZ+r*1.128)
 }
 a.root.worldToLocal(head.localToWorld(ear))
 h.pad.set(k*clamp(abs(ear.x)+.011*size,.131*size,.254*size),
  clamp(ear.y/size-.107+.0172*h.pulse,.32,.541)*size,clamp(ear.z/size-.016,-.372,-.18)*size)
}
export function handTarget(a,leg,i,ankle){
 const level=leg.hold
 if(level<.0001)return
 const point=a.nut?.pad||a.care?.pad||a.scratch?.pad
 if(!leg.hand)leg.hand=v()
 if(point&&!leg.returning)leg.hand.copy(point)
 const h=a.b===0?.614:a.profile.foot
 const bend=sin(PI*level)
 ankle.lerp(leg.hand,level)
 ankle.x+=(i?1:-1)*h*bend*(.058+.024*(leg.scratch||0))
 ankle.z-=h*bend*.112
}
