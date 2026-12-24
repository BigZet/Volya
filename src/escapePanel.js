import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,helpLevel,data,meter,postNames,step} from './escapeUI'
import {network,inspect,rot,addr,canSolder,watts,startJack,endJack} from './escapeWindowRules.js'
import {activeAt} from './escapeRules.js'
import {sfx} from './sound'

const contacts=['M26 26V0','M26 26H52','M26 26V52','M26 26H0']
const ends=[[26,3],[49,26],[26,49],[3,26]]
const ports=(value,pieces=contacts)=>pieces.map((v,i)=>(value&(1<<i))?v:'').join('')
const dots=ends.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.72"/>`)
function board(ctx,evaluation){
 const {s,x,g,id,n,local:c}=ctx,b=x.bal,config=network(x.seed)
 const help=helpLevel(ctx,'network')
 const {lit,leaks}=evaluation
 const show=i=>n===1||help>1||canSolder(x,n,id,i)||!activeAt(x,id==='panel'?'escapePC':'panel')
 const first=watts.find(i=>canSolder(x,n,id,i)&&b.grid[i]!==config.target[i])
 const tile=i=>{
  const copper=config.copper[i],val=b.grid[i],metal=copper?'Медь':'Сталь'
  const mine=canSolder(x,n,id,i),on=lit.has(i),path=ports(val)
  const ping=b.wirePing?.cell===i&&b.wirePing?.until>g.now()
  const position=addr(i),location=i===startJack?'Вход':i===endJack?'Выход':position
  const hint=help>=3&&first===i
  const title=position+' · '+metal+(mine?' · повернуть':' · позвать друга')
  const css=['esConnector',copper?'copper':'steel',mine?'own':'other',on?'live':'',ping?'ping':'',hint?'guide':''].join(' ')
  const cable=`<svg viewBox="0 0 52 52" fill="none" stroke-linejoin="round" stroke-linecap="butt">
   <path d="${path}" stroke="#001115" stroke-width="12.5"/>
   <path d="${path}" stroke="currentColor" stroke-width="7"/>
   <path d="${path}" stroke="#fffce0" stroke-width="1.45" opacity=".57"/>
   <circle cx="26" cy="26" r="9" stroke="#081616" stroke-width="2.6" fill="currentColor"/>
   <circle cx="26" cy="26" r="5.5" fill="#24332f" stroke="#25352e" stroke-width="1"/>
   <path d="M23 29L29 23" stroke="currentColor" stroke-width="2.2"/>
   <g fill="#ff8065" stroke="#361817" stroke-width=".7">${ports(leaks[i],dots)}</g>
   ${hint&&help>=4?`<path d="${ports(config.target[i])}" stroke="#82ffc8" stroke-width="4.4" stroke-dasharray="4 3"/>`:''}
  </svg>`
  return `<button data-do="escape.solder.${i}" type="button" class="${css}" title="${title}" aria-label="${title}">
    ${show(i)?cable:'<i>'+I('radio-receiver',20)+'</i>'}
    <span>${position}</span>
    ${!show(i)?'<b></b>':''}
    ${ping?'<em>'+I('target',20)+'</em>':''}
   </button>`
 }
 return `<div class="esRelay">
  <div class="esRelayCap"><span>ПРИВОД &nbsp; ОК-5</span><b>${I('zap',15)} 12 В</b></div>
  <div class="esRelayShell"><i class="esInlet">${I('plug-zap',15)}</i><div class="esRelayGrid">${watts.map(tile).join('')}</div><i class="esOutlet ${evaluation.powered?'on':''}">${I('lightbulb',15)}</i></div>
  <div class="esRelayBase"><b><span></span>Медные</b><p>25 контактов</p><b><span></span>Стальные</b></div>
 </div>`
}
function hints(ctx,e){
 const grid=ctx.x.bal.grid,targ=network(ctx.x.seed).target
 let i=watts.find(i=>canSolder(ctx.x,ctx.n,ctx.id,i)&&grid[i]!==targ[i])
 let guidance='Ваша часть в порядке. Подскажите другу, где разрыв.'
 if(i!==undefined){
  const steps=rot(grid[i])===targ[i]?1:rot(grid[i],2)===targ[i]?2:3
  guidance='Поверните '+addr(i)+' '+(steps===1?'один раз':steps===2?'дважды':'трижды')+' по часовой стрелке. Следующий контакт загорится автоматически.'
 }
 return [
  'Начните с краёв и углов. Никакой провод не должен упираться в стенку. Исключения — вход слева на А3 и лампа на Д3.',
  'Если есть Т-образные разъёмы у края, направьте три конца внутрь. Включён осмотр соседней платы. Теперь видны обе половины.',
  'Пунктиром отмечен один проблемный контакт на вашей стороне. Вращайте его, пока отметка не перескочит.',
  guidance
 ]
}
export function panelBoard(ctx){
 const {s,x,n,id,local:c}=ctx,pc=id==='escapePC',b=x.bal
 if(s.power||b.bolts)return shell(ctx,{
  title:'Контакты сомкнуты',ico:'zap',kicker:'Привод балконного окна',
  body:plate(step('Цепь готова','Теперь можно поднять раму у окна.','plug-zap',true)+
   (s.handle||b.bolts?track('Подлететь к раме',['window'],'wind'):track('Найти ручку',['remote','handle'],'key-round'))),
  stations:['panel','escapePC']
 })
 if(!b.grid)return
 const summary=inspect(b.grid),observer=pc&&n===1
 const partner=pc?'panel':'escapePC',who=postNames(ctx,partner)
 const start=n===1?'Поверните медные и стальные разъёмы.':pc?'Вам доступны стальные разъёмы.':'Вы поворачиваете медные разъёмы.'
 const link=n>1?status(who?who+(pc?' у щитка.':' за компьютером.')+' Нажмите на чужую ячейку, чтобы отметить её.':pc?'С медной частью поможет друг у окна.':'Для стальной части нужен друг у компьютера в кабинете.',who?'radio':'users-round',who?'ready':''):''
 const reversed=c.reverseWire
 const info=text('Подайте ток от входа слева к лампе справа. Должны загореться <b>все 25 контактов</b>. Незамкнутых концов не оставляйте.')+
  plate(`<div class="esPowerInfo"><b>${summary.lit.size}/25</b> под током <span>${I('plug',15)} ${summary.mismatch} обрывов</span></div>`+meter('esPowerBar',summary.lit.size*4)+
  text(start+' Зелёным светится включённая линия. Красная точка показывает разрыв.'),'deep')+
  (observer?track('К щитку у окна',['panel'],'zap'):row(action('spin',reversed?'Против часовой':'По часовой',reversed?'rotate-ccw':'rotate-cw','fill'),n>1?action('point',c.pingWire?'Режим метки':'Отметить',c.pingWire?'target':'map-pin',c.pingWire?'primary':'fill'):''))+
  link
 return shell(ctx,{
  title:pc?'Пульт инженера':'Щиток привода',kicker:'Балкон · двойная цепь',ico:'circuit-board',top:tag(n===1?'Все разъёмы':pc?'Сталь':'Медь','cog','gold'),
  body:pair(board(ctx,summary),info),key:'network',hints:hints(ctx,summary),stations:['panel','escapePC'],footer:'А3 — вход питания · Д3 — лампа'
 })
}
export function panelClick(ctx,op,a){
 const {local:c,id,x,n,send,paint}=ctx
 if(op==='spin'){c.reverseWire=!c.reverseWire;paint()}
 if(op==='point'){c.pingWire=!c.pingWire;paint()}
 if(op==='solder'){
  const i=Number(a),mark=c.pingWire||!canSolder(x,n,id,i)
  if(mark){send('pingWire',[i,1]);c.pingWire=false;return}
  send('twist',[i,c.reverseWire?-1:1])
  sfx('peck',0,.38)
 }
}
export function panelFrame(ctx){
 const {x,g}=ctx
 if(x.bal?.wirePing&&x.bal.wirePing.until<g.now()){
  let pin=$('.esConnector.ping')
  if(pin){pin.classList.remove('ping');pin.querySelector('em')?.remove()}
 }
}
