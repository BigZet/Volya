// Positive angles take the passenger towards the door. The authoritative
// oscillator is evaluated from its last impulse, so a dropped frame, packet
// jitter or a slower browser can't accelerate the pendulum.
export const pivot=[.672,2.573,2.995],rope=.855,homeSwing=[pivot[0],pivot[1]-rope,pivot[2]]
export const pad=[.672,2.034,2.463]
const frequency=3.33,decay=.097,limit=.536
const {abs,hypot,sin,cos,min,max}=Math
export function swingPose(o,now){
 const age=max(0,now-o.time)*.001
 const angle=o.phase+age*frequency
 const a=o.size*Math.exp(-age*decay),x=a*sin(angle),v=a*cos(angle)
 return {a,x,v,y:pivot[1]-rope*cos(x),z:pivot[2]-rope*sin(x),
   beat:abs(x)<max(.111,a*.545),
   bite:x>=(o.support>now?.305:.39),aided:o.support>now}
}
export function pump(o,t,extra=false){
 const p=swingPose(o,t)
 const effort=extra?.122:p.beat?.171:-.024
 const v=p.v+(p.v>=0?1:-1)*effort
 o.time=t;o.phase=Math.atan2(p.x,v);o.size=min(limit,hypot(p.x,v))
 return p.beat
}
export function strike(o,t){
 const p=swingPose(o,t)
 if(!p.bite)return 0
 o.phase=Math.atan2(p.x,p.v)
 o.size=p.a*.86;o.time=t
 const n=p.aided?2:1
 o.steps=min(3,o.steps+n)
 o.support=0
 return n
}
