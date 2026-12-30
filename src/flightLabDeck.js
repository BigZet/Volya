import {I,K,face} from './ui'
import {birds} from './shared'
import {labAngles,labFocus} from './flightLabStage'
import {labFrames,labHz,programs,labChapter} from './flightLabMotion'
import {labWeather} from './flightLabAir'
import {seconds,degrees,decimal,drawTimeline} from './flightLabViz'
import {RoomDeck,roomShortcut,roomPanel,roomHelp,wingInspector,updateWings} from './flightLabRoomDeck'
const button=(id,body,title='',cls='')=>'<button type="button" class="flButton '+cls+'" data-do="fl:'+id+'"'+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+body+'</button>'
const chip=(id,icon,label,cls='')=>button(id,I(icon,18),label,'flChip '+cls)
const badge=(icon,label)=>I(icon,16)+'<span>'+label+'</span>'
const stamp=(node,value)=>{if(node.flValue!==value){node.flValue=value;node.innerHTML=value}}
export const speeds=[.125,.25,.5,1]
export const speedLabels=['⅛','¼','½','1×']
export const cycles=[['rotate-ccw','Весь ролик'],['repeat','Эпизод'],['film','Все птицы']]
export const specimen=(b,skin)=>b===0?(skin?'Сине-жёлтый ара':'Красный ара'):birds[b].name
const keys=['W','S','D','A','Пробел','X','Z','←','→','↑','↓','Shift']
const driveKeys=[['KeyA','A','Влево'],['KeyW','W','Вперёд'],['KeyS','S','Тормоз'],['KeyD','D','Вправо'],
 ['ShiftLeft','Shift','Разгон'],['Space','Пробел','Взмах'],['KeyX','X','Пике'],
 ['ArrowLeft','←','Поворот влево'],['ArrowUp','↑','Клюв вверх'],['ArrowDown','↓','Клюв вниз'],['ArrowRight','→','Поворот вправо']]
const weatherIcons=['cloud-sun','circle-dashed','arrow-down','arrow-up','arrow-right','arrow-left','waves-arrow-up','cloud-rain','wind','arrow-up','bird','bird']
const strengths=[[50,'Лёгкий'],[100,'Средний'],[150,'Сильный']]
const panel=(i)=>'<section class="flWindow" data-lens="'+i+'"><header></header><aside></aside></section>'
const guide=[
 ['Пробел','Старт и стоп-кадр'],
 ['← →','Один кадр назад или вперёд. С Shift по десять кадров.'],
 ['1–4 · 0','Развернуть ракурс или вернуть четыре вида.'],
 ['C','Зафиксировать текущий кадр для сравнения с другим.'],
 ['V · B','Показать силы или настроить ветер.'],
 ['N','Звук взмахов, потока и контакта с опорой.'],
 ['T · M','Включить следы или сетку с общим масштабом для всех птиц.'],
 ['H · Esc','Спрятать элементы управления или вернуться назад.']
]
function help(){
 return '<div class="flHelpCard"><header><h2>Разбор движения</h2>'+chip('help','x','Закрыть подсказку')+'</header>'+
  '<p>Здесь движется игровая модель. Все камеры видят один и тот же кадр с частотой записи 60 кадров в секунду.</p>'+
  '<section>'+guide.map(([k,t])=>'<p>'+K(k)+'<span>'+t+'</span></p>').join('')+'</section>'+
  '<p><b>Вручную.</b> Держите W для разгона, S для торможения. Стрелками задавайте курс и наклон. Пробел отвечает за взмах, X за пикирование. На сенсорном экране зажимайте кнопки внизу.</p>'+
  '<p>Нажмите P, чтобы остановить запись и рассмотреть последние 15 секунд. Свой полёт хранится только до смены птицы или режима.</p>'+
  '<p>Сиреневая стрелка показывает ветер, голубая — поток воздуха относительно птицы. Зелёная показывает нормальную к воздушной скорости нагрузку, золотая — толчок крыльев. Белый след повторяет траекторию в уменьшенном масштабе. Силы показаны в долях местного ускорения свободного падения.</p>'+
  '<p>Кривая показывает скорость по вертикали. При включённом «Потоке» она бирюзовая, а золотые пики показывают силу взмаха. Наведите мышь на график, чтобы прочитать точные значения. Ромбы отмечают отталкивание и захват ветки.</p>'+
  '<p>В режиме следов цветные линии показывают движение относительно корпуса за последнюю четверть секунды. Наклон головы измеряется по линии глаз.</p>'+
  '<p>Чтобы сравнить две позы, нажмите «Сравнить» и перетащите указатель по шкале. В крупном плане можно вращать камеру мышью.</p></div>'
}
function windPanel(){
 return '<div class="flHelpCard"><header><h2>Ветер</h2>'+chip('weather','x','Закрыть настройку ветра')+'</header>'+
  '<p>На старте птица смотрит на север. При развороте встречный ветер становится попутным.</p>'+
  '<div class="flConditions">'+labWeather.map(([name,desc],i)=>button('wind:'+i,badge(weatherIcons[i],name),desc)).join('')+'</div>'+
  '<div class="flWindInfo"></div><div class="flGroup flStrength">'+strengths.map(([k,name])=>button('strength:'+k,name)).join('')+'</div>'+
  '<p class="flWindNote"></p>'+button('apply',badge('wind','Применить'),'Применить выбранный ветер','flApply')+'</div>'
}
function controls(){
 return '<div class="flPilot">'+driveKeys.map(([code,label,text])=>
  '<button class="flButton" data-drive="'+code+'" type="button" aria-label="'+text+'" title="'+text+'">'+label+'</button>').join('')+'</div>'
}
function flowBar(){
 return '<div class="flForces"><div class="flGauge"></div>'+
  button('inspect',badge('feather','Л / П'),'Данные левого и правого крыла · Tab','flLock')+
  button('inertia',badge('activity','Инерция'),'Как камера следует за птицей','flLock')+'</div>'+
   '<div class="flBilateral" hidden>'+wingInspector()+'</div>'
}
function phases(m){
 return m.chapters.map(([n,s,icon,copy],i)=>button('mark:'+i,'<i>'+String(i+1).padStart(2,'0')+'</i><span>'+s+'</span>',copy)).join('')
}
function deck(){
 const modes=programs.map(([s,k],i)=>button('program:'+i,badge(k,i===2?'Вручную':s),i===2?'Самостоятельный полёт со свободным управлением':s)).join('')
 const poses=labFocus.map(([s,k],i)=>button('focus:'+i,badge(k,s),s)).join('')
 return '<header class="flTop"><div class="flHead">'+button('close',I('arrow-left',19)+'<span>Птицы</span>','К просмотру птиц','flBack')+
  '<div class="flTitle"><small>'+I('clapperboard',14)+' Разбор движения</small><h2></h2></div></div>'+
  '<div class="flBirds"></div>'+
  '<div class="flIcons">'+roomShortcut()+button('weather',badge('wind','Ветер'),'Настроить ветер · B','flWindButton')+
   chip('sound','volume-x','Слушать взмахи и ветер · N')+chip('skin','palette','Сменить окрас')+chip('link','copy','Скопировать ссылку на этот кадр')+
   chip('bare','eye-off','Скрыть интерфейс · H')+chip('help','circle-help','Как пользоваться')+'</div></header>'+
  '<nav class="flToolbar"><div class="flGroup flFocus">'+poses+'</div>'+
  '<div class="flGroup flPrograms">'+modes+'</div><div class="flGroup flSwitches">'+
    button('flow',badge('wind','Поток'),'Показать направление ветра и сил · V')+
    button('trace',badge('activity','Следы'),'Следы частей тела · T')+button('metric',badge('ruler','Масштаб'),'Единый масштаб и сетка · M')+
    button('pin',badge('pin','Сравнить'),'Сравнить два кадра · C')+
   '</div></nav>'+flowBar()+
  '<div class="flTraceKeys" hidden><span>Глаза</span><span>Крылья</span><span>Лапы</span></div>'+
  '<div class="flGrid">'+Array.from({length:4},(_,i)=>panel(i)).join('')+'</div>'+
  '<div class="flLower"><div class="flReadout"></div>'+
  '<div class="flViews">'+chip('quad','grid-2x2','Четыре ракурса · 0')+
   labAngles.map((a,i)=>button('cam:'+i,a.title,a.title+' · '+(i+1))).join('')+'</div>'+
   '<div class="flTelemetry"></div><div class="flScale">'+chip('out','zoom-out','Отдалить')+button('reset','100%','Сбросить ракурс и масштаб')+chip('in','zoom-in','Приблизить')+'</div></div>'+
  '<footer class="flTransport"><nav class="flChapters"></nav>'+controls()+
   '<div class="flRail" title="Высота кривой показывает вертикальную скорость. Перетащите для выбора кадра.">'+
    '<canvas class="flChart"></canvas><div class="flLine"></div><div class="flPinLine" hidden></div>'+
    '<input aria-label="Кадр" type="range" min="0" max="'+(labFrames-1)+'" step="1" value="0" class="flTime"></div>'+
   '<div class="flPlayer"><div class="flMainControls">'+chip('prev','chevron-left','На кадр назад · ←')+
    chip('toggle','play','Воспроизвести · Пробел','flPlay')+chip('next','chevron-right','На кадр вперёд · →')+
    '<div class="flTimecode"></div></div><div class="flGroup flSpeed">'+
    speeds.map((s,i)=>button('speed:'+i,speedLabels[i],'Скорость '+decimal(s,3).replace(/0+$/,'').replace(/,$/,'')+'×')).join('')+
    '</div><div class="flGroup flCycle">'+
    cycles.map(([icon,name],i)=>button('cycle:'+i,badge(i===1?'circle-dot-dashed':icon,name),name)).join('')+
    '</div><div class="flGroup flRecord">'+button('refly',badge('rotate-ccw','Заново'),'Начать новый полёт')+
     button('seal',badge('circle-pause','Завершить запись · P'),'Завершить и просмотреть свой полёт · P','flFinish')+'</div></div></footer>'+
   '<div class="flLoader"><div>'+I('loader-circle',28)+'<strong>Готовим кадры</strong><span></span></div></div>'+
   roomPanel()+'<div class="flHelp" hidden>'+help()+'</div><div class="flHelp flWeather" hidden>'+windPanel()+'</div><div class="flMessage" hidden></div>'+
   '<button class="flRestore" data-do="fl:bare" title="Вернуть интерфейс · H">'+I('eye',19)+'</button>'
}
function select(group,index){
 for(let i=0;i<group.children.length;i++){
  const el=group.children[i],on=i===index
  el.classList.toggle('picked',on)
  el.setAttribute('aria-pressed',String(on))
 }
}
function toggle(el,on){
 el.classList.toggle('picked',!!on)
 el.setAttribute('aria-pressed',String(!!on))
}
const data=(name,value)=>'<span>'+name+' <b>'+value+'</b></span>'
function indicators(f,m){
 const p=f.points
 const span=p.span&&p.open>.154?Math.round(p.span*100)+' см':'—'
 if(m.focus===1||m.trace)return data('Крен',degrees(p.bank))+data(m.b===5?'Ось ключа':'Линия глаз',degrees(p.eyeTilt))
 if(m.focus===2)return data('Размах',span)+data('Взмахи',f.strokes)
 if(m.focus===3)return data('Левая',decimal(p.leftFoot.y*100,1)+' см')+data('Правая',decimal(p.rightFoot.y*100,1)+' см')
 if(m.mode)return data('Высота',decimal(f.p.y)+' м')+data('Крен',degrees(p.bank))+data('Силы',Math.round(f.energy*100)+'%')
 return data('Ход',decimal(f.speed)+' м/с')+data('Крен',degrees(p.bank))+data('Размах',span)
}
const signed=(a,plus,minus)=>Math.abs(a)<.05?'—':(a>0?plus:minus)+' '+decimal(Math.abs(a))+' м/с'
const meterTitles=[
 'Измеренный ветер по курсу, м/с','Боковой снос, м/с','Вертикальная скорость ветра, м/с',
 'Скорость относительно воздуха','Нагрузка, перпендикулярная потоку','Сила взмаха крыльев'
]
function instruments(panel,f){
 const d=f.drive
 const values=[
  signed(d.windHead,'В лицо','В спину'),signed(d.windCross,'Вправо','Влево'),signed(d.upflow,'Вверх','Вниз'),
  decimal(f.airSpeed)+' м/с',decimal(f.normal.length(),2)+' g',decimal(f.power.length(),2)+' g'
 ]
 for(let i=0;i<values.length;i++){
  const b=panel.Gauge.children[i].lastChild
  if(b.textContent!==values[i])b.textContent=values[i]
 }
 panel.Gauge.style.setProperty('--pulse',Math.min(1,d.strokeForce||0))
}
export class LabDeck{
 constructor(owner,parent){
  this.m=owner;this.parent=parent
  this.dock=document.createElement('div')
  this.dock.id='flightLabDock'
  this.dock.innerHTML=deck()
  this.plate=document.createElement('div')
  this.plate.id='flightLabBackdrop';this.plate.innerHTML='<i></i>'.repeat(4)
  this.Overlay=document.createElement('canvas')
  this.Overlay.id='flightLabOverlay'
  parent.classList.add('flReview')
  parent.append(this.plate,this.Overlay,this.dock)
  for(const name of ['Title','Top','Icons','Birds','Toolbar','Focus','Telemetry','Switches','TraceKeys','Grid','Lower','Readout',
    'Views','Scale','Transport','Chapters','Chart','PinLine','Rail','Time','Timecode','Speed','Cycle','Loader','Help','Message',
    'Programs','Forces','Gauge','Pilot','Record','Weather','WindInfo','Conditions','Strength','WindNote']){
   this[name]=this.dock.querySelector('.fl'+name)
  }
  this.Gauge.innerHTML=['Ветер','Снос','Поток','Скорость','Нагрузка','Взмах'].map((name,i)=>
   '<span title="'+meterTitles[i]+'"><i>'+name+'</i><b>—</b></span>').join('')
  this.room=new RoomDeck(this)
  this.bilateral=this.dock.querySelector('.flBilateral')
  this.Pilot.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()})
  for(const key of this.Pilot.children){
   key.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    e.preventDefault();key.setPointerCapture(e.pointerId)
    owner.engage(key.dataset.drive,true)
   })
   key.addEventListener('lostpointercapture',()=>owner.engage(key.dataset.drive,false))
  }
  this.Time.addEventListener('input',e=>{e.stopPropagation();owner.seek(+this.Time.value,true)})
  this.Time.addEventListener('pointerdown',()=>owner.pause())
  this.dock.addEventListener('focusin',()=>this.dock.classList.toggle('flKeyboard',this.dock.matches(':focus-visible')))
  this.Grid.addEventListener('wheel',e=>{
   e.preventDefault();owner.scale(Math.exp(-.00162*e.deltaY))
  },{passive:false})
  this.Grid.addEventListener('pointerdown',e=>{
   if(e.target.closest('button')||e.button!==0)return
   const frame=e.target.closest('.flWindow')
   if(!frame)return
   const index=Number(frame.dataset.lens)
   this.touch={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,index}
   this.Grid.setPointerCapture(e.pointerId)
  })
  this.Grid.addEventListener('pointermove',e=>{
   const t=this.touch
   if(!t||t.id!==e.pointerId)return
   const dx=e.clientX-t.x,dy=e.clientY-t.y
   if(!t.moved&&Math.hypot(dx,dy)<4)return
   t.moved=true;t.x=e.clientX;t.y=e.clientY
   if(owner.layout!=='quad')owner.rotate(dx,dy)
  })
  this.Grid.addEventListener('pointerup',e=>{
   const t=this.touch;this.touch=null
   if(!t||t.id!==e.pointerId||t.moved)return
   if(owner.layout==='quad')owner.view(t.index)
   else if(owner.bare)owner.click('fl:bare')
   else owner.toggle()
  })
  this.Grid.addEventListener('lostpointercapture',()=>this.touch=null)
  this.Help.addEventListener('pointerdown',e=>{if(e.target===this.Help)owner.click('fl:help')})
  this.Weather.addEventListener('pointerdown',e=>{if(e.target===this.Weather)owner.click('fl:weather')})
 }
 button(op){return this.dock.querySelector('[data-do="fl:'+op+'"]')}
 progress(value){
  this.Loader.hidden=value>=1
  this.Loader.querySelector('span').textContent=String(Math.round(value*100))+'%'
 }
 flash(text){
  this.Message.hidden=false;this.Message.textContent=text
  clearTimeout(this.timer)
  this.timer=setTimeout(()=>this.Message.hidden=true,2250)
 }
 selectWind(index,strength){
  this.windChoice=index
  this.windStrength=strength
  select(this.Conditions,index)
  select(this.Strength,strengths.findIndex(v=>v[0]===strength))
  this.Strength.hidden=index===1
  this.WindInfo.textContent=labWeather[index][1].replace('3 м/с',decimal(strength*.03)+' м/с')
  if(this.m.live&&this.m.room&&index===6){
   const where=['','Над жёрдочкой','На отметке 20 м','На отметке 10 м'][this.m.room]
   this.WindInfo.textContent=where+' по центру. До '+decimal(strength*.03843)+' м/с вверх.'
  }
  if(this.m.live&&this.m.room===1&&index===0)this.WindInfo.textContent='В закрытом павильоне естественного ветра нет.'
  this.WindNote.textContent=this.m.live?'Поток изменится прямо в полёте.':this.m.mode===2?'Смена ветра начнёт новую запись.':
   'Смена ветра сохранит номер кадра и ракурс камеры. Птица пройдёт тот же манёвр в других условиях.'
 }
 layout(){
  const m=this.m,many=m.layout==='quad'?4:m.layout==='pair'?2:1
  this.Grid.dataset.layout=m.layout
  const windows=[...this.Grid.children]
  for(let i=0;i<4;i++){
   const cell=windows[i]
   cell.hidden=i>=many
   const isPair=m.layout==='pair',isQuad=m.layout==='quad'
   if(cell.hidden)continue
   const k=isQuad?i:m.angle
   const title=isPair?(i===0?'Стоп-кадр':'В движении'):labAngles[k].title
   const num=String(k+1).padStart(2,'0')
   stamp(cell.firstChild,'<span>'+(isPair?I(i===0?'pin':'play',14):num)+'</span>'+title)
   const ctrl=isQuad?chip('cam:'+k,'expand','Развернуть окно'):isPair?
    i===0?chip('replace','pin','Закрепить текущий кадр'):chip('pin','x','Снять сравнение'):
    chip('quad','grid-2x2','К четырём ракурсам')
   stamp(cell.lastChild,ctrl)
  }
  this.measure()
 }
 measure(){
  if(this.m.inside){
   this.plate.hidden=true;this.Overlay.hidden=true
   this.m.stage.cut([])
   this.m.dirty=true
   return
  }
  this.plate.hidden=false;this.Overlay.hidden=false
  const rects=[]
  for(let i=0;i<4;i++){
   const cell=this.Grid.children[i],shade=this.plate.children[i]
   shade.hidden=cell.hidden
   if(cell.hidden)continue
   const raw=cell.getBoundingClientRect(),x=Math.round(raw.x),y=Math.round(raw.y)
   const width=Math.round(raw.right)-x,height=Math.round(raw.bottom)-y
   shade.style.cssText='left:'+x+'px;top:'+y+'px;width:'+width+'px;height:'+height+'px'
   rects.push({x,y,width,height})
  }
  const r=rects.at(-1)
  if(r)this.TraceKeys.style.cssText='left:'+(r.x+r.width-11)+'px;top:'+(r.y+r.height-11)+'px;'+(r.width<310||r.height<126?'display:none':'')
  this.m.stage.cut(rects)
  this.m.dirty=true
  drawTimeline(this.m)
 }
 refresh(reflow=false){
  const m=this.m,b=m.b
  this.room.refresh()
  if(this.roomHelp!==m.inside){
   this.roomHelp=m.inside
   this.Help.innerHTML=m.inside?roomHelp():help()
  }
  this.dock.classList.toggle('flBare',m.bare)
  this.dock.classList.toggle('flPair',m.layout==='pair')
  this.dock.classList.toggle('flLive',m.live)
  this.dock.dataset.program=String(m.mode)
  this.Weather.hidden=!m.windPanel
  this.Forces.hidden=!m.flow
  this.bilateral.hidden=!m.flow||!m.inspect||m.inside
  toggle(this.button('inspect'),m.inspect)
  this.Pilot.hidden=!m.live
  this.Record.hidden=m.mode!==2
  this.button('seal').hidden=!m.live
  stamp(this.button('refly'),badge('rotate-ccw',m.room?'Вернуться в зал':'Заново'))
  this.button('prev').hidden=this.button('next').hidden=m.live
  this.Rail.hidden=m.live
  this.Time.max=Math.max(0,m.count-1)
  this.Chapters.hidden=m.mode===2
  this.Cycle.hidden=m.mode===2
  this.button('pin').hidden=m.live
  this.button('link').hidden=m.mode===2
  stamp(this.Chapters,phases(m))
  select(this.Programs,m.mode)
  const sound=this.button('sound')
  stamp(sound,I(m.sound?'volume-2':'volume-x',18))
  sound.title=m.sound?'Выключить звуки полёта · N':'Слушать взмахи и ветер · N'
  sound.setAttribute('aria-label',sound.title)
  toggle(sound,m.sound)
  stamp(this.button('weather'),badge(weatherIcons[m.weather],m.weather?labWeather[m.weather][0]:'Ветер'))
  toggle(this.button('weather'),m.weather>0||m.windPanel)
  toggle(this.button('inertia'),m.inertia)
  stamp(this.button('inertia'),badge('activity',m.inertia?'Инерция':'Жёсткая камера'))
  stamp(this.Title.lastChild,specimen(b,m.skin))
  const species=birds.map((v,i)=>button('bird:'+i,face(i,'',b===i?m.skin:0),v.name,'flSpecimen')).join('')
  stamp(this.Birds,species);select(this.Birds,b)
  this.button('skin').hidden=!(b===0||b===5)
  this.button('skin').title=b===5?m.skin?'Красный ключ':'Синий с рыжей грудкой':m.skin?'Красный ара':'Сине-жёлтый ара'
  select(this.Focus,m.focus)
  select(this.Speed,m.speed)
  select(this.Cycle,m.cycle)
  select(this.Views,m.layout==='quad'?0:m.angle+1)
  this.TraceKeys.hidden=!m.trace||m.bare
  toggle(this.button('trace'),m.trace)
  toggle(this.button('flow'),m.flow)
  toggle(this.button('metric'),m.metric)
  toggle(this.button('pin'),m.pin>=0)
  stamp(this.button('pin'),badge(m.pin>=0?'x':'pin',m.pin>=0?'Убрать':'Сравнить'))
  this.PinLine.hidden=m.pin<0
  if(m.pin>=0)this.PinLine.style.left=(100*m.pin/Math.max(1,m.count-1))+'%'
  stamp(this.button('reset'),Math.round(m.zoom*100)+'%')
  this.playing()
  this.Help.hidden=!m.help
  if(reflow)this.layout()
  this.paint(true)
 }
 playing(){
  const m=this.m,b=this.button('toggle')
  b.title=(m.play?'Пауза':m.live?'Продолжить полёт':'Воспроизвести')+(m.live?'':' · Пробел')
  b.setAttribute('aria-label',b.title)
  stamp(b,I(m.play?'pause':'play',19))
 }
 paint(force=false){
  const m=this.m,n=m.index,t=m.stage.tape
  if(m.pending||!t?.ready||!force&&!m.live&&n===this.last)return
  const chapter=labChapter(n,m.mode),f=t.frames[n],pin=m.pin
  if(!f)return
  if(m.inside){this.room.paint(t.pilot.latest);return}
  if(this.chapter!==chapter||force){
   select(this.Chapters,chapter)
   if(m.mode!==2&&this.chapter!==chapter&&this.Chapters.scrollWidth>this.Chapters.clientWidth){
    const b=this.Chapters.children[chapter],panel=this.Chapters.getBoundingClientRect(),r=b.getBoundingClientRect()
    if(r.left<panel.left||r.right>panel.right)this.Chapters.scrollLeft+=r.left-panel.left+(r.width-panel.width)*.5
   }
   this.chapter=chapter
   drawTimeline(m)
  }
  this.last=n
  if(m.flow){
   instruments(this,f)
   if(m.inspect)updateWings(this.bilateral.firstChild,f.drive)
  }
  if(m.live){
   for(const k of this.Pilot.children)toggle(k,m.keys.has(k.dataset.drive)||k.dataset.drive==='ShiftLeft'&&m.keys.has('ShiftRight'))
   stamp(this.Timecode,'<strong>'+seconds(f.i)+'</strong><span>Запись · '+decimal(Math.min(15,m.count/labHz))+' с</span>')
  }else{
   this.Time.value=n
   this.Rail.style.setProperty('--pos',(100*n/Math.max(1,m.count-1))+'%')
   this.Time.setAttribute('aria-valuetext','Кадр '+(n+1)+' · '+m.chapters[chapter][1])
   stamp(this.Timecode,'<strong>'+seconds(n)+'</strong><span>Кадр '+(n+1)+' / '+m.count+'</span>')
  }
  stamp(this.Telemetry,indicators(f,m))
  const cue=keys.filter((k,i)=>f.bits&(1<<i)).map(k=>K(k)).join('')
  const compare=pin<0?'':'<span class="flGap">'+I('pin',15)+' '+(pin+1)+' · Δ '+seconds(Math.abs(pin-n))+'</span>'
  const caption=m.live?m.play?'Вручную':'Пауза':m.chapters[chapter][1]
  stamp(this.Readout,'<span>'+I(m.chapters[chapter][2],16)+caption+'</span>'+(compare||cue))
 }
 dispose(){
  clearTimeout(this.timer)
  this.parent.classList.remove('flReview')
  this.dock.remove();this.plate.remove();this.Overlay.remove()
 }
}
