import {I,K,face,safe} from './ui'
import {paperTotal} from './raidPress'
import {raidTitle,routes,bells,gameClock,tinSigns,clueText,factionTitle} from './raidRules'

export const chapters=[
 ['relay','Ремонт по воздуху','cog'],
 ['road','Безбилетный рейс','flag'],
 ['manifest','Тайная накладная','notebook-pen'],
 ['crane','В порту на кухне','fishing-hook'],
 ['getaway','С попутным мяу','fish']
]
export const rider=(d,id)=>d.crew.find(p=>p.id===id)
const byName=(d,id)=>safe(rider(d,id)?.name||'Стая')
const btn=(action,text,kind='',disabled=false)=>
 '<button class="rsButton '+kind+'" data-do="raid:'+action+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
const pretty=ms=>gameClock(ms)+','+Math.trunc(ms%1000/100)
const label=(icon,txt)=>'<span class="rsSerial">'+I(icon,16)+txt+'</span>'
const chips=items=>'<div class="rsChips">'+items.map(([icon,word])=>label(icon,word)).join('')+'</div>'
const num=n=>String(n).padStart(2,'0')
const line=(key,word)=>'<div class="rsRule"><div>'+key+'</div><p>'+word+'</p></div>'
const stamp=(badge,title)=>'<div class="rsEmblem">'+I(badge,37)+'<b>'+title+'</b></div>'
const circle=(word,icon)=>'<span class="rsOrb">'+I(icon,22)+'</span><span>'+word+'</span>'
const railCar=(index,active=true)=>'<div class="rsWindow'+(active?' live':'')+'"><i></i><strong>'+num(index+1)+'</strong></div>'
const muster=d=>'<div class="rsMuster">'+d.crew.map((p,i)=>{
 const role=p.offline?'Ждём':p.id===d.leader?'Начальник поезда':'Вагон '+num(i+1)
 return '<div'+(p.offline?' class="off"':'')+'>'+face(p.bird,'',0)+'<span><b>'+safe(p.name)+'</b><small>'+role+'</small></span></div>'
}).join('')+'</div>'
const itinerary=phase=>{
 const current=chapters.findIndex(([id])=>id===phase)
 return '<div class="rsTrip">'+chapters.map(([,title,icon],i)=>
  '<div class="'+(current<0?'':current===i?'on':current>i?'done':'')+'">'+circle(title,current>i?'check':icon)+'</div>'
 ).join('')+'</div>'
}
function heading(icon,a,b,extra=''){
 return '<header><div>'+label(icon,a)+'<h2>'+b+'</h2></div>'+extra+'</header>'
}
const coverText=(d,u)=>{
 const host=d.leader===u.id
 const count=d.crew.filter(p=>!p.offline).length
 const personal=host?'Можно ехать в одиночку. Друзья из комнаты присоединятся по клавише '+K('U')+'.':'Управляет рейсом <b>'+byName(d,d.leader)+'</b>. Дождитесь гудка.'
 const mode=d.hard?'Семь банок, узкие площадки и проворный кот.':'Шесть банок и широкие площадки. Есть время прицелиться.'
 return '<article class="rsSheet rsLobby">'+heading('ticket','Оконный вокзал &nbsp; / &nbsp; Пригородный','Шпротный экспресс',
  '<div class="rsWindowBox">'+Array.from({length:6},(_,i)=>railCar(i,i<count)).join('')+'</div>')+
  '<p class="rsStandfirst">В кладовой Палыча пропадает пряная килька. Разберитесь с замком на кухне, погрузите три банки и удирайте на роботе-пылесосе. Берегитесь усатого контролёра.</p>'+
  itinerary('')+
  '<section class="rsSplit"><div>'+label('users-round','На борту &nbsp;'+count+' / 6')+muster(d)+'<p>'+personal+'</p></div>'+
  '<div class="rsGrade">'+label('ticket-check','Билет на весь состав')+
  btn('hard',I(d.hard?'zap':'feather',20)+(d.hard?'Ночной экспресс':'Электричка')+(host?I('rotate-ccw',16):''),'switch',!host)+
  '<p>'+mode+'</p><p><b>Первый рейс</b> · фуражка с килькой и награда за участие в ограблении.</p></div></section>'+
  '<footer>'+btn('quit','Сойти','muted')+btn('copy',I('copy',16)+' Ссылка для друзей','quiet')+
  (host?btn('start','Поехали '+I('arrow-right',19)+' '+K('Enter'),'main'):label('bell','Поезд собирается'))+'</footer></article>'
}
const entries=[
 [
  ['E','Подлетите к одной из трёх катушек. <b>Q</b> переключает цель. Друг может удержать качели на месте, нажав E у этой же катушки.'],
  ['Пробел','Зажмите для разгона. Отпустите на зелёной дуге. Неверный прыжок возвращает на последнюю опору и привлекает кота.'],
  ['A / D','Сдвигайте точку посадки поперёк курса. На качелях цель движется. Следите за белым кольцом.'],
  ['E','Когда деталь в клюве, нацельтесь на робота или напарника. Подлетите ближе и бросайте. Для передачи подходит и левая кнопка мыши.']
 ],
 [
  ['E','Сядьте на пылесос. В одиночку доступны все рычаги. Вдвоём первый рулит, второй отвечает за тягу. Сойти можно на малой скорости.'],
  ['A / D','Повороты. <b>W / S</b> — вперёд и назад. Не держите газ до упора, громкий мотор привлечёт кота. Поворот работает и на месте.'],
  ['Q','Притормозите в жёлтом кольце на полсекунды. На карте маршрут проходит в зазорах между мебелью.'],
  ['Пробел','Перепрыгивайте шуршащие газеты. Удерживайте <b>F</b>, чтобы прицелиться клубком. Если кот его отобьёт, клюньте на <b>P</b> рядом с клубком. Три подачи дадут премию всей стае.'],
  ['R','Пешком подойдите к красному краю газеты. Зажмите <b>R</b> и идите к другому краю. Вдвоём можно сворачивать с обеих сторон. За три газеты весь экипаж получит премию.']
 ],
 [
  ['E','Один участник открывает накладную у крана. Остальные получают свои копии по <b>E</b> из любой точки квартиры.'],
  ['1 – 7','Слева направо пронумерованы места. Выберите два номера для обмена банок. В центре нечётного ряда банка не относится ни к одной половине.'],
  ['Tab','Каждая из трёх тетрадей содержит лишь часть условий. Зачитайте их вслух или покажите строку остальным. В одиночку можно листать все тетради.'],
  ['Enter','Подпишите каждый лист. Перестановка снимает подписи. Попробуйте найти единственный верный порядок без ошибок.']
 ],
 [
  ['E','Один управляет краном с пульта, остальные могут подвинуть пылесос. В одиночку оставьте прицеп на месте.'],
  ['W / S','Выдвиньте стрелу, чтобы приблизиться к корзине прицепа. <b>A / D</b> поворачивают кран вокруг башни.'],
  ['Пробел','Дайте тросу успокоиться. Крест показывает точку падения с учётом раскачки. Сбрасывайте, когда он позеленеет.'],
  ['R','Промахнулись? Подъедьте на пылесосе к банке и включите магнит. Или сойдите, подберите банку клювом и бросьте в прицеп.']
 ],
 [
  ['Q','Отметьтесь на оставшихся станциях и вернитесь к окну. Помните, что с полным прицепом разгон медленнее.'],
  ['F','Красное кольцо — точка атаки кота. Если он уже прыгнул, выруливайте в сторону. Пока целится, его можно отвлечь клубком.'],
  ['E','Банка выпала? Вылетайте за ней. Прицельтесь в напарника или корзину и бросьте. На пылесосе можно остановиться рядом и нажать <b>R</b>.'],
  ['★','Доставьте три банки. Дополнительные звёзды дают за сохранность груза и рейс без трёх тревог. Кошачьи удары и неверные накладные поднимают тревогу.']
 ]
]
function guidePage(d,u,view){
 const [,title,icon]=chapters[view]
 const about=chapters.findIndex(([id])=>id===d.phase)
 return '<article class="rsSheet rsGuide">'+heading(icon,raidTitle+' &nbsp; / &nbsp; '+num(view+1),title,
  '<div class="rsChips">'+btn('book-prev',I('chevron-left',21),'quiet')+btn('book-next',I('chevron-right',21),'quiet')+'</div>')+
  '<div class="rsToc">'+chapters.map(([id,,icon],idx)=>
    btn('guide:'+idx,I(icon,16)+' '+num(idx+1)+(idx===about?' Вы здесь':''),view===idx?'selected':'muted')).join('')+'</div>'+
  '<section>'+entries[view].map(([key,text])=>line(K(key),text)).join('')+'</section>'+
  '<footer>'+btn('quit',d.crew.length>1?'Сойти с рейса':'Завершить рейс','muted')+
   label('users-round',d.crew.filter(p=>!p.offline).length+' / 6')+btn('return','Продолжить '+K('J'),'main')+'</footer></article>'
}
function outcome(d,u){
 const score=d.result
 const steps=p=>[
  [p.hops,'Прыжки'],[p.moves,'Накладная'],[p.throws,'Броски'],[Math.round(p.drive),'За рулём, с'],
  [p.pulls,'Кран'],[p.saves,'Отвлёк кота'],[p.helps,'Помощь']
 ].sort((a,b)=>b[0]-a[0]).filter(v=>v[0]>0).slice(0,2).map(([v,n])=>n+' · '+v).join(' &nbsp; / &nbsp; ')
 return '<article class="rsSheet rsResult">'+heading('flag','Оконный вокзал &nbsp; / &nbsp; Конечная', 'Килька на свободе!',stamp('fish','3 из 3'))+
  '<div class="rsLead">'+[0,1,2].map(n=>'<i class="'+(n<score.stars?'live':'')+'">'+I('star',24)+'</i>').join('')+
   '<strong>'+pretty(d.time)+'</strong><span>'+(u.best?'Личный рекорд':d.hard?'Ночной экспресс':'Электричка')+'</span></div>'+
  chips([['fish-off','Потери · '+d.lost],['siren','Тревоги · '+d.warnings],['cat','Подачи · '+(d.bestRally||0)+' / 3'],['newspaper','Газеты · '+paperTotal(d)+' / 3']])+
  '<section class="rsContributors">'+d.crew.map(p=>
   '<div>'+face(p.bird)+(p.id===u.id?'<b>Вы</b>':'<b>'+safe(p.name)+'</b>')+
    '<small>'+(steps(p)||'Пассажир')+'</small>'+(p.reward?'<strong>+'+p.reward+' опыта</strong>':'')+'</div>'
  ).join('')+'</section>'+
  '<footer><p>'+(u.reward?'<b>Фуражка с килькой</b> в гардеробе · +'+u.shells+' ракушек':'В следующий раз попробуйте взять рычаги на себя.')+'</p>'+
   btn('quit','К окну '+K('Enter'),'main')+'</footer></article>'
}
function confirmation(d){
 const alone=d.crew.filter(p=>!p.offline).length<=1
 return '<article class="rsSheet rsConfirm">'+heading('ticket','Оконный вокзал',alone?'Завершить рейс?':'Сойти с рейса?')+
 '<p>'+(alone?'На следующем рейсе придётся начать с ремонта.':'Друзья продолжат маршрут. Если что-то было в клюве, оно останется на полу.')+'</p>'+
 '<footer>'+btn('leave',alone?'Завершить':'Сойти','muted')+btn('return','Вернуться '+K('Esc'),'main')+'</footer></article>'
}

const wagons=(desk,active)=>'<div class="rsWagons">'+desk.order.map((id,i)=>{
 const [word,icon,tone]=tinSigns[id]
 return '<button data-do="raid:slot:'+i+'" class="rsWagon'+(i===active?' active':'')+'" style="--label:'+tone+'" aria-pressed="'+(i===active)+'">'+
  '<small>'+num(i+1)+'</small><i>'+I(icon,30)+'</i><b>'+word+'</b></button>'
}).join('')+'</div>'
function desk(m,now){
 const {d,u,pages,slot}=m,b=d.desk
 const mine=b.users.find(p=>p.id===u.id)
 if(!mine)return '<article class="rsSheet rsConfirm">'+heading('book-open','Красный порт','Передаём накладную…')+'</article>'
 const ix=mine.books.includes(m.page)?m.page:mine.books[0]
 const active=pages.find(row=>row.index===ix)
 const signed=i=>b.signs.some(row=>row.page===i)
 const group=i=>b.users.filter(p=>p.books.includes(i))
 const tabs=factionTitle.map((role,page)=>{
  const present=mine.books.includes(page)
  const mates=group(page).map(q=>q.id===u.id?'Вы':byName(d,q.id))
  const icon=signed(page)?'check-check':present?'book-open':'radio-tower'
  return btn('page:'+page,I(icon,19)+'<span><b>'+role+'</b><small>'+(mates.join(', ')||'Ждём коллегу')+'</small></span>',
    (ix===page?'selected ':'')+(signed(page)?'rsApproved':''),!present)
 }).join('')
 const needs=Math.min(d.crew.filter(p=>!p.offline).length,d.hard?3:2)
 const ready=needs<=b.users.length
 const notes=b.notes.filter(v=>v.page!==ix)
 let talk=''
 if(ready&&b.users.length<2){
  talk='<p>Вы один в смене. Сверьте все три листа и по очереди подпишите каждый.</p>'
 }else if(!ready){
  talk='<p>Ждём, пока к накладной подключатся '+needs+' участника. Попросите друзей нажать '+K('E')+' в квартире.</p>'
 }else{
  talk='<p>Щёлкните строку слева, чтобы передать её коллегам. На доске остаётся одно сообщение от каждого листа.</p>'
 }
 const declared=['Ящик часовщика','Книга склада','Отчёт ревизора'][ix]
 const getClue=([fact,i])=>{
  const posted=b.notes.some(v=>v.page===ix&&clueText(v.clue)===clueText(fact))
  return btn('note:'+ix+':'+i,'<span>'+num(i+1)+'</span><b>'+clueText(fact)+'</b>'+I(posted?'check-check':'radio-tower',17),
   'rsClause'+(posted?' posted':''),b.users.length===1)
 }
 const detail=active?.clues.map((fact,i)=>getClue([fact,i])).join('')||'<p>Получаем страницу…</p>'
 return '<article class="rsSheet rsDesk">'+heading('file-spreadsheet','Красный порт &nbsp; / &nbsp; Партия '+num(b.tries+1),'Соберите состав',
  '<div class="rsChips">'+label('notebook-pen',b.signs.length+' / 3')+btn('use',I('x',20),'quiet')+'</div>')+
  '<p class="rsDeskTip">'+(b.wrong>now?'<strong>Порядок неверный. Проверьте незакрытые условия и подпишите листы ещё раз.</strong>':
   (slot>=0?'<b>Место '+num(slot+1)+' выбрано.</b> Нажмите на другую банку, чтобы поменять их местами.':
    'Выберите две банки мышью или цифрами. При обмене <b>все подписи</b> стираются.'))+'</p>'+
   wagons(b,slot)+'<section class="rsLedgers">'+tabs+'</section>'+
   '<div class="rsPaper"><section>'+label('book-open',declared)+'<div>'+detail+'</div></section>'+
    '<aside>'+label('radio-tower','Переговорная')+talk+
    notes.map(v=>'<div class="rsReply"><b>'+byName(d,v.who)+' · '+factionTitle[v.page]+'</b>'+clueText(v.clue)+'</div>').join('')+
    (b.order.length%2?'<small>Место 04 строго посередине и не входит ни в одну половину.</small>':'')+'</aside></div>'+
   '<footer>'+btn('help','Справка '+K('J'),'quiet')+
    (mine.books.length>1?btn('next','Другой лист '+K('Tab'),'muted'):label('users-round','У пульта '+b.users.length))+
    btn('sign',signed(ix)?'Снять подпись '+I('rotate-ccw',16):'Подписать '+K('Enter'),signed(ix)?'quiet':'main',!ready||!active||b.lock>now)+'</footer></article>'
}
export function ticket(m,style,now){
 const {d,u}=m
 if(!d)return ''
 switch(style){
  case'lobby':return coverText(d,u)
  case'confirm':return confirmation(d)
  case'guide':return guidePage(d,u,m.chapter)
  case'desk':return desk(m,now)
  case'result':return outcome(d,u)
  default:return ''
 }
}
