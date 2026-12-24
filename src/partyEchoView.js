import {I,K,safe} from './ui'
import {V} from './geo'
import {sfx} from './sound'
import {keyCap} from './partyHud'
import {gameColors,taggedName,playerSort} from './partyRules.js'
import {poses,stageLabels} from './partyEcho.js'
import {Theatre} from './partyTheatre'
import {stamp,glow,cd} from './partyArenaView'
import {clamp} from './partyTracks.js'
const pad=(i,state)=>'<button data-do="party-input-step-'+i+'" style="--pose:'+poses[i][3]+'" aria-label="'+poses[i][1]+'"><u>'+I(poses[i][2],24)+'</u><b>'+poses[i][1]+'</b>'+K(i+1)+'</button>'
const modes=['Смотрим','Повторяем','Добавляем','Поклон']
const lime='#9af3c7',rose='#ff9fa5',amber='#ffda83'
export class EchoView{
 constructor(m){this.m=m;this.g=m.g}
 start(){
  const {m,g}=this,h=m.hud
  this.theatre=new Theatre(m)
  this.signal=new AbortController()
  g.canvas.addEventListener('pointerdown',e=>e.stopImmediatePropagation(),{capture:true,signal:this.signal.signal})
  if(g.locked)g.release()
  h.pDetail.className='pDetail pTheatre'
  const tags=m.a.members.map(u=>'<div class="pStagePilot" style="--artist:'+gameColors[u.place%6]+'"><i></i><span>'+safe(u.name)+'</span><em></em></div>').join('')
  stamp(h.pDetail,'<div class="pAudience"></div><div class="pScore"><b></b><div></div></div><div class="pEnsemble">'+tags+'</div>'+
   '<div class="pCueCards">'+poses.map((_,i)=>pad(i)).join('')+'</div><div class="pEchoMsg"></div><div class="pBeatStrip"><i></i></div>')
  for(let c of ['pScore','pAudience','pCueCards','pEchoMsg','pEnsemble','pBeatStrip'])this[c]=h.pDetail.querySelector('.'+c)
  this.tone=this.pScore.firstElementChild;this.slots=this.pScore.lastElementChild
  this.keys=Array.from(this.pCueCards.querySelectorAll('button'))
  this.faces=Array.from(this.pEnsemble.children)
  this.latest=-1;this.single=0;this.foreign=0
  this.ripples={}
 }
 view(){return this.theatre.view}
 help(){
  let then=this.m.a.data.rolling?'Ход переходит по кругу. Смотрите на имена и цвет клеток, запомните жесты своего цвета и отвечайте в свой ход.':'Вся стая повторяет одну цепочку. У каждой птицы свой темп.'
  return 'Запомните движения. Повторяйте их клавишами 1–6 или кнопками на экране. '+then+' Ошибка отнимает общее сердечко. Нажмите F для повтора показа. После каждого танца один из вас добавляет свой жест.'
 }
 get can(){
  const {me,a}=this.m,d=a.data
  return a.phase==='live'&&((d.stage==='add'&&d.owner===me.id)||(d.stage==='copy'&&me.done<d.count&&(!d.rolling||d.owner===me.id)))
 }
 before(){return true}
 button(name,i){
  if(name==='step')this.press(+i)
  if(name==='encore')this.m.input('encore')
 }
 press(i){
  const {m,g}=this,{me,a}=m,d=a.data
  if(!this.can||g.now()<me.stun||g.now()-this.single<114)return
  this.single=g.now();m.input('pose',{i})
 }
 key(code,repeat){
  if(/^(Digit|Numpad)[1-6]$/.test(code)){if(!repeat)this.press(+code.slice(-1)-1);return true}
  if(code==='KeyF'){if(!repeat&&this.m.a.data.stage==='copy')this.m.input('encore');return true}
  if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space','KeyZ','KeyV','KeyH','KeyP','KeyO'].includes(code))return true
 }
 event(e){
  const {m,g}=this,h=m.hud,d=m.a.data
  if(e.what==='pose'){
   this.theatre.pose(e.id,e.i,e.at)
   this.ripples[e.id]={i:e.i,until:e.at+(e.demo?d.beat*.92:490)}
   if(e.demo||e.id===g.id||d.rolling){
    this.latest=e.i;this.until=e.at+(e.demo?d.beat*.887:324)
    const u=m.a.members.find(x=>x.id===e.id)
    sfx(['peck','call','jump','catch','page','flurry'][e.i],u?.bird||0,e.demo?.41:.27)
   }
  }else if(e.what==='error'){
   const me=e.id===g.id
   this.latest=-1
   glow(this.pAudience,480)
   h.toast(!e.id?'Время вышло. Ещё раз!':me?'Мимо. Попробуйте ещё.':taggedName(m.a,e.id)+' сбивается','heart',rose,820)
   sfx('fail',0,.52)
  }else if(e.what==='encore'){
   h.toast('Покажем ещё раз!','rotate-ccw',amber,1130)
  }else if(e.what==='applause'){
   h.toast(e.perfect?'Без ошибок! +2 каждому':'Этот танец выучили!','party-popper',lime,1400)
   sfx('power',0,.67)
   for(let p of this.theatre.players)this.theatre.pose(p.id,3,e.at)
  }else if(e.what==='repeat'){
   this.latest=-1;sfx('catch',0,.54)
  }
 }
 frame(now,dt){
  const {g,m}=this,{a,me}=m,d=a.data
  if(g.locked)g.release()
  this.theatre.update(now,dt)
  const view=this.theatre.view,can=this.can
  const active=now<this.until?this.latest:-1
  const id=this.focusId()
  for(let [i,p]of this.theatre.players.entries()){
   const u=a.members[i],el=this.faces[i],mine=u.id===me.id
   const pos=V(p.x,-.024,.067).project(view.cam)
   el.style.transform='translate3d('+Math.round((1+pos.x)*g.width*.5)+'px,'+Math.round((1-pos.y)*g.height*.5)+'px,0) translate(-50%,-50%)'
   el.classList.toggle('performing',u.id===id||mine&&d.stage==='copy'&&can)
   el.hidden=u.left||u.offline
   const ripple=this.ripples[u.id]
   let glyph=now<ripple?.until?poses[ripple.i]:null
   stamp(el.lastElementChild,glyph?I(glyph[2],16):d.stage==='copy'&&!u.bot?(d.rolling?'':u.done+'/'+d.count):mine?'вы':'')
   el.style.setProperty('--glint',glyph?.[3]||'#fff2c0')
  }
  for(let [i,el]of this.keys.entries()){
   el.classList.toggle('lit',i===active)
   el.disabled=!can||now<me.stun
  }
  this.pBeatStrip.firstElementChild.style.transform='scaleX('+clamp((a.end-now)/Math.max(1,a.end-a.from))+')'
 }
 focusId(){
  const d=this.m.a.data
  if(d.stage==='watch'||d.stage==='add'||d.stage==='copy'&&d.rolling)return d.owner
 }
 hud(h,now){
  const {m,g}=this,{a,me}=m,d=a.data
  const n=d.count,stage=d.stage,owner=d.owner,ready=a.phase==='ready'
  const index=stage==='watch'?d.index:d.rolling?d.index:me.done
  const who=taggedName(a,d.owner),mine=d.owner===me.id
  const moves=d.rolling?d.moves:me.moves
  const shade=d.dancers.map(id=>gameColors[a.members.find(x=>x.id===id)?.place%6])
  const cards=Array.from({length:n},(_,j)=>{
   const show=stage==='watch',cue=j===index
   const val=!show&&moves?.[j]!=null?poses[+moves[j]]:null
   const actual=val||(show&&cue&&d.glyph>=0?poses[d.glyph]:null)
   const cls=(cue&&stage!=='add'?' now':'')+(actual?' shown':'')
   const label=actual?I(actual[2],20):show&&j<index?I('check',16):j+1
   let color=actual?.[3]||(d.rolling?shade[j]:'#b9d8ca')
   return '<span class="'+cls+'" style="--card:'+color+'">'+label+(d.rolling?'<i style="background:'+shade[j]+'"></i>':'')+'</span>'
  }).join('')
  stamp(this.slots,cards)
  let prompt=''
  if(ready)prompt='Запомните жесты по порядку'
  else if(stage==='watch')prompt=d.rolling?'Запомните жесты своего цвета':'Следите за птицами'
  else if(stage==='copy'){
   if(d.rolling)prompt=mine?'Ваш ход!':'Ходит '+safe(who)
   else if(me.done===d.count)prompt='Готово! Ждём стаю'
   else prompt='Повторите движения'
  }else if(stage==='add')prompt=mine?'Добавьте любой жест':'Жест добавляет '+safe(who)
  else if(stage==='cheer')prompt='Вместе!'
  stamp(this.tone,prompt)
  const hearts=Array.from({length:d.max},(_,i)=>'<i class="'+(i<d.lives?'yes':'')+'">'+I('heart',15)+'</i>').join('')
  h.action(ready?'Повторяй за мной':stage==='copy'&&!this.can&&d.rolling?'Ход стаи':stageLabels[stage],'<span class="pHearts">'+hearts+'</span>',null,'Танец '+a.round+' из '+a.total)
  const mode=d.rolling?'По очереди':'Хором'
  stamp(h.pStand,'<small>'+mode+'</small><strong>'+safe(me.name)+'</strong><b>'+me.score+' '+I('star',14)+'</b>')
  const replay=stage==='copy'&&d.encores>0
  stamp(this.pEchoMsg,replay?'<button data-do="party-input-encore">'+K('F')+' Показать ещё раз · '+d.encores+'</button>':stage==='watch'?I('eye',16)+' Сначала смотрим':d.rolling?'Цвет клетки показывает, чей сейчас ход':'')
  h.line('');h.control('')
 }
 time(h,now){
  const {a}=this.m,ms=a.end-now
  h.time(a.phase==='ready'?'Начало':a.data.stage==='watch'?'Показ':'Осталось',ms+999,false,ms<3400&&a.data.stage==='copy')
  if(a.phase==='ready'||a.round===1&&a.data.stage==='watch'&&a.data.index===-1)h.count(now,'Смотрите!')
 }
 destroy(){this.signal.abort();this.theatre.destroy()}
}
