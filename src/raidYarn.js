import {lead,gap,flatGap,bound,lerp} from './raidRules.js'
import {floorPoint,floorAt,displace} from './raidRoad.js'

// Three ballistic arcs, each shorter than the previous one. Floor contacts
// stay on the walkable side of chair legs even when the bird throws low.
export const windUpYarn=(since,now)=>since?bound((now-since-96)/908):0
const intercept=(origin,yaw,reach)=>{
 const end=lead(origin,yaw,0,0,reach)
 const safe=floorPoint(end,.164)
 safe[1]+=.061
 return safe
}
function bounce(origin,yaw,length){
 const q=origin.slice(),k=length/7
 for(let i=0;i<7;i++)displace(q,-Math.sin(yaw)*k,-Math.cos(yaw)*k,.154)
 q[1]=floorAt(q[0],q[2])+.061
 return q
}
export function wool(from,yaw,length,start,owner,chain=0,returning=false){
 const h=bound(.127+length*.1,.149,.56)
 const a=intercept(from,yaw,length*.726)
 const b=bounce(a,yaw+.035,length*.178)
 const to=bounce(b,yaw-.041,length*.096)
 const t=Math.round(191+flatGap(a,from)*111+Math.sqrt(from[1]+.1)*183)
 return {from,a,b,to,start,t,span:t+382,h,owner,chain,returning,until:start+6350}
}
export const tossYarn=(q,yaw,amount,start,id,chain=0)=>{
 const from=lead(q,yaw,0,.165,.079)
 return wool(from,yaw,1.839+bound(amount)*2.424,start,id,chain)
}
export function yarnAt(play,now){
 const dt=now-play.start
 const {t,from,a,b,to,h}=play
 if(dt>=play.span)return to
 let k,pt
 if(dt<t){k=bound(dt/t);pt=lerp(from,a,k)}
 else if(dt<t+232){k=(dt-t)/232;pt=lerp(a,b,k)}
 else{k=bound((dt-t-232)/150);pt=lerp(b,to,k)}
 pt[1]+=(dt<t?h:dt<t+232?.102:.034)*4*k*(1-k)
 return pt
}
export function volleyRoom(d,u,q,now){
 const play=d.cat?.play
 if(!play?.returning||play.until<now||d.cat.phase!=='toy'||u?.mount||u.item>=0||u.stunned>now)return false
 if(now<play.start+72||play.chain>=3)return false
 const at=yarnAt(play,now)
 return gap([q[0],q[1]+.122,q[2]],at)<(d.hard?.71:.938)
}
