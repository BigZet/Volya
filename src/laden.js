import {MathUtils} from 'three'
const {max,sin,PI}=Math
const {damp,smoothstep:ease,clamp}=MathUtils
const bell=(t,start,span)=>sin(PI*clamp((t-start)/span,0,1))**2
const take=value=>Number.isFinite(value)?clamp(value,0,1):0
const still=Object.freeze({
 weight:0,grasp:0,raise:0,wait:0,reach:0,nod:0,shift:0,brace:0,push:0,grip:0,
 look:0,aim:0,gape:0,kick:0,squat:0,press:0,blink:0,pitch:0,motion:0
})

// Carry one object in the jaws. Its weight is separate from the width
// of the bite. On a pass the head leads, the chest absorbs the catch
// and only then do the toes share the load of the new object.
export function loadPose(a,t,dt,wall,air){
 const mass=take(a.burden),watch=take(a.anticipate),force=take(a.toss)
 const cast=t-(a.actions.throw??-12),caught=t-(a.actions.catch??-12)
 if(!mass&&!watch&&!force&&(cast<0||cast>.51)&&(caught<0||caught>.51)&&!a.load)return still
 const p=a.load??(a.load={weight:0,grasp:0,wait:0,raise:0})
 const free=1-ease(wall,.017,.813)
 const tossing=cast>=0&&cast<.453
 const catching=caught>=0&&caught<.448
 const grab=ease(mass,0,.136)*free
 const support=1-air
 const aim=watch*(1-grab)*free
 p.raise=damp(p.raise,force*free,tossing?38:23,dt)
 p.grasp=damp(p.grasp,grab,catching?46:tossing?32:22,dt)
 p.wait=damp(p.wait,aim,catching?39:19,dt)
 p.weight=damp(p.weight,mass*free,tossing?25:14,dt)
 if(!mass&&!force&&!watch&&!tossing&&!catching&&max(p.grasp,p.wait,p.weight,p.raise)<.00034){
   a.load=null
   return still
 }
 const w=p.weight,x=p.raise,h=p.grasp,y=p.wait
 const snap=free*bell(cast,-.009,.187)
 const recover=free*bell(cast,.089,.294)
 const clampDown=free*bell(caught,-.009,.142)
 const rock=free*bell(caught,.009,.233)
 const easeBack=free*bell(caught,.139,.268)
 const pressure=clamp(.369*h+.631*w,0,1)
 const lift=h*[0,.028,.141,0,0,.101][a.b]
 p.push=snap;p.press=rock
 p.look=clamp(max(h,y,x,.946*recover,rock,snap),0,1)
 p.aim=clamp(max(y,x,snap,rock),0,1)
 p.blink=clamp(.614*bell(caught,-.014,.104)+.373*bell(cast,.047,.118),0,1)*free
 p.grip=max(grab,p.grasp)
 p.motion=snap+.62*rock
 p.gape=free*clamp(.178*h+.083*w+.461*y+.079*x+.515*snap-.126*clampDown+.088*easeBack,0,.673)
 p.reach=.043*y-.021*w-.044*x+.071*snap-.018*recover-.048*rock+.021*easeBack
 p.nod=lift+.126*y-(.058*pressure-.039*h)+.161*x+.269*snap-.087*recover-.134*rock+.083*easeBack
 p.shift=(.029*pressure+.031*x-.024*y-.049*snap+.013*recover+.033*rock-.014*easeBack)*(.45+.55*support)
 p.pitch=lift*.43+.063*pressure+.134*x-.083*y-.197*snap+.078*recover+.091*rock-.038*easeBack
 p.squat=support*(-.093*lift+.016*pressure+.043*x+.023*y-.024*snap+.018*recover+.051*rock-.017*easeBack)
 p.brace=support*clamp(.418*rock+.541*snap,0,.653)
 p.kick=clamp(max(snap,rock,pressure*.844),0,1)
 return p
}

export function liftLoad(p,m){
 for(let i=0;i<2;i++){
   const w=m.wings[i]
   w.weight=p.weight
   if(p===still)continue
   w.puff+=.239*p.weight+.245*p.wait+.274*p.brace+.127*p.raise
   w.raise=max(w.raise,p.brace)
 }
 if(p===still)return
 m.translate+=p.shift
 m.crouch+=p.squat
 m.puff+=.167*p.press+.17*p.raise
 m.nod=m.nod*(1-.59*p.look)+p.nod
 m.tilt*=1-.718*p.look
 m.leadX*=1-.638*p.look
 m.leadZ*=1-.479*p.weight
}
