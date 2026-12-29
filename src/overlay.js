import * as T from 'three'
import {V} from './geo'
import {windGauge} from './windSight'
import {clamp,sites,hint,zoneNames,pairIds,birds,available,partIds,beadColors,beadIcons,rings,isCage} from './shared'
import {$,I,K,face,square,toast,prefs,safe,mmss} from './ui'
import {heights} from './flight'

export const compass=['Север','Восток','Юг','Запад']
const metres=d=>d<1?Math.round(d*100)+' см':(d<10?d.toFixed(1).replace('.',','):Math.round(d))+' м'
const point=(v,s=1)=>Math.round(v*s)
const icons=['fence','building-2','tree-palm']
const verb={
 toy:'Осмотреть подвеску',lock:'Сыграть мелодию',latch:'Потянуть засов',weight:'Поднять противовес',seed:'Клевать семечки',water:'Попить воды',
 phone:'Позвонить курьеру',remote:'Включить рыбок',handle:'Взять ручку',food:'Клюнуть фрукт',panel:'Соединить контакты',window:'Открыть окно',bag:'Залезть в сумку',vent:'Осмотреть решётку',bench:'Осмотреть верстак',date:'Устроить свидание',nest:'Свить гнездо',radio:'Поставить пластинку',pot:'Поиграть на кастрюле',bath:'Искупаться',post:'Прочитать открытку',ball:'Покатать мяч',switch:'Щёлкнуть выключателем',tree:'Сесть в гнездо',spring:'Освежиться',flower:'Попробовать нектар'}
const pointer=window.matchMedia('(pointer: coarse)').matches
function caption(id,s){
 if(id==='window'&&s.window)return 'Вылететь через окно'
 if(id==='vent'&&s.vent)return 'Нырнуть в вентиляцию'
 if(id==='radio'&&s.music)return 'Остановить пластинку'
 if(id==='date'&&s.pairs.includes(2))return 'Побыть вместе'
 if(id==='nest'&&s.pairs.includes(1))return 'Отдохнуть в гнезде'
 if(id==='bench'&&s.secret)return 'Осмотреть ключ'
 if(id==='bench'&&s.parts.length===3)return 'Собрать ключ'
 if(id.startsWith('vane'))return 'Повернуть флюгер'
 if(id.startsWith('plume'))return 'Взять золотое перо'
 if(id.startsWith('fruit'))return 'Съесть маракуйю'
 if(id.startsWith('twig'))return 'Поднять веточку'
 if(partIds.includes(id))return 'Взять деталь'
 if(id==='tree'&&s.finished)return 'Вспомнить путешествие'
 return verb[id]||sites[id].title
}
export class Overlay{
 constructor(game){
  this.game=game;this.root=$('#hud')
  this.root.innerHTML=
  '<div id="worldPins"></div><div class="vignette-game"></div>'+
  '<button class="goal" data-do="journal"><span class="chapter"></span><strong class="current"></strong><small class="taskinfo"></small></button>'+
  '<div class="gameTools"><div class="portraits"></div><button data-do="invite" class="joinPin" title="Код и ссылка">'+I('users-round',18)+'<b></b>'+I('link-2',16)+'</button>'+square('pause','pause','Меню  ·  Esc')+'</div>'+
  '<button id="profileQuick" data-do="profile" aria-label="Уровень и запасы · I" title="Уровень и запасы · I"></button><div class="gainInfo"></div>'+
  '<div id="timeline"></div><div id="aim"><i></i></div><button id="focus" data-do="use"></button>'+
  '<div class="captions"></div><div class="log"></div><div id="guideLine"></div>'+
  '<button id="talent" data-do="ability"><i class="charge"></i><div class="identity"></div><span class="skillName"></span><span class="meter"><i></i></span></button>'+
  '<div class="hotkeys"><button data-do="journal">'+K('J')+' Задачи</button><button data-do="sense">'+K('Tab')+' Чутьё</button><button data-do="emote">'+K('G')+' Общение</button><button data-do="view">'+K('V')+' Камера</button></div>'+
  '<div id="weather"></div><button id="departure" data-do="stay"></button><div id="storm"></div>'+
  (pointer?'<div id="touch"><div id="joy"><i></i></div><div class="touch-alt"><button data-fly="up">'+I('chevrons-up',32)+'</button><button data-fly="down">'+I('circle-arrow-down',26)+'</button></div>'+square('peck','wheat','Клюнуть','touch-peck')+square('view','camera','Камера','touch-cam')+square('emote','smile','Общение','touch-emoji')+'</div>':'')
  this.root.className=pointer?'touch':''
  this.anchors=new Map();this.tips=new Map()
  this.pins=$('#worldPins');this.chats=$('.log');this.status=$('#timeline')
  this.key=$('#focus');this.centre=$('#aim');this.talent=$('#talent')
  this.small=$('#guideLine');this.caption=$('.captions')
  this.goal=$('.goal');this.zone='';this.goalTitle='';this.prevItem='x';this.ring=-1
 }
 onZone(){
  this.anchors.clear();this.pins.replaceChildren();this.ring=-1
  this.goalTitle=this.prevItem='x';this.age=0
  this.paint()
 }
 paint(){
  const g=this.game,s=g.s
  if(!s)return
  $('.joinPin b').textContent=g.code
  const people=[...g.players.values()]
  $('.portraits').innerHTML=people.filter(p=>p.id!==g.id).map(p=>'<span title="'+safe(p.name)+'">'+face(p.bird,'',p.skin)+'</span>').join('')
  const b=birds[g.b]
  const el=this.talent
  el.style.setProperty('--tint',b.color)
  $('.identity').innerHTML=face(g.b,'',g.skin)+I(b.icon,19)
  $('.skillName').innerHTML='<strong>'+b.title+'</strong><span class="skillTime"></span>'
 }
 label(text,secs=2.1){
  if(!prefs.subtitles)return
  this.caption.textContent=text;this.caption.classList.add('show');this.expire=performance.now()+secs*1000
 }
 chat(name,text){
  let p=document.createElement('p')
  p.innerHTML='<b>'+safe(name)+'</b> '+safe(text)
  this.chats.append(p)
  while(this.chats.children.length>5)this.chats.firstChild.remove()
  setTimeout(()=>p.classList.add('fade'),7500);setTimeout(()=>p.remove(),8100)
 }
 flash(){let el=$('#storm');el.getAnimations().forEach(a=>a.cancel());el.animate([{opacity:1},{opacity:0}],{duration:850})}
 pin(id,pos,icon,text,kind,far=false){
  const g=this.game,cam=g.cam
  let record=this.anchors.get(id)
  if(!record){
    const el=document.createElement('div')
    this.pins.append(el)
    record={el};this.anchors.set(id,record)
  }
  let q=V(...pos).applyMatrix4(cam.matrixWorldInverse)
  const behind=q.z>-.01
  if(behind)q.z=-Math.max(.01,q.z)
  q.applyMatrix4(cam.projectionMatrix)
  let sx=q.x,sy=-q.y,off=Math.abs(sx)>.893||Math.abs(sy)>.764||behind
  if(off&&!far)return
  // Do not pin the cage exit over the bird's back as it flies through.
  if(id==='outside'&&!off&&g.flight.subject&&Math.abs(sx)<.153&&sy>-.084&&sy<.825)return
  const el=record.el
  let dir=0
  if(off){
   if(behind&&Math.abs(sx)<.69&&Math.abs(sy)<.78)sx=sx<0?-.99:.99
   dir=Math.atan2(sy*g.height,sx*g.width)
   let scale=Math.min(.901/(Math.abs(sx)||.0001),.695/(Math.abs(sy)||.0001))
   sx*=scale;sy*=scale
  }
  let px=(1+sx)*g.width*.5,py=(1+sy)*g.height*.5
  if(!this.goal.hidden&&px<this.goalX&&py<this.goalY){
   if(!off&&!far)return
   if(px/this.goalX>py/this.goalY&&this.goalX<g.width*.53)px=this.goalX+.5
   else py=this.goalY+.5
  }
  if(!off&&kind==='tag'&&!far){
    if(this.occupied.some(([x,y])=>Math.abs(px-x)<104&&Math.abs(py-y)<45))return
    this.occupied.push([px,py])
  }
  const code=icon+':'+kind+':'+off
  if(record.code!==code){
    record.code=code
    el.className='pin '+kind+(off?' rim':'')
    el.innerHTML='<span>'+I(icon,kind==='person'?13:17)+'</span><small></small>'+(off?'<i>'+I('chevron-right',20)+'</i>':'')
    record.label=el.querySelector('small')
  }
  const name=off&&kind!=='person'?(kind==='ring'?text:''):text
  if(record.label.textContent!==name)record.label.textContent=name
  if(off)el.lastElementChild.style.transform='rotate('+dir+'rad) translateX(23px)'
  el.style.transform='translate3d('+Math.round(px)+'px,'+Math.round(py)+'px,0) translate(-50%,-50%)'
  record.live=true
 }
 scan(dt=0){
  const g=this.game,{s,cam,flight:f}=g
  if(!f||!cam)return
  const busy=g.party?.busy?.()||g.pitch?.busy?.()||g.rides?.busy?.()||g.alley?.busy?.()||g.quay?.busy?.()||g.town?.busy?.()||false
  if(this.goal.hidden!==busy)this.goal.hidden=busy
  const now=g.now(),sense=g.sense||g.senseEnd>g.t
  let [title,subline,ids]=hint(s)
  if(!s.zone&&!s.open&&s.held>now){
   title=s.by===g.id?'Держите кольцо':'Быстро к засову'
   subline='Осталось '+Math.ceil((s.held-now)/1000)+' с. '+(s.by===g.id?'Друг может открыть дверцу.':'Потяните засов под колокольчиками.')
   ids=['latch']
  }
  if(!s.zone&&s.open&&!s.escape?.shop&&s.escape?.branch!=='courier'&&s.delivery&&s.delivery<=now&&!s.window&&!s.vent){title='Курьер у двери';subline='Заберитесь в большую сумку в прихожей.'}
  if(s.zone===0&&s.open&&!s.delivery&&!s.window&&!s.vent&&f.caged){
    title='Вылетите из клетки';subline=pointer?'Взмахните крыльями и летите в открытый проём.':'Смотрите в проём, удерживайте W и нажмите пробел.';ids=[]
  }
  if(s.zone===0&&s.open&&!s.escape&&!s.delivery&&!s.window&&!s.vent&&!f.caged&&!s.power&&!s.handle&&s.distracted<=now){
   if(g.b===3){title=s.addressKnown?'Закажите доставку':'Узнайте адрес';subline=s.addressKnown?'Используйте голос у телефона рядом с диваном.':'Прочтите открытку на стене у входной двери.';ids=[s.addressKnown?'phone':'post']}
   if(g.b===4||g.b===5){title='Осмотрите вентиляцию';subline='Снимите решётку над кухней способностью Q.';ids=['vent']}
  }
  if(s.zone===1&&s.beacon&&s.vanes.every(Boolean)){title='Через перевал  ·  '+s.rings+'/'+rings.length;subline='Пролетайте сквозь кольца по очереди.'}
  if(!s.zone&&(s.open?!f.caged:s.held<=now))[title,subline,ids]=g.escape?.hint?.()||[title,subline,ids]
  if(!s.zone&&!s.open&&!s.seen&&!s.solved&&!s.held&&g.t>3.1&&g.t<15.5){subline='Слева зашифрована мелодия. А справа можно выбить замок с качелей.'}
  let priority=g.hook('objective')
  if(priority)[title,subline,ids]=priority
  if(g.track?.length&&!(!s.zone&&s.held>now&&!s.open)){
   const set=g.track.filter(id=>available(id,s))
   if(set.length){
    const sameTask=set.length===1&&ids.includes(set[0])||set.some(i=>priority?.[2]?.includes(i))
    ids=set
    if(!sameTask){
      title=g.trackName
      subline=g.following?.list===g.track?g.following.text:'Метки подскажут путь. Снять их можно в дневнике на J.'
    }
   }
   else {g.track=null;g.trackName='';g.following=null}
  }
  if(!busy&&g.cargo?.hint?.())[title,subline,ids]=g.cargo.hint()
  const goalKey=s.zone+title+subline
  if(goalKey!==this.goalTitle){
   this.goalTitle=goalKey
   $('.chapter').innerHTML=I(icons[s.zone],15)+'Глава '+(s.zone+1)+'<i></i>'+(!s.zone&&!s.open?'Клетка':zoneNames[s.zone])+(!pointer?K('J'):'')
   $('.current').textContent=title;$('.taskinfo').textContent=subline
  }
  if(this.goalBounds!==goalKey||g.width!==this.goalWidth){
   this.goalBounds=goalKey;this.goalWidth=g.width
   this.goalX=this.goal.offsetLeft+this.goal.offsetWidth+29
   this.goalY=this.goal.offsetTop+this.goal.offsetHeight+27
  }
  for(let p of this.anchors.values())p.live=false
  this.root.classList.toggle('gripping',!!f.seat?.cling)
  if(this.chase!==f.subject){this.chase=f.subject;this.root.classList.toggle('chase',!!this.chase)}
  this.root.classList.toggle('rear',!!f.subject&&f.frontAngle==null)
  if(this.centre.hidden!==(prefs.cam===2))this.centre.hidden=prefs.cam===2
  this.occupied=[]
  let best=999,focus=null
  const sight=g.aimCam,look=sight.getWorldDirection(V()),draw=[]
  if(!busy)for(let site of Object.values(sites)){
   const {id,title,icon}=site
   const location=s.freight?.[id]?.pos
   if(location)site={...site,pos:location}
   const pos=site.pos
   if(site.zone!==s.zone||!available(id,s)||g.hook('hide',id))continue
   if(id==='bag'&&s.delivery>now)continue
   if(!s.zone&&s.open&&!f.caged&&isCage(id)&&!sense)continue
   let point=V(...pos),dist=f.p.distanceTo(point)
   let want=ids.includes(id),near=dist<(site.reach+.216)
   const aim=point.clone().sub(sight.position).normalize(),dot=look.dot(aim)
   let facing=look.dot(point.clone().sub(f.p).add(V(0,-f.viewHeight*.72,0)).normalize())
   if(!site.pinOnly&&near&&(want||facing>-.16||dist<.27)){
    if(!sense&&!s.zone&&s.open&&f.caged&&isCage(id)&&facing<.71&&!want)continue
    let score=1-dot+.182*dist/site.reach-(want?.247:0)-.151*facing
    if(id==='toy'&&!s.seen&&want)score-=.11
    if((dot>.1||dist<site.reach*.85||want||id.startsWith('vane')||id==='tree')&&score<best){best=score;focus=site}
   }
   if(want||sense&&!site.pinOnly||(!site.pinOnly&&near&&dot>.15&&facing>.127))draw.push({site,dist,want,near,dot})
  }
  g.focus=focus?.id||''
  const bestTarget=draw.filter(x=>x.want).sort((a,b)=>a.dist-b.dist)[0]
  draw.sort((a,b)=>b.want-a.want||a.dist-b.dist)
  for(const entry of draw){
   const {site,dist,want,near}=entry,{id,pos,icon,title}=site
   if(!sense&&!prefs.markers)continue
   if(entry.dot>.945&&id===g.focus&&!sense)continue
   const name=sense||s.zone&&want?title+(dist>1.5?'  ·  '+metres(dist):''):want&&!near&&dist>1.24?metres(dist):''
   if(!sense&&!want&&(!near||entry.dot<.761))continue
   this.pin(id,pos,icon,name,want?'primary':sense?'tag':'dot',bestTarget===entry)
  }
  if(!busy&&s.zone===0&&s.open&&f.caged)this.pin('outside',[0,1.68,1.99],'wind','', 'primary',true)
  if(!busy&&s.zone===1&&s.beacon&&s.vanes.every(Boolean)&&rings[s.rings]){
   let pt=rings[s.rings],distance=f.p.distanceTo(V(...pt))
   this.pin('pass',pt,'wind',metres(distance),'ring',true)
  }
  for(const player of g.players.values())if(player.id!==g.id&&player.actor&&!g.party?.hidden?.(player.id)){
   let pos=player.actor.obj.position.clone();pos.y+=heights[player.bird]+.112
   let d=f.p.distanceTo(pos)
   if(d<.24)continue
   this.pin('p'+player.id,pos.toArray(),'feather',player.name+(sense?' · '+metres(d):''),'person',sense)
  }
  if(g.rail&&!s.depart&&!f.seat?.cling&&!f.dock&&!g.dialog&&!g.story&&!g.mount&&(!g.focus||g.rail.ceiling||g.rail.cling&&f.p.distanceTo(g.rail.q)<.371))
    this.pin('perch',(g.rail.hint||g.rail.q).toArray(),g.rail.cling?'grip-vertical':'arrow-up','Z  ·  '+(g.rail.cling?'Зацепиться':g.rail.label+'  ·  '+metres(g.rail.distance)),'landing')
  for(let [id,p] of g.marks)if(p.until>g.t)this.pin('m'+id,p.pos,'map-pin',p.name,'marked',true)
  else g.marks.delete(id)
  g.hook('scan',this,sense)
  for(let {el,live} of this.anchors.values())el.hidden=!live
  let id=g.focus
  const custom=id&&g.hook('verb',id)
  const text=custom||id&&caption(id,s)
  const together=id==='window'&&g.b===0&&!s.window&&!s.pairs.includes(0)&&[...g.players.values()].some(p=>p.id!==g.id&&p.bird===0&&p.actor?.obj.position.distanceTo(V(...sites.window.pos))<1.65)
  const ability=!custom&&((id==='vent'&&!s.vent&&[4,5].includes(g.b))||id==='window'&&!s.window&&g.b===0&&!s.handle&&!together||id==='phone'&&g.b===3)
  const focusText=text+ability+id+g.b+together
  if(this.prevItem!==focusText){
   this.prevItem=focusText;this.key.hidden=!id
   this.centre.classList.toggle('active',!!id)
   if(id){
    this.key.dataset.do=ability?'ability':'use'
    this.key.innerHTML=(pointer?'':K(ability?'Q':'E'))+I(ability?birds[g.b].icon:sites[id].icon,17)+'<strong>'+(ability?(id==='phone'?'Подражать человеку':id==='vent'?'Снять решётку':'Сдвинуть раму'):together?'Поднять раму вдвоём':text)+'</strong>'
   }
  }
  this.extra(now,dt)
 }
 extra(now,dt){
  const g=this.game,s=g.s,f=g.flight,b=birds[g.b]
  const secs=Math.max(0,(g.cool-now)*.001)
  const status=secs?secs.toFixed(1).replace('.',',')+' с':'Готово'
  const charge=$('.charge')
  if(this.prevSkill!==status+g.b){
    this.prevSkill=status+g.b
    charge.innerHTML=pointer?I(b.icon):'Q'
    this.talent.classList.toggle('waiting',secs>0)
    $('.skillTime').textContent=status
  }
  if(this.prevEnergy!==Math.round(f.energy*100)){
   this.prevEnergy=Math.round(f.energy*100)
   $('.meter i').style.transform='scaleX('+f.energy+')'
  }
  let state=''
  if(s.depart&&s.trip)state=s.trip.all?'Вылет через '+Math.max(1,Math.ceil((s.depart-now)/1000))+' с':'Готовы '+Object.keys(s.ready).length+'/'+g.players.size+' · '+Math.max(1,Math.ceil((s.depart-now)/1000))+' с'
  else if(s.delivery>now)state='Курьер  ·  '+Math.ceil((s.delivery-now)/1000)+' с'
  else if(!s.zone&&!s.handle&&s.distracted>now)state='Кот занят  ·  '+Math.ceil((s.distracted-now)/1000)+' с'
  else if(!s.zone&&!s.open&&!s.solved&&s.notes.length)state=s.notes.map(n=>'<span style="color:'+beadColors[n]+'">'+I(beadIcons[n],18)+'</span>').join('')
  if(this.prevStatus!==state){this.prevStatus=state;this.status.innerHTML=state}
  const dep=$('#departure')
  dep.hidden=!s.depart
  if(s.trip){
    let confirm=!s.ready[g.id],tag=zoneNames[s.trip.to]+' '+confirm
    if(dep.dataset.tag!==tag){
      dep.dataset.tag=tag
      dep.dataset.do=confirm?'journey':'stay'
      dep.innerHTML=I('route',18)+zoneNames[s.trip.to]+'  ·  '+(confirm?K('U')+' Ответить':K('Z')+' Остаться')
    }
  }
  const weather=$('#weather')
  const wingMode=f.surf?'По воде · '+Math.floor(f.surfDistance)+' м':f.updraft?'Восходящий поток':f.draft?'В строю с '+safe(f.leader):f.brake>.49?'Торможение':f.dock?'Заход на посадку':f.pullout>.035?(f.v.y>.46?'Горка':'Выход из пике'):f.skim>.34?'Бреющий полёт':f.flare>.64?'Посадка':f.tuck>.38?'Пикирование':f.fast?'Разгон':f.glide>.62?'Планирование':'Взмах'
  const msg=f.surf?wingMode+'  ·  '+Math.round(f.v.length()*3.6)+' км/ч':f.fly&&s.zone?wingMode+'  ·  '+Math.round(f.p.y)+' м  ·  '+Math.round(f.v.length()*3.6)+' км/ч':f.updraft?'Тёплый поток':f.fly&&f.draft?wingMode:''
  const inspect=f.fly&&s.zone&&g.sense&&!g.dialog
  if(inspect){
   if(!this.sheet||g.t>this.nextBreeze){
    this.nextBreeze=g.t+.098
    weather.innerHTML=windGauge(f)
   }
  }else if(msg!==this.msg||this.sheet)weather.innerHTML=msg?I(f.updraft?'chevrons-up':'wind',17)+msg:''
  this.msg=msg
  this.sheet=inspect
  if(performance.now()>this.expire)this.caption.classList.remove('show')
  let tip=''
  this.age+=dt
  if(!pointer&&!g.looked&&!g.locked&&!g.dialog&&this.age<16)tip=I('mouse',16)+' Нажмите на игру для обзора мышью'
  else if(!s.zone&&!g.didFly&&!g.dialog)tip=K('WASD')+' Ходить '+K('Пробел')+' Взлететь '+K('X')+' Сесть'
  else if(inspect)tip=''
  else if(g.sense)tip='Наведитесь на предмет и нажмите '+K('E')
  else if(!pointer&&s.zone===1&&this.age<12)tip=K('Shift')+' Разгон '+K('Пробел')+' Взмах '+K('S')+' Тормоз '+K('X')+' Ниже'
  if(!pointer&&!g.dialog&&!g.sense&&g.wing?.tip())tip=g.wing.tip()
  if(!pointer&&!g.dialog&&!g.sense&&f.diveLoad>.45&&f.zone&&!g.learnedDive)tip='Отпустите '+K('X')+' и посмотрите вверх, чтобы набрать высоту'
  if(s.zone&&f.fly&&!f.surf&&!g.learnedSurf&&!g.dialog&&!g.sense&&!g.focus&&f.p.y-g.world.waterLevel<3.36&&f.speed>4.1&&g.world.waterAt?.(f.p.x,f.p.z))tip=K('W')+' + '+K('X')+' Скользить по воде'
  if(f.surf>1)g.learnedSurf=true
  if(f.pullout>.04&&f.v.y>1.3)g.learnedDive=true
  if(!pointer&&g.focus&&this.chase)tip=''
  if(!pointer&&!g.dialog&&!g.sense&&f.seat?.cling)tip=K('W S')+' Лезть '+K('A D')+' Вбок '+K('X')+' Отпустить '+K('Пробел')+' Оттолкнуться'
  if(tip!==this.tip){this.tip=tip;this.small.innerHTML=tip}
 }
 destroy(){this.root.replaceChildren();this.anchors.clear()}
}
