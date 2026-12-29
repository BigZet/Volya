import {I,K,face,safe} from './ui'
import {watchName,nests,nestOptions,chapterNames,hatchNames,shortTime,babyCount} from './rookeryRules'

export const sectors=[
 ['shade','Фонари','leaf'],['shore','Берег','shell'],['channel','Скаты','waves'],['ropes','Сеть','anchor'],['release','Риф','fish']
]
export const iconFor=phase=>sectors.find(row=>row[0]===phase)?.[2]||({free:'waves',hatch:'egg',result:'medal'})[phase]||'moon'
const tag=(icon,text)=>'<div class="mwTag">'+I(icon,17)+text+'</div>'
const button=(id,word,kind='',disabled=false)=>
 '<button class="mwBtn '+kind+'" data-do="moon:'+id+'"'+(disabled?' disabled':'')+'>'+word+'</button>'
const destination=(icon,name,copy,selected)=>'<span class="mwAreaIcon">'+I(icon,22)+'</span><span class="mwRowTitle"><b>'+name+'</b><small>'+copy+'</small></span><i class="mwSelected">'+(selected?I('check',16):'')+'</i>'
const team=d=>'<div class="mwMates">'+d.crew.map(p=>
 '<div class="'+(p.offline?'absent':'')+'">'+face(p.bird,'',0)+'<span>'+safe(p.name)+'</span>'+(p.offline?I('timer',14):d.leader===p.id?I('star',14):'')+'</div>').join('')+'</div>'
const route=[['Тихая','Между корягами'],['Клешня','По крабьей отмели'],['Океан','Вдоль южной косы']]
function lobby(d,u){
 const chief=d.leader===u.id
 const n=d.crew.filter(p=>!p.offline).length
 const stem=d.trip?'Можно оседлать ската и исследовать лагуну в своём темпе.':'Черепашки принимают огни лагеря за луну. Затените песок и покажите им дорогу к рифу.'
 return '<article class="mwPaper mwDesk"><section class="mwPhoto">'+
  '<header>'+tag('moon','Заповедник · Коса 07')+'<h2>'+watchName+'</h2><p>'+stem+'</p></header>'+
  '<div class="mwRota">'+tag('users-round','Состав · '+n+' / 6')+team(d)+
  '<p>'+(chief?'Друзья из комнаты могут присоединиться по '+K('U')+'.':'Начинает '+safe(d.crew.find(p=>p.id===d.leader)?.name||'ведущий')+'.')+'</p></div></section>'+
  '<section class="mwChoices">'+tag('map','Место вылупления')+
  '<div class="mwDestinations">'+route.map(([name,word],i)=>{
    const selected=!d.trip&&d.nest===i
    return button('nest:'+i,destination(nests[i].sign,name,word,selected),'mwDestination'+(selected?' selected':''),!chief)
  }).join('')+button('free',destination('fish','На спине у ската','Свободная прогулка',d.trip),'mwDestination'+(d.trip?' selected':''),!chief)+'</div>'+
  (d.trip?'<p class="mwAside">У воды нажмите '+K('E')+', чтобы сесть на ската. '+K('WASD')+' ведут его по лагуне. Для разгона удерживайте '+K('Shift')+'.</p>':
    button('hard',I(d.hard?'wind':'waves',22)+'<span class="mwRowTitle"><b>'+(d.hard?'Большая вода':'Отлив')+'</b><small>'+
     (d.hard?'Пять малышей, сильное течение':'Три малыша, слабое течение')+'</small></span>'+(chief?I('rotate-ccw',17):''),'mwHard',!chief)+
    '<p class="mwAside">'+I('medal',18)+' Первая смена открывает головной убор «Морской попутчик».</p>')+
  '</section><footer>'+button('quit','Уйти','quiet')+button('copy',I('users-round',18)+' Позвать друзей','soft')+
  (chief?button('start',d.trip?'Начать прогулку':'Выйти на патруль','primary'):button('wait','Ждём старшего','soft',true))+'</footer></article>'
}
const hints=[
 [
  ['WASD','Сойдите на песок. Найдите золотые полосы между включёнными фонарями и гнездом.'],
  ['R','Встаньте в круг на полосе и повернитесь к фонарю или гнезду. Держите клавишу, пока лист не закрепится в песке.'],
  ['Вместе','Можно закрывать разные фонари или поднимать один большой лист вдвоём. Так он закрепится быстрее.']
 ],
 [
  ['R','Удерживайте клавишу, чтобы направить на песок блик ракушки. Уведите его от гнезда к воде. Когда малыши отстают, замедлитесь.'],
  ['F','Встаньте рядом с крабом и взмахните крыльями. Если пролететь низко над песком, порыв получится сильнее.'],
  ['P','Если малыш оказался на спине, подойдите и переверните его клювом. Сведите два блика рядом, чтобы крабы держались подальше.']
 ],
 [
  ['E','Спуститесь ниже у кромки воды и сядьте на ската. Можно уйти в полёт в любой момент, нажав E снова.'],
  ['WASD','Поворачивайте на A и D, двигайтесь вперёд и назад на W и S. Удерживайте X против течения или Shift для рывка.'],
  ['R','Пока вы держите ракушку, скат плывёт медленнее. Блик за хвостом помогает малышам не отстать. Можно вести их и с воздуха.']
 ],
 [
  ['Q','Возьмите медное кольцо у поплавка. Отступайте от узла в сторону берега. Нужный диапазон натяжения показан зелёным.'],
  ['X','Удерживайте ската на месте, когда трос натянут. Если никто не поможет, через пару секунд буй зацепится сам.'],
  ['P','Напарник может расклевать зелёный узел, пока вы тянете трос. В одиночку дождитесь фиксации, вернитесь к столбику и клюньте узел.']
 ],
 [
  ['R','Проведите всех к светлой воде за рифом. Блик действует рядом с птицей. Если кто-то потерялся, вернитесь за ним.'],
  ['Tab','Зажмите клавишу, чтобы рассмотреть лагуну. Белые точки показывают малышей, оранжевые — зацепы и крабов.'],
  ['Вместе','Соедините два блика, чтобы вести большую группу. Быстрые напарники могут уйти вперёд и встретить выводок у рифа.']
 ]
]
function guidance(d,index){
 const [id,name,icon]=sectors[index]
 return '<article class="mwPaper mwManual"><header><div>'+tag('book-open','Полевой блокнот · 0'+(index+1))+
  '<h2>'+chapterNames[id]+'</h2></div>'+button('resume',I('x',22),'soft')+'</header>'+
  '<nav>'+sectors.map(([key,title,sign],i)=>button('page:'+i,I(sign,18)+title,i===index?'picked':'quiet')).join('')+'</nav>'+
  '<div class="mwLines">'+hints[index].map(([key,text])=>'<div><span>'+K(key)+'</span><p>'+text+'</p></div>').join('')+'</div>'+
  '<footer><p>'+K('C')+' Обзор патруля · '+K('V')+' Камера птицы</p>'+button('resume','Продолжить','primary')+'</footer></article>'
}
function finish(d,u){
 const i=d.crew.reduce((i,x,k)=>x.guide>d.crew[i].guide?k:i,0)
 const mate=d.crew[i]
 const milestones=[
  ['moon',d.babies.length===3?'Все три малыша за рифом':'Все пять малышей за рифом',true],
  ['shield-check','Крабы никого не опрокинули',!d.flips],
  ['anchor','Ни один трос не сорвался',!d.snaps],
  ['users-round','Слаженная работа',d.pair]
 ]
 return '<article class="mwPaper mwDesk mwEnd"><section class="mwPhoto"><header>'+
 tag('map-pin','Коса 07 · '+nests[d.nest].name)+'<h2>До встречи, малыши</h2><p>За рифом погас последний блик. В эту ночь никто не потерялся.</p>'+
 '<div class="mwStars">'+[1,2,3].map(i=>'<span class="'+(i<=d.stars?'lit':'')+'">'+I('star',32)+'</span>').join('')+'</div></header>'+
 '<div>'+tag('timer',(u.best?'Личный рекорд · ':'Время · ')+shortTime(d.time))+'<p>Больше всех вёл выводок '+safe(mate.name)+'.</p></div></section>'+
 '<section class="mwChoices">'+tag('moon','Отчёт за смену')+
 '<div class="mwRecord">'+milestones.map(([icon,title,ok])=>'<p class="'+(ok?'earned':'')+'">'+I(icon,19)+title+'<i>'+(ok?I('check',17):'—')+'</i></p>').join('')+'</div>'+
 (u.reward?'<div class="mwReward">'+tag('medal','Морской попутчик')+'<p>Черепашка уже в гардеробе. Опыт +'+u.reward+' · Ракушки +'+u.shells+'</p></div>':
 '<p>Чтобы заработать награду, в следующей смене помогите вывести малышей или освободить сеть.</p>')+
 '</section><footer>'+button('quit',I('check',17)+' На берег','primary')+'</footer></article>'
}
export function watchSheet(m){
 const {d,u,sheet}=m
 if(sheet==='lobby')return lobby(d,u)
 if(sheet==='manual')return guidance(d,m.page)
 if(sheet==='result')return finish(d,u)
 if(sheet==='leave')return '<article class="mwPaper mwManual mwConfirm">'+tag('moon',watchName)+'<h2>Вернуться на берег?</h2><p>'+
  (d.crew.some(p=>!p.offline&&p.id!==u.id)?'Стая продолжит смену. Вернуться можно будет по клавише U.':'Если уйти сейчас, в следующий раз смена начнётся сначала.')+
  '</p><footer>'+button('quit','Уйти','soft')+button('resume','Продолжить','primary')+'</footer></article>'
 return ''
}
