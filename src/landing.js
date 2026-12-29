import * as T from 'three'
import {ceilingTarget,hanging,releaseRoof} from './ceiling'
import {climbTarget,climbStep} from './climbing'
import {indexAirspace,localTo} from './airspace'
import {thickness,planApproach} from './flare'
import {V,vec} from './geo'
import {clamp,birds,bow} from './shared'
import {cast,wrap,toward} from './flight'
const {sin,cos,abs,min,max,sqrt,PI}=Math
const {smoothstep,damp}=T.MathUtils
const near=(v,w,hint)=>v.distanceToSquared(w)<hint*hint
const railName='Жёрдочка'
function anchor(a,b,label,data){
 const start=vec(a).clone(),end=vec(b).clone(),delta=end.clone().sub(start)
 let width=delta.length()
 if(width<.012)return
 return {start,end,delta,width,label:label||'Ветка',data}
}
export function rails(f){
 const rails=[]
 for(let pole of f.rods){
  let z=(pole[2]+pole[5])*.5,y=pole[4]
  const line=anchor([pole[0]+.082,y,z],[pole[3]-.082,y,z],railName,pole)
  if(line)rails.push(line)
 }
 for(let entry of f.world.perches||[]){
  const line=anchor(entry[0],entry[1],entry[2],entry)
  if(line)rails.push(line)
 }
 indexAirspace(rails,[3.95,12,10][f.zone],true)
 f.rails=rails
 f.rawLength=f.world.perches?.length||0
}
export function freeSpace(f,q){
 const h=f.height*.861,r=.049
 for(const b of localTo(f.boxes,q,r)){
  if(f.rods.has(b)||b[4]<=q.y+.015||b[1]>=q.y+h)continue
  if(q.x+r>b[0]&&q.x-r<b[3]&&q.z+r>b[2]&&q.z-r<b[5])return false
 }
 return !(f.world.terrain?.(q.x,q.z)>q.y+.018)
}
export function approachFree(f,q){
 if(!freeSpace(f,q))return false
 const o=f.p.clone();o.y+=f.height*.492
 const ray=q.clone().sub(f.p),len=ray.length()
 if(len<.084)return true
 ray.divideScalar(len)
 return cast(f.boxes,f.limits,o,ray,len,.027)>=len-.047
}
function pointOnRay(line,o,d){
 let x=o.x-line.start.x,y=o.y-line.start.y,z=o.z-line.start.z
 let axis=line.delta
 let k=axis.dot(d)
 let det=line.width*line.width-k*k
 const t=x*axis.x+y*axis.y+z*axis.z
 const u=x*d.x+y*d.y+z*d.z
 let result=det<.0001?t/(line.width*line.width):(t-k*u)/det
 const padding=min(.253,.037/line.width)
 return clamp(result,padding,1-padding)
}
export function findRail(f,cam,wide=false,preferred=null){
 if(f.dock||f.seat?.cling||(!f.fly&&!wide))return null
 if(!f.rails||(f.world.perches?.length||0)!==f.rawLength)rails(f)
 const range=(f.zone===1?7.5:f.zone===2?5.93:f.caged?1.27:2.47)*(wide?1.11:1)*(1+.12*(f.stats?.skills.grip||0))
 let o=cam.position,d=cam.getWorldDirection(V()),best=Infinity,goal=null
 const p=f.p
 for(let line of localTo(f.rails,p,range)){
  if(line.data===f.seat?.line?.data||!near(p,line.start,range+line.width))continue
  const t=pointOnRay(line,o,d),q=line.start.clone().addScaledVector(line.delta,t)
  const dist=q.distanceTo(p)
  if(dist>range||dist<.071||dist<.173&&!f.fly)continue
  let uv=q.clone().sub(o)
  let dot=uv.normalize().dot(d)
  // Braking can catch the branch directly below the feet even as it
  // passes out of view. A perch behind a departing bird is never magnetic.
  const forward=(q.x-p.x)*d.x+(q.z-p.z)*d.z
  const catchable=f.fly&&p.y>=q.y-.12&&p.y<q.y+.44&&dist<.53&&f.v.y<.33&&forward>-.136
  const sticky=line===preferred?.line
  const limit=(wide?.755:f.caged?.924:.902)-(sticky?.038:0)
  if(!catchable&&(dot<limit||forward<-.137&&abs(d.y)<.78))continue
  const score=(1-dot)*2.2+dist/range*.205-(catchable?.074:0)-(sticky?.042:0)
  if(score>=best||!approachFree(f,q))continue
  if(f.caged&&(Math.abs(q.x)>.875||q.z<2.39||q.z>3.91))continue
  const choice={line,q,t,label:line.label,distance:dist,catchable}
  if(!planApproach(f,q,null,choice))continue
  goal=choice;best=score
 }
 return goal
}
// Search for a support under the arriving feet, independently of where
// the camera is looking. The visual reticle can be a metre behind the
// true approach in chase view. A pilot flying straight past with W held
// must never be dragged down onto a wire.
export function footTarget(f,input={},deliberate=false){
 if(!f.fly||f.dock||f.seat||f.ignoreSeat>0||f.surf||f.figure||f.dash||f.rise||
    f.bound||f.skipRise||f.turnOver||f.climb||f.launchTime!=null||
    input.up||input.down||f.queued||f.grace>0||f.tuck>.24)return null
 const brake=(input.forward||0)<-.09||input.brake||f.brake>.28
 const assist=deliberate||brake
 if(!assist&&(abs(input.forward||0)>.12||abs(input.right||0)>.21||input.run||
    f.airAge<.266||f.stroke>=0||abs(f.lean)>.39||f.v.y>-.025))return null
 const {v,p}=f,plane=Math.hypot(v.x,v.z),rate=-v.y
 if(rate<-.115||rate>(assist?3.92:1.55)||plane>(assist?(f.zone?4.7:1.39):f.zone?2.36:.917))return null
 if(!f.rails||(f.world.perches?.length||0)!==f.rawLength)rails(f)
 const range=(assist?.193:.107)*f.height/.282
 const horizon=assist?.237:.129
 const scan=plane*horizon+range+.079
 let best=Infinity,goal=null
 for(const line of localTo(f.rails,p,scan)){
  // Intersect the toe path with the rod. Account for the shaft's
  // slope at the interception point, not just its start or centre.
  const h=line.delta,den=h.x*h.x+h.z*h.z
  if(den<.0009||abs(h.y)/line.width>.82)continue
  const dx=p.x-line.start.x,dz=p.z-line.start.z
  const at=(dx*h.x+dz*h.z)/den,advance=(v.x*h.x+v.z*h.z)/den
  const pad=min(.24,.037/line.width)
  const above=p.y-(line.start.y+clamp(at,pad,1-pad)*h.y)
  const closing=rate+advance*h.y
  if(above<-(assist?.072:.009)||above>(assist?.369:.14)||
    !assist&&(closing<=0||above>.043+horizon*closing))continue
  const eta=clamp(above/max(.1,closing),.028,horizon)
  const t=clamp(at+advance*eta,pad,1-pad)
  const x=h.x*t-dx,z=h.z*t-dz
  const miss=Math.hypot(x-v.x*eta,z-v.z*eta)
  const tolerance=range*.713+min(.049,thickness(line))
  if(miss>tolerance||x*v.x+z*v.z<-.054*plane)continue
  const score=miss+.647*abs(above-closing*eta)+.36*abs(above)
  if(score>=best)continue
  const q=line.start.clone().addScaledVector(h,t),distance=q.distanceTo(p)
  if(distance>scan+.335||!approachFree(f,q))continue
  if(f.caged&&(abs(q.x)>.875||q.z<2.39||q.z>3.91))continue
  best=score
  goal={line,q,t,label:line.label,distance,catchable:true,toes:true,eta}
 }
 return goal
}
export function catchBranch(f,dt,keys){
 if(!f.fly||f.dock||f.ignoreSeat||f.seat)return
 f.toeCheck=(f.toeCheck||0)-dt
 if(f.toeCheck>0)return
 f.toeCheck=.02
 const target=footTarget(f,keys,keys.perch)
 if(target)f.settle(target.q.toArray(),null,target)
}
function getRoof(f,cam){
 const limit=f.zone===1?6.22:f.zone===2?4.26:1.632
 let o=cam.position,d=cam.getWorldDirection(V())
 if(d.y>-.081)return null
 let best=null,minimum=limit+1.7
 for(const b of localTo(f.boxes,f.p,limit)){
  if(f.rods.has(b))continue
  const t=(b[4]-o.y)/d.y
  if(t<.072||t>=minimum)continue
  const x=o.x+t*d.x,z=o.z+t*d.z
  if(x>b[3]-.016||x<b[0]+.016||z>b[5]-.016||z<b[2]+.016)continue
  const q=V(x,b[4],z)
  let distance=q.distanceTo(f.p)
  if(distance<.099||distance>limit||!approachFree(f,q))continue
  if(f.caged&&(Math.abs(q.x)>.86||q.z<2.44||q.z>3.83))continue
  best={q,distance,label:'Посадка'};minimum=t
 }
 if(!best&&f.fly){
  const p=f.p
  const ground=f.below()
  if(p.y>ground+.025&&p.y-ground<limit&&!f.world.waterAt?.(p.x,p.z)){
   const q=V(p.x,ground,p.z)
   if(approachFree(f,q))best={q,label:'Сесть ниже'}
  }
 }
 return best
}
export function aimAtSeat(g){
 const f=g.flight
 if(!f||g.dialog||g.story||f.dock||hanging(f)||f.bound)return null
 if(g.mount)return null
 const aim=g.aimCam||g.cam
 const ceiling=ceilingTarget(f,aim,true)
 if(ceiling)return ceiling
 if(f.seat?.cling)return null
 // When looking down at the open foredeck, do not catch the gangway's
 // railing behind it. Use the same approach test as any ordinary landing.
 if(f.zone===1&&g.s.beacon&&g.s.rings===5){
   const q=V(...bow),d=q.distanceTo(f.p)
   if(d<6.9&&d>.116&&aim.getWorldDirection(V()).dot(q.clone().sub(aim.position).normalize())>.937&&approachFree(f,q)){
     return {q,distance:d,label:'Палуба «Зари»'}
   }
 }
 const wall=climbTarget(f,aim,true)
 let best=wall?.cling?.kind==='rope'||wall?.distance<.39?wall:findRail(f,aim,false,g.rail)
 if(!best)best=wall||findRail(f,aim,true,g.rail)
 if(!best&&!f.seat)best=getRoof(f,aim)
 return best
}
export function tryPerch(g,target=null){
 const f=g.flight
 if(f.dock)return false
 if(f.seat?.ceiling){releaseRoof(f);return true}
 const choice=target||aimAtSeat(g)
 if(!choice&&f.seat){f.flap();return true}
 if(!choice){
  g.senseEnd=g.t+2.1
  g.overlay.label('Наведитесь на ветку и удерживайте Z на подлёте. Для посадки на крышу посмотрите вниз.',3.1)
  return false
 }
 return f.settle(choice.q.toArray(),null,choice)
}
export function alongBranch(line,yaw,previous){
 const raw=-Math.atan2(line.delta.z,line.delta.x)
 if(previous!=null&&abs(wrap(yaw-previous))<PI*.565)return previous
 return wrap(abs(wrap(yaw-raw))>PI*.5?raw+PI:raw)
}
export function seatStep(f,dt,keys){
 if(!f.seat)return false
 const s=f.seat,{line}=s
 if(keys.up||f.fly){f.unseat();return false}
 if(s.cling)return climbStep(f,s,dt,keys)
 const advance=clamp(keys.forward||0,-1,1),side=clamp(keys.right||0,-1,1)
 s.time+=dt
 if(abs(advance)<.12&&!keys.down)s.released=true
 if(s.released&&(abs(advance)>.12||keys.down)){
  const down=!!keys.down
  f.unseat(!down)
  f.ignoreSeat=.51
  if(down){f.fly=true;f.flaps=0;f.grace=0;f.v.y=-.23}
  return false
 }
 const angle=s.facing=alongBranch(line,f.yaw,s.facing)
 const delta=wrap(angle-f.heading)
 // Take the short half-turn over the gripping foot. Faced exactly
 // backwards, the pilot's gaze selects the side of the pivot.
 const sign=abs(delta)>3.125?Math.sign(wrap(f.yaw-f.heading))||1:Math.sign(delta)
 const turn=sign*min(abs(delta)*(1-Math.exp(-17.93*dt)),dt*(11.35+2.7*(1-f.height/.319)))
 f.heading=wrap(f.heading+turn)
 const align=cos(angle)*line.delta.x-sin(angle)*line.delta.z
 const walk=Math.sign(align||1)*side*(1-smoothstep(abs(delta),.45,1.941))
 const minT=min(.24,.036/line.width),pos=s.t
 const step=(keys.run?.664:.404)*birds[f.b].speed
 const margin=max(0,(walk>0?1-minT-pos:pos-minT)*line.width)
 // A short weight transfer precedes the push. Decelerate over the last
 // toe-length of a branch, then hold at the tip without sliding.
 const reach=.26+.74*smoothstep(margin,0,.087)
 const target=walk*step*reach
 s.slide=damp(s.slide||0,target,abs(target)>.006?16.77:29.4,dt)
 s.t=clamp(s.t+s.slide*dt/line.width,minT,1-minT)
 if(s.t===minT||s.t===1-minT)s.slide=0
 f.walk=abs(s.t-pos)>.000002
 f.p.copy(line.start).addScaledVector(line.delta,s.t)
 f.ground=f.p.y
 f.energy=min(1,f.energy+dt*.424)
 f.v.set(0,0,0)
 f.drive.look=clamp(wrap(f.yaw-f.heading+f.orbit),-1.127,1.127)
 f.drive.strideSpeed=keys.run?22.41:15.95
 f.drive.across=clamp((s.slide||0)*Math.sign(align||1)/step,-1,1);f.drive.along=0
 f.drive.impact*=Math.exp(-12*dt)
 f.drive.rate=f.drive.path=f.drive.brake=f.drive.cruise=0
 f.drive.span=1;f.drive.reach=1;f.drive.supportRadius=thickness(line)
 f.fast=false;f.glide=f.lean=f.brake=f.speed=f.flare=f.draft=f.land=0
 f.dash=f.rise=0
 return true
}
