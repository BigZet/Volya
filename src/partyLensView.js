import * as T from 'three'
import {V} from './geo'
import {I,K,safe,prefs} from './ui'
import {sfx} from './sound'
import {wrap} from './flight'
import {stamp,glow,cd} from './partyArenaView'
import {keyCap} from './partyHud'
import {StageBirds} from './partyBots'
import {poses} from './partyEcho.js'
import {sceneAt,photoMeter,idealZoom,crops,film,poseSpan} from './partyLens.js'
import {clamp,sum,delta,dist} from './partyTracks.js'
import {taggedName} from './partyRules.js'
const gold='#ffdf95',green='#9bffd3',red='#ff9b80'
const length=[.348,.789,1.024,2.1,2.35,4.3]
const detail=(name,val,ok)=>'<span class="'+(ok?'yes':'')+'">'+I(ok?'check':name,13)+' '+val+'</span>'
export class LensView{
 constructor(m){this.m=m;this.g=m.g;this.seq=0;this.pending=new Map();this.best=null;this.cool=0}
 get model(){return this.m.a.data.model===this.g.id}
 start(){
  const {m,g}=this,h=m.hud
  this.norm=g.cam.fov
  h.pDetail.className='pDetail pFrame'
  const keys=poses.map(([_,title,icon,color],i)=>'<button data-do="party-input-gesture-'+i+'" style="--pose:'+color+'"><u>'+I(icon,21)+'</u><b>'+title+'</b>'+K(i+1)+'</button>').join('')
  const corners='<i></i><i></i><i></i><i></i>'
  stamp(h.pDetail,'<div class="pViewFinder">'+corners+'</div><div class="pCrop">'+corners+'</div><div class="pLensInfo"></div><div class="pFilm"></div><div class="pFlash"></div><div class="pCueCards">'+keys+'</div>')
  for(let c of ['pViewFinder','pCrop','pLensInfo','pFilm','pFlash','pCueCards'])this[c]=h.pDetail.querySelector('.'+c)
  this.signal=new AbortController()
  g.canvas.addEventListener('pointerdown',e=>{if(this.model)e.stopImmediatePropagation()},{capture:true,signal:this.signal.signal})
  this.setup()
 }
 help(){
  if(this.model)return 'Вы в кадре. У фотографа есть задание. Попросите подсказку в чате. Когда получите сигнал, покажите нужный жест клавишей 1–6 или кнопкой внизу. Повторяйте его, пока стая снимает.'
  return 'Наведитесь мышью или стрелками. Колесом мыши или Q и E меняйте масштаб. Впишите птицу в рамку. Дождитесь нужного жеста и нажмите ЛКМ или P. Для удачного кадра нужно 72 балла из 100. Лучший снимок останется в альбоме на N.'
 }
 actor(){
  const id=this.m.a.data.model
  return this.bots?.actor(id)||this.g.players.get(id)?.actor
 }
 cancelPose(){
  if(this.lastAction!=null&&this.lastActor?.actions)delete this.lastActor.actions[poses[this.lastAction][0]]
  this.lastAction=null
 }
 setup(){
  const {m,g}=this,{a}=m,d=a.data,f=g.flight
  this.cancelPose();this.scene=sceneAt(a.zone,d.site,d.bird);this.artist=d.model;this.round=a.round
  this.bots?.destroy();this.bots=null
  if(!d.team){
   this.bots=new StageBirds(m)
   this.bots.set(d.model,this.scene.p,this.scene.yaw,0,32,true)
  }
  this.fov=this.model?idealZoom(this.scene,0)*1.086:51.2
  this.angle=this.fov
  this.request=false;this.cool=0
  this.yaw=this.scene.pan+(this.model?0:a.round%2?.076:-.081)
  this.pitch=this.scene.tilt-(this.model?0:.042)
  f.yaw=this.yaw;f.pitch=this.pitch
  this.pCueCards.hidden=!this.model;this.pCrop.hidden=this.model
  this.pViewFinder.hidden=this.model;this.pFilm.hidden=this.model
  if(this.model&&g.locked)g.release()
 }
 state(prev){
  const a=this.m.a,d=a.data
  if(this.artist!==d.model||this.round!==a.round)this.setup()
 }
 pose(i){
  if(this.model&&this.m.a.phase==='live'&&this.g.now()>=this.m.me.poseAt)this.m.input('gesture',{i,round:this.m.a.round})
 }
 button(name,i){if(name==='gesture')this.pose(+i)}
 snap(){
  const {g,m}=this,{a,me}=m
  if(this.model||this.request||a.phase!=='live'||g.now()<this.cool)return
  if(!me.film){m.hud.toast('Плёнка закончилась','film',red);return}
  this.request=true
 }
 peck(){this.snap()}
 key(code,repeat){
  if(this.model&&/^(Digit|Numpad)[1-6]$/.test(code)){if(!repeat)this.pose(+code.slice(-1)-1);return true}
  if(code==='KeyP'||code==='KeyO'||code==='Space'){if(!repeat)this.snap();return true}
  if(code==='KeyF'&&!this.model){if(!repeat)this.m.input('hint',{round:this.m.a.round});return true}
  if(['KeyQ','KeyE','Equal','Minus'].includes(code)){
   if(!this.model)this.zoom((code==='KeyQ'||code==='Minus'?-1:1)*(repeat?.064:.137))
   return true
  }
  if(code==='KeyV'||code==='KeyZ')return true
 }
 zoom(steps){this.fov=clamp(this.fov*Math.exp(-steps),6.3,75)}
 wheel(e){
  if(!this.model)this.zoom(-Math.sign(e.deltaY)*.139)
  e.preventDefault();return true
 }
 before(dt,input){
  const {g,m}=this,{a}=m,d=a.data,f=g.flight
  if(this.model){
   if(g.locked)g.release()
  }else{
   const k=clamp(this.angle/61,.107,1.11)*(input.run?.423:1)
   this.yaw=wrap(this.yaw+wrap(f.yaw-this.yaw)*k)
   this.pitch=clamp(this.pitch+(f.pitch-this.pitch)*k,-1.43,1.43)
  }
  f.heading=f.yaw=this.yaw;f.pitch=this.pitch
  f.v.set(0,0,0);f.fly=f.walk=false;f.lean=f.land=0
  const actor=this.actor(),i=d.action,time=(g.now()-d.at)/poseSpan
  if(actor&&i>=0&&time>=0&&time<=1){
   if(this.lastAction!==i)this.cancelPose()
   this.lastActor=actor;this.lastAction=i
   actor.move(poses[i][0],g.t-time*length[i])
  }else this.cancelPose()
  return true
 }
 camera(dt){
  const {g,scene}=this,c=g.cam
  this.angle=T.MathUtils.damp(this.angle,this.fov,24,dt)
  c.position.fromArray(scene.eye)
  c.rotation.set(this.pitch,this.yaw,0,'YXZ')
  c.fov=this.angle;c.updateProjectionMatrix();c.updateMatrixWorld()
 }
 aim(){return [this.yaw,this.pitch,this.angle,clamp(this.g.cam.aspect,.44,3.5)]}
 frame(now,dt){
  const {m,g,scene}=this,{a,me}=m,d=a.data
  g.bill.visible=false
  for(let p of g.players.values()){
   if(p.actor)p.actor.obj.visible=p.id===d.model
   if(p.shade)p.shade.visible=p.id===d.model
  }
  this.bots?.update(dt)
  const star=this.actor()
  if(star){
   star.obj.position.fromArray(scene.p);star.obj.rotation.y=scene.yaw
   const turn=d.action===5?clamp((now-d.at)/poseSpan):0
   star.obj.rotation.y+=turn*turn*(3-2*turn)*Math.PI*2
  }
  const grade=this.grade=photoMeter(scene,d,scene.eye,this.aim(),now)
  const crop=this.pCrop
  if(!this.model){
   const h=grade.r*g.height
   crop.style.left=(50+grade.tx*50)+'%'
   crop.style.top=(50-grade.ty*50)+'%'
   crop.style.width=(h*1.18)+'px';crop.style.height=(h*1.08)+'px'
   crop.classList.toggle('good',grade.pts>=72)
   crop.classList.toggle('warm',grade.pts>44&&grade.pts<72)
  }
  for(let [i,el]of Array.from(this.pCueCards.children).entries()){
   el.disabled=a.phase!=='live'||now<me.poseAt
   el.classList.toggle('lit',i===d.action&&now-d.at<poseSpan)
  }
 }
 after(){
  const {g,m}=this,{a}=m
  if(!this.request)return
  this.request=false
  if(a.phase!=='live'||g.dialog)return
  const seq=++this.seq,at=g.now()
  this.cool=at+637
  // One JPEG copy of the frame the player just exposed. Neither the
  // picture nor its pixel data is ever sent to other members of the room.
  const jpeg=new Promise(resolve=>{
   try{g.canvas.toBlob(resolve,'image/jpeg',.937)}
   catch{resolve(null)}
  })
  this.pending.set(seq,jpeg)
  m.input('snap',{aim:this.aim(),seq,at,round:a.round})
  glow(this.pFlash,258,[{opacity:.78},{opacity:0}])
  sfx('shutter',0,.81)
 }
 event(e){
  const {m,g}=this,h=m.hud,own=e.id===g.id
  if(e.what==='exposed'&&own){
   const sample=this.pending.get(e.seq)
   if(e.fresh&&sample)this.best={image:sample,caption:e.caption,score:e.value}
   this.pending.delete(e.seq)
   h.toast(e.value+' / 100'+(e.fresh?' · Новый лучший кадр':e.pose?' · Жест пойман!':''),'camera',e.value>=72?green:gold,1030)
  }
  if(e.what==='tip'){
   const word=poses[e.i][1]
   h.toast(this.model?'Покажите «'+word+'»':own?'Сигнал отправлен':taggedName(m.a,e.id)+' даёт знак','radio',gold,1260)
   sfx('switch',0,.42)
  }
  if(e.what==='photoRound'){sfx(e.best>=72?'power':'page',0,.56)}
  if(e.what==='pose')sfx(['peck','call','jump','catch','page','flurry'][e.i],m.a.data.bird,.346)
 }
 hud(h,now){
  const {m,g,grade,scene}=this,{me,a}=m,d=a.data,ready=a.phase==='ready',wait=a.phase==='gap'
  const [pose,title,ico,tone]=poses[d.pose]
  const seen=!this.model||d.tell>0
  const artist=taggedName(a,d.model)
  h.scores(x=>x.id===d.model&&x.bot?I('camera',14):x.score)
  const sub=seen?I(ico,16)+' '+title+' · '+crops[d.fmt][0]:'Ждите сигнал фотографа'
  h.action(this.model?'Вы в кадре':scene.caption,sub,null,'Сюжет '+a.round+' из '+a.total)
  if(!grade)return
  let text=''
  if(ready)text=this.model?'Показывайте жесты клавишами 1–6':'Нужно 72 балла за снимок'
  else if(wait)text=I('star',15)+' Лучший кадр · '+d.applause+'/100'
  else if(this.model)text=seen?K(d.pose+1)+' Покажите «'+title+'»':'Попросите фотографа дать сигнал на F'
  else if(!me.film)text='Ждём остальных'
  else if(!grade.visible)text='Птица вне кадра'
  else if(!d.tell&&d.team)text=K('F')+' Передайте жест'
  else if(grade.scale<.63)text=grade.ratio<grade.r?'Приблизьте объектив':'Отдалите объектив'
  else if(grade.position<.67)text='Совместите птицу с рамкой'
  else if(!grade.match)text='Ждите жеста · '+safe(title)
  else text=K('ЛКМ')+' Снимайте!'
  h.line(text)
  if(this.model){
   stamp(this.pLensInfo,'');h.control('')
  }else{
   const zoom=(51.2/this.angle).toFixed(1).replace('.',',')+'×'
   stamp(this.pLensInfo,'<strong>'+zoom+'</strong>'+detail('focus','Рамка',grade.position>.67&&grade.visible)+detail('zoom-in','Размер',grade.scale>.65)+detail(ico,'Жест',grade.match)+'<strong>'+grade.pts+'</strong>')
   stamp(this.pFilm,I('film',16)+' '+me.film+' / '+film+' · '+I('star',15)+' '+d.saved)
   h.control(keyCap('ЛКМ','кадр')+keyCap('Q / E','зум')+(d.team?keyCap('F','жест'):''))
  }
 }
 time(h,now){
  const {a}=this.m,ms=a.end-now
  h.time(a.phase==='ready'?'До начала':a.phase==='gap'?'Смена':'До смены',ms+999,false,ms<3500&&a.phase==='live')
  if(a.phase==='ready'||a.round===1)h.count(now,'Мотор!')
 }
 async print(best,sid){
  const {m,g}=this
  const image=await best.image
  if(!image||m.a?.sid!==sid||m.a.phase!=='results')return
  if(m.cover?.url)URL.revokeObjectURL(m.cover.url)
  const url=URL.createObjectURL(image)
  m.cover={sid,url,score:best.score,caption:best.caption,saved:null}
  const saved=!!(await g.darkroom?.saveParty?.(image,'Фотоохота · '+best.caption))
  if(!m.cover||m.cover.url!==url)return
  m.cover.saved=saved;m.refresh()
 }
 destroy(){
  this.signal.abort();this.cancelPose();this.bots?.destroy()
  const {m,g}=this
  for(let p of g.players.values())if(p.actor)p.actor.obj.visible=true
  g.cam.fov=prefs.fov||this.norm;g.cam.updateProjectionMatrix()
  if(this.best&&m.a?.phase==='results')this.print(this.best,m.a.sid)
  this.pending.clear()
 }
}
