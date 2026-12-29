import {I,K,face,prefs} from './ui'
import {birds} from './shared'
import {rooms,roomCameras,roomRates,rateLabels,startLabel,nextStart} from './flightLabRooms'
import {labWeather} from './flightLabAir'
import {decimal,degrees} from './flightLabViz'
import {pilotKeys,labHz} from './flightLabMotion'
import {sfx} from './sound'

const {min,max,abs,hypot}=Math
const click=(id,icon,label,body='',cls='')=>'<button class="lrButton '+cls+'" type="button" aria-label="'+label+'" title="'+label+'" data-do="fl:'+id+'">'+(icon?I(icon,17):'')+body+'</button>'
const span=s=>'<span>'+s+'</span>'
const stamp=(node,value)=>{if(node.innerHTML!==value&&node.cache!==value){node.cache=value;node.innerHTML=value}}
const insert=(node,text)=>{if(node.textContent!==text)node.textContent=text}
const set=(el,state)=>{el.classList.toggle('picked',!!state);el.setAttribute('aria-pressed',String(!!state))}
export const roomShortcut=()=>click('room:1','grid-3x3','Тестовые комнаты',span('Комнаты'),'lrOpen')
export function wingInspector(){
 return '<div class="lrWings"><div class="lrColumn"><div>Крылья</div><span>Подъём</span><span>Сопротивление</span><span>Сдвиг фазы</span></div>'+
  ['Левое','Правое'].map((name,i)=>'<div class="lrColumn lrWing" data-side="'+i+'"><div>'+name+'</div>'+
  ['load','drag','lag'].map(kind=>'<span class="lrMeasure lr'+kind+'"><i></i><b>—</b></span>').join('')+'</div>').join('')+'</div>'
}
export function updateWings(root,d){
 for(let k=0;k<2;k++){
  const side=k?'right':'left'
  const node=root.children[k+1]
  const vals=[d[side+'Load'],d[side+'Drag'],d[side+'Lag']]
  for(let n=0;n<3;n++){
   const a=node.children[n+1],q=vals[n],ready=Number.isFinite(q)
   const size=ready?max(-1,min(1,q/[2.2,1,.21][n])):0
   const meter=a.firstChild
   meter.style.transform='scaleX('+size.toFixed(3)+')'
   insert(a.lastChild,ready?n===2?degrees(q):decimal(q,2):'—')
  }
 }
}
function controls(){
 const trigger=(key,label)=>'<button data-hold="'+key+'" class="lrButton" type="button">'+label+'</button>'
 return '<div class="lrTouch"><div>'+trigger('KeyW','↑')+trigger('KeyA','←')+trigger('KeyS','↓')+trigger('KeyD','→')+'</div><div>'+
  trigger('KeyX','Вниз')+trigger('Space','Взмах')+trigger('KeyZ','Сесть')+'</div></div>'
}
export function roomPanel(){
 const choose=rooms.slice(1).map(d=>click('room:'+d.id,d.icon,d.label,span(d.name))).join('')
 const rates=roomRates.map((rate,i)=>click('rate:'+rate,null,
   ['Обычная скорость','Медленнее в 2 раза','Медленнее в 4 раза','Медленнее в 8 раз'][i]+' · T',
   rateLabels[i],'lrRate')).join('')
 return '<div class="lrSurface" hidden>'+
  '<div class="lrField" tabindex="-1"></div>'+
  '<div class="lrTop">'+click('desk','arrow-left','Вернуться к разбору движения',span('Разбор'),'lrBack')+
   '<div class="lrRooms lrGlass">'+choose+'</div><div class="lrFaces lrGlass"></div></div>'+
  '<div class="lrCaption lrGlass"></div>'+
  '<div class="lrTempo"><div class="lrPace lrGlass" role="group" aria-label="Скорость полёта">'+
    '<kbd>T</kbd>'+rates+'<i></i>'+
    click('holdRoom','pause','Пауза · K')+click('stepRoom','chevron-right','На кадр вперёд · точка')+
   '</div><div class="lrClock lrGlass" hidden></div></div>'+
  '<div class="lrInfo lrGlass" hidden>'+wingInspector()+
   '<div class="lrForce"></div><div class="lrWind"></div></div>'+
  '<div class="lrAim"></div><div class="lrTarget" hidden></div>'+
  '<div class="lrSteps lrGlass"></div>'+
  '<div class="lrPads">'+controls()+
   '<div class="lrBottom"><div class="lrReadout lrGlass">'+['Скорость','Высота','Взмахи'].map(name=>'<div><small>'+name+'</small><b></b></div>').join('')+'</div>'+
   '<div class="lrTools"><div class="lrDrive lrGlass">'+click('camera','eye','Сменить ракурс · V',span('Камера'))+
    click('resetRoom','rotate-ccw','Сбросить положение · R',span('Сброс'))+
    click('weather','wind','Задать ветер · B',span('Ветер'))+'</div><div class="lrReview lrGlass">'+
    click('inspect','activity','Нагрузка левого и правого крыла · Tab',span('Замеры'))+
    click('seal','circle-pause','Завершить запись · P',span('Разобрать'),'lrSeal')+'</div></div>'+
   '<div class="lrOptions lrGlass">'+click('swap','map-pin','Сменить точку старта · Shift + R')+
    click('linkRoom','copy','Скопировать ссылку')+click('sound','volume-x','Звуки полёта · N')+
    click('bare','eye-off','Скрыть интерфейс и следы · H')+click('help','circle-help','Управление · /')+'</div></div></div>'+
  '</div>'
}
export function roomHelp(){
 const tips=[
 ['WASD','Движение и боковые шаги. Shift — разгон, S в полёте — торможение.'],
 ['Мышь','Потяните по экрану или нажмите в центре для захвата мыши. Правая кнопка — осмотреться, колесо — отдалить.'],
 ['← ↑ ↓ →','Повороты и наклон без мыши.'],
 ['Пробел','Взмах. Удерживайте для серии в автоматическом режиме игры.'],
 ['X · Z','Прыжок с пола или пикирование. На подлёте к жёрдочке удерживайте Z.'],
 ['1–5 · V','Пять камер. От первого лица, со спины, спереди, сбоку и сверху.'],
 ['R','Сбросить полёт. Shift + R меняет точку старта. Низкий проход начинается в 12,5 см над полом по первой команде.'],
 ['T','Замедлить полёт в 2, 4 и 8 раз, затем вернуть обычную скорость. Shift + T меняет скорость в обратную сторону.'],
 ['K · .','Пауза и шаг на один кадр. Удерживайте направление и нажмите пробел, чтобы проверить взмах по кадрам. K продолжит полёт.'],
 ['B · Tab','Настроить ветер, открыть раздельные замеры крыльев.'],
 ['C · F · J','Почистить перья, подать голос, клюнуть.'],
 ['H · N','Скрыть весь интерфейс и видимые потоки. Выключить звук движений.'],
 ['P','Завершить запись и рассмотреть последние 15 секунд полёта. В каждой секунде записи 60 кадров при любой скорости.'],
 ['Esc','Освободить мышь или вернуться к разбору движения.']
 ]
 return '<div class="flHelpCard"><header><h2>Пробный полёт</h2>'+click('help','x','Закрыть подсказку')+'</header>'+
 '<p>Здесь действуют те же правила движения и усталости, что в игре. Можно выбрать любую птицу. Запись хранится в этой вкладке до следующего старта.</p>'+
 '<section>'+tips.map(([key,note])=>'<p>'+K(key)+'<span>'+note+'</span></p>').join('')+'</section>'+
 '<p>В режиме замеров подъём и сопротивление показаны как коэффициенты модели полёта, сдвиг фазы — в градусах. Стрелка ветра указывает направление сноса. Цветные следы за кончиками крыльев показывают, как поток уносит воздух после взмаха.</p></div>'
}
const touch=()=>matchMedia('(pointer:coarse)').matches
const dry=v=>!Number.isFinite(v)||abs(v)<.05?'0':decimal(v)
const axis=(n,a,b)=>abs(n)>=.05?(n>0?a:b)+' '+dry(abs(n)):''
export class RoomDeck{
 constructor(deck){
  const m=this.m=deck.m
  this.deck=deck
  const root=this.root=deck.dock.querySelector('.lrSurface')
  for(const name of ['Field','Faces','Rooms','Caption','Steps','Readout','Info','Target','Force','Wind','Wings','Aim','Touch','Clock','Pace']){
   this[name]=root.querySelector('.lr'+name)
  }
  const pad=this.Field,opts={signal:m.listeners.signal}
  for(const button of root.querySelectorAll('[data-hold]')){
   button.addEventListener('pointerdown',e=>{
    e.preventDefault();button.setPointerCapture(e.pointerId)
    m.engage(button.dataset.hold,true);set(button,true)
   })
   button.addEventListener('lostpointercapture',()=>{m.engage(button.dataset.hold,false);set(button,false)})
   button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()})
  }
  pad.addEventListener('wheel',e=>{
   if(!m.inside)return
   e.preventDefault()
   m.roomZoom=max(56,min(186,m.roomZoom*Math.exp(.00136*e.deltaY)));m.dirty=true
  },{passive:false})
  pad.addEventListener('pointerdown',e=>{
   if(!m.inside||m.help||m.windPanel)return
   const flight=m.stage.tape?.pilot?.flight
   if(!flight)return
   e.preventDefault()
   if(e.button===2&&m.viewMode>0)flight.freeAim=true
   if(this.locked){
    if(e.button===0)this.act('peck')
    return
   }
   this.tap={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),drag:false}
   pad.setPointerCapture(e.pointerId)
  })
  pad.addEventListener('pointermove',e=>{
   if(!this.tap||this.locked||this.tap.id!==e.pointerId)return
   const x=e.clientX-this.tap.x,y=e.clientY-this.tap.y
   if(!this.tap.drag&&hypot(x,y)<2)return
   this.tap.drag=true
   this.look(x,y,e.pointerType!=='mouse'?1.81:1.47)
   this.tap.x=e.clientX;this.tap.y=e.clientY
  })
  pad.addEventListener('pointerup',e=>{
   const tap=this.tap;this.tap=null
   this.free(false)
   if(e.pointerType==='mouse'&&e.button===0&&tap&&!tap.drag&&performance.now()-tap.t<499&&!this.locked){
    this.capture()
   }
  })
  pad.addEventListener('lostpointercapture',()=>{this.tap=null})
  pad.addEventListener('contextmenu',e=>e.preventDefault())
  document.addEventListener('pointerlockchange',()=>{
   const before=this.locked
   this.locked=document.pointerLockElement===pad
   if(this.locked)this.lastMove=performance.now()+38
   if(before&&!this.locked){this.free(false);this.escape=performance.now();m.keys.clear()}
   m.dirty=true
  },opts)
  document.addEventListener('mousemove',e=>{
   if(this.locked&&m.inside&&performance.now()>this.lastMove)this.look(e.movementX,e.movementY,1)
  },opts)
  document.addEventListener('mouseup',e=>{if(e.button===2)this.free(false)},opts)
 }
 get pilot(){return this.m.stage.tape?.pilot}
 get view(){return this.m.stage.roomView}
 free(q){const f=this.pilot?.flight;if(f)f.freeAim=q}
 capture(){
  if(!this.Field.requestPointerLock)return
  try{const locked=this.Field.requestPointerLock();locked?.catch(()=>{})}catch{}
 }
 unlock(){
  if(document.pointerLockElement===this.Field)document.exitPointerLock()
  this.free(false)
  this.tap=null;this.x=this.y=0
 }
 release(){
  this.m.keys.clear()
  this.unlock()
 }
 look(x,y,speed){
  const m=this.m
  if(!m.play||m.pending||!this.pilot)return
  const scale=(.00061+prefs.look*.0000364)*speed
  if(!Number.isFinite(x+y)||hypot(x,y)*scale>.833)return
  this.x=(this.x||0)+x*scale;this.y=(this.y||0)+y*scale
  this.stamp=performance.now()
 }
 consume(){
  const {x,y}=this
  this.x=this.y=0
  if(!x&&!y||!this.pilot||performance.now()-this.stamp>98||hypot(x,y)>1.21)return
  this.pilot.flight.look(x,y)
 }
 act(name){
  if(!this.pilot||this.m.pending||!this.m.play)return
  const now=performance.now()
  if(name==='call'){
   if(now<this.nextCall)return
   this.nextCall=now+1510
   if(this.m.sound)sfx('call',this.m.b,.53)
  }
  if(name==='peck'){
   if(now<this.nextPeck)return
   this.nextPeck=now+247
   if(this.m.sound)sfx('peck',this.m.b,.39)
  }
  this.view?.move(name,this.m.stage.tape)
 }
 key(e){
  const m=this.m,code=e.code
  if(!m.inside||m.help||m.windPanel)return false
  if(code==='Escape'){
   if(this.locked){this.release();return true}
   if(performance.now()-this.escape<150)return true
   if(m.bare)m.click('fl:bare')
   else m.click('fl:desk')
   return true
  }
  if(e.ctrlKey&&!code.startsWith('Control')||e.metaKey||e.altKey)return false
  if(pilotKeys.includes(code)){
   e.preventDefault()
   m.engage(code,true)
   return true
  }
  if(e.repeat)return true
  const events={KeyV:'camera',KeyH:'bare',KeyR:e.shiftKey?'swap':'resetRoom',KeyB:'weather',KeyN:'sound',
   KeyT:e.shiftKey?'rate:-1':'rate',KeyK:'holdRoom',Period:'stepRoom',NumpadDecimal:'stepRoom',
   KeyP:'seal',Tab:'inspect',Slash:'help',KeyQ:'capture',PageUp:'room:'+(m.room===1?3:m.room-1),PageDown:'room:'+(m.room%3+1)}
  if(/^Digit[1-5]$/.test(code)){
   e.preventDefault();m.click('fl:camera:'+(Number(code.at(-1))-1));return true
  }
  const gestures={KeyC:'preen',KeyJ:'peck',KeyF:'call',KeyG:'dance'}
  if(gestures[code]){this.act(gestures[code]);return true}
  if(events[code]){e.preventDefault();m.click('fl:'+events[code])}
  return true
 }
 button(op){return this.root.querySelector('[data-do="fl:'+op+'"]')}
 clock(){
  const {rate,frozen}=this.m.roomClock
  for(const speed of roomRates)set(this.button('rate:'+speed),speed===rate)
  const hold=this.button('holdRoom')
  stamp(hold,I(frozen?'play':'pause',17))
  hold.title=(this.m.primed?'Начать полёт':frozen?'Продолжить полёт':'Пауза')+' · K'
  hold.setAttribute('aria-label',hold.title);set(hold,frozen)
  this.Clock.hidden=!(frozen||rate!==1||this.m.inspect)
  this.root.classList.toggle('lrHeld',frozen)
  this.lastHint=''
 }
 refresh(){
  const m=this.m
  const on=!!m.inside
  this.root.hidden=!on
  this.deck.dock.classList.toggle('flInside',on)
  if(!on)return
  const def=rooms[m.room],weather=m.weather
  const aviary=birds.map((v,b)=>click('bird:'+b,null,v.name,face(b,'',b===m.b?m.skin:0),'lrBird')).join('')
  stamp(this.Faces,aviary+((m.b===0||m.b===5)?click('skin','palette','Сменить окрас','','lrSmall'):''))
  for(let b=0;b<birds.length;b++)set(this.Faces.children[b],m.b===b)
  for(const [k,v]of [...this.Rooms.children].entries())set(v,k+1===m.room)
  set(this.button('inspect'),m.inspect)
  set(this.button('sound'),m.sound)
  stamp(this.button('sound'),I(m.sound?'volume-2':'volume-x',17))
  stamp(this.button('weather'),I('wind',17)+span(weather?labWeather[weather][0]:'Ветер'))
  stamp(this.button('camera'),I('eye',17)+span(roomCameras[m.viewMode]))
  this.Info.hidden=!m.inspect
  this.clock()
  this.Touch.hidden=!touch()
  this.Caption.title='Длина × ширина × высота'
  const place=startLabel(m.room,m.other),swap=this.button('swap')
  swap.title='Следующий старт · '+startLabel(m.room,nextStart(m.room,m.other))+' · Shift + R'
  swap.setAttribute('aria-label',swap.title)
  stamp(this.Caption,'<strong>'+[def.l,def.w,def.h].map(v=>String(v).replace('.',',')).join(' × ')+' м</strong><span>'+
   ({'Жёрдочка':'Старт с жёрдочки','На полу':'Старт с пола','В воздухе':'Старт в воздухе'}[place]||place)+'</span>')
  this.Steps.hidden=false
  this.Aim.hidden=m.viewMode>1
  this.lastHint=''
 }
 paint(f){
  const m=this.m
  if(m.bare)return
  const t=this.pilot?.i??0
  const frozen=m.roomClock.frozen
  if(!this.Clock.hidden){
   const index=1+Math.floor(f.time*labHz+1e-6)
   insert(this.Clock,(m.primed?'Старт  ·  ':frozen?'Пауза  ·  ':'')+decimal(f.time,2)+' с  ·  Кадр '+index)
  }
  const speed=f.v.length()
  const labels=[decimal(speed)+' м/с',decimal(f.p.y,m.other===2?3:2)+' м',String(f.strokes)]
  for(let i=0;i<3;i++)insert(this.Readout.children[i].lastChild,labels[i])
  this.Readout.style.setProperty('--energy',max(0,f.energy))
  if(m.inspect){
   updateWings(this.Wings,f.drive)
   const a=f.drive
   insert(this.Force,'Поток '+dry(f.airSpeed)+' м/с  ·  Крен '+degrees(f.lean)+'  ·  Подъём '+decimal(f.normal.length(),2)+' g')
   const air=[axis(a.windHead,'В лицо','В спину'),axis(a.windCross,'Вправо','Влево'),axis(a.upflow,'Вверх','Вниз')].filter(Boolean)
   const empty=m.weather!==1&&(m.primed||!f.fly)?'Замер ветра в полёте':'Штиль'
   insert(this.Wind,air.length?air.join('  ·  ')+' м/с':empty)
  }
  const target=this.view?.aim
  this.Target.hidden=!target
  if(target)stamp(this.Target,K('Z')+' Сесть на жёрдочку')
  const hint=m.primed?'ready':frozen?'hold':this.locked?'locked':m.room===1&&f.seat?'perch':touch()?'touch':f.fly?'air':'walk'
  if(hint!==this.lastHint){
   const words=hint==='ready'?K('WASD')+' или '+K('K')+' Начать полёт '+K('.')+' Шаг':
    hint==='hold'?K('.')+' Шаг '+K('K')+' Продолжить '+K('P')+' Разобрать':
    hint==='locked'?K('Esc')+' Отпустить мышь':hint==='perch'?K('A D')+' Боковые шаги '+K('Пробел')+' Взлететь':
    hint==='touch'?'Ведите пальцем, чтобы повернуть':K('WASD')+' Движение '+K('Пробел')+' Взмах '+K('X')+(hint==='air'?' Пике':' Прыжок')+
    (m.room===1?' '+K('Z')+' Сесть':'')
   stamp(this.Steps,words)
   this.lastHint=hint
  }
  this.Steps.hidden=!frozen&&(t>449||this.locked&&t>138)
 }
}
