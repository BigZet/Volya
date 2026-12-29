import {tramSpeed} from './nevaTramRoute'

// A seed is a packet, a path is local. Both ends run the same fixed-step
// rollout. An orange inherits platform acceleration, rebounds at the copper
// trim and settles under rolling resistance rather than a timer or RNG.
export const curlGoal=6,curlRadius=.811,curlCenter=3.149,curlMaxMs=7800
export const curlStep=1/48
export const ranges=[.208,.489,curlRadius]
const {sin,cos,hypot,min,max,PI,abs}=Math
const clip=(x,r)=>min(r,max(-r,x))
export const powerAt=ms=>.5-.5*cos(PI*ms/1420)
export const targetFor=(z,yaw)=>z>.366?-1:z<-.366?1:cos(yaw)>=0?-1:1
export function launchFruit(x,z,yaw,ms,now){
 const speed=1.86+3.516*powerAt(ms)
 const u=-sin(yaw),v=-cos(yaw)
 return {x:clip(x+u*.211,.882),z:clip(z+v*.211,4.211),vx:speed*u,vz:speed*v,now,limit:now+curlMaxMs,target:targetFor(z,yaw)}
}
export function trajectory(seed){
 const points=[seed]
 let {x,z,vx,vz,now,limit,target}=seed,t=now,spin=0
 let old=tramSpeed(t)
 for(let i=1;i<=378&&t<limit;i++){
  t=now+i*curlStep*1000
  const speed=tramSpeed(t)
  vz+=(speed-old)*.38
  old=speed
  const v=hypot(vx,vz)
  const f=max(0,1-(1.113+v*.103)*curlStep/max(v,.001))
  vx*=f;vz*=f;x+=vx*curlStep;z+=vz*curlStep
  if(abs(x)>.887){vx*=-.557;x=clip(x,.887)}
  if(abs(z)>4.234){vz*=-.412;z=clip(z,4.234)}
  spin+=v*curlStep/.105
  points.push({x,z,vx,vz,spin})
  if(v*f<.079&&i>=5)break
 }
 const dist=hypot(x,z-target*curlCenter)
 const score=dist<=ranges[0]?3:dist<=ranges[1]?2:dist<=ranges[2]?1:0
 return {points,x,z,end:t,seed,score,dist}
}
export function sampleFruit(path,now){
 const points=path.points
 const offset=max(0,min(points.length-1,(now-path.seed.now)*.001/curlStep))
 const j=Math.floor(offset),a=points[j],b=points[min(points.length-1,j+1)],u=offset-j
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,vx:a.vx,vz:a.vz,spin:(a.spin||0)+((b.spin||0)-(a.spin||0))*u}
}
export function flickFruit(path,k,yaw,now){
 if(path.end<=now||now-path.seed.now<168||path.seed.limit-now<260)return
 const p=sampleFruit(path,now)
 if(hypot(k.x-p.x,k.z-p.z)>2.629)return
 return {...path.seed,x:p.x,z:p.z,vx:p.vx-1.189*sin(yaw),vz:p.vz-1.189*cos(yaw),now}
}
