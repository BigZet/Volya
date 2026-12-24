import {distance,soothe,wrapAngle} from './reserveRules.js'
// Accessible skyways across the ridges. Each station is a safe landing.
// The last two numbers describe the rise above the chord and lateral drift.
export const route=[[-23.8,33.339,-111,6.83,3.91],[-21.7,26.19,-91,4.14,3.11],[-14,16.73,-71,4.54,-1.79],[-5,20.52,-52,5,-3],[-16,21.68,-32,3.65,-3.6],[-9.14,6.3,-14.63,2.39,-0.61],[0,6.47,-10]]
export const restNames=['Перевал','Старая ель','Граница снега','Верхний брод','Шум воды','Левая протока','Капок']
export const signNames={preen:'Почистить перья',peck:'Клюнуть',call:'Позвать'}
export const signKeys={preen:'C',peck:'P',call:'F'}
export const signIcons={preen:'feather',peck:'wheat',call:'audio-lines'}
export const intervals=[1030,898,805]
export const seats=route.length-1
export const beatCount=2
export const isHere=(p,pos,d)=>distance(p,pos)<d
export const lessonLead=611
export const leaveAfter=1561
export function tasks(seed,lesson){
 let k=(seed+lesson*314277)>>>0,prev=-1
 const plan=[]
 for(let i=0;i<3+2*lesson;i++){
   k=(Math.imul(k,1664525)+1013904223)>>>0
   let x=(k>>>16)%3
   if(x===prev&&i>1)x=(x+1+((k>>>17)%2))%3
   prev=x
   plan.push(['peck','call','preen'][x])
 }
 return plan
}
export function tutorTurn(o){
   return o.tutors?.length?o.tutors[o.gesture%o.tutors.length]:null
}
export function segment(o,time){
  const step=intervals[o.lesson]||800
  const count=3+2*o.lesson
  const n=o.startCall?Math.floor((time-o.startCall)/step):-1
  return {step,n,count,demo:n<count,act:n>=0&&n<count?tasks(o.seed,o.lesson)[n]:''}
}
const {atan2,abs,sin,cos,hypot,min,max,PI}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const scale=x=>min(1,max(0,x))
export function perchAt(index,adult=false){
 const q=route[Math.min(seats,index)]
 const edge=index===0||index===seats
 return [q[0]-(adult?(edge?.501:1.021):0),q[1]+(adult&&index===0?.007:0),q[2]+(adult&&edge?.082:0)]
}
export const stance=(i,adult=false)=>i===seats?(adult?-.43:.821):i===0?(adult?-2.564:2.182):adult?-2.528:2.812
export function legMs(i){
   const d=distance(route[i],route[i+1])
   return Math.round(1378+139*d+route[i][3]*102)
}
export function airFrame(o,now){
   if(o.stops>=seats||!o.departed)return {t:0,leg:0,flying:false,open:false}
   const leg=legMs(o.stops),t=(now-o.departed)/leg
   const second=t>=.556
   return {leg,t,second,flying:t>0&&t<1,open:t>.096&&t<.967,phase:second?1:0}
}
export function travel(o,now,adult=false){
   let i=o.stops,here=perchAt(i,adult)
   if(!o.departed||i>=seats)return {p:here,yaw:stance(i,adult),fly:false}
   let t=scale((now-o.departed-(adult?143:0))/legMs(i))
   if(t<=0)return {p:here,yaw:stance(i,adult),fly:false}
   let end=perchAt(i+1,adult)
   if(t>=1)return {p:end,yaw:stance(i+1,adult),fly:false}
   const x=end[0]-here[0],y=end[1]-here[1],z=end[2]-here[2]
   const u=.49*t+.51*soothe(t)
   const curve=sin(PI*u),delta=cos(PI*u)*PI
   const top=route[i][3]+(adult?.694:0),swerve=route[i][4]
   const p=[here[0]+x*u+curve*swerve,here[1]+y*u+curve*top,here[2]+z*u]
   let yaw=atan2(-x-swerve*delta,-z)
   yaw+=wrapAngle(stance(i,adult)-yaw)*(1-soothe(t/.091))
   yaw+=wrapAngle(stance(i+1,adult)-yaw)*soothe((t-.841)/.159)
   const pitch=atan2(y+top*delta,hypot(x+swerve*delta,z)),flare=soothe((t-.741)/.259)
   const roll=-.19*swerve*curve
   const glide=soothe((t-.19)/.21)*(1-soothe((t-.626)/.174))
   const cruise=(.42+curve*.632)*(1-.53*flare)
   return {p,fly:true,yaw,pitch:min(.674,max(-.831,pitch))*(1-.844*flare),glide,roll,cruise,flare}
}
