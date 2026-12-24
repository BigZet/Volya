import {I,K,safe} from './ui'
import {V} from './geo'
import {sfx} from './sound'
import {keyCap} from './partyHud'
import {stamp,cd,glow} from './partyArenaView'
import {toward} from './flight'
import {taggedName,timeText,distanceText} from './partyRules.js'
import {sum,delta,dist,clamp,lerp,look} from './partyTracks.js'
import {perchChoice,landable,settle} from './partyRoostView'
import {wireCourse,wirePose,wireWindow,windPower} from './partyWires.js'
import {WireArt} from './partyWireArt'
const red='#ff997e',lime='#8af4bf',gold='#ffe699'
function clock(ms){return (Math.max(0,ms)*.001).toFixed(1).replace('.',',')+' с'}
export class WiresView{
 constructor(m){
  this.m=m;this.g=m.g;this.course=wireCourse(m.a.zone,m.a.opt)
 }
 start(){
  const {m,g,course}=this,h=m.hud
  this.art=new WireArt(m,course)
  this.choices=course.bars.map(p=>perchChoice(p,m.me.place,m.a.members.length))
  this.enter=-1;this.depart=-1;this.remaining=0;this.strikes=0;this.admit=0
  h.pDetail.className='pDetail pLiveWires'
  stamp(h.pDetail,'<div class="pLava"></div><div class="pStrokes"></div>')
  this.pLava=h.pDetail.firstElementChild
  this.pStrokes=h.pDetail.lastElementChild
  this.settleIn()
 }
 current(){return this.course.bars[this.m.me.score]}
 next(){return this.course.bars[this.m.me.score+1]}
 choice(){return this.choices[this.m.me.score+1]}
 check(){return this.next()?landable(this.g,this.choice(),this.course.catch,.674):null}
 gate(now){return this.next()?wireWindow(this.next(),now,this.m.a.data.liveAt,this.m.a.opt.hard):{green:true}}
 weight(){return this.next()?.allow+this.m.me.support||0}
 left(){return Math.max(0,this.weight()-Math.max(this.strikes,this.m.me.wings))}
 send(action){this.m.input(action,{turn:this.m.me.turn,i:this.m.me.score})}
 settleIn(){
  const {m,g,course}=this,f=g.flight,u=m.me
  const q=wirePose(course,u.score,u,m.a.members.length)
  this.enter=u.turn;this.strikes=0;this.startCount=f.strokes||0
  this.seat=u.score;this.hold=false;this.accept=false;this.local=true
  f.p.fromArray(q.p);f.heading=f.yaw=q.rot[0];f.pitch=q.rot[1]
  f.dock=null;f.fly=false;f.perched=null;f.land=0
  f.seat={...this.choices[u.score],time:0,released:false}
  f.queued=false;f.v.set(0,0,0);f.ignoreSeat=.15;f.ground=f.p.y
  g.keys.delete('Space')
 }
 help(){
  const s=this.m.a.data.team?'Голубые перекладины ждут всю стаю. На F можно передать взмах тому, кто уже летит.':'Побеждает тот, кто пройдёт все жёрдочки с лучшим временем.'
  return 'Толкнитесь пробелом и летите вперёд на W. Нажимайте пробел для каждого отдельного взмаха. Когда золотая жёрдочка близко, посмотрите на неё и зажмите Z. Красные лампочки запрещают посадку. Не касайтесь других поверхностей! '+s
 }
 state(prev){
  const {m,g}=this,old=prev?.members.find(x=>x.id===g.id)
  if(m.me.turn!==this.enter)this.settleIn()
  if(old&&old.score<m.me.score){
   this.strikes=0;this.startCount=g.flight.strokes
   this.seat=m.me.score;this.hold=false;this.local=true;this.accept=false
   this.alignUntil=g.now()+674
   g.keys.delete('Space')
  }
 }
 key(code,repeat){
  const {m,g}=this
  if(code==='KeyQ'){if(!repeat)this.send('return');return true}
  if(code==='KeyF'){if(!repeat)this.send('aid');return true}
  if(code==='KeyZ'){if(!repeat){this.hold=true;this.land(true)}return true}
  if(code==='Space'){
   if(m.a.phase!=='live'||m.me.wait||m.me.time||g.now()<m.me.rest||this.accept||g.flight.dock)return true
   if(this.left()===0){
    if(!repeat)m.hud.toast('Взмахи закончились. Планируйте на Z.','wind',gold,975)
    return true
   }
  }
 }
 release(code){if(code==='KeyZ')this.hold=false}
 event(e){
  const {g,m}=this,h=m.hud,own=e.id===g.id
  if(e.what==='fall'&&own){
   const hint={low:'Слишком низко',floor:'Коснулись пола',hot:'Красный сигнал',back:'Возврат',excess:'Лишний взмах'}
   h.toast((hint[e.why]||'Срыв')+' · +2,2 с','zap',red,1470);sfx('fail',0,.75)
   glow(this.pLava,615)
  }else if(e.what==='aid'){
   h.toast(own?'Напарник добавил взмах!':'Страховка · '+taggedName(m.a,e.id),'heart-handshake',lime)
   if(own)sfx('power',0,.7)
  }else if(e.what==='together'&&own){
   h.toast('Стая в сборе · +1 взмах','users-round',lime)
   sfx('power',0,.67)
  }else if(e.what==='landed'&&own){
   if(e.perfect&&!e.last)h.toast('Без лишних взмахов · −0,3 с','feather',lime,840)
   if(e.last){h.toast('Все перекладины пройдены!','flag',gold,1820);g.effects.burst(g.flight.p,'sun',g.b,14,this.course.scale)}
   sfx(e.last?'power':'catch',0,.59)
  }
 }
 land(prompt=false){
  const {m,g}=this,{me,a}=m,f=g.flight,h=m.hud
  const b=this.next()
  if(!b||a.phase!=='live'||me.wait||me.time||this.accept||f.dock)return
  if(f.seat||!f.fly){
   if(prompt)h.toast('Сначала оттолкнитесь пробелом','feather',gold,760)
   return
  }
  const legal=this.check(),ready=this.gate(g.now()).green
  if(!legal.ok||!ready){
   if(prompt)h.toast(!ready?'Красный сигнал. Подождите.':!legal.near?'Держите Z до сближения':'Посмотрите на перекладину',ready?'arrow-right':'zap',ready?gold:red,720)
   return
  }
  if(settle(g,this.choice())){
   this.accept=true;this.admit=g.now()+1260
   this.send('dock')
  }
 }
 before(dt,input){
  const {g,m}=this,{a,me}=m,f=g.flight
  f.energy=1;f.ignoreSeat=.13;f.draft=0
  if(a.phase!=='live'||me.time||me.wait||me.rest>g.now())return true
  if(this.accept&&!f.dock){
   if(!f.seat&&g.now()>this.admit){this.accept=false;return}
   return true
  }
  if(f.seat){
   if(this.alignUntil>g.now()&&!g.keys.has('Space')){
    const pose=wirePose(this.course,me.score,me,a.members.length)
    f.yaw=toward(f.yaw,pose.rot[0],6.86,dt)
    f.pitch+=(pose.rot[1]-f.pitch)*clamp(dt*5.71)
   }
   // The normal seat lets players step off on W. Here the first flap
   // must be deliberate so walking while lining up does not spend it.
   input.forward=0;input.right=0;input.down=0
   f.v.set(0,0,0);f.ground=f.p.y;f.walk=false
  }
  input.assist=2
  if(!this.left()){f.queued=false;input.up=0}
  if(f.fly&&!f.dock&&!f.seat){
   const b=this.next(),force=windPower(this.course,b,g.now(),a.data.liveAt)
   if(force)f.v.addScaledVector(V(...b.side),dt*force)
  }
  if(this.hold)this.land()
 }
 frame(now,dt){
  const {g,m}=this,f=g.flight,{a,me}=m
  this.art.update(now)
  if(a.phase!=='live'||me.time)return
  if(f.strokes>this.startCount+this.strikes){
   this.strikes=f.strokes-this.startCount;this.send('beat')
  }
  if(this.accept&&f.seat&&g.now()>this.admit+520)this.send('return')
  if(this.hold&&!g.dialog)this.land()
 }
 scan(overlay){
  const {m,g}=this,me=m.me,d=m.a.data,b=this.next()
  if(!b||me.time)return
  const q=this.choice().q.toArray(),above=sum(q,[0,.186*this.course.scale+.066*dist(q,g.cam.position.toArray()),0])
  const open=this.gate(g.now()).green
  overlay.pin('wire-current',above,open?b.group?'users-round':'feather':'zap',String(me.score+1),open?'pPartyWire':'pPartyWireStop',true)
  if(d.team)for(let p of m.a.members){
   if(p.id===g.id||p.left||p.offline)continue
   let o=g.players.get(p.id)?.actor
   if(o)overlay.pin('wing-'+p.id,sum(o.obj.position.toArray(),[0,.402,0]),'bird',p.name,'pPlayerPin',false)
  }
 }
 hud(h,now){
  const {g,m,course}=this,{a,me}=m,d=a.data,b=this.next(),n=me.score
  h.scores()
  const gate=this.gate(now),v=this.check(),f=g.flight,ready=a.phase==='ready'
  let sub=b?.group?'Вместе · дождитесь стаи':b?.hot?gate.green?'Можно сесть ещё '+clock(gate.time):'Подождите '+clock(gate.time):b?.wind?(b.wind>0?'Ветер вправо':'Ветер влево'):'Тихий воздух'
  if(!b)sub='Сэкономлено '+clock(me.bonus)
  h.action(me.time?'Финиш':me.wait?'Сбор стаи':(n+' из '+d.total),sub,n/d.total,course.name)
  let word=me.time?'Ждём остальных':me.wait?'Стая ещё в пути':ready?'Каждый пробел — один взмах':this.accept?'Посадка…':
   !gate.green?I('zap',16)+' Подождите '+clock(gate.time):f.seat?K('W')+' + '+K('Пробел')+' К жёлтой жёрдочке':
    v.ok?K('Z')+' Сесть':v.near?'Посмотрите на перекладину':K('Z')+' Держите до посадки · '+distanceText(v.d)
  h.line(word)
  h.control(keyCap('Пробел','взмах')+keyCap('Z','сесть')+keyCap('Q','вернуться')+(d.team?keyCap('F',me.gift>now?cd(me.gift,now)+' с':'страховка'):''))
  const left=this.left()
  stamp(this.pStrokes,me.time?'':Array.from({length:this.weight()},(_,i)=>'<i class="'+(left>i?'has':'')+'">'+I('feather',20)+'</i>').join(''))
 }
 time(h,now){
  const {a,me}=this.m,ms=a.end-now,done=!!me.time
  const clocked=done?me.time:now-a.data.liveAt+me.penalty-me.bonus
  if(a.phase==='ready')h.time('До старта',ms+999)
  else h.time(done?'Результат':ms<32000?'До финиша':'Время',!done&&ms<32000?ms:clocked,true,!done&&ms<14000)
  h.count(now,'Взлёт!')
 }
}
