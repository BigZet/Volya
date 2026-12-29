import {I,K,safe} from './ui'
import {sfx} from './sound'
import {keyCap} from './partyHud'
import {stamp,cd} from './partyArenaView'
import {clamp} from './partyTracks.js'
import {taggedName} from './partyRules.js'
import {Cabinet,lerpScalar} from './partyCabinet'
import {hushAlarmRadius,hushDistance,hushExit,hushFloor,hushLeft,hushNear,hushRight,hushRing,hushRoof,hushStage,hushStep} from './partyHush.js'
import {HushSet} from './partyHushArt'

const mint='#89f3bc',red='#ff967d',amber='#ffde83'
const decimal=ms=>(Math.max(0,ms)*.001).toFixed(1).replace('.',',')
const snapshot=row=>({
 x:row[0]*.001,y:row[1]*.001,vx:row[2]*.001,vy:row[3]*.001,face:row[4],fly:!!row[5],
 grip:row[6]?{side:Math.sign(row[6]),i:Math.abs(row[6])-1,x:row[7]*.001,y:row[8]*.001}:null
})
export class HushView extends Cabinet{
 start(){
  const {m}=this
  this.open('pHush',{key:0xffe6c6,energy:1.88,bounce:1.08,edge:1.75,env:.398})
  this.round=0
  for(const u of m.a.members)this.makeBird(u,-1.96,0,0,u.bird===0?.285:u.bird===2?.22:.267)
  this.exit=this.note('pStageSign pDoorSign')
  this.shelter=this.note('pStageSign pQuietSign',I('shield-check',14)+' Укрытие')
  this.warning=this.note('pStageSign pAlarmSign')
  this.doorTags=[]
  this.roundSetup()
  this.set=new HushSet(this)
 }
 roundSetup(){
  const {m}=this,{a}=m,d=a.data
  this.round=a.round
  this.layout=hushStage(d.index,d.variation)
  this.sample=d.sample;this.rows=d.packet;this.gates=d.doors.map(q=>[q.lift,q.tug])
  this.wait=0;this.notice=''
  this.keys.clear();this.sent=-1
  for(const p of this.bodies){
   const b=this.rows[p.i]
   if(b){p.x=b[0]*.001;p.y=b[1]*.001;p.grip=null}
  }
  for(const el of this.doorTags)el.remove()
  this.doorTags=this.layout.doors.map(()=>this.note('pStageSign pBrassSign'))
  this.set?.regroup()
 }
 state(){
  const {a}=this.m,d=a.data
  if(a.round!==this.round)return this.roundSetup()
  if(d.sample>=this.sample){
   this.rows=d.packet;this.sample=d.sample
   this.gates=d.doors.map(x=>[x.lift,x.tug])
  }
 }
 pose(msg){
  if(msg.round!==this.round||msg.at<this.sample)return
  this.sample=msg.at
  this.rows=msg.rows;this.gates=msg.gates.map(([y,x])=>[y*.001,x*.001])
 }
 key(code,repeat){
  if(['KeyE','KeyF','KeyP'].includes(code)){
   if(!repeat){
    if(code==='KeyF')this.order('call')
    else this.primary()
   }
   return true
  }
  return this.startKeys(code,repeat)
 }
 order(action){
  if(this.m.a.phase==='live')this.m.input(action,{round:this.round})
 }
 primary(){this.order('peck')}
 peck(){this.primary()}
 help(){
  return 'Соберите стаю под зелёной крышей справа. Ходите на A и D, держите пробел для полёта, на S спрыгните с полки. У золотого кольца нажмите E и тяните от задвижки. С другой стороны есть бирюзовое кольцо для отставших. Под крышей свистните на F, чтобы кот промахнулся. На красной кнопке вызовите лапу на F и сразу отбегите. Рядом с клубком нажмите E, чтобы помочь другу.'
 }
 event(e){
  const {m,g}=this,own=e.id===g.id,p=this.bodies.find(o=>o.id===e.id)
  const {hud:h}=m
  switch(e.what){
   case'hush-grip':
    p?.bird.move('peck',g.t);sfx('latch',0,own?.61:.29);break
   case'hush-listen':
    if(e.call){
     p?.bird.move('call',g.t);sfx('call',m.a.members[p?.i]?.bird||0,.59)
     if(e.redirect)h.toast(own?'Отвлекли кота!':taggedName(m.a,e.id)+' отвлекает кота','heart-handshake',mint,870)
    }else sfx('purr',0,.55)
    break
   case'hush-paw':
    this.set.cat.attack()
    sfx('cat',0,.71)
    if(e.block&&!e.hit)sfx('meow',1,.47)
    this.fx.animate([{opacity:e.hit?.92:.52},{opacity:0}],{duration:480})
    break
   case'hush-snare':
    if(own)sfx('fail',0,.41)
    else h.toast('В клубке · '+taggedName(m.a,e.id),'life-buoy',red)
    break
   case'hush-free':
    p?.bird.move('flap',g.t);sfx('catch',0,.57)
    if(e.friend)h.toast(e.friend===g.id?'Распутали друга!':taggedName(m.a,e.friend)+' помог с клубком','heart-handshake',mint)
    break
   case'hush-open':
    sfx(e.knock?'bell':'open',0,.56)
    break
   case'hush-clear':
    sfx('power',0,.76)
    for(const q of this.bodies)q.bird.move('heart',g.t)
    h.toast(e.perfect?'Вся стая цела! +6 каждому':'Все выбрались!','party-popper',mint,1410)
    break
  }
 }
 frame(now,dt){
  this.updateKeys()
  const {g,m,layout}=this,{a,me}=m,d=a.data
  this.frameBox(4.99,2.77,.773)
  const age=clamp((now-this.sample)*.001,0,.098)
  const lift=this.gates.map(r=>r[0])
  for(const p of this.bodies){
   const u=a.members[p.i],row=this.rows[p.i]
   if(!row||u.left||u.offline){this.placeBird(p,null,dt);continue}
   const motion=snapshot(row)
   const mine=p.id===g.id
   if(mine&&a.phase==='live'&&!d.clearAt&&!u.knots){
    // Short, bounded input prediction. Crossings still require a snapshot
    // with an open shutter. Late or skipped packets cannot launch a bird.
    motion.flap=motion.fly?now+120:0
    const steps=Math.max(1,Math.ceil(age*100))
    for(let i=0;i<steps;i++)hushStep(motion,Math.max(0,this.sent),layout,lift,now,age/steps)
   }else{
    motion.x=clamp(motion.x+motion.vx*age,hushLeft,hushRight)
    motion.y=Math.max(0,motion.y+motion.vy*age)
   }
   const snap=p.x==null||Math.abs(motion.x-p.x)>.5||Math.abs(motion.y-p.y)>.46
   const catchup=mine?43:32
   const x=p.x=snap?motion.x:lerpScalar(p.x,motion.x,catchup,dt)
   const y=p.y=snap?motion.y:lerpScalar(p.y,motion.y,catchup,dt)
   const z=mine?.079:-.038-((p.i%3)*.043)
   p.grip=motion.grip
   const ground=hushFloor(motion,layout)
   const tangled=!!u.knots
   this.placeBird(p,{...motion,x,y,z,ground,tug:!!motion.grip,lay:tangled},dt)
   if(mine)this.self=motion
   const shelter=hushRoof(motion,layout)
   p.label.classList.toggle('caught',tangled)
   stamp(p.tag,tangled?I('life-buoy',13)+u.knots:hushExit(motion)?I('check',14):shelter?I('shield-check',14):motion.grip?I('key-round',13):'')
  }
  this.layoutNames()
  this.set.update(now,dt)
  if(now>this.wait){
   this.wait=now+62
   this.signs(now)
  }
 }
 signs(now){
  const {m,layout,self:q}=this,d=m.a.data
  const exits=m.a.members.filter(u=>!u.left&&!u.offline).length
  this.placeLabel(this.exit,1.96,.565,.106)
  stamp(this.exit,I('door-open',15)+(exits>1?' Выход '+d.escape+'/'+exits:' Выход')+I('arrow-right',13))
  this.placeLabel(this.shelter,-1.96,.568,.106)
  const cat=d.cat
  this.warning.hidden=cat.phase!=='watch'
  if(!this.warning.hidden){
   this.placeLabel(this.warning,cat.x,Math.min(cat.y+(Math.abs(cat.x)>1.65?.762:.59),1.54),.176)
   stamp(this.warning,I('paw-print',15)+' '+decimal(cat.due-now))
  }
  for(const gate of layout.doors){
   const tag=this.doorTags[gate.i],state=d.doors[gate.i]
   const open=state.until>now
   const handle=hushRing(layout,gate.i,-1,now-d.start)
   const active=q&&q.grip?.i===gate.i
   const nearby=q&&hushDistance(q,handle)<.45
   const help=q&&q.x>gate.x&&m.a.members.some(u=>!u.left&&!u.offline&&this.bodies[u.place].x<gate.x)
   tag.hidden=!!(active||state.held||!open&&!help&&q?.x>gate.x||nearby&&!open)
   if(tag.hidden)continue
   tag.classList.toggle('open',open)
   tag.classList.toggle('red',!open&&handle.paw&&!help)
   if(open){
    this.placeLabel(tag,gate.x,1.16,.19)
    stamp(tag,I('clock-3',14)+' '+decimal(state.until-now))
   }else{
    this.placeLabel(tag,help?gate.x+.38:handle.x,help?gate.right+.512:handle.y+.516,.042)
    stamp(tag,help?I('heart-handshake',14)+' Помочь':handle.paw?K('F')+' Позвать':K('E')+' Кольцо')
   }
  }
 }
 prompt(now){
  const {m,g,self:q,layout}=this,{a,me}=m,d=a.data,c=d.cat
  if(d.clearAt)return a.round<a.total?'Впереди следующая мастерская':'Кот остался с носом!'
  if(a.phase==='ready'||!q)return layout.hint
  if(me.knots)return K('E')+' Распутывайтесь · осталось '+me.knots
  const friend=this.bodies.find(p=>p.id!==g.id&&p.body.visible&&a.members[p.i].knots&&hushDistance(q,p)<.421)
  if(friend)return K('E')+' Помочь · '+safe(a.members[friend.i].name)
  if(c.phase==='watch'&&hushDistance(q,c)<hushAlarmRadius+.065){
   if(hushRoof(q,layout))return I('shield-check',16)+' Крыша выдержит удар'
   return I('triangle-alert',17)+' Лапа! Отлетите из круга'
  }
  if(q.grip){
   const percent=clamp((q.x-q.grip.x)*q.grip.side/.44)
   return K(q.grip.side<0?'A':'D')+' Тяните '+(q.grip.side<0?'влево':'вправо')+' · '+Math.round(percent*100)+'%'
  }
  const near=hushNear(q,layout,now-d.start)
  if(near&&d.doors[near.i].until<=now){
   if(near.paw)return me.whistle>now?'Крик вернётся через '+cd(me.whistle,now)+' с':K('F')+' На кнопку, затем отбегите!'
   if(d.doors[near.i].held)return 'Друг тянет кольцо. Готовьтесь пройти'
   if(near.side<0)return K('E')+' Зацепить кольцо, затем '+K('A')+' влево'
   if(this.bodies.some(p=>p.body.visible&&p.x<layout.doors[near.i].x))return K('E')+' Открыть отставшим · тяните на '+K('D')
  }
  if(hushExit(q))return a.members.filter(u=>!u.offline&&!u.left).length===1?'Вы на месте!':c.phase==='watch'&&!c.bait&&me.whistle<=now?K('F')+' Выручите друга, отвлеките кота':'Ждём стаю. С этой стороны тоже есть кольцо'
  if(c.phase==='watch'&&!c.bait&&c.victim!==g.id&&me.whistle<=now&&hushRoof(q,layout))return K('F')+' Переманите кота к укрытию'
  const gate=layout.doors.find(z=>z.x>=q.x-.078)
  if(!gate)return q.y>.1?K('S')+' Опуститесь на пол и идите вправо':K('D')+' Под зелёную крышу'
  const state=d.doors[gate.i]
  if(state.until>now)return K('D')+' Проход открыт на '+decimal(state.until-now)+' с'
  const target=hushRing(layout,gate.i,-1,now-d.start)
  const goal=target.paw?'к красной кнопке':'к золотому кольцу'
  if(q.x>target.x+.09&&q.y<target.y-.21)return K('Пробел')+' Вверх '+goal
  if(q.y>target.y+.364)return K('S')+' Спуститесь '+goal
  return (target.y>q.y+.22?K('Пробел')+' + ':'')+K('D')+' '+(target.y>q.y+.22?'Взлетите':'Идите')+' '+goal
 }
 hud(h,now){
  const {m}=this,{a,me}=m,d=a.data
  const n=a.members.filter(u=>!u.offline&&!u.left).length
  h.action(this.layout.title,'У выхода '+d.escape+' из '+n,d.escape/n,'Мастерская '+a.round+' из '+a.total)
  const cat=d.cat,watch=cat.phase==='watch'
  const warning=watch?cat.bait?'На свист':cat.victim===me.id?'Лапа у вас!':'Угроза · '+safe(taggedName(a,cat.victim)):
    cat.phase==='paw'?'Удар!':cat.due>now?'Кот отвлечён':'Кот ищет вас'
  stamp(h.pStand,'<i>'+I('cat',26)+'</i><div><b>'+warning+'</b><small>'+(watch?decimal(cat.due-now)+' с до удара':cat.due>now?decimal(cat.due-now)+' с тишины':'Под крышей безопасно')+'</small></div>')
  h.pStand.classList.toggle('pHostile',watch||cat.phase==='paw')
  h.line(this.prompt(now))
  h.control(keyCap('A D','шаг')+keyCap('Пробел','вверх')+keyCap('S','вниз')+keyCap('E','клюв')+keyCap('F',me.whistle>now?cd(me.whistle,now)+' с':'позвать кота'))
 }
 time(h,now){
  const {a}=this.m,ready=a.phase==='ready'
  h.time(ready?'Старт':a.data.clearAt?'Стая в сборе':'Осталось',a.end-now+999,false,!ready&&a.end-now<9500&&!a.data.clearAt)
  h.count(now,'Вперёд!')
 }
 destroy(){
  this.m.hud.pStand.classList.remove('pHostile')
  this.set?.destroy()
  super.destroy()
 }
}
