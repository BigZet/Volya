import * as T from 'three'
import {PI,TAU,V,canvasTex,mat,tex} from './geo'
import {Panorama,coords} from './nevaMesh'
import {boatAt} from './nevaRoutes'
import {sfx} from './sound'

const {sin,cos,min,max,abs}=Math
const center=[122.62,0,108.5],yaw=-PI*.5
const half=6.626
const bottle=0x304f4a,black=0x18312f,dark=0x173333,white=0xf9e2b3,brass=0xb88a49,verdigris=0x529083,fire=0x9a3a2a
const clip=t=>min(1,max(0,t))
const smooth=t=>{t=clip(t);return t*t*t*(10+t*(6*t-15))}
const plate=(text,key)=>tex('sluice-'+key,()=>canvasTex(1248,190,(c,w,h)=>{
 c.fillStyle='#153735';c.fillRect(0,0,w,h)
 c.strokeStyle='#e2b776';c.lineWidth=7;c.strokeRect(6,6,w-12,h-12)
 c.strokeStyle='#8c7253';c.lineWidth=2;c.strokeRect(20,20,w-40,h-40)
 c.fillStyle='#ffe2a1';c.font='bold 99px Georgia, serif';c.textBaseline='middle';c.textAlign='center'
 c.fillText(text,w/2,104,w-125)
 for(const x of [44,1204])for(const y of [41,149]){c.beginPath();c.arc(x,y,7,0,TAU);c.fill()}
}))
function emblem(){
 const map=plate('НЕРПИЧИЙ  ШЛЮЗ','marble')
 return mat(0xffe6c1,.476,.164,{map,emissiveMap:map,emissive:0xffe4aa,emissiveIntensity:.31})
}
function roof(q,m,s,e){
 const base=9.608
 for(let k=0;k<8;k++){
  const radius=t=>1.277-.859*Math.pow(t,.578)
  const p=(u,v)=>[radius(v)*sin(u*TAU/8),base+1.184*v,radius(v)*cos(u*TAU/8)]
  for(let n=0;n<6;n++){
   const a=p(k,n/6),b=p(k+1,n/6),c=p(k+1,(n+1)/6),d=p(k,(n+1)/6)
   q.quad(m.sheet,k%2?0x286958:0x36665b,q.point(...a),q.point(...b),q.point(...c),q.point(...d))
   q.pole(a,d,.024,m.cast,verdigris,5)
  }
 }
 for(const [a,b,r,rt,hue]of [[9.52,9.599,1.228,1.314,black],[10.749,10.842,.482,.48,brass],
  [10.841,11.169,.341,.341,black],[11.163,11.217,.397,.418,brass],[11.215,11.599,.41,.054,verdigris],[11.573,12.37,.049,.025,brass]]){
  q.pole([0,a,0],[0,b,0],r,m.cast,hue,8,rt,true)
 }
 q.pole([0,10.933,0],[0,11.092,0],.348,e,white,8)
 q.pole([0,12.313,0],[0,12.435,0],.076,m.cast,brass,10,.041,true)
 const shade=s>0?fire:0x11548b
 const f=(t,h)=>q.point(.12*sin(t*4.273),12.072+.171*h*(1-t*.819)-.091*t,1.244*t)
 for(let j=0;j<7;j++){
  const a=f(j/7,-1),b=f((j+1)/7,-1),c=f((j+1)/7,1),d=f(j/7,1)
  q.quad(m.trim,j===1?white:shade,a,b,c,d);q.quad(m.trim,j===1?white:shade,a,d,c,b)
 }
}
function tower(w,p,m,s,e){
 const q=p.cloneAt(s*half,0)
 const box=(h,y,d,w,finish,ink)=>q.box(0,y,0,w,h,d,finish,ink)
 box(2.917,1.328,2.638,1.698,m.limestone,0x89796c)
 box(.222,2.862,2.887,1.871,m.stone,0xb19880)
 box(.337,3.126,2.769,1.751,m.stone,0x9a806d)
 for(const h of [.706,1.171,1.638,2.136])box(.051,h,2.665,1.733,m.stone,0x675e55)
 box(3.606,5.067,2.393,1.539,m.red,0x944c3d)
 for(let k of [-1,1]){
  const face=q.cloneAt(0,0,k>0?0:PI)
  for(const u of [-.692,.692]){
   face.box(u,5.193,1.196,.189,3.782,.244,m.stone,0xaf9e87)
   for(let j=0;j<8;j++)face.box(u,3.456+.447*j,1.21,.218,.314,.254,m.limestone,0xd1bc96)
  }
  face.box(0,4.876,1.203,1.086,2.973,.218,m.cast,black)
  face.box(0,4.833,1.303,.847,2.806,.156,m.sheet,bottle)
  for(const h of [3.684,4.633,5.515,6.177]){
   face.box(0,h,1.382,.931,.053,.043,m.cast,verdigris)
   for(let u of [-.341,.341])face.pole([u,h,1.401],[u,h,1.439],.022,m.cast,brass,7,.021,true)
  }
  face.pole([.232,4.578,1.423],[.232,4.794,1.423],.014,m.cast,brass,7)
 }
 for(const h of [3.293,6.531,6.903,7.276,9.313])box(.134,h,2.748,1.871,m.stone,0xd4c19e)
 box(2.48,8.207,1.759,1.632,m.sheet,bottle)
 for(let j=0;j<4;j++){
  const face=q.cloneAt(0,0,j*PI/2)
  face.box(0,8.278,.894,1.397,1.62,.107,m.cast,black)
  face.box(0,8.289,.954,1.287,1.517,.025,e,0xffdb9e)
  for(let k=-2;k<=2;k++)face.box(k*.311,8.29,.979,.036,1.553,.062,m.cast,bottle)
  for(let y of [7.547,8.072,8.654,9.012])face.box(0,y,.98,1.358,.046,.054,m.cast,black)
  face.box(0,7.443,.932,1.581,.091,.213,m.cast,brass)
 }
 box(.233,9.44,2.061,2.069,m.cast,bottle)
 roof(q,m,s,e)
 w.hit(...q.point(0,1.606,0),2.646,3.264,1.738)
 w.hit(...q.point(0,4.932,0),2.547,3.372,1.542)
 w.hit(...q.point(0,8.139,0),1.983,3.062,1.868)
 w.hit(...q.point(0,10.084,0),1.655,.977,1.503)
 w.hit(...q.point(0,10.995,0),.798,.88,.744)
 w.perch(q.point(-.326,11.239,0),q.point(.326,11.239,0),'Фонарь шлюза')
}
function windlass(w,p,m,sign){
 const x=sign*5.319,y=6.143,z=1.025
 const wheel=new Panorama(),anchor=new T.Group()
 w.live.add(anchor);anchor.position.set(...p.point(x,y,z));anchor.rotation.y=yaw
 const c=(i,r,z=.063)=>[cos(i*TAU/36)*r,sin(i*TAU/36)*r,z]
 for(let j=0;j<36;j++){
  wheel.pole(c(j-.096,.613),c(j+1.096,.613),.073,m.cast,black,7)
  wheel.pole(c(j-.071,.519,.139),c(j+1.071,.519,.139),.027,m.cast,brass,6)
  if(j%2===0)wheel.pole(c(j,.628),c(j,.739),.073,m.cast,bottle,4,.056,true)
  if(j%6===0){
   wheel.pole(c(j,.081),c(j,.57),.043,m.cast,bottle,6,.067)
   wheel.pole(c(j,.534,.112),c(j,.534,.196),.043,m.cast,brass,8,.029,true)
  }
 }
 wheel.pole([0,0,-.12],[0,0,.179],.143,m.cast,bottle,12,.181,true)
 wheel.pole([0,0,.177],[0,0,.228],.113,m.cast,brass,12,.074,true)
 const cog=wheel.flush(anchor,{name:'Ворот шлюза'})
 p.pole([x,y,.081],[x,y,1.17],.083,m.cast,brass,9)
 p.box(x,y,.213,.821,.578,1.209,m.cast,black)
 for(let u of [x-.427,x+.427]){
  p.pole([u,1.224,.723],[u,6.488,.723],.024,m.cast,black,6)
  p.pole([u,1.224,.783],[u,6.488,.783],.018,m.cast,brass,6)
 }
 return t=>cog.rotation.z=sign*t*4.427
}
function gate(w,p,m){
 const q=new Panorama()
 const pointer=emblem()
 q.box(0,.866,0,11.837,1.741,.326,m.sheet,fire)
 for(let s of [-1,1]){
  const face=q.cloneAt(0,0,s>0?0:PI)
  for(let j=-11;j<=11;j++){
   const x=j*.497
   face.box(x,.86,.216,.111,1.716,.183,m.cast,black)
   face.box(x,.84,.316,.172,1.597,.036,m.cast,bottle)
   for(let h of [.31,.937,1.45])face.pole([x,h,.326],[x,h,.374],.022,m.cast,brass,6,.021,true)
   if(j<11){
    const rising=j%2===0
    face.pole([x,rising?.209:1.415,.266],[x+.497,rising?1.415:.209,.266],.043,m.cast,0x4b625b,4)
   }
  }
  for(const y of [.098,1.671]){
   face.box(0,y,.216,11.921,.197,.604,m.cast,bottle)
   face.box(0,y+.016,.521,11.863,.036,.031,m.cast,brass)
  }
  face.box(0,.892,.437,4.683,.802,.107,m.cast,black)
  face.plane(0,.892,.498,4.601,.718,pointer,0xffffff,coords())
  for(let k=0;k<33;k++){
   const x=(k-16)*.354
   face.quad(m.trim,k%2?white:fire,face.point(x-.168,.039,.543),face.point(x+.178,.039,.543),face.point(x+.232,.177,.543),face.point(x-.113,.177,.543))
  }
 }
 const item=q.flush(w.live,{name:'Щит шлюза'})
 item.position.set(...p.point(0,0,0));item.rotation.y=yaw
 const hit=w.hit(...p.point(0,2.657,0),.757,1.747,11.82)
 return (h,dt,eye)=>{
  const was=hit[4],height=1.764
  item.position.y=h
  hit[1]=h;hit[4]=h+height
  if(!eye||abs(eye.x-center[0])>.342||abs(eye.z-center[2])>5.881)return
  if(abs(eye.y-was)<.023)eye.y=h+height
  else if(eye.y<h+.015&&eye.y+.302>h&&dt<.12)eye.y=h-.319
 }
}
function footbridge(w,p,m){
 p.box(0,6.699,0,11.947,.43,2.177,m.cast,bottle)
 p.box(0,6.926,0,12.097,.052,2.18,m.wood,0xba8d68)
 w.hit(...p.point(0,6.689,0),2.181,.526,11.931)
 for(let s of [-1,1]){
  const z=s*1.092
  p.box(0,6.703,z,12.103,.118,.123,m.cast,verdigris)
  p.box(0,7.891,z,11.921,.064,.071,m.cast,brass)
  p.box(0,7.378,z,11.918,.037,.036,m.cast,dark)
  for(let j=-12;j<=12;j++){
   const x=j*.48
   p.pole([x,6.933,z],[x,7.897,z],.021,m.cast,black,6)
   if(j<12)p.pole([x,7.416,z],[x+.48,7.862,z],.013,m.cast,verdigris,5)
  }
  w.perch(p.point(-5.751,7.919,z),p.point(5.751,7.919,z),'Переход шлюза')
 }
}
export function lockHouse(w,m){
 const p=new Panorama().cloneAt(center[0],center[2],yaw)
 const lights=mat(0xffdaa4,.404,.074,{emissive:0xffb66a,emissiveIntensity:.086})
 const gears=[]
 for(let s of [-1,1]){
  tower(w,p,m,s,lights)
  gears.push(windlass(w,p,m,s))
 }
 footbridge(w,p,m)
 const lower=gate(w,p,m)
 p.flush(w.live,{name:'Нерпичий шлюз',w,distance:157})
 const origin=V(...center)
 let prior=-1
 w.tick((t,dt,s,p,now)=>{
  const d=origin.distanceTo(p)
  lights.emissiveIntensity=.122+1.885*(w.night||0)
  let open=0
  for(const i of [5,6]){
   const x=boatAt(i,now)[0]-center[0]
   open=max(open,smooth((x+32.71)/21.551)*smooth((33.487-x)/21.467))
  }
  for(const move of gears)move(open)
  // The gates remain high enough for a launch, lowering only after the
  // second stern wave has passed. Their top lip is a moving perch.
  lower(1.476+2.533*open,dt,p)
  if(d<29&&prior>=0&&((prior===0&&open>0)||(prior===1&&open<1)))sfx('switchboard',0,.422)
  prior=open
 })
}
