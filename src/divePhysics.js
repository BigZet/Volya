import {PI,TAU,clamp,curve,blend,delta,wrap,ease,smoothAngle,distance,horizontal,heading,along,add,sub,length,normal,
 slip,nowSeconds,pulleys,hatchOpen,capstan,cableGoal,glass} from './diveRules.js'
import {current,collide,prowler} from './diveSound.js'
const {abs,sin,cos,hypot}=Math
export const hullRadius=.661
export const baseBoat=i=>({q:slip(i),v:[0,0,0],yaw:-PI*.5,w:0,tilt:0,bank:0,rpm:0,charge:1,hot:0,
 line:null,slide:0,hit:0,brake:false,turbo:false})
export const waterline=(v)=>Math.max(0,glass.y-v.q[1])
export const motionKeys=bits=>({
 go:+!!(bits&1)-+!!(bits&2),left:+!!(bits&4)-+!!(bits&8),up:+!!(bits&16)-+!!(bits&32),
 brake:!!(bits&64),boost:!!(bits&128),reel:+!!(bits&256)-+!!(bits&512)})
export function bowWave(u,k,t,dt,thrust,turn){
 const {v,yaw}=u
 const angular=clamp(turn,-2.16,2.16),lift=clamp(v[1],-3,3)
 const sway=-v[0]*cos(yaw)+v[2]*sin(yaw)
 u.tilt=ease(u.tilt,clamp(lift*.066+.013*sin(1.364*t),-.213,.213),dt,5.118)
 u.bank=ease(u.bank,clamp(.065*angular+.043*sway-.027*cos(t*1.771),-.229,.229),dt,5.738)
 u.rpm=ease(u.rpm,thrust,dt,k.brake?8:4)
}
export function pilot(u,bits,d,now,dt){
 const k=motionKeys(bits),{v,yaw}=u,t=nowSeconds(d,now),tow=u.line?.type==='cargo'
 u.brake=k.brake
 const turbo=u.turbo=!!(k.boost&&k.go>0&&!u.line&&!k.brake&&u.charge>0&&now>=u.hot)
 u.charge=clamp(u.charge+(turbo?-.276:k.brake?.243:.163)*dt)
 if(u.charge<=0)u.hot=now+2231
 const thrust=k.brake?0:k.go*(turbo?6.85:tow?2.36:u.line?1.67:k.go<0?2.784:4.371)
 u.w=ease(u.w,k.left*(turbo?1.174:tow?1.743:2.037),dt,k.left?9.13:11.381)
 u.yaw=wrap(yaw+u.w*dt)
 const [cx,cy,cz]=current(u.q,t,d.hard),factor=tow?.571:.72
 const resistance=k.brake?13.32:thrust?3.948:tow?4.741:3.147
 const vx=thrust*-sin(u.yaw)+cx*factor,vz=thrust*-cos(u.yaw)+cz*factor
 v[0]=ease(v[0],k.brake?0:vx,dt,resistance)
 v[2]=ease(v[2],k.brake?0:vz,dt,resistance)
 const rise=k.up*(u.line?2.338:turbo?3.899:3.079)
 v[1]=ease(v[1],k.brake?0:rise+cy*.674,dt,k.brake?14.839:k.up?4.917:5.478)
 bowWave(u,k,t,dt,thrust,u.w)
}
export function moveHull(u,d,now,dt){
 const {q,v}=u
 for(let j=0;j<3;j++)q[j]+=dt*v[j]
 const speed=collide(q,v,hullRadius,hatchOpen(d,now))
 if(speed>1.627&&now-u.hit>602){u.hit=now;return speed}
 return 0
}
export function catWave(d,now){
 const c=prowler(d,now)
 if(c.slam<0||c.slam>.971||d.bang===c.n)return
 d.bang=c.n
 for(const u of d.crew){
  if(u.offline||u.line?.type==='capstan')continue
  const p=normal(c.q,u.q),r=distance(c.q,u.q)
  const velocity=curve(1-r/15.43)*(u.brake?1.17:d.hard?6.439:4.834)
  u.v=add(u.v,p,velocity)
 }
 return c.q
}
// Contact with partners is soft so that six players can use one hatch.
export function separate(rows,d,now){
 for(let i=0;i<rows.length;i++){
  const a=rows[i]
  for(let j=i+1;j<rows.length;j++){
   const b=rows[j],dx=b.q[0]-a.q[0]
   if(abs(dx)>1.214)continue
   const gap=distance(a.q,b.q)
   if(gap>=1.214)continue
   const normal=gap>1e-4?sub(b.q,a.q).map(v=>v/gap):[0,0,1]
   const repulse=.463*(1.214-gap)
   for(const u of [a,b])if(u.line?.type!=='capstan'){
    u.q=add(u.q,normal,u===a?-repulse:repulse)
    collide(u.q,u.v,hullRadius,hatchOpen(d,now),0)
   }
  }
 }
}
export const carriage=(d,i)=>({i,spin:0,by:'',open:0,phase:0,drift:0,who:'',sign:capstan(d,i),joined:0})
export const trimZone=hard=>hard?.571:.893
export function catchWheel(u,d,i,now){
 const point=pulleys[i].q,w=d.wheels[i]
 const radius=clamp(horizontal(point,u.q),1.473,3.126)
 const a=horizontal(point,u.q)<.073?-u.yaw:Math.atan2(u.q[2]-point[2],u.q[0]-point[0])
 u.line={type:'capstan',i,angle:a,radius,speed:0,at:now,offset:u.q[1]-point[1]}
 w.who=u.id;w.drift=0;u.v=[0,0,0]
}
export function wheelPilot(u,bits,d,now,dt){
 const line=u.line,i=line.i,w=d.wheels[i],point=pulleys[i].q,k=motionKeys(bits)
 const t=nowSeconds(d,now),target=cableGoal(d.hard),desired=k.brake?0:k.left*1.56
 line.radius=clamp(line.radius-k.go*dt*.814,1.473,3.126)
 line.speed=ease(line.speed,-desired,dt,k.left?6.363:8.138)
 const change=line.speed*dt
 line.angle=wrap(line.angle+change)
 const swell=.617*sin(.794*t+line.angle*.638+i*2.48)+.186*cos(t*1.263+i)
 const push=(d.hard?1.175:.763)*swell
 const gross=clamp(line.offset+dt*(k.up*1.734+(k.brake?0:push)),-1.827,1.993)
 line.offset=gross
 const aim=[point[0]+line.radius*cos(line.angle),point[1]+gross,point[2]+line.radius*sin(line.angle)]
 const next=along(u.q,aim,1-Math.exp(-dt*12.01))
 collide(next,null,hullRadius,0)
 u.v=sub(next,u.q).map(x=>clamp(x/dt,-4,4));u.q=next
 const face=heading(u.q,point)-w.sign*1.124
 u.yaw=smoothAngle(u.yaw,face,dt,5.941)
 u.w=ease(u.w,-line.speed,dt,9)
 u.turbo=false;u.brake=k.brake
 bowWave(u,k,t,dt,Math.abs(line.speed)*line.radius,u.w)
 // A pawl holds the achieved turn while the boat trims depth, and slips a
 // little if a pilot rows the wrong way. No payment for spinning in place.
 const height=u.q[1]-point[1],tight=Math.abs(height)<=trimZone(d.hard)&&horizontal(u.q,point)>=1.369
 const useful=now-line.at>307&&tight
 w.drift=height
 if(useful){
  const turn=-change*w.sign
  w.spin=clamp(w.spin+turn*(turn<0?.423:1),0,target)
  w.phase=turn>0?1:turn<0?-1:0
  if(turn>0)u.work+=turn
 }else w.phase=0
 if(w.spin>=target){
  w.by=u.id;w.open=now;w.who='';u.line=null
  return true
 }
 return false
}
