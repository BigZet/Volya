import {I,K,face,safe} from './ui'
import {diveName,diveHat,clock,phases,rank,booklet,glyphs,evidenceLabels,columns,matches,agrees,fieldCount,pennants,species,paint} from './diveRules'
const button=(id,label,style='',disabled=false,title='')=>
 '<button class="dvButton '+style+'" data-do="dive:'+id+'"'+(disabled?' disabled':'')+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+label+'</button>'
const label=(icon,title)=>'<div class="dvLabel">'+I(icon,17)+title+'</div>'
const close=(op='back')=>button(op,I('x',20),'dvClose',false,'Закрыть')
const pilot=(s,id)=>s.crew.find(w=>w.id===id)
const choice=(icon,title,note,on)=>'<span class="dvChoiceIcon">'+I(icon,23)+'</span><span><b>'+title+'</b><small>'+note+'</small></span><i>'+(on?I('check',15):'')+'</i>'
const clockText=t=>t?clock(t):'—'
export const fleet=d=>'<div class="dvCrew">'+d.crew.map(v=>
 '<span class="'+(v.offline?'dvAbsent':v.signature?'dvSigned':'')+'" style="--boat:'+paint(v.slot)+'">'+face(v.bird)+'<b>'+safe(v.name)+'</b>'+
 (v.offline?I('timer',14):d.phase==='inquest'?(v.watch?I('eye',15):v.signature?I('check-check',16):I('pencil',13)):d.leader===v.id?I('star',14):'')+'</span>').join('')+'</div>'
export const flagButtons=()=>'<div class="dvPennants">'+pennants.slice(1).map(([ic,str],k)=>button('flag:'+(k+1),I(ic,15)+str)).join('')+'</div>'

function lobby(m){
 const {d,u,g}=m,chief=d.leader===u.id
 const n=d.crew.filter(v=>!v.offline).length
 const have=g.hats?.includes(diveHat)
 const story='С парохода «Дубок» украли ключ. В запертом трюме остался ужин на весь аквариум. Кто-то уже грызёт водоросли.'
 const album='Заполните бортовой атлас вместе. Берите батискаф, ищите рыбу и ловите в объектив её лучший профиль.'
 const record=g.stats?.best?.['dive:'+Number(d.hard)]
 return '<article class="dvSheet dvDesk"><section class="dvCover">'+
  '<header>'+label('anchor','Станция «Колба» · Гостиная')+'<h2>Двадцать тысяч<br>лье под тумбой</h2></header>'+
  '<footer><p>'+(d.trip?album:story)+'</p>'+label('users-round','Пилоты · '+n+' / 6')+fleet(d)+
   '<small>Стая в квартире может подключиться на '+K('U')+' даже после спуска.</small></footer></section>'+
  '<section class="dvBrief"><header><h3>'+(chief?'Выберите рейс':'Сбор команды')+'</h3>'+close('quit')+'</header>'+
  '<div class="dvChoices">'+
   button('story',choice('ship','Почта со дна','Поиск, расследование и буксировка груза',!d.trip),'dvChoice '+(!d.trip?'on':''),!chief)+
   button('album',choice('camera','Фотоохота','Свободное плавание и атлас рыб',d.trip),'dvChoice '+(d.trip?'on':''),!chief)+'</div>'+
  (d.trip?'<div class="dvBlank"><b>'+I('aperture',17)+' Пять обитателей</b><p>Фотографии на вашем борту можно сохранить в рейсе. Для общего атласа каждому нужен один удачный снимок.</p></div>':
   '<div class="dvChoiceBar">'+button('soft',I('waves',17)+' Тихая вода',d.hard?'':'on',!chief)+button('hard',I('gauge',17)+' Шторм',d.hard?'on':'',!chief)+'</div>'+
   '<p>'+(d.hard?'Четыре письма, быстрый фильтр и шесть ворот. Выход через сопло насоса.':'Три письма и четыре воротца. Сначала научимся держать глубину у затонувшего парохода.')+'</p>'+
   '<div class="dvSpoils"><span>'+I(have?'badge-check':'medal',18)+' Шлем Жюля Верна</span><span>'+I('timer',16)+clockText(record)+'</span></div>')+
  '<footer>'+button('manual:0',I('book-open',19),'dvBook',false,'Управление и главы')+
   button('start',I(chief?'ship-wheel':'timer',21)+(chief?'Погрузиться '+K('Enter'):'Ждём капитана'),'dvMain',!chief)+'</footer></section></article>'
}

function inquest(m){
 const {d,u,rows}=m,j=d.judge,guess=j.guess,n=fieldCount(d.hard)
 const active=d.crew.filter(v=>!v.offline&&!v.watch)
 const canSign=rows.length&&guess.every(i=>i>=0)&&rows.every(v=>agrees(guess,v))
 const signal=j.signal
 const peers=d.crew.filter(v=>!v.offline).length>1
 const symbols=['fish','map-pin','bell']
 const names=row=>row.guess.map((i,k)=>evidenceLabels[k][i])
 const proof=row=>{
  const count=matches(guess,row.guess)
  const tone=count>row.n?'dvMiss':count===row.n?'dvHit':guess.every(v=>v>=0)?'dvMiss':''
  return '<div class="dvEvidence '+tone+'"><span>'+I(glyphs[row.i>>1],15)+String(row.i+1).padStart(2,'0')+'</span>'+
   names(row).map((w,k)=>'<b class="'+(row.guess[k]===guess[k]?'dvYes':'')+'">'+w+'</b>').join('')+
   '<em>'+count+'<span> / </span><strong>'+row.n+'</strong></em>'+
   (peers?button('hail:'+row.i,I('radio',15),signal?.row.i===row.i?'on':'',false,'Передать строку всем'):'')+'</div>'
 }
 const message=signal&&peers?'<div class="dvSignal">'+I('radio',17)+'<b>'+safe(pilot(d,signal.by)?.name||'Борт')+'</b>'+
  '<span>№ '+(signal.row.i+1)+' · '+names(signal.row).join(' · ')+'</span><em>Верно '+signal.row.n+'</em></div>':''
 const desk=columns.map((col,k)=>'<div><strong>'+I(symbols[k],16)+col+'</strong>'+
  evidenceLabels[k].slice(0,n).map((word,i)=>{
   const on=guess[k]===i,crossed=m.notes.has(k+':'+i)
   return button('choose:'+k+':'+i,'<i>'+(on?I('check',14):crossed?I('x',13):'')+'</i><span>'+word+'</span>',
    (on?'on':'')+(crossed?' dvExcluded':''),u.watch&&!m.pencil)
  }).join('')+'</div>').join('')
 const tally=active.filter(v=>v.signature).length
 const info=peers?'У каждого своя часть показаний. Обсудите их в чате на T или передайте строку по радио.':'В строках с нулём можно сразу вычеркнуть все три слова.'
 const verdict=u.watch?'Вы слушаете рацию':u.signature?'Подпись стоит':canSign?'Сходится с моими записями':'Сверьте каждую строку'
 return '<article class="dvSheet dvDossier'+(peers?' dvMulti':'')+'">'+
  '<header><div>'+label('key-round','Станция «Колба» · Пропавший ключ')+'<h2>Кто утащил ключ?</h2></div>'+fleet(d)+close('leave')+'</header>'+
  '<div class="dvPages"><section><div class="dvLead"><h3>Мои показания</h3>'+button('manual:2',I('circle-help',17)+' Как считать')+'</div>'+
   '<p>Определите рыбу, место и номер колокола. В последней колонке слева ваши совпадения, справа сколько их должно быть.</p>'+
   '<div class="dvRows"><div class="dvEvidence dvHeader"><span>№</span><b>Кто</b><b>Где</b><b>Звон</b><em>Есть / Цель</em>'+(peers?I('radio',15):'')+'</div>'+
    (u.watch?'<div class="dvListen">'+I('eye',25)+'<p>Показания переданы другим пилотам. Можно вернуться за стол.</p></div>':rows.map(proof).join(''))+
   '</div><p class="dvInfo">'+info+'</p></section>'+
   '<section><div class="dvLead"><h3>Общая версия</h3>'+button('pencil',I('pencil',16)+(m.pencil?' К выбору':' Вычеркнуть'),m.pencil?'on':'')+'</div>'+
    '<p>'+(m.pencil?'Пометки видны только вам. Зачеркните невозможное, затем вернитесь к выбору.':'Выберите по одному слову в каждой колонке. Стая увидит изменения. При новой версии подписи сбросятся.')+'</p>'+
    '<div class="dvVerdict">'+desk+'</div></section></div>'+
  message+'<footer><span class="dvTally '+(canSign?'dvYes':'')+'">'+I(canSign?'circle-check':'notebook-pen',18)+verdict+'</span>'+
   (peers?button('watch',I(u.watch?'pencil':'eye',16)+(u.watch?' Вернуться':' Наблюдать'),'',!u.watch&&active.length<2):'')+
   button('sign',I('check-check',19)+(u.signature?' Подписано':' Подписать')+' · '+tally+' / '+active.length,'dvMain',u.signature||!canSign)+'</footer></article>'
}

const manuals=[
 ['controls','Управление','ship-wheel',[
  ['W / S','Полный вперёд и задний ход. Поворачивайте нос на A и D. Машина скользит после торможения.'],
  ['Пробел / X','Всплыть или нырнуть. Прижмите Z, чтобы погасить ход и не дать течению увести вас.'],
  ['Shift','Ускориться. Когда мотор перегрелся, отпустите Shift и дождитесь заряда.'],
  ['V','Вид с кормы, из рубки или спереди. Смотрите вокруг с зажатой правой кнопкой мыши. Колесо меняет дистанцию.'],
  ['Tab','Держите, чтобы развернуть карту. Щёлкните по ней для метки или подайте один из сигналов. T открывает чат.']
 ]],
 ['bottles','Эхолот и почта','radar',[
  ['F','Отправьте импульс. Нужны три точки, образующие треугольник. Стартуйте у причала, пройдите прямо, затем сверните.'],
  ['Tab','На большой карте цветные окружности показывают возможное положение писем. Метка с точкой подскажет место для следующего замера.'],
  ['Q','После третьего замера опуститесь к любой бутылке и подцепите её магнитом. Мешают камни? Подплывите сверху.'],
  ['Пробел + R','Всплывайте и выбирайте трос. Тяните вертикально, иначе он оборвётся. Взявшись за разные бутылки, управитесь быстрее.']
 ]],
 ['inquest','Показания','book-open',[
  ['0 из 3','Если написано «Граф · Арка · Третий» и справа ноль, Граф не виноват, ключ не у арки и третий звон не подходит.'],
  ['1 из 3','В этой тройке ровно одно слово верно. Допустим, вы уже исключили Графа и арку. Значит, нужен третий звон.'],
  ['2 из 3','В тройке остаётся ровно одна ошибка. Кнопка «Вычеркнуть» ставит личные пометки. Нажмите «К выбору», чтобы вернуться.'],
  ['T','Расскажите о своих выводах или передайте строку по радио. Когда всё совпало, каждый участник подписывает общую версию.']
 ]],
 ['chase','Звон на глубине','fish',[
  ['Tab','Ищите рыбку в раскрытом тайнике. При подходе издалека держитесь выше палубы.'],
  ['1–5','Позвоните в правильный колокол в десяти метрах от рыбы или ближе. Она поплывёт к месту звона.'],
  ['Z','Ждите в открытой воде. Напарник может перехватить рыбку по дороге.'],
  ['Q','Приблизьтесь и заберите ключ магнитом. Если рыба ушла, снова позвоните.']
 ]],
 ['turn','Лебёдки','settings',[
  ['Q','Над носом и кормой по лебёдке. Подцепите свободную. Можно работать в паре на разных концах парохода.'],
  ['A / D','Идите по кругу в указанную сторону. Обратный ход распускает трос. Смотрите на шкалу глубины.'],
  ['Пробел / X','Удерживайте стрелку в зелёной полосе. Течение толкает то вверх, то вниз.'],
  ['W / S','Если тесно, приблизьтесь к оси или отойдите подальше. В одиночку заведите обе лебёдки по очереди.']
 ]],
 ['raising','Посылка','anchor',[
  ['Q','Нырните в открытый люк. Зацепите чемодан сверху. Друзья могут прикрепить свои тросы к тому же грузу.'],
  ['Пробел + R','Поднимите посылку прямо вверх через люк. Только пройдя первое кольцо, давайте ход.'],
  ['R / G','Укоротить или распустить трос. Через каждые ворота должен пройти чемодан. Держите лодки на метр-полтора выше центра.'],
  ['Z','Перед поворотом сбавьте ход, гасите раскачку. Если груз застрял, отпустите тросы и вызовите лебёдку из этой книги.']
 ]],
 ['free','Фотоохота','camera',[
  ['F','Подсветите местоположение рыб. Карта на Tab поможет выбрать, за кем идти.'],
  ['Z','Замрите носом к рыбке, в двух–шести метрах от неё, примерно на той же глубине.'],
  ['R','Держите спуск, пока шкала не заполнится. Выбирайте ракурс на V. Снимок хранится на вашем борту до выхода из рейса.'],
  ['J','Общий атлас отмечает удачные снимки всех пилотов. Свои фотографии можно открыть крупно и скачать.']
 ]]
]
export const currentPage=phase=>Math.max(0,manuals.findIndex(v=>v[0]===phase))
export const pageCount=manuals.length

function album(m){
 const {d,photos}=m
 return '<article class="dvSheet dvAlbum"><header><div>'+label('camera','Атлас станции «Колба»')+'<h2>Пять соседей по аквариуму</h2></div>'+close()+'</header>'+
 '<div class="dvShots">'+d.album.map((entry,i)=>{
  const fish=species[i],shot=photos.get(i)
  const picture=shot?'<img alt="'+fish.name+'" src="'+shot+'">':I(entry.by?'circle-check':'fish',38)
  const author=entry.by?'<small>'+I('camera',15)+safe(entry.name)+'</small>':'<small>'+I('compass',15)+' Ещё ищем</small>'
  return '<section style="--ink:'+fish.color+'"><div class="dvPrint">'+picture+'</div>'+
   '<div><small>'+fish.kind+'</small><h3>'+fish.name+'</h3><p>'+(entry.by?fish.habit:fish.signal)+'</p>'+author+'</div>'+
   (shot?button('photo:'+i,I('zoom-in',16)+' Снимок'):'')+'</section>'
 }).join('')+'</div><footer><p>Местные снимки доступны до конца рейса. В общий атлас передаётся только отметка и имя фотографа.</p>'+
 button('manual:6',I('book-open',17)+' Как снимать')+button('back',I('ship-wheel',17)+' За штурвал','dvMain')+'</footer></article>'
}
function portrait(m){
 const i=m.print,fish=species[i],src=m.photos.get(i)
 if(!fish||!src)return album(m)
 return '<article class="dvSheet dvPortrait"><header><div>'+label('camera','Борт '+(m.u.slot+1)+' · '+fish.kind)+'<h2>'+fish.name+'</h2></div>'+close('gallery')+'</header>'+
  '<img src="'+src+'" alt="'+fish.name+'"><footer><p>'+fish.habit+'</p>'+
   button('save:'+i,I('download',17)+' Скачать снимок','dvMain')+'</footer></article>'
}
function manual(m){
 const {d,page}=m,[,title,icon,copy]=manuals[page]
 const pages=manuals.map(([p,name,s],i)=>
  button('manual:'+i,I(s,18)+'<span>'+name+'</span>'+(p===d.phase?I('circle-dot',14):''),page===i?'on':'')).join('')
 const lift=d.phase==='raising',home=!['lobby','result','inquest','feast'].includes(d.phase)
 return '<article class="dvSheet dvManual"><header><div>'+label('book-open','Бортовой журнал · '+(page+1)+' / '+manuals.length)+'<h2>'+title+'</h2></div>'+close()+'</header>'+
  '<div class="dvLectern"><nav>'+pages+'</nav><div>'+copy.map(([k,note])=>'<p>'+K(k)+'<span>'+note+'</span></p>').join('')+'</div></div>'+
  '<footer>'+(d.phase==='free'?button('gallery',I('aperture',17)+' Атлас'):'')+
   (home?button('surface',I('life-buoy',17)+' К причалу'):'')+
   (lift?button('rescue',I('anchor',17)+' Вернуть груз'):'')+
   button('back',I(icon,18)+(d.phase==='lobby'?' К рейсам':d.phase==='inquest'?' К записям':' За штурвал'),'dvMain')+'</footer></article>'
}
function leave(m){
 const {d}=m
 const note=d.trip?'Снимки на этом борту исчезнут. Сохраните нужные кадры через бортовой атлас.':
  d.crew.filter(v=>!v.offline).length>1?'Остальные пилоты продолжат рейс. Можно присоединиться снова, пока они ещё внизу.':'С последним пилотом станция закроет рейс. Новая попытка начнётся с причала.'
 return '<article class="dvSheet dvLeave">'+label('life-buoy','Служба погружений')+'<h2>Вернуться в квартиру?</h2><p>'+note+'</p>'+
  '<footer>'+button('quit',I('door-open',17)+' Выйти')+(d.trip?button('gallery',I('camera',17)+' Атлас'):'')+
   button('back',I('ship-wheel',17)+' Остаться','dvMain')+'</footer></article>'
}
function rescue(m){
 const stuck=m.d.cargo?.liftedBy.some(id=>id!==m.u.id)
 return '<article class="dvSheet dvLeave">'+label('anchor','Аварийная лебёдка')+'<h2>Вернуть чемодан?</h2><p>Посылку подтянут к последним пройденным воротам. За вызов лебёдки снимается одна звезда.</p>'+
   (stuck?'<p>Сначала попросите напарников отпустить тросы на '+K('Q')+'.</p>':'')+
   '<footer>'+button('manual:5','Отмена')+button('lift',I('anchor',17)+' Подтянуть груз','dvMain',stuck)+'</footer></article>'
}
function result(m){
 const {d,u}=m
 const best=u.best?'Рекорд борта':d.hard?'Шторм':'Тихая вода'
 const stars=Array.from({length:3},(_,i)=>'<i'+(i<d.stars?' class="on"':'')+'>'+I('star',28)+'</i>').join('')
 const list=d.crew.map(v=>{
  const stats=[[v.scans,'radar','Замеры'],[v.bottles,'mail','Письма'],[v.inferred,'notebook-pen','Следствие'],[v.calls,'bell','Зов'],[v.key?1:0,'key-round','Ключ'],[v.turns,'settings','Лебёдки'],[v.gates,'anchor','Ворота']]
  return '<div>'+face(v.bird)+'<b>'+safe(v.name)+'</b>'+stats.filter(([n])=>n).map(([n,k,t])=>'<span title="'+t+'">'+I(k,15)+n+'</span>').join('')+'</div>'
 }).join('')
 return '<article class="dvSheet dvResult"><header><div>'+label('fish','Камбуз открыт · '+best)+'<h2>Ужин подан!</h2></div><div class="dvStars">'+stars+'</div></header>'+
  '<p>По случаю открытия чемодана Граф объявил все столики забронированными. Сидит на каждом по очереди.</p>'+
  '<div class="dvStamp"><span>'+I('timer',18)+clock(d.time)+'</span><span>Обрывы · '+d.snaps+'</span><span>Помощь · '+d.rescues+'</span>'+
   (d.joint>.588?'<span>'+I('users-round',17)+' Слаженная работа</span>':'')+'</div>'+
  '<section class="dvLedger">'+list+'</section>'+
  '<footer>'+(u.reward?'<div class="dvEarned">'+I('medal',20)+'<b>Шлем Жюля Верна</b><span>+'+u.reward+' опыта</span><span>'+I('shell',16)+'+'+u.shells+'</span></div>':'<p>Пилоты получают награды за участие в заданиях.</p>')+
   button('quit','В квартиру '+K('Enter'),'dvMain')+'</footer></article>'
}
const sheets={lobby,inquest,manual,leave,result,rescue,album,portrait}
export function diveSheet(m){return sheets[m.sheet]?.(m)||''}
