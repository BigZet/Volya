import {I,K,safe,$,action,small,plate,row,pair,tag,text,status,chat,meter,data} from './escapeUI'
import {partsPanel,pressPanel,pressClick,pressKey} from './escapeBlueprint'
import {assembly,stampTime} from './escapeForgeRules.js'
import {forgeView} from './escapeForgeView'
import {clamp} from './shared'
import {sfx} from './sound'

const keys=['KeyW','KeyS','ArrowUp','ArrowDown','KeyD','KeyA','ArrowRight','ArrowLeft']
const visible=(ctx)=>ctx.x.forge?.fixed&&!ctx.s.secret
const percentages=(m,val)=>100*(val-m.min)/(m.max-m.min)
const gauges=(ctx)=>assembly(ctx.x,ctx.n,ctx.g.id)
const who=(ctx,m)=>safe(ctx.g.players.get(m.ownedBy)?.name||'Друг')
function knobs(ctx,r){
 return r.meters.map(m=>{
  const name=m.mine?'У вас':who(ctx,m)
  const lower=m.mine?(m.i===1?K('A')+K('D'):K('S')+K('W')):I('feather',15)
  return `<div class="esHandleMeter ${m.mine?'mine':''}" id="esWork${m.i}" style="--tint:${m.tint}">
  <div><span>${I(m.icon,17)}${m.name}</span><em>${name} ${lower}</em></div>
  <div class="esMeasure"><strong><b id="esMetal${m.i}">${m.value}</b> ${m.units}</strong>
   <span>Цель <b id="esLimit${m.i}">${m.visible?m.target:'?'}</b></span></div>
  <div class="esRuler">
   ${small('bend.'+m.i+'.-1','minus','Меньше','',!m.mine)}
   <div class="esScale" data-meter="${m.i}" aria-label="${m.name}"><i></i><span></span><b></b></div>
   ${small('bend.'+m.i+'.1','plus','Больше','',!m.mine)}
  </div>
 </div>`
 }).join('')
}
function title(ctx,r){
 const f=ctx.x.forge
 if(r.seatNo<0)return 'Вы наблюдаете за мастерами. Можете сменить их по очереди.'
 if(r.waiting)return 'Нужна вторая птица. Позовите её к верстаку на E.'
 if(f.torque){
  if(!r.several)return 'Тяните ключ на '+K(r.dir>0?'D':'A')+'. Когда закусит, поправьте клюв на '+K('W')+K('S')+'.'
  if(r.turn(1))return 'Тяните ручку на '+K(r.dir>0?'D':'A')+'. Пойдёт туго — попросите подтянуть метки.'
  return 'Следуйте за меткой на своей шкале. Если отстанете, гайка заклинит.'
 }
 if(r.several)return 'Вы видите чужую цель. Обменяйтесь числами, затем вместе зажмите пробел.'
 return 'Поставьте обе метки в зелёную зону. Тяните ползунки мышью или пользуйтесь клавишами.'
}
function bench(ctx){
 const {g,x,local:c}=ctx,f=x.forge,r=gauges(ctx)
 c.forgeView??=forgeView(ctx)
 return `<div class="esTunnel esWorkshop">
  <div class="esHandWork"></div>
  <div class="esBenchTop">
   <div class="esCrewPanel esMachineName"><div class="esBrow">${I('wrench',16)} Газовый ара · ОТК</div><b>Гайка ${f.bolt+1} / 3</b></div>
   <div class="esCrewPanel esMemberLook">${action('enamel',c.enamel?'Красный':'Синий','palette','tight')+action('closer',c.workZoom?'Весь ключ':'Крупнее',c.workZoom?'zoom-out':'zoom-in','tight')}</div>
  </div>
  <section class="esSqueeze esCrewPanel">
   <div class="esBrow">${I('cog',16)}${f.torque?'Момент силы':'Посадка на грань'}</div>
   <p>${title(ctx,r)}</p>
   ${knobs(ctx,r)}
   <div class="esPressNote" id="esPressNote"></div>
   ${meter('esGrip',0)}
   ${f.torque?'':action('clamp','Держать '+K('Пробел'),'hand','primary fill',r.seatNo<0)}
   ${r.several&&!f.torque?action('figure','Подсказать метки','send-horizontal','tight'):''}
  </section>
  <div class="esBenchFoot">
   ${r.several?chat(ctx):'<div class="esCrewPanel esToolTag">'+I('nut',17)+'  Проверка № 17  ·  Клюв, вторая передача</div>'}
  </div>
 </div>`
}
function release(c){
 if(c.grip){c.grip(false);delete c.grip}
 delete c.adjust;delete c.repeat;delete c.dragged
}
function dispose(c){
 release(c)
 c.forgeView?.dispose()
 delete c.forgeView;delete c.tests;delete c.socket;delete c.pending
}
function change(ctx,m,value){
 if(!m?.mine)return
 ctx.send('gauge',[m.i,clamp(Math.round(value),m.min,m.max)])
}
function adjust(ctx,k){
 const i=keys.indexOf(k)
 const r=gauges(ctx)
 const m=r.several?r.meters.find(m=>m.mine):r.meters[i<4?0:1]
 if(!m)return
 change(ctx,m,m.value+(i%2?-1:1))
}
function attach(ctx,r){
 const {local:c,x,send,g}=ctx
 const base=$('.esSqueeze')
 if(!base||base.assigned)return
 base.assigned=true
 for(const rail of base.querySelectorAll('[data-meter]')){
  const m=r.meters[+rail.dataset.meter]
  if(!m?.mine)continue
  let held
  const move=(e)=>{
   if(e.pointerId!==held)return
   const rect=rail.getBoundingClientRect()
   c.pending=[m,m.min+(m.max-m.min)*clamp((e.clientX-rect.left)/rect.width,0,1)]
  }
  rail.onpointerdown=e=>{
   held=e.pointerId;rail.setPointerCapture(held);move(e)
  }
  rail.onpointermove=move
  rail.onlostpointercapture=()=>{held=undefined}
 }
 const btn=base.querySelector('[data-do="escape.clamp"]')
 if(btn&&!btn.disabled){
  let active
  btn.onpointerdown=e=>{
   e.preventDefault();btn.setPointerCapture(e.pointerId);active=e.pointerId
   send('squeeze',true)
  }
  btn.onlostpointercapture=()=>{
   if(active!==undefined)send('squeeze',false)
   active=undefined
  }
 }
}
function display(ctx,dt){
 const {g,local:c,x,held}=ctx,f=x.forge,r=gauges(ctx)
 attach(ctx,r)
 if(c.pending&&(!c.lastGauge||g.t-c.lastGauge>.078)){
  change(ctx,...c.pending);c.lastGauge=g.t;delete c.pending
 }
 if(c.repeat){
  if(!held.has(c.repeat.key))delete c.repeat
  else if(g.t>=c.repeat.next){
   adjust(ctx,c.repeat.key);c.repeat.next=g.t+.085
  }
 }
 if(c.grip&&!held.has('Space')){c.grip(false);delete c.grip}
 c.forgeView?.update(ctx,dt)
 const now=g.now(),locked=f.holds.includes(g.id)
 for(const m of r.meters){
  const el=$('#esWork'+m.i)
  if(!el)continue
  data('#esMetal'+m.i,m.value)
  data('#esLimit'+m.i,m.visible?m.target:'?')
  el.style.setProperty('--metal',percentages(m,m.value)+'%')
  el.style.setProperty('--limit',percentages(m,m.target)+'%')
  el.style.setProperty('--band',m.visible?Math.max(1.5,100*(m.eps+.5)/(m.max-m.min))+'%':'0%')
  el.classList.toggle('secret',!m.visible)
  el.classList.toggle('ok',m.ok&&m.visible)
 }
 const pinch=$('[data-do="escape.clamp"]')
 if(pinch){
  pinch.classList.toggle('compress',locked)
  pinch.disabled=!r.ready||r.seatNo<0
 }
 const progress=f.clamped?1-clamp((f.clamped-now)/(f.torque?900:stampTime),0,1):0
 const movement=f.torque?r.complete:f.clamped?progress:0
 const meter=$('#esGrip')
 if(meter)meter.style.width=100*movement+'%'
 let status=''
 if(f.torque){
  const blocked=r.meters.filter(m=>m.i!==1&&!m.ok).map(m=>m.name.toLowerCase())
  status=r.ready?'Готово! Меняем гайку.':blocked.length?'Подтянуть · '+blocked.join(', '):'До упора · '+Math.abs(r.meters[1].target-f.angle)+'°'
 }else if(r.waiting)status='Ждём напарника'
 else status=f.clamped?'Держите…':locked?'Держат '+f.holds.length+' из '+r.count:r.ready?'Совпало. Зажмите пробел.':'Сверьте все шкалы'
 data('#esPressNote',status)
}
export const workshop={
 verb(ctx,id){if(id==='bench'&&!ctx.s.secret)return ctx.s.parts.length===3?'Собрать ключ':'Изучить чертёж'},
 panel(ctx){
  if(ctx.dialog!=='escapeBench')return
  if(ctx.s.parts.length<3)return partsPanel(ctx)
  if(!ctx.x.forge.fixed)return pressPanel(ctx)
  if(!ctx.s.secret)return bench(ctx)
 },
 click(ctx,op,a,b){
  if(!ctx.x.forge.fixed)return pressClick(ctx,op,a)
  const {local:c,paint,say}=ctx,r=gauges(ctx)
  if(op==='bend'){
   const m=r.meters[+a];if(m)change(ctx,m,m.value+(+b))
  }
  if(op==='figure')say(r.meters.filter(m=>m.visible).map(m=>m.name+' · '+m.target+' '+m.units).join(', '))
  if(op==='enamel'){c.enamel=c.enamel?0:1;paint()}
  if(op==='closer'){c.workZoom=!c.workZoom;paint()}
 },
 key(ctx,k,down,e){
  const f=ctx.x.forge
  if(ctx.s.parts.length!==3)return
  if(!f.fixed)return pressKey(ctx,k,down)
  const {g,local:c,send}=ctx
  if(k==='KeyZ'){
   if(down){c.workZoom=!c.workZoom;ctx.paint()}
   return true
  }
  if(k==='Space'){
   if(f.torque)return true
   if(down){
    send('squeeze',true)
    c.grip=v=>send('squeeze',v)
   }
   if(e.type==='keyup'&&c.grip){c.grip(false);delete c.grip}
   return true
  }
  if(keys.includes(k)){
   if(down){
    adjust(ctx,k)
    c.repeat={key:k,next:g.t+.28}
   }
   return true
  }
 },
 view(ctx){if(visible(ctx))return ctx.local.forgeView},
 frame(ctx,dt){if(visible(ctx))display(ctx,dt)},
 state(ctx,prev){
  const {local:c,x}=ctx,f=x.forge,before=prev.escape?.forge
  if(!f?.fixed||!before?.fixed)return
  if(f.bolt!==before.bolt||f.torque!==before.torque){
   release(c);delete c.pending;sfx('peck',0,.72);return
  }
  if(JSON.stringify(x.stations)===JSON.stringify(prev.escape.stations))return true
  release(c)
 },
 dismiss(ctx){dispose(ctx.local)},
 clear(g,c){dispose(c)}
}
