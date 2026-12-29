// Coordinates are metres on the front shelf of the clockmaker's cabinet.
// The server owns the bells, the cat and every threshold. Both sides use
// these same kinematics so a short flap can be shown before the next packet.
export const hushLeft=-2.12,hushRight=2.12,hushCeiling=1.42
export const hushDoors=[
 {title:'Первая задвижка',hint:'Зацепите кольцо и потяните влево',doors:[[.08,0]]},
 {title:'Верхняя полка',hint:'Взлетите к верхнему кольцу',doors:[[-.73,.63],[.78,0]]},
 {title:'Лапа на кнопке',hint:'Подзовите кота к красной кнопке',doors:[[-.70,0,1],[.81,.53]]},
 {title:'Сломанные часы',hint:'Дотянитесь до качающихся колец',doors:[[-.75,.38,2],[.76,.66,2]]},
 {title:'Два будильника',hint:'Звоните в красные кнопки по очереди',doors:[[-.78,.44,1],[.79,0,1]]},
 {title:'Перед рассветом',hint:'Заманите лапу наверх',doors:[[-.74,.61,2],[.76,.63,1]]}
]
const cap=(x,l=0,h=1)=>Math.max(l,Math.min(x,h))
export const hushExit=q=>q.x>=1.74&&q.y<.095
export const hushRoof=(q,stage)=>q.y<.20&&(q.x<=-1.715||q.x>=1.715||stage.doors.length>1&&Math.abs(q.x)<.167)
export const hushFloor=(q,stage)=>Math.max(0,...stage.bars.filter(b=>Math.abs(q.x-b.x)<=b.half&&q.y>=b.y-.009).map(b=>b.y))
export const hushDistance=(q,t)=>Math.hypot(q.x-t.x,(q.y-t.y)*.87)
export const hushPull=.44
export const hushAlarmRadius=.386
export function hushStage(index,variation=0){
 const layout=hushDoors[index],bars=[]
 const doors=layout.doors.map(([x,high,type=0],i)=>{
  if(variation&&index>0){
   if(type!==1)high=high?Math.max(.36,high+(variation&1?.095:-.071)):i===1?.41:0
   x+=variation&2?.031:-.031
  }
  const right=type===1&&index>2?.4:0
  for(let side of [-1,1]){
   const h=side<0?high:right
   if(h)bars.push({x:x+side*.488,y:h,half:.37})
  }
  return {x,high,right,type,i}
 })
 return {title:layout.title,hint:layout.hint,doors,bars,index}
}
export function hushRing(stage,i,side,elapsed=0){
 const g=stage.doors[i]
 const left=side===-1,wave=left&&g.type===2
 const y=left?g.high:g.right
 return {x:g.x+side*(.29+(wave?.119*Math.sin(elapsed*.0028+1.91*i):0)),
  y:y+(wave?.086*(1+Math.cos(elapsed*.0038)):0),i,side,paw:left&&g.type===1}
}
export function hushNear(q,stage,elapsed,reach=.278){
 let near=reach,target=null
 for(let g of stage.doors){
  const ring=hushRing(stage,g.i,q.x<g.x?-1:1,elapsed)
  const d=hushDistance(q,ring)
  if(d<near){target=ring;near=d}
 }
 return target
}
export function hushSpawn(place,count){
 return {x:-2.011+(place-(count-1)*.5)*Math.min(.11,.33/Math.max(1,count-1)),y:0,vx:0,vy:0,face:1,fly:false,grip:null,flap:0}
}
export function hushStep(q,bits,stage,lifts,at,dt){
 const axis=(bits&2?1:0)-(bits&1?1:0),up=(bits&4)!==0,down=(bits&8)!==0
 const held=q.grip
 const speed=held?.76:q.fly?1.67:1.04
 if(axis)q.face=held?-held.side:axis
 q.vx+=(axis*speed-q.vx)*(1-Math.exp(-dt*(held?18:q.fly?10:17)))
 const px=q.x,py=q.y
 q.x=cap(q.x+q.vx*dt,hushLeft,hushRight)
 if(held){
  q.x=held.x+held.side*cap((q.x-held.x)*held.side,-.034,hushPull)
  q.y=held.y;q.vy=0;q.fly=false
 }else{
  if(up&&!down&&at>=q.flap){
   q.vy=Math.min(3.28,2.54+Math.max(0,q.vy)*.73)
   q.flap=at+302;q.fly=true
  }
  q.vy=Math.max(q.vy-dt*(down?13:5.76),down?-3.2:-2)
  q.y+=q.vy*dt
  if(q.y>=hushCeiling){q.y=hushCeiling;q.vy=Math.min(0,q.vy)}
  let floor=0
  if(!down&&q.vy<=0)for(let b of stage.bars){
   if(Math.abs(q.x-b.x)<=b.half&&py+.002>=b.y&&q.y<=b.y)floor=Math.max(floor,b.y)
  }
  if(q.y<=floor){q.y=floor;q.vy=0;q.fly=false}
  else q.fly=true
 }
 for(let g of stage.doors){
  const gate=lifts[g.i],half=.115
  if(Math.abs(q.x-g.x)>=half)continue
  if(q.y+.244<=gate)continue
  // Inside an open shutter the bird bumps its head instead of being
  // snapped to the wrong side when it flaps.
  if(Math.abs(px-g.x)<half-.001&&gate>=.244){
   q.y=Math.min(q.y,gate-.244);q.vy=Math.min(q.vy,0)
  }else{
   q.x=g.x+(px<=g.x?-half:half);q.vx=0
  }
 }
 if(q.x<=hushLeft||q.x>=hushRight)q.vx=0
}
