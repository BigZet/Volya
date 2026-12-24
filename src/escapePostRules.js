import {random32,series,shuffle} from './escapeRules.js'
import {from,ductOf,distanceMap,startCell,captain} from './escapeShaftRules.js'

// Pneumatic post. The controller at each row decides which of the two
// branches all capsules will take. Every dispatch has a unique safe path.
export const levels=8,lanes=5,pulse=605
export const laneIds=series(lanes),valveIds=series(levels)
export const letterColor=['#ffd076','#89d5f0','#ef9783']
export const title=['Накладная № 108','Дефектная ведомость','Срочная депеша']
export const initialMail=()=>({open:false,count:0,reading:false,chosen:null,go:0,fail:-1})
export const postsId=(level,lane)=>level*lanes+lane
export const rowId=id=>Math.floor(id/lanes)
export const colId=id=>id%lanes
export const points=series(levels+1).map(y=>laneIds.filter(x=>(y+x)%2===0))
const places=new Map(),boards=new Map()
export function office(seed){
 if(places.has(seed))return places.get(seed)
 const maze=ductOf(seed),dist=distanceMap(maze,startCell)
 const rnd=random32(seed^923091)
 const choices=shuffle(series(maze.grid.length).filter(i=>i!==startCell&&!maze.goals.includes(i)&&from(maze,i).length<=2),rnd)
 const score=i=>Math.abs(dist[i]-5)+(from(maze,i).length===1?-1.9:0)
 choices.sort((a,b)=>score(a)-score(b))
 const cell=choices[0],door=shuffle([0,1,2,3].filter(k=>!from(maze,cell).includes(k)),rnd)[0]
 if(places.size>49)places.delete(places.keys().next().value)
 const value={cell,door}
 places.set(seed,value)
 return value
}
export function inOffice(x){
 const {cell,door}=office(x.seed),d=x.duct
 return cell===d.cell&&door===d.face
}
export function roles(x,n,who,vent){
 const solo=n<=1
 const shifts=Object.keys(x.stations).filter(k=>x.stations[k]==='escapeWash')
 const lead=vent?shifts[0]:captain(x)
 const second=vent?shifts[1]:shifts[0]
 return {role:solo?2:who===lead?0:1,together:solo||!!lead&&!!second}
}
export function canSet(role,i){return role===2||i%2===role}
export function canSee(role,i){return role===2||(i-1)%2!==role}
export function sendCapsule(board,mask){
 const path=[postsId(0,2)]
 let col=2,reason=''
 for(let i=0;i<levels;i++){
  col+=mask>>i&1?1:-1
  if(col<0||col>=lanes){reason='edge';break}
  const id=postsId(i+1,col)
  path.push(id)
  if(board.leaks.includes(id)){reason='hole';break}
  const required=board.stamps.find(k=>rowId(k)===i+1)
  if(required!=null&&required!==id){reason='stamp';break}
  if(i+1===levels&&col!==board.dest)reason='dest'
 }
 return {path,reason,ok:!reason,stop:path.length-1+(reason==='edge'?1:0)}
}
export const chosenMail=(board,mail)=>mail.chosen??board.start
export const capsuleTime=(m,now)=>Math.max(0,(now-m.go)/pulse)
export function postBoard(seed,index){
 const key=seed+':'+index
 if(boards.has(key))return boards.get(key)
 const rand=random32(seed^Math.imul(index+1,596147))
 const possible=series(1<<levels).map(bits=>({bits,route:sendCapsule({leaks:[],stamps:[],dest:0},bits).path})).filter(a=>a.route.length===levels+1)
 const pick=shuffle(possible,rand).sort((a,b)=>new Set(b.route.map(colId)).size-new Set(a.route.map(colId)).size)[0]
 const board={dest:colId(pick.route.at(-1)),stamps:[pick.route[index===1?3:2],pick.route[index===0?5:6]],leaks:[]}
 let candidates=possible.filter(q=>sendCapsule(board,q.bits).ok)
 const ordered=shuffle(valveIds.slice(1),rand)
 for(const i of ordered){
  for(const x of shuffle(points[i],rand)){
   const k=postsId(i,x)
   if(pick.route.includes(k)||board.stamps.some(a=>rowId(a)===i))continue
   const next=candidates.filter(q=>q.route[i]!==k)
   if(next.length>=candidates.length)continue
   board.leaks.push(k);candidates=next
  }
 }
 for(const i of ordered){
  if(board.leaks.length>=3+index)break
  if(board.stamps.some(a=>rowId(a)===i))continue
  for(const x of shuffle(points[i],rand)){
   const k=postsId(i,x)
   if(pick.route.includes(k)||board.leaks.includes(k))continue
   board.leaks.push(k);break
  }
 }
 const flips=[...shuffle([0,2,4,6],rand).slice(0,2+Number(index>0)),...shuffle([1,3,5,7],rand).slice(0,2+Number(index>1))]
 board.start=pick.bits^flips.reduce((n,i)=>n|1<<i,0)
 board.solution=pick.bits
 if(boards.size>84)boards.delete(boards.keys().next().value)
 boards.set(key,board)
 return board
}
