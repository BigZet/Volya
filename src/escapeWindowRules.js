import {random32,shuffle,series,mod} from './escapeRules.js'

// The aquarium is deterministic. Only the pointer stream and the cat's
// attention need to travel over the network, not all six fish.
export const fish=[
 ['Мандаринка','#ff9445','#ee5531','#fff6cc'],
 ['Неон','#5ed8ef','#075bab','#fbd951'],
 ['Вуалехвост','#f2eeef','#c3bfdc','#d52230'],
 ['Лимонник','#ffdb5b','#cc7022','#50364f'],
 ['Матрос','#b7f2d9','#236d7e','#183942'],
 ['Петушок','#e887cd','#992a74','#ffcb94']
]
export function menu(seed,level){
 return shuffle([0,1,2,3,4,5],random32(seed^72717))[level%6]
}
export function swim(seed,i,ms){
 const t=ms*.001,phase=(seed%471)*.0134+i*1.34
 const speed=.416+(i%4)*.085
 const q=t*speed+phase
 const a=Math.cos(q),b=Math.sin(q)
 const x=.5+Math.sin(q)*.386,y=.451+.243*Math.sin(q*1.63+phase)+.103*Math.sin(t*.807+i*1.8)
 return {x,y,dir:a<0?-1:1,turn:Math.min(1,.17+Math.abs(a)*4.7),angle:.18*Math.cos(q*1.63+phase),wave:b}
}
export const tuningProgress=[1.22,1.64,2.08]
export function tapFish(target,x,y,seed,ms,wide=false){
 const pos=swim(seed,target,ms)
 const delta=Math.hypot((x-pos.x)*1.43,y-pos.y)
 if(delta<(wide?.183:.128))return 1
 for(let i=0;i<6;i++){
  if(i===target)continue
  const p=swim(seed,i,ms)
  if(Math.hypot((x-p.x)*1.43,y-p.y)<.088)return -1
 }
 return 0
}

// Net puzzle. Rotate the terminals until all twenty-five tiles belong to
// one lossless network. The server accepts every valid solution. Generation
// proves uniqueness so incremental hints can safely refer to a specific tile.
export const W=5
export const watts=series(W*W)
export const startJack=10,endJack=14
export const edges=[[0,-1],[1,0],[0,1],[-1,0]]
export const rot=(value,steps=1)=>((value<<mod(steps,4))|(value>>(4-mod(steps,4))))&15
export const addr=i=>'АБВГД'[i%5]+(1+Math.trunc(i/5))
function neighbor(i,d){
 const [x,y]=edges[d],u=i%W+x,v=Math.floor(i/W)+y
 return u>=0&&v>=0&&u<W&&v<W?u+W*v:-1
}
const inlet=(i,d)=>i===startJack&&d===3||i===endJack&&d===1
const box=watts.map(i=>edges.map((_,d)=>neighbor(i,d)))
export function inspect(wires){
 const lit=new Set(),leaks=watts.map(()=>0)
 const q=(wires[startJack]&8)?[startJack]:[]
 while(q.length){
  let i=q.pop()
  if(lit.has(i))continue
  lit.add(i)
  for(let d=0;d<4;d++){
   if(!(wires[i]&(1<<d)))continue
   const j=box[i][d]
   if(j!==-1&&(wires[j]&(1<<((d+2)%4))))q.push(j)
   else if(!inlet(i,d))leaks[i]|=1<<d
  }
 }
 let mismatch=0
 for(let i of watts)for(let d=0;d<4;d++)if(wires[i]&(1<<d)){
  let j=box[i][d]
  if(j<0?!inlet(i,d):!(wires[j]&(1<<((d+2)%4))))mismatch++
 }
 const powered=lit.has(endJack)&&(wires[endJack]&2)===2
 const ok=powered&&lit.size===W*W&&!mismatch
 return {lit,leaks,mismatch,ok,powered}
}
const alternatives=series(16).map(v=>[...new Set([v,rot(v),rot(v,2),rot(v,3)])])
export function circuits(wires,limit=2){
 const options=watts.map(i=>alternatives[wires[i]].filter(code=>edges.every((_,d)=>{
  return box[i][d]>=0||!!(code&(1<<d))===inlet(i,d)
 })))
 let out=[],piece=[]
 function search(i){
  if(out.length>=limit)return
  if(i===W*W){if(inspect(piece).ok)out.push(piece.slice());return}
  for(let n of options[i]){
   if(i%W>0&&!!(piece[i-1]&2)!==!!(n&8))continue
   if(i>=W&&!!(piece[i-W]&4)!==!!(n&1))continue
   piece[i]=n
   search(i+1)
  }
 }
 search(0)
 return out
}
const boards=new Map()
export function network(seed){
 if(boards.has(seed))return boards.get(seed)
 const random=random32(seed^1731145)
 const routes=[]
 for(let i of watts)for(let d of [1,2])if(box[i][d]>=0)routes.push([i,d])
 let target
 for(let tries=0;tries<50;tries++){
  const roots=watts.slice(),tiles=watts.map(()=>0)
  const find=i=>roots[i]===i?i:roots[i]=find(roots[i])
  tiles[startJack]|=8;tiles[endJack]|=2
  for(const [i,d]of shuffle(routes,random)){
   const j=box[i][d]
   const a=find(i),b=find(j)
   if(a===b)continue
   roots[b]=a
   tiles[i]|=1<<d;tiles[j]|=1<<((d+2)%4)
  }
  if(circuits(tiles,2).length!==1)continue
  target=tiles
  if(tiles.filter(q=>q===15).length<=2)break
 }
 if(!target)target=[6,14,8,4,4,1,3,10,11,13,14,10,14,14,15,3,8,5,5,5,2,10,9,1,1]
 const position=target.map(v=>rot(v,Math.floor(random()*4)))
 const copper=watts.map(i=>((i%W)+Math.floor(i/W))%2===0)
 const result={target,position,copper}
 if(boards.size>64)boards.delete(boards.keys().next().value)
 boards.set(seed,result)
 return result
}
export function canSolder(x,n,id,i){
 if(n===1)return id==='panel'
 return id===(network(x.seed).copper[i]?'panel':'escapePC')
}
export const winchInterval=11000
export function roller(t,stage,side){
 const u=t*.001*(.93+stage*.231)+side*1.611+stage*1.722
 return .5+Math.sin(u)*.219+Math.sin(u*2.23-.72)*.091
}
export const gripRadius=[.169,.149,.139]
export function pull(y,v,held,dt){
 const acceleration=(held?1:-1)*2.73-4.36*v
 const velocity=Math.max(-.68,Math.min(.68,v+acceleration*dt))
 const next=y+velocity*dt
 if(next<=0||next>=1)return [Math.min(1,Math.max(0,next)),0]
 return [next,velocity]
}

export const freshBalcony=()=>({tuned:0,stages:0,since:0,grid:null,wirePing:null,bolts:false})
export function framePeople(x){
 return Object.keys(x.stations).filter(id=>x.stations[id]==='window')
}
export function assists(x,id){
 return x.stations[id]==='escapePC'&&x.ready&&x.bal?.grid&&!x.bal?.bolts
}
export const channelOpen=(s,n)=>s.handle&&s.power||s.escape.bal?.bolts

