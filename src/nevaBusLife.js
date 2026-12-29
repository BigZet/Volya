import {stationAt,busClock} from './routeMath'
import {footPlan,walk} from './nevaFootboard'

const H=Math.PI*.5,wait=.72,crossing=2.944,turn=.666
const gateIn=-4.342,gateOut=-.362,grip=-2.584
const stepOff=wait+crossing,along=stepOff+turn
const aisle=3.062+.346
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const platforms=[2.633,1.842,3.126,1.835].map((width,i)=>{
 const [x,z,yaw]=stationAt(i)
 const walk=[width,3.203],road=[1.49,3.069]
 // Low floor doors lower toward the kerb. These are successive contact
 // points, from the waiting mark on the street to the centre aisle.
 const treads=[walk,[1.805+(width-1.805)*.53,3.203],road,[1.153,aisle-.056],[.813,aisle-.054],[.475,aisle-.047],[.126,aisle-.041]]
 if(width<2)treads.splice(1,1)
 return {width,x,z,yaw,enter:footPlan(treads,wait,crossing),exit:footPlan(treads.slice().reverse(),wait,crossing)}
})
function local(p,x,z,yaw,pose){
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 return {...pose,x:p.x+c*x+s*z,z:p.z-s*x+c*z,yaw:p.yaw+yaw}
}
function boarding(i,t,inward){
 const p=platforms[i],door=inward?gateIn:gateOut
 const k=inward?-1:1
 const o=(inward?p.enter:p.exit)(t,k,door)
 if(!inward&&t<.637){
  // Keep the first stationary tread on the floor as the air suspension
  // lowers the saloon before the door opens.
  const y=.041*(1-smooth(t/.637))
  o.y+=y
  for(const leg of o.steps)leg.y+=y
 }
 o.rail=(1.055-o.x)*k
 o.arm=inward?.438:.485
 return local(p,o.x,door,k*H,o)
}
function platform(i,t){
 if(t<stepOff)return boarding(i,t,false)
 const p=platforms[i],duration=3.91
 const u=smooth((t-stepOff)/turn),v=smooth((t-along-duration)/turn)
 const q=walk(t-along,duration,gateOut-gateIn)
 const dz=gateOut+(gateIn-gateOut)*q.u
 return local(p,p.width,dz,H*(1+u+v),{
  y:3.203,stride:q.stride,phase:q.phase,turn:v>0?v:u,turnBy:H,
  rest:Math.max(0,t-along-duration-turn)
 })
}
function saloon(bus){
 const {elapsed,stop,eta}=bus
 if(elapsed<stepOff)return boarding(stop,elapsed,true)
 const first=1.778,last=2.186
 const a=walk(elapsed-along,first,grip-gateIn)
 const b=walk(last+turn-eta,last,gateOut-grip)
 const x=.126-.114*(a.u-b.u),z=gateIn+(grip-gateIn)*a.u+(gateOut-grip)*b.u
 const u=smooth((elapsed-stepOff)/turn),v=smooth((turn-eta)/turn)
 const hold=smooth((elapsed-along-first+.144)/.634)*smooth((eta-last-turn)/.711)
 const boardHeight=aisle+bus.bob+bus.bankAngle*x-bus.tilt*z
 const sway=-bus.ax
 return local(bus,x,z,H*(u+v-1),{
  y:boardHeight,turn:v>0?v:u,turnBy:H,phase:a.phase+b.phase,stride:Math.max(a.stride,b.stride),
  sway,hold,strap:[.421,1.714,.123],bank:-bus.bankAngle*1.56,rest:0,indoor:true
 })
}
// Four people on the pavement and one on board. The same person follows
// the bus out of the front door's sightline and leaves through the middle.
export function busPeople(poses,bus,now,watcher){
 poses.fill(null)
 const near=p=>!watcher||(watcher.x-p.x)**2+(watcher.z-p.z)**2<57**2
 for(let i=0;i<4;i++){
  if(!near(platforms[i]))continue
  const stop=busClock(i,now)
  poses[stop.passenger]=platform(i,stop.elapsed)
 }
 if(near(bus))poses[bus.passenger]=saloon(bus)
 return poses
}
