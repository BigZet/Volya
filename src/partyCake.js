// The birds pull the same board. Height, roll and sliding are simulated by
// the host; the client extrapolates only a few frames from a server pose.
import {clamp} from './partyTracks.js'
export const cakeFloor=.109, cakeRoof=1.433, cakeSpan=.655, cakeIcing=.451
export const cakeOrders=[
 {title:'День рождения',customer:'Гоше исполнилось три',flavour:'Вишнёвый',cap:0xd33c53,icing:0xffbfd1,cream:0xffe9cf},
 {title:'Рыбный четверг',customer:'У котов корпоратив',flavour:'Селёдочный',cap:0x389da0,icing:0x9fdcc3,cream:0xfff0cc},
 {title:'Совет да любовь',customer:'Свадьба неразлучников',flavour:'Медовый',cap:0xd67427,icing:0xffcd6f,cream:0xfff1dc}
]
export const cakeToppings=[
 {word:'вишню',icon:'cherry',color:'#ff9ca2'},
 {word:'селёдку',icon:'fish',color:'#81e3ff'},
 {word:'сердечко',icon:'heart',color:'#ffa9cd'},
 {word:'мяту',icon:'leaf',color:'#91ebb0'},
 {word:'конфету',icon:'candy',color:'#c6b2ff'}
]
export const cakeSlot=(i,n)=>n<=1?0:(2*i-n+1)/(n-1)
export function cakeRoute(index,seed,hard){
 let word=(seed^Math.imul(index+1,81233))>>>0
 const rand=()=>((word=(Math.imul(word,1664525)+1013904223)>>>0)/4294967296)
 const points=[],obstacles=[]
 let x=0
 const add=(kind,y,motion=0)=>{
  x+=2.59+rand()*.36
  obstacles.push({x,y,kind,motion,phase:rand()*Math.PI*2})
 }
 const topping=(type,y,motion=0)=>{
  x+=2.54+rand()*.33
  points.push({x,y,type,phase:rand()*Math.PI*2,motion})
 }
 const high=()=>1.08+rand()*.23
 const low=()=>.203+rand()*.127
 const steam=()=>add('steam',1,hard?1:.85)
 const pot=()=>add('pot',.54+rand()*.24+(hard?.161:0))
 const roller=()=>add('pin',.68-rand()*.154-(hard?.111:0),index||hard?.124:0)
 const drift=hard?.31:.21
 if(index===0){
  pot()
  topping(0,high())
  roller()
  topping(3,low())
  steam()
  if(hard)roller()
 }else if(index===1){
  roller()
  topping(1,low())
  steam()
  pot()
  topping(3,high())
  roller()
  topping(1,.725,drift)
  if(hard)steam()
 }else{
  pot()
  topping(2,.791,drift)
  steam()
  roller()
  topping(4,low())
  if(hard)roller()
  pot()
  steam()
  topping(2,.799,drift)
 }
 const end=x+3.09
 points.push({x:end,y:cakeFloor,type:-1,motion:0,phase:0})
 return {index,seed,hard,points,obstacles,end,order:cakeOrders[index]}
}
export function cakeIdle(){
 return {x:0,y:cakeFloor,vx:0,vy:0,roll:0,spin:0,slide:0,slip:0,rest:0,wear:0,impact:0}
}
export const cakePoint=(o,t)=>o.y+(o.motion?o.motion*Math.sin(t*.00139+o.phase):0)
export const cakeWind=(o,t)=>o.motion*(.43+.57*Math.sin(t*.00263+o.phase))
export const cakeLimit=(o,t)=>o.y+(o.kind==='pin'?o.motion*Math.sin(t*.00217+o.phase):0)
export const cakeAim=(q,o,t)=>Math.abs(q.x-o.x)<.307&&Math.abs(q.y-cakePoint(o,t))<(o.type<0?.075:.178)
export const cakeStill=(q,o,t)=>cakeAim(q,o,t)&&Math.abs(q.vx)<.518&&Math.abs(q.vy)<(o.type<0?.365:.703)&&Math.abs(q.roll)<(o.type<0?.131:.217)&&Math.abs(q.slide)<.201
export const cakeHold=o=>o.type<0?.66:.43
export function cakeDrive(pilots){
 let x=0,y=0,tilt=0,z=0,n=pilots.length
 for(const p of pilots){
  const b=p.bits,h=((b&2)?1:0)-((b&1)?1:0),v=((b&4)?1:0)-((b&8)?1:0)
  x+=h;y+=v
  tilt+=p.side*v;z+=Math.abs(p.side)
 }
 // A lone key can carry the tray if a friend falls behind. Opposing keys
 // cancel linear motion but pitch the board in the direction of the lift.
 const share=n<=1?1:1+Math.sqrt(n-1)*.52
 return {x:clamp(x/share,-1,1),y:clamp(y/share,-1,1),tilt:z>0?clamp(tilt/z*1.52,-1,1):0}
}
export function cakeBrake(q){
 q.vx*=.29;q.vy*=.22;q.spin*=.18;q.slip*=.12
 q.roll*=.73;q.slide*=.77
}
// width is measured from the tray centre to the obstacle, so its round
// ends push back before a collision can clip a prop through the sponge.
export function cakeStep(q,pull,layout,target,t,dt,brace=false){
 const {hard,obstacles}=layout
 let gust=0
 for(const o of obstacles)if(o.kind==='steam'){
  const dx=q.x-o.x
  if(Math.abs(dx)<1.07)gust+=Math.pow(1-Math.abs(dx)/1.07,1.4)*cakeWind(o,t)
 }
 const floor=q.y-cakeFloor,ground=floor<.009&&q.vy<=0
 const caught=brace&&cakeAim(q,target,t)
 const thrust=caught?.075:brace?.39:1
 let ax=5.68*pull.x*thrust-q.vx*(brace?7.4:2.33)
 const ay=6.01*pull.y*thrust-(brace?.292:1.817)+gust*(hard?15.6:11.4)-q.vy*(brace?7.51:2.881)+(caught?(cakePoint(target,t)-q.y)*17.8:0)
 q.vx=clamp(q.vx+ax*dt,-2.61,2.61)
 q.vy=clamp(q.vy+ay*dt,-2.08,1.754)
 // Hitting the stops of the lift is noisier when driving a tilted tray.
 const up=ground?.44:1
 const torque=(pull.tilt*(hard?15.4:12.32)+.546*ax+gust*11.54)*up*thrust
 q.spin+=dt*(torque-q.roll*(brace||ground?116:43.72)-q.spin*(brace?18.4:8.05)-q.slide*5.13)
 q.roll=clamp(q.roll+dt*q.spin,-.382,.382)
 if(Math.abs(q.roll)>.381&&q.roll*q.spin>0)q.spin*=.51
 let hit=0
 const prevX=q.x
 q.x+=dt*q.vx;q.y+=dt*q.vy
 const minX=-.337,maxX=target.x+.035
 if(q.x<minX||q.x>maxX){
  q.x=clamp(q.x,minX,maxX)
  if(q.vx>0)q.slip+=q.vx*.149
  q.vx=0
 }
 const tilt=Math.abs(Math.sin(q.roll))
 let minY=cakeFloor+tilt*.57,maxY=cakeRoof
 for(const o of obstacles){
  if(o.kind==='steam')continue
  const gap=cakeLimit(o,t),dx=q.x-o.x
  const w=o.kind==='pot'?.92:.857
  if(Math.abs(dx)>w)continue
  const onTop=o.kind==='pot'
  const floorY=gap+tilt*.47
  const ceilY=gap-tilt*.375
  const edge=Math.abs(prevX-o.x)>=w
  const low=onTop?q.y<floorY-.034:q.y>ceilY+.034
  if(edge&&low){
   q.x=o.x+(prevX<o.x?-1:1)*(w+.00001)
   hit=Math.max(hit,Math.abs(q.vx))
   q.spin-=q.vx*(onTop?.54:-.64)
   q.slip+=q.vx*.243
   q.vx*=-.124
  }else if(onTop)minY=Math.max(minY,floorY)
  else maxY=Math.min(maxY,ceilY)
 }
 if(q.y<minY||q.y>maxY){
  const top=q.y>maxY
  if(!top||maxY<cakeRoof)hit=Math.max(hit,Math.abs(q.vy)-.12)
  q.y=clamp(q.y,minY,maxY)
  q.vy=top?Math.min(0,q.vy):Math.max(0,q.vy)
 }
 // A layer of jam introduces a delayed slip. Braking with a teammate
 // catches the cake on its way over the rim.
 q.slip+=dt*(-Math.sin(q.roll)*(hard?9.8:8.14)-ax*.237-q.slide*(brace?41:7.89)-q.slip*(brace?10.3:4.71))
 q.slide+=q.slip*dt
 const rim=hard?.25:.293
 if(Math.abs(q.slide)>rim){
  q.slide=Math.sign(q.slide)*rim;q.slip*=-.29
  q.wear+=dt*(hard?2.54:1.89)
 }else if(Math.abs(q.slide)<rim-.027)q.wear=Math.max(0,q.wear-dt*1.319)
 q.impact=hit
 const crack=q.wear>=1||hit>(hard?1.44:1.798)
 if(q.wear>=1){
  q.wear=0;q.slide*=.24;q.slip*=.17;q.roll*=.31;q.spin*=.06
 }
 q.rest=cakeStill(q,target,t)?q.rest+dt:Math.max(0,q.rest-dt*1.83)
 return crack
}
