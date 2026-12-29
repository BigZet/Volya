import {MathUtils as M,Vector3 as Vector} from 'three'
import {strideLength} from './gait'
import {clamp} from './shared'
const {abs,sin,cos,max,min,tan,PI,exp}=Math
const {lerp,damp,smoothstep}=M
// Tail and folded foot envelope relative to the contact point in metres.
// The tail of a perched macaw extends well BELOW the claws, unlike a grey.
// Rows are folded reach, folded tip y, flight reach, flight tip y, span/2.
const outlines=[
 [.431,-.109,.466,.015,.498],[.241,-.158,.36,.021,.347],
 [.103,-.026,.163,.052,.218],[.139,-.016,.214,.058,.416],
 [.172,-.039,.264,.07,.513],[.215,-.056,.226,.083,.347]]
const frames=[1.068,.878,.696,.937,1.037,.927]
const crown=[0,.136,.077,.093,.081,.142,.097,.079,.122,.148,.217,.121,.172,.104,.138,.118,.121,.162,.164,.173,.166,.194,.103,.119,.122,.138,.152,.173,.166,.226]
const up=new Vector(),aft=new Vector(),across=new Vector(),origin=new Vector(),shift=new Vector()

// An analytic damped spring. Unlike Euler integration it remains stable when
// the renderer is briefly behind, and it never changes the player's bearing.
function spring(state,name,want,omega,dt){
 const velocity=name+'Rate',x=(state[name]??want)-want,v=state[velocity]||0
 const c=v+omega*x,d=exp(-omega*dt)
 state[velocity]=(v-omega*c*dt)*d
 return state[name]=want+(x+c*dt)*d
}
export function steadyEyes(f,dt,sway){
 const a=f.drive,air=f.fly
 const force=sin(PI*a.launch)**2
 const compress=clamp(.065*force+.091*a.impact,0,.118)
 const target=lerp(air?.716+.078*f.flare+.051*a.push:.846,.159+.053/f.height,a.invert||0)
 f.eyeScale=damp(f.eyeScale??target,target-(sway?compress:0),force>.03?38:14.4,dt)
 f.liftBody=damp(f.liftBody??Number(air),Number(air),14.7,dt)
 f.breath+=dt
 const moving=(!air&&f.walk&&!f.seat)?smoothstep(a.groundSpeed,.018,.213):0
 const weight=f.stepView=damp(f.stepView||0,moving,18,dt)
 const m=f.headMotion??={bob:0,thrust:0,side:0}
 // Short axial thrust late in a stride, followed by a much longer
 // fixation. A fraction reaches the eye; no rotational head shake.
 const swing=2*(a.stride||0),u=(swing/(2*PI)+.149)%1
 const pace=min(.142,.5*strideLength(f.b,a.groundSpeed))
 const hold=(smoothstep(u,.565,.957)-u+.261)*pace*.265
 const back=clamp((a.load||1)-1,-.8,1.8)
 // Advect the viewpoint on the slower part of real velocity changes.
 // The difference from the instantaneous velocity is a short inertial
 // lag at the catch, releasing smoothly as the wing comes back up.
 const vy=clamp(f.v.y,-12,10),vx=f.airSpeed||0
 const follow=air?1:0
 const relax=1-exp(-dt*12.47)
 m.vertical=(m.vertical??0)+relax*(vy-(m.vertical??0))
 m.speed=(m.speed??vx)+relax*(vx-(m.speed??vx))
 const arc=(a.recoil||0)*f.height/.318
 const impulse=clamp((vy-m.vertical)*.0094,-.038,.042)
 const rotor=f.shear||0
 const jolt=clamp((vx-m.speed)*.006,-.022,.031)
 const stroke=sway?follow:0
 spring(m,'surge',stroke*(jolt+.009*arc),46,dt)
 spring(m,'chest',stroke*(impulse+arc*.014+rotor*.016),44,dt)
 spring(m,'gust',stroke*clamp((f.gustRoll||0)*.224+.0028*(a.windCross||0),-.039,.039),17,dt)
 const resp=.00089*sin(f.breath*3.52)
 const heave=air?-.42*m.chest-.00207*back+.0013*(a.upflow||0):
   resp-.00212*cos(swing-.346)*weight
 spring(m,'bob',sway?heave-(f.footLag||0):0,49,dt)
 m.thrust=sway?hold*weight-.0031*back*f.liftBody-.423*m.surge:0
 m.side=sway?-.0047*(a.slip||0)*f.liftBody+.0014*sin(a.stride-.06)*weight-.19*m.gust:0
 return m
}
export function flightLens(f,dt,prefs){
 const lens=f.lensMotion??={}
 const rush=f.fly&&prefs.sway?max(f.dash*15,clamp(f.airSpeed/max(.7,f.cruise)-.69,0,1.375)*5.82):0
 // Field of view follows airspeed, never the individual force pulses.
 const accel=spring(lens,'rush',rush,10.75,dt)
 return prefs.fov+accel
}

export function followBird(f,cam,dt,prefs,t,a,bob,radius,view,cast){
 const h=f.height,q=f.p,close=f.caged,b=f.b,air=f.liftBody
 const motor=f.drive,body=f.lensMotion
 const specs=outlines[b],tanY=tan(cam.fov*PI/360)
 const span=specs[4]*air
 const cruise=clamp(f.airSpeed/max(f.cruise,.93),0,1.7)
 const cap=f.hat?h*(crown[f.hat]??.119):0
 const track=lerp(.965,1.005+cruise*.038,air)
 const solo=(close?.811:[1.018,1.096,1.071][f.zone])*track*(f.pairZoom?1.576:frames[b])
 // Fit the near wing on a narrow phone and keep the eye just under the
 // reticle. Zooming in deliberately can crop the body for a closeup.
 const width=(span+.053)/max(.266,tanY*cam.aspect*.855)
 const straight=max(0,cos(f.heading-t))
 const tail=lerp(specs[0],specs[2],air)*straight
 const tailY=lerp(specs[1],specs[3],air)
 const eye=h*(.814-.171*air)
 const rise=h*lerp(.312,.266,air)+.033+cap
 const len=eye+rise-tailY
 const align=tail*cos(a)+(eye-tailY)*sin(a)
 const drop=len*cos(a)-tail*sin(a)
 const fit=max(0,align)+max(0,drop)/(tanY*.876)
 const base=max(solo,min(1.465,fit),min(2.81,width))
 const requested=radius*max(base,f.towDolly||0,f.figure&&!close?(f.zone?1.896:1.074):f.balletShot?1.415:0)
 const tau=f.towDolly||f.camDistance>requested*1.35?8.7:17
 f.camDistance=spring(body,'boom',requested,tau,dt)+f.headMotion.surge
 const housing=close&&f.innerCam?f.innerCam:f.cameraBoxes
 if(f.world.cageCutaway)f.world.cageCutaway.value=+close
 up.set(sin(a)*sin(t),cos(a),sin(a)*cos(t))
 across.set(cos(t),0,-sin(t))
 aft.copy(view).negate()
 // The camera floats a few centimetres to the outside of a bank. No yaw
 // smoothing: rotations, targeting and reversals remain one-to-one.
 const lag=prefs.sway?air*h*clamp(-f.lean*.146+(motor.slip||0)*.112,-.21,.21):0
 const side=spring(body,'side',lag,11.3,dt)
 const dip=prefs.sway?clamp((motor.load-1)*.0085,-.009,.019)*air:0
 const heave=spring(body,'heave',dip,14.1,dt)
 origin.copy(q);origin.y+=eye+bob
 // The tail is much closer to the lens than the crown. When backing
 // into masonry, lower the pivot gradually before entering first person.
 const reach=min(f.camDistance,f.arm??f.camDistance)
 const allowance=(reach-align)*tanY*.896-((eye-tailY)*cos(a)-tail*sin(a))
 const offset=clamp(allowance,.011,rise)*clamp(radius,.854,1.23)-heave
 const lift=max(0,spring(body,'lift',offset,22,dt)-f.headMotion.chest*.782)
 shift.copy(up).multiplyScalar(lift).addScaledVector(across,side)
 const gap=shift.length()
 if(gap>.0001){
  shift.multiplyScalar(1/gap)
  let height=cast(housing,f.limits,origin,shift,gap,.026)
  if(f.extraBoxes.length)height=cast(f.extraBoxes,f.limits,origin,shift,height,.022)
  origin.addScaledVector(shift,height)
 }
 origin.y=clamp(origin.y,f.limits[1]+.028,f.limits[4]-.032)
 let room=cast(housing,f.limits,origin,aft,f.camDistance,.049)
 if(f.extraBoxes.length)room=cast(f.extraBoxes,f.limits,origin,aft,room,.043)
 if(f.world.terrain){
  for(let n=.128;n<room+.125;n+=.125){
   const k=min(n,room),floor=f.world.terrain(origin.x+aft.x*k,origin.z+aft.z*k)
   if(origin.y+aft.y*k<floor+.076){room=max(.04,k-.125);break}
  }
 }
 // Compress immediately on contact. The spring only controls extension,
 // so an undersampled turn cannot put the camera behind solid geometry.
 const from=body.arm??room
 f.arm=min(room,spring(body,'arm',room,15.2,dt))
 if(room<from){body.arm=f.arm;body.armRate=min(0,body.armRate)}
 const threshold=max(.235,h*1.118,tail*.803)
 if(f.arm<threshold)f.occlude=true
 else if(f.arm>threshold+.077||close&&f.arm>threshold+.026)f.occlude=false
 if(f.occlude){
  if(f.world.cageCutaway)f.world.cageCutaway.value=0
  return false
 }
 cam.position.copy(origin).addScaledVector(aft,f.arm)
 return true
}
