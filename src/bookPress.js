import * as T from 'three'
import {box,canvasTex,group,grid,mat,mesh,PI,rng,tex} from './geo'

// The family's shelves contain atlases, port records and little field guides.
// Jackets share one texture sheet, so readable covers don't need a material or
// draw call per book. Narrow volumes are lettered along the spine.
const titles=[
 'Дневник смотрителя','Орнитология','Шкала ветров','Жизнь растений','Тихая гавань','Птицы Балтики',
 'Маяки мира','Голубятни Петербурга','Азбука мореплавания','Флора Невы','Острова','Северные птицы',
 'Судовой журнал','Погода на заливе','Верфи Невы','Карта глубин','Атлас попугаев','Тропические леса',
 'Комнатные цветы','Часы и механизмы','Альбом эскизов','Ремонт в доме','Механика','Слесарное дело',
 'Утренние рейсы','Артели рыбаков','Мосты и каналы','Берега и бухты','Звёздное небо','Полевые записи',
 'Сады у воды','Парусные суда','Петербургские крыши','Зимовка','Чайки','Страны и народы',
 'Секреты почты','Городские птицы','Как растёт ель','Побережья','Морской атлас','Летний сад',
 'Ботаника','Астрономия','Архив путешествий','Лоции мира','Речной трамвай','Заповедник № 17'
]
const column=12,row=4,bw=96,bh=416
const cloth=[0x523c31,0x9a653c,0x356b64,0x43342f,0x6f3727,0x2b4852,0x986139,0x2d4644,0xc0a479,0x78794e,0x293c56,0x6b342e,0xb98949,0x6e4740,0xb08c62,0x7c5134]
let shared
const paper=i=>cloth[(i*13+Math.floor(i/13)*5)%cloth.length]
function jackets(){
 if(shared)return shared
 const sheet=tex('home/books',()=>canvasTex(column*bw,row*bh,(c,W,H)=>{
  let seed=rng(501)
  for(let j=0;j<titles.length;j++){
   c.save();c.translate((j%column)*bw,Math.floor(j/column)*bh)
   const col='#'+paper(j).toString(16).padStart(6,'0')
   const gold=j%4?'#ebc883':'#eee6d5'
   c.fillStyle=col;c.fillRect(0,0,bw,bh)
   let edge=c.createLinearGradient(0,0,bw,0)
   for(let [u,t] of [[0,'#00000094'],[.09,'#00000032'],[.15,'#ffffff11'],[.3,'#ffffff24'],[.72,'#ffffff05'],[.95,'#2614094d'],[1,'#190e1372']])edge.addColorStop(u,t)
   c.fillStyle=edge;c.fillRect(0,0,bw,bh)
   c.strokeStyle=gold;c.fillStyle=gold;c.lineWidth=2
   if(j%3!==0)c.strokeRect(13,28,bw-26,bh-56)
   for(let end of [0,1]){
    const a=end?bh-19:19
    c.fillRect(4,a-2,88,j%2?4:3)
    if(j%3!==2)c.fillRect(4,a+(end?-6:6),88,2)
   }
   if(j%5===1){
    c.fillStyle='#f1ddb0';c.fillRect(18,57,60,298);c.fillStyle=col;c.strokeStyle=col
    c.lineWidth=1.7;c.strokeRect(21,60,54,292)
   }
   c.textAlign='center';c.textBaseline='middle'
   c.save()
   c.translate(bw*.5,bh*.472);c.rotate(-PI*.5)
   c.font=j%2?'bold 28px Georgia':'bold 24px Georgia'
   c.fillText(j%3===2?titles[j]:titles[j].toUpperCase(),0,1,249)
   c.restore()
   c.font='bold 16px Georgia'
   c.fillStyle=gold;c.fillText(String(1+(j*7)%11),48,376)
   c.strokeStyle=gold;c.lineWidth=2
   c.save();c.translate(48,51)
   c.beginPath();c.moveTo(0,-12);c.lineTo(15,0);c.lineTo(0,12);c.lineTo(-15,0);c.closePath();c.stroke()
   c.beginPath();c.arc(0,0,3.3,0,Math.PI*2);c.fill();c.restore()
   if(j%4!==1){
    c.fillStyle=gold;c.fillRect(25,336,46,2)
    c.fillRect(31,340,34,2)
   }
   for(let i=0;i<1400;i++){
    c.fillStyle=seed()<.44?'#fff4e421':'#26130426'
    c.fillRect(5+seed()*86,3+seed()*410,seed()*2,1+seed()**5*7)
   }
   c.restore()
  }
 }))
 sheet.wrapS=sheet.wrapT=T.ClampToEdgeWrapping
 shared=mat(0xffffff,.624,.057,{map:sheet})
 shared.userData.shared=true
 return shared
}
export function spine(g,x,y,z,width,height,id,orient=1){
 id=(id%titles.length+titles.length)%titles.length
 const left=id%column,top=Math.floor(id/column)
 const geom=grid(5,1,(u,v)=>({
  p:[x+(u-.5)*width*orient,y+(v-.5)*height,z+orient*(.001+Math.min(width*.224,.009)*Math.sqrt(4*u*(1-u)))],
  uv:[(left+.035+.93*u)/column,1-(top+.012+.976*(1-v))/row]
 }))
 return mesh(g,geom,jackets())
}
export function flatSpine(g,x,y,z,width,thick,id){
 const wrapper=group(g,x,y,z)
 wrapper.rotation.z=-PI*.5
 spine(wrapper,0,0,0,thick,width,id)
}
export function books(g,x,y,z,len,maxH,next=rng(87),orient=1){
 let a=x,prev=-1
 while(a<x+len-.026){
  const d=maxH*(.495+next()*.16),h=maxH*(.693+next()*.286)
  const width=maxH*(.093+next()*.123)
  const w=Math.min(width,x+len-a)
  let id=Math.floor(next()*titles.length)
  if(id===prev)id=(id+7)%titles.length
  prev=id
  const color=paper(id),xb=a+w*.5,face=z+.022*next()*orient
  box(g,xb,y+h*.5,face-d*.5*orient,w*.82,h*.972,d*.965,0xf6e4c5)
  for(let s of [-1,1])box(g,xb+s*w*.451,y+h*.5,face-d*.5*orient,w*.095,h,d,color)
  spine(g,xb,y+h*.5,face,w,h,id,orient)
  a+=w+.0018
 }
}
