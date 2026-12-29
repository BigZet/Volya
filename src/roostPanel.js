import {I,K,safe} from './ui'
import {who,top,buttonAt,fitsTea} from './buttons'
import {roomNames,stuff,fabrics,fabricColors} from './roostRules'
import {chartAt,review,pinIcons,pinNames,dyes,cordNames,charts,fits,loomComplete} from './loomRules'
const color=hex=>'#'+hex.toString(16).padStart(6,'0')
const strandStyle=i=>' style="--cord:'+color(dyes[i])+'"'
const head=(tag,title,sub,icon)=>'<header class="loftHead"><div>'+I(icon,18)+tag+'</div><h2>'+title+'</h2>'+(sub?'<p>'+sub+'</p>':'')+'</header>'
const point=(i,n,r=41.371)=>[50+r*Math.sin(2*Math.PI*i/n),50-r*Math.cos(2*Math.PI*i/n)]
export const spool=n=>'<span class="skeins">'+I('scissors',17)+n+' пряжи</span>'
const swatch=(i,select,key)=>'<button data-do="'+key+i+'" class="artelSwatch '+(i===select?'is':'')+'" style="--shade:'+color(fabricColors[i])+'" title="'+fabrics[i]+'" aria-label="'+fabrics[i]+'">'+(i===select?I('check',16):'')+'</button>'
export function roofPlan(g,loft,plan,wave){
 const s=g.s.roost,c=chartAt(s),idx=Math.min(charts.length,s.round+1),paths=plan?.paths||s.paths
 const R=review(c,paths),done=loomComplete(s),team=loft.crew
 const you=team.find(q=>q.id===g.id)
 const z=plan?.strand??you?.strand??-1
 const pads=c.marks.map((v,i)=>{
  const [x,y]=point(i,c.n),line=paths.findIndex(r=>r.includes(i)),isStart=line>=0&&paths[line][0]===i
  const on=z>=0&&fits(c,paths,z,i),tip=wave===i
  return '<button class="pinSwatch'+(line>=0?' woven':'')+(on?' fits':'')+(tip?' ping':'')+(isStart?' start':'')+
   '" style="left:'+x+'%;top:'+y+'%;--cord:'+color(line>=0?dyes[line]:on?dyes[z]:0xe5ca9d)+'" title="№ '+(i+1)+' · '+pinNames[v]+(c.tall[i]?' наверху':' внизу')+'" data-do="spool-dot-'+i+'">'+
   I(pinIcons[v],18)+'<b>'+(i+1)+'</b>'+(c.tall[i]?'<em>↑</em>':'')+'</button>'
 }).join('')
 let lines=''
 for(let i=0;i<paths.length;i++){
  const ink=color(dyes[i]),line=paths[i]
  for(let j=1;j<line.length;j++){
   const [x,y]=point(line[j-1],c.n),[u,v]=point(line[j],c.n)
   lines+='<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="#0f2125" stroke-width="1.93"/><path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="'+ink+'" stroke-width=".92"/>'
  }
 }
 const map='<div class="spoolMap"><svg viewBox="0 0 100 100" fill="none" stroke="#f6ddab4d" stroke-width=".33"><circle cx="50" cy="50" r="41.36"/><circle cx="50" cy="50" r="45" stroke-dasharray=".1 1.33" stroke-width="2.64"/><circle cx="50" cy="50" r="20.68" stroke-dasharray="1 1.68"/><path d="M50 4V96M4 50H96" opacity=".55"/>'+lines+'</svg>'+pads+'</div>'
 const crew=paths.map((path,i)=>{
  const player=team.find(q=>q.strand===i),mine=you&&you===player,cover=player&&!mine&&!plan
  const tip=cover?safe(g.players.get(player.id)?.name||'Занято'):plan?(z===i?'Рисую':'Выбрать'):mine?'Отпустить':'Взять нить'
  return '<section class="strand'+(i===z?' own':'')+'"'+strandStyle(i)+'><div class="strandTop"><strong>'+cordNames[i]+'</strong><span>от № '+(path[0]+1)+'</span><b class="'+(R.paid[i]?'paid':R.cost[i]>c.length[i]||R.done[i]?'error':'')+'">'+R.cost[i]+' / '+c.length[i]+' шагов</b></div>'+
   '<div class="chain">'+c.shape[i].map((k,j)=>'<span title="'+pinNames[k]+'" class="'+(j<path.length?'fixed':j===path.length?'next':'')+'">'+I(pinIcons[k],17)+(j<path.length?path[j]+1:'')+'</span>').join('')+
   (done?'':'<button title="Убрать последнюю петлю" data-do="spool-back-'+i+'" '+(cover||path.length<=1?'disabled':'')+'>'+I('undo-2',17)+'</button><button class="grab" data-do="spool-pick-'+i+'" '+(cover?'disabled':'')+'>'+tip+'</button>')+'</div></section>'
 }).join('')
 const result=R.success?(plan?'Схема сошлась! Теперь повторите её в полёте.':'Все узоры готовы!'):R.joined?'Пока не сходится. Проверьте шаги и пересечения.':plan?'Щёлкайте по знакам на круге. Черновик видите только вы.':'Нажмите на номер, чтобы подсказать стае, куда лететь.'
 return [head('Мансарда   ·   Станок на крыше   /   '+String(idx).padStart(2,'0')+' из 15',c.title,'','scissors')+
  '<div class="spoolWrap"><div>'+map+'<div class="knotCost '+(c.crossings===R.links?'ok':'')+'">'+I('shuffle',18)+' Пересечения <b>'+R.links+' / '+c.crossings+'</b>'+spool(s.bank)+'</div></div>'+
  '<div class="stitchRight">'+(done?'':'<div class="artelTabs"><button class="'+(plan?'':'is')+'" data-do="spool-real">'+I('users-round',17)+' Общий узор</button><button data-do="spool-trial" class="'+(plan?'is':'')+'">'+I('pencil',17)+' Черновик</button></div>')+
  crew+'<div class="weaverLine">'+result+'</div>'+
  '<p><b>Как плести</b>   Возьмите нить и пролетите через её последний номер. Дальше касайтесь свободных знаков по порядку. '+K('P')+' снимает петлю, '+K('6')+' открывает схему.</p>'+
  '<p><b>Счёт</b>   Шаг — один промежуток по ободу. Берите короткую дугу. С 1 на 3 — два шага. Считаются все пересечения, даже внутри одной нити. Знак ↑ висит выше других.</p></div></div>', 'wide']
}
const buttonShape=(n,board=false)=>{
 const col=who(n),k=Math.abs(n)
 return '<span class="teaDisc size-'+k+' side-'+col+'">'+(board?'<small>'+k+'</small>':'')+'</span>'
}
export function teaPanel(g,table,from){
 if(!table)return [head('Мансарда','Стол свободен','Подойдите к нему ещё раз.','grid-3x3'),'medium']
 const {game,players}=table
 const seat=players.indexOf(g.id),playing=players.length===2,over=game.win!==-1,turn=playing&&!over&&seat===game.turn
 const name=i=>players[i]==='bot'?'Клюква':players[i]===g.id?'Вы':safe(g.players.get(players[i])?.name||'Ждём друга')
 const caption=over?game.win===2?'Ничья':game.win===seat?'Ваш чай остынет. Вы победили!':'Победа · '+name(game.win):!playing?'Друг может сесть за стол или можно позвать Клюкву':turn?'Ваш ход':name(game.turn)+' выбирает пуговицу'
 const racks=[0,1].map((k)=>{
  const box=game.box[k]
  return '<section class="teaSeat side-'+k+' '+(k===game.turn&&!over?'now':'')+'"><strong>'+name(k)+'</strong><div>'+
  box.map((n,i)=>'<button class="teaButton '+(from===-i-1&&seat===k?'is':'')+'" data-do="'+(seat===k?'ringBox':'otherBox')+i+'" '+(!turn||seat!==k||!n?'disabled':'')+'>'+buttonShape((i+1)*(k?-1:1))+'<em>'+n+'</em></button>').join('')+'</div></section>'
 })
 const cells=game.cells.map((c,i)=>{
  const stone=top(c),ok=turn&&fitsTea(game,from,i),pick=turn&&who(stone)===seat
  return '<button data-do="ringTo'+i+'" class="teaSquare '+(ok?'can ':'')+(from===i?'is ':'')+(game.line.includes(i)?'win ':'')+(i===game.last?.[1]?'last':'')+'" '+(!ok&&!pick?'disabled':'')+'>'+
  (stone?buttonShape(stone,true):'')+'<span class="underneath">'+c.slice(0,-1).map(n=>'<i class="side-'+who(n)+'">'+Math.abs(n)+'</i>').join('')+'</span></button>'
 }).join('')
 return [head('Мансарда   ·   Чайный столик','Пуговицы',caption,'grid-3x3')+
 '<div class="teaRoom"><div class="teaMat">'+cells+'</div><div class="teaInfo">'+racks.join('')+
 '<p>Соберите ряд из трёх верхних пуговиц своего цвета. Диагонали тоже считаются. Выбирайте из запаса или переносите свою верхнюю пуговицу.</p><p>Класть можно только на меньшую. Если своим ходом открыли ряд соперника, победит он.</p>'+
 (!playing&&seat===0?'<button class="loftGo" data-do="ringBot">Позвать Клюкву '+I('bird',18)+'</button>':over&&seat>=0?'<button class="loftGo" data-do="ringAgain">Новая партия '+I('rotate-cw',17)+'</button>':'')+'</div></div>','wide']
}
function article(q){
 const info=stuff[q.t]
 return '<div class="assemblyCard"><header><b>'+info.title+'</b><span>'+info.w+' × '+info.h+'</span>'+spool(info.cost)+'</header><p>'+info.about+'</p>'+
 '<div class="artelColors">'+fabrics.map((v,i)=>swatch(i,q.c,'fabric')).join('')+'</div>'+
 '<div class="artelActs"><button data-do="artTurn" title="Повернуть">'+I('rotate-cw',18)+' '+K('R')+'</button>'+
 (q.id?'<button data-do="artSell" title="Вернуть за полную цену">'+I('trash-2',17)+' Вернуть +'+info.cost+'</button>':'')+
 '<button data-do="artReset">Снять выбор</button></div></div>'
}
export function designPanel(s,selected,mode){
 const shelf=stuff.map(info=>'<button data-do="artGet'+info.i+'" class="propSlot '+(selected?.t===info.i&&!selected.id?'is':'')+'" title="'+info.title+' · '+info.cost+' пряжи" aria-label="'+info.title+'" '+(info.cost>s.bank||s.items.length>=26?'disabled':'')+'>'+
   '<i style="background-position:'+((info.i%4)*100/3)+'% '+(Math.floor(info.i/4)*100/3)+'%"></i><b>'+info.cost+'</b></button>').join('')
 const skin='<div class="loftFinish"><h3>Вывеска над дверью</h3><div class="artelSigns">'+roomNames.map((x,i)=>'<button data-do="sign'+i+'" class="'+(s.name===i?'is':'')+'">'+x+'</button>').join('')+'</div>'+
  '<h3>Ковёр у входа</h3><div class="artelColors">'+fabrics.map((v,i)=>swatch(i,s.rug,'matDye')).join('')+'</div><h3>Гирлянда</h3>'+
  '<div class="artelLantern">'+['Закат','Янтарь','Луна'].map((v,i)=>'<button class="'+(s.light===i?'is':'')+'" data-do="tone'+i+'">'+v+'</button>').join('')+'</div>'+
  '<p>Все изменения видит вся стая. Обстановка сохранится, когда вы улетите.</p></div>'
 return ['<button class="artelHit" aria-label="Пол мастерской" data-do="artDrop"></button>'+
  '<div class="artelLogo">'+I('house',20)+'<div><span>Дом стаи</span><strong>'+roomNames[s.name]+'</strong></div></div>'+
  '<section class="artelSide"><header><strong>Мастерская</strong>'+spool(s.bank)+'</header>'+
  '<div class="artelTabs"><button data-do="artProps" class="'+(mode?'':'is')+'">Предметы</button><button data-do="artRoom" class="'+(mode?'is':'')+'">Облик дома</button></div>'+
  (mode?skin:'<div class="artelShelf">'+shelf+'</div>'+(selected?article(selected):'<div class="assemblyCard"><header><b>Мебель</b><span>'+s.items.length+' из 26</span></header><p>Выберите покупку на полке или предмет в доме. Щёлкните по полу, чтобы поставить. '+K('R')+' вращает, '+K('Del')+' возвращает пряжу.</p></div>'))+
  '<div class="artelCredits">'+I('scissors',18)+'<p>Плетите узоры на крыше и выполняйте задания в путешествии, чтобы получить пряжу.</p></div>'+
  '<button class="loftGo" data-do="close">Войти в дом '+I('arrow-right',19)+'</button></section>'+
  '<footer class="artelBottom"><b id="artelHelp">'+(selected?'Выберите место на полу':'Предмет можно переставить кликом')+'</b><span>'+K('6')+' выйти</span></footer>', 'wide']
}
export function homeBook(s){
 const icon='house'
 return [head('Петербург   ·   Южный канал','Дом «'+roomNames[s.name]+'»','Крыша с круглым ткацким станком. Главный вход под гирляндой, со стороны воды.',icon)+
  '<div class="artelBook"><section>'+I('scissors',22)+'<strong>Ткацкая артель</strong><p>Узоров '+s.round+' из 15. Садитесь на крышу, возьмите нити и пролетайте через колышки по схеме.</p></section>'+
  '<section>'+I('heart',22)+'<strong>Мансарда</strong><p>Внутри нажмите '+K('6')+', чтобы обставить свой дом. Предметы оживают на '+K('E')+'. Сыграно партий в пуговицы — '+s.tea+'.</p></section></div>'+
  '<button class="loftGo" data-do="homeRoute">Отметить вход на карте '+I('map-pin',19)+'</button>','medium']
}
