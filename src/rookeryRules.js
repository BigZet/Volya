// Sandbar survey in world metres. Helpers here are shared by the rendered
// coast, autonomous wildlife, controls and server-side activity rules.
export const watchName='Лунный патруль'
export const watchPost=[-30.67,1.58,70.63]
export const watchHat=24
export const watchClaim='moonwatch'
export const watchOpen=s=>s?.zone===2&&!s.depart
export const SEA=.23
export const Z=70.63
export const netX=-15.62
export const reefExit=[-10.314,SEA,70.558]
export const surfLimit=[-23.09,-9.41,66.18,75.16]
export const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n))
export const mix=(x,y,k)=>x+(y-x)*k
export const smooth=x=>(x=clamp(x),x*x*(3-2*x))
export const shade=(a,b,x)=>smooth((x-a)/(b-a))
export const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const horizontal=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
export const blend=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]
export const toward=(p,q)=>Math.atan2(p[0]-q[0],p[2]-q[2])
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const turn=(a,b,step)=>wrap(a+clamp(wrap(b-a),-step,step))
export const ease=(a,b,dt,hz)=>mix(a,b,1-Math.exp(-hz*dt))
export const rotate=(a,b,dt,hz)=>wrap(a+wrap(b-a)*(1-Math.exp(-hz*dt)))
export const relative=(q,yaw,x,y,z)=>[q[0]+x*Math.cos(yaw)-z*Math.sin(yaw),q[1]+y,q[2]-x*Math.sin(yaw)-z*Math.cos(yaw)]
export const center=q=>[q[0],surface(q[0],q[2]),q[2]]
export const byPost=q=>!!q&&gap(q,watchPost)<1.725
export const inReserve=q=>q&&q[0]>-35.3&&q[0]<-7.9&&q[2]>64.55&&q[2]<77.2&&q[1]<12
export const shortTime=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')

export const nests=[
 {name:'Тихая',x:-28.396,z:70.618,lamps:[0,1,2],sign:'shell',color:0x9be4ce},
 {name:'Клешня',x:-28.235,z:68.384,lamps:[0,3,1],sign:'sun-moon',color:0xffbe76},
 {name:'Океан',x:-28.291,z:72.799,lamps:[1,2,0],sign:'waves',color:0x9cc7fc}
]
export const lamps=[[-29.677,67.564],[-29.665,73.758],[-26.674,73.936],[-26.77,67.342]]
export const gnarls=[
 [-26.338,67.887,-26.022,68.731,.098,.212],
 [-25.398,70.623,-25.038,71.49,.136,.252],
 [-26.222,72.58,-25.729,73.412,.111,.184]
]
// Each emergent coral block has a low, climbable apron and a jagged crown.
export const outcrops=[
 [-19.498,68.023,.681,.314],[-19.662,71.72,.617,.394],[-18.768,74.411,.531,.293],
 [netX,66.855,.653,.721],[netX,74.405,.624,.641],
 [-12.789,69.343,.571,.493],[-12.458,72.375,.463,.187]
]
export function shoreline(z){
 const t=z-Z
 return -22.608-.073*t*t+.168*Math.sin(t*2.35)+.052*Math.cos(t*4.63)
}
export function reefHeight(x,z){
 if(x<-35||x>-8.26||z<63.91||z>77.41)return -6
 const shore=shoreline(z)
 const width=5.173+.291*Math.cos(x*1.323)+.124*Math.sin(x*3.71)
 const dz=z-Z
 const edge=Math.min(width-Math.abs(dz),x+33.434-.079*dz*dz+.128*Math.cos(z*4.145))
 const strand=shore-x
 const seaFloor=-.351+.041*Math.sin(x*1.893+z*.37)+.067*Math.cos(z*2.767)
 const bank=Math.min(.92,Math.min(edge*.53,strand*(strand<0?.207:.118)))
 const dry=clamp(bank*3)
 const ripple=.032*Math.sin(1.63*x-.844*z)+.011*Math.sin(5.41*z+2.357*x)+.021*Math.cos(z*2.234)
 let y=Math.max(seaFloor,SEA+bank+(dry*.842+.158)*ripple)
 if(x>-21&&x<-11){
  for(const [a,b,r,h] of outcrops){
   const dx=(x-a)/r,dz=(z-b)/r
   const d=dx*dx+dz*dz
   if(d<3.36)y=Math.max(y,SEA+h*(1-d*.798)-.018*d)
  }
 }
 const rim=Math.min(x+35,-8.26-x,z-63.91,77.41-z)
 return y-3.4*shade(.04,1.21,1.18-rim)
}
export const surface=(x,z)=>Math.max(SEA,reefHeight(x,z))
export const ground=(x,z,h=0)=>[x,surface(x,z)+h,z]
export const nestPos=id=>ground(nests[id].x,nests[id].z)
export const lampPos=i=>ground(lamps[i][0],lamps[i][1],.825)
export const dockAt=i=>[-21.218-.104*(i%2),SEA,Z+(i-.5)*.81]
export const knotAt=(i,n)=>[netX,.299,Z+(i-(n-1)*.5)*(n===2?3.386:2.271)]
export const knotGrip=q=>[q[0]-.374,.292,q[2]]
export const babyCount=hard=>hard?5:3
export function hatchPlace(nest,i,total){
 const n=nests[nest]
 const angle=6.283185*(i+.175)/total
 const r=total===3?.154:.211
 return ground(n.x-r*Math.cos(angle),n.z+r*Math.sin(angle))
}
export function nearestSegment(px,pz,x,z,a,b){
 const dx=a-x,dz=b-z
 const t=clamp(((px-x)*dx+(pz-z)*dz)/(dx*dx+dz*dz||1))
 const qx=x+t*dx,qz=z+t*dz
 return {x:qx,z:qz,t,d:Math.hypot(px-qx,pz-qz)}
}
export function shadeRack(nest,hard){
 return nests[nest].lamps.slice(0,hard?3:2).map(i=>({i,credit:'',done:0,strength:0,stamp:null,angle:0}))
}
// A windbreak can be driven into any patch of sand crossing the beam.
// Its projected width falls as the bird turns the leaf edge-on.
export function screenFit(o,q,yaw,nest,hard=false){
 const a=lampPos(o.i),b=nestPos(nest),n=toward(b,a)
 const point=relative(q,yaw,0,0,.187)
 const foot=center(point),track=nearestSegment(foot[0],foot[2],a[0],a[2],b[0],b[2])
 const fall=q[1]-surface(q[0],q[2]),width=Math.abs(Math.cos(yaw-n))
 const min=hard?.243:.197,max=hard?.736:.792
 const height=Math.max(0,fall)
 const strength=(1-shade(.129,.28,height))*shade(min-.13,min,track.t)*shade(max+.13,max,track.t)*
   shade(hard?.43:.234,hard?.766:.683,width)*(1-shade(width*.347,width*.633+.058,track.d))
 return {i:o.i,foot,yaw,n,width,height,t:track.t,d:track.d,strength,spot:blend(a,b,.494)}
}
export function screenAt(d,q,yaw){
 let best,score=-Infinity
 for(const o of d.screens)if(!o.done){
  const k=screenFit(o,q,yaw,d.nest,d.hard)
  const rating=k.strength*6-k.d-Math.abs(k.t-.49)*.84
  if(rating>score){best=k;score=rating}
 }
 return best
}
export function beamLight(q,yaw,riding=false){
 const floor=surface(q[0],q[2])
 if(!inReserve(q)||q[1]>floor+3.46||q[1]<floor-.267)return null
 const v=relative(q,yaw,0,0,riding?-.51:.578+(q[1]-floor)*.51)
 const h=surface(v[0],v[2])
 return {q:[v[0],h+.022,v[2]],r:riding?3.37:3.174-.169*Math.max(0,q[1]-floor),team:false}
}
export const beamPhases=phase=>phase==='shore'||phase==='channel'||phase==='ropes'||phase==='release'
export const ridePhases=phase=>phase==='channel'||phase==='ropes'||phase==='release'||phase==='free'
export const chapterNames={
 lobby:'Пункт наблюдения',shade:'Заслоните огни',hatch:'Первая трещинка',shore:'Дорога к воде',
 channel:'За скатом',ropes:'Сеть на рифе',release:'В открытое море',free:'Прогулка со скатами',result:'Патруль вернулся'
}
export const nestOptions=['Сначала погасите огни у тропы. Дорога к воде проходит между корягами.','Северное гнездо у зарослей. Узкая отмель ведёт прямо к крабьей норе.','Южное гнездо на косе. Отлив обнажил на пути коряги.']
export const hatchNames=['Горошина','Топот','Лепёшка','Компас','Перец']
