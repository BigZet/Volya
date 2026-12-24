import {layouts} from './lockworks.js'
export const slopeNames=['Вверх','Вправо','Вниз','Влево','Рычаг']
export const slopeIcons=['arrow-up','arrow-right','arrow-down','arrow-left','repeat']
const {floor,max,min}=Math
export const xCell=(a,n)=>a%n
export const zCell=(a,n)=>floor(a/n)
export function transform(a,n,r){
 let x=xCell(a,n),z=zCell(a,n)
 if(r&4)x=n-1-x
 for(let i=0;i<(r&3);i++)[x,z]=[n-z-1,x]
 return x+z*n
}
export function level(seed,k){
 const levels=layouts[k]
 const layout=levels[((seed>>>k*3)&7)%levels.length],{n,wall,start,end,pins,turns}=layout
 const rot=seed>>>(10+3*k)&7
 const fn=a=>transform(a,n,rot)
 return {n,wall:wall.map(fn),start:start.map(fn),end:end.map(fn),pins:pins.map(line=>line.map(fn)),turns}
}
// The lever changes the stop blocks. A ball on a rising stop prevents
// rotation. Pushing a ball into a goal doesn't lock it in place.
export function roll(board,active,lever,dir){
 const {n,wall,pins}=board
 if(dir===4){
   if(!pins[0].length||active.some(v=>pins[lever^1].includes(v)))return
   return {active:active.slice(),lever:lever^1}
 }
 const next=active.slice(),order=active.map((a,i)=>i)
 const step=[-n,1,n,-1][dir]
 if(!step)return
 // Front-most marble moves first so the followers roll up to its new spot.
 if(step<0)order.sort((a,b)=>next[a]-next[b])
 else order.sort((a,b)=>next[b]-next[a])
 let shift=false
 for(let i of order){
   let v=next[i]
   for(;;){
     const x=v+step
     if(x<0||x>=n*n||dir%2===1&&floor(v/n)!==floor(x/n)||wall.includes(x)||pins[lever].includes(x)||next.includes(x))break
     v=x
   }
   if(v!==next[i])shift=true
   next[i]=v
 }
 if(shift)return {active:next,lever}
}
export const seated=(l,active)=>active.every((a,i)=>l.end[i]===a)
const key=(state,g)=>(((state[0]*83+state[1])*83+(state[2]??0))<<1)|g
// Breadth-first search gives the shortest continuation from the *current*
// arrangement. Hints account for previous wrong moves and blocked levers.
export function pathFor(l,start=l.start,lever=0,all=false){
 const queue=[{active:start,lever,prev:-1,dir:-1,depth:0}]
 const seen=new Set([key(start,lever)])
 for(let k=0;k<queue.length;k++){
   const node=queue[k]
   if(!all&&seated(l,node.active)){
     const path=[]
     for(let j=k;j>0;j=queue[j].prev)path.push(queue[j].dir)
     return path.reverse()
   }
   for(let i=0;i<5;i++){
     let q=roll(l,node.active,node.lever,i)
     if(!q)continue
     let id=key(q.active,q.lever)
     if(seen.has(id))continue
     seen.add(id);queue.push({...q,prev:k,dir:i,depth:node.depth+1})
   }
 }
 if(all)return queue
 return null
}
export function rangeFor(l,active,dir,out){
 if(dir===4)return 341
 const length=dir%2===1?1:l.n
 return 198+max(...active.map((x,i)=>Math.abs(x-out[i])/length))*44
}
export function control(d,id,k){
 const j=d.crew.indexOf(id)
 if(j===-1)return false
 if(d.crew.length<2)return true
 const count=min(d.crew.length,d.chapter?3:2)
 if(k===4&&d.chapter===0)return false
 if(d.crew.length>3&&d.chapter){
   return k===4?j%3===2:k%2===j%3
 }
 if(d.crew.length>2&&!d.chapter)return k%2===j%2
 return k===4?(count<3||j===2):k%2===j
}
export function tiltDefault(seed){
 const chapter=0,l=level(seed,chapter)
 return {chapter,seed,lever:0,active:l.start.slice(),stack:[],crew:[],steps:0,n:0,stops:0,best:[],by:[],flips:[],hints:0,dir:-1,until:0}
}
