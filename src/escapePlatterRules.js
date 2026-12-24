import {random32,series} from './escapeRules.js'

export const ingredients=['Томат','Огурец','Сыр']
export const tint=['#ff7464','#83e68f','#ffe16d']
export const courses=[
 {name:'Завтрак на двоих',order:6,time:62,angle:.325,spin:1.56,speed:4.78,preview:1.6,desc:'Ловите на прямой или с отскоком от края.'},
 {name:'Час пик',order:9,time:72,angle:.56,spin:1.87,speed:5.14,preview:.88,desc:'Две маслины меняют траекторию на лету.'},
 {name:'Повар вне себя',order:12,time:88,angle:.73,spin:2.25,speed:5.64,preview:.48,desc:'Скользкий стол, три маслины и короткий прицел.'}
]
export const launchX=-3.24,potX=3.42,rails=1.97,foodSize=.149,mouth=.407,maxY=rails-mouth-.071
export const step=.0125
export const newPlatter=()=>({level:0,personal:[0,0,0],together:[0,0,0],round:0,roles:[],locked:[],started:0})
export function cooks(x){
 const at=id=>Object.keys(x.stations).filter(pid=>x.stations[pid]===id)
 const players=at('radio').concat(at('pot'))
 const roles=[at('radio')[0],at('pot')[0]]
 return {players,roles}
}
export function recipe(seed,level){
 const rng=random32(seed^0x0ae8ea47)
 let last=-1
 return series(courses[level].order).map((_,i)=>{
  let k=Math.floor(rng()*3)
  if(i===1&&k===last||i>1&&k===last&&rng()>.34)k=(k+1+Math.floor(rng()*2))%3
  last=k
  return k
 })
}
export const aim=(level,t)=>courses[level].angle*Math.sin(courses[level].spin*t)
export function olives(level,t){
 if(level===0)return []
 if(level===1)return [
  {x:-.84,y:.875+.35*Math.cos(t*1.3),r:.31},
  {x:1.43,y:-.76-.38*Math.sin(t*1.45),r:.358}
 ]
 return [
  {x:-1.05,y:1.12*Math.cos(t*1.3),r:.32},
  {x:.52,y:1.15+.47*Math.sin(t*1.82),r:.27},
  {x:1.53,y:-.88-.69*Math.cos(t*1.6),r:.29}
 ]
}
export function launch(level,time,item,number){
 const a=aim(level,time),cs=Math.cos(a),sn=Math.sin(a),v=courses[level].speed
 return {x:launchX+cs*.94,y:sn*.94,vx:cs*v,vy:sn*v,k:item,id:number,hits:0}
}
export function slide(food,level,t,dt=step){
 food.age=(food.age||0)+dt
 if(level&&food.age>1.5)food.vx=Math.min(courses[level].speed,food.vx+dt*Math.min(8,(food.age-1.5)*6))
 food.x+=dt*food.vx;food.y+=dt*food.vy
 if(Math.abs(food.y)>rails-foodSize){
  const sign=Math.sign(food.y)
  food.y=sign*(2*(rails-foodSize)-Math.abs(food.y))
  food.vy*=-.947;food.hits++
 }
 if(food.vx<0&&food.x<launchX+.896){
  food.x=2*(launchX+.896)-food.x
  food.vx=Math.abs(food.vx)
  food.hits++
 }
 for(let [index,ring] of olives(level,t).entries()){
  if(food.mask&(1<<index))continue
  const dx=food.x-ring.x,dy=food.y-ring.y
  const d=Math.hypot(dx,dy)
  if(d>=ring.r+foodSize||d===0)continue
  const nx=dx/d,ny=dy/d
  const impact=food.vx*nx+food.vy*ny
  if(impact>=0)continue
  const v=courses[level].speed
  let next=food.vy-1.93*impact*ny
  const angle=Math.atan2(food.vy-2*impact*ny,food.vx-2*impact*nx)
  let vx=Math.cos(angle)
  if(Math.abs(vx)<.431)vx=Math.sign(vx||1)*.431
  food.vx=v*vx
  food.vy=Math.sign(Math.sin(angle)||1)*Math.sqrt(Math.max(0,v*v-food.vx*food.vx))
  food.x=ring.x+nx*(ring.r+foodSize)
  food.y=ring.y+ny*(ring.r+foodSize)
  food.mask=(food.mask||0)|(1<<index)
  food.hits++
 }
 return food.x>=potX
}
export function trackLine(level,t,span){
 const food=launch(level,t,0,0),path=[{...food}]
 for(let k=1;k<=span/step;k++){
  const done=slide(food,level,t+k*step)
  if(k%3===0||done)path.push({...food})
  if(done)break
 }
 return path
}
export function steer(y,v,axis,target,dt=step){
 const aim=typeof target==='number'?Math.max(-1,Math.min(1,5.7*(target-y))):axis
 v+=(aim*3.9-v)*(1-Math.exp(-dt*15.3))
 y+=v*dt
 if(y>maxY||y<-maxY){y=Math.sign(y)*maxY;v=0}
 return [y,v]
}
