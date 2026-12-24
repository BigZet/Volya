import {I,K,safe,$,action,small,plate,row,pair,tag,text,status,track,shell,postNames,data} from './escapeUI'
import {courses,ingredients,tint,cooks,maxY} from './escapePlatterRules.js'
import {platterView} from './escapePlatterView'
import {sfx} from './sound'

const radio='radio',pot='pot'
function titleOf(ctx,k){
 const p=ctx.g.players.get(k)
 return p?safe(p.name):'Нужен игрок'
}
function station(ctx){
 const d=ctx.x.platter
 return {dj:d.roles[0]===ctx.g.id,chef:d.roles[1]===ctx.g.id,other:d.roles[0]!==ctx.g.id&&d.roles[1]!==ctx.g.id}
}
const score=n=>n>0?n:'—'
function courseButtons(d){
 return '<div class="esDishes">'+courses.map(({name,time,order,desc},i)=>`<button class="esMenuItem ${d.level===i?'on':''}" data-do="escape.course.${i}">
  <b>${i+1}</b><div><span>${name}</span><small>${order} кусочков · ${time} с · ${desc}</small></div>
  <div><span>${I('feather',14)} ${score(d.personal[i])}</span><span>${I('users-round',14)} ${score(d.together[i])}</span></div>
 </button>`).join('')+'</div>'
}
function sign(d){
 const h=d.summary
 if(!h)return `<div class="esSingle"><div><b>Обед</b><em>на &nbsp;33⅓</em></div><span><strong>17</strong> сторона А</span><i></i></div>`
 return `<div class="esProofMeal">
  <span>${I(h.won?'trophy':'alarm-clock',27)} <b>${h.won?'Кушать подано!':'Кухня закрывается'}</b></span>
  <strong>${h.score} <em>очков</em></strong>
  <span>${h.newBest?'Новый рекорд · ':''}${h.done} из ${courses[h.level].order} в рецепте · серия ${h.streak} · с отскоком ${h.bonus}</span>
 </div>`
}
function lobby(ctx){
 const {x,g,id,s}=ctx,d=x.platter,{roles}=cooks(x)
 const seated=roles.includes(g.id),joint=roles.every(Boolean)
 const ready=d.locked.includes(g.id),isDj=id===radio
 const who=isDj?pot:radio
 const slot=roles[isDj?1:0]
 const duo=joint?status(titleOf(ctx,slot)+(d.locked.includes(slot)?' готов к обеду.':' выбирает сложность.'),'users-round',d.locked.includes(slot)?'ready':''):
  row(track(isDj?'Найти кастрюлю':'Найти проигрыватель',[who],isDj?'cooking-pot':'disc-3'))
 const mode=seated?(joint?action('cook',ready?'Отменить готовность':'Я на месте','check','primary fill'):
  action('practice','Играть за двоих','play','primary fill')):status('У пульта уже есть птица. С началом игры будет видно поле.','feather')
 const switchLabel=isDj?(s.music?'Выключить музыку':'Включить музыку'):'Тюкнуть по кастрюле'
 const legend=plate(
  text('<b>Диджей</b> ждёт, пока прицел повернётся к кастрюле, и запускает нужную еду на '+K('1')+K('2')+K('3')+'.')+
  text('<b>Повар</b> один видит рецепт. '+K('F')+' передаёт заказ. На '+K('W')+K('S')+' двигайте кастрюлю и ловите еду.')+
  status('Готовьте по порядку. За рикошеты и точные попадания дают больше очков.','disc-3')
 )
 return shell(ctx,{
  ico:'disc-3',title:'Дискотека в кастрюле',kicker:'Квартира · Кухонный турнир',
  top:action('vinyl',switchLabel,isDj?(s.music?'volume-x':'volume-2'):'drum','tight'),
  body:pair(sign(d)+courseButtons(d),legend+duo+row(mode)),stations:[radio,pot],
  footer:'За двоих · заказ виден сразу'
 })
}
function serving(ctx){
 const {x,g,local:c}=ctx,d=x.platter,r=station(ctx)
 c.platterView??=platterView(ctx)
 const left=`<div class="esReceiptFood">${ingredients.map((name,i)=>`<button class="esShotKey" data-do="escape.shoot.${i}" style="--ink:${tint[i]}" ${r.dj?'':'disabled'}>
  ${K(i+1)}<i class="esVeg meal${i}"></i><b>${name}</b></button>`).join('')}</div>`
 const right=r.chef?`<div class="esPotMove"><span>Кастрюля</span>${action('raise',K('W'),'arrow-up','tight')+action('lower',K('S'),'arrow-down','tight')}</div>`:tag('Повар · '+titleOf(ctx,d.roles[1]),'chef-hat')
 const request=r.chef&&!r.dj||r.other&&ctx.id===pot?action('request',K('F')+' Заказ','send-horizontal','tight'):''
 const desc=r.chef&&r.dj?'Повар и диджей':r.dj?'Диджей':r.chef?'Повар':'Зритель'
 return `<div class="esTunnel esMixer">
  <div class="esTrackPan"></div>
  <div class="esMixTop">
   <div class="esCrewPanel esNameMeal"><div class="esBrow">${I('disc-3',15)} ${desc}</div><strong>${courses[d.level].name}</strong></div>
   <div class="esCrewPanel esOrderLight"><div><small>Заказ</small><b id="esChefWants">Ждём</b></div>${request}</div>
   <div class="esCrewPanel esCounterMeal">
    <span><b id="esSec">—</b> сек</span>
    <span><b id="esTotal">0</b> / ${courses[d.level].order}</span>
    <span><b id="esScore">0</b> очк.</span>
   </div>
  </div>
  <div class="esRingIntro" id="esRoundStart">3</div>
  <div class="esRingPoint" id="esResultText"></div>
  <div class="esMixBottom">
   ${r.dj?left:tag('Диджей · '+titleOf(ctx,d.roles[0]),'disc-3')}
   <span id="esPanTip"></span>
   ${right}
  </div>
 </div>`
}
function close(c){
 c.platterView?.dispose()
 delete c.platterView;delete c.panAxis;delete c.panMouse;delete c.panHeld;delete c.menuLine
}
function cue(ctx,k){
 const {x,local:c,g,send}=ctx
 const table=x.platter
 if(g.now()<table.started||c.meal?.food||!station(ctx).dj)return
 send('shoot',k)
}


function aimAt(ctx){
 const {local:c}=ctx
 const area=$('.esTrackPan')
 if(!area||area.attached)return
 area.attached=true
 for(let [id,axis]of [['raise',1],['lower',-1]]){
  const btn=$('[data-do="escape.'+id+'"]')
  if(!btn)continue
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);c.panHeld=axis}
  btn.onlostpointercapture=()=>{c.panHeld=0}
 }
 let owner
 const position=e=>{
  if(e.pointerId!==owner||!c.platterView)return
  c.panMouse=c.platterView.pointer(e.clientX,e.clientY)
 }
 area.onpointermove=position
 area.onpointerdown=e=>{
  e.preventDefault();owner=e.pointerId;area.setPointerCapture(owner);position(e)
 }
 area.onlostpointercapture=()=>{owner=undefined}
}
function steer(ctx,r){
 if(!r.chef)return
 aimAt(ctx)
 const {held:h,g,local:c,send}=ctx
 const axis=c.panHeld||(h.has('KeyW')||h.has('ArrowUp')?1:0)-(h.has('KeyS')||h.has('ArrowDown')?1:0)
 if(axis!==(c.panAxis||0)||axis&&g.t-(c.panAt||0)>.36){
  c.panAxis=axis;c.panAt=g.t
  send('pan',axis);delete c.panMouse
 }else if(!axis&&c.panMouse!=null&&(!c.railAt||g.t-c.railAt>.078)){
  c.railAt=g.t;send('rail',c.panMouse);delete c.panMouse
 }
}
function refresh(ctx,dt){
 const {x,g,local:c}=ctx,d=x.platter
 if(!d?.started)return
 const m=c.meal,r=station(ctx)
 if(m?.round!==d.round)return
 const now=Math.max(-20,(g.now()-d.started)/1000)
 steer(ctx,r)
 c.platterView?.update(ctx,m,Math.max(0,now),dt)
 const wants=$('#esChefWants'),k=m.order?.[m.done]??m.flag
 if(wants)wants.style.color=tint[k]||'#fff8dd'
 data('#esChefWants',ingredients[k]||(r.dj?'Ждите повара':'Повар выбирает'))
 data('#esRoundStart',now>=0?'':Math.max(1,Math.ceil(-now)))
 data('#esSec',Math.max(0,Math.ceil(courses[d.level].time-Math.max(0,now))))
 data('#esTotal',m.done);data('#esScore',m.score)
 const bits=c.menuLine
 data('#esResultText',bits&&bits.until>g.t?bits.text:'')
 for(let key of document.querySelectorAll('.esShotKey'))key.disabled=!r.dj||!!m.food||now<0||m.elapsed<m.until
 let tip=''
 if(r.other)tip='Смотрите за траекторией'
 else if(m.food)tip=r.chef?'Ведите кастрюлю за едой':'Летит '+ingredients[m.food.k].toLowerCase()+'!'
 else if(r.chef&&!r.dj)tip=m.flag>=0?'Заказ передан':'Передайте заказ на F'
 else tip='Цельтесь и запускайте еду на 1, 2 или 3'
 data('#esPanTip',tip)
}
const titles={caught:'Есть!',wrong:'Лишний ингредиент',miss:'На пол!'}
export const platter={
 verb(ctx,id){if([radio,pot].includes(id))return id===radio?'Сесть за вертушку':'Взяться за кастрюлю'},
 panel(ctx){
  if(ctx.dialog!=='escapePlatter')return
  return ctx.x.platter?.started?serving(ctx):lobby(ctx)
 },
 click(ctx,op,a){
  if(op==='shoot')cue(ctx,+a)
  else if(['request','cook','vinyl','practice'].includes(op))ctx.send(op)
  else if(op==='course')ctx.send(op,+a)
 },
 key(ctx,k,down){
  if(!ctx.x.platter?.started)return
  if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(k))return true
  if(k==='KeyF'){
   if(down&&ctx.id===pot)ctx.send('request')
   return true
  }
  if(/^Digit[123]$/.test(k)){
   if(down)cue(ctx,+k.at(-1)-1)
   return true
  }
 },
 state(ctx,prev){
  const {x,local:c}=ctx,d=x.platter,before=prev.escape?.platter
  if(!d?.started){close(c);return}
  if(d.started===before?.started&&d.roles.join()===before.roles.join())return true
  c.panAxis=undefined;c.panHeld=undefined;delete c.panMouse
 },
 receive(ctx,m){
  if(m.t!=='esPlatter')return
  const {g,local:c}=ctx
  if(ctx.dialog!=='escapePlatter')return true
  c.meal=m
  c.platterView?.event(m.ev,g.t)
  const hit=titles[m.ev]
  if(hit){
   c.menuLine={text:m.ev==='caught'?hit+' × '+m.streak:hit,until:g.t+.73}
   sfx(m.ev==='caught'?'catch':'fail',0,.57)
  }else if(m.ev==='toss')sfx('jump',0,.36)
  else if(m.ev==='order')sfx('tick',0,.58)
  return true
 },
 frame(ctx,dt){refresh(ctx,dt)},
 view(ctx){return ctx.local.platterView},
 dismiss(ctx){close(ctx.local);delete ctx.local.meal},
 clear(g,c){close(c);delete c.meal}
}
