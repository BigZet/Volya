import {I,K} from './ui'
import {sfx} from './sound'
import {keyCap} from './partyHud'
import {stamp,cd} from './partyArenaView'
import {clamp} from './partyTracks.js'
import {taggedName} from './partyRules.js'
import {Cabinet,lerpScalar} from './partyCabinet'
import {cakeAim,cakeDrive,cakeFloor,cakeHold,cakeIcing,cakeLimit,cakePoint,cakeRoute,cakeSlot,cakeStep,cakeStill,cakeToppings} from './partyCake.js'
import {CakeSet} from './partyCakeArt'

const aqua='#9cfadc',rose='#ff9f91',gold='#ffdb76'
const unpack=r=>({
 x:r[0]*.001,y:r[1]*.001,vx:r[2]*.001,vy:r[3]*.001,roll:r[4]*.001,
 spin:r[5]*.001,slide:r[6]*.001,slip:r[7]*.001,rest:r[8]*.001,wear:r[9]*.001
})
const arrow=bits=>bits&4?'arrow-up':bits&8?'arrow-down':bits&1?'arrow-left':bits&2?'arrow-right':''
const dentLine=n=>n===0?'Без вмятин':n===1?'Одна вмятина':'Вмятины · '+n
export class CakeView extends Cabinet{
 start(){
  this.open('pBakery',{key:0xffeddf,energy:1.86,edge:1.551,bounce:1.38,env:.473,fov:27})
  const {m}=this
  this.round=-1
  const many=m.a.members.length>3
  for(const u of m.a.members)this.makeBird(u,0,1,0,(u.bird===0?.296:u.bird===2?.233:.271)*(many?.8:1))
  this.card=this.note('pStageSign pCakeRecipe')
  this.level=this.note('pTrayAngle','<b></b><i></i>')
  this.stability=this.note('pStageSign pStability')
  this.roundSetup()
  this.set=new CakeSet(this)
 }
 roundSetup(){
  const {a}=this.m,d=a.data
  this.layout=cakeRoute(d.index,d.seed,!!a.opt.hard)
  this.round=a.round;this.sample=d.sample
  this.q=unpack(d.pose)
  this.poseRow=d.pose;this.controls=d.controls
  this.braced=d.braced;this.next=d.next
  this.keys.clear();this.sent=-1
  this.focus=this.q.x+.839
  this.set?.reset()
 }
 state(){
  const {a}=this.m,d=a.data
  if(a.round!==this.round)return this.roundSetup()
  if(d.sample>=this.sample)this.pose({at:d.sample,round:a.round,...d})
 }
 pose(msg){
  if(msg.round!==this.round||msg.at<this.sample)return
  this.sample=msg.at;this.poseRow=msg.pose;this.controls=msg.controls
  this.next=msg.next;this.braced=msg.braced
 }
 key(code,repeat){
  if(code==='KeyF'||code==='KeyE'){
   if(!repeat)this.primary()
   return true
  }
  return this.startKeys(code,repeat)
 }
 primary(){
  const {m}=this
  if(m.a.phase!=='live'||m.a.data.clearAt)return
  if(this.braced>this.g.now()||m.me.brake>this.g.now())return
  m.input('brace',{round:this.round})
 }
 peck(){this.primary()}
 help(){
  return 'Держите D, чтобы полететь вправо. Поднимайте свой край пробелом, опускайте на S. Если разойтись по высоте, торт съедет к низкому краю. В случае заноса нажмите F, чтобы затормозить всей стаей. Летите над чайником и под скалкой. Совместите верх торта с украшением и замрите, пока не загорится кольцо. На финише поставьте поднос на блюдо.'
 }
 event(e){
  const {m,g}=this,h=m.hud
  switch(e.what){
   case'cake-brake':
    sfx('flurry',0,.59)
    if(e.grab)h.toast(e.id===g.id?'Подхватили!':taggedName(m.a,e.id)+' подхватил торт','hand-heart',aqua,900)
    break
   case'cake-collect':
    sfx('catch',0,.64);sfx('bell',0,.46)
    this.set.spray(false,e.at)
    break
   case'cake-splash':
    sfx('water',0,.79)
    this.fx.classList.toggle('pDropsRight',e.side>0)
    this.fx.animate([{opacity:.95,transform:'scale(.96)'},{opacity:0,transform:'scale(1.13)'}],{duration:930})
    h.toast(e.repair?'Поправляем крем · −'+(m.a.opt.hard?'5,4':'3')+' с':'Крем на крыльях!','chef-hat',rose,1180)
    break
   case'cake-ready':
    this.set.spray(true,e.at)
    sfx('power',0,.7)
    if(this.layout.index===1)sfx('purr',0,.65)
    h.toast(e.stars===3?'Без единой вмятины!':this.layout.order.customer,'party-popper',gold,2240)
    for(const p of this.bodies)p.bird.move('heart',g.t)
    break
  }
 }
 steer(now,dt){
  const {q,m,g,bodies,layout}=this,d=m.a.data
  const aim=layout.points[this.next]
  const pose=unpack(this.poseRow)
  const players=bodies.filter(p=>!m.a.members[p.i].left&&!m.a.members[p.i].offline)
  const count=this.count=players.length
  const pilots=players.map((p,i)=>{
   p.slot=cakeSlot(i,count)
   p.bits=p.id===g.id?Math.max(0,this.sent):this.controls[p.i]||0
   return {side:p.slot,bits:p.bits}
  })
  if(aim&&m.a.phase==='live'&&!d.clearAt){
   const age=clamp((now-this.sample)*.001,0,.09)
   const steps=Math.max(1,Math.ceil(age*100))
   const drive=cakeDrive(pilots)
   for(let j=0;j<steps;j++)cakeStep(pose,drive,layout,aim,now-d.start,age/steps,this.braced>now)
  }
  for(const key of ['x','y','vx','vy','roll','spin','slide','slip','rest','wear'])q[key]=lerpScalar(q[key],pose[key],29.4,dt)
  if(d.clearAt){
   q.y=lerpScalar(q.y,cakeFloor,11,dt)
   q.roll=lerpScalar(q.roll,0,12,dt)
  }
  this.focus=lerpScalar(this.focus,q.x+clamp(.801+q.vx*.149,-.511,1.083)*clamp((layout.end-q.x)*.55),8.83,dt)
  // Keep the carriers and their names clear of the timer when the board
  // rises. The moving ledge below still stays visible over the key strip.
  this.viewY=lerpScalar(this.viewY??1.111,1.111+clamp((q.y-.87)*.77),7.3,dt)
  this.frameBox(5.916,3.717,this.viewY,this.focus,.152)
  for(const p of bodies){
   if(!players.includes(p)){this.placeBird(p,null,dt);continue}
   const side=p.slot,odd=p.i%2===1,steer=p.bits
   const cmd=steer&4?1:steer&8?-1:0
   const peak=(p.i%3)*.039+Math.sin(g.t*5+p.i*3.13)*.018
   const fwd=steer&2?.052:steer&1?-.052:0
   const finished=d.clearAt?clamp((now-(d.clearAt-2600))/1040):0
   const lift=q.y+.794+side*.602*Math.sin(q.roll)+peak+cmd*.128+finished*.13
   const lane=side*(count>4?.938:.795)+fwd+q.vx*.077
   const x=q.x+lane*(1+finished*.41)
   const z=.01+(odd?.116:-.145)
   const face=finished?(side>0?-1:1):q.vx<-.381?-1:1
   const newY=lerpScalar(p.body.position.y,lift,9.81,dt)
   const newX=lerpScalar(p.body.position.x,x,21.11,dt)
   this.placeBird(p,{x:newX,y:newY,z,fly:true,vx:q.vx,vy:q.vy*.81+cmd*.54,face,corner:finished*.222},dt)
   const icon=arrow(steer)
   stamp(p.tag,icon?I(icon,13):'')
  }
  this.layoutNames()
 }
 frame(now,dt){
  this.updateKeys()
  this.steer(now,dt)
  this.set.update(now,dt)
  const {q,m,layout,card,level,stability}=this,d=m.a.data
  const target=layout.points[this.next]
  const braced=now<this.braced
  const age=Math.max(0,now-d.start)
  level.hidden=!!d.clearAt||m.a.phase!=='live'
  if(!level.hidden){
   this.placeLabel(level,q.x,q.y-.144,.37)
   level.classList.toggle('alert',Math.abs(q.slide)>.176||Math.abs(q.roll)>.227)
   level.classList.toggle('safe',braced)
   level.lastElementChild.style.left=(50+clamp(q.slide/.303,-1,1)*46)+'%'
   level.firstElementChild.style.transform='rotate('+(-q.roll)+'rad)'
  }
  card.hidden=!target||target.x-q.x>3.38
  if(!card.hidden){
   const station=target.type>=0,ingredient=cakeToppings[target.type]
   const y=cakePoint(target,age)
   const align=cakeAim(q,target,age)
   const yes=cakeStill(q,target,age)
   const done=Math.round(100*clamp(q.rest/cakeHold(target)))
   const name=yes?'Держите · '+done+'%':align?'Выровняйте':station?'Добавьте '+ingredient.word:'Сюда!'
   const icon=yes?'circle-check':station?ingredient.icon:'utensils'
   stamp(card,I(icon,15)+' '+name)
   card.classList.toggle('aligned',yes)
   card.style.setProperty('--pin',yes?aqua:ingredient?.color||gold)
   const x=target.x+(target.x-q.x<.88?.858:0)
   this.placeLabel(card,x,station?y+cakeIcing+(target.x-q.x<.88?-.122:.301):.284,.243)
  }
  stability.hidden=!braced||!!d.clearAt
  if(!stability.hidden){
   this.placeLabel(stability,q.x-.978,q.y+.075,.16)
   stamp(stability,I('hand-heart',13)+' '+cd(this.braced,now)+' с')
  }
 }
 prompt(now){
  const {m,layout,q,braced}=this,{a,me}=m,d=a.data
  if(a.phase==='ready')return layout.order.customer+' · '+layout.order.flavour.toLowerCase()+' торт'
  if(d.clearAt)return I('star',18).repeat(Math.max(1,3-Math.min(d.dents,2)))+' Подано!'
  const goal=layout.points[this.next]
  if(!goal)return 'Поднимайте бокалы!'
  const diff=cakePoint(goal,now-d.start)-q.y
  const brake=me.brake<=now&&braced<=now
  if(Math.abs(q.slide)>.209||Math.abs(q.roll)>.246){
   const low=q.slide<-.032||Math.abs(q.slide)<=.032&&q.roll>0
   const hint=low?'Поднимите левый край':'Поднимите правый край'
   return brake?K('F')+' Ловите торт!':this.count===1?'Отпустите клавиши для равновесия':hint+' · '+K('Пробел')
  }
  if(goal.x-q.x<.79){
   const aim=cakeAim(q,goal,now-d.start),flat=cakeStill(q,goal,now-d.start)
   if(goal.x-q.x>.307)return K('D')+' Подведите торт чуть правее'
   if(flat)return 'Так держать! Осталось '+Math.max(0,Math.ceil((cakeHold(goal)-q.rest)*10)*.1).toFixed(1).replace('.',',')+' с'
   if(aim)return brake?K('F')+' Замрите на полсекунды':'Сбросьте скорость, выровняйте края'
   if(diff>.176)return K('Пробел')+' Поднимите торт к украшению'
   if(diff<(goal.type<0?-.069:-.174))return goal.type<0?K('S')+' Поставьте поднос на блюдо':K('S')+' Чуть ниже, до кольца'
   return K('D')+' Чуть правее'
  }
  const obs=layout.obstacles.find(o=>o.x-q.x>-.837&&o.x-q.x<2.61)
  if(obs&&obs.x<goal.x){
   const gap=cakeLimit(obs,now-d.start)
   if(obs.kind==='pot'&&q.y<gap+.118)return K('Пробел')+' Перелетите чайник'
   if(obs.kind==='pin'&&q.y>gap-.096)return K('S')+' Спуститесь под скалку'
   if(obs.kind==='steam')return K('S')+' Против пара · держите поднос ровно'
  }
  if(goal.x-q.x<2.26&&goal.type>=0)return 'Совместите верх торта с кольцом и замрите'
  if(goal.type<0)return 'Осторожно на блюдо, чай уже подали'
  return K('D')+' Вправо · держите '+K('Пробел')+(this.count>1?' вместе':' для подъёма')
 }
 hud(h,now){
  const {m,layout,q}=this,{a,me}=m,d=a.data
  const goal=layout.points[this.next]
  const point=goal?.type>=0?cakeToppings[goal.type]:null
  const collected=Math.min(this.next,layout.points.length-1)
  h.action(layout.order.title,'Украшения '+collected+' из '+(layout.points.length-1),clamp(q.x/layout.end),'Заказ '+a.round+' из '+a.total)
  stamp(h.pStand,'<i style="color:'+(point?.color||gold)+'">'+I(point?.icon||'utensils',25)+'</i><div><b>'+(d.clearAt?'Готово!':point?'Добавьте '+point.word:'Подайте на стол')+'</b><small>'+dentLine(d.dents)+'</small></div>')
  h.pStand.classList.toggle('pHostile',Math.abs(q.slide)>.211)
  h.line(this.prompt(now))
  h.control(keyCap('A D','нести')+keyCap('Пробел','приподнять край')+keyCap('S','опустить')+keyCap('F',me.brake>now?cd(me.brake,now)+' с':'подхватить'))
 }
 time(h,now){
  const {a}=this.m,ready=a.phase==='ready'
  h.time(ready?'Старт':a.data.clearAt?'Готово':'Заказ',a.end-now+999,false,!ready&&a.end-now<9300&&!a.data.clearAt)
  h.count(now,'Понесли!')
 }
 destroy(){
  this.m.hud.pStand.classList.remove('pHostile')
  super.destroy()
 }
}
