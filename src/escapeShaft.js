import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,track,shell,helpLevel,data,postNames,step,assistance,chat} from './escapeUI'
import {mod,activeAt,series} from './escapeRules.js'
import {span,rows,col,rowOf,code,bearings,startCell,routeNames,here,shaftPosts,captain,shipmates,ductOf,openSide,ahead,gateOf,blades,signals,lampNames,stepsTo,bestRoute,walkChoice} from './escapeShaftRules.js'
import {laundryPanel,laundryClick,laundryKey,laundryFrame,gratePanel} from './escapeLaundry'
import {plan,mapFrame,bulbs,directionHint} from './escapeDuctMap'
import {washerRoom} from './escapeLaundryArt'
import {tunnel} from './escapeDuctView'
import {mailbox,mailFrame,mailClick,mailKey} from './escapePost'
import {office,inOffice} from './escapePostRules.js'
import {sfx} from './sound'

const controls={KeyW:0,KeyD:1,KeyS:2,KeyA:3,ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}
const me=ctx=>ctx.g.id===captain(ctx.x)
function hasPower(ctx){return [4,5].includes(ctx.g.b)}
export function shaftHint(ctx){
 const {x,n,g,s}=ctx,d=x.duct,solo=n===1
 if(s.vent)return ['Вентиляция открыта','Слетайтесь к вытяжке и отправляйтесь на крышу.',['vent']]
 if(!d?.ties)return ['Решётка над кухней',hasPower(ctx)?'Снимите решётку над вытяжкой на Q.':'Стяжки снимают какаду и Газовый ара. Выберите птицу в меню стаи на B.',['vent']]
 const inShaft=activeAt(x,'vent')
 if(!solo&&!inShaft&&activeAt(x,'escapeWash')){
  return d.caught<2?['Сверьте узоры','Помогите другу в прачечной. Вытяжка показывает вторую половину узора.',['vent']]:['Пилот на взлёт','Штурман у барабана. На кухне лезьте в вытяжку.',['vent']]
 }
 if(d.caught<2)return d.gone.length<10?['Бюро потерянных носков','У стиральной машины найдите пять пар и один потерянный носок.',['escapeWash']]:['Отжим на двоих','Поймайте носок за оба конца. Сначала ловят в прачечной.',['escapeWash']]
 if(!solo&&inShaft&&!activeAt(x,'escapeWash'))return ['Станьте штурманом','У стиральной машины есть план каналов и пульт продувки.',['escapeWash']]
 return ['Клапаны  ·  '+d.done+'/3',solo?'Идите по вентиляции к крыше. В трубе откройте карту на Tab.':'Пилот летит через вытяжку, штурман ведёт его по плану от машины.',['vent',...(solo?[]:['escapeWash'])]]
}
function outside(ctx){
 return shell(ctx,{
  title:'Вижу Неву!',kicker:'Вентиляция · путь открыт',ico:'wind',
  body:plate(
   step('Сетка очищена','Пять пар вернулись домой.','washing-machine',true)+
   step('Все клапаны открыты','Турбины больше не мешают.','fan',true)+
   text('В конце трубы рассвет. Кто-нибудь знает, обратный путь бывает по ветру?')+
   track('Встретиться у вытяжки',['vent'],'fan')+
   (ctx.id==='escapeWash'?action('mailOpen','Пневмопочта мышей · '+(ctx.x.duct.mail?.count||0)+'/3','mail'):'')
  ),stations:shaftPosts,footer:'Нажмите E у входа со стороны кухни'
 })
}
function waitForPilot(ctx){
 const pilot=ctx.g.players.get(captain(ctx.x))
 return shell(ctx,{
  title:'Здесь узко',kicker:'Вентиляция · пилот уже в пути',ico:'fan',
  body:plate(status((pilot?safe(pilot.name):'Друг')+' сейчас в трубе. Смените его, когда он выйдет.','users-round')+
   text('У стиральной машины есть схема шахты. Помогите сориентироваться и настроить клапаны.')+
   track('К стиральной машине',['escapeWash'],'washing-machine')),stations:shaftPosts
 })
}
function routeCard(ctx){
 const {d,maze}=here(ctx.x)
 return `<section class="esCrewPanel esFlightRoute">
  <div class="esBrow">${I('wind',15)} В-17 · ${d.done<3?'клапан '+(d.done+1)+'/3':'улица'}</div>
  <div>${routeNames[d.done]} <strong>${maze.goalSeq[d.done]}</strong></div>
 </section>`
}
function bearing(ctx){
 const {d,maze}=here(ctx.x)
 return `<section class="esCrewPanel esCourse">
  ${I('compass',19)}
  <strong>${code(d.cell)}</strong>
  <span>${bearings[d.face]}</span>
  <div class="esExits" aria-label="Проходы рядом">${[3,0,1,2].map(i=>`<span class="${openSide(maze,d.cell,(d.face+i)%4)?'on':''}" style="transform:rotate(${i*90}deg)">${I('arrow-up',15)}</span>`).join('')}</div>
 </section>`
}
function handling(ctx){
 const {d,maze}=here(ctx.x)
 const label=['Вперёд','Направо','Назад','Налево']
 const keys=['W','D','S','A']
 const arrow=['arrow-up','arrow-right','arrow-down','arrow-left']
 return `<div class="esCrewPanel esRudder">
  ${[3,0,1,2].map(i=>{
   const wall=i%2===0&&!openSide(maze,d.cell,(d.face+i)%4)
   return `<button type="button" class="esThrust ${wall?'wall':''}" title="${label[i]}" aria-label="${label[i]}" data-do="escape.move.${i}">${I(arrow[i],19)}<b>${keys[i]}</b></button>`
  }).join('')}
  <div class="esPilotTag">A / D · поворот на 90°</div>
 </div>`
}
function pilotAction(ctx){
 const {g,n,x}=ctx,solo=n===1,{d,maze,index,console:station,ready}=here(x)
 const face=mod(maze.door[d.done]-d.face,4),next=ahead(d.cell,d.face)
 const turn=['прямо','направо','назад','налево'][face]
 const desk=office(x.seed)
 if(inOffice(x))return `<div class="esKiosk">${I('mail',18)} Мышиная диспетчерская</div>`+action('mailOpen','Заглянуть на почту '+K('E'),'mail','primary')
 if(desk.cell===d.cell){
  const how=['прямо','направо','назад','налево'][mod(desk.door-d.face,4)]
  return status('За стеной шуршит бумага. Посмотрите '+how+'.','mail')
 }
 if(station){
  if(index===3)return status('Все клапаны открыты.','wind','ready')+action('purge','Открыть выход '+K('Пробел'),'fan','primary')
  const yes=maze.boards[index].target
  return bulbs(yes,'На щитке')+
   text(solo?'Откройте пульт и повторите узор ламп.':'Штурману нужны номера горящих ламп на щитке.')+
   row(solo?action('plan','Пульт '+K('Tab'),'cog'):action('lampNote','Передать ряд','send-horizontal','tight'),
    action('purge','Продуть '+K('Пробел'),'wind','primary'))
 }
 if(ready)return status('Нужный щиток здесь. Смотрите '+turn+'.','circle-dot','ready')
 if(index>=0&&index>d.done)return status('Рано. Сначала · '+routeNames[d.done]+'.','fan')
 const fan=openSide(maze,d.cell,d.face)?gateOf(maze,d.cell,next):-1
 if(fan>=0)return `<div class="esPressure" id="esPressure" data-fan="${fan}">${I('fan',29)}<div><b>Турбина</b><span id="esWindText"></span></div></div>`
 if(n>1&&!activeAt(x,'escapeWash'))return status('Нужен штурман у стиральной машины.','users-round')
 if(helpLevel(ctx,'tunnel')>=3)return status(walkChoice(d,maze),'route')
 if(d.step<3)return text(solo?'Нажмите <b>Tab</b>, чтобы свериться со схемой шахты.':'У штурмана схема. Передайте ему свои координаты на <b>F</b>.')
 if(d.step<8)return text('Смотрите на стрелки у компаса. Погасшие направления упираются в стену.')
 return ''
}
function cockpit(ctx){
 const {x,n}=ctx,{d,maze,console:atPanel}=here(x),solo=n===1
 const aid=atPanel&&d.done<3?'valves':'tunnel'
 const notice=pilotAction(ctx)
 return `<div class="esDialog esTunnel">
  <div class="esPilotTop">
   ${routeCard(ctx)}
   ${bearing(ctx)}
   <div class="esCrewPanel esViewTools">
    ${action('chase','Вид '+K('V'),'eye','tight')}
    ${solo?action('plan','Схема '+K('Tab'),'map','tight'):action('myHeading','Координаты '+K('F'),'radio','tight')}
   </div>
  </div>
  <div class="esGuided">${assistance(ctx,aid,directionHint(ctx))}</div>
  <div class="esPilotLower">
   ${handling(ctx)}
   <div class="esCrewPanel esPromptStack">${notice}</div>
   ${solo?'':chat(ctx)}
  </div>
 </div>`
}
function hasView(ctx){
 return !!(ctx.id==='vent'&&ctx.x?.duct?.flying&&!ctx.x.duct.mail?.open&&me(ctx)&&!(ctx.n===1&&ctx.local.plan))
}
function sendMove(ctx,move){
 const q=ctx.local.dMoves??=[]
 if(q.length<3)q.push(move)
}
function steer(ctx){
 const c=ctx.local,step=ctx.x.duct.step,now=performance.now()
 if(!hasView(ctx)||document.activeElement?.id==='esType')return
 const q=c.dMoves??=[]
 if(c.waitForMove!=null&&step===c.waitForMove&&now<(c.movedAt??0)+610)return
 const delay=c.dLast%2===1?318:416
 if(now<(c.movedAt??0)+delay)return
 const held=[...ctx.held].find(k=>Object.hasOwn(controls,k))
 let move=q.shift()
 if(move==null&&held&&(controls[held]%2===0||now>(c.movedAt??0)+541))move=controls[held]
 if(move==null)return
 c.dLast=move;c.waitForMove=step;c.movedAt=now
 ctx.send('stride',move)
}
function ductFrame(ctx,dt){
 const {x,g,local:c}=ctx
 if(!hasView(ctx)){
  if($('#esLocator'))mapFrame(ctx)
  return
 }
 c.ductView??=tunnel(ctx)
 c.ductView.update(ctx,dt)
 const read=$('#esPressure')
 if(read){
  const d=x.duct,k=Number(read.dataset.fan),blade=blades(x.seed,k,g.now(),d.boost)
  read.classList.toggle('ready',blade.go)
  data('#esWindText',(blade.go?'Проходите · ':'Подождите · ')+(blade.remaining*.001).toFixed(1)+' с')
 }
 steer(ctx)
}
function disposeView(local){
 if(local?.ductView){
  local.ductView.destroy()
  local.ductView=null
 }
 if(local){local.dMoves=[];local.plan=false;local.waitForMove=null}
}
function directive(ctx,op,a){
 const {x,g,n,id,local:c}=ctx,d=x.duct
 if(op.startsWith('mail'))return mailClick(ctx,op,a)
 if(op==='shut'){g.dismiss();return}
 if(d.caught<2)return laundryClick(ctx,op,a)
 if(['into','sonar','blower','purge'].includes(op)){
  if(op==='purge')c.ductView?.poke()
  ctx.send(op);return
 }
 if(op==='chase'){c.third=!c.third;return}
 if(op==='plan'&&n===1&&id==='vent'&&d.flying){c.plan=!c.plan;c.dMoves=[];ctx.paint();return}
 if(op==='move'){sendMove(ctx,+a);return}
 if(op==='valve'){ctx.send(op,+a);return}
 if(op==='bearing'){ctx.say('Сообщи секцию и направление. Нажми F в шахте.');return}
 if(op==='chartTo'){
  const u=+a
  if(Number.isInteger(u)&&u>=0&&u<63)ctx.say('По плану лети к секции '+code(u)+'.')
 }
 if(op==='myHeading'){
  ctx.say('Секция '+code(d.cell)+' · смотрю на '+bearings[d.face].toLowerCase()+'.')
  ctx.send('sonar');return
 }
 if(op==='valveNote')ctx.say('На пульте сейчас · '+(lampNames(d.lights).join(', ')||'все погасли')+'.')
 if(op==='lampNote'){
  const board=ductOf(x.seed).boards[d.done]
  if(board)ctx.say('Горят лампы '+lampNames(board.target).join(', ')+'.')
 }
}
export const shaft={
 load:washerRoom,
 panel(ctx){
  if(!shaftPosts.includes(ctx.id)||!ctx.x.ready)return
  const {s,g,id,n,x}=ctx,d=x.duct
  if(d.mail?.open)return mailbox(ctx)
  if(s.vent)return outside(ctx)
  if(!d.ties&&id==='vent')return gratePanel(ctx)
  if(d.caught<2)return laundryPanel(ctx)
  if(id==='vent'&&!me(ctx))return waitForPilot(ctx)
  if(hasView(ctx))return cockpit(ctx)
  return plan(ctx)
 },
 verb(ctx,id){
  if(id==='escapeWash')return !ctx.x.ready?'Проверить путь':ctx.x.duct?.caught===2?'Открыть схему шахты':'Заглянуть в барабан'
  if(id==='vent'&&ctx.x.ready&&ctx.x.duct?.ties)return ctx.s.vent?'Вылететь через шахту':ctx.x.duct.caught<2?'Осмотреть фильтр':'Войти в шахту'
 },
 click:directive,
 key(ctx,code,down){
  const {x,id,local:c}=ctx,d=x.duct
  if(d?.mail?.open)return mailKey(ctx,code,down)
  if(!d||ctx.s.vent||!d.ties&&id==='vent')return
  if(d.caught<2)return laundryKey(ctx,code,down)
  if(!d.flying)return
  const solo=ctx.n===1,pilot=me(ctx)
  if(pilot&&hasView(ctx)&&Object.hasOwn(controls,code)){
   if(down)sendMove(ctx,controls[code])
   return true
  }
  if(code==='KeyE'&&pilot&&inOffice(x)){if(down)mailClick(ctx,'mailOpen');return true}
  const hot=pilot?{KeyV:'chase',KeyF:'myHeading',Tab:'plan',Space:'purge',KeyE:solo&&!c.plan&&d.done<3?'plan':'purge'}:{KeyF:'sonar',Space:'blower'}
  const op=hot[code]
  if(!op)return
  if(op==='plan'&&!solo)return true
  if(down)directive(ctx,op)
  return true
 },
 frame(ctx,dt){
  const d=ctx.x.duct
  if(d?.mail?.open)return mailFrame(ctx)
  if(!d||ctx.s.vent)return
  if(d.caught<2)return laundryFrame(ctx)
  ductFrame(ctx,dt)
 },
 state(ctx,prev){
  const {x,local:c}=ctx
  if(!prev.escape?.duct)return
  const before=prev.escape.duct,d=x.duct
  if(before.mail?.count!==d.mail?.count)delete c.postPage
  if(d.mail?.open)c.dMoves=[]
  if(ctx.s.vent){disposeView(c);return}
  if(before.done!==d.done){c.plan=false;c.tips.open=''}
  if(before.caught!==d.caught||before.gone.length!==d.gone.length)c.tips.open=''
  if(d.step!==before.step&&Math.abs(d.step-before.step)>1)c.dMoves=[]
 },
 view(ctx){if(hasView(ctx))return ctx.local.ductView},
 receive(ctx,m){
  if(m.t==='esGust'){if(m.by===ctx.g.id){ctx.local.gust=ctx.g.t+.36;sfx('fail',0,.6)}return true}
 },
 dismiss(ctx){disposeView(ctx.local)},
 clear(g,local){disposeView(local)}
}
