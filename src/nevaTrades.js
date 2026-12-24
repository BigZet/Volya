import * as T from 'three'
import {C,PI,TAU,mat,rng} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {centred,scuff,mounted} from './nevaSigns'
import {buildings,shapeOf,WALK} from './nevaPlan'
import {scenery} from './worldProps'
import {style,sideOf} from './nevaHouses'

// Facades, shop blinds and projection signs. The public pet shop is a
// separate building with a real shop floor. Here the displays face out.
const trades=[
 ['bakery',-4.509,2,'ПЫШЕЧНАЯ','ГОРЯЧИЕ ПЫШКИ · КОФЕ С МОЛОКОМ','С 8 ДО 21',0x852e27,0xf6ddae,'Пышки','Порция из трёх пышек','с сахарною пудрой','90 ₽'],
 ['bookshop',18.66,2,'БУКИНИСТЪ','КНИГИ И НОТЫ · СТАРАЯ КАРТА ГОРОДА','10:00 — 20:00',0x1e534b,0xf2e2bd,'Старая карта','Набережные и мосты','Санкт-Петербурга','1856'],
 ['tailor',-4.509,3,'ПОРТНОЙ','ИНДИВИДУАЛЬНЫЙ ПОШИВЪ ПЛАТЬЯ','ПН — СБ',0x594037,0xf2dbb7,'Ателье','Цилиндры и шляпы','для особых случаев','№ 3'],
 ['club',-28.717,0,'КИНОТЕАТР  «ЛУЧ»','БОЛЬШОЙ ЗАЛ  ·  ЛЕТНЯЯ РЕТРОСПЕКТИВА','КАССА',0x703436,0xe6c37b,'Белые ночи','Сеанс немого кино','в сопровождении тапёра','19:30'],
 ['school',-35.668,2,'МУЗЫКАЛЬНАЯ ШКОЛА','КАМЕРНЫЙ ЗАЛЪ','КЛАСС 3',0x2d4451,0xdab583,'Концерт','Камерный оркестр','на набережной','17:00'],
 ['homes',16.143,2,'ЦВЕТЫ','БУКЕТЫ  ·  РАССАДА  ·  СЕМЕНА','БЕЗ ВЫХОДНЫХ',0x416748,0xf2e8cc,'Полевые цветы','В продажу поступили','саженцы яблонь','15 мая'],
 ['homes',60.384,2,'ЧАЙНАЯ','ШЕСТАЯ ЛИНИЯ  ·  ВОЗЛЕ МОСТА','ОТКРЫТО',0x22414d,0xf0d395,'Самовар','Домашние пироги','с яблоком и корицей','120 ₽'],
 ['pier',-44.18,3,'РЕМОНТ ЧАСОВ','ПОЧИНКА И ЗАВОД ЧАСОВ','ПН — ПТ',0x513c2f,0xe4ba89,'Мастерская','Завод и настройка','башенных часов','1902']
]
const ink=0x30333a,brass=0xc39157
function cardMaker(){
 const rgb=c=>'#'+c.toString(16).padStart(6,'0')
 const map=tile('neva/trades',(c,W,H)=>{
  for(let [k,line] of trades.entries()){
   const [,,,name,sub,tab,paint,cream,title,item,detail,value]=line
   const x=k%4*512,y=Math.floor(k/4)*1024
   const front=rgb(paint),paper=rgb(cream)
   c.save();c.translate(x,y)
   c.fillStyle=paper;c.fillRect(0,0,512,1024)
   c.fillStyle=front;c.fillRect(0,0,512,263)
   c.lineWidth=3;c.strokeStyle=paper;c.strokeRect(13,13,486,237)
   centred(c,tab,256,129,443,64,paper,'Georgia','bold',tab.length<10)
   c.strokeStyle=front;c.lineWidth=5
   c.strokeRect(18,284,476,718)
   c.lineWidth=1.5;c.strokeRect(25,291,462,704)
   centred(c,title,256,378,426,62,front,'Georgia','bold')
   c.beginPath();c.moveTo(107,432);c.lineTo(405,432);c.stroke()
   c.save();c.translate(256,553)
   c.fillStyle=c.strokeStyle=front;c.lineWidth=6
   if(k===0){
    c.rotate(-.124)
    for(let [x,y,r] of [[-63,26,82],[69,17,86],[0,-42,71]]){
     c.beginPath();c.ellipse(x,y,r,r*.543,0,0,TAU)
     c.fillStyle=paper;c.fill();c.stroke()
     c.beginPath();c.ellipse(x,y,r*.47,r*.241,0,0,TAU);c.stroke()
    }
   }else if(k===1){
    for(let s of [-1,1]){
     c.beginPath();c.moveTo(0,77);c.quadraticCurveTo(s*58,41,s*124,67);c.lineTo(s*124,-73);c.quadraticCurveTo(s*58,-91,0,-64);c.closePath();c.stroke()
     for(let j=0;j<6;j++){let v=j*16-42;c.beginPath();c.moveTo(s*23,v);c.quadraticCurveTo(s*52,v-13,s*107,v-7);c.stroke()}
    }
   }else if(k===2){
    c.beginPath();c.ellipse(0,53,166,27,0,0,TAU);c.fill()
    c.fillRect(-83,-71,166,126);c.fillStyle=paper;c.fillRect(-83,21,166,17)
   }else if(k===3){
    c.beginPath();c.arc(0,0,87,0,TAU);c.fill()
    for(let j=0;j<5;j++){
     c.rotate(TAU/5);c.fillStyle=paper;c.beginPath();c.arc(0,-54,21,0,TAU);c.fill()
    }
    c.beginPath();c.arc(0,0,9,0,TAU);c.fill()
    c.beginPath();c.moveTo(0,85);c.lineTo(159,85);c.stroke()
   }else if(k===4){
    centred(c,'♫',0,7,178,171,front,'Arial')
   }else if(k===5){
    for(let j=0;j<8;j++){
     c.rotate(TAU/8);c.beginPath();c.ellipse(0,-54,16,37,0,0,TAU);c.fill()
    }
    c.beginPath();c.arc(0,0,17,0,TAU);c.fill()
   }else if(k===6){
    c.beginPath();c.arc(79,12,31,0,TAU);c.stroke()
    c.beginPath();c.ellipse(0,68,119,16,0,0,TAU);c.fill()
    c.beginPath();c.arc(0,-8,73,0,PI);c.fill()
    for(let x of [-33,4,33]){
     c.beginPath();c.moveTo(x,-31);c.bezierCurveTo(x+33,-61,x-29,-73,x,-94);c.stroke()
    }
   }else{
    c.beginPath();c.arc(0,0,83,0,TAU);c.stroke()
    c.beginPath();c.moveTo(0,-61);c.lineTo(0,0);c.lineTo(49,13);c.stroke()
    for(let j=0;j<12;j++){c.rotate(TAU/12);c.fillRect(-3,-82,6,12)}
   }
   c.restore()
   centred(c,item,256,729,416,41,front,'Georgia','normal')
   centred(c,detail,256,792,419,36,front,'Georgia','normal')
   c.fillStyle=front;c.fillRect(79,866,354,85)
   centred(c,value,256,909,284,53,paper,'Georgia','bold')
   scuff(c,512,1024,763+k,.168)
   c.restore()
  }
 },2048)
 map.anisotropy=8
 const board=mat(0xffffff,.613,.043,{map,vertexColors:true})
 board.userData.shadow=false
 return board
}
function fascia(){
 const map=tile('neva/shopfront',(c,W,H)=>{
  for(let [j,[,,,name,sub,,tone,cream]] of trades.entries()){
   const x=j%2*1024,y=Math.floor(j/2)*144
   const fg='#'+cream.toString(16),bg='#'+tone.toString(16)
   c.save();c.translate(x,y)
   c.fillStyle=bg;c.fillRect(0,0,1024,144)
   c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(9,9,1006,126)
   c.beginPath();c.moveTo(31,23);c.lineTo(31,122);c.moveTo(991,23);c.lineTo(991,122);c.stroke()
   centred(c,name,512,57,Math.min(889,name.length*56),72,fg,'Georgia','bold',true)
   centred(c,sub,512,109,Math.min(731,sub.length*22),21.8,fg,'Arial','bold',true)
   scuff(c,1024,144,87+j,.188)
   c.restore()
  }
 },2048,576)
 map.anisotropy=8
 const paint=mat(0xffffff,.484,.231,{map,vertexColors:true,emissive:0xffddad,emissiveMap:map,emissiveIntensity:.132})
 paint.userData.shadow=false
 return paint
}
function curtain(w,p,m,x,y,width,sun,ivory){
 const h=.521,depth=1.161,top=y+.672
 const stripes=Math.max(7,Math.ceil(width/.237)|1)
 const seg=width/stripes,u=x-width/2
 for(let i=0;i<stripes;i++){
  const a=u+i*seg,b=a+seg,c=i%2?ivory:sun
  const p0=p.point(a,y,depth),p1=p.point(b,y,depth),p2=p.point(b,top,.028),p3=p.point(a,top,.028)
  p.quad(m.trim,c,p0,p1,p2,p3)
  p.quad(m.trim,C(c).multiplyScalar(.577),p3,p2,p1,p0)
  p.shape(a,b,6,[depth-.007,depth+.007],()=>y+.009,d=>y-.101-.095*Math.sqrt(Math.max(0,1-(2*(d-a)/seg-1)**2)),m.trim,c)
 }
 const shade=C(sun).multiplyScalar(.393)
 p.pole([u,y-.012,depth-.034],[u+width,y-.012,depth-.034],.033,m.cast,shade,7)
 p.pole([u,top,.022],[u+width,top,.022],.069,m.cast,shade,7)
 for(let a of [-1,1]){
  const x0=x+a*(width*.5-.159)
  p.pole([x0,y-.103,.064],[x0,y-.024,depth-.037],.016,m.cast,ink,6)
  p.pole([x0,y-.469,.047],[x0,y-.014,depth-.037],.019,m.cast,ink,6)
  p.pole([x0,y-.493,.049],[x0,top,.023],.032,m.cast,ink,6)
 }
 // Three shallow ledges approximate the canvas incline for the controller.
 for(let j=0;j<3;j++){
  const t=(j+.5)/3,z=depth*(1-t)+.027*t
  const [a,,b]=p.point(x,0,z)
  w.hit(a,y+(top-y)*t-.057,b,Math.abs(p.dx)>.5?width:.386,.116,Math.abs(p.dx)>.5?.386:width)
 }
 w.perch(p.point(u+.115,y+.019,depth-.026),p.point(u+width-.115,y+.019,depth-.026),'Маркиза')
}


function blade(w,p,m,k,x,y,card){
 const paint=trades[k][6]
 const u=(k%4+.012)*.25,v=(1-Math.floor(k/4))*.5+.376
 p.pole([x,y+.421,-.022],[x,y+.421,1.216],.019,m.cast,ink,8)
 p.pole([x,y+.892,.026],[x,y+.435,.832],.023,m.cast,ink,6)
 for(let s of [-1,1]){
  const z=.737+.261*s
  p.pole([x,y+.021,z],[x,y+.421,z],.013,m.cast,brass,7)
  p.pole([x-.029,y+.397,z],[x+.029,y+.397,z],.038,m.cast,brass,7,.038,true)
  const side=p.cloneAt(x,.737,s*PI*.5)
  side.plane(0,y,.044,.871,.447,card,0xffffff,coords(u,v,.244,.121))
 }
 p.box(x,y,.737,.081,.481,.909,m.cast,paint)
 p.box(x,y+.246,.737,.107,.043,.935,m.cast,brass)
 p.box(x,y-.246,.737,.107,.043,.935,m.cast,brass)
 w.perch(p.point(x,y+.448,.122),p.point(x,y+.448,1.123),'Вывеска')
}
function business(w,m,q,k,paper,letter){
 const [kind,left,side,,,,paint,ivory]=trades[k]
 const parcel=buildings.find(data=>data[0]===left&&data[6]===kind)
 if(!parcel)return
 let h=shapeOf(parcel),s=style(m,h)
 const [p,len]=sideOf(q,h,side)
 const bays=Math.max(1,Math.round((len-.772)/(s.red?3.729:s.classic?3.117:2.881)))
 const width=(len-.752)/bays
 const door=Math.floor(bays*.5)
 const centre=(n)=>width*(n+.5-bays*.5)
 const span=Math.min(len-1.944,7.414),top=s.first-.464
 p.box(0,top,.204,span+.131,.951,.139,m.cast,C(paint).multiplyScalar(.473))
 p.box(0,top,.273,span+.052,.879,.042,m.cast,brass)
 p.plane(0,top,.302,span,.832,letter,0xffffff,coords((k%2+.003)*.5,(3-Math.floor(k/2)+.008)*.25,.497,.246))
 for(let x of [-span*.376,span*.376]){
  p.pole([x,top+.427,.057],[x,top+.571,.627],.018,m.cast,ink,6)
  p.box(x,top+.566,.621,.372,.062,.136,m.cast,ink)
  p.box(x,top+.531,.621,.357,.016,.123,m.trim,0xfde1a4)
 }
 w.perch(p.point(-span*.367,top+.471,.209),p.point(span*.367,top+.471,.209),'Вывеска')
 if(k!==4){
  blade(w,p,m,k,centre(Math.min(door+1,bays-1))-.502*width,5.696,paper)
 }
 let blinds=k===0||k===1||k===5||k===6
 for(let i=0;i<bays;i++){
  const x=centre(i)
  if(blinds&&!(k===0&&i===door)){
   curtain(w,p,m,x,5.613,Math.min(width-.258,2.306),paint,ivory)
  }
  if(i===door){
   for(let s of [-1,1]){
    p.box(x+s*1.118,4.811,.132,.094,3.108,.171,m.trim,paint)
    p.box(x+s*1.118,3.358,.152,.131,.294,.213,m.cast,ink)
   }
  }else if(i===door-1||i===bays-1&&k===0){
   const [Y,H]=[4.881,1.174]
   const x0=x+(i===door-1?-.356:.356)
   p.box(x0,Y,.069,.781,H+.02,.064,m.cast,ink)
   p.plane(x0,Y,.103,.743,H-.051,paper,0xffffff,coords((k%4+.003)*.25,(1-Math.floor(k/4)+.003)*.5,.248,.367))
   for(let s of [-1,1]){
    p.box(x0+s*.396,Y,.091,.029,H+.027,.059,m.cast,brass)
    p.box(x0,Y+.594*s,.091,.816,.028,.066,m.cast,brass)
   }
  }
 }
}
function bakers(w,m,q,card){
 const x=16.976,z=-9.287
 const p=q.cloneAt(x,z)
 scenery(w,'Baker',[[x,WALK,z,0,1]],{distance:63,tag:'Пекарский прилавок'})
 w.hit(x,WALK+.469,z+.166,2.32,.938,.809)
 w.hit(x,WALK+2.155,z+.094,2.462,.107,1.31)
 for(let side of [-1,1]){
  w.hit(x+side*1.114,WALK+1.039,z-.441,.078,2.078,.087)
 }
 p.box(0,3.726,.601,1.572,.372,.064,m.cast,ink)
 mounted(p,m,'ПЫШКИ','СВЕЖИЕ · ГОРЯЧИЕ',0,3.724,.648,1.533,.339,'cream')
 p.box(.934,4.818,-.129,.467,.641,.057,m.cast,ink)
 p.plane(.934,4.818,-.093,.432,.609,card,0xffffff,coords(.002,.502,.246,.369))
 p.pole([.934,5.168,-.106],[.934,5.494,-.106],.018,m.cast,brass,6)
 w.perch(p.point(-1.053,5.497,.726),p.point(1.053,5.497,.726),'Тент киоска')
 scenery(w,'Pallet',[[14.823,WALK,-12.015,.142,1]],{distance:27,tag:'Возле киоска'})
 scenery(w,'Sacks',[[14.602,WALK+.149,-12.014,1.126,1.078],[15.101,WALK+.149,-12.075,.311,.891]],{distance:32,tag:'Мешки с мукой'})
 w.hit(14.817,3.275,-12.031,1.137,.15,.731)
 w.hit(14.872,3.683,-12.049,.871,.686,.459)
}
export function tradespeople(w,m){
 const q=new Panorama(),card=cardMaker(),letter=fascia()
 for(let i=0;i<trades.length;i++)business(w,m,q,i,card,letter)
 bakers(w,m,q,card)
 q.flush(w.scene,{name:'Городские витрины и маркизы'})
}
