import {MathUtils} from 'three'
import {hinge} from './hinges'
const {max,cos}=Math
const {damp,lerp,clamp,smoothstep:ease}=MathUtils
const speed=[1,1.311,1.482,1.136,1.071,1.239]
const centre=[.381,.411,.435,.387,.396,.424]
const springRate=[59.7,73.4,81,66.2,62.3,96]
const get=(n,fallback)=>Number.isFinite(n)?n:fallback

// Flight reports air-relative quantities; pressure has no relation
// to the speed at which a perch is travelling through the world.
export function readFlow(a,r,flight,fly,dt){
 const f=r.flow??(r.flow={})
 const b=a.b
 const valid=Number.isFinite(flight?.pressure)||Number.isFinite(flight?.incidence)||Number.isFinite(flight?.power)
 const q=f.pressure=clamp(get(flight?.pressure,1),0,1.6)
 const alpha=f.angle=clamp(get(flight?.incidence,.132)-.132,-.652,.768)
 const side=f.slip=clamp(get(flight?.slip,0),-1.47,1.47)
 const g=f.g=clamp(get(flight?.load,1),0,3)
 f.power=clamp(get(flight?.power,1),0,1.3)
 f.dt=clamp(dt,0,.066)
 f.speed=speed[b]
 f.omega=springRate[b]
 f.arm=centre[b]
 f.real=valid&&fly?1:0
 f.active=damp(f.active||0,f.real,f.real?41:22,dt)
 f.dive=ease(-alpha,.11,.52)*f.active
 f.stall=ease(alpha,.198,.629)*f.active
 f.chord=f.active*(alpha*.254+.034*(g-1))
 f.rudder=f.active*side*(.29+.48*q)
 if(fly){
   r.afterbeat=0
   r.ready=r.braking
   r.momentum=(1-(a.glide||0))*(1-r.braking)
 }else r.afterbeat=(r.momentum||0)*(1-ease(r.since,.011,.132))
 r.recover=fly?0:r.contact*max(r.ready||0,ease(r.since,.003,.138))
 f.continuing=!!(!fly&&r.contact&&Number.isFinite(flight?.phase)&&!r.windup)
 f.inertia=damp(f.inertia||0,(g-1)*f.active,18.3*speed[b],dt)
 f.hold=damp(f.hold??f.power,f.power,(f.power>f.hold?23:19)*speed[b],dt)
 return f
}

// Aerodynamic hinge moments in the local plane of one wing. The
// leading edge trims the angle of attack; the primaries wash out under
// load, and the windward hand yields more than the leeward one.
export function featherLoad(c,w,air,k,work,recovery){
 const f=w.flow
 const live=f?.active||0,delta=live*air
 const open=1-c.fold
 const exposed=delta*open
 const pulling=1-.816*recovery
 const wind=exposed*k*(f?.slip||0)
 const g=exposed*((f?.g??1)-1)
 const q=exposed*((f?.pressure??1)-1)
 const incidence=exposed*(f?.angle||0)
 const recoil=air*open*(f?.inertia||0)
 const flare=air*open*(f?.stall||0)
 const dive=air*open*(f?.dive||0)
 const rise=(.067*g+.056*q+.091*incidence-.105*wind+.027*recoil)*pulling
 const stiffness=1-.298*recovery
 c.upper=clamp(c.upper+.273*rise-.038*wind,-1.14,1.406)
 c.ulna=clamp(c.ulna+.638*rise+.036*recoil,-1.311,1.426)
 c.hand=clamp(c.hand+rise+.073*recoil-.121*wind,-1.361,1.484)
 c.armYaw+=-.052*wind+.057*recoil
 c.foreYaw+=.093*wind-.039*recoil
 c.handYaw+=.159*wind+.153*dive-.083*flare
 c.pitch+=.384*incidence+.063*wind+.038*g
 c.wash=(.092*g+.074*q+.089*wind+.041*incidence)*stiffness
 c.flex+=.027*q+.049*g+.086*incidence-.057*wind
 c.fan=clamp(c.fan+.046*flare-.032*dive+.019*g-.013*q,.003,.193)
 c.thumb=clamp(c.thumb+.43*flare+.046*g-.223*dive,0,1)
 // The vane twists around its own shaft during recovery. The slots
 // open while the wrist rises, before its next load-bearing stroke.
 const pocket=clamp(recovery*work*(1-.76*dive)+.34*flare,0,1)
 c.vent=open*pocket
 c.tension=clamp(.19*q+.149*g+.131*wind,-.431,.631)
 c.breeze=wind
 c.buffet=flare*(.41+.48*(f?.pressure||0))
 c.underLoad=exposed
 // Tip slotting is most visible at trim and in the high-lift part
 // of a landing. The fan closes and sweeps aft in the dive.
 const tips=clamp(.841+.071*g+.083*q+.089*wind+.203*flare-.851*dive,.044,1.047)
 c.slots=air*open*tips*(1-.729*recovery)*(1-.169*work)
 c.down=work*ease(c.wave,.144,.423)*(1-ease(c.wave,.496,.733))
 c.elevate=max(work*recovery,air*.517*flare)
}

// Different shaft lengths and stiffnesses make the fingers lag the
// wrist by different amounts. Couple the final, much lighter, tip to
// its own moving shaft rather than directly to the animation clock.
export function resilient(q,target,w,open){
 const f=w.flow,dt=f?.dt||0
 const reset=!open||Math.abs((q.at??open)-open)>.361
 q.at=open
 const omega=q.omega=(f?.omega||60)*(1.271-.297*q.radius+.038*cos(q.u*16.481))
 const zeta=.614+.081*(1-q.radius)
 const response=hinge(q,target,omega,zeta,dt,reset)
 if(reset&&q.terminal)q.terminal.goal=null
 return lerp(target,response,.283+.439*q.radius)
}
export function outerVane(q,bend,c,spring,w){
 const terminal=q.terminal??(q.terminal={})
 const lag=clamp(q.velocity/q.omega,-.453,.453)
 const air=c.fingerCurl*(.672+.131*q.radius)-.182*lag
 const goal=(.192*bend+.076)*c.slots+.102*spring+air
 const rate=q.omega*(.79+.083*bend+.066*c.strain)
 const response=hinge(terminal,goal,rate,.514+.117*(1-bend),w.flow?.dt||0)
 return clamp(lerp(goal,response,.748),-.387,.459)
}
