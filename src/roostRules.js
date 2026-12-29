import {spindle,charts,loosePins} from './loomRules.js'
export const den=[spindle[0],16.186,spindle[2]]
export const frontDoor=[den[0],den[1]+.51,den[2]+3.812]
export const designerAt=[den[0]+2.943,den[1]+.675,den[2]+2.13]
export const aboveDen=p=>p[1]>spindle[1]-.095
export const inDen=([x,y,z])=>Math.abs(x-den[0])<4.202&&z-den[2]>-3.902&&z-den[2]<5.256&&y>den[1]-.185&&y<spindle[1]-.106
export const byHome=([x,y,z])=>Math.abs(x-den[0])<6.56&&Math.abs(z-den[2])<7.003&&y>den[1]-.357&&y<spindle[1]+4.811
export const width=10,depth=7,cellSize=.652
export const edgeX=-width*.5*cellSize,edgeZ=-3.099
export const roomWords=['Гнездо','Соловьи','Артель','Стая','Дача','Приют','Облако','Капитан']
export const roomNames=['Пять углов','Семечки','Белые ночи','Под крышей','Синие перья','Вольный ветер','Невский клюв','Барабулька']
export const fabrics=['Море','Рябина','Груша','Сирень','Хвоя','Молоко']
export const fabricColors=[0x287a87,0xb7443f,0xf2a331,0x95618a,0x507340,0xf7dfb4]
export function roostStart(){
 return {round:0,paths:loosePins(charts[0]),bank:24,items:[],serial:1,name:0,
         rug:0,light:1,sky:Math.floor(Math.random()*32768),tea:0,bonus:0,ink:0}
}
// grid width, grid depth, price in yarn bobbins, standing surface, action
const catalogue=[
 ['Люлька','Витое гнездо с тёплой подстилкой','birdhouse',1,1,3,.119,'nap'],
 ['Купальня','Латунная чаша с водой','waves',1,1,4,.162,'bath'],
 ['Качели','Подвесная жёрдочка на канатах','wind',2,1,4,.368,'sway'],
 ['Чайный стол','Игра «Пуговицы» для двух птиц','circle-dot',2,2,5,.412,'table'],
 ['Кресло','Бархат и гнутые ножки','armchair',1,1,2,.217,'nap'],
 ['Семечки','Общая кормушка','wheat',1,1,4,.226,'food'],
 ['Торшер','Бумажный абажур и шёлковая бахрома','lightbulb',1,1,2,.715,'light'],
 ['Мостик','Посадка на верхнюю перекладину','grip-vertical',2,1,3,.533,'rail'],
 ['Садик','Бутоны открываются на свист','flower-2',1,1,3,.316,'garden'],
 ['Газета','Архив «Вечерней Невы» в дубовом шкафчике','newspaper',1,1,3,.48,'news'],
 ['Лежанка','Стёганый матрас для двоих','heart',2,1,4,.156,'nap'],
 ['Телескоп','Взгляните на небо через латунную трубу','telescope',1,1,5,.6,'sky'],
 ['Карусель','Ветер крутит бумажных чаек','rotate-cw',1,1,3,.604,'spin'],
 ['Кушетка','Диван из старого саквояжа','briefcase',2,1,5,.259,'nap'],
 ['Лодочка','Ванночка на двоих с резиновой уткой','ship',2,1,6,.232,'bath'],
 ['Палас','Коврик с вышитым орнаментом','grid-3x3',2,2,2,.016,'rug']
]
export const stuff=catalogue.map(([title,about,icon,w,h,cost,y,action],i)=>({title,about,icon,w,h,cost,y,action,i}))
export function footprint(item){
 const info=stuff[item.t]
 const w=item.r%2?info.h:info.w,h=item.r%2?info.w:info.h
 return {w,h}
}
export const cellPoint=(x,z)=>[den[0]+edgeX+cellSize*(x+.5),den[1],den[2]+edgeZ+cellSize*(z+.5)]
export function itemPoint(item,surface=false){
 const {w,h}=footprint(item),[x,y,z]=cellPoint(item.x+(w-1)*.5,item.z+(h-1)*.5)
 return [x,y+(surface?stuff[item.t].y:0),z]
}
export function lookup(items,x,z){
 return items.find(i=>{const f=footprint(i);return x>=i.x&&x<i.x+f.w&&z>=i.z&&z<i.z+f.h})
}
export function gridOver(p){
 return [Math.floor((p[0]-den[0]-edgeX)/cellSize),Math.floor((p[2]-den[2]-edgeZ)/cellSize)]
}
const natural=(x,max)=>Number.isInteger(x)&&x>=0&&x<max
export function placement(s,item,players=[]){
 const {id,t,r,c,x,z}=item
 if(!natural(id,s.serial)||!natural(t,stuff.length)||!natural(c,fabrics.length)||!natural(r,4)||!natural(x,width)||!natural(z,depth))return 'За краем ковра'
 const old=id?s.items.find(q=>q.id===id):null
 if(id&&(!old||t!==old.t))return 'Обновите выбор'
 if(!id&&s.items.length>=26)return 'Все 26 мест заняты'
 if(!id&&stuff[t].cost>s.bank)return 'Не хватает пряжи'
 const {w,h}=footprint(item)
 if(x+w>width||z+h>depth)return 'За краем ковра'
 for(let i=0;i<w;i++)for(let j=0;j<h;j++){
  const q=lookup(s.items,x+i,z+j)
  if(q&&q.id!==id)return 'Здесь уже стоит '+stuff[q.t].title.toLowerCase()
 }
 const [tx,y,tz]=itemPoint(item)
 for(let p of players){
  if(p[1]>y+stuff[t].y+.059||p[1]<y-.225)continue
  if(Math.abs(p[0]-tx)<cellSize*.5*w+.032&&Math.abs(p[2]-tz)<cellSize*.5*h+.032)return 'На этом месте сидит птица'
 }
 return ''
}
export function nearItem(s,pos){
 let target,range=.713
 for(let q of s.items){
  const {w,h}=footprint(q)
  const [x,y,z]=itemPoint(q,true)
  const d=Math.hypot(Math.max(0,Math.abs(pos[0]-x)-w*cellSize*.304),Math.abs(y-pos[1]-.103)*.735,Math.max(0,Math.abs(pos[2]-z)-h*cellSize*.304))
  if(d<range){range=d;target=q}
 }
 return target
}
export const verbs={
 nap:'Устроиться поудобнее',bath:'Искупаться',rail:'Сесть на мостик',sway:'Качаться',
 table:'Сыграть в пуговицы',food:'Клюнуть семечек',light:'Щёлкнуть выключателем',spin:'Раскрутить карусель',
 garden:'Открыть бутоны',news:'Полистать газету',rug:'Отдохнуть на ковре',sky:'Посмотреть в трубу'
}
export function bonusFlags(s){
 return [!!s.secret,!!s.pairs?.length,!!s.ways?.length,s.kiteBits===31,!!s.beacon,!!s.temple,!!s.finished,
         !!s.museum?.complete,!!s.alley?.truce,!!s.escape?.film&&s.escape.film.done>=4]
}

export const sitDown=['nap','bath','rail','rug','sway']
export const swivel=now=>Math.sin(now*.00299)*.664
export function restPoint(item,now,slot=0){
 const info=stuff[item.t],angle=item.r*Math.PI*.5,p=itemPoint(item,true)
 const u=info.w===2?(slot===1?.239:-.239):0,t=info.action==='sway'?swivel(now):0
 const v=t?Math.sin(t)*.559:info.action==='bath'?-.051:item.t===4||item.t===13?.062:0
 p[0]+=Math.cos(angle)*u+Math.sin(angle)*v
 p[2]+=Math.cos(angle)*v-Math.sin(angle)*u
 p[1]+=.559*(1-Math.cos(t))+.001-(info.action==='bath'?.061:0)
 return p
}
export const fixedAt=(s,item)=>s.items.find(q=>q.id===item)
export const guest=(a,id)=>a.find(q=>q.id===id)
