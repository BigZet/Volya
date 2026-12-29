import {bound,gap} from './raidRules.js'
import {floorAt,groundMarks} from './raidRoad.js'

export const papers=groundMarks.map((p,i)=>{
 const angle=p.rot+(i===0?Math.PI*.5:0)
 return {x:p.x,z:p.z,y:floorAt(p.x,p.z)+.0045,w:Math.max(p.w,p.d),h:Math.min(p.w,p.d),
  angle,c:Math.cos(angle),s:Math.sin(angle)}
})
export const newPaper=()=>({who:['',''],amount:[0,0],done:0})
export const paperTotal=d=>d.presses.filter(o=>o.done).length
export const paperMark=(i,progress,y=.03)=>{
 const p=papers[i],x=p.w*(progress-.5)
 return [p.x+x*p.c,p.y+y,p.z-x*p.s]
}
export const paperDistance=(i,q,side=0)=>{
 const p=papers[i],dx=q[0]-p.x,dz=q[2]-p.z
 const along=dx*p.c-dz*p.s,offset=dx*p.s+dz*p.c
 return {travel:.5+(side?-1:1)*along/p.w,offset:Math.abs(offset),high:q[1]-p.y}
}
export const canGrip=(d,u,q,now)=>!!(u&&!u.mount&&u.item<0&&!u.offline&&u.stunned<=now&&q&&
 ['relay','road','crane','getaway'].includes(d.phase))
export function nearestPaper(d,u,q,now){
 if(!canGrip(d,u,q,now))return null
 let candidate=null,best=.537
 for(let i=0;i<d.presses.length;i++){
  const item=d.presses[i]
  if(item.done)continue
  for(let side=0;side<2;side++){
   if(item.who[side]===u.id)return {i,side,held:true}
   if(item.who[side])continue
   const edge=paperMark(i,side)
   const distance=gap(edge,q)
   if(distance<best){best=distance;candidate={i,side,held:false}}
  }
 }
 return candidate
}
