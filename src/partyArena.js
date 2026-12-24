import {sum,unit,len,delta,dist,clamp,dot,lerp,look} from './partyTracks.js'
import {publicBird} from './partyRules.js'
// Ordinary game coordinates, in metres. Avoid walls, high foliage and cables.
export const arenas=[
 {id:0,name:'Между диваном и кухней',bounds:[-4.47,-.02,-4.16,4.36,3.28,2.08],center:[-.18,1.54,-1.22],
  radii:[3.81,.62,2.48],scale:1,hit:.208,speed:9.16,gravity:2.74,grab:.58,high:3.06,
  seats:[[-.28,1.68,1.52],[-.23,1.82,-3.81],[3.84,1.93,-2.44],[-3.95,1.54,.53],[-3.85,1.79,-3.26],[3.86,1.63,.94]]},
 {id:1,name:'В небе над Невой',bounds:[-27,.28,-98,24,26,-72],center:[-1.4,10.6,-85.1],
  radii:[21.2,5.15,11.14],scale:5.25,hit:.76,speed:41,gravity:8.51,grab:2.74,high:23.31,
  seats:[[-2.3,8.31,-73.54],[-1.09,10.65,-96.26],[18.55,12.27,-91.63],[-22.85,11.4,-77.42],[-19.46,8.4,-93.88],[19.2,8.84,-76.85]]},
 {id:2,name:'Над заводью',bounds:[-8.41,.23,-4.38,4.3,12.25,10.79],center:[-2.23,5.15,3.18],
  radii:[5.21,2.16,6.52],scale:2.09,hit:.345,speed:18.55,gravity:4.5,grab:1.33,high:11.28,
  seats:[[-2.13,5.12,9.39],[-2.85,5.68,-2.49],[2.26,6.61,-1.48],[-6.76,4.42,6.94],[-6.65,4.95,-1.4],[2.07,6.25,8.15]]}
]
export const tau=Math.PI*2
export const publicHeight=u=>publicBird.height[u.m?.bird??u.bird]||.28
export const chest=u=>sum(u.p,[0,publicHeight(u)*.62,0])
export const pointAt=(arena,p)=>look(delta(arena.center,p))
export const magazine=8
export const reloadDuration=1690
export const reloadWindow=[.49,.743]
export const reloadTimes=(m,now)=>clamp(1-(m.reload-now)/reloadDuration)
export const reloadPerfect=(m,now)=>m.reload>now&&reloadTimes(m,now)>=reloadWindow[0]&&reloadTimes(m,now)<=reloadWindow[1]
export const battleLimit=6
export function botCircle(arena,t,offset=0,shrink=1){
 const [cx,cy,cz]=arena.center,[a,b,c]=arena.radii
 const curve=.773+.153*Math.sin(2*t+offset),depth=.857+.122*Math.cos(3*t+offset)
 return [cx+a*shrink*Math.cos(t)*curve,cy+b*(.578*Math.sin(t*2.23+offset)+.224*Math.cos(1.4*t)),cz+c*shrink*Math.sin(t)*depth]
}
export function outerPoint(arena,t){
 const [cx,cy,cz]=arena.center,[a,b,c]=arena.radii
 return [cx+a*Math.cos(t),cy+b*(.31+.24*Math.sin(t*2)+.3*Math.sin(t*4)),cz+c*Math.sin(t)]
}
export function shotPos(arena,seed,now){
 const dt=Math.max(0,(now-seed.at)/1000),q=sum(seed.from,seed.vel,dt)
 q[1]-=.5*arena.gravity*dt*dt
 return q
}
export function targetRay(arena,src,target,velocity,flightFactor=1){
 let q=target
 for(let i=0;i<3;i++){
  const t=dist(src,q)/arena.speed
  q=sum(target,velocity,t*flightFactor)
  q[1]+=.5*arena.gravity*t*t
 }
 return q
}
export function sweptHit(p,q,center,radius,previous=center){
 const from=delta(p,previous),d=delta(delta(q,p),delta(center,previous))
 const t=clamp(-dot(from,d)/(dot(d,d)||1))
 return len(sum(from,d,t))<=radius?t:null
}
export function launchCone(d,amount){
 const horizontal=unit([-d[2],0,d[0]])
 const vertical=[-d[1]*d[0],1-d[1]*d[1],-d[1]*d[2]]
 const pack=[d]
 if(amount>1)for(let i=0;i<amount-1;i++){
  const t=i*tau/(amount-1)
  pack.push(unit(sum(sum(d,horizontal,.104*Math.cos(t)),vertical,.081*Math.sin(t))))
 }
 return pack
}
export function balloonPos(arena,b,now){
 const alpha=clamp((now-b.since)/b.period)
 const initial=outerPoint(arena,b.yaw),goal=arena.center
 const scale=arena.scale,t=alpha*tau
 const wobble=amount=>amount*Math.sin(t*1.5+b.id)*Math.sin(Math.PI*alpha)
 const pos=lerp(initial,goal,alpha)
 const rise=(b.kind===2?.47:.21)
 pos[1]+=.21*scale*(1-alpha)+wobble(rise)*scale
 const rocking=b.kind===2?.831:.45
 pos[0]+=wobble(rocking)*scale*Math.sin(b.yaw)
 pos[2]-=wobble(rocking)*scale*Math.cos(b.yaw)
 // Knitted lampshade at the far end of the kitchen.
 if(arena.id===0){
  const near=clamp(1-Math.max(Math.abs(pos[0]-2.79)-.42,Math.abs(pos[2]-.12)-.54,0)/.63)
  pos[1]=Math.min(pos[1],3.03-1.105*near)
  pos[1]=Math.min(pos[1],2.57)
 }
 return pos
}
export const balloonRadius=(arena,b)=>arena.scale*(b.kind===1?.37:.329)
export const foodAt=(arena,now)=>sum(arena.center,[0,arena.scale*(.037+.07*Math.sin(now*.00276)),0])
export function playArea(arena,pad=0){
 const b=arena.bounds
 return [b[0]+pad,b[1],b[2]+pad,b[3]-pad,b[4],b[5]-pad]
}
