import {forOne,teamSetting,catalog,inPlay,gameName,gameColors,teamGame,trackGame,stageGame,timeRace,habitats,cleanChoice,trackFor,formatValue,recordKey,titleChoice,playerSort,timeText,distanceText,cageLocked,partyCategory,partyNext,spoonGames} from './partyRules.js'
import {survey} from './partySurvey.js'
import {tracks} from './partyTracks.js'
import {I,K,safe,face,title,btn,sub} from './ui'
const soloTips={
 spoons:'Среди четырёх птиц прячется сорока. На E откройте стойку, клюя в жёлтом секторе. Бросьте ложку в чашку на ЛКМ и сравните следы в досье на Tab. Один может быть подложным. Проверьте ложку в рамке на F.',
 vault:'Два лабиринта, один рычаг. На WASD наклоняйте обе доски. Орехи катятся до стенки и должны одновременно попасть в замки. Цифра доски удержит её орех на один ход. На Z верните ход.',
 cake:'Несите поднос на D, взлетайте пробелом. Пролетите над чайником и под скалкой. Подведите верх торта к украшению и на F замрите на полсекунды. На финише поставьте поднос на блюдо.',
 paw:'Переберитесь под зелёную крышу. У кольца нажмите E и тяните на A, затем бегите на D. Взлетайте пробелом. Отвлекайте кота свистом на F. Если застряли в клубке, клюйте на E.',
 race:'Летите за золотой искрой. Проходите кольца по центру, чтобы разогнаться. На повторном старте можно состязаться со своим лучшим полётом.',
 hide:'Ищите замаскированных попугаев. Нажмите Q и прислушайтесь к отклику. Подберитесь поближе, наведите прицел на птицу и нажмите ЛКМ.',
 battle:'Стреляйте семечками на ЛКМ. Ловите золотую полоску повторным нажатием R при перезарядке. Корзинка в центре восстановит здоровье.',
 relay:'Летите через золотые кольца с письмом. У коралловых ворот прицельтесь в почтовую печать и бросьте конверт левой кнопкой мыши.',
 swarm:'У корзины четыре волны котов на шарах. ЛКМ лопает шар, F выпускает веер семечек, Q отгоняет котов. Красные шары выдерживают первый выстрел.',
 nut:'Отдайте орех до звонка. Коснитесь соперника или бросьте ему орех на F. Без ореха уклоняйтесь на Q. Выбыли? Перехватите бросок, чтобы вернуться.',
 peak:'Сядьте на антенну с короной, удерживая Z. Сдувайте соперников на Q. Время идёт, пока вы на антенне в одиночку.',
 echo:'Запомните движения Маэстро и повторите их на клавишах 1–6. Добавляйте по одному жесту. Забыли связку? Нажмите F, чтобы увидеть её ещё раз.',
 wires:'Пробел даёт один взмах. Дождитесь жёлтого света и зажмите Z на подлёте. Сядьте на каждую жёрдочку, пока не кончились взмахи.',
 radar:'Летите сквозь туман. Радар на мгновение подсвечивает ворота. Запоминайте, где они, и следите за расстоянием до цели.',
 lens:'Впишите птицу в рамку, меняя зум колёсиком. Нажмите ЛКМ в разгар нужного жеста. Лучший снимок ищите в альбоме на N.'
}
function blurb(a,info){
 if(a.mode==='spoons'&&a.opt.roster)return 'Все заодно! Найдите сороку среди четырёх птиц. На E откройте стойку, клюя в секторе. На F поставьте рамку на пути напарника. Бросьте ложку в чашку на ЛКМ, сравните следы на Tab. Один знак может быть чужим.'
 if(a.mode==='vault'&&a.opt.glass)return 'Обеим сторонам видны все стенки. Выберите общий наклон на WASD или примите ход друга пробелом. Орехи катятся до упора. Попадите во все замки одновременно.'
 if(a.mode==='relay'&&a.opt.catch)return 'Курьеры меняются по очереди. У коралловых ворот бросайте письмо ЛКМ, а партнёр ловит на F в зелёной зоне. Оба должны лететь. Промах добавляет две секунды.'
 return info.rules
}
const button=(id,icon,text,classes='')=>btn('party-'+id,icon,text,'solo '+classes)
const smallBtn=(id,icon,text)=>button(id,icon,text,'small')
const hint=(icon,text)=>'<span class="pNote">'+I(icon,16)+text+'</span>'
const name=(m,g)=>'<span>'+safe(m.name)+'</span>'+(m.bot?'<small>Бот</small>':m.id===g.id?'<small>Вы</small>':'')
const skinned=(c,g,me=false)=>{
 const mine=c.id===g.id,who=me&&mine?'Вы':safe(c.name)
 return '<div class="pPilot'+(mine?' pMe':'')+'" style="--pilot:'+gameColors[c.place%gameColors.length]+'">'+face(c.bird,'',g.players.get(c.id)?.skin)+'<div><strong>'+who+'</strong><small>'+(c.left?'Вышел из игры':c.offline?'Связь потеряна':c.bot?'Бот':mine?'Вы':'В стае')+'</small></div></div>'
}
const shortOptions=(a)=>{
 const {mode,zone,opt}=a
 if(trackGame(mode)){
  const t=trackFor(a)
  return [distanceText(t.meters),t.gates.length+' ворот',timeText(t.gold,false)].map((txt,i)=>hint(['route','torus','timer'][i],txt)).join('')
 }
 return hint('flag',titleChoice(a))
}
// The stage games keep their own scenery across chapters.
const venue={spoons:0,race:1,hide:2,battle:1,relay:1,swarm:0,nut:0,peak:1,wires:0,radar:2,lens:0}
function coverArt(mode,zone){
 return mode+(stageGame(mode)||venue[mode]===zone?'':zone)
}
const subtitles={
 spoons:'Детектив в полёте',
 paw:'Побег от кота',cake:'Равновесие',vault:'Головоломка',race:'На время',hide:'Маскировка',
 battle:'Семечки в бою',relay:'Доставка писем',swarm:'Защита корзины',nut:'Быстрые передачи',
 peak:'Битва за жёрдочку',echo:'Память и танцы',wires:'Точность посадки',radar:'Полёт по рации',lens:'Творчество'
}
function spoons(m,results=false){
 const done=m.g.hats?.includes(19)?spoonGames:m.stamps||[]
 const next=partyNext(m),complete=!next
 const names=spoonGames.map(k=>gameName(k).name)
 const tip=complete?'Корона из ложек в гардеробе':'Победите в трёх играх · '+names.join(', ')
 const dots=spoonGames.map(k=>'<i class="'+(done.includes(k)?'got':'')+'">'+I(done.includes(k)?'check':gameName(k).icon,15)+'</i>').join('')
 const label=results&&!complete?'Дальше · '+gameName(next).name:'Корона из ложек'
 const verb=complete?'Получена':results?'Победы для короны':'Победите в трёх играх'
 return '<button class="pSpoons'+(complete?' complete':'')+'" title="'+tip+'" data-do="party-spoons"><span>'+I('crown',21)+'</span><b>'+label+'<small>'+verb+(complete?'':' · '+done.length+' из 3')+'</small></b><em>'+dots+'</em></button>'
}
function library(m,zone){
 const filter=m.filter||'all',g=m.g,locked=cageLocked(g.s)
 const all=catalog.filter(x=>m.available(x.id))
 const modes=all.filter(x=>partyCategory(x.id,filter))
 const tabs=[['all','Все '+all.length],['team','Вместе'],['score','На спор']].map(([key,label])=>
  '<button data-do="party-filter-'+key+'" aria-pressed="'+(filter===key)+'">'+label+'</button>').join('')
 const nav=modes.map(x=>{
  const picked=m.selected===x.id
  const win=spoonGames.includes(x.id)&&(m.stamps?.includes(x.id)||g.hats?.includes(19))
  const seen=Object.keys(g.stats?.best||{}).some(k=>k.startsWith('party:'+x.id+':'+zone+':'))
  const icon=locked&&x.id!=='echo'?'lock-keyhole':win?'crown':picked?'chevron-right':seen?'medal':''
  const alt=locked&&x.id!=='echo'?'Доступно после побега из клетки':x.headline
  return '<button title="'+alt+'" style="--tone:'+x.tone+'" data-do="party-select-'+x.id+'" aria-pressed="'+picked+'">'+
    '<span style="--preview:url(art/party-'+coverArt(x.id,zone)+'.webp)">'+I(x.icon,14)+'</span>'+
    '<b>'+x.name+'<small>'+subtitles[x.id]+'</small></b>'+(icon?I(icon,15):'')+'</button>'
 }).join('')
 const dice=locked?'<button data-do="party-select-echo" title="Танцы доступны в клетке">'+I('audio-lines',18)+'<b>Танцы</b></button>':
   '<button data-do="party-random" title="Предложить другую игру">'+I('dice-5',18)+'<b>Случайная</b></button>'
 return '<div class="pLibrary"><div class="pGenre"><div>'+tabs+'</div>'+dice+'</div><div class="pNav" style="--rows:'+Math.ceil(all.length/2)+'">'+nav+'</div></div>'
}
function choose(m){
 let {g}=m,mode=m.selected,info=gameName(mode),zone=g.s.zone
 let opt=cleanChoice(mode,m.options[mode]),a={mode,zone,opt},track=trackGame(mode)?trackFor(a):null
 if(g.players.size===1||mode==='spoons'&&g.players.size<3)forOne(mode,opt)
 let options=info.settings.map(([id,caption,labels])=>{
  let route=labels==='course'
  if(route)labels=tracks[zone].map(t=>t.name)
  if(mode==='battle'&&id==='hard'&&g.players.size===1)labels=['Два бота','Один бот']
  if((g.players.size===1||mode==='spoons'&&g.players.size<3)&&teamSetting(mode,id))return ''
  if(mode==='hide'&&id==='hard'&&g.players.size===1){caption='Цель';labels=['3 за 90 с','4 за 2 мин']}
  let selected=opt[id]
  if(route)return '<div class="pRoute"><div class="pRouteTop"><button title="Предыдущая трасса" data-do="party-opt-'+id+'-'+((selected+labels.length-1)%labels.length)+'">'+I('chevron-left',21)+'</button><div><strong>'+labels[selected]+'</strong><i>'+shortOptions(a)+'</i></div><button title="Следующая трасса" data-do="party-opt-'+id+'-'+((selected+1)%labels.length)+'">'+I('chevron-right',21)+'</button></div></div>'
  return '<div class="pSetting"><span>'+caption+'</span><div>'+labels.map((x,i)=>'<button data-do="party-opt-'+id+'-'+i+'" aria-pressed="'+(selected===i)+'">'+x+'</button>').join('')+'</div></div>'
 }).join('')
 const best=g.stats?.best?.[recordKey(a)],multi=g.players.size>1,blocked=cageLocked(g.s)&&mode!=='echo'
 const call=multi?'Позвать стаю':mode==='race'?'На старт':'Начать игру'
 const joint=teamGame(mode)||mode==='wires'&&opt.sync||mode==='lens'&&!opt.pvp||mode==='spoons'&&opt.roster
 const category=joint?(multi?'Вместе':'Тренировка'):timeRace(mode)?'На время':'На очки'
 const ready=blocked?'<p class="pLock">'+I('lock-keyhole',17)+'Сначала откройте дверцу клетки.</p>':'<div class="pJoin">'+button('open',multi?'users-round':'play',call,'gold')+(multi?smallBtn('solo','bird','Соло'):'')+'</div>'
 return '<div class="pLibraryTop">'+title('gamepad-2','Игры стаи',habitats[zone]+' · '+(multi?'В стае '+g.players.size+' из 6':'Можно играть одному'))+spoons(m)+'</div>'+
 '<div class="pShelf">'+library(m,zone)+
 '<section class="pPoster" style="--tone:'+info.tone+'">'+
 '<div class="pArt art-'+mode+'" style="--hero:url(art/party-'+coverArt(mode,zone)+'.webp)"><div>'+I(info.icon,17)+' '+category+'</div><strong>'+info.headline+'</strong>'+survey(track,opt.route,m.plan)+'</div>'+
 '<p>'+(multi?blurb(a,info):soloTips[mode])+'</p><div class="pOptions">'+options+'</div>'+
 (best?'<p class="pBest">'+I('medal',16)+' Ваш рекорд <strong>'+formatValue(mode,best)+'</strong></p>':'')+
 ready+'</section></div>'
}
function lobby(m){
 const {g,a}=m
 const leader=a.host===g.id,member=!!m.me
 const host=a.members.find(x=>x.id===a.host),info=gameName(a.mode)
 const queued=new Set(a.members.map(c=>c.id))
 let participants=[...g.players.values()].map((p,i)=>{
  let inGame=queued.has(p.id),chief=p.id===a.host
  return '<div class="pWait">'+skinned({id:p.id,name:p.name,bird:p.bird,place:i},g)+'<i class="'+(inGame?'on':'')+'">'+I(chief?'crown':inGame?'circle-check':'clock-3',16)+(chief?'Организатор':inGame?'В игре':'Приглашён')+'</i></div>'
 }).join('')
 let actions=leader?button('begin','play',a.members.length<2?'Начать в одиночку':'Начать игру','gold')+smallBtn('cancel','x','Отменить'):member?smallBtn('out','log-out','Выйти из состава'):button('in','users-round','Присоединиться','gold')
 let note=leader?'Приглашение уже у стаи. Выбирайте момент для старта.':member?'Вы в игре. Когда '+safe(host?.name)+' даст старт, стая перенесётся на площадку.':'Присоединяйтесь до старта. Закончив игру, вы вернётесь сюда.'
 return title(info.icon,info.name,'Сбор стаи · '+habitats[a.zone])+
 '<div class="pLobby" style="--tone:'+info.tone+'"><div class="pSub">'+I('map-pin',18)+'<span>'+titleChoice(a,true)+'</span><b>'+a.members.length+'/'+g.players.size+'</b></div><p>'+blurb(a,info)+'</p><section class="pWaiters">'+participants+'</section><p class="caption">'+note+'</p><div class="pJoin">'+actions+'</div></div>'
}
function liveRows(a,g){
 const r=playerSort(a)
 return r.map(x=>'<div class="pRecord">'+skinned(x,g)+'<b>'+(timeRace(a.mode)?x.time?timeText(x.time):x.score+' / '+(a.data.total??'—'):formatValue(a.mode,x.score))+'</b></div>').join('')
}
// Only refresh the contents that change while a player consults their
// role. Replacing the dialog would lose focus, hover and scroll position.
export function updateRoster(m,now){
 const {a,g}=m,clock=document.getElementById('pLiveClock')
 if(!clock||!inPlay(a))return
 const left=timeText(a.end-now,false)
 if(clock.textContent!==left)clock.textContent=left
 const target=document.getElementById('pLiveScores')
 const scores=liveRows(a,g)
 if(target&&target.partyValue!==scores){target.innerHTML=scores;target.partyValue=scores}
 const role=document.getElementById('pLiveRole'),text=m.game?.help?.()||gameName(a.mode).rules
 if(role&&role.partyValue!==text){role.innerHTML=text;role.partyValue=text}
}
function running(m){
 const {a,g}=m,info=gameName(a.mode),withThem=m.busy()
 const rows=liveRows(a,g)
 const controls=m.game?.help?.()||info.rules
 return title(info.icon,info.name,(withThem?'Игра идёт':'Стая играет')+' · '+habitats[a.zone])+
 '<section class="pLobby" style="--tone:'+info.tone+'"><div class="pSub">'+I('flag',18)+'<span>'+titleChoice(a)+'</span><b id="pLiveClock">'+timeText(a.end-g.now(),false)+'</b></div><p id="pLiveRole">'+controls+'</p><div class="pCards" id="pLiveScores">'+rows+'</div>'+
 (withThem?'<p class="caption">Матч продолжается, пока открыто меню. Если выйти, вы вернётесь к прежнему месту.</p><div class="pJoin">'+button('resume','play','Вернуться','gold')+smallBtn('out','log-out','Выйти из игры')+'</div>':'<p>Подождите следующего сбора. Задания главы по-прежнему доступны.</p>'+button('resume','wind','Вернуться к полёту','gold'))+'</section>'
}
function rowLabel(id,m,a){
 if(m.left||m.offline)return '—'
 switch(id){
  case'paw':return 'Открыто · '+m.pulls+'  /  Помощь · '+(m.help+m.saves+m.diversions)
  case'cake':return 'Украшения · '+m.gifts+'  /  Подхваты · '+m.catches
  case'vault':return 'Ходы · '+m.moves+'  /  Зажимы · '+m.pins
  case'spoons':return 'Победы · '+m.wonCases+'  /  Ложки · '+m.parcels+'  /  Проверки · '+m.inspected
  case'race':return m.time?m.clean+' по центру':m.score+' / '+a.data.total+' ворот'
  case'relay':return a.data.manual?'Поймано писем · '+m.caughtMail:'Передачи · '+a.data.passes
  case'radar':return 'Метки · '+m.score
  case'hide':return 'Найдено · '+m.found
  case'battle':
  case'swarm':return 'Попадания · '+m.hits
  case'nut':return 'Передачи · '+m.passes
  case'peak':return 'Сдуто · '+m.blasts
  case'echo':return 'Серия · '+m.chain
  case'wires':return 'Срывы · '+m.resets
  case'lens':return 'Снимки · '+m.shots
 }
 return ''
}
function sectors(m){
 const {a,raceResult:r}=m
 if(a.mode!=='race'||r?.sid!==a.sid)return ''
 const old=r.previous||trackFor(a).gates.map(q=>q.pilot),n=old.length
 let from=0,out=''
 for(let i=1;i<=3;i++){
  const to=Math.round(n*i/3)-1,start=from>0?r.gates[from-1]:0
  const time=r.gates[to]-start,was=old[to]-(from>0?old[from-1]:0)
  const gain=time-was
  const delta=gain===0?'±0':(gain<0?'−':'+')+((Math.abs(gain)/1000).toFixed(2)).replace('.',',')+' с'
  out+='<div><small>Ворота '+(from+1)+'–'+(to+1)+'</small><strong>'+timeText(time)+'</strong><em class="'+(gain<0?'pGain':gain>0?'pLoss':'')+'">'+delta+'</em></div>'
  from=to+1
 }
 return '<section class="pSectorSlip"><header>'+I(r.previous?'ghost':'sparkles',16)+' Время по участкам · '+(r.previous?'к своему рекорду':'к золотой искре')+'</header><div>'+out+'</div></section>'
}
function results(m){
 const {a,g}=m,info=gameName(a.mode),win=a.result.winners.includes(g.id),r=playerSort(a)
 const mine=a.members.find(x=>x.id===g.id)
 const rows=r.map((x,i)=>{
   const medal=a.result.winners.includes(x.id)
   const sum=timeRace(a.mode)?x.time?timeText(x.time):'—':formatValue(a.mode,x.score)
   return '<div class="pRecord'+(medal?' pWon':'')+'"><em>'+(medal?I('trophy',19):i+1)+'</em>'+skinned(x,g)+'<aside>'+rowLabel(a.mode,x,a)+'</aside><b>'+sum+'</b></div>'
 }).join('')
 const titleText=a.result.title||(!a.result.success?'Ещё один заход?':win?'Победа!':'Результаты')
 const reward=mine?.reward?'<div class="pPrizes">'+(mine.best?hint('star','Личный рекорд'):'')+hint('sparkles','+'+mine.reward+' опыта')+(mine.shells?hint('shell','+'+mine.shells):'')+'</div>':''
 const cover=m.cover?.sid===a.sid?'<div class="pCoverPrint"><img src="'+m.cover.url+'" alt="Лучший снимок"><div><strong>'+safe(m.cover.caption)+' · '+m.cover.score+'/100</strong><small>'+(m.cover.saved?'Сохранено в альбоме · N':'Скачайте кадр до следующей игры')+'</small></div><a href="'+m.cover.url+'" download="Фотоохота.jpg">'+I('download',16)+' Скачать</a></div>':''
 let foot=a.result.detail||''
 if(a.mode==='race'&&mine?.time){
   const div=mine.time/a.data.gold
   foot=(div<=1?'Золото':div<=1.33?'Серебро':div<=1.8?'Бронза':'Трасса пройдена')+' · Время золотой искры '+timeText(a.data.gold)
 }
 return title(win?'trophy':'flag',safe(titleText),info.name+' · '+habitats[a.zone])+
 '<section class="pLobby" style="--tone:'+info.tone+'"><div class="pSub">'+I(info.icon,18)+'<span>'+titleChoice(a)+'</span></div>'+
 cover+'<div class="pCards">'+rows+'</div>'+sectors(m)+(foot?'<p class="caption">'+safe(foot)+'</p>':'')+reward+
 (spoonGames.includes(a.mode)&&mine?.participated&&win?spoons(m,true):'')+
 '<div class="pJoin">'+button('again','rotate-ccw','Ещё раз','gold')+button('menu','grid-2x2','Другие игры')+smallBtn('resume','wind','В мир')+'</div></section>'
}
export function partyPanel(m){
 if(m.a?.phase==='lobby')return [lobby(m),'medium']
 if(inPlay(m.a))return [running(m),'medium']
 if(m.a?.phase==='results'&&m.showResults)return [results(m),'wide pResults']
 return [choose(m),'wide pChoose']
}
