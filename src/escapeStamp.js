import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,helpLevel,data,postNames,step} from './escapeUI'
import {activeAt} from './escapeRules.js'
import {store,stampCells,lineIds,scanLine,postmark,sealCorrect,stampPos,operator} from './escapeOrderRules.js'
import {sfx} from './sound'

export const orderPosts=['phone','post']
const join=a=>a.join(' · ')
const room=g=>g.s.address.join('')
const arrow=i=>'АБВГДЕЖЗ'[i]
function introduction(ctx){
 const {g,x,s,id,n}=ctx
 const postcard=id==='post'
 const grey=[...g.players.values()].some(q=>q.bird===3)
 const mark=s.addressKnown?room(g):'???'
 const card=`<div class="esAddress">
  <div class="esPano">
   <div><small>САНКТ-ПЕТЕРБУРГ</small><b>Белые ночи</b></div>
   <span>17</span>
  </div>
  <div class="esPostInfo">
   <div><b>Садовая улица</b><span>Дом 6, квартира</span></div>
   <strong>${mark}</strong>
  </div>
 </div>`
 const dialer=`<div class="esCall">
  <div class="esReceiver"></div>
  <div class="esCallTop">${I('bike',18)} Стая · Доставка</div>
  <div class="esCallNo">${[0,1,2].map(i=>`<b data-dial="${i}">${ctx.local.digits?.[i]??'–'}</b>`).join('')}</div>
  <span>Номер квартиры</span>
  <div class="esPad">
   ${[1,2,3,4,5,6,7,8,9,-1,0,-2].map(k=>`<button type="button" aria-label="${k===-1?'Стереть':k===-2?'Подтвердить':k}" class="${k===-2?'send':k===-1?'undo':''}" data-do="escape.dial.${k}">${k===-1?I('arrow-left',22):k===-2?I('phone-call',22):k}</button>`).join('')}
  </div>
 </div>`
 const begin=postcard?text('«Не любите решётки? Курьер восемь лет носит нас по всему городу, пока люди думают, что заказывают пышки».')+
  subhead('Подпись стёрлась. Остался след лапы.')+
  status('Квартира '+mark+'. Передайте номер жако у телефона.','mail','ready')+
  (!grey?text('Переключитесь на жако в меню стаи <b>B</b>. С его голосом пройдёте проверку.'):'')+
  (n>1?action('sendAddress','Передать адрес','send-horizontal','tight')+
   (activeAt(x,'phone')?status('Жако у телефона. Оставайтесь у открытки для проверки.','radio'):''):'')+
  track('К телефону у дивана',['phone'],'smartphone'):
  text('Автоответчик попросит назвать номер квартиры. Введите три цифры и нажмите зелёную трубку.')+
  (n===1?status('Квартира '+mark+' · с вашей открытки.','mail','ready'):
    activeAt(x,'post')?status('Адрес на открытке. Попросите друга сообщить номер квартиры.','users-round','ready'):status('Нужен второй игрок у открытки в прихожей.','mail'))+
  text('Управление мышью или цифрами на клавиатуре. Enter — позвонить.')
 const needPost=!s.addressKnown
 return shell(ctx,{
  title:needPost?'Алло, вы откуда?':postcard?'Билет в один конец':'Какой адрес?',
  kicker:postcard?'Открытка · служебная почта':'Телефон · автодозвон',ico:postcard?'mail':'phone-call',
  body:pair(postcard||needPost?card:dialer,needPost?text('Служба доставки ждёт номер квартиры. На стене у входной двери есть открытка с адресом.')+
   track('К открытке',['post'],'mail'):begin),stations:orderPosts,
  footer:postcard?'У телефона понадобится жако':'Звонок внутри игры'
 })
}
function dial(ctx,n){
 const {g,local:c}=ctx
 c.digits??=[]
 if(n===-1)c.digits.pop()
 else if(n===-2){
  if(c.digits.length===3){ctx.send('dial',c.digits);c.digits=[]}
 }else if(n>=0&&n<=9){
  if(c.digits.length===3)c.digits=[]
  c.digits.push(n)
 }
 for(let i of [0,1,2])data('[data-dial="'+i+'"]',c.digits[i]??'–')
}
function clue(ctx,seal,axis,i,visible){
 const column=axis==='column',letter=column?arrow(i):i+1
 const info=column?'Столбец':'Строка'
 const q=scanLine(seal,ctx.x.shop.ink,axis,i)
 const css=visible&&!q.possible?'error':visible&&q.ok?'now':''
 const title=visible?info+' '+letter+' · '+join(q.count):'Запросить у друга'
 return `<button type="button" title="${title}" aria-label="${title}" class="esStampHint ${column?'column':'row'} ${visible?'visible':'fog'} ${css}" data-do="escape.clue.${axis}.${i}">
  <b>${letter}</b><span>${visible?q.count.join(' '):'?'}</span>
 </button>`
}
function corner(ctx,n){
 return `<div class="esStampCorner">${I('stamp',23)}<span>${n}</span></div>`
}
function field(ctx,seal,rows,cols){
 const {x,g}=ctx,o=x.shop
 const top=corner(ctx,'8 × 8')+lineIds.map(i=>clue(ctx,seal,'column',i,cols)).join('')
 const grid=lineIds.map(j=>{
  const cells=lineIds.map(i=>{
   const index=i+8*j,k=o.ink[index]
   const flash=o.sign?.id!==g.id&&o.sign?.cell===index&&o.sign?.until>g.now()
   return `<button type="button" aria-label="${stampPos(index)}" data-do="escape.paintStamp.${index}" data-ink="${index}" data-v="${k}" class="esPoint ${i===3?'rightThick':''} ${j===3?'bottThick':''} ${flash?'fresh':''}"></button>`
  }).join('')
  return clue(ctx,seal,'row',j,rows)+cells
 }).join('')
 return `<div class="esSealBook">
  <div class="esSealGrid" id="esSealGrid">${top}${grid}</div>
 </div>`
}
function clues(ctx,seal,rows,cols){
 const {x,n}=ctx,o=x.shop
 const all=[...lineIds.map(i=>['row',i]),...lineIds.map(i=>['column',i])]
 const q=all.map(([axis,i])=>{
  const signal=scanLine(seal,o.ink,axis,i)
  return {...signal,axis,i,show:axis==='row'?rows:cols}
 }).sort((a,b)=>Number(b.show)-Number(a.show)||b.certain.length-a.certain.length)
 const invalid=q.find(a=>a.possible===0)
 const next=q.find(a=>a.certain.length>0)
 const mismatch=stampCells.find(k=>o.ink[k]&&o.ink[k]!==seal.grid[k])
 const blank=stampCells.find(i=>seal.grid[i]===1&&o.ink[i]!==1)
 const nudge=mismatch??blank
 const mark=nudge??0
 const line=seal.grid.slice(Math.floor(mark/8)*8,Math.floor(mark/8)*8+8)
 const head=a=>a.axis==='row'?'Строка '+(a.i+1):'Столбец '+arrow(a.i)
 let hint='Все обязательные клетки закрашены. Сверьте марку.'
 if(invalid)hint=head(invalid)+' не вмещает напечатанные группы. Сотрите последние штрихи.'
 else if(next)hint=head(next)+' · '+join(next.count)+'. Переберите возможные сдвиги групп. Есть как минимум одна клетка, которая не меняется.'
 else if(mismatch!=null)hint='По отдельности узор подходит. Пересмотрите пересечения строк и столбцов.'
 return [
  'Цифры задают длины закрашенных серий по порядку. Между соседними сериями обязательна хотя бы одна пустая клетка. Например, «3 4» заполняет всю восьмёрку с одним пропуском.',
  hint,
  nudge==null?'Марка готова! Подтвердите её.':stampPos(mark)+(seal.grid[mark]>0?' должна быть закрашена.':' должна быть пустой.')+' Ряд '+(Math.floor(mark/8)+1)+' · '+line.map(v=>v>0?'■':'·').join(' ')
 ]
}
export function stampPanel(ctx){
 const {x,g,id,n,local:c}=ctx,o=x.shop
 if(!o.address)return introduction(ctx)
 const postal=id==='post',solo=n===1,seal=postmark(x.seed),done=sealCorrect(seal,o.ink)
 const rows=postal||solo,cols=!postal||solo,mode=c.brush??1
 const signed=!!(o.stampReady&(postal?2:1))
 const near=operator(x,n)
 const modes=tabs(tab('tool.1','Чернила','pen-line',mode===1),tab('tool.-1','Крест','x',mode===-1),tab('tool.0','Ластик','eraser',mode===0))
 const control=text('Закрасьте стёршуюся марку. Числа показывают длины групп подряд. Между группами оставляйте хотя бы одну клетку.')+
  (solo?'':status(postal?'У вас строки, у жако столбцы. Нажмите на число, чтобы передать его в чат.':'У вас столбцы. На открытке видны строки. Нажмите на «?», чтобы запросить число.',postal?'mail':'smartphone','ready'))+
  modes+
  text('Тяните мышью для длинной линии. Правая кнопка отмечает пустое место.')+
  (near?'':status(postal?'Подождите жако у телефона.':'Кто-то должен занять место у открытки.','users-round'))+
  row(small('undoInk','rotate-ccw','Отменить свой штрих'),action('approve',signed&&!solo?'Ждём второй штемпель':'Сверить марку','stamp','primary',!near||signed&&!solo))
 return shell(ctx,{
  title:'Проверка на человечность',kicker:postal?'Оборот открытки · штемпель':'Проверка доставки · автосекретарь',
  ico:'stamp',top:tag('Кв. '+room(g),'mail','gold'),
  body:pair(field(ctx,seal,rows,cols),control),stations:orderPosts,key:'postmark',
  hints:clues(ctx,seal,rows,cols),footer:'Можно не отмечать все пустые клетки'
 })
}
export function stampClick(ctx,op,a,b,e){
 const {x,g,local:c}=ctx
 if(op==='sendAddress')ctx.say('У нас квартира '+room(g)+'.')
 if(op==='dial')dial(ctx,+a)
 if(op==='tool'){c.brush=+a;ctx.paint()}
 if(op==='clue'){
  const axis=a==='column'?'column':'row',i=+b
  const name=axis==='column'?'Столбец '+arrow(i):'Строка '+(i+1)
  const known=ctx.n===1||(axis==='column'?ctx.id==='phone':ctx.id==='post')
  if(ctx.n>1)ctx.say(name+(known?' · '+join(postmark(x.seed)[axis][i]):' · какие числа?'))
 }
 if(op==='paintStamp'&&(!e?.detail||!c.strokeAt||performance.now()-c.strokeAt>450)){
  const v=c.brush??1
  ctx.send('ink',[x.shop.ink[+a]===v?0:v,+a])
 }
 if(op==='approve'||op==='undoInk')ctx.send(op)
}
export function stampKey(ctx,key,down){
 const {x,g,id}=ctx
 if(!x.shop.address&&id==='phone'&&ctx.s.addressKnown){
  const v=/^(Digit|Numpad)[0-9]$/.test(key)?+key.at(-1):key==='Backspace'?-1:['Enter','NumpadEnter'].includes(key)?-2:null
  if(v!==null){if(down)dial(ctx,v);return true}
 }
 if(x.shop.address&&['Digit1','Digit2','Digit3'].includes(key)){
  if(down){ctx.local.brush=[1,-1,0][+key.at(-1)-1];ctx.paint()}
  return true
 }
}
function bind(ctx,node){
 const c=ctx.local
 node.dataset.bound='1'
 node.addEventListener('contextmenu',e=>e.preventDefault())
 const paint=button=>{
  if(!button||!c.stroke)return
  const i=Number(button.dataset.ink)
  if(c.stroke.cells.includes(i)||c.stroke.cells.length>=8)return
  c.stroke.cells.push(i);button.dataset.v=c.stroke.value
 }
 node.addEventListener('pointerdown',e=>{
  const btn=e.target.closest('[data-ink]')
  if(!btn||e.button===1)return
  e.preventDefault()
  const v=e.button===2?-1:c.brush??1
  c.stroke={value:+btn.dataset.v===v?0:v,cells:[]}
  node.setPointerCapture(e.pointerId);paint(btn)
 })
 node.addEventListener('pointermove',e=>{
  if(!c.stroke)return
  const btn=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-ink]')
  paint(btn)
 })
 const finish=()=>{
  const trace=c.stroke
  if(!trace)return
  c.stroke=null;c.strokeAt=performance.now()
  ctx.send('ink',[trace.value,...trace.cells])
  if(c.dirty){c.dirty=false;ctx.paint()}
 }
 node.addEventListener('pointerup',finish)
 node.addEventListener('pointercancel',finish)
 node.addEventListener('lostpointercapture',finish)
}
export function stampFrame(ctx){
 const board=$('#esSealGrid')
 if(board&&!board.dataset.bound)bind(ctx,board)
}
