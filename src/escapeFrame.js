import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,helpLevel,data,meter,postNames,step} from './escapeUI'
import {face} from './ui'
import {roller,pull,gripRadius,framePeople,channelOpen} from './escapeWindowRules.js'
import {activeAt} from './escapeRules.js'
import {clamp} from './shared'
import {sfx} from './sound'

function closeEnough(ctx){
 const {g,x,n}=ctx,here=framePeople(x)
 return here.filter(id=>g.players.get(id)?.bird===0).length>=2
}
function ready(ctx){
 return channelOpen(ctx.s,ctx.n)||closeEnough(ctx)
}
function mechanism(ctx){
 const {local:c,x,g,n}=ctx,people=c.lift?.actors||framePeople(x).slice(0,2)
 const stage=x.bal.stages
 const slider=i=>{
  const id=people[i],me=id===g.id,p=g.players.get(id)
  return `<section class="esWinch ${me?'mine':''}">
  <div class="esSpring" id="esWinch${i}"><div class="esCord"></div><div class="esZone" style="height:${gripRadius[stage]*100*2}%;bottom:${100*(roller(0,stage,i)-gripRadius[stage])}%"></div><div class="esPinch" style="bottom:${100*(c.lift?.cursors[i]??.5)}%"><b></b></div></div>
  <div class="esWinchWho">${p?face(p.bird,'',p.skin):I('cog',21)}<span>${me?'Вы':p?safe(p.name):n>1?'Друг':'Привод'}</span></div></section>`
 }
 const locks=[0,1,2].map(k=>`<span class="${k<stage?'on':''}">${I(k<stage?'lock-keyhole-open':'lock-keyhole',15)}${k+1}</span>`).join('')
 return `<div class="esMachine">
 <div class="esWindowTop"><span>СТВОРКА</span><strong>МБ-17</strong></div>
 <div class="esPulleys">${slider(0)}
 <div class="esGauge"><div class="esLocks">${locks}</div>
  <div class="esGear" id="esLiftWheel"><div><span id="esLiftPct">0%</span></div></div>
  <div id="esLiftState">Ожидание</div>
 </div>${slider(1)}</div>
 <div class="esMachineEdge"></div>
 </div>`
}
export function framePanel(ctx){
 const {g,s,x,local:c,n}=ctx
 const here=framePeople(x),inUse=c.lift,actors=inUse?.actors??here.slice(0,2)
 const slot=actors.indexOf(g.id),crew=here.length>=Math.min(n,2),gear=ready(ctx)
 const waiting=n>1&&!crew
 const control=`<div class="esHold" id="esStrength" tabindex="0" role="button" aria-label="Тянуть свой трос">${I('arrow-up',19)}Тянуть трос ${K('Пробел')}</div>`
 const need=(!s.handle?step('Нет ручки','Отвлеките кота, затем берите ручку на столе или подденьте раму как ара.','key-round'):'')+
  (!s.power?step('Нет питания','Соберите электрическую цепь у щитка. Второй пульт на компьютере.','zap'):'')
 const controls=inUse?control:action('startLift','Начать подъём','play','primary',!crew)
 const left=gear?text('Держите оба ползунка в зелёной зоне. Когда они внутри, фиксатор начинает поддаваться.')+
   (slot<0?status('Оба троса заняты. Кто-то должен передать вам управление.','users-round'):
   status(n===1?'Справа работает привод. Вы управляете левым тросом.':slot===0?'Ваш трос слева.':'Ваш трос справа.','cog','ready')+
   (waiting?status('Нужна вторая птица у рамы. Попросите друга открыть окно на E.','users-round'):'')+
   text('Зажмите <b>пробел</b> для подъёма, отпустите для спуска. Короткие нажатия помогают удерживать высоту.')+
   controls):need+
   status('Два ара могут поднять раму даже без питания и ручки. Обоим нужно встать у окна.','wind')+
   (s.handle?track('К щитку',['panel'],'zap'):track('К пульту телевизора',['remote'],'tv'))
 return shell(ctx,{
  title:'Подъём рамы',kicker:'Балкон · @',ico:'wind',
  top:tag(x.bal.stages+'/3','lock-keyhole-open','gold'),body:pair(mechanism(ctx),left),
  stations:['window'],key:'frame',
  hints:[
   'Смотрите на свой ползунок. Пружина тянет его вниз, а долгий взмах уводит вверх. Держите пробел и отпускайте заранее.',
   'Сначала войдите в зелёный коридор. Часто нажимайте и отпускайте пробел внутри него. Второй трос в одиночку натягивается сам.',
   'Включена мягкая пружина. Вблизи цели у троса появляется дополнительное трение. Подруливайте короткими нажатиями.'
  ],footer:'Три фиксатора · по одному за раз'
 }).replace('Балкон · @','Балкон · '+(closeEnough(ctx)?'две сильные птицы':'лебёдка'))
}
function bind(ctx,btn){
 const c=ctx.local
 btn.dataset.ready='1'
 btn.addEventListener('pointerdown',e=>{
  e.preventDefault();btn.setPointerCapture(e.pointerId);c.tug=true
 })
 const release=()=>{c.tug=false}
 btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',release)
}
export function frameClick(ctx,op){
 if(op==='startLift')ctx.send('startLift')
}
export function frameKey(ctx,code,down){
 if(code==='Space'&&down&&!ctx.local.lift)ctx.send('startLift')
 return code==='Space'
}
export function frameStep(ctx,dt){
 const {g,x,local:c,held}=ctx
 const progress=c.lift,level=x.bal.stages
 if(level>=3)return
 const btn=$('#esStrength')
 if(btn&&!btn.dataset.ready)bind(ctx,btn)
 const down=Number(c.tug||held.has('Space'))
 if(progress){
  if(helpLevel(ctx,'frame')>=3&&!c.magnet){c.magnet=true;ctx.send('ease')}
  if(down!==c.gripPressed||g.t-(c.gripSent||0)>.19){
   ctx.send('grip',down);c.gripPressed=down;c.gripSent=g.t
  }
  btn?.classList.toggle('down',!!down)
 }
 const left=progress?g.now()-progress.since:0
 for(let i=0;i<2;i++){
  const elem=$('#esWinch'+i)
  if(!elem)continue
  const goal=roller(Math.max(0,left),level,i)
  elem.querySelector('.esZone').style.bottom=100*(goal-gripRadius[level])+'%'
  elem.querySelector('.esPinch').style.bottom=(progress?.cursors[i]??.5)*100+'%'
  elem.classList.toggle('correct',!!progress?.good[i])
 }
 if(progress){
  const pct=Math.floor(progress.sum*100)
  data('#esLiftPct',left<0?Math.ceil(-left/1000):pct+'%')
  const wheel=$('#esLiftWheel')
  if(wheel)wheel.style.setProperty('--arc',pct+'%')
  const both=progress.good.every(Boolean)
  data('#esLiftState',left<0?'На старт':both?'Держите!':'Натяните трос')
 }
}
