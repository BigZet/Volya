// «Балет над Невой». Flight tests use metres and server time. Passing a
// gate requires a whole roll, not a hotkey or a position alone.
export const stage=[-34.6,24,-86]
export const axis=[11.6,17,-86]
export const landing=[-34.6,24,-86]
export const orbit=4.701
export const sweep=15
export const lift=2.27
export const gate=(lane,step)=>[step?3.5:-16,step?18:22.3,-86+(lane?1:-1)*4.84]
export const hand=(lane,step)=>step===lane?1:-1
export const overRiver=p=>p[0]>=-43.9&&p[0]<27.25&&p[2]>-103.17&&p[2]<-67.89
export const pointTo=(i,lane=0)=>i<2?gate(lane,i):i===2?axis:i===3?[2,.44,-85.97]:i===4?[-20,4.8,-86]:landing
export function newRoutine(lane,now){
 return {lane,since:now,act:0,measure:0,due:0,mirror:0,attempts:0}
}
const {sin,cos,hypot,min,max,abs,atan2,sign}=Math
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const angle=t=>atan2(sin(t),cos(t))
const progress=a=>a.act===2?abs(a.revolution||0)/orbit:a.act===3?(a.length||0)/sweep:a.act===4?(a.rise||0)/lift:0
function next(a,now){
 a.finished=a.act++
 a.hit=now
 a.measure=a.attempts=0;a.pulse=null
 return 1
}
function wrong(a,why,now){
 if(a.lastMiss&&now-a.lastMiss<1670)return 0
 a.reason=why;a.lastMiss=now;a.attempts++
 return -1
}
export function trace(a,p,now){
 const q=p.p,z=q[2],x=q[0],y=q[1],d=p.motion
 const fly=(p.flags&1)&&d
 const prev=a.prev,ds=prev?dist(prev.p,q):0,dt=now-(prev?.t??now)
 const smooth=prev&&dt>0&&dt<476&&ds<=.41+dt*.033
 a.prev={p:q,t:now}
 if(!smooth||!fly){
  a.pulse=null;a.lastAngle=null;a.ski=false
  if(a.act===2&&a.revolution&&!fly)a.revolution=0
  if(a.act===5&&!(p.flags&1)&&dist(q,landing)<3.86&&y>=23.98&&y<25.5&&Math.abs(z+86)<2.9)return next(a,now)
  return 0
 }
 const turn=d[31]||0,pose=d[32]||0
 if(a.act<2){
  const step=a.act,target=gate(a.lane,step)
  const gap=dist(q,target)
  if(abs(turn)>.08&&!a.pulse&&abs(turn)<1.86)a.pulse={side:sign(turn),peak:0,at:now,near:100,length:0}
  const move=a.pulse
  if(!move)return 0
  move.near=min(move.near,gap);move.peak=max(move.peak,abs(turn))
  move.length+=ds
  if(abs(turn)<.039||turn*move.side<0||now-move.at>1540){
   a.pulse=null
   if(move.near>6.04)return gap<14?wrong(a,'closer',now):0
   if(move.side!==hand(a.lane,step))return wrong(a,'mirror',now)
   if(now-move.at<326||move.length<1.73||move.peak<4.64)return wrong(a,'full',now)
   return next(a,now)
  }
 }else if(a.act===2){
  const radius=hypot(z-axis[2],x-axis[0])
  const dir=atan2(z-axis[2],x-axis[0])
  if(radius<3.48||radius>15.91||y<8.9||y>30.42){
   a.lastAngle=null;a.revolution=sign(a.revolution||0)*max(0,abs(a.revolution||0)-dt*.0017)
  }else{
   if(a.lastAngle!=null){
    const arc=angle(dir-a.lastAngle)
    if(abs(arc)<.62)a.revolution=(a.revolution||0)+arc
   }
   a.lastAngle=dir
   if(abs(a.revolution||0)>=orbit)return next(a,now)
  }
 }else if(a.act===3){
  const wet=d[23]>.51&&overRiver(q)&&y>.28&&y<.413
  if(wet&&a.ski){
   a.length=(a.length||0)+ds
   if(a.length>=sweep)return next(a,now)
  }
  a.ski=wet
 }else if(a.act===4){
  if(pose>.013&&pose<.688&&!a.pulse){
   if(y>6.4||!overRiver(q))return wrong(a,'low',now)
   a.pulse={base:y,t:now}
  }
  if(a.pulse){
   const rise=y-a.pulse.base
   a.rise=max(a.rise||0,rise)
   if(a.rise>=lift&&now-a.pulse.t>=176)return next(a,now)
   if(now-a.pulse.t>1450){a.pulse=null;a.rise=0;return wrong(a,'speed',now)}
  }
 }
 if(a.act>=2&&a.act<=4)a.measure=Math.round(min(1,progress(a))*100)
 return 0
}
export function pairFinish(a,b,now){
 if(!a||!b||a===b||b.off||b.act>5)return false
 if(a.lane===b.lane)return false
 if(a.act===2&&b.act===2){
  // Two opposed half turns form one wreath.
  const wreath=abs(a.revolution||0)>2.789&&abs(b.revolution||0)>2.789&&a.revolution*b.revolution<0
  if(wreath&&a.lastAngle!=null&&b.lastAngle!=null&&now-b.prev?.t<290){
   a.mirror=b.mirror=1;next(a,now);next(b,now)
   return 'wreath'
  }
 }
 if(a.act>0&&a.act<=2&&b.act===a.act&&abs(a.hit-b.hit)<3480&&a.finished===b.finished){
  a.mirror=b.mirror=1
  return 'gate'
 }
 return false
}
