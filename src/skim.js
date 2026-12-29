import {integrate} from './air'
import {clamp} from './shared'
const {min,max,sin,cos,hypot,exp}=Math
const skimSpeed=[0,12.4,8.35]
const support=.036
export function touchSurface(f,keys){
 const {zone,p,v}=f
 const canSki=keys.down&&keys.forward>.12&&f.energy>.022&&!f.dock&&!f.skipRise&&hypot(v.x,v.z)>skimSpeed[zone]*.39
 f.fly=true;f.rise=f.dash=0
 if(canSki){
  f.surf=.001;f.surfDistance=0;f.surfImpact=0;f.flaps=0;f.stroke=-1
  f.pullout=f.diveLoad=f.diveDepth=0
  f.surfHeld=!!keys.up;f.queued=false
  f.drive.impact=.38;f.drive.rate=0;f.drive.span=.93
  f.tuck=0;f.glide=1
  p.y=f.world.waterLevel+support;v.y=0
  f.on('ski')
 }else{
  f.surf=0;f.bounce=.353;f.flaps=.31
  p.y=f.world.waterLevel+.05;v.y=zone===1?6.75:4.66
  f.on('water')
 }
}
export function runWater(f,dt,keys,s){
 const {world,p,v,zone,drive:d}=f
 if(!f.surf){
  if(f.skipRise>0){
   f.skipRise=max(0,f.skipRise-dt)
   if(keys.down)keys={...keys,down:0}
  }
  integrate(f,dt,keys,s)
  return
 }
 const jump=keys.up&&!f.surfHeld||f.queued
 f.surfHeld=keys.up
 const wet=world.waterAt?.(p.x,p.z)&&p.y<world.waterLevel+.128
 const speed=hypot(v.x,v.z),rate=skimSpeed[zone]
 if(!keys.down||keys.forward<.01||jump||!wet||speed<rate*.22||f.energy<.006||f.rise||f.dash||f.dock||!f.fly){
  const length=f.surfDistance
  f.surf=0;f.skim=0
  if(wet&&f.fly&&!f.dock){
   v.y=max(jump?rate*.393:rate*.233,v.y)
   f.skipRise=jump?.419:.245
   if(jump){
    const kick=1+.168*clamp(length/(rate*1.6),0,1)
    v.x*=kick;v.z*=kick
    f.queued=true
   }
   f.on('skiOff',length)
  }
  integrate(f,dt,{...keys,down:0},s)
  return
 }
 // Air control still sets the bank, wing cycle and stamina. At contact the
 // outstretched feet plane over the river and water drag damps sideways skid.
 const heading=Math.atan2(-v.x,-v.z)
 integrate(f,dt,{...keys,down:0,up:0,assist:2},s)
 const aim=f.yaw-Math.atan2(.82*(keys.right||0),max(.05,keys.forward))
 const turn=Math.atan2(sin(aim-heading),cos(aim-heading))
 const bias=1-exp(-dt*(zone===1?4.26:5.11))
 const angle=heading+turn*bias
 const target=rate*(f.fast?1.38:.876)*(1-.19*min(1,Math.abs(turn)))
 const pace=speed+(target-speed)*(1-exp(-dt*(speed>target?.91:1.88)))
 v.x=-sin(angle)*pace;v.z=-cos(angle)*pace;v.y=0
 f.speed=pace;f.surf+=dt;f.surfDistance+=dt*pace
 f.energy=max(0,f.energy-dt*(f.fast?.021:.009))
 p.y=world.waterLevel+support+.004*sin(17.23*f.surf)
 f.lean=clamp(f.lean,-.49,.49)
 f.flare=.21;f.glide=1;f.skim=1;f.tuck=0
 d.path=0;d.rate=0;d.span=1;d.brake=.068
}
