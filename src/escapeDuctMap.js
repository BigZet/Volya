import {office,inOffice} from './escapePostRules.js'
import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,track,shell,helpLevel,data,postNames,step} from './escapeUI'
import {mod,activeAt,series} from './escapeRules.js'
import {span,rows,col,rowOf,code,bearings,startCell,routeNames,here,shaftPosts,captain,shipmates,ductOf,openSide,gateOf,blades,signals,lampNames,stepsTo,bestRoute,walkChoice} from './escapeShaftRules.js'

export function bulbs(mask,label='',key=''){
 return `<div class="esIndicator ${key}">${label?`<div>${label}</div>`:''}<div class="esDotLine">${signals.map(i=>`<span class="${mask>>i&1?'on':''}"><i></i>${i+1}</span>`).join('')}</div></div>`
}
export function connect(ctx,board,alone){
 const {x}=ctx,d=x.duct
 return `<div class="esSwitches">
  <div class="esResult">${bulbs(d.lights,'Сейчас','mine')}${alone?bulbs(board.target,'Нужно'):''}</div>
  <div class="esValves">${board.valves.map((mask,i)=>`<button type="button" data-do="escape.valve.${i}" class="esValve" title="Переключить лампы ${lampNames(mask).join(', ')}">
    <b>${'АБВГДЕ'[i]}</b>
    <span>${lampNames(mask).join(' · ')}</span>
   </button>`).join('')}</div>
 </div>`
}
export function chart(ctx,visible=false){
 const {x,n,g}=ctx,{d,maze}=here(x)
 const room=40,side=span*room,h=rows*room
 const point=i=>[(col(i)+.5)*room,(rowOf(i)+.5)*room]
 const at=i=>point(i).join(',')
 const pen=office(x.seed)
 const route=helpLevel(ctx,'tunnel')>=3
 let lines='',marks='',board='',fins=''
 for(let i=0;i<maze.grid.length;i++){
  const [x,y]=point(i),k=room/2
  if(!openSide(maze,i,0))lines+=` M${x-k} ${y-k}h${room}`
  if(!openSide(maze,i,3))lines+=` M${x-k} ${y-k}v${room}`
  let goal=maze.goals.indexOf(i)
  if(goal>=0||i===startCell){
   const ink=goal<0?'#74c7e1':goal<d.done?'#63c2a4':goal===d.done?'#ffcf6a':'#aac4bd'
   marks+=`<g transform="translate(${x} ${y})"><circle r="13" stroke="${ink}" fill="#192d2d" stroke-width="${goal===d.done?2.9:1.4}"/>
    <text y=".4" text-anchor="middle" dominant-baseline="central" fill="${ink}" font-size="14" font-weight="900">${goal<0?'В':goal===3?'↗':goal+1}</text></g>`
  }else if(i===pen.cell){
   marks+=`<g transform="translate(${x} ${y})"><rect x="-11" y="-7" width="22" height="14" rx="2" stroke="#ffcf88" fill="#6d5233" stroke-width="1.4"/><path d="M-10 -6L0 1L10 -6" stroke="#ffcf88" fill="none" stroke-width="1.5"/></g>`
  }else{
   marks+=`<text font-size="11" text-anchor="middle" dominant-baseline="middle" x="${x}" y="${y+1}" font-weight="800" fill="#9db6b1">${code(i)}</text>`
  }
 }
 for(let [i,gate]of maze.gates.entries()){
  const a=Math.floor(gate/100),b=gate%100
  const [u,v]=point(a),[x,y]=point(b)
  fins+=`<g id="esValveFan${i}" class="esRotor" transform="translate(${(u+x)*.5} ${(v+y)*.5})">
   <circle r="8" stroke="currentColor" fill="#0a1c20" stroke-width="1.4"/>
   <path d="M4 0Q6 -5 1 -4Q1 -1 4 0 M-2 3Q2 7 3 3Q1 1 -2 3 M-2 -3Q-7 -2 -5 2Q-2 1 -2 -3" fill="currentColor"/></g>`
 }
 const map=series(span).map(i=>`<text x="${(i+.5)*room}" y="-11">${code(i)[0]}</text>`).join('')+
  series(rows).map(i=>`<text x="-14" y="${(i+.5)*room+5}">${i+1}</text>`).join('')
 const trace=route?`<polyline points="${bestRoute(maze,d.cell,maze.goals[d.done]).map(at).join(' ')}" fill="none" stroke="#ffe69e" opacity=".89" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 6"/>`:''
 return `<div class="esDuctPlan">
   <div class="esDraftTitle"><span>ВЕНТИЛЯЦИЯ · В-17</span><span>${I('arrow-up',13)} СЕВЕР</span></div>
   <svg viewBox="-28 -28 ${side+38} ${h+41}" class="esPlan" aria-label="План вытяжки, вход А4, выход ${maze.goalSeq[3]}">
    <g text-anchor="middle" font-size="14" font-weight="850" fill="#d3d9bc">${map}</g>
    <path d="${lines} M0 0H${side}V${h}H0Z" stroke="#b2cfc8" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" fill="none"/>
    ${marks}${trace}${fins}
    <g id="esLocator" transform="translate(${at(d.cell)}) rotate(${d.face*90})">
     <circle r="14" fill="#1e5f51" stroke="#b0ffe2" stroke-width="2.5"/>
     <path d="M0 -10L9 8L0 4L-9 8Z" fill="#e2fff9"/>
    </g>
    ${n>1?series(maze.grid.length).map(i=>`<rect class="esCompassClick" data-do="escape.chartTo.${i}" x="${col(i)*room+3}" y="${rowOf(i)*room+3}" width="${room-6}" height="${room-6}" rx="6"><title>Передать секцию ${code(i)}</title></rect>`).join(''):''}
   </svg>
   <div class="esDraftLegend"><span>В · Вход</span><span>${I('fan',14)} Турбина</span><span>${I('mail',13)} Почта</span><span>↗ Выход</span></div>
 </div>`
}
export function mapFrame(ctx){
 const {x,g,n}=ctx,d=x.duct,now=g.now(),maze=ductOf(x.seed)
 const assist=helpLevel(ctx,'tunnel')>=2
 const me=n===1||!d.flying||assist||now<d.signal
 const marker=$('#esLocator')
 if(marker)marker.style.visibility=me?'visible':'hidden'
 for(let i=0;i<maze.gates.length;i++){
  const p=$('#esValveFan'+i)
  if(p)p.classList.toggle('open',blades(x.seed,i,now,d.boost).go)
 }
 const ping=$('[data-do="escape.sonar"]'),blower=$('[data-do="escape.blower"]')
 const button=(el,ttl,off,name)=>{
  if(!el)return
  el.disabled=ttl>now
  const t=el.querySelector('span'),body=el.disabled?off+' · '+Math.ceil((ttl-now)/1000)+' c':name
  if(t&&t.textContent!==body)t.textContent=body
 }
 button(ping,d.signal+1400,'Сонар','Сонар')
 button(blower,d.boost+3700,d.boost>now?'Тормоз':'Разгон','Тормоз турбин')
}
function manifest(ctx){
 const {x}=ctx,d=x.duct,maze=ductOf(x.seed)
 return `<div class="esManifest">${maze.goals.map((cell,i)=>`<span class="${i===d.done?'now':i<d.done?'passed':''}"><b>${i===3?'↗':i+1}</b>${routeNames[i]}<strong>${code(cell)}</strong></span>`).join('')}</div>`
}
export function directionHint(ctx){
 const {x,n}=ctx,{d,maze,console:station}=here(x)
 const board=maze.boards[d.done]
 if(station&&board){
  const steps=stepsTo(board.valves,d.lights,board.target).map(j=>'АБВГДЕ'[j-1])
  return [
   'Каждая клавиша меняет состояние двух или трёх ламп. Цифры на клавише показывают, каких именно. Два нажатия одной клавиши отменяют друг друга.',
   'Сначала сообщите штурману номера всех горящих ламп на щитке в трубе. Цель этого поста · '+lampNames(board.target).join(', ')+'.',
   steps.length?'С текущего положения переключите '+steps.join(' · ')+'. После совпадения пилот нажимает пробел.':'Лампы совпадают! Пилот может выполнить продувку пробелом.'
  ]
 }
 return [
  'Отмечайте повороты от входа А4. Пилот видит отводы, номер секции и куда смотрит. Когда заблудитесь, включите сонар. Клапаны нужно открывать по порядку.',
  'Включён постоянный маячок на схеме. Стрелка показывает направление движения при нажатии W. Направление можно сменить клавишами A и D.',
  'Пунктир показывает кратчайший путь. '+walkChoice(d,maze)+'.'
 ]
}
export function plan(ctx){
 const {x,id,n,g}=ctx,{d,maze,console:atPanel}=here(x),pilot=captain(x)===g.id
 const solo=n===1,now=g.now(),board=maze.boards[d.done]
 const partner=postNames(ctx,'escapeWash')
 const outsider=id==='vent'&&!pilot
 const waiting=!d.flying,terminal=atPanel&&!waiting&&board
 const hints=directionHint(ctx)
 const lean=solo&&id==='escapeWash'
 const watches=shipmates(x,n)
 const instructions=waiting?text('Свист выводит на крышу. Нужно по порядку продуть три клапана, потом добраться до выхода.')+
  manifest(ctx)+(lean?text('Пилот входит со стороны кухни. Возьмите с собой план.')+track('К вытяжке',['vent'],'fan'):
   pilot?(solo?status('План и пульт при вас. Открывайте их клавишей Tab.','map','ready'):partner?status('Вас ведёт '+partner+'. У него план и пульт.','radio','ready'):status('Нужен штурман у стиральной машины.','users-round'))+
    text('W и S — вперёд и назад. A и D поворачивают на 90°. V меняет камеру. Не летите через красную турбину.')+
    action('into','Войти в трубу','wind','primary',!watches)
    :text('Приготовьтесь вести пилота от входа А4. Он стартует лицом на восток.')+
     (activeAt(x,'vent')?status('Пилот у входа, ждём запуска.','users-round','ready'):status('Пилот снимает решётку на кухне и заходит в шахту.','users-round')))
 :terminal?
  subhead('Клапан '+(d.done+1)+' · '+routeNames[d.done])+
  text(solo?'Сделайте обе строки одинаковыми. Каждая клавиша меняет состояние указанных ламп.':'Попросите пилота назвать <b>номера горящих ламп</b>. Клавиша меняет состояние всех ламп, номера которых на ней написаны.')+
  connect(ctx,board,solo)+
  (solo?action('purge','Продуть клапан '+K('Пробел'),'wind','primary'):row(action('valveNote','Передать показания','send-horizontal','tight'))+text('Когда совпадут, пилот нажимает пробел.'))
 :manifest(ctx)+
  (lean?status('Управление в трубе. Нужен пилот со стороны кухни.','fan')+track('На кухню',['vent'],'fan'):
  (solo?text('Схема ориентирована на север. Встаньте лицом к нужному клапану и сверьте лампы.'):text('Нажмите на секцию, чтобы передать её пилоту. <b>Сонар</b> показывает его на четыре секунды. <b>Тормоз</b> отключает все турбины.'))+
   row(solo?'':action('sonar','Сонар','scan-search'),action('blower','Тормоз турбин','fan'))+
   (solo?'':action('bearing','Запросить координаты','send-horizontal','tight')))
 const pen=office(x.seed)
 const m=x.duct.mail
 const journal=d.flying&&!terminal&&pilot&&inOffice(x)?action('mailOpen','Пневмопочта','mail','primary'):''
 const backToGame=pilot&&d.flying?action('plan','К полёту '+K('Tab'),'arrow-left'):'' 
 return shell(ctx,{
  title:waiting?'Выход на крышу':terminal?'Щиток · '+code(d.cell):solo?'План шахты':'Пост штурмана',
  kicker:'В-17 · '+(solo?'служебная схема':'связь через барабан'),ico:'route',top:tag(d.done+'/3','check','gold'),
  body:pair(chart(ctx),instructions+journal+backToGame,'esMapDesk'),
  stations:shaftPosts,key:terminal?'valves':'tunnel',hints,footer:'Вход А4 · первый поворот на восток'
 })
}
