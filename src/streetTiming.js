// Symmetric S-curve. The driver feathers the throttle for e of the ramp
// at either end. The integral is exactly 1/2, so the timetable stays valid.
export function motionRamp(vMax,seconds,duration,t,e=.176){
 const left=duration-t
 if(t<=0)return {speed:0,metres:0,accel:0}
 if(left<=0)return {speed:0,metres:(duration-seconds)*vMax,accel:0}
 const u=Math.min(t,left)/seconds
 if(u>=1)return {speed:vMax,metres:(t-.5*seconds)*vMax,accel:0}
 const n=1/(1-e),a=Math.min(1,u/e,(1-u)/e)*n
 let d,v
 if(u<e){
  v=u*u*n/(2*e)
  d=v*u/3
 }else if(u>1-e){
  const k=1-u
  v=1-k*k*n/(2*e)
  d=u-.5+(1-v)*k/3
 }else{
  v=(u-.5*e)*n
  d=(.5*u*(u-e)+e*e/6)*n
 }
 const metres=seconds*d*vMax
 return {speed:v*vMax,metres:t<left?metres:(duration-seconds)*vMax-metres,
         accel:vMax*a/seconds*(t<left?1:-1)}
}

// Build a timetable in metres. Throttle and brake ramps ease acceleration
// at the straight/cruise joins. A short block just lowers the peak speed.
export function speedPlan(sections){
 let length=0,duration=0
 const parts=sections.map(([distance,from,to,limit,acc])=>{
  const peak=Math.min(limit,Math.sqrt(acc*distance+(from*from+to*to)*.5))
  const up=Math.max(0,(peak-from)/acc),down=Math.max(0,(peak-to)/acc)
  const coast=Math.max(0,(distance-up*(peak+from)*.5-down*(peak+to)*.5)/peak)
  const span=up+coast+down
  const section={length,duration,distance,from,to,peak,up,down,span}
  length+=distance;duration+=span
  return section
 })
 function at(t){
  if(t<=0)return {metres:0,speed:parts[0].from,accel:0}
  if(t>=duration)return {metres:length,speed:parts.at(-1).to,accel:0}
  let j=0
  while(j+1<parts.length&&parts[j+1].duration<t)j++
  const a=parts[j],p=t-a.duration,left=a.span-p
  if(p<a.up){
   const r=motionRamp(a.peak-a.from,a.up,a.up*2,p,.241)
   return {metres:a.length+p*a.from+r.metres,speed:a.from+r.speed,accel:r.accel}
  }
  if(left<a.down){
   const r=motionRamp(a.peak-a.to,a.down,a.down*2,left,.241)
   return {metres:a.length+a.distance-left*a.to-r.metres,speed:a.to+r.speed,accel:-r.accel}
  }
  return {metres:a.length+p*a.peak-.5*a.up*(a.peak-a.from),speed:a.peak,accel:0}
 }
 return {duration,length,at}
}
