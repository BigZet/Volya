import {I,K,btn,safe,sub,title,square,toast} from './ui'
import {refresh} from './dialogs'
import {sfx} from './sound'
import {names,boxAt,postLayout,progressOf,parcel,roofPosts,clueText} from './postalRules'

const shot=i=>'<div class="poPhoto" style="background-position:'+i%3*50+'% '+(i>2?100:0)+'%"><b>'+(i+1)+'</b></div>'
const address=i=>'<strong>'+roofPosts[i][0]+'</strong>'
const cards=()=>roofPosts.map((_,i)=>'<section class="poPrint">'+shot(i)+address(i)+'</section>').join('')
const smallName=id=>'<b class="'+(id>5?'poStub':'')+'">'+names[id][0]+'</b>'
const player=(g,id)=>safe(g.players.get(id)?.name||'Друг')
function letterHead(i,d){
 let [n,ic,col]=names[d.board[i]]
 let lock=d.hints.includes(i)
 return '<button data-do="po-card-'+i+'" class="poCard '+(i>=6?'postage':'from')+(lock?' locked':'')+'" style="--pigment:'+col+'" '+(lock?'disabled':'')+'><article>'+I(ic,i<6?25:29)+'<strong>'+n+'</strong></article>'+(lock?I('lock-keyhole',13):'')+'</button>'
}
function postBoard(g,selected,tutorial){
 const d=g.s.postal,{clues}=postLayout(d.seed),n=d.crew.length,me=d.crew.indexOf(g.id)
 const token=i=>{
   const c=clues[i]
   const read=n<2||i%n===me,shared=d.sent?.includes(i)
   const item=read||shared?clueText(c,smallName):''
   const marked=d.pencil.includes(i)
   if(!item)return '<div class="poMasked"><small>'+(i+1)+'</small>'+I('mail',14)+' Листок у игрока '+player(g,d.crew[i%n])+'</div>'
   return '<div class="poRule '+(marked?'done':'')+'"><button data-do="po-mark-'+i+'" title="Пометить эту строку для всех"><small>'+(marked?I('check',13):i+1)+'</small><span>'+item+'</span></button>'+(n<2||!read?'':shared?I('check-check',17):'<button data-do="po-broadcast-'+i+'" title="Показать листок стае" aria-label="Показать листок стае">'+I('send',16)+'</button>')+'</div>'
 }
 const guide='<div class="poGuide"><b>Восстановите все шесть писем.</b><p>Один адрес, один отправитель и одна марка в каждом столбце. Номера домов идут слева направо от 1 до 6.</p><p><strong>«Лис на 2 левее, чем Яхта»</strong> означает, что если Лис в первом столбце, Яхта будет в третьем. Без числа «левее» означает любое место слева.</p><p><strong>«Шмель + Ключ дают № 8»</strong> означает сумму номеров, например 3 и 5. Марка может быть под её владельцем. Тогда допустимы и 4 + 4.</p><p>Щёлкните по двум карточкам одного ряда, чтобы поменять их местами. Нажимайте на записи справа, чтобы их зачёркивать.</p><p>Когда за столом несколько птиц, каждому выдаётся часть уцелевших листков. Читайте их друг другу или отправляйте в общий список кнопкой со стрелкой.</p></div>'
 const err=d.wrong?'Ошибок в записях · '+d.wrong+' из '+clues.length:''
 const label=selected>=0?'Выберите вторую карточку в том же ряду.':n>1?'Часть записей у друзей. Делитесь ими через '+I('send',16)+'.':'Поменяйте местами две карточки в одном ряду.'
 return '<header class="poHead">'+title('mails','Сортировочная','Почтамт  ·  стол № 17')+'<span>'+I('users-round',18)+n+' за столом</span></header><div class="poDesk">'+
 '<main><div class="poIntro">Порыв ветра разметал шесть писем. Подберите к каждому адресу отправителя и марку по записям почтмейстера.</div>'+
 '<div class="poSlots"><div class="poSix">'+cards()+'</div>'+
 [0,6].map(i=>'<div class="poTray"><label>'+I(i?'stamp':'mail-open',17)+(i?'Марка':'От кого')+'</label><div class="poSix">'+Array.from({length:6},(_,j)=>letterHead(i+j,d).replace('poCard ',(selected===i+j?'chosen ':'')+'poCard ')).join('')+'</div></div>').join('')+'</div>'+
 '<div class="poBar '+(err?'missed':'')+'">'+I(err?'circle-alert':selected>=0?'move-horizontal':'mouse-pointer-click',19)+'<span>'+(err||label)+'</span></div></main>'+
 '<aside><header>'+sub('pen-line',tutorial?'Как читать записи':'Записи  ·  '+d.pencil.length+'/'+clues.length)+'<button data-do="po-help">'+I(tutorial?'arrow-left':'circle-help',17)+(tutorial?'К записям':'Правила')+'</button></header><div class="poClues">'+(tutorial?guide:clues.map((_,i)=>token(i)).join(''))+'</div></aside></div>'+
 '<footer class="poBottom">'+(d.asks>=4?'<small>Все четыре подсказки использованы</small>':btn('po-ask','lightbulb','Открыть позицию · '+(4-d.asks),'small'))+'<small>Ходы  '+d.moves+'</small>'+btn('po-sort','stamp','Проверить письма','gold')+'</footer>'
}
function listLetters(g){
 const d=g.s.postal,done=progressOf(d)
 const my=d.delivery.indexOf(g.id),help=done===6?'Все ответы получены. В одном из них Алевтина написала, что после грозы Бруно приходил на рынок и спрашивал про Шпрота.':'«Друзья! Я оставил шесть писем нашим знакомым. Если вы это читаете, значит, я не вернулся. Отправьте их и узнайте, кто из них видел меня последним. Ваш Б.»'
 const choices=roofPosts.map(([n,pos,icon,desc,txt],i)=>{
    const id=d.delivery[i],mine=my===i,free=!id,ok=id==='+',title=mine?'У вас в клюве':ok?'Доставлено':free?(my<0?'Взять письмо':'Свободно'):player(g,id)
    const status=mine?'navigation':ok?'check-check':free?'mail':'bird'
    const where=Math.round(g.flight.p.distanceTo({x:pos[0],y:pos[1],z:pos[2]}))
    const button=mine?'point':ok?'read':free&&my<0?'take':'point'
    return '<button data-do="po-'+button+'-'+i+'" class="poRun '+(mine?'mine':ok?'sent':'')+'" title="'+(button==='read'?txt:'Крыша · '+where+' м')+'">'+shot(i)+'<main><b>'+n+'</b><small>'+desc+' · '+where+' м</small><span>'+I(status,17)+title+'</span></main></button>'
 }).join('')
 return '<header class="poHead">'+title('mail-open','Воздушная почта','Письма Бруно')+'<span>'+I('stamp',18)+done+' из 6</span></header><p class="poMemo">'+help+'</p><div class="poJobs">'+choices+'</div>'+
 (done<6?'<div class="poHow"><b>'+K('Y')+' Почтовая сумка</b><span>Подлетите к корзине на крыше на 5–15 м. Зажмите '+K('E')+' и мышью направьте дугу в цель. Отпустите на зелёном. Передайте другу через '+K('F')+', чтобы ослабить ветер. Следующее письмо появится у вас после доставки.</span></div>':'<p class="poBar">'+I('mail-open',19)+' Можно открыть любой ответ, выбрав адрес на карточке.</p>')+
 '<footer class="poBottom">'+(my>=0?btn('po-return','archive-restore','Вернуть в сумку')+btn('po-point-'+my,'navigation','К корзине','gold'):btn('close','wind','В небо','gold'))+'</footer>'
}
export function sorting(g){
 let select=-1,tutorial=false
 const send=(a,q)=>g.send({t:'postal',a,...q})
 const panel=id=>{if(id==='airmail')return [g.s.postal.sorted?listLetters(g):postBoard(g,select,tutorial),'postCards '+(g.s.postal.sorted?'mailRun':'')]}
 function redraw(){
  let item=document.querySelector('.poClues'),top=item?.scrollTop||0
  refresh(g)
  item=document.querySelector('.poClues');if(item)item.scrollTop=top
 }
 function click(op){
  if(op==='airmail'&&g.s.zone===1&&g.s.postal.sorted){g.show(op);return true}
  if(g.dialog!=='airmail'||!op.startsWith('po-'))return
  const [,a,j]=op.split('-'),i=+j,d=g.s.postal
  if(a==='card'){
    const other=select
    select=select===i?-1:i
    if(other>=0&&i!==other&&Math.floor(other/6)===Math.floor(i/6)){
      select=-1;send('swap',{i,j:other,x:d.board[i],y:d.board[other]})
    }
    redraw();sfx('page',0,.38)
  }else if(a==='help'){tutorial=!tutorial;redraw()}
  else if(a==='point'){g.atlas.waypoint(boxAt(i),roofPosts[i][0]);g.dismiss()}
  else if(a==='read')toast(roofPosts[i][4],'mail-open',6040)
  else if(a==='take'){send(a,{i});g.dismiss()}
  else if(a==='ask'||a==='sort'){select=-1;send(a)}
  else send(a,{i})
  return true
 }
 function state(prev){
   if(g.dialog!=='airmail')return
   let d=g.s.postal,p=prev.postal
   if(!d.sorted&&!d.crew.includes(g.id)){g.dismiss();return}
   if(!p?.sorted&&d.sorted){
     select=-1;tutorial=false;sfx('catch');g.show('airmail');return
   }
   if(select>=0&&d.board[select]!==p?.board?.[select])select=-1
   redraw()
 }
 function dismiss(id){
   if(id!=='airmail')return
   select=-1;tutorial=false
   if(!g.s.postal.sorted)send('bye')
 }
 return {panel,click,state,dismiss}
}
