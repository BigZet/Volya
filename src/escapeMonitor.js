import {canvasTex,TAU,PI,group,mesh,box,plane,mat,ao,pack,rod,cyl} from './geo'
import {chartOf,area,band,gridRef,clockText,dX,dY,activeAt} from './escapeRules.js'
import {inspect} from './escapeWindowRules.js'
import {agreed,votes} from './escapePencilRules.js'

const W=1120,H=480
const pale='#d9f4ea',green='#82f3cc',dull='#7ca5a5',amber='#ffd384'
const round=(c,x,y,w,h,r,fill)=>{
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
}
const write=(c,t,x,y,pt=20,color=pale,bold='600')=>{
 c.fillStyle=color;c.font=bold+' '+pt+'px Manrope,Arial';c.fillText(t,x,y)
}
function disk(c,x,y,r,clr){
 c.fillStyle=clr;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function trace(c,x,y,u,v,tint,w){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=tint;c.stroke()
}
function map(c,x){
 const plate=chartOf(x.seed)
 const color='#407469'
 const xy=i=>[59+50*dX(i),106+50*dY(i)]
 round(c,20,66,380,378,12,'#082420')
 for(let id of area){
  const [u,v]=xy(id)
  round(c,u-23,v-23,46,46,3,'#1c433e')
  c.strokeStyle=color;c.lineWidth=1;c.strokeRect(u-23,v-23,46,46)
  const anchor=plate.anchors.indexOf(id)
  if(anchor>=0){
   const ink=band[anchor].color
   c.strokeStyle=ink
   c.lineWidth=2;c.strokeRect(u-18,v-18,36,36)
   write(c,band[anchor].name[0],u-10,v+8,25,ink)
  }else if(plate.blocks.includes(id)){
   for(let i=0;i<3;i++)trace(c,u-19,v+i*7+4,u+16,v+i*7-14,color,2)
  }else if(x.draft){
   for(let i=0;i<3;i++){
    const mask=votes(x,i,id)
    if(!mask)continue
    const tx=u+(i-1)*13,ty=v+(x.marks.includes(id)?15:0)
    if(agreed(mask))disk(c,tx,ty,6.2,'#fffdf3')
    disk(c,tx,ty,4.5,band[i].color)
   }
  }
 }
 for(let [i,p]of x.marks.entries()){
  if(p<0)continue
  const q=x.marks[(i+1)%3]
  const [u,v]=xy(p),ink=band[i].color
  if(q>=0){
   const [xx,yy]=xy(q)
   c.setLineDash([8,4]);trace(c,u,v,xx,v,ink,3);trace(c,xx,v,xx,yy,ink,3);c.setLineDash([])
  }
  disk(c,u,v,11,ink);disk(c,u,v,5,'#102525')
 }
}
function wires(c,x){
 const all=x.bal.grid,{lit}=inspect(all)
 round(c,20,66,380,378,12,'#092520')
 for(let i=0;i<25;i++){
  const u=68+(i%5)*71,v=115+Math.floor(i/5)*71,color=lit.has(i)?amber:'#669796'
  round(c,u-33,v-33,66,66,8,'#203d3e')
  for(let k=0;k<4;k++)if(all[i]&(1<<k)){
   const a=k*PI*.5-PI*.5
   trace(c,u,v,u+35*Math.cos(a),v+35*Math.sin(a),color,7)
  }
  disk(c,u,v,11,color);disk(c,u,v,4,'#12231e')
 }
}
function show(c,s){
 const x=s.escape
 const grid=!!(x.ready&&x.bal?.grid&&!s.power&&!x.bal.bolts)
 const bg=c.createLinearGradient(0,0,W,H)
 bg.addColorStop(0,'#284744');bg.addColorStop(.6,'#0b2229');bg.addColorStop(1,'#141e28')
 c.fillStyle=bg;c.fillRect(0,0,W,H)
 round(c,0,0,W,46,0,'#071819')
 write(c,'ОХТА  •  17',28,32,23,amber,'800')
 write(c,grid?'Контур балконного окна':'Городская радиосеть',195,31,21,dull)
 const on=activeAt(x,'escapeScope')
 disk(c,853,23,7,on?green:amber)
 write(c,on?'СВЯЗЬ С ЛОДЖИЕЙ':'КАНАЛ ОТКРЫТ',878,30,19,on?green:pale)
 if(grid)wires(c,x)
 else map(c,x)
 const title=grid?'Питание привода':x.ready?'Почтовое отделение':x.decoded?'Сигнал точного времени':'Где Бруно?'
 const sub=grid?'Синие контакты подключаются отсюда.':x.ready?'Посылка на имя Бруно. Кольцо № 17.':x.decoded?'Данные переданы на будильник в спальне.':'Передатчик на лоджии • Замеры '+x.count+'/3'
 write(c,title,444,131,46,pale,'800');write(c,sub,446,181,26,dull)
 for(let [i,loc] of band.entries()){
  const y=213+i*69,tint=loc.color
  round(c,444,y,620,57,11,'#d3fff50d')
  round(c,446,y+6,6,44,4,tint)
  let left=loc.name,right=loc.mark+'  '+gridRef(x.marks[i]),ok=x.signals[i]
  if(grid){
   const test=inspect(x.bal.grid)
   left=['Контакты','Разрывы','Цепь'][i]
   right=[test.lit.size+' / 25',String(test.mismatch),test.powered?'На линии':'Разомкнута'][i]
   ok=[test.lit.size===25,!test.mismatch,test.powered][i]
  }else if(x.ready){
   left=['Балкон','Вытяжка','Курьер'][i]
   ok=[s.window,s.vent,x.shop?.packed][i]
   right=ok?'Выход открыт':['Рама · '+x.bal.stages+'/3','Клапаны · '+x.duct.done+'/3','Места · '+x.shop.tray.filter(Boolean).length+'/6'][i]
  }else if(x.decoded){
   left=['Часовая','Минутная','Секундная'][i]
   right=clockText(x.hands).split(' · ')[i]
   ok=activeAt(x,['escapeClock','escapePC','escapeScope'][i])
  }
  write(c,left,468,y+38,26,tint)
  write(c,right,788,y+38,26,pale)
  disk(c,1029,y+29,8,ok?green:'#4f6160')
 }
 write(c,'САНКТ-ПЕТЕРБУРГ    /    ЛИНИЯ  17',445,458,17,dull)
 for(let i=0;i<H;i+=4){c.fillStyle='#000b1118';c.fillRect(0,i,W,1)}
}
export function homeDisplay(w){
 const display=w.pcDisplay
 if(!display)return
 let texture,cache='',next=-1
 w.tick((t,dt,s,p)=>{
  const x=s.escape
  if(!x||t<next||p.x<4||p.z<-2)return
  next=t+.185
  const key=[x.stations&&Object.values(x.stations),x.signals,x.marks,x.draft&&JSON.stringify(x.draft),x.decoded,x.hands,x.ready,x.bal?.grid,x.bal?.stages,x.duct?.done,x.shop?.tray.filter(Boolean).length,s.window,s.vent,s.power,x.shop?.packed].join(':')
  if(key===cache)return
  cache=key
  if(!texture){
   texture=canvasTex(W,H,c=>show(c,s));texture.anisotropy=4
   const old=display.material.map
   if(!old?.userData?.shared)old?.dispose()
   display.material.map=texture
  }else{
   show(texture.image.getContext('2d'),s);texture.needsUpdate=true
  }
 })
}


export function envelope(w){
 if(!w.alarm)return
 const group0=group(w.sections?.bed||w.live,11.27,.741,-3.62),paper=mat(0xe6d3a9,.87)
 const g=group(group0)
 g.rotation.x=-PI/2
 box(g,0,0,.002,.264,.168,.003,paper,.0012)
 box(g,-.006,-.003,.004,.266,.17,.002,0xd5bb8e,.001)
 const art=canvasTex(720,450,(c,w,h)=>{
  c.fillStyle='#f7e7c1';c.fillRect(0,0,w,h)
  for(let i=0;i<2;i++)for(let side of [0,1]){
   c.save()
   c.translate(w/2,h/2)
   c.rotate(i*PI/2+side*PI)
   const a=(i?h:w)/2,b=(i?w:h)/2
   for(let k=0;k<(a*2-18)/37;k++){
    const u=-a+12+37*k,v=-b+7
    c.fillStyle=k%2?'#4e6880':'#bd5040'
    c.beginPath();c.moveTo(u,v);c.lineTo(u+23,v);c.lineTo(u+36,v+14);c.lineTo(u+13,v+14);c.fill()
   }
   c.restore()
  }
  write(c,'П Е Т Е Р Б У Р Г',53,77,23,'#464432')
  write(c,'Почта над каналом',63,203,49,'#25364e','700')
  write(c,'До востребования',226,268,29,'#685c45')
  c.font='italic 61px Georgia';c.fillStyle='#a33a2e';c.fillText('Бруно',324,365)
  trace(c,65,221,615,221,'#545852',2)
  trace(c,212,282,623,282,'#545852',2)
  c.save();c.translate(612,100);c.rotate(-.16)
  round(c,-49,-53,98,106,3,'#1d565f')
  write(c,'17',-31,10,55,'#fff1b7','800')
  write(c,'РУБ.',-28,35,20,'#f4ebba');c.restore()
  c.strokeStyle='#211e1a88';c.beginPath();c.arc(555,110,63,0,TAU);c.stroke()
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(574,114+i*8);c.bezierCurveTo(603,85+i*8,653,149+i*8,693,93+i*8);c.stroke()
  }
  c.strokeStyle='#b4a18438';c.lineWidth=5
  c.beginPath();c.moveTo(87,12);c.lineTo(327,348);c.lineTo(691,39);c.stroke()
 })
 plane(g,-.006,-.003,.0053,.264,.169,mat(0xffffff,.84,0,{map:art}))
 ao(group0,-.004,.0005,.001,.439,.279,.71)
 const seal=group(group0,-.103,.006,.044)
 cyl(seal,0,.001,0,.021,.002,0x7a1d13,28)
 cyl(seal,0,.002,0,.018,.003,0xb6321b,26)
 const gold=mat(0xeab86d,.55,.45)
 rod(seal,[-.008,.004,-.005],[.008,.004,.005],.0015,gold,8)
 rod(seal,[.002,.004,-.003],[.008,.004,.005],.0015,gold,8)
 pack(g);pack(seal)
 let progress
 w.tick((t,dt,s,p,now)=>{
  const x=s.escape
  group0.visible=!!x?.ready
  if(!group0.visible)return
  progress=Math.min(1,Math.max(0,(now-(x.openedAt||0))/1180))
  const u=1-(1-progress)**3
  group0.position.x=11.489-.229*u
  group0.position.y=.741+.032*Math.sin(u*PI)
  group0.rotation.y=-.089+.255*u
  group0.rotation.z=.016*Math.sin(u*3*PI)
 })
}
