import * as T from 'three'
import {I,K,safe,prefs} from './ui'
import {sfx} from './sound'
import {V,group,PI,TAU,glow,flat,dispose,box,ring,pack} from './geo'
import {paintBird} from './pigment'
import {cast} from './flight'
import {delta,dist,lerp,dot,unit,sum,clamp} from './partyTracks.js'
import {timeText,distanceText,taggedName,publicBird,gameColors} from './partyRules.js'
import {keyCap} from './partyHud'
import {StageBirds} from './partyBots'
import {hideSpace,catchRay,inside,heatColor} from './partyHideSpots.js'

const stamp=(e,s)=>{if(e.h!==s){e.h=s;e.innerHTML=s}}
const colorChip=ink=>'<i class="pInk" style="--ink:#'+ink+'"></i>'
const origin=f=>[f.p.x,f.p.y+f.viewHeight,f.p.z]
const yawError=a=>Math.atan2(Math.sin(a),Math.cos(a))

// Read a single 9×9 patch after the normal scene pass, before the swap.
// HUD and browser chrome are not part of the drawing buffer. No second
// scene render or persistent framebuffer is needed for the colour picker.
function sampleCenter(renderer){
 const gl=renderer.getContext(),n=9,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
 if(w<n||h<n||gl.isContextLost()||renderer.getRenderTarget())return
 const src=new Uint8Array(n*n*4)
 gl.readPixels((w-n)>>1,(h-n)>>1,n,n,gl.RGBA,gl.UNSIGNED_BYTE,src)
 const comp=[[],[],[]]
 for(let i=0;i<src.length;i+=4)for(let j=0;j<3;j++)comp[j].push(src[i+j])
 const median=comp.map(channel=>{
  channel.sort((a,b)=>a-b)
  return Math.round(clamp(channel[40]*.923+2,21,232))
 })
 return median.map(q=>q.toString(16).padStart(2,'0')).join('')
}

export class HideView{
 constructor(m){
  this.m=m;this.g=m.g;this.layout=hideSpace[m.a.zone]
  this.bots=new StageBirds(m)
  this.paints=new Map()
  this.pulse=null;this.flash=null;this.sampling=false;this.sampleAt=0
  this.peek=0;this.nextPeek=0;this.lastAim=0
 }
 start(){
  const {m,g}=this
  for(let u of m.a.members)if(u.bot){
   const [area,x,y,z,yaw]=this.layout.spots[u.spot]
   this.bots.set(u.id,[x,y,z],yaw,.045,32,true)
  }
  const scene=g.world.scene,prior=scene.onAfterRender
  this.after=(renderer,scene,camera,...args)=>{
   prior?.call(scene,renderer,scene,camera,...args)
   if(!this.sampling||camera!==g.cam||renderer.getRenderTarget())return
   this.sampling=false
   try{
    const ink=sampleCenter(renderer)
    if(ink&&m.busy()&&!m.me.seeks)m.input('ink',{ink})
   }catch{
    m.hud.toast('Цвет недоступен. Выберите узор на B.','palette')
   }
  }
  this.previous=prior;scene.onAfterRender=this.after
  this.blind=false
  this.state()
 }
 state(prev){
  const {m,g}=this,{a,me}=m
  const blind=a.phase==='ready'&&me.seeks&&!a.data.solo
  if(blind&&!this.blind)g.keys.clear()
  this.blind=blind
  m.hud.root.classList.toggle('party-blind',blind)
  if(a.phase!=='ready'&&g.dialog==='wardrobe')g.dismiss()
  if(prev?.round!==a.round||prev?.phase!==a.phase){
   this.pulse=null;this.peek=0
   this.m.hud.pDetail.innerHTML=''
   this.m.hud.pDetail.h=''
  }
 }
 event(e){
  const {m,g}=this,{a,me,hud:h}=m
  if(e.what==='pulse'){
   this.pulse=e;this.pulseStop=e.at+(a.data.solo?4700:3140)
   sfx('call',e.bird,.53)
  }else if(e.what==='hunt'){
   sfx('power',0,.75)
   h.toast(e.seeker===g.id?'Готовы или нет, иду искать!':'Водящий открыл глаза','eye','#ffe483',2100)
  }else if(e.what==='dyed'){
   h.toast('Цвет принят','palette','#affed9',1200);sfx('catch',0,.76)
  }else if(e.what==='fake'){
   h.toast('Ложный след','audio-lines','#ffdfaa',1260);sfx('call',g.b,.4)
   g.effects.burst(V(...e.q),'note',g.b,5,g.s.zone?1.65:1)
  }else if(e.what==='miss'){
   h.toast('Мимо','focus','#ffb186',590);sfx('peck',g.b,.49)
  }else if(e.what==='detected'){
   h.toast('Водящий прислушивается','audio-lines','#ffbf8c',1700);sfx('switch',0,.61)
  }else if(e.what==='pinged'){
   h.toast('Вас выдал крик','audio-waveform','#ffca87',1320);sfx('call',g.b,.47)
  }else if(e.what==='boundary'){
   h.toast('За пределами игры. Возвращаем вас обратно.','compass','#ffa883',1840)
  }else if(e.what==='spotted'){
   const me=e.id===g.id,target=e.target===g.id
   sfx(me?'catch':target?'fail':'page',0,.78)
   h.toast(me?'Найдено · '+taggedName(a,e.target)+'  +'+e.points:target?'Вас нашли! Теперь помогайте искать.':taggedName(a,e.id)+' нашёл '+taggedName(a,e.target),'eye',target?'#ffb086':'#abf6d4',2200)
   g.effects.burst(V(...e.q),'puff',g.b,11,g.s.zone?2:1)
  }
 }
 help(){
  const {m}=this
  if(m.me.seeks){
   return 'Поймайте птицу в центр прицела и клюньте ЛКМ или на P. Подойдите ближе чем на '+distanceText(this.layout.reach)+'. Клавиша Q позволяет услышать, откуда ответит ближайшая птица. Метка выше или ниже подскажет высоту. Крики иногда обманчивы.'
  }
  return 'Пока водящий считает, меняйте расцветку на B. Наведитесь на предмет и нажмите Q, чтобы скопировать его цвет. В поиске доступны ещё две смены. Ложный крик на F отвлечёт преследователя. Если вас найдут, помогайте в поисках.'
 }
 key(code,repeat){
  const {m,g}=this,{a,me}=m
  if(this.blind&&['KeyH','Space','KeyV','KeyZ','KeyX','Tab'].includes(code))return true
  if(code==='KeyB'&&!me.seeks&&a.phase==='ready'){
   if(!repeat)g.show('wardrobe')
   return true
  }
  if(code==='KeyQ'){
   if(!repeat){
    if(me.seeks){
     if(me.caught)m.hud.toast('Подсказка доступна только водящему','radio')
     else m.input('scan')
    }else if(g.now()>=this.sampleAt){
     this.sampling=true;this.sampleAt=g.now()+630
    }
   }
   return true
  }
  if(code==='KeyE'&&a.phase==='ready'&&!me.seeks){
   if(!repeat)m.input('ready')
   return true
  }
  if(code==='KeyF'&&a.phase==='live'&&!me.seeks){
   if(!repeat){
    const f=g.flight,view=g.aimCam.getWorldDirection(V()),eye=V(...origin(f)),l=cast(f.boxes,f.limits,eye,view,this.layout.reach*1.62)
    const q=eye.addScaledVector(view,Math.max(.14,l-.15))
    const b=this.layout.bounds
    m.input('whistle',{q:q.toArray().map((n,i)=>clamp(n,b[i]+.031,b[i+3]-.031))})
   }
   return true
  }
 }
 pick(){
  const {m,g}=this,{a}=m
  const aim=g.aimCam,eye=origin(g.flight),o=aim.position.toArray(),v=aim.getWorldDirection(V()).toArray()
  const range=this.layout.reach
  let score=Infinity,hit=null
  for(let r of a.members){
   if(r.id===g.id||r.left||r.offline||r.seeks)continue
   const actor=this.bots.actor(r.id)
   if(!actor)continue
   const pos=actor.obj.position.toArray()
   const ray=catchRay(o,v,pos,publicBird.height[r.bird],range+.22+(g.flight.subject?g.flight.arm:0),.049)
   if(!ray)continue
   const d=dist(eye,ray.target)
   if(d>range+.08)continue
   const dir=unit(delta(ray.target,eye)),cap=cast(g.flight.boxes,g.flight.limits,V(...eye),V(...dir),d)
   if(cap<d-.109)continue
   const value=ray.gap+.058*ray.t
   if(value<score){hit={id:r.id,dir};score=value}
  }
  return hit
 }
 peck(){
  const {g,m}=this
  if(m.a.phase!=='live'||!m.me.seeks||g.now()<this.lastAim+375)return
  this.lastAim=g.now()
  m.input('tag',this.pick()||{id:'',dir:g.aimCam.getWorldDirection(V()).toArray()})
  g.actor?.move('peck',g.t)
 }
 before(){
  if(this.blind||this.m.a.phase==='gap')return true
  if(this.m.a.phase==='ready'&&!this.m.me.seeks){
   return false
  }
 }
 repaint(){
  for(let r of this.m.a.members){
   if(r.bot)continue
   const player=this.g.players.get(r.id)
   if(!player?.actor)continue
   const actor=player.actor,prev=this.paints.get(r.id)
   if(r.ink&&!r.seeks&&!r.left){
    const d=heatColor(r.ink),style={...player.art,p:player.art?.p||2,d}
    if(prev!==r.ink||!actor.paintKey?.startsWith(d[0]))paintBird(actor,style)
    this.paints.set(r.id,r.ink)
   }else if(prev){paintBird(actor,player.art);this.paints.delete(r.id)}
  }
 }
 frame(now,dt){
  this.repaint()
  this.bots.update(dt,u=>!u.caught&&!this.blind)
  const {m,g}=this
  if(this.blind){
   for(let p of g.players.values())if(p.id!==g.id&&p.actor){p.actor.obj.visible=false;if(p.shade)p.shade.visible=false}
   return
  }
  if(this.pulse&&now<this.pulseStop){
   let arrow=m.hud.pDetail.querySelector('.pSeekArrow')
   if(arrow){
    const rel=yawError(this.pulse.dir-g.flight.yaw-g.flight.orbit)
    arrow.style.transform='rotate('+(-rel)+'rad)'
   }
  }
 }
 time(h,now){
  const {m}=this,{a,me}=m
  const seconds=a.end-now
  h.time(a.phase==='gap'?'Новый раунд':a.phase==='ready'?me.seeks?'Считаем':'Спрятаться':'Поиски',seconds,false,seconds<10000)
  if(a.data.solo&&a.phase!=='gap')h.count(now,'Ищем!')
  if(this.blind){
   const timer=h.pDetail.querySelector('.pBlindCount')
   if(timer)timer.textContent=Math.ceil(Math.max(0,seconds)/1000)
  }
 }
 hud(h,now){
  const {m,g}=this,{a,me}=m,d=a.data,area=this.layout
  let detail='',notice='',name='',line='',bar=null,sub='Прятки'+(a.total>1?' · '+a.round+'/'+a.total:''),keys=''
  h.pDetail.className='pDetail'
  if(a.phase==='gap'){
   line=d.last;name='Смена водящего';notice='Новый раунд через '+Math.ceil(Math.max(0,a.end-now)/1000)+' с'
  }else if(this.blind){
   h.pDetail.className='pDetail pCover'
   const n=a.members.filter(x=>!x.left&&x.ready).length
   detail='<section><div class="pEyeMask">'+I('eye-off',43)+'</div><em>Вы водите</em><div class="pBlindCount"></div><strong>Стая ищет укрытия</strong><p>'+K('Q')+' определить направление голоса<br>'+K('ЛКМ')+' поймать птицу в прицел</p><b>Спрятались '+n+' из '+d.hidden+'</b></section>'
  }else if(me.seeks){
   name=me.caught?'Помогайте искать':d.solo?'Найдите птиц':'Вы водите'
   line='Осталось '+d.remaining+' из '+d.count+' · '+area.label
   bar=d.count?(d.count-d.remaining)/d.count:0
   const sec=Math.ceil((me.scanAt-now)/1000)
   keys=(me.caught?'':keyCap('Q',sec>0?'Слух · '+sec+' с':'Прислушаться'))+keyCap('ЛКМ','Поймать')
   if(this.pulse&&now<this.pulseStop){
    const p=this.pulse,level=p.level<0?'Ниже':p.level>0?'Выше':'На вашем уровне'
    const distance=p.range<=1?'Совсем близко':p.range>4?'Далеко':distanceText(p.range*p.band)+' или ближе'
    detail='<div class="pEchoDir"><span><i class="pSeekArrow">'+I('navigation-2',32)+'</i></span><div><strong>'+safe(p.zone||'Голос')+' · '+distance+'</strong><small>'+level+'</small></div></div>'
   }else if(now-(d.since||now)<9500&&a.phase==='live')notice='Подлетите ближе '+distanceText(area.reach)+' и наведите прицел на птицу'
  }else if(a.phase==='ready'){
   name=me.ready?'Вы спрятались':'Найдите укрытие';line=area.label
   notice='Наведитесь на предмет и нажмите Q, чтобы принять его цвет'
   keys=keyCap('Q','Скопировать цвет')+keyCap('B','Оперение')+keyCap('E',me.ready?'Ещё не готов':'Готово')
  }else{
   name='Оставайтесь незаметным'
   line='Водит '+safe(taggedName(a,d.seeker))
   const seekers=a.members.filter(v=>v.seeks&&!v.left&&!v.offline)
   const range=Math.min(...seekers.map(r=>g.players.get(r.id)?.actor?.obj.position.distanceTo(g.flight.p)??1000))
   if(range<area.reach*1.07)notice='Вас могут заметить!'
   else if(range<area.reach*2.46)notice='Кто-то рядом…'
   keys=keyCap('Q','Цвет · '+me.paint)+keyCap('F','Ложный крик · '+me.echo)
   bar=clamp((a.end-now)/(a.end-a.from))
  }
  if(!me.seeks&&me.ink)line=colorChip(me.ink)+' '+line
  if(me.awayAt)notice='Вернитесь в район поиска · '+Math.ceil(Math.max(0,3700+me.awayAt-now)*.001)+' с'
  h.action(name,line,bar,sub)
  h.control(keys);h.line(safe(notice))
  h.scores(x=>x.caught?I('eye',13)+' '+x.score:x.seeks?I('scan-eye',13)+' '+x.found:a.phase==='ready'?x.ready?'Готов':'…':x.bot?'?':x.score)
  stamp(h.pDetail,detail)
 }
 scan(o){
  const {m,g}=this,{a,me}=m
  if(me.awayAt)o.pin('pReturn',this.layout.start,'house','К стае','pPartyHome',true)
  if(g.rail&&!me.seeks&&!g.dialog)o.pin('pHidePerch',g.rail.q.toArray(),'arrow-up','Z · '+g.rail.label,'pPartyHome')
 }
 destroy(){
  const scene=this.g.world?.scene
  if(scene?.onAfterRender===this.after)scene.onAfterRender=this.previous
  this.bots.destroy()
  for(let id of this.paints.keys()){
   const p=this.g.players.get(id)
   if(p?.actor)paintBird(p.actor,p.art)
  }
  this.paints.clear()
  this.m.hud.root.classList.remove('party-blind')
  this.m.hud.pDetail.className='pDetail';stamp(this.m.hud.pDetail,'')
 }
}
