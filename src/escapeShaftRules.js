import {mod,random32,series,shuffle,activeAt} from './escapeRules.js'
export const shaftPosts=['vent','escapeWash']
export const startCell=27,span=9,rows=7
export const routeNames=['Камбуз','Прачечная','Чердак','Улица']
export const bearings=['Север','Восток','Юг','Запад']
export const pipes=['А','Б','В','Г','Д','Е','Ж','З','И']
export const dirs=[0,1,2,3],dx=[0,1,0,-1],dz=[-1,0,1,0]
export const col=i=>i%span, rowOf=i=>Math.floor(i/span)
export const code=i=>pipes[col(i)]+(rowOf(i)+1)
export const ahead=(i,d)=>col(i)+dx[d]+span*(rowOf(i)+dz[d])
export const openSide=(duct,i,d)=>!!(duct.grid[i]&(1<<d))
export const from=(duct,i)=>dirs.filter(d=>openSide(duct,i,d))
export const initialShaft=()=>({
 ties:false,gone:[],marked:[[],[]],snags:0,caught:0,spin:0,port:0,
 flying:false,cell:startCell,face:1,step:0,lights:0,done:0,tag:'',signal:0,boost:0
})
export const captain=x=>Object.keys(x.stations).find(k=>x.stations[k]==='vent')
export const shipmates=(x,n)=>n<=1||shaftPosts.every(id=>activeAt(x,id))
export const washRole=id=>id==='escapeWash'?0:1
export const catchRole=(n,d)=>n===1?0:d.caught
export const cuffs=['Брусника','Хвоя','Ультрамарин']
export const feet=['Крап','Полоска','Ромб']
export const sockName=i=>'№ '+String(i+1).padStart(2,'0')
export const laundryIndex=series(11)
export function basket(seed){
 const rnd=random32(seed^966217)
 // Every half has two possible mates in the complementary view.
 const omit=shuffle([0,1,2],rnd)
 const patterns=shuffle(series(9).filter(i=>omit[Math.floor(i/3)]!==i%3),rnd)
 const values=shuffle([...patterns,...patterns.slice(0,5)],rnd)
 const odd=values.indexOf(patterns[5])
 return {values,odd,edge:values.map(i=>Math.floor(i/3)),base:values.map(i=>i%3)}
}
export function morePairs(seed,d){
 const {values,odd}=basket(seed)
 return laundryIndex.map(i=>[i,values.lastIndexOf(values[i])]).filter(([a,b])=>a<b&&!d.gone.includes(a))
}
export const compatible=([a,b],[c,d])=>a===c&&b===d||a===d&&b===c
export const spinTime=(step,slow)=>slow?3700:step===0?2650:2240
export function spinning(d,now){
 const slow=d.port>now
 const period=spinTime(d.caught,slow)
 const delta=Math.max(0,now-d.spin)
 const end=Math.max(0,d.port-d.spin)
 const turns=(d.port?Math.min(end,delta)/3700:0)+Math.max(0,delta-end)/spinTime(d.caught,false)
 const phase=mod(.25+turns,1)
 const lead=mod(1-phase,1)
 const tol=slow?.114:.086
 return {phase,slow,tol,go:lead<=tol||phase<=tol,lead:lead*period}
}
// Each state is one of 64 possible patterns of a six-lamp pressure manifold.
// Ensure a unique arrangement of buttons and avoid one-switch answers.
export const signals=series(6)
export const lampNames=mask=>signals.filter(i=>mask>>i&1).map(i=>i+1)
export function toggles(valves,bits){
 let mask=0
 for(const i of signals)if(bits>>i&1)mask^=valves[i]
 return mask
}
export function stepsTo(valves,fromState,goal){
 for(let i=0;i<64;i++)if((fromState^toggles(valves,i))===goal)return lampNames(i)
}
function manifold(rnd){
 const options=series(64).filter(i=>[2,3].includes(lampNames(i).length))
 const valves=[]
 const seen=new Set([0])
 for(const v of shuffle(options,rnd)){
  if(seen.has(v))continue
  valves.push(v)
  for(let n of [...seen])seen.add(n^v)
  if(valves.length===6)break
 }
 const bits=shuffle(series(64).filter(v=>[3,4,5].includes(lampNames(v).length)),rnd)
 const plan=bits.find(v=>[2,3,4].includes(lampNames(toggles(valves,v)).length))??bits[0]
 return {valves,target:toggles(valves,plan)}
}
const area=series(span*rows)
export function distanceMap(duct,cell){
 const queue=[cell],cost=area.map(()=>999)
 cost[cell]=0
 for(let i=0;i<queue.length;i++){
  const j=queue[i]
  for(let d of from(duct,j)){
   const k=ahead(j,d)
   if(cost[k]!==999)continue
   queue.push(k)
   cost[k]=cost[j]+1
  }
 }
 return cost
}
export function bestRoute(duct,cell,goal){
 const cost=distanceMap(duct,goal),steps=[cell]
 while(cell!==goal&&steps.length<65){
  const next=from(duct,cell).map(d=>ahead(cell,d)).find(j=>cost[j]<cost[cell])
  if(next===undefined)break
  steps.push(next);cell=next
 }
 return steps
}
export const direction=(a,b)=>dirs.find(d=>ahead(a,d)===b)
export const gateOf=(duct,a,b)=>duct.gates.indexOf(edgeKey(a,b))
export const gateName=i=>i+1
const edgeKey=(a,b)=>Math.min(a,b)*100+Math.max(a,b)
export const blades=(seed,i,now,boost=0)=>{
 const interval=4210+(seed%367)+143*(i%4)
 const offset=mod(now+(i+3)*2771+seed,interval)
 const rest=interval*.437-offset
 return {go:boost>now||rest>0,remaining:boost>now?boost-now:rest>0?rest:interval-offset,angle:offset/interval}
}
const cache=new Map()
export function ductOf(seed){
 if(cache.has(seed))return cache.get(seed)
 let rnd=random32(seed^0x9d5ca),best,score=-100
 const inside=(i,d)=>col(i)+dx[d]>=0&&col(i)+dx[d]<span&&rowOf(i)+dz[d]>=0&&rowOf(i)+dz[d]<rows
 for(let attempt=0;attempt<22;attempt++){
  const duct={grid:area.map(()=>0)},stack=[startCell]
  const dig=(i,d)=>{duct.grid[i]|=1<<d;duct.grid[ahead(i,d)]|=1<<((d+2)%4)}
  const walls=(i,d)=>inside(i,d)&&i!==startCell&&ahead(i,d)!==startCell
  dig(startCell,1);stack.push(startCell+1)
  while(stack.length>1){
   const i=stack[stack.length-1]
   const d=shuffle(dirs,rnd).find(d=>inside(i,d)&&!duct.grid[ahead(i,d)])
   if(d===undefined)stack.pop()
   else {dig(i,d);stack.push(ahead(i,d))}
  }
  // Open a few cross-links. Never add a square plaza, so every location
  // has a clear sense of walls rather than an indistinct grid of doors.
  const cycle=(i,d,e)=>{
   const q=(d+e+4)%4
   return openSide(duct,i,q)&&openSide(duct,ahead(i,d),q)&&openSide(duct,ahead(i,q),d)
  }
  let opened=0
  for(let i of shuffle(area,rnd)){
   let d=shuffle([1,2],rnd).find(d=>walls(i,d)&&!openSide(duct,i,d)&&!cycle(i,d,1)&&!cycle(i,d,-1))
   if(d===undefined)continue
   if(from(duct,i).length===3||from(duct,ahead(i,d)).length===3)continue
   dig(i,d);if(++opened>=6)break
  }
  const planar=distanceMap(duct,startCell)
  const exit=shuffle(area.filter(i=>col(i)===span-1),rnd).sort((i,j)=>planar[j]-planar[i])[0]
  const choices=shuffle(area.filter(i=>i!==startCell&&i!==exit&&from(duct,i).length<=2),rnd)
  const distances=[planar,distanceMap(duct,exit)],goals=[]
  let spacing=999
  for(let j=0;j<3;j++){
   const quality=i=>Math.min(...distances.map(d=>d[i]))+(from(duct,i).length===1?1.5:0)
   choices.sort((a,b)=>quality(b)-quality(a))
   const selected=choices.shift()
   spacing=Math.min(spacing,...distances.map(d=>d[selected]))
   goals.push(selected);distances.push(distanceMap(duct,selected))
  }
  const ordered=shuffle(goals,rnd)
  duct.goals=[...ordered,exit]
  const route=duct.goals.map((k,i)=>bestRoute(duct,i?duct.goals[i-1]:startCell,k))
  const length=route.reduce((s,path)=>s+path.length-1,0)
  const rank=spacing*2-Math.abs(length-56)*.8
  if(rank>score){
   const blocked=new Set([startCell,exit,...goals])
   const fans=[]
   for(const path of route){
    for(const i of shuffle(series(path.length-1),rnd)){
     const a=path[i],b=path[i+1]
     if(blocked.has(a)||blocked.has(b))continue
     fans.push(edgeKey(a,b));blocked.add(a);blocked.add(b)
     break
    }
   }
   for(const a of shuffle(area,rnd)){
    if(blocked.has(a))continue
    const b=from(duct,a).map(d=>ahead(a,d)).find(k=>!blocked.has(k))
    if(b===undefined)continue
    fans.push(edgeKey(a,b));blocked.add(a);blocked.add(b)
    if(fans.length>=6)break
   }
   duct.gates=fans
   score=rank;best=duct
  }
  if(rank>=15&&length>=49&&length<=64)break
 }
 best.boards=series(3).map(()=>manifold(rnd))
 best.door=best.goals.map(at=>dirs.find(d=>!openSide(best,at,d)))
 best.goalSeq=best.goals.map(code)
 if(cache.size>48)cache.delete(cache.keys().next().value)
 cache.set(seed,best)
 return best
}
export function here(x){
 const d=x.duct,maze=ductOf(x.seed),index=maze.goals.indexOf(d.cell)
 const console=index>=0&&index===d.done&&d.face===maze.door[index]
 return {maze,d,index,console,atExit:index===3,ready:index>=0&&index===d.done}
}
export function walkChoice(d,maze,side){
 const target=maze.goals[d.done]
 if(target==null)return 'Флюгер на выходе открыт.'
 if(target===d.cell){
  const needed=mod(maze.door[d.done]-d.face,4)
  return ['Перед вами нужный щиток.','Развернитесь вправо.','Щиток за спиной.','Развернитесь влево.'][needed]
 }
 const route=bestRoute(maze,d.cell,target)
 const next=direction(route[0],route[1]),length=route.findIndex((i,j)=>j<route.length-1&&direction(i,route[j+1])!==next)
 const steps=length<0?route.length-1:length
 const steer=['прямо','направо','развернитесь','налево'][mod(next-d.face,4)]
 return code(d.cell)+' → '+steer+' · '+bearings[next].toLowerCase()+' · '+steps+' → '+code(route[steps])
}

