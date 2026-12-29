// Channels are numbered clockwise from north. At a diagonal surface
// XOR 1 reflects in / and XOR 3 in \. A half-silvered surface also
// transmits the original ray. Axle links are mechanical, one level deep.
import {right} from './museumPlan'
export const pigments=[0xff5259,0x53e6ff,0xffcb49]
export const pitchNames=['Киноварь','Бирюза','Янтарь']
export const letters='АБВГДЕЖЗИКЛМН'
export const displays=[
 {n:5,title:'Встречный свет',initial:11,
  emit:[[-1,1,1],[2,5,0]],ports:[[5,4,0],[4,-1,1]],
  tiles:[[1,0],[4,0],[2,1],[1,4],[2,4]],split:[],links:{}},
 {n:6,title:'Двойник',initial:26,
  emit:[[-1,2,1],[2,6,0],[6,4,3]],ports:[[5,-1,0],[-1,0,0],[1,6,1],[6,1,2]],
  tiles:[[4,0],[0,1],[5,1],[0,2],[4,2],[1,4],[2,4],[5,4]],
  split:[3],links:{0:[5],3:[6],6:[2]}},
 {n:7,title:'Северное сияние',initial:2131,
  emit:[[-1,1,1],[3,7,0],[7,4,3]],ports:[[-1,3,0],[-1,6,0],[-1,5,1],[2,-1,2],[7,0,2]],
  tiles:[[5,0],[2,1],[5,1],[6,1],[0,2],[5,2],[0,3],[6,3],[6,4],[3,5],[0,6],[2,6]],
  split:[7,10],links:{2:[3],3:[10],4:[5,9],7:[1,6],1:[9],10:[8]}}
]
const steps=[[0,-1],[1,0],[0,1],[-1,0]]
export const lensPos=(b,x,y)=>{
 const gap=10.74/b.n,k=.5*(b.n-1)
 return [right+(x-k)*gap,.887,-1.732+(y-k)*gap]
}
export const cell=(b,i)=>lensPos(b,...b.tiles[i])
export const lensName=(b,i)=>letters[b.tiles[i][0]]+(b.tiles[i][1]+1)
export function resolveOptics(b,mask){
 let value=b.initial
 for(let j=0;j<b.tiles.length;j++){
  if(!(mask&1<<j))continue
  value^=1<<j
  for(const other of b.links[j]||[])value^=1<<other
 }
 return value
}
export function shine(b,mask){
 const {n,tiles,emit,ports,split}=b
 const pattern=resolveOptics(b,mask)
 const lens=b.index??=new Map(tiles.map(([x,y],i)=>[n*y+x,i]))
 const segments=[],miss=[],touched=ports.map(()=>false)
 let loop=false
 for(let color=0;color<emit.length;color++){
  const pending=[emit[color]],visited=new Set()
  while(pending.length){
   const [startX,startY,d]=pending.pop()
   let x=startX,y=startY
   for(;;){
    x+=steps[d][0];y+=steps[d][1]
    if(x<0||y<0||x>=n||y>=n){
     const key=ports.findIndex(([a,b,c])=>a===x&&b===y&&color===c)
     if(key>=0)touched[key]=true
     else miss.push([x,y,color])
     segments.push([startX,startY,x,y,color,key===-1])
     break
    }
    const idx=x+n*y,bit=idx*4+d
    if(visited.has(bit)){
     loop=true
     segments.push([startX,startY,x,y,color,true])
     break
    }
    visited.add(bit)
    const i=lens.get(idx)
    if(i===undefined)continue
    segments.push([startX,startY,x,y,color,false])
    const dir=pattern&1<<i?d^3:d^1
    pending.push([x,y,dir])
    if(split.includes(i))pending.push([x,y,d])
    break
   }
  }
 }
 const count=touched.filter(Boolean).length
 return {segments,touched,miss,loop,count,pattern,wins:!loop&&!miss.length&&count===ports.length}
}
export const lensCrew=(i,total)=>i%Math.max(1,Math.min(3,total))
