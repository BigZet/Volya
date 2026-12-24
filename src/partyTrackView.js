import * as T from 'three'
import {I,K,safe,prefs} from './ui'
import {sfx} from './sound'
import {V,group,PI,glow,dispose} from './geo'
import {getCourse,delta,dist,lerp,dot,unit,sum,clamp} from './partyTracks.js'
import {timeText,distanceText,taggedName,trackFor,gameColors} from './partyRules.js'
import {keyCap,metric} from './partyHud'
import {GateArt,Spark,envelope,arcFlight,cabinMist} from './partyArt'
import {RaceGhost} from './partyGhost'

const signals=['sun','droplet','leaf','moon']
const names=['Солнце','Капля','Лист','Луна']
const hues=['Янтарь','Бирюза','Коралл','Сирень']
const tones=['#ffd354','#59e2cd','#ff8961','#cf97ff']
const tiltText=h=>Math.abs(h)>.25?(h>0?'Выше ':'Ниже ')+distanceText(Math.abs(h)):'Прямо'
const words=(i,h)=>'<span style="color:'+tones[h]+'">'+I(signals[i],17)+' '+hues[h]+'</span>'
const nowWords=(h)=>'<b style="color:'+tones[h]+'">'+hues[h]+'</b>'
function codeBoard(v,h,now){
 const {m,g,course}=v,{a}=m,d=a.data,s=d.signal
 if(!s||!d.navigator)return
 const i=d.gate,id=a.sid+':'+i+':'+[s.called,s.locked,s.bad,s.clear>now].join()
 const block=h.pDetail
 if(id!==v.boardId){
  v.boardId=id
  const pts=course.spine
  const x=pts.map(q=>q[0]),z=pts.map(q=>q[2])
  const lo=Math.min(...x),dz=Math.min(...z),rx=Math.max(...x)-lo,rz=Math.max(...z)-dz
  const scale=Math.min(336/(rx||1),232/(rz||1))
  const map=(q)=>[(q[0]-lo-rx/2)*scale+200,(q[2]-dz-rz/2)*scale+145]
  v.radarProject=map
  const nav=pts.map(map),line=nav.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ')
  const dots=nav.map(([x,y],n)=>{
   const core=n===i+1,past=n<=i
   return '<circle cx="'+x+'" cy="'+y+'" r="'+(core?8:3.5)+'" fill="'+(core?'#ffe385':past?'#56c9bf':'#3c6868')+'"/>'+(core?'<circle cx="'+x+'" cy="'+y+'" r="15" stroke="#ffe385" fill="none" stroke-dasharray="4 5"/>':'')
  }).join('')
  const birds=a.members.filter(x=>!x.left&&x.id!==g.id).map(x=>'<circle class="pBlip" data-pilot="'+x.id+'" r="5" fill="'+gameColors[x.place%6]+'" stroke="#112726" stroke-width="2"/>').join('')
  const cells=s.picks.map(([i,h],k)=>{
   let disabled=s.locked||s.clear>now
   return '<button data-do="party-input-beacon-'+k+'" class="'+(s.bad===k?'bad':'')+'" style="color:'+tones[h]+'" '+(disabled?'disabled':'')+'>'+K(k+1)+I(signals[i],25)+hues[h]+'</button>'
  }).join('')
  block.className='pDetail pRadar'
  block.innerHTML='<div class="pChart"><span>'+I('radar',17)+' Схема рейса</span><svg viewBox="0 0 400 290" aria-label="Путь стаи"><polyline points="'+line+'" fill="none" stroke="#70cdbc" stroke-width="1.8" stroke-dasharray="5 4"/>'+dots+birds+'</svg><small>Метка '+Math.min(i+1,d.total)+' / '+d.total+'</small></div>'+
   '<section><div class="pChartTitle">'+I('radio',17)+' Диспетчерская</div><h3>'+(s.locked?'Направление задано':'Код следующего кольца')+'</h3>'+
   '<p>'+(s.locked?'Стая летит к метке. Следите за её положением на схеме.':'Ваш знак <b>'+names[s.symbol]+'</b>. Цвет знают пилоты. Пусть выйдут на связь через F или в чате.')+'</p>'+
   '<div class="pRcv">'+(s.locked?I('circle-check',18)+' Сигнал принят':s.clear>now?I('triangle-alert',18)+' Помехи · +2 с':s.called?I('radio',18)+' Принято · '+nowWords(s.hue):I('headphones',18)+' Ожидаем цвет…')+'</div><div class="pFrequencies">'+cells+'</div></section>'
 }
 block.querySelectorAll('.pBlip').forEach(el=>{
  const pos=g.players.get(el.dataset.pilot)?.actor?.obj?.position
  if(!pos)return
  const [x,y]=v.radarProject(pos.toArray())
  el.setAttribute('cx',clamp(x,6,394));el.setAttribute('cy',clamp(y,6,284))
 })
}

export class TrackView{
 constructor(m){
  this.m=m;this.g=m.g;this.course=trackFor(m.a)
  this.post=m.a.mode==='relay';this.radar=m.a.mode==='radar';this.race=m.a.mode==='race'
  this.art=new GateArt(m.group,prefs.quality>0)
  if(this.race){this.spark=new Spark(m.group);this.ghost=new RaceGhost(this)}
  if(this.post){this.mail=envelope(m.group);this.mail.visible=false}
  this.visible=true
  this.isController=false
  this.savedFog=null
 }
 start(){
  let {g,m}=this
  if(this.radar){
   this.savedFog=g.world.scene.fog
   if(this.savedFog?.isFogExp2)g.world.scene.fog=new T.FogExp2(0xa1b8bf,m.a.zone===1?.025:.067)
   else this.mist=cabinMist(m.group,prefs.quality>0)
  }
  this.updateRoles()
 }
 updateRoles(){
  const {m,g}=this
  const was=this.isController
  this.isController=m.a.data.navigator===g.id
  if(this.isController&&!was){
   this.hadLock=g.locked
   g.release()
  }
  if(was&&!this.isController){
   m.hud.pDetail.className='pDetail';m.hud.pDetail.innerHTML=''
  }
 }
 state(prev){
  this.updateRoles()
  this.ghost?.state()
  if(prev?.phase==='ready'&&this.m.a.phase==='live'&&!this.isController){
   const f=this.g.flight
   if(this.g.keys.has('Space'))f.flap()
  }
 }
 help(){
  if(this.race)return 'Пройдите золотые ворота, ориентируясь по подсвеченному ободу. Попадание в центр даёт ускорение. Золотая искра летит в темпе золотой медали. Клавиша Q возвращает к последнему кольцу со штрафом. После первого финиша на этой трассе по J можно увидеть свой лучший полёт.'
  if(this.post&&this.m.a.data.manual)return 'Ведите всю стаю по маршруту. У коралловых ворот первый курьер поворачивается к следующему и бросает письмо ЛКМ. Второй ловит на F, когда конверт в зелёной зоне. Оставайтесь в воздухе. Промах добавляет две секунды.'
  if(this.post)return 'Коралловые ворота — почтовые. Если конверт у вас, подлетите к товарищу на расстояние протянутого крыла. Оба должны быть в воздухе. Нажмите ЛКМ для передачи. В одиночку прицельтесь в круглую печать и бросьте письмо.'
  if(this.isController)return 'Нажимайте 1–4, чтобы совместить знак и цвет. Спросите у пилотов цвет. Если выбрать неверно, рейс получит две штрафные секунды.'
  return this.m.a.data.navigator?'Передавайте цвет по рации на F. Диспетчер откроет следующие ворота, когда выберет верное сочетание.':'В тумане ворота видны лишь короткими вспышками. Запомните их положение и следите за расстоянием.'
 }
 event(e){
  const {m,g,course}=this,h=m.hud,a=m.a,d=a.data
  const self=e.id===g.id
  switch(e.what){
   case'gate':{
    if(this.race&&!self)break
    sfx(e.done?'power':'catch',0,e.done?.84:.57)
    const f=g.flight
    const gain=e.clean?.28:.155
    f.energy=clamp(f.energy+gain)
    if(e.clean&&!this.isController&&!e.done){
     f.rush=Math.max(f.rush,.48);f.slip=.88;f.v.x*=1.07;f.v.z*=1.07
     const streak=e.boost
     h.toast(streak>1?'Точно в центр ×'+streak:'Точно в центр','zap','#ffe381',780)
    }
    if(e.done){
     h.toast('Финиш!','flag','#92ffe5',1340)
     g.effects.burst(f.p,'puff',g.b,17,g.s.zone?2.5:1)
    }
    break
   }
   case'return':this.ghost?.returned(e.ms);h.toast(e.ms?'К воротам · +'+(e.ms/1000).toFixed(1).replace('.',',')+' с':'Вы с командой','rotate-ccw','#ffba86');break
   case'lock':h.toast('Сигнал принят','radio','#80efd4');sfx('catch',0,.6);break
   case'misdial':h.toast('Помехи · +2 с','triangle-alert','#ff9b82');sfx('fail',0,.52);break
   case'radio':sfx('switch',0,.72);if(!this.isController)h.toast('Рация · '+hues[e.hue],'radio',tones[e.hue]);break
   case'toss':this.throw=e;sfx('jump',0,.6);break
   case'drop':{
    this.throw=null
    const what=e.why==='early'?'Слишком рано':e.why==='floor'?'Ловите на лету':'Письмо упало'
    h.toast(what+' · +2 с','timer','#ff9c78',1125)
    sfx('fail',0,.56);break
   }
   case'receive':{
    this.throw=null
    const who=self?'Письмо у вас':'Письмо у '+taggedName(a,e.id)
    h.toast(e.exact?'Точно в срок! '+who:who,'send',e.exact?'#87f9da':'#ffda8e')
    if(e.exact)g.flight.energy=clamp(g.flight.energy+.4)
    sfx('page',0,.75);break
   }
  }
 }
 key(code,repeat){
  const {m,g}=this
  if(this.isController&&/^Digit[1234]$/.test(code)){
   if(!repeat)m.input('beacon',{index:+code.slice(-1)-1})
   return true
  }
  if(code==='KeyJ'&&this.ghost?.replay){if(!repeat)this.ghost.toggle();return true}
  if(code==='KeyQ'&&!this.isController){
   if(!repeat)m.input('reset')
   return true
  }
  if(code==='KeyF'&&this.post&&m.a.data.manual){
   if(!repeat&&m.a.data.transfer?.id===g.id){m.input('catch');g.actor?.move('peck',g.t)}
   return true
  }
  if(code==='KeyF'&&this.radar){
   if(!repeat)m.input('radio')
   return true
  }
  if(this.isController&&['KeyW','KeyS','KeyA','KeyD','Space','KeyZ','KeyX','ArrowUp','ArrowDown'].includes(code))return true
 }
 button(name,v){if(name==='beacon')this.m.input('beacon',{index:+v})}
 peck(){
  if(!this.post||!this.m.a.data.handoff)return
  const {g,m}=this
   m.input('pass',{dir:g.aimCam.getWorldDirection(V()).toArray()})
  g.actor?.move('peck',g.t)
 }
 before(dt,input){
  const {g,m}=this
  const wait=this.radar&&m.a.data.navigator&&!m.a.data.signal?.locked&&!input.forward&&!input.right&&!input.up&&!input.down
  if(this.isController||m.me.time||wait){
   g.flight.v.set(0,0,0);return true
  }

 }
 frame(now,dt){
  const {g,m,course,post,radar,race}=this,{a,me}=m,d=a.data
  let i=me.score,full=i>=d.total
  const blink=(now-(d.liveAt||a.from))%4880<1820
  this.visible=!this.isController&&!full&&(!radar||d.navigator&&d.signal?.locked||!d.navigator&&blink)
  const stop=post&&d.stops.includes(i)
  const solo=post&&a.members.filter(v=>!v.left&&!v.offline).length<=1
  const mark=!!d.handoff&&solo
  this.art.draw(course,i,now,this.visible,stop,mark)
  if(this.spark)this.spark.frame(course,d.liveAt?now-d.liveAt:-1)
  this.ghost?.frame(now,dt)
  if(this.mail){
   this.catchBar(now)
   const t=this.throw,r=t?clamp((now-t.at)/t.ms):0
   this.mail.visible=false
   if(t&&r<1){
    this.mail.visible=true
    this.mail.scale.setScalar(a.zone?2.86:1)
    let to=t.to
    const next=t.timed&&g.players.get(t.id)?.actor?.obj?.position
    if(next)to=[next.x,next.y+.143,next.z]
    arcFlight(this.mail,t.q,to,r,t.timed?a.zone?1.6:.36:a.zone?.47:.16)
   }else{
    const bird=g.players.get(d.holder)?.actor?.obj
    if(bird&&(d.holder!==g.id||g.flight.subject)){
     this.mail.visible=true
     this.mail.scale.setScalar(a.zone&&d.holder!==g.id?1.7:.69)
     this.mail.position.copy(V(0,.03,-.19).applyQuaternion(bird.quaternion).add(bird.position))
     this.mail.rotation.set(-.22+.14*Math.sin(now*.003),bird.rotation.y,.041*Math.sin(now*.0065))
    }
   }
  }
 }
 catchBar(now){
  const {m,g}=this,t=m.a.data.transfer,el=m.hud.pDetail
  if(!t?.timed||t.id!==g.id){
   if(this.delivery){el.className='pDetail';el.replaceChildren();this.delivery=null}
   return
  }
  const total=t.until-t.at+140
  if(this.delivery!==t.at){
   el.className='pDetail pMailCatch';this.delivery=t.at
   el.innerHTML='<div>'+K('F')+'<b></b></div><div class="pMailGauge"><span style="left:'+((total-585)/total*100)+'%"></span><em style="left:'+((total-332)/total*100)+'%;width:'+(209/total*100)+'%"></em><i>'+I('mail',18)+'</i></div>'
   this.tip=el.querySelector('b');this.mark=el.querySelector('i')
  }
  const left=t.until-now,hot=left<445&&left>=-76&&g.flight.fly
  const msg=t.caught?'Есть!':!g.flight.fly?'Взлетайте':hot?'Ловите!':'Ждите зелёную зону'
  el.classList.toggle('on',hot||!!t.caught)
  el.classList.toggle('air',!g.flight.fly)
  if(this.tip.textContent!==msg)this.tip.textContent=msg
  this.mark.style.left=100*clamp((now-t.at)/total)+'%'
 }
 time(h,now){
  const {m}=this,{a,me}=m
  const d=a.data,time=me.time||Math.max(0,now-(d.liveAt||now))+(this.race?me.penalty:d.penalty)
  h.time(me.time?'Результат':a.phase==='ready'?'До старта':'Время',a.phase==='ready'?Math.max(0,a.end-now):time,a.phase!=='ready')
  h.count(now,this.radar?'В эфире!':'Старт!')
 }
 hud(h,now){
  const {m,g,course,radar,race,post}=this,{a,me}=m,d=a.data
  const i=me.score,total=course.gates.length,gate=course.gates[i],f=g.flight
  const self=d.holder===g.id,other=a.members.filter(v=>v.id!==g.id&&!v.left&&!v.offline).length
  if(this.isController){
   codeBoard(this,h,now)
   h.action('Диспетчер',i+' / '+total+' ворот',i/total)
   h.control(keyCap('1–4','Частота')+keyCap('Enter','Чат'))
   h.scores()
   return
  }
  const hints=keyCap('Q','К воротам')+keyCap('S','Тормоз')+keyCap('Shift','Разгон')
  let input=hints
  let text='Ворота '+Math.min(i+1,total)+' / '+total
  let note=gate?tiltText(gate.q[1]-f.p.y-course.h):'Трасса пройдена'
  let line=''
  let memberCount=a.members.filter(x=>!x.left&&!x.offline).length
  if(!gate||me.time){
   text='Финиш!';note='Время '+timeText(me.time||0);line='Ждём остальных';input=''
  }else if(a.phase==='ready'){
   text=course.name;note=distanceText(course.meters)+' · '+total+' ворот';input=keyCap('W','Лететь')+keyCap('Пробел','Взмах')+keyCap('X','Ниже')
  }else if(post){
   note=self?'Письмо у вас':'Курьер · '+safe(taggedName(a,d.holder))
   if(d.manual&&other&&d.receiver){
    const incoming=d.receiver===g.id,name=safe(taggedName(a,d.receiver))
    if(!d.handoff){
     if(d.stops.includes(i))line=incoming?'Ваш приём · держитесь рядом с курьером':'Следующий курьер · '+name
    }else if(d.transfer){
     line=incoming?'':d.transfer.caught?'Письмо в лапах!':'Ловит · '+name
     input=incoming?keyCap('F','Поймать')+keyCap('Пробел','Взмах'):keyCap('S','Тормоз')
    }else{
     line=self?'Передайте письмо · '+name:incoming?'Взлетите рядом с курьером · F в зелёной зоне':'Принимает · '+name
     input=keyCap('Q','К группе')+(self?keyCap('ЛКМ','Бросок'):incoming?keyCap('F','Поймать'):'')
    }
   }else if(d.handoff){
    line=other?self?'Оба в воздухе · ЛКМ передать письмо':'Подлетите к курьеру и держитесь в воздухе':'ЛКМ · бросьте письмо в печать'
    input=keyCap('Q','К почтовым воротам')+(self?keyCap('ЛКМ','Передача'):'')
   }else if(d.stops.includes(i))line=other?'Почтовые ворота · собирайтесь рядом':'Почтовые ворота · подготовьтесь к броску'
  }else if(radar){
   if(d.navigator&&!d.signal?.locked){
    text='Ваш цвет · '+hues[d.signal?.hue||0]
    note='Диспетчер ждёт · '+safe(taggedName(a,d.navigator))
    line=d.signal?.called?'Цвет передан · ждите сигнала':'F · сообщите цвет'
    input=keyCap('F','Рация')+keyCap('S','Тормоз')
   }else if(!d.navigator&&!this.visible){
    note='Сигнал через '+Math.max(1,Math.ceil((4880-((now-d.liveAt)%4880))/1000))+' с'
    line=distanceText(f.p.distanceTo(V(...gate.q)))+' до метки'
   }
  }else if(i>0&&race){
   const prior=this.ghost.split(),split=prior??me.split??0
   const target=prior==null?'искры':'рекорда'
   note=(split>0?'До '+target+' ':'Впереди '+target+' на ')+(Math.abs(split)*.001).toFixed(1).replace('.',',')+' с'
  }else if(race)note='Центр кольца даёт ускорение'
  h.action(text,note,i/total)
  if(race&&this.ghost.replay&&input)input+=keyCap('J','Призрак')
  if(!other&&race){
   let extra='<span class="pPace" style="--pilot:#ffe293"><i>'+I('sparkles',13)+'</i><b>Искра</b><em>'+timeText(course.gold)+'</em></span>'
   if(this.ghost.show&&this.ghost.old)extra+='<span class="pPace" style="--pilot:#90f9e1"><i>'+I('ghost',13)+'</i><b>Рекорд</b><em>'+timeText(this.ghost.old.time)+'</em></span>'
   h.scores(x=>timeText(x.time||Math.max(0,now-(d.liveAt||now))+x.penalty),extra)
  }else h.scores()
  if(now>a.end-12000&&a.phase==='live'&&!me.time)line='До финиша '+Math.max(1,Math.ceil((a.end-now)/1000))+' с'
  h.line(line);h.control(input)
 }
 scan(o){
  const {m,g,course}=this,{a,me}=m,d=a.data
  if(this.isController||!this.visible)return
  const gate=course.gates[me.score]
  if(!gate)return
  const q=gate.q.slice()
  const p=g.flight.p,dist=p.distanceTo(V(...q))
  const solo=a.members.filter(x=>!x.left&&!x.offline).length<2
  if(!(this.post&&d.handoff&&!solo)){
   const raise=Math.min(gate.r*1.19,dist*.35)
   q[1]+=raise
   if(dist>gate.r*.47)o.pin('partyGate',q,'flag',distanceText(dist),'pGatePin',true)
  }
  if(this.post&&!solo){
   for(let u of a.members){
    if(u.id===g.id||u.left||u.offline||!d.handoff&&u.id!==d.holder)continue
    if(d.manual&&d.handoff&&u.id!==d.holder&&u.id!==d.receiver)continue
    const bird=g.players.get(u.id)?.actor?.obj
    if(!bird)continue
    const q=bird.position.toArray();q[1]+=.48
    o.pin('partyMail'+u.id,q,d.holder===u.id?'send':d.receiver===u.id?'mail':'bird',u.name,'pPlayerPin',true)
   }
  }
 }
 destroy(){
  this.ghost?.destroy()
  if(this.radar&&this.g.world)this.g.world.scene.fog=this.savedFog
  this.m.hud.pDetail.innerHTML=''
  this.m.hud.pDetail.className='pDetail'
 }
}
