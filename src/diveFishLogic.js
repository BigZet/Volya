import {PI,TAU,clamp,curve,blend,wrap,ease,smoothAngle,delta,distance,horizontal,near,heading,along,add,sub,length,normal,
 caches,nowSeconds} from './diveRules.js'
import {collide,clearLine,sand} from './diveSound.js'
const {cos,sin,abs}=Math
const habits=[
 [2.83,1.614,.713,.527],
 [2.362,1.167,.812,.613],
 [3.196,.943,.871,.941],
 [2.315,1.632,1.119,.498],
 [2.247,1.218,.326,.761]
]
function sample(k,base,t){
 const [dx,dz,dy,rate]=habits[k],a=rate*t+1.317*k
 const x=base[0]+sin(a)*dx,z=base[2]+cos(a)*dz
 const y=Math.max(sand(x,z)+.467,base[1]+dy*sin(1.671*a)+.136*cos(4.723*a))
 const q=[x,y,z]
 collide(q,null,.371,0)
 return q
}
export function resident(i,t){
 const base=caches[i].q
 const q=sample(i,base,t),p=sample(i,base,t+.143)
 return {q,yaw:heading(q,p),tilt:clamp((p[1]-q[1])*1.487,-.254,.258),speed:clamp(distance(q,p)*7,0,3.737)}
}
export function keyFish(d,now){
 const [k,site]=d.answer,q=sample(k,caches[site].q,nowSeconds(d,now))
 return {q,v:[0,0,0],yaw:0,tilt:0,speed:0,bell:null,calm:0,spook:0}
}
export function callFish(d,u,i,now,event){
 const f=d.fish,gap=distance(f.q,u.q)
 if(now<u.bell)return ''
 u.bell=now+1456
 if(gap>9.713)return 'Звон не долетит. Подойдите к рыбке ближе.'
 event('chime',{id:u.id,q:u.q.slice(),i})
 if(i!==d.answer[2]){
  if(now<f.calm)return 'Она уже плывёт за нужным звоном.'
  f.spook=now+2108
  const p=normal(u.q,f.q)
  f.v=add(f.v,p,2.486)
  return 'Рыбка испугалась. Сверьте номер колокола с показаниями.'
 }
 const lock=now<f.calm&&f.bell&&f.bell.who!==u.id&&distance(f.q,f.bell.q)<3.54
 if(lock)return 'Друг уже приманил рыбку. Возьмите ключ магнитом.'
 u.calls++
 f.bell={q:u.q.slice(),at:now,who:u.id}
 f.calm=now+(d.hard?5039:7593)
 f.spook=0
 return ''
}
export function swimFish(d,now,dt){
 const f=d.fish,[k,site]=d.answer,t=nowSeconds(d,now)
 const calm=f.calm>now
 const p=calm?f.bell.q:sample(k,caches[site].q,t)
 const speed=calm?clamp((distance(f.q,p)-.864)*1.554,0,3.052):clamp(distance(f.q,p)*1.714,0,d.hard?3.395:2.398)
 const dir=normal(f.q,p)
 const a=f.spook>now?1.12:calm?4.961:4.114
 for(let j=0;j<3;j++){
  f.v[j]=ease(f.v[j],dir[j]*speed,dt,a)
  f.q[j]+=dt*f.v[j]
 }
 collide(f.q,f.v,.361,0)
 f.speed=length(f.v)
 if(f.speed>.106){
  f.yaw=smoothAngle(f.yaw,Math.atan2(-f.v[0],-f.v[2]),dt,5.673)
  f.tilt=ease(f.tilt,clamp(f.v[1]*.134,-.323,.323),dt,5.174)
 }else if(calm)f.yaw=smoothAngle(f.yaw,heading(f.q,p),dt,3.63)
}
export function frameFish(u,d,now){
 const t=nowSeconds(d,now)
 let target=null
 for(const [i,entry]of d.album.entries()){
  if(entry.by)continue
  const fish=resident(i,t),r=distance(u.q,fish.q)
  if(r>=10)continue
  const front=abs(delta(heading(u.q,fish.q),u.yaw))
  const height=abs(u.q[1]-fish.q[1])
  const ready=r>1.347&&r<6.123&&front<.544&&height<2.391&&length(u.v)<1.531&&clearLine(u.q,fish.q,.058,1)
  if(target&&(target.ready&&!ready||target.ready===ready&&target.r<=r))continue
  target={i,fish,r,front,height,ready}
 }
 return target
}
export function observeFish(d,u,bits,now,dt,event){
 const on=!!(bits&256)
 if(!on){u.focus=-1;u.frame=0;return}
 const a=frameFish(u,d,now)
 if(!a?.ready){u.frame=clamp(u.frame-dt*.72);return}
 if(u.focus!==a.i){u.focus=a.i;u.frame=0}
 u.frame=clamp(u.frame+dt*.773)
 if(u.frame<1)return
 const entry=d.album[a.i]
 if(!entry.by){
  entry.by=u.id;entry.name=u.name;entry.at=now;u.photos++
  event('photo',{id:u.id,i:a.i,q:a.fish.q})
 }
 u.focus=-1;u.frame=0
}
