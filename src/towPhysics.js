import {cable,linePower} from './towRules'
import {clamp} from './shared'

// This constraint acts on velocity before the same swept collisions as
// normal flight. Sitting or walking is always a physical anchor.
export function pullCable(f,dt,link){
 const {v,p,zone}=f
 const {target:q,drift:u,rest,transfer}=link
 if(transfer)f.energy=clamp(f.energy+dt*transfer,0,1)
 if(!f.fly||f.dock||f.seat)return
 const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,d=Math.hypot(x,y,z)
 if(d<=rest*cable[zone])return
 const rate=(x*(u.x-v.x)+y*(u.y-v.y)+z*(u.z-v.z))/d
 const pull=dt*linePower(zone,d,rest,rate)/d
 v.x+=x*pull;v.y+=y*pull;v.z+=z*pull
}
