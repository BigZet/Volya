import {I,K,safe} from './ui'
import {raidTitle,routes,bells,gameClock,itemCount,flatGap,basket,dropPosition,bound,hopHint,lead,raidDock} from './raidRules'
import {furniture,groundMarks,floorRoute} from './raidRoad'
import {chapters,ticket,rider} from './raidDesk'

const stamp=(el,html='')=>{if(el._rs!==html){el._rs=html;el.innerHTML=html}}
const key=(id,name)=>'<span>'+K(id)+' '+name+'</span>'
const cmd=(id,name,action)=>'<button data-do="raid:'+action+'">'+key(id,name)+'</button>'
const small=(icon,txt)=>'<span>'+I(icon,15)+txt+'</span>'
const times=s=>Math.ceil(Math.max(0,s)*.001)+' с'
const metre=m=>(m).toFixed(1).replace('.',',')+' м'
const pad=(s,n=2)=>String(s).padStart(n,'0')
const wagonName=(d,id)=>safe(rider(d,id)?.name||'Стая')
const notes={
 relay:'Прыгайте с катушек и передайте три детали пылесосу.',
 road:'На пылесосе к мастерской, затем под кухонный кран.',
 manifest:'Откройте пульт на кухне и восстановите порядок банок.',
 crane:'С опоры крана погрузите в корзину по одной три банки.',
 getaway:'Отметьтесь у двери, у клетки и в доке у окна.'
}
const letter=(text,icon='map-pin')=>'<div class="rsCueText">'+I(icon,19)+'<b>'+text+'</b></div>'
const setting=(d,phase)=>d.phase===phase

// North is always the window. Keep the plywood surfaces in the same
// orientation while the pilot turns. The dashed route is floor-safe.
class Radar{
 constructor(canvas){
  this.canvas=canvas
  this.ctx=canvas.getContext('2d')
  this.last=0;this.next=0;this.path=[]
 }
 draw(d,u,now){
  if(now<this.last)return
  this.last=now+49
  const {q,yaw}=d.ride
  const c=this.ctx
  const crane=d.phase==='crane',loose=d.items.find(it=>it.mode==='lost')
  const target=loose?.q||(crane?null:bells[d.bell]?.pos)
  const scale=27
  if(target&&(now>this.next||this.goal!==target)){
   this.goal=target;this.next=now+466
   this.path=floorRoute(q,target)
  }
  c.setTransform(1,0,0,1,0,0)
  c.clearRect(0,0,this.canvas.width,this.canvas.height)
  c.translate(160,134)
  c.scale(scale,scale)
  const dot=(p,r,col)=>{
   c.beginPath();c.arc(p[0],p[2],r,0,Math.PI*2);c.fillStyle=col;c.fill()
  }
  const route=(list,w,col,close=false)=>{
   c.beginPath()
   for(let i=0;i<list.length;i++){
    const p=list[i];if(i)c.lineTo(p[0],p[2]);else c.moveTo(p[0],p[2])
   }
   if(close){c.closePath();c.fillStyle=col;c.fill()}
   else{c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  }
  c.strokeStyle='#638981';c.lineWidth=.04;c.strokeRect(-5.443,-4.454,10.902,8.883)
  c.fillStyle='#ffe2a5';c.fillRect(-1.291,-4.454,1.96,.053)
  c.fillStyle='#57716b'
  for(const [x,z,r,b]of furniture)c.fillRect(x,z,r-x,b-z)
  for(const [i,p]of groundMarks.entries()){
   if(d.presses[i].done)continue
   c.fillStyle='#b1906559';c.fillRect(p.x-p.w*.5,p.z-p.d*.5,p.w,p.d)
   c.strokeStyle='#bc9f6b';c.strokeRect(p.x-p.w*.5,p.z-p.d*.5,p.w,p.d)
  }
  if(target){
   c.setLineDash([.18,.19])
   route([q,...this.path.slice(1)],.067,'#ffdea4')
   c.setLineDash([])
   dot(target,.58+.077*Math.sin(now*.006),'#fdd98638')
   dot(target,.228,'#ffd182')
  }
  for(const p of d.items)if(p.mode==='lost')dot(p.q,.198,'#ff8559')
  if(d.cat){
   const cat=d.cat,point=cat.q
   if(cat.phase==='watch')dot(cat.aim,.63,'#ff5b4694')
   dot(point,.201,'#ff8864')
   for(const side of [-1,1])route([lead(point,cat.yaw,side*.198,0,.239),point,lead(point,cat.yaw,side*.199,0,-.055)],0,'#ff8864',true)
  }
  const tail=basket(d.ride)
  route([tail,q],.094,'#9bccc4');dot(tail,.173,'#79bbad')
  dot(q,.392,'#0e2426')
  route([lead(q,yaw,-.279,0,-.267),lead(q,yaw,0,0,.495),lead(q,yaw,.279,0,-.267),q],0,'#9fffe6',true)
 }
}

function info(m,now){
 const {d,u,preview}=m,phase=d.phase,select=m.selected
 const i=chapters.findIndex(([id])=>id===phase)
 const [_,name,icon]=chapters[i]||['','Рейс','ticket']
 const label='<span class="rsFlightNum">'+I(icon,16)+' '+pad(i+1)+' / 05 &nbsp; '+name+'</span>'
 let title=notes[phase],detail='',progress=''
 const robot=d.ride,crew=robot.slots
 const free=d.items.find(item=>item.mode==='lost')
 if(u.mount==='hop'){
  const group=d.tracks[u.route]
  title=routes[u.route].thing+' · '+u.at+' / 4'
  detail=group.hold>now?'Качели держит '+wagonName(d,group.heldBy)+' · '+times(group.hold-now):'Удерживайте пробел. На зелёной дуге отпустите.'
 }else if(u.item>=0){
  title=u.item<3?routes[u.item].thing+' в клюве':'Банка в клюве'
  detail='Летите к '+(u.item<3?'пылесосу':'корзине')+' или передайте груз напарнику с пустым клювом.'
 }else if(phase==='relay'){
  const count=itemCount(d,true)
  const pace=d.tracks[select]
  const available=d.items.some(it=>it.id<3&&it.mode==='post')
  title=available?'На катушку · '+routes[select].name:'Верните детали на базу'
  detail=free?'На полу лежит '+routes[free.id].thing.toLowerCase()+'. Подберите её на E.':available?
   (pace.user?'Помогите напарнику, придержите качели у катушки.':'С катушки доберитесь до детали. Доставьте её на базу у окна.'):'Ускорьте доставку, перехватите груз в воздухе.'
  progress='<div class="rsLoad">'+routes.map((r,j)=>{
   const {mode}=d.items[j]
   return '<i class="'+(mode==='stored'?'loaded':mode==='post'&&j===select?'next':'')+'" style="--label:'+r.tone+'">'+I(mode==='stored'?'check':r.icon,16)+r.thing+'</i>'
  }).join('')+'</div>'
 }else if(phase==='manifest'){
  const called=d.desk?.users.length
  title=called?'Подключитесь к пульту':'Найдите пульт крана'
  detail=called?'Нажмите E, чтобы получить свою тетрадь из любой комнаты.':'Пульт у основания крана на кухне. Нужна только одна птица, остальные подключатся издалека.'
 }else if(phase==='crane'){
  const active=d.items.some(it=>it.mode==='sling'||it.mode==='stock')
  title=active?'Погрузка · '+itemCount(d)+' / 3':'Верните пропажу в прицеп'
  if(u.mount==='hoist')detail=active?'Выдвиньте стрелу над прицепом. Цельтесь зелёным крестиком в корзину.':'Сойдите с крана и заберите банки на полу.'
  else if(free)detail='Подберите банку клювом или подъедьте к ней на пылесосе и нажмите R.'
  else if(!d.hook.operator)detail='Пульт крана рядом. Оставьте прицеп на месте или попросите коллегу подвезти его.'
  else detail='Кран ведёт '+wagonName(d,d.hook.operator)+'. Можно выровнять прицеп под крюком или отвлечь кота.'
 }else{
  const stop=bells[d.bell]
  title=free?'Верните банку':stop.name+' · '+metre(flatGap(stop.pos,robot.q))
  detail=free?'Заберите её клювом или подъедьте на пылесосе и нажмите R.':
   u.mount==='drive'?'Остановитесь в кольце на полсекунды. На газете подпрыгните.':
    (crew.length===0?'Садитесь на пылесос. '+stop.text+'.':crew.length===1?'Станьте мотористом на свободном сиденье или отвлеките кота клубком.':'Оба сиденья заняты. Отвлекайте кота в стороне от маршрута.')
  progress='<div class="rsStops">'+bells.map((p,j)=>'<i class="'+(d.bell>j?'done':d.bell===j?'next':'')+'">'+
   (d.bell>j?I('check',14):numStop(j))+'</i>').join('')+
   '<b>'+I('fish',16)+itemCount(d)+' / 3</b></div>'
 }
 return label+'<strong>'+title+'</strong><p>'+detail+'</p>'+progress
}
const numStop=i=>String(i+1)
const crewGauge=(d,u,now)=>{
 const c=d.cat,alert=['watch','leap','hunt'].includes(c?.phase)
 const state={rest:'дремлет',patrol:'на обходе',toy:'играет',watch:'готов к прыжку',leap:'прыгает',bat:'шипит',hunt:'идёт на шум'}
 const reason=u.lure>now?times(u.lure-now):'Клубок'
 return '<div><b>'+gameClock(now-d.started)+'</b>'+small('users-round',d.crew.filter(p=>!p.offline).length)+'</div>'+
  (c&&d.phase!=='manifest'?'<div class="'+(alert?'hot':'')+'">'+small('cat','Кот '+state[c.phase])+'</div>'+
   '<div class="rsYarn">'+key('F',reason)+'</div>':'')
}
function commands(m,now){
 const {d,u}=m
 let keys=[]
 if(u.mount==='hop')keys=[key('Пробел','Разгон'),key('A / D','Поправка'),key('E','Сойти')]
 else if(u.mount==='drive'){
  if(d.ride.slots[0]===u.id)keys.push(key('A / D','Руль'))
  if(d.ride.slots.length===1||d.ride.slots[1]===u.id)keys.push(key('W / S','Тяга'))
  keys.push(key('Q','Тормоз'),key('Пробел','Подскок'),key('E','Сойти'))
  if(d.items.some(it=>it.mode==='lost'))keys.push(key('R','Магнит'))
 }else if(u.mount==='hoist')keys=[key('W / S','Стрела'),key('A / D','Поворот'),key('Пробел','Сброс'),key('E','Сойти')]
 else if(u.item>=0)keys=[key('E','Бросок'),key('Пробел','Взмах'),key('X','Снижение')]
 else{
  keys=[key('E','Действие')]
  if(d.phase==='relay')keys.push(key('Q','Другая катушка'))
  else if(d.presses.some(p=>!p.done)&&d.phase!=='manifest')keys.push(key('R','Газеты'))
  keys.push(key('Пробел','Взмах'),key('X','Снижение'))
 }
 return keys.join('')+cmd('J','Билет','help')
}
const meter=(prog,color)=>'<div class="rsBar"><i style="width:'+Math.round(100*bound(prog))+'%;background:'+color+'"></i></div>'
const bright='#8bffda',warm='#ffd389',hot='#ff916d'
function control(m,now){
 const {d,u,preview:j}=m
 const {ride}=d
 const title=(a,b,color=warm)=>'<div class="rsScope"><b style="color:'+color+'">'+a+'</b><span>'+b+'</span></div>'
 if(m.fold?.held){
  const {amount}=d.presses[m.fold.i],value=bound((amount[0]+amount[1])/.781)
  return title('Сворачиваем',Math.round(value*100)+' %',bright)+meter(value,bright)
 }
 if(u.mount==='hop'){
  if(u.jump)return ''
  if(!j)return title('Зажмите пробел','Прыжок '+(u.at+1)) +meter(0,warm)
  const advice=hopHint(j)
  const bg=j.good?bright:warm
  return title(j.good?'Отпускайте!':advice,Math.round(j.charge*100)+' %',bg)+meter(j.charge,bg)
 }
 if(u.mount==='drive'){
  const two=ride.slots.length===2,role=two?(ride.slots[0]===u.id?'Рулевой':'Моторист'):'Машинист'
  const warning=ride.heat>.51
  const ready=d.phase!=='crane'&&flatGap(ride.q,bells[d.bell].pos)<(d.hard?.395:.501)
  const state=d.locked?'Стоянка':ready?'Тормозите · Q':warning?'Шумно!':role
  const volume=warning?hot:bright
  return title(state,Math.round(Math.abs(ride.v)*3.6*10)/10+' км/ч',ready?warm:volume)+
   meter(d.locked?(now-d.locked)/482:ride.heat,ready?warm:volume)
 }
 if(u.mount==='hoist'){
  const hook=d.items.some(it=>it.mode==='sling')
  if(!hook)return title(d.items.some(it=>it.mode==='stock')?'Крюк возвращается':'Можно сойти · E','Погрузка')
  const {to}=dropPosition(d.hook),miss=flatGap(to,basket(ride)),safe=miss<(d.hard?.206:.274)
  const bg=safe?bright:warm
  return title(safe?'Сбрасывайте!':'До корзины',Math.round(miss*100)+' см',bg)+meter(1-miss/1.683,bg)
 }
 return ''
}
function cue(m,now){
 const {d,u,target,aim}=m,c=d.cat
 if(u.stunned>now)return letter('Оглушение · '+times(u.stunned-now),'paw-print')
 if(m.volley)return letter(K('P')+' Подбросить клубок · '+(c.play.chain+1)+' / 3','cat')
 if(m.wool)return letter('Отпустите '+K('F')+' · '+metre(flatGap(m.wool.from,m.wool.to)),'target')
 if(c?.phase==='watch'&&(c.id===u.id||c.id==='ride'&&u.mount==='drive')){
  return letter(u.lure>now?'Уходите из круга!':K('F')+' Отвлеките кота!','cat')
 }
 if(u.mount)return ''
 if(m.fold?.held)return letter('Держите '+K('R')+' и идите к дальнему краю','newspaper')
 if(u.item>=0)return aim?letter(K('E')+' Бросить · '+safe(aim.word),'target'):''
 if(target)return letter(K('E')+' '+target.text,'feather')
 if(m.fold)return letter('Зажмите '+K('R')+' у края, чтобы свернуть газету','newspaper')
 return ''
}

export class RailHUD{
 constructor(m){
  this.m=m;this.root=m.g.overlay.root
  this.el=document.createElement('div')
  this.el.id='raidOverlay'
  this.el.hidden=true
  this.el.innerHTML='<div class="rsInfo"></div><div class="rsTop"></div><div class="rsCue"></div>'+
   '<div class="rsPilot"></div><div class="rsKeys"></div><div class="rsNotice"></div>'+
   '<div class="rsRoute"><canvas width="320" height="268"></canvas></div><div class="rsStage"></div>'
  this.root.append(this.el)
  for(const name of ['Info','Top','Cue','Pilot','Keys','Notice','Route','Stage'])this[name]=this.el.querySelector('.rs'+name)
  this.radar=new Radar(this.Route.firstChild)
  this.offer=document.createElement('button')
  this.offer.className='rsInvite'
  this.offer.hidden=true
  this.root.append(this.offer)
  this.ttl=0;this.next=0
 }
 note(txt,icon='info',duration=2210){
  stamp(this.Notice,I(icon,19)+'<b>'+safe(txt)+'</b>')
  this.ttl=this.m.g.now()+duration
  this.Notice.hidden=false
 }
 offerPrompt(){
  const m=this.m,{g}=m
  const enable=!m.busy()&&m.free()&&!g.dialog&&!g.story
  const invite=enable&&m.invitation?.phase!=='result'&&m.invitation
  const near=enable&&m.near
  this.offer.hidden=!near&&!invite
  if(this.offer.hidden)return
  const what=invite?'enter':'open'
  this.offer.dataset.do='raid:'+what
  this.offer.classList.toggle('near',!!near)
  stamp(this.offer,I('ticket',20)+'<span><b>'+raidTitle+'</b><small>'+
   (invite?safe(invite.name)+' · на борту '+invite.n+' / 6':'Кооператив · 1–6 птиц')+'</small></span>'+K(near?'E':'U'))
 }
 set(panel,active){
  this.el.hidden=!active
  this.root.classList.toggle('raid-playing',active)
  this.root.classList.toggle('raid-paper',!!panel&&active)
  this.root.classList.toggle('raid-mounted',!!this.m.u?.mount&&active)
  this.el.className=panel?'rsMenu':''
  this.Stage.hidden=!panel
  if(!panel){stamp(this.Stage);this.panelKey=null}
  this.offer.hidden=true;this.next=0
  if(!active)this.ttl=0
 }
 panel(panel,now){
  const m=this.m,{d,u}=m
  if(!panel||!d||!u)return
  const b=d.desk
  const signature=[panel,m.chapter,m.page,m.slot,m.changed,b?.lock>now,b?.wrong>now].join('|')
  if(this.panelKey===signature)return
  this.panelKey=signature
  const scroll=this.Stage.firstChild?.scrollTop||0
  stamp(this.Stage,ticket(m,panel,now))
  if(this.Stage.firstChild)this.Stage.firstChild.scrollTop=scroll
 }
 update(now){
  const m=this.m,{d,u}=m
  this.Notice.hidden=now>this.ttl
  if(!d||!u){this.offerPrompt();return}
  if(m.sheet){this.panel(m.sheet,now);return}
  const drive=u.mount==='drive'
  this.Route.hidden=!drive
  if(drive)this.radar.draw(m.visual||d,u,now)
  if(now>this.next){
   this.next=now+95
   stamp(this.Info,info(m,now))
   stamp(this.Top,crewGauge(d,u,now))
   stamp(this.Keys,commands(m,now))
  }
  stamp(this.Pilot,control(m,now))
  stamp(this.Cue,cue(m,now))
 }
 destroy(){
  this.set('',false)
  this.offer.remove()
  this.el.remove()
 }
}
