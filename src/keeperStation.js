import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,textured,tint,V} from './geo'
import {bolt,capsule,circ,curved,disk,edging,finishes,grain,metal,profile,saturate,tile} from './details'
import {centred,enamel,scuff} from './nevaSigns'
import {iceCave} from './iceCave'

const rust=0xba431d,ash=0xe2d9b7,teal=0x2b5757,black=0x212933
function cabinMap(){
 return tile('reserve/station',(c,W,H)=>{
  c.fillStyle='#223f42';c.fillRect(0,0,W,H)
  c.strokeStyle='#d9c594';c.lineWidth=8;c.strokeRect(13,13,W-26,H-26)
  c.lineWidth=2;c.strokeRect(23,23,W-46,H-46)
  c.fillStyle='#cb5d3b';c.beginPath();c.arc(187,180,108,0,TAU);c.fill()
  c.save()
  c.translate(187,180)
  c.fillStyle='#fcf5d7'
  c.beginPath();c.moveTo(-86,34);c.quadraticCurveTo(-75,-70,27,-77)
  c.quadraticCurveTo(54,-72,64,-46);c.lineTo(39,-44)
  c.quadraticCurveTo(94,-15,59,51)
  c.quadraticCurveTo(64,9,13,7);c.quadraticCurveTo(4,49,38,68)
  c.lineTo(-27,91);c.lineTo(-45,62);c.lineTo(-88,57);c.fill()
  c.fillStyle='#183d40';c.beginPath();c.arc(27,-42,10,0,TAU);c.fill()
  c.beginPath();c.moveTo(-74,39);c.quadraticCurveTo(-60,-31,-7,-22)
  c.quadraticCurveTo(-37,-9,-48,43);c.closePath();c.fill()
  c.restore()
  centred(c,'СТАНЦИЯ   ЗАПОВЕДНИКА',790,78,771,49,'#f6e5bc','Arial','bold',true)
  centred(c,'МАЯК  ·  17',787,188,794,141,'#fff5d4','Georgia','bold',true)
  centred(c,'УЧЁТ  ПЕРЕЛЁТНЫХ  ПТИЦ',790,298,771,42,'#edc16a','Arial','bold',true)
  c.strokeStyle='#e8b878';c.lineWidth=3
  for(let y of [109,259]){c.beginPath();c.moveTo(397,y);c.lineTo(1178,y);c.stroke()}
  scuff(c,W,H,361,.278)
 },1280,360)
}
function stationBill(g,m,x,y,z,span){
 const q=group(g,x,y,z)
 q.rotation.y=PI
 const map=cabinMap()
 const paper=mat(0xfff9ed,.522,.148,{map,emissive:0xffffce,emissiveMap:map,emissiveIntensity:.154})
 const h=span*360/1280
 block(q,0,0,0,span+.09,h+.086,.106,m.darkWood,1.432,.026)
 plane(q,0,0,.058,span,h,paper)
 for(let a of [-1,1])for(let b of [-1,1])bolt(q,a*(span*.5-.139),b*(h*.5-.122),.066,.023,m.brass,.43*a*b)
}
export function routeMap(){
 return tile('reserve/map',(c,W,H)=>{
  const next=rng(3197)
  c.fillStyle='#e0d5ae';c.fillRect(0,0,W,H)
  c.strokeStyle='#958465';c.strokeRect(14,14,W-28,H-28)
  c.lineWidth=3;c.strokeRect(70,96,882,547)
  c.save();c.beginPath();c.rect(70,96,882,547);c.clip()
  c.fillStyle='#608b87';c.fillRect(70,96,882,547)
  for(let [x,y,r] of [[377,213,223],[632,302,169],[726,227,119],[223,203,118],[390,347,135],[195,552,59],[362,516,63],[483,601,41],[678,554,82],[820,584,58],[881,443,42]]){
   const skew=.67+next()*.54
   for(let j=0;j<7;j++){
    c.fillStyle=['#e5d392','#d8cd8f','#bdba79','#a0b069','#8d9e65','#6a8c5b','#63836a'][j]
    c.beginPath()
    for(let k=0;k<92;k++){
     const a=TAU*k/92
     const r1=r*(.956-.123*j+.137*Math.sin(a*3.27+x)+.068*Math.cos(a*8)+.073*next())
     c.lineTo(x+r1*Math.cos(a)*skew,y+r1*Math.sin(a))
    }
    c.closePath();c.fill()
   }
  }
  c.lineWidth=1;c.strokeStyle='#4b47383a'
  for(let x=70;x<952;x+=77)c.strokeRect(x,96,1,547)
  for(let y=96;y<643;y+=77)c.strokeRect(70,y,882,1)
  c.restore()
  const sites=[[302,144,'Маяк-17'],[612,301,'Храм'],[378,379,'Водопад'],[561,465,'Дупло'],[222,553,'Лагуна']]
  c.strokeStyle='#8c3522';c.lineWidth=5;c.setLineDash([13,9])
  c.beginPath()
  for(let [x,y] of sites)c.lineTo(x,y)
  c.stroke();c.setLineDash([])
  for(let [x,y,t] of sites){
   c.fillStyle='#f5d09b';c.beginPath();c.arc(x,y,12,0,TAU);c.fill()
   c.fillStyle='#c54726';c.beginPath();c.arc(x,y,8,0,TAU);c.fill()
   c.fillStyle='#f8eec7ed';c.fillRect(x+19,y-11,111,34)
   centred(c,t,x+74,y+6,104,25,'#343625','Georgia','bold')
  }
  centred(c,'ПОСТЫ НАБЛЮДЕНИЯ',517,56,661,43,'#263f3d','Georgia','bold',true)
  centred(c,'ОРНИТОЛОГИЧЕСКАЯ СТАНЦИЯ   •   СХЕМА ОБХОДА',513,678,868,22,'#554a35','Arial','bold',true)
  scuff(c,W,H,326,.158)
 },1024,720)
}
function oilLamp(g,m,x,y,z,s=.761){
 const lamp=group(g,x,y,z)
 lamp.scale.setScalar(s)
 profile(lamp,0,0,0,[[.021,0],[.162,.01],[.173,.056],[.141,.102],[.136,.178],[.082,.199],[.081,.213]],m.red,23)
 profile(lamp,0,0,0,[[.086,.194],[.107,.245],[.119,.347],[.097,.42],[.085,.491],[.081,.497]],m.warm,22)
 profile(lamp,0,0,0,[[.17,.483],[.166,.529],[.113,.557],[.083,.635],[.053,.651]],m.red,23)
 for(let side of [-1,1]){
  curved(lamp,[[side*.141,.081,0],[side*.194,.159,0],[side*.197,.471,0],[side*.164,.582,0],[0,.628,0]],.023,m.red,17,7)
  rod(lamp,[-.126,.232,side*.092],[.116,.483,side*.094],.009,m.gun,5)
  rod(lamp,[.126,.232,side*.092],[-.116,.483,side*.094],.009,m.gun,5)
 }
 curved(lamp,[[-.174,.546,0],[-.147,.824,.013],[0,.879,.013],[.168,.818,0],[.171,.58,0]],.009,m.gun,21,6)
 glow(lamp,.004,.344,.038,.992,0xffa553,.497)
}
function awning(w,g,m){
 const body=(x,y,z,wid,h,d,shade=m.aged,r=.011)=>{
  block(g,x,y,z,wid,h,d,shade,1.799,r)
  w.hit(x,y,z,wid,h,d)
 }
 const y=14.463
 for(let x of [-24.976,-17.029])for(let z of [-121.489,-115.834]){
  body(x,12.708,z,.231,3.416,.243)
  for(let dy of [11.18,11.417,14.121,14.297])box(g,x,dy,z,.268,.096,.267,m.iron,.009,1)
  rod(g,[x,13.286,z],[x+(x<-21?1:-1)*1.061,14.498,z],.089,m.aged,7)
  rod(g,[x,13.417,z],[x,14.477,z+(z< -118?1:-1)*1.034],.084,m.aged,7)
 }
 for(let z of [-121.489,-115.834]){
  body(-20.997,y,z,8.718,.247,.234)
  w.perch([-25.106,y+.124,z],[-16.996,y+.124,z],'Балка навеса')
 }
 for(let x of [-24.976,-17.029]){
  body(x,14.672,-118.649,.226,.214,6.337,m.darkWood)
  w.perch([x,14.783,-121.501],[x,14.783,-115.78],'Балка навеса')
 }
 body(-21.118,14.866,-118.701,.161,.152,6.129)
 w.perch([-21.118,14.944,-121.412],[-21.118,14.944,-115.741],'Жердь под сводом')
 stationBill(g,m,-21.017,14.293,-121.681,3.146)
 w.hit(-21.017,14.293,-121.681,3.194,.953,.112)
 for(let side of [-1,1]){
  const x=-21.017+side*1.884
  rod(g,[x,14.473,-121.731],[x,14.058,-121.733],.017,m.iron,6)
  oilLamp(g,m,x,13.451,-121.732,.713)
 }
 // A low, hand-tied perch just inside the entrance.
 for(let x of [-19.746,-17.328]){
  body(x,11.593,-120.731,.097,1.186,.106)
  for(let j=0;j<4;j++)circ(g,x,12.139+j*.029,-120.731,.079,.014,m.rope,9)
 }
 rod(g,[-19.913,12.238,-120.731],[-17.177,12.238,-120.731],.062,m.aged,11)
 w.hit(-18.54,12.232,-120.731,2.732,.132,.136)
 w.perch([-19.898,12.299,-120.731],[-17.197,12.299,-120.731],'Жёрдочка смотрителя')
 // Sagging cable and frosted bulbs crossing under the vault.
 for(let x of [-23.617,-18.376]){
  const cable=[]
  const at=v=>[x,14.47-.493*Math.sin(v*PI),-121.537+v*5.62]
  for(let i=0;i<=16;i++){
   const t=i/16
   const a=at(t)
   cable.push(a)
   if(i%3===1){
    cyl(g,x,a[1]-.067,a[2],.029,.137,m.iron,6)
    oval(g,x,a[1]-.163,a[2],.069,.073,.068,m.warm,8)
   }
  }
  curved(g,cable,.012,m.iron,23,5)
 }
}
function luggage(w,g,m,x,z,levels=1,turn=0,finish=m.caseLeather){
 for(let i=0;i<levels;i++){
  const p=group(g,x,11.195+i*.39,z)
  p.rotation.y=turn+PI
  let tone=i===0&&levels>1?m.caseGrey:finish
  const d=.671
  box(p,0,0,0,1.031,.389,d,tone,.054,2)
  box(p,0,.064,0,1.033,.019,d+.004,m.iron,.007,1)
  for(let sx of [-1,1]){
   const u=sx*.317
   box(p,u,.004,0,.059,.389,d+.005,m.straps,.017,1)
   box(p,u,.036,.355,.077,.112,.037,m.antique,.011,1)
   box(p,u,.051,.378,.046,.064,.012,m.gun,.003,1)
   for(let v of [-1,1])for(let a of [-1,1]){
    box(p,sx*.469,v*.146,a*.291,.094,.089,.088,m.antique,.022,1)
    box(p,sx*.446,v*.147,a*.312,.121,.081,.052,m.antique,.013,1)
    bolt(p,sx*.437,v*.144,a*.341,.009,m.gun)
   }
  }
  curved(p,[[-.139,.029,.339],[-.121,.028,.418],[.11,.028,.418],[.147,.029,.343]],.017,m.straps,12,7)
  for(let side of [-1,1])box(p,side*.144,.024,.347,.057,.068,.023,m.antique,.004,1)
  label(p,i?'СВЯЗЬ   ·   17':'ЗАПОВЕДНИК',-.228,-.075,.341,.326,.081,'#efe4cd','#354642','bold',172)
 }
 w.hit(x,11+.195*levels,z,1.029,.39*levels,.674)
}
function upturnedBoat(w,g,m){
 const x=-24.012,z=-118.342,h=11.564
 const p=group(g,x,h,z)
 for(let side of [-1,1]){
  const point=(u,v)=>{
   let span=(.222+.773*Math.sin(PI*u)**.61)*(1-.64*Math.pow(u,4))
   let t=Math.sin(v*PI*.5)
   return [side*.789*span*Math.cos(v*PI*.5)**.847,.065+.648*t+.08*(2*u-1)**2-.258*(1-span),2.322-4.526*u]
  }
  for(let i=0;i<8;i++){
   const surface=grid(36,3,(u,v)=>{
    const q=(i+v)/8
    return {p:point(u,q),uv:[5.571*u,.229*i+.221*v]}
   },side<0)
   mesh(p,surface,i===1?m.cream:i===2?m.red:i<5?m.turquoise:m.hull)
   const seam=Array.from({length:22},(_,j)=>point(j/21,i/8))
   curved(p,seam,i===0?.039:.012,i===0?m.hull:m.darkWood,24,5)
  }
  const end=grid(6,8,(u,v)=>{
   const a=point(0,v)
   return [a[0]*u,a[1],a[2]]
  },side<0)
  mesh(p,end,m.hull)
 }
 const ridge=Array.from({length:19},(_,j)=>{
  const u=j/18,span=(.222+.773*Math.sin(PI*u)**.61)*(1-.64*Math.pow(u,4))
  return [0,.713+.08*(2*u-1)**2-.258*(1-span),2.322-4.526*u]
 })
 curved(p,ridge,.051,m.aged,26,8)
 for(let a of [-1.367,1.367]){
  for(let s of [-1,1])block(p,s*.489,-.306,a,.106,.519,.151,m.darkWood,1.71)
  block(p,0,-.014,a,1.71,.139,.182,m.aged,2.61)
  w.hit(x,h-.287,z+a,1.591,.565,.177)
 }
 w.hit(x,h+.254,z+.076,1.329,.507,4.175)
 w.hit(x,h+.636,z,.774,.267,3.121)
 w.perch([x,h+.755,z-1.243],[x,h+.755,z+1.238],'Киль ялика')
 const plate=group(p,.773,.241,.363)
 plate.rotation.y=PI*.5
 label(plate,'ЯЛ   •   17',0,0,0,.729,.211,'#e6dfc5','#234343','bold',224)
 // Oars hung from one post and a coil of hemp on the decking.
 for(let j=0;j<2;j++){
  const q=group(g,-23.534+j*.237,11.047,-121.318)
  q.rotation.z=.256+j*.03
  q.rotation.x=.12
  cyl(q,0,1.042,0,.029,2.018,m.aged,9,.024)
  capsule(q,0,.307,0,.173,.576,.043,.066,m.turquoise)
  capsule(q,0,.14,.009,.177,.081,.032,.009,m.cream)
  cyl(q,0,2.072,0,.041,.148,m.darkWood,7)
 }
 for(let j=0;j<8;j++)circ(g,-24.42+.019*Math.sin(j),11.032+j*.029,-120.926,.263+.043*Math.sin(j*3.96),.021,m.rope,23)
}

function stationDesk(w,g,m){
 const x=-21.123,z=-115.921,bottom=11
 const p=group(g,x,bottom,z)
 for(let k of [-1,1]){
  for(let i of [-1,1]){
   block(p,k*1.559,.412,i*.291,.118,.824,.118,m.aged,1.173)
   box(p,k*1.559,.082,i*.291,.138,.156,.138,m.gun)
  }
  block(p,k*1.559,.313,0,.099,.081,.781,m.darkWood,1.211)
 }
 block(p,0,.769,0,3.318,.201,.627,m.darkWood,1.12)
 block(p,0,.874,0,3.536,.101,.891,m.aged,1.51,.014)
 block(p,0,.311,0,3.182,.131,.092,m.aged,2.117)
 w.hit(x,11.819,z,3.52,.211,.891)
 w.hit(x,11.313,z,3.174,.133,.117)
 for(let sign of [-1,1])w.hit(x+sign*1.562,11.413,z,.135,.826,.713)
 for(let j=0;j<13;j++){
  let u=(j-6)*.304
  block(p,u,1.564,.527,.3,3.119,.117,m.aged,2.187)
 }
 for(let h of [.16,1.132,2.856])block(p,0,h,.426,4.127,.152,.092,m.darkWood,1.523)
 w.hit(x,12.556,z+.518,3.954,3.111,.137)
 const board=group(p,-.16,1.991,.343)
 board.rotation.y=PI
 box(board,0,0,0,2.337,1.646,.081,m.iron)
 plane(board,0,0,.045,2.299,1.597,mat(0xf8edcf,.811,.076,{map:routeMap()}))
 for(let a of [-1,1])for(let b of [-1,1])bolt(board,a*1.051,b*.716,.054,.021,m.brass)
 oilLamp(p,m,1.277,.927,.172)
 // Steel thermos, tin cup and field glasses.
 const bottle=group(p,-1.379,.927,.006)
 profile(bottle,0,0,0,[[.06,0],[.084,.024],[.082,.325],[.071,.367],[.053,.381],[.059,.413]],m.turquoise,18)
 cyl(bottle,0,.38,0,.069,.052,m.chrome,18)
 cyl(bottle,0,.452,0,.073,.111,m.iron,18)
 circ(bottle,0,.087,0,.084,.004,m.cream,14)
 circ(bottle,0,.266,0,.084,.006,m.cream,14)
 const cup=group(p,-1.171,.928,-.143)
 cyl(cup,0,.071,0,.061,.141,m.cream,22,.072)
 cyl(cup,0,.143,0,.071,.004,m.ink,19)
 circ(cup,0,.148,0,.073,.005,m.iron,19)
 ring(cup,.082,.082,0,.042,.011,m.cream,14)
 const lenses=group(p,.64,.994,-.163)
 lenses.rotation.y=.537
 for(let a of [-1,1]){
  let u=.068*a
  disk(lenses,u,0,0,.068,.181,m.gun,12,.054)
  disk(lenses,u,0,.117,.045,.062,m.iron,14)
  disk(lenses,u,0,-.094,.054,.016,m.jade,14)
  ring(lenses,u,0,-.103,.054,.007,m.antique,15)
 }
 box(lenses,0,.018,0,.086,.057,.073,m.iron)
 const note=group(p,.021,.931,.053)
 note.rotation.y=-.167
 box(note,0,0,0,.429,.033,.376,m.caseLeather,.012,1)
 box(note,0,.021,0,.401,.008,.362,m.cream)
 for(let i=0;i<5;i++)box(note,-.057,.026,-.101+.046*i,.204,.002,.006,m.ink)
 rod(note,[.096,.038,.174],[.176,.038,-.129],.009,rust,7)
 w.perch([x-.973,11.928,z-.368],[x+.216,11.928,z-.368],'Полевой стол')
}
function staff(w,g,m){
 const x=-17.699,z=-124.063
 const p=group(g,x,11,z)
 const mast=8.431
 cyl(p,0,mast*.5,0,.112,mast,m.iron,10,.062)
 for(let k=0;k<7;k++)cyl(p,0,.726+k*1.104,0,.119-.007*k,.587,m.red,10)
 cyl(p,0,mast+.342,0,.032,1.247,m.iron,8)
 cyl(p,0,mast+.884,0,.083,.228,m.red,8)
 const beacon=oval(p,0,mast+1.051,0,.097,.189,.097,m.redGlow,8)
 const aura=glow(p,0,mast+1.051,0,1.499,0xf84e14,.716)
 w.tick(t=>{
  const on=smoothPulse(t*1.05)
  beacon.material.emissiveIntensity=.041+on*1.311
  aura.material.opacity=.098+on*.71
 })
 w.hit(x,15.278,z,.191,8.56,.191)
 for(let [y,r] of [[2.217,.987],[4.217,1.183],[6.242,1.522],[8.181,1.882]]){
  box(p,0,y,0,2*r,.096,.121,m.aged)
  w.hit(x,11+y,z,2*r,.096,.121)
  w.perch([x-r+.037,11+y+.051,z],[x-.189,11+y+.051,z],'Мачта станции')
  w.perch([x+.162,11+y+.051,z],[x+r-.037,11+y+.051,z],'Мачта станции')
  for(let side of [-1,1]){
   rod(p,[0,y-.241,0],[side*r*.61,y-.018,0],.018,m.steel,6)
   cyl(p,r*side,y+.074,0,.046,.192,m.cream,7)
   for(let j=0;j<3;j++)cyl(p,r*side,y+.132+.039*j,0,.069,.022,m.jade,9)
  }
 }
 for(let side of [-1,1]){
  let a=side>0?-16.941:-25.051
  let start=[x+side*1.871,19.402,z],end=[a,14.868,-121.491]
  const path=[]
  for(let i=0;i<=8;i++){
   const u=i/8
   path.push([mix(start[0],end[0],u),mix(start[1],end[1],u)-1.517*Math.sin(PI*u),mix(start[2],end[2],u)])
  }
  curved(g,path,.012,m.iron,14,5)
  for(let i=4;i<8;i++){
   const a=path[i],b=path[i+1]
   if(Math.abs(a[1]-b[1])<.382)w.perch([a[0],a[1]+.017,a[2]],[b[0],b[1]+.017,b[2]],'Провод станции')
  }
 }
 const windsock=group(w.live,x,18.176,z)
 windsock.rotation.y=1.378
 ring(windsock,0,0,.441,.294,.017,m.iron,18)
 for(let a of [-1,1])rod(windsock,[0,0,0],[0,a*.27,.421],.011,m.iron,5)
 const parts=[]
 const sockRed=mat(0xd34229,.887,.027,{side:T.DoubleSide}),sockWhite=mat(0xf7e9d1,.911,.013,{side:T.DoubleSide})
 for(let j=0;j<6;j++){
  const u=j/6
  const part=group(j?parts.at(-1):windsock,0,0,j?.349:.427)
  const mesh=grid(12,1,(s,v)=>{
   const r=.297-.182*(u+v/6)
   return [r*Math.sin(s*TAU),r*Math.cos(s*TAU),v*.352]
  })
  const node=new T.Mesh(mesh,j%2?sockWhite:sockRed)
  node.castShadow=true
  part.add(node)
  parts.push(part)
 }
 w.tick(t=>{
  windsock.rotation.y=1.218+.172*Math.sin(t*.78)+.079*Math.sin(t*1.51)
  for(let j=0;j<6;j++){
   parts[j].rotation.x=.043+(j?1:.343)*.087*Math.sin(4.391*t-j*.793)
   parts[j].rotation.y=.037*Math.sin(6.7*t-j*.919)
  }
 })
}
const smoothPulse=t=>{
 const k=t%1
 return k<.13?Math.sin(PI*k/.13):k>.22&&k<.36?Math.sin(PI*(k-.22)/.14):0
}
function shelterShade(w,x,z,sx,sz){
 ao(w.live,x,11,z,sx,sz,.591)
}
export function station(w){
 const m=finishes()
 iceCave(w,m)
 const p=w.chunk()
 m.darkWood=textured('oak_veneer_01',0x734733,.578,.973)
 m.aged=textured('wood_table_001',0x9b8059,.683,.741)
 m.turquoise=textured('white_plaster_02',0x28666e,.493,.403)
 m.hull=textured('oak_veneer_01',0x996a4a,.589,.649)
 m.red=mat(0xa93016,.362,.336,{map:grain('speckle')})
 m.rope=mat(0xb49664,.875,.038)
 m.cream=mat(0xf5e6c5,.379,.309)
 m.warm=mat(0xffde85,.392,.133,{emissive:0xffa641,emissiveIntensity:1.714})
 m.redGlow=mat(0xef5121,.206,.244,{emissive:0xff3217,emissiveIntensity:1})
 m.steel=metal(0x728a8e,.417,.613)
 m.caseLeather=mat(0x86472e,.471,.027,{map:grain('speckle')})
 m.caseGrey=mat(0x405750,.513,.02,{map:grain('matte')})
 m.straps=mat(0x412e22,.522,.054)
 for(let key of ['turquoise','hull','red','cream'])m[key].side=T.DoubleSide
 luggage(w,p,m,-18.5,-118.42,2)
 luggage(w,p,m,-17.964,-117.432,1,-.041,m.caseGrey)
 luggage(w,p,m,-22.617,-120.916,1,.087)
 stationDesk(w,p,m)
 upturnedBoat(w,p,m)
 awning(w,p,m)
 staff(w,p,m)
 for(let [x,z,sx,sz] of [[-18.5,-118.42,2.083,1.481],[-17.961,-117.432,1.926,1.147],[-22.617,-120.916,1.816,1.109],[-24,-118.376,2.917,5.487],[-21.113,-115.874,5.119,1.818]])shelterShade(w,x,z,sx,sz)
 const light=w.shelterLight=new T.PointLight(0xffa351,12.991,8.791,1.812)
 light.position.set(-20.188,12.88,-117.452)
 w.scene.add(light)
 w.tick((t,dt,s,pos)=>{light.intensity=pos.z< -76?13.36+.314*Math.sin(t*5.177)+.196*Math.sin(t*11.773):0})
 pack(p)
 return m
}
