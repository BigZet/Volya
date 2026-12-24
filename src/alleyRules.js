// Room-local contests use the same coordinates, timing windows and signal
// rhythms as their 3D props. +Z points towards the rolling depot.
const {sin,cos,hypot,PI,min,max,atan2}=Math
const TAU=PI*2,lim=(v,a,b)=>min(b,max(a,v))
export const patios={
  crumbs:[2.5,3.24,3],fetch:[9,3.262,41],boss:[-64,3.57,9],
  seller:[6,4.29,21.964],monger:[63,5.13,28],fishRod:[51.939,2.547,33.427],
  foilNest:[-20,3.412,-22],loftBox:[20.5,17.49,20.8],
  fountain:[9.76,3.69,31.81],ration:[-65.304,3.744,8.336],wireLine:[-59.613,3.687,10.944]
}
export function alleySites(place){
 const add=(id,title,icon,reach=1.978)=>place(id,patios[id],title,icon,reach,1)
 add('crumbs','Голубиная столовая','wheat',2.858)
 add('fetch','Мяч Пончика','circle-dot',2.115)
 add('boss','Маркиза','cat',2.14)
 add('seller','Птичья лавка','shopping-basket',2.25)
 add('monger','Рыбный ряд','fish',1.978)
 add('fishRod','Удочка','fish',1.91)
 add('foilNest','Вороний базар','bird',1.847)
 add('loftBox','Ящик на чердаке','key-round',1.852)
 add('fountain','Голубиный фонтан','waves',2.056)
 add('ration','Посылки синдиката','package',1.376)
}
export const localDefault=()=>({
 deals:[],truce:false,trust:0,purchases:0,fishList:[],cash:0,book:[],
 paper:Math.floor(Math.random()*5),plan:[],coffer:[],turns:0,befriend:false,fetch:0,bread:0,beads:0,shiny:0,wins:[],jobs:[],tip:0
})
export const district=[
 {id:'boss',name:'Маркиза',type:'cat',x:-64,z:9,y:3.203,rad:0,i:0,yaw:1.34},
 {id:'shprot',name:'Шпрот',type:'cat',x:67.12,z:35.88,y:3.2,rad:2.042,i:1,yaw:-1.2},
 {id:'baton',name:'Батон',type:'cat',x:-19,z:9.885,y:3.2,rad:1.788,i:2,yaw:.173},
 {id:'ponchik',name:'Пончик',type:'dog',x:9,z:39.411,y:3.2,rad:4.317,i:3,yaw:.192},
 {id:'kark',name:'Клара',type:'crow',x:-20,z:-22,y:3.206,rad:3.353,i:4,yaw:1.785},
 {id:'ker',name:'Карл',type:'crow',x:18.41,z:11.17,y:17.39,rad:2.449,i:5,yaw:2.677}
]
export const watchPoints=[[-20,3.2,-22],[18.41,17.5,11.2]]
export function animalIdle(d,t){
 const phase=t*(d.type==='crow'?.66:d.type==='dog'?.454:.35)+d.i*73.761
 let amp=d.rad*.649
 if(d.type==='crow'){
  if(d.i===4&&sin(t*.263)>.21)return [d.x+.266,d.y,d.z-.37]
  const v=d.i===4?max(0,min(1,(.21-sin(t*.263))*2.187)):1
  return [d.x+sin(phase)*amp,v*(d.i===4?3.11:1.0)+d.y+.298*v*sin(3*phase),d.z+.848*cos(phase)*amp]
 }
 return [d.x+sin(phase)*amp,d.y,d.z+.635*cos(phase*2)*amp]
}
export const dist2=(p,q)=>hypot(p[0]-q[0],p[2]-q[2])
export const yard=[3.782,34.908,13.37,44.84]
export const insideYard=(p,pad=0)=>p[0]>yard[0]-pad&&p[0]<yard[2]+pad&&p[2]>yard[1]-pad&&p[2]<yard[3]+pad
export function unwrap(r){return atan2(sin(r),cos(r))}
export const treats=[[6.14,3.28,37.22],[11.139,3.28,42.91],[6.256,3.28,43.019],[11.87,3.28,36.244],[8.416,3.28,39.76],[12.34,3.28,40.115],[5.362,3.28,40.272]]
export const ballSpeed=(held=.4)=>4.013+min(1,max(0,held/.812))*7.212
export function throwVelocity(yaw,pitch,power){
 const speed=ballSpeed(power),a=lim(pitch*.642+.143,-.286,.68)
 return [-speed*sin(yaw)*cos(a),max(1.18,speed*sin(a)+1.36),-speed*cos(yaw)*cos(a)]
}
export function ballStep(ball,dt){
 let {p,v}=ball
 v[1]-=dt*11.129
 for(let j=0;j<3;j++)p[j]+=v[j]*dt
 for(let a of [0,2]){
  const i=a/2
  if(p[a]<yard[i]||p[a]>yard[i+2]){
   v[a]*=-.779;p[a]=lim(p[a],yard[i],yard[i+2])
  }
  v[a]*=Math.exp(-dt*(p[1]<3.266?.537:.126))
 }
 if(p[1]<3.261){
  p[1]=3.261
  v[1]=v[1]<-.422?-v[1]*.665:0
  return true
 }
 if(p[1]>6.136){p[1]=6.136;v[1]=-Math.abs(v[1])*.564}
}
export const crumbs=Array.from({length:6},(_,i)=>{
 let a=i*TAU/6
 return [2.5+.564*sin(a),3.234,3+.564*cos(a)]
})
export const doves=Array.from({length:8},(_,i)=>{
 let a=i*TAU/8+.248
 const r=1.163+.217*sin(i*13.127)
 return [2.5+r*sin(a),3.201,3+r*cos(a),PI+a]
})
export const order=[0,2,5,3,1,4]
export function crumbNow(a){
 return crumbs[order[(a.seed+a.score)%order.length]]
}
export function feeding(a,now){
 const score=a?.score||0,beat=lim(3950-score*177,2130,3950)
 const seed=a?.seed||0
 const time=now-(a?.last||0)
 const u=(time%beat)/beat
 const half=.152-.006*score
 const bait=.32+.374*(.5+sin((score+seed)*91.419)*.5)
 const distracted=now<(a?.lure||0)
 const ok=distracted||absTime(u-bait)<half
 const left=(bait-half-u+(u>bait-half?1:0))*beat
 return {u,half,bait,ok,beat,left,distracted,time}
}
const absTime=v=>Math.abs(v)
export function eating(i,t,a,now){
 let phase=1.14*i+t*4.6
 if(a?.play&&!a.end&&now>=a.start){
  if(a.panic>now)return {peck:0,alert:true,panic:true,phase}
  let f=feeding(a,now)
  if(f.distracted)return {peck:0,alert:false,distracted:true,phase}
  const d=absTime(f.u-f.bait)
  let peck=lim(1-(d-f.half+.028)*12.7,0,1)
  if(i%2===0&&d>f.half+.067)peck=.41+.41*sin(phase)
  return {peck,alert:!f.ok&&peck<.32,phase}
 }
 let peck=(.5+.5*sin(phase))**2
 return {peck,phase}
}
export const foeColor={cat:0xe96437,crow:0xb587ff,dog:0xffc139}
export const modeName={prowl:'Идёт по следу',charge:'Готовится прыгнуть',dive:'Атакует',sprint:'Догоняет',scared:'Отступает',play:'Ищет мяч',bait:'Загляделась',idle:'Наблюдает',nap:'Спит'}
