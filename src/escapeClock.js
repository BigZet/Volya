import {readDial,selectDial,tickDial} from './escapeDial'
import {sight,sightSplit} from './escapeChart'
import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,track,shell,postNames,step,data} from './escapeUI'
import {posts,stationName,series,dialName,digit,clockText,clockOf,clockSteps,jobs,cluesFor,match,plural} from './escapeRules.js'

const knobs=['А','Б','В']
const units=['Часы','Минуты','Секунды']
function face(hands,angles){
 const ticks=series(60).map(i=>{
  const long=i%5===0
  return `<path d="M0 −151v${long?15:7}" transform="rotate(${i*6})" stroke="#38281d" stroke-width="${long?3.5:1.5}"/>`.replace('−','-')
 }).join('')
 const numbers=series(12).map(i=>{
  const q=i*Math.PI/6
  return `<text x="${Math.sin(q)*115}" y="${-Math.cos(q)*115+11}">${i||12}</text>`
 }).join('')
 const arrows=[
  '<path d="M0 29C-10 25-8 14-5 8L-6-42Q-14-55 0-90Q14-55 6-42L5 8C8 14 10 25 0 29" fill="#263331"/><circle cy="-55" r="4.4" fill="#edd59e"/>',
  '<path d="M-4 19L-3-83L-7-92L0-129L7-92L3-83L4 19Z" fill="#29688d"/><path d="M0-110V14" stroke="#99d0cf" stroke-width="1"/>',
  '<path d="M0 37V-143" stroke="#ad2921" stroke-width="2.8"/><circle cy="25" r="8" fill="none" stroke="#ad2921" stroke-width="3.5"/>'
 ].map((g,i)=>`<g transform="rotate(${angles?angles[i]:hands[i]*30})">${g}</g>`).join('')
 return `<div class="esClock">
 <div class="esFeet"></div><div class="esBells"></div>
 <div class="esFace">
 <svg viewBox="-160 -160 320 320" role="img" aria-label="${clockText(hands)}">
  <circle r="154" stroke="#625239" stroke-width="1.6" fill="none"/>
  <g>${ticks}</g><g class="esDigits" fill="#30261e">${numbers}</g>
  <g class="esDialPrint"><text y="-64">ПЕТРОДВОРЕЦ</text><text y="64">17 КАМНЕЙ</text></g>
  <g class="esNeedles">${arrows}</g>
  <circle r="11" fill="#6f4928"/><circle r="8" fill="#e5b468"/><circle r="4" fill="#43362e"/>
 </svg></div></div>`
}
function shaft(ctx,k,station,dial){
 const {id}=ctx
 const owner=id===station,name=postNames(ctx,station)
 const print=['Час +1, мин +5','Мин +5, сек +5','Час +1, сек −10'][k]
 const selected=dial.choice===k
 const knob=`<${owner?'button type="button" aria-pressed="'+selected+'" data-do="escape.dial.'+k+'" title="Выбрать вал '+knobs[k]+' · '+(k+1)+'"':'i'} class="esRotor" style="--gear:${dial.current[3+k]}deg">${knobs[k]}</${owner?'button':'i'}>`
 return `<div class="esShaft ${owner?'mine':''} ${selected?'selected':''}" data-es-rotor="${k}">
 ${knob}<span><b>${print}</b><small>${stationName[station]}${name?' · '+name:''}</small></span>
 ${owner?small('turn.'+k+'.-1','minus','Назад · '+knobs[k],'round')+small('turn.'+k+'.1','plus','Вперёд · '+knobs[k],'round'):tag(name?'На связи':'Свободно',name?'radio':'map-pin',name?'on':'')}
 </div>`
}
function levels(deltas){
 const moves=deltas.map((n,i)=>knobs[i]+(n===0?' готов':(n>0?' +':' ')+n)).join(', ')
 return [
  'Кнопка «+» действует сразу на две стрелки. «−» поворачивает их в обратную сторону. Подпись у каждого вала показывает, что изменится.',
  'Сначала выставьте час валом А, затем минуты валом Б. Чтобы после этого изменить только секунды, поверните А на «+», Б на «−» и В на «−». Получится пять секунд вперёд.',
  'Можно двигаться и назад. Считайте по меткам, между соседними цифрами на циферблате пять секунд или пять минут.',
  'Остаток от текущего положения по валам. '+moves+'. Обновляется после каждого хода.'
 ]
}
export function clockPanel(ctx){
 const {x,n,id}=ctx
 const {target}=clockOf(x.seed),ready=match(x.hands,target),assigned=jobs(x,n)
 const deltas=clockSteps(x.hands,target)
 const clues=cluesFor(x,n,id)
 const active=assigned.includes(id)
 const present=assigned.every(k=>!!postNames(ctx,k)),wound=x.wound.includes(id)
 const dial=readDial(ctx)
 const faceBody=face(x.hands,dial.current)+`<div class="esDialValues">${x.hands.map((v,i)=>`<span class="${(ready||clues.includes(i))&&v===target[i]?'on':''}"><b>${digit(i,v)}</b>${['ч','мин','с'][i]}</span>`).join('')}</div>`
 const count=clues.length
 const copy=clues.map(i=>units[i]+' · '+digit(i,target[i])).join(', ')
 const message=!active?'Сигнал принят. В спальне у кровати спрятан главный вал. Подлетите к будильнику и нажмите E.':ready?(wound?'Ручка на взводе. Ждите друзей.':'Стрелки совпали. '+(n>1?'Нажмите «Завести» на каждом посту за 14 секунд.':'Осталось завести механизм.')):
 n===1?'Один шаг двигает две стрелки. Выставьте время на циферблате.':'Передайте свою часть сигнала друзьям. Каждый вал двигает две стрелки.'
 const readout=`<div class="esTargetTime"><span class="esSub">Сигнал</span><div>${[0,1,2].map(i=>`<b class="${clues.includes(i)?'':'covered'}">${clues.includes(i)?digit(i,target[i]):'··'}</b>`).join('<i>:</i>')}</div>
 ${n>1&&count?small('telltime','send-horizontal','Отправить в чат · '+copy,'flat'):tag('ч / м / с','clock-3')}</div>`
 const levers='<section class="esMechanism">'+assigned.map((station,i)=>shaft(ctx,i,station,dial)).join('')+'</section>'
 const button=ready&&active?action('wind',wound?'Часы на взводе':'Завести','alarm-clock','primary',wound||!present):
 !active?track('В спальню к часам',['escapeClock'],'alarm-clock'):''
 const move=active&&assigned.filter(s=>s===id).length>1?'1–3 · выбрать вал. ':''
 const handling=active?'<div class="esDialHelp">'+move+'Тяните циферблат или нажимайте ← →</div>':''
 const time=`<div class="esWind">${tag(x.wind?'14 с':stationName[id],x.wind?'timer':'radio','on')}</div>`
 return shell(ctx,{
  title:'Тайник в будильнике',kicker:'Общая частота · № 17',ico:'watch',top:time,
  body:pair(faceBody+handling,readout+status(message,!active?'alarm-clock':ready?'check':'cog',ready?'ready':'')+(active?levers+button:button+levers),'esClockLayout'),
  key:'clock',hints:levels(deltas),footer:tag('Все валы доступны у часов','cog')
 })
}
export function clockClick(ctx,op,a,b){
 if(op==='telltime'){
  const {x,n,id}=ctx,t=clockOf(x.seed).target
  ctx.say('Сигнал. '+cluesFor(x,n,id).map(i=>units[i]+' · '+digit(i,t[i])).join('. ')+'.')
 }
 if(op==='dial')selectDial(ctx,+a)
 if(op==='turn'&&selectDial(ctx,+a))ctx.send('turn',[+a,+b])
 if(op==='wind')ctx.send('wind')
}
export function clockFrame(ctx){
 tickDial(ctx)
 if(!ctx.x.wind)return
 const el=$('.esWind .esTag'),value=Math.max(0,Math.ceil((ctx.x.wind-ctx.g.now())/1000))+' с'
 if(el&&el.lastChild?.nodeType===3&&el.lastChild.textContent!==value)el.lastChild.textContent=value
}
export function waiting(ctx){
 const {x}=ctx
 return shell(ctx,{
  title:'Будильник с секретом',kicker:'Спальня · Петродворец',ico:'alarm-clock',
  body:pair(face(x.hands),sightSplit(ctx)?sight(ctx):plate(text('Латунная крышка застряла. Под ключом едва видна царапина в форме пера.'), 'sun')+
    step('Огоньки над каналом','Посмотрите в подзорную трубу на лоджии.','telescope',x.count===3)+
    step('Карта на компьютере','Положите три отметки на карту в кабинете.','monitor',x.decoded)+
    (x.count===3?track('К компьютеру',['escapePC'],'monitor'):track('К подзорной трубе',['escapeScope'],'telescope'))),
  footer:tag('Часы ждут радиосигнала','radio')
 })
}
export function letter(ctx){
 const {x,s}=ctx
 return shell(ctx,{
  title:'Записка Бруно',kicker:'Тайник № 17 · план побега',ico:'mail-open',
  body:pair(
   `<article class="esLetter"><header><span>Смотрительская<br>у маяка</span><strong>17</strong></header>
   <h3>Стая,</h3>
   <p>я подслушал, как они делили нас по новым домам. Меня — на Васильевский. А как же вы?</p>
   <p>Первая — Почта, над каналом. Посылка на имя Бруно. Кольцо № 17.</p>
   <footer>Держитесь вместе.<br><b>Бруно</b></footer></article>`,
   text('Зацепка ведёт на городскую почту. Выберите любой выход. До вылета можно проверить и другие.')+
   action('route.balcony','Балкон · собрать привод','wind','route')+
   action('route.shaft','Вентиляция · найти обход','fan','route')+
   action('route.courier','Курьер · позвонить от имени хозяина','shopping-bag','route')+
   (x.triple?action('souvenir','Билет № 17 · сохранить копию','book-image','primary'):status('Всё найденное сохранится. Менять птицу можно на B.','feather'))
  ),
  stations:[],footer:tag('Три пути · один адрес','route')
 })
}
