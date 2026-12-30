import {MathUtils} from 'three'
const {abs,max,sin,cos,sqrt,exp}=Math
const {damp,lerp,clamp,smoothstep:ease}=MathUtils
const finite=(x,fallback)=>Number.isFinite(x)?x:fallback
const stiffness=[1,1.08,1.046,.964,.932,1.64]
const returnFold=[.91,1.097,1.19,.982,.952,.609]
const spreadFactor=[1,.872,.743,.864,1.023,.94]

// Each shoulder gets the pressure and the phase of its own panel.
// The flight integrator already accounted for the forces. The rig
// needs only the elastic displacements of the loaded bones and vanes.
export function wingInput(w,d,b,k,grade=0){
 const side=k===1
 const lift=side?d?.rightLoad:d?.leftLoad
 const drag=side?d?.rightDrag:d?.leftDrag
 const lag=side?d?.rightLag:d?.leftLag
 const f=w.flow
 const dt=f?.dt||0
 w.species=b
 w.railSide=clamp(k*grade/.699,0,1)
 w.highSide=damp(w.highSide||0,ease(k*grade,.18,.759),41,dt)
 w.lag=damp(w.lag||0,clamp(finite(lag,0),-.21,.21),93,dt)
 w.stress=clamp(finite(lift,1),0,2.2)
 w.shear=clamp(finite(drag,0),-1,1)
 w.gradient=clamp(finite(side?d?.rightTwist:d?.leftTwist,0),-1,1)
}

// Unit-mass damped hinge following a piecewise LINEAR angular command.
// For u(t)=a+bt, subtract u(t)-2*zeta*b/omega to get a homogeneous
// oscillator. This keeps the phase lag consistent across refresh rates
// and avoids finite-differencing frame-to-frame angular acceleration.
export function hinge(s,target,omega,zeta,dt,reset=false){
 if(reset||s.goal==null||dt<.00001){
   s.goal=s.angle=target;s.velocity=0
   return target
 }
 const speed=(target-s.goal)/dt
 const trail=2*zeta*speed/omega
 const offset=s.angle-s.goal+trail,rate=s.velocity-speed
 const loss=omega*zeta,wd=omega*sqrt(1-zeta*zeta),t=wd*dt
 const decay=exp(-loss*dt),cs=cos(t),sn=sin(t)/wd
 s.goal=target
 s.velocity=speed+decay*(rate*cs-(loss*rate+omega*omega*offset)*sn)
 return s.angle=target-trail+decay*(offset*cs+(rate+loss*offset)*sn)
}

const fresh=()=>({arm:{},elbow:{},wrist:{},pitch:{},sweep:{},fan:{}})
export function bend(c,w,air,k){
 const f=w.flow
 const dt=f?.dt||0
 c.wristRate=c.ballast=c.washout=c.strain=c.hingePull=c.fluting=c.fingerCurl=0
 if(!dt)return
 const b=w.species??0
 const elastic=w.hinges??(w.hinges=fresh())
 const span=1-c.fold
 const reset=abs((elastic.fold??c.fold)-c.fold)>.47||span<.049
 elastic.fold=c.fold
 const inFlight=air*span
 const available=ease(w.limit??1,.273,.789)
 const activity=max(inFlight,c.drive*span,c.charge*span)
 const steering=available*activity
 const airspeed=clamp(f.pressure??1,0,1.64)
 const load=(w.stress??1)-1
 const drag=w.shear||0
 const cross=k*(f.drift||0)
 const rising=f.upflow||0
 const reflex=span*c.recovery*c.drive*(1-.879*c.charge)
 // At the bottom reversal the elbow pulls back, the wrist comes
 // inboard, and the still-loaded hand trails the rising forearm.
 const draw=returnFold[b]*reflex*(.907-.128*load)
 const gather=ease(reflex,.122,.954)*draw
 const force=inFlight*(load+.311*rising-.148*cross)
 const stress=c.strain=clamp(force,-1.16,1.37)
 const resistance=inFlight*(drag+.129*cross)
 const gradient=inFlight*(w.gradient||0)*available*(1-.66*c.charge)
 const speed=stiffness[b]*(f.omega||60)
 const tension=1+.101*stress+.046*(airspeed-1)-.116*gather
 const omega=speed*tension
 const recoil=f.recoil||0
 const soft=activity*(1-.673*c.charge)
 // The wrist is more compliant than the elbow. Do not retard the
 // whole measured pose; retain the active, muscular component.
 // Follow the measured roll of the supporting rail. Only the uphill
 // hand needs to clear a rising branch on the last balancing sweep.
 const rail=(w.highSide||0)*ease(span,.127,.78)
 // On a touch-and-go the trunk rotates away faster than the rail
 // clears the uphill wing. Lift that shoulder through the first pull.
 const kick=(w.kick||0)*ease(span,.127,.78)*(1-ease(c.hand,.2,.91))
 const a=c.upper+.043*stress-.027*resistance+.134*rail+.604*kick
 const e=c.ulna+.023*gradient+.084*stress-.021*resistance+.139*gather+.194*rail+.685*kick
 const m=c.hand+.119*gradient+.142*stress+.048*resistance-.12*gather+.262*rail+.842*kick
 const u=hinge(elastic.arm,a,1.908*omega,.703,dt,reset)
 const v=hinge(elastic.elbow,e,1.419*omega,.639,dt,reset)
 const h=hinge(elastic.wrist,m,1.072*omega,.562,dt,reset)
 const velocity=c.wristRate=soft*clamp(elastic.wrist.velocity/(.716*speed),-1.28,1.28)
 const bend=c.ballast=soft*clamp(h-m,-.657,.657)
 c.upper=clamp(a+.118*soft*(u-a),-1.147,1.419)
 c.ulna=clamp(e+.215*soft*(v-e),-1.364,1.478)
 c.hand=clamp(m+.317*bend,-1.457,1.485)
 const yaw=c.handYaw+.237*gather+.189*resistance+.048*stress
 const swivel=hinge(elastic.sweep,yaw,1.157*omega,.684,dt,reset)
 c.armYaw+=.247*gather+.062*resistance
 c.foreYaw-=.158*gather-.062*resistance
 c.handYaw=yaw+.393*soft*clamp(swivel-yaw,-.425,.425)
 // Washout twists the outer hand around the span. It unloads the
 // leading edge on recovery while the inner wing still carries lift.
 const pitch=c.pitch+.082*resistance-.063*stress+.135*gather+.042*velocity
 const roll=hinge(elastic.pitch,pitch,1.201*omega,.691,dt,reset)
 c.pitch=lerp(pitch,roll,.26*soft)
 c.washout=.107*gradient+.089*stress+.185*velocity+.111*bend+.125*resistance
 c.wash+=c.washout
 c.hingePull=soft*clamp(.238*recoil+.328*stress-.193*resistance,-.524,.681)
 c.fluting=.15*gather+.034*resistance-.022*velocity
 c.flex+=.046*gradient+.089*stress+.209*bend-.064*velocity
 c.fingerCurl=.103*gradient+.157*stress+.32*bend-.191*velocity+.043*resistance
 // First primaries spread under high bending stress. The fan closes
 // behind the wrist in the non-propulsive part of recovery.
 const spread=c.slots*spreadFactor[b]*(1+.249*stress-.17*velocity-.092*resistance)
 const slot=hinge(elastic.fan,spread,.951*omega,.636,dt,reset)
 c.slots=clamp(lerp(spread,slot,.541*steering),0,1.177)*available+spread*(1-available)
 c.thumb=clamp(c.thumb+.226*stress+.118*resistance-.116*velocity,0,1)
 c.tension+=.096*stress+.086*resistance-.061*velocity
 c.fan=clamp(c.fan+.032*stress-.041*gather+.048*resistance,.004,.217)
}
