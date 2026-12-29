import {archives} from './atlas'
import {profilePage} from './profile'
import {paintChoice} from './paintUI'
import {clothes} from './wardrobe'
import {outfitControl} from './outfits'
import {birds,sites,hint,beadNames,beadColors,beadIcons,parts,partIds,pairIds,pairWin,current,available,zoneNames,vaneNames} from './shared'
import {$,I,K,face,btn,square,sub,title,safe,toast,get,set,prefs,persist,showBox,hideBox,options,guide,medals,handbook,pickBird,mmss} from './ui'
import {compass} from './overlay'
import {sfx} from './sound'
const action=(id,icon,name,primary=false)=>btn(id,icon,name,(primary?'gold ':'')+'solo')
const row=(...children)=>'<div class="row">'+children.join('')+'</div>'
const note=(n,i=0)=>'<i class="tile-note" style="--shade:'+beadColors[n]+';--order:'+i+'" title="'+beadNames[n]+'">'+I(beadIcons[n],25)+'</i>'
const order=(seq)=>'<div class="notes">'+seq.map((n,i)=>n>=0?note(n,i):'<i class="tile-note hole">'+(i+1)+'</i>').join('')+'</div>'
const assemblyIcons=['wrench','nut','bolt']
const buttons=[['wave','hand','Помахать'],['heart','heart','Сердечко'],['dance','music','Танцевать'],['juggle','wheat','Фокус с орехом'],['preen','feather','Чистить перья'],['call','audio-lines','Позвать стаю'],['flap','wind','Расправить крылья'],['share','wheat','Угостить друга'],['hug','heart-handshake','Прижаться'],['chat','messages-square','Чат стаи']]
function musicLock(g){
 const {s}=g
 return title('bell-ring','Музыкальный замок','Четыре ноты')+'<p>Коснитесь колокольчиков в порядке бусин на подвеске, сверху вниз.</p>'+
 order([...s.notes,...Array(4-s.notes.length).fill(-1)])+
 '<div class="chimes">'+beadNames.map((n,i)=>'<button aria-label="'+n+'" data-do="chime'+i+'" style="--shade:'+beadColors[i]+'">'+I(beadIcons[i],34)+'<span>'+n+'</span>'+K(i+1)+'</button>').join('')+'</div>'+
 (s.seen?'<div class="flashNotes">'+(g.flash?order(s.seq):btn('recall','eye','Вспомнить узор','small solo'))+'</div>':'<p class="caption">Слева висит подсказка. Осмотрите её или повторите цвета по памяти.</p>')+
 '<p class="caption">Можно выйти из замка и клевать колокольчики прямо в клетке.</p>'
}
function circuit(s){
 const {live}=current(s.tiles)
 const polar=[[25,0],[50,25],[25,50],[0,25]]
 let html='<div class="cables"><span>'+I('zap')+'</span><div class="wiring">'
 for(let [i,mask] of s.tiles.entries()){
  html+='<button data-do="wire'+i+'" aria-label="Повернуть контакт '+(i+1)+'" class="'+(live.has(i)?'live':'')+'"><svg viewBox="0 0 50 50">'+
   polar.map(([x,y],bit)=>(mask&(1<<bit))?'<path d="M25 25L'+x+' '+y+'" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>':'').join('')+
   '<circle cx="25" cy="25" r="6" fill="#152f2c" stroke="currentColor" stroke-width="3"/></svg></button>'
 }
 return title('cable','Замкните цепь','Привод балконного окна')+'<p>Поверните контакты так, чтобы ток пошёл от молнии к лампе. Светящиеся участки уже под напряжением.</p>'+html+'</div><span>'+I('lightbulb')+'</span></div><p class="caption">Каждый щелчок поворачивает контакт на четверть оборота. Все видят одну схему.</p>'
}
function orderPhone(g){
 return title('mic','Жако на связи','Доставка фруктов')+
 '<form id="phone-order" class="phone-form"><div class="fruit-order">'+I('shopping-bag',32)+'<b>Тропическая корзина<small>Бананы, папайя, манго</small></b>'+I('check',19)+'</div><label>Квартира<input name="addr" id="number" inputmode="numeric" aria-label="Квартира" placeholder="Три цифры с открытки" maxlength="3" autocomplete="off" required></label><fieldset><legend>Что передать курьеру?</legend><label><input type="radio" name="package" value="0" checked>Оставьте заказ у двери</label><label><input type="radio" name="package" value="1">Зайдите с большой сумкой</label><label><input type="radio" name="package" value="2">Привезите в маленькой коробке</label></fieldset>'+
 action('purchase','mic','Продиктовать заказ',true)+'</form><p class="caption">Заказ в игре вымышленный. Подберите упаковку, в которую поместится вся стая.</p>'
}
function wind(g,id){
 const s=g.s,i=+id.at(-1),dir=(s.direction[i]+2)%4
 return title('wind',vaneNames[i],'Флюгер на крыше')+
 '<p>Свободный конец флажка вытянулся по ветру. Поверните клюв флюгера <strong>навстречу</strong> потоку.</p>'+
 '<div class="dial"><div class="vflag" style="transform:rotate('+(dir*90)+'deg)"><svg viewBox="-40 -88 80 176"><path d="M-12 -14Q-18 -52 0 -82Q2 -55 16 -9Q5 -6 -12 -14" fill="#ffc238"/><path d="M0 -4L0 -78" stroke="#96561c" stroke-width="1.5"/></svg></div><div class="vcore">'+I('wind',21)+'</div>'+
 compass.map((name,k)=>'<button title="'+name+'" aria-label="'+name+'" class="dir'+k+(s.headings[i]===k?' missed':'')+'" data-do="head'+k+'">'+['С','В','Ю','З'][k]+'</button>').join('')+'</div>'+
 '<p class="caption">Флаг направлен на '+compass[dir].toLowerCase()+'. Выберите сторону света на компасе.</p>'
}
function crew(g){
 return '<div class="crew">'+[...g.players.values()].map(p=>'<div>'+face(p.bird,'',p.skin)+'<b>'+safe(p.name)+'<small>'+birds[p.bird].name+'</small></b>'+(p.id===g.id?'<i>Вы</i>':'')+'</div>').join('')+'</div>'
}
function journalCards(g){
 const s=g.s,b=birds[g.b],st=s.zone
 let cards=[],sections=new Map()
 const path=(name,icon,info,done,ids=[])=>cards.push([name,icon,info,done,ids])
 path.section=(label,badge='')=>sections.set(cards.length,[label,badge])
 const section=i=>{
    if(!sections.has(i))return ''
    const [label,badge]=sections.get(i)
    return '<div class="journalGroup"><strong>'+label+'</strong><small>'+badge+'</small></div>'
 }
 if(st===0){
  if(!s.open){
   path('Мелодия','bell-ring',s.solved?'Потяните засов под замком.':s.seen?'Повторите узор с подвески на колокольчиках.':'Осмотрите четыре бусины и повторите узор на колокольчиках.',s.solved,[s.solved?'latch':s.seen?'lock':'toy'])
   path('Противовес','users-round','Один игрок поднимает кольцо, другой двигает засов. Крик аратинги тоже раскачает кольцо.',s.solved,s.solved?['latch']:['weight','latch'])
  }else{
   if(g.escape?.journal){
     path.section(s.escape?.ready?'Выберите один из трёх выходов':'Дело Бруно','Сюжет')
     g.escape.journal(path)
     sections.set(3,['Свободные занятия','По желанию'])
   }
   else{
   path('Балкон','wind',(!s.handle?'Отвлеките кота пультом и возьмите ручку со стола. ':'Ручка есть. ')+(!s.power?'Соедините провода у окна.':'Питание есть. '),s.window,[...(s.handle?[]:['remote','handle']),...(s.power?[]:['panel']),'window'])
   path('Курьер','shopping-bag',s.delivery?'Ждите большую сумку у входной двери.':'Жако может узнать адрес на открытке и сделать заказ по телефону.',!!s.delivery,s.delivery?['bag']:['post','phone'])
   path('Вентиляция','fan','Снимите крепления на решётке под потолком. Помогут какаду и металлический клюв.',s.vent,['vent'])
   path('В мастерской  ·  '+s.parts.length+'/3','wrench','Найдите детали и соберите их на верстаке.',s.secret,[...partIds,'bench'])
   }
   path('Кубок дивана','circle-dot','Сыграйте клубком в футбол против пылесоса или соседей.',false,['ball'])
   path('Доставка цветов','flower-2','Принесите подарок с лоджии или кошачьей башни к окну для свидания. Оба подойдут для сюрприза.',s.flowers?.length===2,['daisy','ribbon','date'])
   path('Вместе с другом','heart',b.pair+(g.b===1?' Веточки '+s.twigs.length+'/3.':''),s.pairs.includes(g.b),[...(g.b===1?['twig0','twig1','twig2']:[]),pairIds[g.b]])

  }
 }else if(st===1){
  if(g.town?.journal)g.town.journal(path)
  else path('Ветер  ·  '+s.vanes.filter(Boolean).length+'/3','wind','Разверните три флюгера. Восходящие потоки помогут подняться выше.',s.vanes.every(Boolean),['vane0','vane1','vane2'])
  path('Золотые перья  ·  '+s.plumes.length+'/3','feather','Над крышами спрятаны перья с золотым блеском.',s.plumes.length===3,['plume0','plume1','plume2'])
 }else{
  if(g.forest?.journal)g.forest.journal(path)
  else path('Старая капока','birdhouse','Отыщите большое гнездо среди ветвей.',s.finished,['tree'])
  path('Плоды  ·  '+s.fruits.length+'/3','cherry','Три маракуйи ждут самых внимательных птиц.',s.fruits.length===3,['fruit0','fruit1','fruit2'])
  path('У воды','waves','Искупайтесь в ручье и загляните на поляну орхидей.',false,['spring','flower'])
 }
 g.hook('journalExtra',path)
 return {cards,section}
}
function routeId(name,icon){return icon+' '+name.split(/\s+·\s+/)[0]}
export function followJournal(g){
 if(!g.track){g.trackName='';g.following=null;return}
 if(!g.following||g.following.list!==g.track)return
 const key=g.following.key
 const next=journalCards(g).cards.find(card=>routeId(card[0],card[1])===key)
 if(!next||next[3]||!next[4].length){
   g.track=null;g.trackName='';g.following=null
   return
 }
 g.track=next[4]
 g.following.list=g.track
 g.following.text=next[2]
 g.trackName=next[0]
}
function journal(g){
 const s=g.s,st=s.zone,[what,how]=g.cargo?.hint?.()||g.hook('objective')||(!s.zone&&g.escape?.hint?.())||hint(s)
 const {cards,section}=journalCards(g)
 g.routes=cards
 const tabs=['Задания','Дело Бруно','Карта','Альбом']
 const head=title('notebook-tabs','Дневник стаи',zoneNames[st]+'  •  '+mmss((s.end||g.now())-s.start))+
  '<div class="journalTabs">'+tabs.map((name,i)=>'<button class="'+(i===g.logPage?'sel':'')+'" data-do="'+['log0','log1','atlas','cameraRoll'][i]+'">'+I(['list-checks','newspaper','map','images'][i],18)+name+'</button>').join('')+'</div>'
 if(g.logPage===1)return head+archives(g)
 return head+
 '<div class="mission"><b>'+what+'</b><p>'+how+'</p></div><div class="tasks">'+cards.map(([name,ic,info,done,ids],i)=>section(i)+'<button data-do="track'+i+'" class="'+(g.trackName===name?'follow':'')+'">'+I(done?'circle-check':ic,22)+'<span><strong>'+name+'</strong><small>'+info+'</small></span>'+I(g.trackName===name?'x':'map-pin',16)+'</button>').join('')+'</div>'+
 (s.zone===0&&s.seen&&!s.open?order(s.seq):'')+
 (g.track?action('untrack','x','Снять метки'):'<p class="caption">Выберите задание, чтобы отметить предметы. '+(s.addressKnown&&!s.delivery?'Квартира '+s.address.join('')+'.':'')+'</p>')
}
function win(g){
 const s=g.s
 return '<div class="finishArt">'+I('trophy',42)+'</div>'+title('tree-palm','На воле!','Тропический лес')+
 '<p>Стая добралась до гнезда. Вы сбежали из квартиры через '+({'Сумка курьера':'сумку курьера',Вентиляция:'вентиляцию',Балкон:'балкон'}[s.route]||'балкон')+' за '+mmss(s.end-s.start)+'.</p>'+
 '<div class="tally">'+[[s.plumes.length+'/3','Золотые перья'],[s.pairs.length,'Парные действия'],[s.parts.length+'/3','Детали ключа']].map(([x,y])=>'<div><b>'+x+'</b><small>'+y+'</small></div>').join('')+'</div>'+crew(g)+
 row(action('continue','wind','Исследовать лес',true),action('leave','door-open','В меню'))
}
const format=(n)=>n===1?'игрок':'игроков'
const slider=(g)=>'<label class="shareLink"><span>Ссылка на комнату</span><input id="addr" readonly value="'+safe(g.link())+'"></label>'
export function dialogContent(g,id){
 const s=g.s
 if(id==='lock')return musicLock(g)
 if(id==='toy')return title('sparkles','Секрет подвески','Узор сверху вниз')+'<p>Каждая бусина повторяет знак на одном из колокольчиков. Запомните порядок.</p>'+order(s.seq)+
 '<div class="readout">'+s.seq.map(n=>beadNames[n]).join(' · ')+'</div>'+row(action('listen','volume-2','Послушать'),action('continue','check','Запомнил',true))
 if(id==='panel')return circuit(s)
 if(id==='post')return title('mail','Письмо из тропиков','Открытка')+'<div class="postcard"><div></div><aside><b>Ждём вас дома!</b><p>Следуйте за ветром над крышами до леса.</p><small>Квартира</small><strong>'+s.address.join('')+'</strong></aside></div><p class="caption">Жако может продиктовать этот номер по телефону у дивана.</p>'+action('continue','check','Запомнить',true)
 if(id==='delivery')return orderPhone(g)
 if(id==='bench')return title('wrench','Пропавшие детали','Особое задание')+'<p>На верстаке лежит чертёж диковинной птицы. В квартире спрятаны три детали.</p><div class="pieces">'+parts.map((part,i)=>'<span>'+I(assemblyIcons[i],23)+part+' '+I(s.parts.includes(partIds[i])?'circle-check':'circle-dot',18)+'</span>').join('')+'</div>'+action('trackParts','map-pin','Отметить на карте',true)
 if(id==='assembly')return title('hammer','Соберите клюв','Особое задание')+'<p>Начните с того, за что держатся рукой. Закончите тем, что регулирует захват.</p><div class="assembly">'+[0,1,2].map((_,i)=>'<span>'+(g.combo[i]===undefined?i+1:I(assemblyIcons[g.combo[i]],28))+'</span>').join('')+'</div><div class="pieces">'+parts.map((part,i)=>'<button data-do="piece'+i+'" '+(g.combo.includes(i)?'disabled':'')+'>'+I(assemblyIcons[i],23)+part+I('plus',18)+'</button>').join('')+'</div>'+row(action('clear','rotate-ccw','Сбросить'),action('build','hammer','Собрать',true))
 if(id==='unlocked')return title('wrench','Газовый ара','Секретный вид открыт')+'<div class="discovery">'+face(5)+'<p>Два окраса, крепкий захват и ни единого пера. Теперь можно откручивать решётки и притягивать металл.</p></div><p class="caption">Выберите его в меню стаи на B в любой главе.</p>'+action('continue','check','В стаю',true)
 if(id==='wardrobe')return clothes(g)
 if(id.startsWith('vane'))return wind(g,id)
 if(id==='journal')return journal(g)
 if(id==='profile')return profilePage(g)
 if(id==='emote')return title('heart','Общение','Для всей стаи')+'<div class="emotes">'+buttons.map(([key,icon,text])=>'<button data-do="social-'+key+'">'+I(icon,26)+text+'</button>').join('')+'</div><p class="caption">Для объятий и угощения подлетите поближе к другу. '+birds[g.b].pair+(g.s.zone?' В полёте смотрите на друга и нажмите K, чтобы пристроиться к нему.':'')+'</p>'+(g.tow?.panelInfo()||'')
 if(id==='invite')return title('users','Пригласить друзей','В комнате '+g.players.size+' из 6')+'<button data-do="copyCode" class="bigcode">'+g.code+I('copy',24)+'</button>'+slider(g)+action('copyLink','link-2','Скопировать ссылку',true)+
 '<p class="caption">'+(g.local?'Локальная сборка. Откройте ссылку во второй вкладке этого компьютера. Для входа с других устройств нужен общий сервер.':'Отправьте эту ссылку друзьям или сообщите им код комнаты.')+'</p>'+crew(g)
 if(id==='pause')return title('feather','Передышка',zoneNames[s.zone]+' • '+mmss((s.end||g.now())-s.start))+crew(g)+'<div class="pause-actions">'+
 row(action('continue','play','Вернуться',true),action('party','gamepad-2','Игры стаи · L'))+row(action('invite','users-round','Пригласить · '+g.code),action('wardrobe','swatch-book','Моя птица · B'))+
 row(action('profile','backpack','Навыки · I'),action('saveNow','save','Сохранить'))+
 row(action('journal','book-open','Задания'),action('controls','keyboard','Управление'))+
 row(action('takePhoto','aperture','Камера · O'),action('cameraRoll','images','Альбом · N'))+
 row(action('replay','film','Повтор полёта · 5'))+
 row(action('audio','settings','Настройки'),action('medals','award','Достижения'))+
 row(action('journey','route','Перелёты · U'),action('unstick','rotate-ccw','На старт главы'))+row(handbook(s.zone),action('quit','log-out','Выйти'))+'</div><p class="caption">Пока меню открыто, стая продолжает играть.</p>'
 if(id==='quit')return title('log-out','Выйти из комнаты?','Комната '+g.code)+'<p>Стая сможет продолжить полёт. Игра сохранит ваш прогресс. Продолжить можно в разделе «Путешествия».</p>'+row(action('pause','arrow-left','Назад',true),action('leave','door-open','Выйти'))
 if(id==='audio')return options()
 if(id==='controls')return guide(g.commands?.enabled())
 if(id==='medals')return medals()
 if(id==='win')return win(g)
 return ''
}
export function panel(g,id){
 if(id==='chat'){
  showBox('<form id="chat-form"><input id="message" maxlength="128" autocomplete="off" placeholder="Написать стае…" aria-label="Сообщение стае">'+square('chat-send','send-horizontal','Отправить')+'</form>','chat',false)
  g.commands?.attach($('#message'))
  $('#message').focus();return
 }
 const special=g.hook('panel',id)
 if(special){showBox(special[0],(special[1]||'')+' dialog-'+id);return}
 let kind=['wardrobe','journal','controls','medals','profile'].includes(id)?'wide':id==='audio'?'medium':''
 showBox(dialogContent(g,id),kind+' dialog-'+id)
 if(id==='delivery')$('#number').focus()
}
export function refresh(g){
 if(!g.dialog)return
 const body=g.hook('panel',g.dialog)?.[0]||dialogContent(g,g.dialog)
 const box=$('#modal .box')
 if(!box||!body)return
 let prev=box.scrollTop,inScroll=box.querySelector('.dresser')?.scrollTop;box.innerHTML=square('close','x','Закрыть','close')+body;box.scrollTop=prev
 if(inScroll&&box.querySelector('.dresser'))box.querySelector('.dresser').scrollTop=inScroll
}
export function response(g,id){
 const s=g.s,which=g.dialog,k=id.startsWith('track')?+id.slice(5):+id.at(-1)
 if(which==='profile'&&id.startsWith('improve-')){g.waitStat=true;g.send({t:'train',skill:id.slice(8)});return}
 if(which==='wardrobe'&&(outfitControl(g,id,refresh)||paintChoice(g,id,refresh)))return
 switch(id){
  case'log0':case'log1':g.logPage=k;refresh(g);return
  case'close':
   if(g.originMenu&&['wardrobe','controls','audio','medals','invite','journal','profile'].includes(which))return g.show('pause')
   return g.dismiss()
  case'continue':return g.dismiss()
  case'leave':return g.o.reset()
  case'wardrobe':case'quit':case'pause':case'emote':case'journal':case'audio':case'medals':case'controls':case'invite':case'chat':return g.show(id)
  case'party':case'profile':return g.show(id)
  case'saveNow':g.network();g.send({t:'save'});return
  case'snack':g.waitStat=true;g.send({t:'snack',full:g.flight.energy>.93});return
  case'copyLink':return g.copy(g.link())
  case'copyCode':return g.copy(g.code)
  case'chat-send':{
   const text=$('#message')?.value.trim()
   if(text)g.send({t:'chat',text})
   g.dismiss();return
  }
  case'view':
   prefs.cam=(prefs.cam+1)%3
   g.clearLook();g.flight.orbit=g.flight.orbitPitch=0;g.portraitAt=null
   persist();g.applyPrefs()
   g.overlay.label(['Вид из глаз','Камера сзади','Камера спереди · Колесо — зум · H — скрыть интерфейс'][prefs.cam],1.65)
   return
  case'ability':return g.skill()
  case'peck':return g.peck()
  case'use':return g.use()
  case'sense':g.senseEnd=g.t+5;return
  case'stay':g.send({t:'stay'});return
  case'unstick':g.flight.reset();g.network();g.dismiss();return
  case'purchase':{
   let field=$('#number'),num=field?.value.trim()
   if(!/^[0-9]{3}$/.test(num)){toast('Введите три цифры с открытки.','map-pin');field?.focus();return}
   let mode=+$('#phone-order input:checked').value
   g.use('phone',[...num.split('').map(Number),mode]);sfx('call',3,.56)
   return
  }
  case'listen':
   if(g.listen>g.t)return
   g.listen=g.t+1.72
   s.seq.forEach((n,i)=>g.later(()=>{
    if(g.dialog==='toy'){sfx('bell',n);document.querySelectorAll('.notes i')[i]?.animate([{transform:'scale(1.24)',filter:'brightness(1.65)'},{transform:'scale(1)'}],{duration:390})}
   },430*i))
   return
  case'recall':g.flash=true;refresh(g);g.later(()=>{g.flash=false;if(g.dialog==='lock')refresh(g)},2350);return
  case'clear':g.combo=[];refresh(g);return
  case'build':if(g.combo.length!==3)return toast('Установите все три детали.','wrench');g.use('bench',g.combo);return
  case'zoomStyle':return g.fitting?.magnify(1)
  case'farStyle':return g.fitting?.magnify(-1)
  case'change':g.send({t:'style',bird:g.pick,skin:g.skinPick,hat:g.hatPick,art:g.artPick});if(g.pick!==5||s.secret||g.prize)g.dismiss();else toast('Сначала соберите ключ на верстаке.');return
  case'untrack':g.atlas?.clearPin();g.track=null;g.trackName='';g.dismiss();return
  case'trackParts':g.track=[...partIds,'bench'];g.trackName='Детали ключа';g.dismiss();return
 }
 if(id.startsWith('social-')){
  let a=id.slice(7);if(a==='chat'){g.show('chat');return}
  g.dismiss();g.act(a);return
 }
 if(id.startsWith('track')&&g.routes?.[k]){
   const [name,ic,info,ok,ids]=g.routes[k]
   if(name===g.trackName){g.track=null;g.trackName=''}
   else{g.atlas?.clearPin();g.track=ids.length?ids:null;g.trackName=ids.length?name:'';g.following=ok||!ids.length?null:{key:routeId(name,ic),list:ids,text:info};if(!ids.length)toast(info,'route',5800)}
   g.dismiss();return
 }
 if(id.startsWith('hat')&&which==='wardrobe'){g.hatPick=+id.slice(3);refresh(g);return}
 if(id.startsWith('bird')){if(k!==g.pick)g.skinPick=k===g.b?g.skin:0;g.pick=k;refresh(g);return}
 if(id.startsWith('skin')){g.skinPick=k;refresh(g);return}
 if(id.startsWith('piece')){if(!g.combo.includes(k)&&g.combo.length<3){g.combo.push(k);refresh(g)}return}
 if(id.startsWith('head')&&which.startsWith('vane')){g.use(which,k);return}
 if(id.startsWith('chime')){g.use('lock',k);return}
 if(id.startsWith('wire')){g.use('panel',k);return}
}
