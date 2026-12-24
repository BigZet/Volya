import icons from './icons.json'
import {birds,clamp} from './shared'
export const $=q=>document.querySelector(q)
export const safe=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const I=(id,s=20)=>'<svg class="ico i-'+id+'" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[id]||icons.feather)+'</svg>'
export const K=x=>'<kbd>'+x+'</kbd>'
export const face=(i,extra='',skin=0)=>i===0&&!skin?'<span class="face '+extra+'" style="background:url(art/red.webp) center 46% / cover"></span>':'<span class="face '+extra+'" style="background-position:'+(i%3*50)+'% '+(i<3?0:100)+'%"></span>'
export const btn=(id,icon,label,classes='',tail='')=>'<button class="btn '+classes+'" data-do="'+id+'">'+(icon?I(icon,22):'')+'<span>'+label+'</span>'+tail+'</button>'
export const square=(id,icon,label,css='')=>'<button title="'+label+'" aria-label="'+label+'" class="square '+css+'" data-do="'+id+'">'+I(icon,22)+'</button>'
export const sub=(icon,label)=>'<div class="over">'+I(icon,17)+label+'</div>'
export const title=(icon,label,help='')=>'<div class="heading">'+sub(icon,help)+'<h2>'+label+'</h2></div>'
export function toast(msg,icon='feather',ms=3450){
 let a=$('#toasts')
 if(a.lastElementChild?.innerText===msg)return
 let e=document.createElement('div');e.className='toast'
 e.innerHTML=I(icon,19)+'<span>'+safe(msg)+'</span>';a.append(e)
 while(a.children.length>2)a.firstElementChild.remove()
 setTimeout(()=>{e.classList.add('fade');setTimeout(()=>e.remove(),310)},ms)
}
export const get=(k,def)=>{try{return JSON.parse(localStorage.getItem('volya.'+k)??'null')??def}catch{return def}}
export const set=(k,v)=>{try{localStorage.setItem('volya.'+k,JSON.stringify(v))}catch{}}
export const prefs=Object.assign({music:41,fx:70,mute:false,look:43,flaps:0,zoom:100,quality:1,sunCycle:0,cam:0,markers:1,sway:1,fov:75,subtitles:1},get('options',{}))
export const persist=()=>set('options',prefs)
export function iconMotion(){
 document.querySelectorAll('.seg,.picker').forEach(e=>e.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.value===String(prefs[e.dataset.pref]))))
}
export const metrics=[
 ['shrine','Утраченные карты','Восстановите три карты островов в храме.','landmark'],
 ['cartographer','Картограф','Соберите третью карту без подсказок.','map'],
 ['menders','Два берега','Соберите карту островов вместе с друзьями.','waypoints'],
 ['foster','Переводчик с птичьего','Заслужите доверие Плюши.','bird'],
 ['ear','Почти полиглот','Правильно повторите три серии с первого раза.','audio-lines'],
 ['kin','Свои','Двумя или более птицами доведите Плюшу до дома.','heart'],
 ['flightpath','Всегда рядом','Поддержите Плюшу в обеих половинах всех шести перелётов.','wind'],
 ['skimmer','Бреющий полёт','Подхватите сумку у поверхности моря.','backpack'],
 ['formation12','Крыло к крылу','Продержитесь в строю с другом 12 секунд в свободном полёте на K.','wind'],
 ['dial','Чистый эфир','Настройте радиостанцию без подсказок.','radio-tower'],
 ['oscillation','На одной волне','Вместе поймайте сигнал на перевале.','activity'],
 ['observer','Фотонатуралист','Снимите всех трёх птиц заповедника в трёх позах.','camera'],
 ['eyes','Третий глаз','Снимите взмах крыльев, когда друг подал голос.','binoculars'],
 ['gust','На одной волне','В течение двух секунд поймайте порывы на разных крышах.','wind'],
 ['teamVane','На одной жерди','Вместе поймайте порыв на одном флюгере.','wind'],
 ['lenses','Белая ночь','Согласуйте повороты линз на двух постах.','lamp'],
 ['stowaway','Морские зайцы','Сядьте на палубу траулера «Заря» после полёта над Невой.','ship'],
 ['light','Смотритель маяка','Направьте свет через Неву.','lamp'],
 ['engineer','Ни одного лишнего','Откройте замок чемодана за минимальное число ходов без отмен и помощи.','goal'],
 ['attic','Красное кольцо','Откройте три замка чемодана на чердаке.','key-round'],
 ['rollers','Качни сюда!','Сыграйте на двух осях с другой птицей.','move'],
 ['press','Бюро находок','Прочтите газету и три объявления о Бруно.','newspaper'],
 ['camera6','Первые полосы','Снимите шесть разных сюжетов.','aperture'],
 ['camera18','Перелётный репортёр','Запечатлейте 18 сюжетов из альбома.','camera'],
 ['camera24','Вся жизнь в кадре','Соберите все сюжеты, включая фото со стаей.','book-image'],
 ['scorer','Кубок дивана','Победите в домашнем футболе.','trophy'],
 ['assist','Пас под клюв','Забейте в ворота с передачи товарища.','goal'],
 ['beakPass','Из клюва в клюв','Поймайте брошенную другом вещь в полёте.','send'],
 ['bothGifts','Два сюрприза','Подарите и ромашку, и алую ленту для свидания.','heart'],
 ['esAtlas','Умнее навигатора','Расшифруйте три огонька без ошибки.','map-pinned'],
 ['esClock','Кукушки на связи','Заведите будильник втроём с трёх разных постов.','alarm-clock'],
 ['esMail','Ночные смены','Откройте три письма в диспетчерской мышей.','mail-open'],
 ['esMachine','Одной левой','Пройдите все три маршрута в одной квартире.','house'],
 ['esVinyl','Дискотека в кастрюле','Сыграйте на кухне в паре с диджеем.','drum'],
 ['esSock','Прачечная № 17','Поймайте пропавший носок в барабане.','washing-machine'],
 ['bus','Пробейте билетик','Скомпостируйте четыре билета за одну поездку на крыше.','bus'],
 ['taxi','Ара за рулём','Повторите трель брелока, чтобы забрать автомобиль.','car'],
 ['rally','Такси на Васильевский','Прокатитесь через восемь развязок за рулём или пассажиром.','flag'],
 ['rc','Радиопопугай','Пройдите слалом на радиомашинке быстрее 36,5 секунды.','gamepad-2'],
 ['tricks','Шесть оборотов','Исполните все шесть трюков на скейтборде за одну поездку.','bike'],
 ['sailor','Речной волк','Прокатитесь на катере 19 секунд и дайте гудок.','ship'],
 ['catapult','Катапульта','Взлетите с качелей на быстром подъёме.','move-vertical'],
 ['duet','Качели на двоих','Качайтесь в противофазе с другом 3,4 секунды.','users'],
 ['esShadow','Театр теней','Снимите все четыре кадра диафильма Бруно.','film'],
 ['syndicate','Человек Маркизы','Выторгуйте ключ от чемодана.','cat'],
 ['pooled','В складчину','Внесите вклад в сделку с синдикатом вдвоём или большей стаей.','hand-coins'],
 ['peace','Крылья перемирия','Заключите договор с воронами.','handshake'],
 ['sales','Деловая хватка','Заработайте сто ракушек на продаже находок.','shell'],
 ['press','Главпочтамт','Восстановите шесть адресов вместе с другой птицей.','stamp'],
 ['postmark','Особая точность','Бросьте письмо в центр корзины с отклонением до 32 см.','goal'],
 ['wingmail','С клюва на клюв','Успешно доставьте письмо, переданное на лету.','send'],
 ['postal','Почтовая стая','Доставьте все шесть писем на крыши Петербурга.','mail-open'],
 ['milliner','Модник с Невы','Купите шапочку в Птичьей лавке.','crown'],
 ['present','Это тебе','В лавке подарите другу предмет из рюкзака.','gift'],
 ['angler','Первая поклёвка','Вытащите первую рыбу на пирсе.','fish'],
 ['tandem','Подсачек наготове','Поймайте рыбу с напарником.','users-round'],
 ['chumming','Стая рыболовов','Рыбачьте втроём и отвлеките рыбу подкормкой.','waves'],
 ['bullseye','В самую лунку','Забросьте крючок точно в центр косяка и поймайте рыбу.','target'],
 ['trophyFish','Вот это трофей!','Поймайте рыбу тяжелее 2,6 кг.','scale'],
 ['tightrope','Чувство лески','Вытащите крупную рыбу без провисаний и перегрузок.','fishing-hook'],
 ['fishbird','Дальний родственник','Поймайте рыбу-попугая в лагуне.','fish-symbol'],
 ['boot','Находка со дна','Выловите мусор за пределами косяка.','recycle'],
 ['fishAtlas','Ихтиолог','Соберите 12 видов в альбоме рыбака.','book-open'],
 ['yard','Отобрали у Пончика','Попадите пять раз в цель на собачьей площадке.','dog'],
 ['fetcher','Игра в одно касание','Сыграйте в пас дважды и обыграйте пса.','goal'],
 ['neverDrop','Сухая победа','Обыграйте Пончика без потерь мяча.','trophy'],
 ['doves','Обед у голубей','Утащите шесть сухарей за один налёт.','wheat'],
 ['quiet','Тихий налёт','Унесите все сухари, ни разу не вспугнув стаю.','eye-off'],
 ['lookout','Идеальное прикрытие','Отвлеките голубей для друга дважды за игру.','users'],
 ['snatch','Добыча под носом','Опустошите тайник Клары, пока друг уводит её криком.','sparkles'],
 ['tease','За хвост не ухватишь','Отвлеките хищника криком F и увернитесь от броска.','wind'],
 ['pirate','Свистать всех наверх!','Сядьте на свободное плечо капитана у канала.','anchor'],
 ['partyLap','Быстрее ветра','Финишируйте в гонке без пропуска ворот.','flag'],
 ['partyShadow','Квартирный ниндзя','Спрячьтесь от настоящего игрока до гонга.','eye-off'],
 ['partyAce','Грозная семечка','Победите в воздушном бою.','crosshair'],
 ['partyRelay','Почта летит','Передайте пакет в воздухе и завершите эстафету вместе.','send'],
 ['partyShuffle','Мастер затей','Сыграйте в шесть разных игр стаи.','dice-5'],
 ['unlock','Слесарь','Соберите Газового ару на верстаке.','wrench'],
 ['duo','В четыре крыла','Откройте клетку с противовесом.','users'],
 ['balcony','Воздушный путь','Вылетите через балкон.','wind'],
 ['bag','Заказ доставлен','Спрячьтесь в сумке курьера.','shopping-bag'],
 ['vent','Тихий побег','Найдите проход по вентиляции.','fan'],
 ['date','Первое свидание','Два неразлучника среди цветов.','heart'],
 ['nest','Веточка к веточке','Свейте гнездо парой аратинг.','birdhouse'],
 ['pair','На одной волне','Выполните парное действие одного вида.','music'],
 ['plumes','Золотая стая','Найдите три золотых пера над городом.','feather'],
 ['finish','На волю!','Доведите Плюшу до родного гнезда и позовите её маму.','trophy'],
 ['fruit','Тропический завтрак','Найдите три маракуйи в лесу.','cherry'],
 ['all','Три пути','Испытайте каждый способ побега из дома.','route']
]
export function earn(id){
 let m=get('medals',[])
 if(m.includes(id)||!metrics.some(x=>x[0]===id))return
 m.push(id);set('medals',m)
 let a=metrics.find(x=>x[0]===id)
 if(a)toast('Достижение • '+a[1],'award',4600)
 if(id==='pirate')pirateMedal()
 if(id!=='all'&&['vent','bag','balcony'].every(x=>m.includes(x)))earn('all')
}
export function pirateMedal(){
 const card=document.createElement('div')
 card.id='seaCard';$('#seaCard')?.remove()
 card.innerHTML='<img src="art/captain.png" alt="Капитан и его попугай"><div>'+sub('anchor','Секретное достижение')+'<b>Свистать всех наверх!</b><span>На этом корабле теперь два попугая.</span></div>'
 document.body.append(card)
 card.addEventListener('click',()=>card.remove())
 setTimeout(()=>card.remove(),9500)
}
export const controls=[
 ['W A S D','Ходьба и полёт'],['Мышь','Курс и обзор'],['Пробел','Взмах или серия'],['S','Затормозить в полёте'],['ПКМ','Свободный обзор'],['Колесо','Дистанция камеры'],['Ctrl / X','Снижаться'],['Z','Сесть на опору'],['Shift','Ускориться'],['E','Взаимодействовать'],['ЛКМ / P','Клюнуть'],['C','Чистить перья'],['H','Скрыть интерфейс'],['Q','Способность вида'],['V','Сменить камеру'],['B','Моя птица'],['I','Навыки и еда'],['L','Игры стаи'],['O','Фотокамера'],['N','Альбом'],['F','Подать голос'],['G','Общение со стаей'],['R','Метка для друзей'],['T','Бросить или передать'],['Y','Вернуть груз / Почта'],['Tab','Чутьё и предметы'],['J','Задания и подсказки'],['M','Карта и метки'],['U','Перелёт стаи'],['K','Пристроиться к другу'],['Enter','Чат стаи'],['Esc','Меню и приглашение']]
export function handbook(zone=-1){
 const area=['flat.html','city.html','forest.html'][zone]||''
 const call=area?'Подсказки':'Полевой дневник'
 return '<a class="btn solo openFieldGuide" href="guide/'+area+'" rel="noopener" target="_blank" title="Полевой дневник в новой вкладке">'+I('book-open',21)+'<span>'+call+(area?'':' · Карты и подсказки')+'</span>'+I('external-link',17)+'</a>'
}
export function guide(testing=false){
 const keyRows=testing?[...controls,['/','Консоль тестирования']]:controls
 return title('book-open','Как играть','Управление')+'<p>Выберите птицу, создайте игру и пригласите друзей по коду. В одиночку можно пройти все главы. Новые участники присоединяются на текущем этапе.</p>'+handbook()+'<div class="keys">'+keyRows.map(([k,l])=>'<div>'+K(k)+'<span>'+l+'</span></div>').join('')+'</div><p class="caption">Нажмите пробел для одного взмаха или удерживайте для набора высоты. Отпустите его, чтобы планировать. Затормозите на S и снижайтесь над местом посадки. Для точной посадки посмотрите на ветку или площадку и нажмите Z. На ветке можно шагать вбок на A и D. Клавиша V меняет вид по кругу — из глаз, сзади и спереди. Внешнюю камеру можно приблизить колёсиком. Щелчок по игре захватывает мышь. Удерживайте правую кнопку или смотрите стрелками. В головоломках подсказки открываются по шагам. Стрелка рядом с замером отправляет его в чат.</p>'
}
export function medals(){
 const m=get('medals',[])
 return title('trophy','Достижения','Открыто '+m.length+' из '+metrics.length)+(m.includes('pirate')?'<details class="piratePrint"><summary>'+I('image',20)+' Открытка с причала</summary><img src="art/captain.png" alt="Капитан и его попугай"></details>':'')+'<div class="medals">'+metrics.map(([id,n,t,i])=>'<div class="medal '+(m.includes(id)?'won':'')+'">'+I(i,24)+'<div><strong>'+n+'</strong><small>'+t+'</small></div>'+I(m.includes(id)?'circle-check':'lock-keyhole',16)+'</div>').join('')+'</div>'
}
export function options(){
 const row=(k,n,labels)=>'<div class="option"><label for="'+k+'">'+n+'</label>'+(Array.isArray(labels)?'<div class="seg" data-pref="'+k+'">'+labels.map((l,i)=>'<button class="'+(prefs[k]===i?'active':'')+'" data-value="'+i+'">'+l+'</button>').join('')+'</div>':'<div class="range"><input type="range" id="'+k+'" data-pref="'+k+'" min="'+(k==='fov'?60:0)+'" max="'+(k==='fov'?100:100)+'" value="'+prefs[k]+'"><b>'+prefs[k]+'</b></div>')+'</div>'
 return title('sliders-horizontal','Настройки','Звук и изображение')+row('music','Музыка')+row('fx','Звуки игры')+row('look','Чувствительность мыши')+row('fov','Угол обзора')+row('quality','Графика',['Низкая','Высокая','Ультра'])+row('sunCycle','Свет в городе',['Цикл','День','Закат','Ночь'])+row('cam','Камера',['Из глаз','Сзади','Спереди'])+row('flaps','Взмахи',['По пробелу','Помощь','Вручную'])+row('sway','Покачивание',['Выкл','Вкл'])+row('markers','Подсказки в мире',['По Tab','Всегда'])+'<p class="caption">«По пробелу» — нажмите один раз или удерживайте для серии. «Помощь» — автоматический взмах при потере высоты на W. «Вручную» — каждое нажатие даёт один взмах.</p>'
}
export function pickBird(i,secret,skin=0){
 return '<div class="birds">'+birds.map((b,j)=>'<button data-do="bird'+j+'" class="bird '+(j===i?'selected':'')+(j===5&&!secret?' locked':'')+'" style="--tint:'+b.color+'">'+face(j,'',j===i&&skin)+(j===5&&!secret?'<i>'+I('lock-keyhole',25)+'</i>':'')+'<strong>'+(j===5&&!secret?'Секрет':b.name)+'</strong></button>').join('')+'</div>'+bio(i,secret,skin)
}
export function bio(i,secret,skin=0){
 const b=birds[i],locked=i===5&&!secret
 return '<div class="bio" style="--tint:'+b.color+'"><div class="bio-icon">'+I(locked?'lock-keyhole':b.icon,26)+'</div><div><h3>'+(locked?'Загадочный вид':b.title)+'</h3><p>'+(locked?'Найдите три детали в квартире и соберите их на верстаке.':b.skill)+'</p><small>'+I(locked?'wrench':'users',16)+(locked?'Начните со стола с инструментами.':b.pair)+'</small></div></div>'+(i===0||i===5&&secret?'<div class="skins">'+[0,1].map(n=>'<button data-do="skin'+n+'" class="'+(n===skin?'active':'')+'">'+(i===0?n?'Сине-жёлтый':'Красный':n?'Синий с рыжей грудкой':'Потёртый красный')+'</button>').join('')+'</div>':'')
}
export function showBox(content,css='',closable=true){
 const m=$('#modal');m.hidden=false
 m.innerHTML='<div class="box '+css+'">'+(closable?square('close','x','Закрыть','close'):'')+content+'</div>'
 m.scrollTop=0
}
export function hideBox(){$('#modal').hidden=true;$('#modal').innerHTML=''}
export function mmss(ms){return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')}
