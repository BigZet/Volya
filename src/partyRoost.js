import {sum,dist,delta,lerp,dot,clamp,unit} from './partyTracks.js'
import {arenas} from './partyArena.js'

export const peakReach=[1.81,7.84,3.75]
export const gustReach=[2.56,12.3,5.45]
export const chargeDuration=635
export const blockDuration=685
export const peakRounds=17700
export const poleColor=[0xffc964,0x76ebd1,0xe56c52]
export function pole(q,width,yaw=0,label='Антенна'){
 const dir=[Math.cos(yaw),0,-Math.sin(yaw)]
 return {q,width,yaw,label,start:sum(q,dir,-width*.5),end:sum(q,dir,width*.5),dir}
}
export const perches=arenas.map((f,z)=>{
 const w=[1.91,4.03,2.58][z]
 const q=f.center
 const left=[q[0]-f.radii[0]*.63,q[1]+f.radii[1]*.81,q[2]-f.radii[2]*.57]
 const right=[q[0]+f.radii[0]*.64,q[1]-f.radii[1]*.34,q[2]+f.radii[2]*.42]
 const end=[q[0]+f.radii[0]*.56,q[1]+f.radii[1]*.52,q[2]-f.radii[2]*.64]
 return [pole(q.slice(),w,0,'Центр'),pole(left,w,-.152,'Запад'),pole(right,w,.17,'Восток'),pole(end,w,-.1,'Север')]
})
export function slotPoint(pole,index,count){
 const coef=count<=1?0:((index%count)-(count-1)*.5)*Math.min(.47,pole.width/(count+.13))
 return sum(pole.q,pole.dir,coef)
}
export function onWire(pole,q,pad=.142){
 const t=clamp(dot(delta(q,pole.start),pole.dir),0,pole.width)
 return dist(q,sum(pole.start,pole.dir,t))<=pad
}
export const charge=(now,start)=>clamp((now-start)/chargeDuration)
export function inCone(origin,dir,dst,range,power=0){
 const d=dist(origin,dst),align=dot(dir,unit(delta(dst,origin)))
 if(d>range*(.69+.31*power))return false
 return d<range*.29||align>.858-power*.188
}
