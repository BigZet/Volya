import {random32,shuffle,series,mod} from './escapeRules.js'

export const bagSize=6,slots=series(36),parcelIds=series(6)
export const xAt=i=>i%6,yAt=i=>Math.floor(i/6)
export const addressCell=i=>'АБВГДЕ'[xAt(i)]+(yAt(i)+1)
export const shapeText={
 F:'.xx/xx./.x.',I:'xxxxx',L:'x./x./x./xx',P:'xx/xx/x.',
 N:'xx../.xxx',T:'xxx/.x./.x.',U:'x.x/xxx',V:'x../x../xxx',
 W:'x../xx./.xx',X:'.x./xxx/.x.',Y:'xxxx/.x..',Z:'xx./.x./.xx'
}
export function compact(shape){
 const x=Math.min(...shape.map(a=>a[0])),y=Math.min(...shape.map(a=>a[1]))
 return shape.map(([a,b])=>[a-x,b-y]).sort(([a,b],[c,d])=>b-d||a-c)
}
export function spin(shape,n){
 for(let i=0;i<mod(n,4);i++)shape=shape.map(([x,y])=>[-y,x])
 return compact(shape)
}
export function shapeOf(text){
 const a=[]
 text.split('/').forEach((line,y)=>line.split('').forEach((c,x)=>{if(c==='x')a.push([x,y])}))
 return compact(a)
}
export function outline(shape){
 return [Math.max(...shape.map(([x,y])=>x))+1,Math.max(...shape.map(([x,y])=>y))+1]
}
export function laid(shape,anchor){
 if(anchor<0||anchor>35)return null
 const x=xAt(anchor),y=yAt(anchor)
 if(shape.some(([a,b])=>a+x>5||b+y>5))return null
 return shape.map(([a,b])=>anchor+a+b*6)
}
export function bagFits(board,tray,id,anchor,turn){
 const taken=new Set(board.room)
 for(let [i,slot]of tray.entries()){
  if(i===id||!slot)continue
  const cells=laid(board.shapes[i][slot[1]],slot[0])
  if(!cells)return false
  for(let k of cells)taken.add(k)
 }
 const target=laid(board.shapes[id][turn],anchor)
 return !!target&&target.every(k=>!taken.has(k))
}
export const packDone=(board,tray)=>tray.length===6&&tray.every((slot,i)=>slot&&bagFits(board,tray,i,slot[0],slot[1]))
export function poseOf(letter,mirror=false,turn=0){
 let shape=shapeOf(shapeText[letter])
 if(mirror)shape=shape.map(([x,y])=>[-x,y])
 return [0,1,2,3].map(n=>spin(shape,n+turn))
}
function prepare(board){
 const choices=slots.map(()=>[])
 let sizes=0
 board.shapes.forEach((list,id)=>{
  const seen=new Set()
  for(let turn=0;turn<4;turn++){
   const shape=list[turn]
   const key=JSON.stringify(shape)
   if(seen.has(key))continue
   seen.add(key)
   for(let anchor of slots){
    const cells=laid(shape,anchor)
    if(!cells||cells.some(k=>board.room.includes(k)))continue
    const option={id,anchor,turn,cells}
    for(let k of cells)choices[k].push(option)
    sizes++
   }
  }
 })
 return choices
}
export function arrangements(board,limit=2,known=null){
 const choices=board.choices??=prepare(board)
 const used=Array(36).fill(-1),placed=Array(6).fill(null),out=[]
 for(let i of board.room)used[i]=6
 let nodes=0
 function solve(left){
  if(++nodes>100000)return
  if(left===0){out.push(placed.map(pair=>pair.slice()));return}
  let moves
  for(let i of slots){
   if(used[i]!==-1)continue
   const viable=choices[i].filter(o=>!placed[o.id]&&o.cells.every(k=>used[k]===-1))
   if(viable.length===0)return
   if(!moves||viable.length<moves.length)moves=viable
   if(moves.length===1)break
  }
  if(!moves)return
  for(const o of moves){
   placed[o.id]=[o.anchor,o.turn]
   for(const k of o.cells)used[k]=o.id
   solve(left-1)
   for(const k of o.cells)used[k]=-1
   placed[o.id]=null
   if(out.length>=limit)return
  }
 }
 const fixed=(known||[]).filter(Boolean)
 if(known)for(let i of parcelIds){
  const pair=known[i]
  if(!pair)continue
  if(!bagFits(board,placed,i,pair[0],pair[1]))return []
  for(let k of laid(board.shapes[i][pair[1]],pair[0]))used[k]=i
  placed[i]=pair
 }
 solve(6-fixed.length)
 return out
}
export const makeBag=(letters,room)=>({room,shapes:letters.split('').map(l=>poseOf(l))})
export const floorRoom=(x,y,w,h)=>series(w*h).map(i=>x+i%w+(y+Math.floor(i/w))*6)


// Offline-verified packing layouts. Real rooms rotate and mirror the inserts
// and shuffle the packets, without changing the number of solutions.
export const inserts=[["FILTVZ",0,0],["IPTUVX",1,0],["ILPTUV",0,0],["INPTUW",1,0],["ILNPUY",0,0],["ILPTUX",0,0],["ILNPVZ",0,1],["FILPUV",0,1],["LNPUVY",1,0],["ILTVYZ",0,1],["ILNPUW",0,0],["ILNPUV",0,0],["FIPUWY",0,0],["ILPWYZ",1,1],["LPUWYZ",0,0],["FLUWYZ",1,0],["FLTUVX",0,0],["ILPUVY",0,1],["LPUVXZ",1,0],["FILPVZ",0,1],["INPUVY",0,1],["FINPTU",0,0],["ITUVYZ",0,0],["FLPUVY",0,0]]
const cache=new Map()
export function bagOf(seed){
 if(cache.has(seed))return cache.get(seed)
 const rnd=random32(seed^0x524c0b)
 const [letters,x,y]=inserts[Math.floor(rnd()*inserts.length)]
 const flip=rnd()<.5,n=Math.floor(rnd()*4)
 const room=floorRoom(x,y,2,3).map(point=>{
  let a=xAt(point),b=yAt(point)
  if(flip)a=5-a
  for(let i=0;i<n;i++)[a,b]=[5-b,a]
  return a+b*6
 }).sort((a,b)=>a-b)
 const boxes=shuffle(letters.split(''),rnd)
 const board={room,shapes:boxes.map(ch=>poseOf(ch,flip,Math.floor(rnd()*4)))}
 if(cache.size>=36)cache.delete(cache.keys().next().value)
 cache.set(seed,board)
 return board
}
export function packers(x){
 return Object.entries(x.stations).filter(([id,k])=>k==='bag').map(([id])=>id)
}
export function assignment(x,people,who){
 const active=packers(x)
 const seat=active.indexOf(who)
 const count=people<=1?1:Math.min(3,Math.max(active.length,2))
 const mine=id=>id%count===mod(seat,count)
 return {seat,count,mine,active}
}

