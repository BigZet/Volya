import tables from './inscriptions.json' with {type:'json'}
import {network,solve,chains,spanCount,sound,validLinks} from './causeways.js'
export {spanCount,sound,chains,validLinks}
export const chapter=['Долина ручьёв','Чаща','Туманные острова']
export const sealColors=['#f4c161','#63ded7','#fe9788','#abbeff','#d7e187','#e5b7f8']
export const formCount=stage=>tables[stage].length*8
const keep=new Map()
const answers=new WeakMap()
function transform(n,size,x,y){
   let p=n&1?y:x,q=n&1?x:y
   return [n&2?size-p:p,n&4?size-q:q]
}
export function relief(seed,stage=0){
   const i=(seed+19*stage)%formCount(stage),key=i*4+stage
   if(keep.has(key))return keep.get(key)
   let [width,rows]=tables[stage][i>>3]
   let pts=rows.map(([x,y,n])=>[...transform(i,width,x,y),n])
   const q=network(pts)
   q.width=width
   keep.set(key,q)
   return q
}
export function answer(q){
 if(!answers.has(q))answers.set(q,solve(q,1).results[0])
 return answers.get(q)
}
export function newRelief(seed,stage){
 return Array(relief(seed,stage).edges.length).fill(0)
}
export function owner(q,edge,players){
 const line=q.edges[edge]
 return players<=1?0:players===2?line[2]:(edge+Math.floor(edge/players)*3)%players
}
export function roleName(index,n){
 if(n===1)return 'Все мосты'
 if(n===2)return index===0?'Горизонтали':'Вертикали'
 return ['Янтарь','Бирюза','Коралл','Индиго','Листва','Сирень'][index]||'Наблюдение'
}
export function toggleBridge(q,paths,index,step=1){
 if(index<0||index>=q.edges.length)return null
 const n=(paths[index]+step+3)%3
 if(n&&q.cross[index].some(k=>paths[k]>0))return null
 const next=paths.slice()
 next[index]=n
 return next
}
export function islandTip(q,paths){
 const target=answer(q)
 for(let i=0;i<paths.length;i++)if(paths[i]>target[i])return i
 const n=spanCount(q,paths)
 let pick=-1,score=-1
 for(let i=0;i<paths.length;i++)if(paths[i]<target[i]){
   const value=Math.max(...q.edges[i].slice(0,2).map(k=>{
      const need=q.points[k][2]-n[k],open=q.inc[k].filter(j=>paths[j]<2&&!q.cross[j].some(l=>paths[l]>0)).length
      return need/Math.max(.1,open)
   }))
   if(value>score){score=value;pick=i}
 }
 return pick
}
export function message(q,paths){
  let counts=spanCount(q,paths)
  const over=counts.filter((k,i)=>k>q.points[i][2]).length
  const done=counts.filter((k,i)=>k===q.points[i][2]).length
  const clusters=chains(q,paths).sets
  return {over,done,clusters,text:over?'Превышено число мостов у '+over+' островов':done===q.points.length?clusters===1?'Все острова связаны':'Отрезаны группы · '+clusters:done+' из '+q.points.length+' островов готовы'}
}
