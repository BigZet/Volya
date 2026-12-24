import * as T from 'three'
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
 f.rails=rails
 f.rawLength=f.world.perches?.length||0
}
export function freeSpace(f,q){
 const h=f.height*.861,r=.049
 for(const b of f.boxes){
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
export function findRail(f,cam,wide=false){
 if(f.dock||f.seat||(!f.fly&&!wide))return null
 if(!f.rails||(f.world.perches?.length||0)!==f.rawLength)rails(f)
 const range=(f.zone===1?7.5:f.zone===2?5.93:f.caged?1.27:2.47)*(wide?1.11:1)*(1+.12*(f.stats?.skills.grip||0))
 let o=cam.position,d=cam.getWorldDirection(V()),best=Infinity,goal=null
 const p=f.p
 for(let line of f.rails){
  if(!near(p,line.start,range+line.width))continue
  const t=pointOnRay(line,o,d),q=line.start.clone().addScaledVector(line.delta,t)
  const dist=q.distanceTo(p)
  if(dist>range||dist<.071||dist<.173&&!f.fly)continue
  let uv=q.clone().sub(o)
  let dot=uv.normalize().dot(d)
  const catchable=f.fly&&p.y>=q.y-.15&&p.y<q.y+.43&&dist<.53&&f.v.y<.33
  const limit=wide?.607:.881
  if(!catchable&&(dot<limit||f.caged&&!wide&&dot<.918))continue
  const score=(1-dot)*2.2+dist/range*.18-(catchable?.063:0)
  if(score>=best||!approachFree(f,q))continue
  if(f.caged&&(Math.abs(q.x)>.875||q.z<2.39||q.z>3.91))continue
  goal={line,q,t,label:line.label,distance:dist,catchable};best=score
 }
 return goal
}
function getRoof(f,cam){
 const limit=f.zone===1?6.22:f.zone===2?4.26:1.632
 let o=cam.position,d=cam.getWorldDirection(V())
 if(d.y>-.081)return null
 let best=null,minimum=limit+1.7
 for(const b of f.boxes){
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
 if(!f||g.dialog||g.story||f.seat||f.dock)return null
 if(g.mount)return null
 const aim=g.aimCam||g.cam
 // When looking down at the open foredeck, do not catch the gangway's
 // railing behind it. Use the same approach test as any ordinary landing.
 if(f.zone===1&&g.s.beacon&&g.s.rings===5){
   const q=V(...bow),d=q.distanceTo(f.p)
   if(d<6.9&&d>.116&&aim.getWorldDirection(V()).dot(q.clone().sub(aim.position).normalize())>.937&&approachFree(f,q)){
     return {q,distance:d,label:'Палуба «Зари»'}
   }
 }
 let best=findRail(f,aim,true)
 if(!best)best=getRoof(f,aim)
 return best
}
export function tryPerch(g,target=null){
 const f=g.flight
 if(f.seat){
  f.unseat(true);f.flap();return true
 }
 if(f.dock)return false
 const choice=target||aimAtSeat(g)
 if(!choice){
  g.senseEnd=g.t+2.1
  g.overlay.label('Посмотрите на ветку или вниз на край площадки и подлетите ближе.',3)
  return false
 }
 return f.settle(choice.q.toArray(),null,choice)
}
export function seatStep(f,dt,keys){
 if(!f.seat)return false
 const s=f.seat,{line}=s
 if(keys.up||f.fly){f.unseat();return false}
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
 const raw=-Math.atan2(line.delta.z,line.delta.x)
 let desired=wrap(f.yaw-raw)
 const angle=wrap(abs(desired)>PI*.5?raw+PI:raw)
 f.heading=toward(f.heading,angle,15.4,dt)
 const align=cos(angle)*line.delta.x-sin(angle)*line.delta.z
 const walk=Math.sign(align||1)*side
 const step=(keys.run?.664:.404)*birds[f.b].speed
 const minT=min(.24,.036/line.width),pos=s.t
 s.t=clamp(s.t+walk*dt*step/line.width,minT,1-minT)
 f.walk=abs(s.t-pos)>.000002
 f.step+=dt*(keys.run?19:12)*Number(f.walk)
 f.p.copy(line.start).addScaledVector(line.delta,s.t)
 f.ground=f.p.y
 f.energy=min(1,f.energy+dt*.424)
 f.v.set(0,0,0)
 f.drive.look=clamp(wrap(f.yaw-f.heading+f.orbit),-1.127,1.127)
 f.drive.strideSpeed=keys.run?22.41:15.95
 f.drive.across=side;f.drive.along=0
 f.drive.impact*=Math.exp(-12*dt)
 f.drive.rate=f.drive.path=f.drive.brake=f.drive.cruise=0
 f.drive.span=1
 f.fast=false;f.glide=f.lean=f.brake=f.speed=f.flare=f.draft=f.land=0
 f.dash=f.rise=0
 return true
}
