import * as T from 'three'
import {I,K,safe} from './ui'
import {V,group,pipe,oval,cyl,ring,grid,mat,mesh,flat,glow,pack,rod} from './geo'
import {sfx} from './sound'
import {ArenaView,stamp,cd,glow as flash} from './partyArenaView'
import {keyCap} from './partyHud'
import {taggedName,gameColors,distanceText,formatValue} from './partyRules.js'
import {sum,delta,dist,unit,dot,len,clamp,lerp} from './partyTracks.js'
import {perches,slotPoint,onWire,inCone,charge,gustReach,peakReach,chargeDuration} from './partyRoost.js'
import {Antenna,landable,perchChoice,settle} from './partyRoostView'
import {displayProp,pennants} from './partyArenaArt'
import {tau} from './partyArena.js'

const hot='#ffb99e',mint='#8bf4d7'
function breeze(parent){
 const root=group(parent)
 for(let i=0;i<3;i++){
  const paper=flat(0xffefbd,{transparent:true,opacity:.8,depthWrite:false})
  const stripe=ring(root,0,0,-i*.218,.58,.017,paper,30,4.731)
  stripe.rotation.z=i*1.96
 }
 root.visible=false
 return root
}
class Gusts{
 constructor(parent){this.g=parent;this.events=[];this.shields=new Map()}
 puff(e){
  let p=this.events.find(o=>!o.visible)
  if(!p){p=breeze(this.g);this.events.push(p)}
  p.visible=true;p.e=e
  p.quaternion.setFromUnitVectors(V(0,0,1),V(...e.dir))
 }
 mark(id,q,brace,wind){
  if(!brace&&!wind)return
  let o=this.shields.get(id)
  if(!o){
   o=group(this.g)
   ring(o,0,0,0,.331,.019,flat(0xffe2a2,{transparent:true,depthWrite:false}),27).rotation.x=Math.PI/2
   ring(o,0,.027,0,.305,.008,flat(0xffe2a2),27).rotation.x=Math.PI/2
   this.shields.set(id,o)
  }
  o.visible=true;o.position.fromArray(q)
  o.scale.setScalar((this.scale||1)*(brace?1.22:.71+wind*.516))
  o.rotation.z=.076*Math.cos(this.now*.019)
  for(let r of o.children)r.material.color.setHex(brace?0x74f6df:0xffb464)
 }
 update(now,field){
  this.now=now;this.scale=Math.max(1,field.scale*.47)
  for(let o of this.shields.values())o.visible=false
  for(let o of this.events)if(o.visible){
   const e=o.e,t=clamp((now-e.at)/455)
   if(t===1){o.visible=false;continue}
   o.position.fromArray(sum(e.p,e.dir,t*gustReach[field.id]*(.56+.37*e.power)))
   o.scale.setScalar(field.scale*(.19+t*(.73+.48*e.power)))
   for(let r of o.children){
    r.rotation.z+=.041
    r.material.opacity=.81*(1-t)
   }
  }
 }
}

export class PeakView extends ArenaView{
 start(){
  const {m,field}=this,{hud:h,a}=m
  this.lines=perches[a.zone]
  this.towers=this.lines.map((p,i)=>new Antenna(m.group,field,p,i))
  this.choices=this.lines.map(p=>perchChoice(p,m.me.place,a.members.length))
  this.gust=new Gusts(m.group)
  pennants(m.group,field,true)
  this.press=0;this.turbulence=0;this.launchAt=0
  h.pCross.className='pCross pFan'
  stamp(h.pCross,'<i></i><b></b>')
  h.pDetail.className='pDetail pPeak'
  stamp(h.pDetail,'<div class="pImpulse"></div><div class="pWing"><span>'+I('wind',17)+'</span><div><i></i></div></div>')
  this.reaction=h.pDetail.firstElementChild
  this.meter=h.pDetail.lastElementChild
 }
 help(){
  return 'Подлетите к золотой антенне, посмотрите на неё и нажмите Z. Время засчитывается, пока рядом нет соперника на той же перекладине. Удерживайте Q, наведитесь и отпустите для взмаха. F перед чужим взмахом отражает удар. Каждые 18 секунд корона переходит на другую антенну.'
 }
 get spot(){return this.choices[this.m.a.data.index]}
 get here(){return this.g.flight.seat?.party&&onWire(this.lines[this.m.a.data.index],this.g.flight.p.toArray())}
 land(){
  const {m,g}=this,h=m.hud,me=m.me
  if(m.a.phase!=='live'||g.flight.dock)return
  if(this.here){g.flight.unseat(true);return}
  if(g.now()<me.stun){h.toast('Вас сдуло. Сначала расправьте крылья','wind',hot,810);return}
  const check=landable(g,this.spot,peakReach[m.a.zone])
  if(!check.near){h.toast('Подлетите ближе к короне','crown',hot,855);return}
  if(!check.aimed){h.toast('Посмотрите на перекладину','eye',hot,1100);return}
  if(!settle(g,this.spot))h.toast('Заход закрыт. Попробуйте с другой стороны.','rotate-ccw',hot)
 }
 begin(){
  const {m,g}=this,now=g.now(),me=m.me
  if(m.a.phase!=='live'||this.press||now<Math.max(me.gust,me.stun,me.reflect))return
  this.press=now
  m.input('charge')
 }
 wave(){
  if(!this.press)return
  const {m,g}=this
  this.press=0
  if(g.dialog||m.a.phase!=='live')return
  m.input('wave',{dir:g.aimCam.getWorldDirection(V()).toArray()})
 }
 peck(){this.begin();this.wave()}
 key(code,repeat){
  if(code==='KeyQ'){if(!repeat)this.begin();return true}
  if(code==='KeyF'){if(!repeat)this.m.input('block');return true}
  if(code==='KeyZ'){if(!repeat)this.land();return true}
 }
 release(code){if(code==='KeyQ')this.wave()}
 event(e){
  const {g,m,field}=this,h=m.hud,own=e.id===g.id
  if(e.what==='wave'){
   this.gust.puff(e)
   sfx('jump',0,own?.81:.41)
   this.actors.actor(e.id)?.move('flap',g.t)
   if(own&&!e.n)h.toast('Не достали!','wind',hot,664)
  }
  if(e.what==='blow'){
   g.effects.burst(V(...e.p),'puff',0,8,field.scale)
   if(own){
    const f=g.flight
    this.press=0;this.turbulence=e.at+594
    f.dock=null;f.unseat();f.fly=true;f.grace=.29;f.dash=.173
    f.v.fromArray(e.dir).multiplyScalar([3.41,16.3,7.91][m.a.zone]*e.force)
    f.v.y+=.78
    flash(this.reaction,719)
    h.toast(e.reflected?'Ваш взмах отразили!':'Вас сдуло!','wind',hot,900)
    sfx('fail',0,.67)
   }else if(e.from===g.id&&!e.reflected){h.toast('Сдули с курса!','wind',mint,870);sfx('catch',0,.57)}
  }
  if(e.what==='parry'&&own){h.toast('Ответный порыв!','shield-check',mint,1140);sfx('power',0,.68)}
  if(e.what==='swap'){h.toast('Корона сменила место!','crown','#ffdd82',1360);sfx('bell',1,.46)}
  if(e.what==='brace'&&own)sfx('switch',0,.38)
 }
 before(dt,input){
  if(this.turbulence>this.g.now()){this.g.flight.energy=1;return false}
  return this.float(dt,input)
 }
 frame(now,dt){
  const {g,m,field}=this,{me,a}=m,d=a.data
  this.observe(dt)
  if(this.press&&now-this.press>chargeDuration+395)this.wave()
  const change=a.phase==='live'&&d.swapAt-now<3450&&a.round<a.total
  for(let tower of this.towers)tower.update(now,tower.id===d.index,change&&tower.id===d.next,d.crowded&&tower.id===d.index)
  this.gust.update(now,field)
  let targets=0,weight=this.press?charge(now,this.press):0
  const dir=g.aimCam.getWorldDirection(V()).toArray(),src=this.chest()
  for(let [id,p]of this.pilots){
   if(id===g.id&&!g.flight.subject)continue
   if(id!==g.id&&p.m.stun<=now&&inCone(src,dir,p.p,gustReach[a.zone],weight))targets++
   this.gust.mark(id,p.p,p.m.reflect>now,p.m.windUp?charge(now,p.m.windUp):0)
  }
  m.hud.pCross.classList.toggle('locked',targets>0)
  this.targets=targets
  this.meter.hidden=!this.press
  if(this.press)this.meter.querySelector('i').style.width=weight*100+'%'
 }
 scan(overlay){
  const {m,g}=this,d=m.a.data
  const line=this.lines[d.index]
  if(!this.here){
   const q=sum(line.q,[0,.57,0])
   overlay.pin('pAerial',q,'crown',line.label+' · '+distanceText(g.flight.p.distanceTo(this.spot.q)),'pPartyPeak',true)
  }
  for(let [id,p]of this.pilots){
   if(id===g.id||p.m.stun>g.now())continue
   if(p.m.windUp||p.m.sitting){
    const q=sum(p.p,[0,.37+dist(g.cam.position.toArray(),p.p)*.073,0])
    overlay.pin('pAlly-'+id,q,p.m.windUp?'wind':'bird',p.m.name,p.m.windUp?'pPartyGust':'pPlayerPin',this.here)
   }
  }
  this.centerPin(overlay)
 }
 hud(h,now){
  const {g,m}=this,{a,me}=m,d=a.data
  let swap=cd(d.swapAt,now),soon=swap<=4&&a.round<a.total&&a.phase==='live'
  const mine=d.owner===g.id
  const title=mine?'Антенна ваша':d.crowded?'На антенне тесно':d.owner?'Сбейте лидера':'Займите антенну'
  h.action(title,soon?'Дальше · '+this.lines[d.next].label+' через '+swap+' с':d.owner?safe(taggedName(a,d.owner))+' · '+formatValue(a.mode,a.members.find(x=>x.id===d.owner)?.score||0):d.crowded?'Сдуйте соперников взмахом':'Золотая перекладина · '+this.lines[d.index].label,a.phase==='live'?(d.swapAt-now)/18000:null)
  h.scores()
  const can=landable(g,this.spot,peakReach[a.zone])
  let msg=this.limitText(now)
  if(!msg){
   if(me.stun>now)msg='Поймайте равновесие'
   else if(me.reflect>now)msg=I('shield-check',16)+' Отражение порыва'
   else if(this.press)msg='Отпустите Q для взмаха'
   else if(!this.here&&!g.flight.dock)msg=can.near?can.aimed?K('Z')+' Сесть на антенну':'Посмотрите на перекладину':'Подлетите к короне · '+distanceText(can.d)
   else if(this.here&&d.crowded)msg=K('Q')+' Сдуйте соперника'
   else if(mine)msg='Удерживайте антенну'
  }
  h.line(msg)
  let gust=cd(me.gust,now),block=cd(me.guard,now)
  h.control(keyCap('Z',this.here?'взлететь':'сесть')+keyCap('Q',gust?gust+' с':'зажать и отпустить')+keyCap('F',block?block+' с':'отразить'))
 }
 time(h,now){
  let {a}=this.m,t=a.end-now
  h.time(a.phase==='ready'?'Начало':'Осталось',t+999,false,t<9000&&a.phase==='live')
  h.count(now,'Выше!')
 }
}
