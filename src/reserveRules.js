import {packStart,resetDial} from './rescueRules.js'
// Axes match World. Camera locations are the centres of the objective lenses,
// and the points below are measured on the real perches of the three lookouts.
export const sightings=[
 {id:'field0',name:'Веранда',bird:1,nick:'Персик',nameBird:'Солнечная аратинга',icon:'sun',tone:0xffae1b,
  cam:[32.447,16.341,26.47],foot:15,aim:.154,height:.26,
  perches:[[43.918,16.877,27.353],[46.462,18.922,29.949],[44.394,17.096,28.647]],
  guide:'Вдоль моста, на страховочном тросе',motif:'На медном кольце видны два острова, соединённые мостом.'},
 {id:'field1',name:'Лагуна',bird:4,nick:'Сметана',nameBird:'Желтохохлый какаду',icon:'waves',tone:0x45d8d8,
  cam:[-22.785,2.319,63.08],foot:1.109,aim:.18,height:.333,
  perches:[[-26.526,.771,63.759],[-29.395,1.276,60.128],[-35.982,6.978,57.745]],
  guide:'На борту гребной лодки',motif:'На лапке у Сметаны подвеска. Там два берега и ни одного перекрёстка.'},
 {id:'field2',name:'Венец храма',bird:0,nick:'Кармен',nameBird:'Красный ара',icon:'flower-2',tone:0xff7466,
  cam:[43,19.548,-52.918],foot:18.26,aim:.18,height:.317,
  perches:[[39.536,12.715,-45.011],[46.464,12.715,-45.011],[49.091,13.617,-48.311]],
  guide:'На каменной птице справа, ниже штатива',motif:'На кольце у Кармен вырезана целая цепь островов. Нужно добраться до каждого.'}
]
export const altars=['shrineL','shrineR','shrineC']
export const altarsWhere=[[39.489,10.196,-53.542],[46.511,10.196,-53.542],[43,9.317,-48]]
export const lookoutNames=['Янтарный берег','Бирюзовый берег','Солнце']
export const landmark={
  waterfall:[-7,4.14,-24.765],book:[29.529,15.818,33.742],
  arch:[-11.893,11.912,83.393],high:[-23.8,33.396,-111],station:[-21.826,12.022,-115.974],below:[-21,11.781,-123.37],
  seaWindow:[-11.447,4.1,83.311],base:[0,6.65,-10]
}
export function reserveSites(place){
 for(let o of sightings)place(o.id,[o.cam[0],o.cam[1]-.25,o.cam[2]],'Камера · '+o.name,'aperture',2.012,2)
 altars.forEach((k,i)=>place(k,altarsWhere[i],lookoutNames[i]+' · храм','landmark',i===2?2.57:2.22,2))
 place('rune',landmark.waterfall,'Лик Солнца','sun',2.51,2)
 place('tideBook',landmark.book,'Дневник смотрителя','notebook-tabs',1.873,2)
 place('tideArch',landmark.arch,'Сундук у моря','package-open',2.114,2)
 place('northLog',landmark.station,'Радиорубка','radio-tower',2.237,2)
 place('highNest',landmark.high,'Гнездо на перевале','birdhouse',2.53,2)
}
const bounded=(x,a,b)=>Math.max(a,Math.min(b,x))
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
const face=(a,b)=>Math.atan2(a[0]-b[0],a[2]-b[2])
export const wrapAngle=u=>Math.atan2(Math.sin(u),Math.cos(u))
export const shotsTaken=o=>o?.observed?.reduce((n,k)=>n+k,0)||0
export const fieldProgress=o=>o?.observed?.filter(n=>n===3).length||0
export const markPlace=(i,k)=>sightings[i].perches[Math.min(2,k)]
export const opticFov=zoom=>2*Math.atan(.404/zoom)*180/Math.PI
export function sightLine(i,k){
   const o=sightings[i],a=o.cam,b=markPlace(i,k).slice()
   b[1]+=o.aim
   const yaw=face(a,b),r=dist(a,b)
   const pitch=Math.asin((b[1]-a[1])/r)
   return {yaw,pitch,r,b,mag:r*.808*.328/o.height}
}
export function judge(i,k,{yaw,pitch,zoom,focus},r,now){
   let q=sightLine(i,k)
   const o=sightings[i]
   const frame=o.height*zoom/(.808*q.r)
   const x=wrapAngle(yaw-q.yaw)*Math.cos(q.pitch)*zoom/.808,y=(pitch-q.pitch)*zoom/.808
   const centered=Math.hypot(x,y)<.114
   const sized=frame>.164&&frame<.772
   const sharp=Math.abs(focus-q.r)<Math.max(.361,q.r*.073)
   const flying=(r.rest[i]||0)>now
   const display=k===2
   const u=now-(r.call[i]||0)
   const wings=u>232&&u<1394
   let step=flying?'air':!centered?'frame':!sized?frame>.772?'far':'near':!sharp?'focus':display&&!wings?'call':'snap'
   return {step,centered,sized,sharp,x,y,frame,r:q.r,flying,wings,display}
}
export const distance=dist
export const soothe=t=>{let k=bounded(t,0,1);return k*k*(3-2*k)}
// Flight between exposures, with a climb and a braking flare. Every client
// evaluates the motion from a server timestamp, even observers without a lens.
export function dart(i,k){
 let o=sightings[i],a=o.perches[k-1],b=o.perches[k]
 return 441+dist(a,b)*135
}
export function sightBird(i,r,now){
 const {perches:v,cam}=sightings[i],k=Math.min(2,r.observed[i])
 const b=v[k],until=r.rest[i],groundYaw=face(b,cam)+(.755+.357*(i/2))*((i+k)%2?-1:1)
 if(k===0||now>=until)return {p:b,fly:false,yaw:groundYaw}
 const a=v[k-1],time=dart(i,k)
 const u=bounded(1-(until-now)/time,0,1),v0=soothe(u)
 const rise=1+dist(a,b)*.164
 let p=b.map((z,j)=>a[j]+(z-a[j])*v0)
 const wing=Math.sin(Math.PI*u)
 p[1]+=rise*wing
 p[0]+=.413*wing;p[2]-=.398*wing
 const y=face(a,b),pitch=Math.atan2((b[1]-a[1])*6*u*(1-u)+rise*Math.PI*Math.cos(Math.PI*u),Math.max(2.6,dist(a,b)*6*u*(1-u)))
 return {p,fly:true,yaw:y+wrapAngle(groundYaw-y)*soothe((u-.812)/.188),pitch:bounded(pitch,-.648,.477),flare:soothe((u-.68)/.32)}
}
export function reserveStart(seed){
 return {...packStart(),receiver:resetDial(seed),seed,nest:false,shrine:false,observed:[0,0,0],rest:[0,0,0],call:[0,0,0],first:[null,null,null],sightBy:[],witnesses:[],
  island:{stage:0,crew:[],paths:[],log:[],marks:[],v:0,moves:0,best:[],hint:-1,hints:0,actors:[],flash:0},
  keepsakes:[],arc:0,station:0,recovery:0,bond:0,flyHome:0}
}
