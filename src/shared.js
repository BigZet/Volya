import {newPranks} from './toysPlan.js'
import {ceilingStart} from './ceilingLock.js'
import {roostStart} from './roostRules.js'
import {homeSwing} from './trapezeRules.js'
import {worldAt,settings as museumPlaces} from './museumPlan.js'
import {route,restNames} from './homingRules.js'
import {reserveSites,reserveStart} from './reserveRules.js'
import {prismDefault} from './fresnelRules.js'
import {windState} from './windRules.js'
import {tiltDefault} from './tiltRules.js'
import {dispatch,postSites,rollPost} from './postalRules.js'
import {directory} from './waypoints.js'
import {cargoSites} from './courier.js'
import {alleySites,localDefault} from './alleyRules.js'
import {escapeSites,escapeInitial,escapeAvailable,escapeHint} from './escapeShared.js'
export const birds=[
 {name:'Ара',latin:'Ara macao',title:'Мощный взмах',icon:'wind',color:'#ff7565',cool:6,speed:1.1,scale:1.12,skill:'Рывок вперёд в полёте. У окна сдвигает раму без ручки.',pair:'Два ара у окна могут поднять раму даже без питания.'},
 {name:'Аратинга',latin:'Aratinga solstitialis',title:'Солнечный крик',icon:'audio-lines',color:'#ffac39',cool:11,speed:1.13,scale:.93,skill:'Отвлекает кота на 20 секунд и отпугивает ястреба над крышами.',pair:'Соберите веточки и свейте общее гнездо на книжном шкафу.'},
 {name:'Неразлучник',latin:'Agapornis roseicollis',title:'Зов сердца',icon:'heart',color:'#ff908e',cool:7,speed:1.04,scale:.81,skill:'Переносится к ближайшему другу. В одиночку даёт прилив сил.',pair:'Устройте свидание вдвоём у цветущего окна.'},
 {name:'Жако',latin:'Psittacus erithacus',title:'Подражание',icon:'mic',color:'#bbcad8',cool:5,speed:1,scale:1,skill:'Подражает человеку. У телефона может заказать доставку и вызвать курьера.',pair:'Спойте дуэтом у проигрывателя и включите музыку.'},
 {name:'Какаду',latin:'Cacatua galerita',title:'Клюв-кусачки',icon:'scissors',color:'#fce263',cool:5,speed:1.02,scale:1.06,skill:'Перекусывает стяжки на вентиляции. В полёте набирает высоту.',pair:'Постучите клювами по кастрюле на кухне вдвоём.'},
 {name:'Газовый ара',latin:'Ключ обыкновенный',title:'Момент силы',icon:'wrench',color:'#fe6255',cool:4,speed:1.23,scale:1.02,skill:'Откручивает решётки и замки. Притягивает металл и гремит в полёте.',pair:'Два ключа у верстака устраивают техосмотр.'}]
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
export const cage={x:0,z:3.15,y:.94,w:1.90,d:1.6,h:1.74,front:2.35,door:.87,top:2.27,step:1.11,perch:1.52}
export const home=[0,1.52,3.38],cityStart=[0,13,22],groveStart=[0,4.15,12]
export const pairIds=['window','nest','date','radio','pot','bench']
export const pairWin=['Два крыла','Семейное гнездо','Свидание на высоте','Два тенора','Оркестр кастрюль','Техосмотр']
export const zoneNames=['Квартира','Петербург','Тропический лес']
export const beadNames=['Солнце','Капля','Лист']
export const beadIcons=['sun','droplet','leaf']
export const beadColors=['#ffa837','#40c3ff','#81db65']
export const parts=['Рукоять','Шестерня','Губка ключа']
export const partIds=['handlePart','gearPart','jawPart']
export const startPositions=[home,cityStart,groveStart]
export const vanes=[[-15,16,-3],[15,20,-24],[-7,25,-47]]
export const vaneNames=['Почта','Отель','Обсерватория']
export const vortex=[[-6,10,10],[3,17,-12],[3,22,-36],[-6,26,-54]]
export const bow=[87.047,3.65,-52.72]
export const rings=[[-5,29,-61],[3,32,-69],[8,30,-83],[-2,26,-97],[0,28,-112]]
export const relics=[[-26,22,-28],[30,18,-5],[-18,30,-61]]
export const seeds=[[-7,3,-2],[7,5.2,-6],[1,7,-16]]
export const sites={}
function place(id,pos,title,icon,reach=.85,zone=0){
 sites[id]={id,pos,title,icon,reach,zone}
}
place('seed',[-.64,1.31,2.73],'Кормушка','wheat',.67)
place('toy',[-.57,1.87,2.69],'Подвеска с бусинами','sparkles',.98)
place('lock',[0,1.75,2.37],'Музыкальный замок','bell-ring',1.15)
place('swing',homeSwing,'Качели','wind',1.092)
place('weight',[.65,1.54,3.6],'Кольцо противовеса','arrow-up',.5)
place('latch',[.31,1.5,2.4],'Дверной засов','key-round',.65)
place('water',[.68,1.27,2.88],'Поилка','droplet',.57)
place('remote',[-2.75,.59,.5],'Пульт телевизора','tv',.9)
place('handle',[2.75,.91,-.25],'Латунная ручка','key-round',.76)
place('food',[3.08,.96,.55],'Фрукты','apple',.72)
place('panel',[1.96,1.49,-4.35],'Блок питания окна','zap',.98)
place('window',[.64,1.64,-4.32],'Окно на балкон','wind',1.12)
place('phone',[-3.24,.92,.09],'Телефон','smartphone',.84)
place('bag',[3.06,.59,3.48],'Сумка курьера','shopping-bag',1)
place('vent',[5.35,2.63,1.67],'Решётка вентиляции','fan',.95)
place('bench',[-4.83,.97,2.72],'Верстак','wrench',1)
place('handlePart',[4.36,1.06,-3.84],'Красная рукоять','wrench',.82)
place('gearPart',[-4.8,.62,-2.22],'Зубчатое колёсико','nut',.82)
place('jawPart',[1.72,2.03,3.98],'Стальная губка','bolt',.8)
place('date',[-2.05,1.12,-3.99],'Место для свидания','heart',.95)
place('nest',[-2.51,2.21,3.88],'Основа гнезда','birdhouse',1)
place('twig0',[-4,1.1,-3.55],'Веточка фикуса','leaf',.85)
place('twig1',[1.4,.19,1.64],'Соломинка','leaf',.88)
place('twig2',[4.81,1.23,-2.17],'Прутик','leaf',.85)
place('radio',[-4.96,.76,-1.29],'Проигрыватель','music',.83)

place('pot',[5.01,1.15,-.68],'Медная кастрюля','drum',.87)
place('bath',[3.03,1.1,-3.96],'Купальня','waves',.85)
place('post',[3.96,1.62,4.29],'Открытка с адресом','mail',.98)
place('ball',[-1.25,.13,-1.25],'Мячик','circle-dot',.68)
place('switch',[2.22,1.36,4.34],'Светильник','lightbulb',.84)
vanes.forEach(([x,y,z],i)=>place('vane'+i,[x,y+1.5,z],vaneNames[i],'wind',3.2,1))
relics.forEach((p,i)=>place('plume'+i,p,'Золотое перо','feather',3.3,1))
seeds.forEach((p,i)=>place('fruit'+i,p,'Дикая маракуйя','cherry',2.35,2))
place('tree',[0,6.65,-10],'Гнездо на капоке','birdhouse',2.5,2)
place('spring',[-5,1,6],'Горный ручей','waves',2.6,2)
place('reefRod',[-21.866,1.356,61.031],'Удочка в лагуне','fish',2.14,2)
place('flower',[5,3,4],'Поляна орхидей','flower-2',2,2)
escapeSites(place)
alleySites(place)
postSites(place)
cargoSites(place)
directory(place)
reserveSites(place)
for(let i=1;i<route.length-1;i++){
 const id='rest'+i
 place(id,route[i].slice(0,3),restNames[i]+' · Плюша','flag-triangle-right',1.88,2)
 sites[id].pinOnly=true
}
for(let [id,pos,label,icon]of [
 ['underSail',bow,'Бак траулера «Заря»','ship'],
 ['onShoulder',[59.371,4.695,34.685],'Плечо капитана','ship-wheel'],
 ['boardPark',[-31,3.475,25],'Скейтборд','bike'],
 ['miniCar',[-31,3.475,33],'Радиомашинка','car'],
 ['busPier',[-8.75,6.12,8.62],'Крыша автобуса № 17','bus'],
 ['doubleSwing',[15.95,4,3.25],'Качели для двоих','move-vertical']
]){
 place(id,pos,label,icon,1.36,1)
 sites[id].pinOnly=true
}
place('prisms',worldAt(museumPlaces[2].point),'Пульт призм','sun',2.62,1)
export const at=(p,id)=>sites[id]&&dist(p,sites[id].pos)
export const isCage=id=>['seed','toy','lock','weight','latch','water','swing'].includes(id)
export function available(id,s){
 const o=sites[id]
 if(!o||o.zone!==s.zone)return false
 if(s.zone===0&&!s.open&&!isCage(id))return false
 const specific=escapeAvailable(id,s)
 if(specific!==undefined)return specific
 switch(id){
 case'prisms':return s.museum?.beam<3
 case'swing':return !s.open
 case'lock':case'toy':case'weight':return !s.open&&!s.solved
 case'latch':return !s.open
 case'handle':return !s.handle
 case'panel':return !s.power
 case'phone':return !s.delivery
 case'bag':return !!s.delivery
 case'bench':return true
 case'daisy':case'ribbon':return !s.flowers?.includes(id)
 }
 if(partIds.includes(id))return !s.parts.includes(id)
 if(id.startsWith('twig'))return !s.twigs.includes(id)
 if(id.startsWith('vane'))return !s.vanes[+id[4]]
 if(id.startsWith('plume'))return !s.plumes.includes(id)
 if(id.startsWith('fruit'))return !s.fruits.includes(id)
 return true
}
// The connections of a tile are a four-bit mask clockwise from north.
export function turn(mask,n=1){n&=3;return ((mask<<n)|(mask>>(4-n)))&15}
export const solvedCircuit=[10,12,6,6,9,5,3,10,11]
export function current(tiles){
 const live=new Set(),q=(tiles[0]&8)?[0]:[]
 while(q.length){
  let i=q.shift();if(live.has(i))continue
  live.add(i)
  for(let j=0;j<4;j++){
   let k=i+[-3,1,3,-1][j]
   if((j===1&&i%3===2)||(j===3&&i%3===0))continue
   if((tiles[i]&(1<<j))&&(tiles[k]&(1<<((j+2)%4))))q.push(k)
  }
 }
 return {live,ok:live.has(8)&&!!(tiles[8]&2)}
}
export function initial(){
 const pick=n=>Math.floor(Math.random()*n)
 let seq=[pick(3)]
 for(let i=1;i<4;i++)seq.push((seq[i-1]+1+pick(2))%3)
 return {pranks:newPranks(),skylight:false,rafters:ceilingStart(),roost:roostStart(),museum:{stones:0,beam:0,lenses:0,teeth:0,complete:false},reserve:reserveStart(rollPost()),reached:0,ways:[],trip:null,lamp:prismDefault(rollPost()),weather:windState(),attic:tiltDefault(rollPost()),postal:dispatch(),alley:localDefault(),freight:{},flowers:[],escape:escapeInitial(),zone:0,start:Date.now(),end:0,seq,notes:[],seen:false,held:0,by:'',solved:false,open:false,
 tiles:solvedCircuit.map(t=>turn(t,1+pick(3))),power:false,handle:false,window:false,vent:false,
 distracted:0,music:false,lights:false,address:[1+pick(8),1+pick(8),1+pick(8)],addressKnown:false,delivery:0,route:'',
 parts:[],twigs:[],secret:false,pairs:[],vanes:[false,false,false],direction:[pick(4),pick(4),pick(4)],
 headings:[-1,-1,-1],plumes:[],rings:0,fruits:[],hawk:0,finished:false,ready:{},depart:0,ball:0}
}
export function hint(s){
 const escape=escapeHint(s)
 if(!s.zone&&escape)return escape
 if(!s.zone){
 if(!s.open){
 if(s.solved)return ['Откройте дверцу','Потяните засов под колокольчиками.',['latch']]
 if(!s.seen)return ['Осмотрите подвеску','Цветные бусины слева от дверцы подскажут мелодию.',['toy']]
 return ['Сыграйте мелодию','Повторите узор с подвески на замке.',['lock']]
 }
 if(s.vent)return ['Вентиляция открыта','Заберитесь в шахту над кухней.',['vent']]
 if(s.window)return ['Путь свободен','Соберитесь у открытого окна.',['window']]
 if(s.delivery)return ['Курьер уже в пути','Спрячьтесь в сумке в прихожей.',['bag']]
 if(s.power&&s.handle)return ['Откройте окно','Ручка и питание на месте. Пора на волю!',['window']]
 if(s.handle)return ['Подайте питание','Соедините контакты в щитке у окна.',['panel']]
 if(s.distracted>Date.now())return ['Заберите ручку','Пока кот отвлёкся, летите к обеденному столу.',['handle']]
 return ['Отвлеките кота','Кот стережёт ручку. Пульт лежит у дивана.',s.power?['remote','handle']:['remote','handle','panel']]
 }
 if(s.zone===1){
 if(!s.postal?.sorted)return ['Синий почтовый ящик','Ищите письма Бруно у входа на почтамт.',['letterpress']]
 if(!s.alley?.loftKey)return ['Переговоры с Маркизой','Кошка предложит сделку.',['boss']]
 if(!s.band)return ['Тайник на чердаке','Откройте чемодан смотрителя.',['loftIn']]
 if(!s.vanes.every(Boolean))return ['Поймайте ветер  ·  '+s.vanes.filter(Boolean).length+'/3','Настройте флюгеры по флагам на крышах.',vanes.flatMap((_,i)=>s.vanes[i]?[]:['vane'+i])]
 if(!s.beacon)return ['Фонарь маяка','Направьте лучи в приёмники.',['optics']]
 if(s.rings===5&&!s.reachedPort)return ['Траулер «Заря»','Сядьте на палубу у носа судна.',['underSail']]
 if(s.rings===5)return ['Курс на заповедник','Нажмите U, чтобы отправиться в лес.',[]]
 return ['К перевалу  ·  '+s.rings+'/'+rings.length,'Пролетите сквозь золотые кольца.',[]]
 }
 return s.finished?['Свободный полёт','Исследуйте лес вместе со стаей.',[]]:['В сердце леса','Доберитесь до большого гнезда на капоке.',['tree']]
}
