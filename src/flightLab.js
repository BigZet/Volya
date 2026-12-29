import {MathUtils,PerspectiveCamera} from 'three'
import {birds} from './shared'
import {prefs} from './ui'
import {startSound,monitorFlight} from './sound'
import {labFrames,labHz,marksFor,labChapter,chapterEntry,pilotKeys} from './flightLabMotion'
import {labWeather} from './flightLabAir'
import {rooms,roomCameras,RoomClock,roomRates,nextStart} from './flightLabRooms'
import {LabStage,labAngles,labFocus} from './flightLabStage'
import {annotations} from './flightLabViz'
import {LabDeck,speeds} from './flightLabDeck'
const {min,max,round}=Math
const {clamp}=MathUtils
const resetAngles=()=>labAngles.map(v=>({...v}))
const now=()=>performance.now()
const integer=(query,key,low,high,fallback=low)=>{
 const x=Number(query.get(key))
 return query.has(key)&&Number.isSafeInteger(x)&&x>=low&&x<=high?x:fallback
}
const queryString=()=>new URLSearchParams(location.search)
export function requestedLab(){return queryString().has('lab')}
const variant=b=>b===0||b===5
function selection(b,skin,direct){
 const query=direct?queryString():new URLSearchParams()
 const id=integer(query,'birds',0,birds.length-1,b)
 const idx=integer(query,'frame',1,labFrames)-1
 const pin=integer(query,'ref',1,labFrames,0)-1
 const camera=integer(query,'camera',0,4)
 const room=integer(query,'room',0,3)
 const mode=room?2:integer(query,'mode',0,2)
 const tone=variant(id)?integer(query,'skin',0,1,+(id===b&&!!skin)):0
 return {b:id,skin:tone,index:idx,pin,focus:integer(query,'focus',0,labFocus.length-1),
  room,mode,weather:integer(query,'wind',0,labWeather.length-1,rooms[room]?.wind||0),strength:integer(query,'force',50,175,100),
  viewMode:integer(query,'view',0,roomCameras.length-1,1),other:integer(query,'start',0,room>1?2:1,0),
  inspect:query.get('inspect')==='1',clean:query.get('clean')==='1',
  flow:query.has('flow')?query.get('flow')==='1':mode>0,inertia:query.get('lock')!=='1',
  angle:max(0,camera-1),layout:pin>=0?'pair':camera?'one':'quad',trace:query.get('trace')==='1',metric:query.get('metric')==='1',
  speed:integer(query,'speed',0,speeds.length-1,2),play:!query.has('frame'),zoom:integer(query,'zoom',60,435,100)*.01,
  cycle:integer(query,'loop',0,2,0),yaw:Number(query.get('yaw')),pitch:Number(query.get('pitch'))}
}
export class FlightLab{
 constructor(aviary,studioLight,direct){
  this.host=aviary
  const settings=selection(aviary.i,aviary.skin,direct)
  Object.assign(this,settings)
  this.live=this.mode===2
  if(this.live){
   this.index=0;this.pin=-1;this.speed=3;this.play=true
   if(this.layout==='pair')this.layout='one'
  }
  this.roomClock=new RoomClock(labHz,direct&&this.room?queryString().get('rate'):1)
  this.armStart()
  this.emitPose=(dt,save)=>this.stage.tape.stepLive(this.keys,dt,save)
  this.keys=new Set()
  this.buffered=new Set()
  this.count=labFrames;this.acc=0
  this.sound=!!this.room&&!prefs.mute&&prefs.fx>0;this.windPanel=false
  this.roomZoom=prefs.zoom||100
  this.listeners=new AbortController()
  const {signal}=this.listeners
  window.addEventListener('keyup',e=>this.keys.delete(e.code),{signal})
  window.addEventListener('blur',()=>{this.keys.clear();this.buffered.clear()},{signal})
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){this.keys.clear();this.silence()}
  },{signal})
  this.angles=resetAngles()
  if(this.layout!=='quad'){
   if(Number.isFinite(settings.yaw)&&Math.abs(settings.yaw)<=3.15)this.angles[this.angle].yaw+=settings.yaw
   if(Number.isFinite(settings.pitch)&&Math.abs(settings.pitch)<=1.53)this.angles[this.angle].pitch+=settings.pitch
  }
  this.last=now();this.cursor=this.index
  this.dirty=true;this.bare=this.inside&&this.clean;this.help=false
  this.pending=2
  this.stage=new LabStage(aviary.renderer,studioLight)
  this.ui=new LabDeck(this,aviary.canvas.parentElement)
  this.ui.refresh(true)
  this.ui.progress(0)
  this.epoch=0
  this.observer=new ResizeObserver(()=>{if(this.host)this.ui.measure()})
  this.observer.observe(this.ui.Grid)
  this.observer.observe(this.ui.dock)
 }
 get inside(){return !!(this.room&&this.live)}
 armStart(){
  this.holdNext=null
  this.primed=this.inside&&this.room>1&&this.other===2
  if(this.primed){this.roomClock.frozen=true;this.play=false}
 }
 enterRoom(room,reset=false,other=0){
  if(!(room>=1&&room<rooms.length))return
  this.other=other
  if(reset&&this.inside&&this.room===room&&!this.pending&&this.stage.tape?.retake(this.weather,this.strength,other)){
   this.silence();this.stopRequested=false
   this.stage.roomView.retake(this.stage.tape)
   this.roomClock.reset()
   this.acc=this.index=this.cursor=0;this.count=1
   this.play=true;this.last=now();this.dirty=true;this.epoch++
   this.armStart()
   this.buffered.clear()
   for(const code of this.keys)this.buffered.add(code)
   this.ui.refresh(true);this.storeRoom()
   return
  }
  const held=reset&&this.inside?[...this.keys]:[]
  this.ui.room.release()
  if(!reset){
   this.weather=rooms[room].wind;this.strength=100
   this.viewMode=1;this.roomZoom=prefs.zoom||100
   if(!this.room)this.sound=!prefs.mute&&prefs.fx>0
  }
  this.room=room
  this.program(2)
  for(const code of held)this.engage(code,true)
  this.storeRoom()
 }
 storeRoom(){
  if(!this.inside)return ''
  const url=new URL(location.pathname,location.origin)
  const q=url.searchParams
  q.set('birds',this.b);q.set('lab',1);q.set('room',this.room)
  if(this.skin)q.set('skin',this.skin)
  if(this.weather!==rooms[this.room].wind)q.set('wind',this.weather)
  if(this.strength!==100)q.set('force',this.strength)
  if(this.roomClock.rate!==1)q.set('rate',this.roomClock.rate)
  if(this.viewMode!==1)q.set('view',this.viewMode)
  if(this.other)q.set('start',this.other)
  if(this.inspect)q.set('inspect',1)
  if(this.bare)q.set('clean',1)
  history.replaceState({},'',url.href)
  return url.href
 }
 desk(){
  this.ui.room.release()
  this.room=0;this.bare=false;this.inspect=false
  this.flow=false;this.sound=false;this.weather=0;this.strength=100
  this.layout='quad';this.angles=resetAngles()
  this.program(0)
  history.replaceState({},'','?birds='+this.b+'&lab=1')
 }
 choose(b,skin=0,rewind=false){
  if(!(b>=0&&b<birds.length))return
  this.silence();this.keys.clear();this.buffered.clear();this.acc=0;this.stopRequested=false
  this.roomClock.reset()
  this.live=this.mode===2
  if(this.live){
   this.play=true;this.pin=-1;rewind=true
   this.armStart()
   if(this.layout==='pair')this.layout='one'
  }
  this.count=labFrames
  this.b=b;this.skin=variant(b)?skin:0
  this.pending=2;this.dirty=true
  if(rewind){this.index=0;this.cursor=0}
  this.ui.progress(0)
  this.ui.refresh(true)
  if(this.inside)this.storeRoom()
 }
 get chapters(){return marksFor(this.mode)}
 program(k){
  if(k===this.mode&&k!==2)return
  if(this.mode!==2)this.previousSpeed=this.speed
  this.mode=k;this.play=true;this.pin=-1;this.cycle=0
  if(this.layout==='pair')this.layout='one'
  if(k){this.focus=0;this.flow=true;this.metric=false;this.zoom=1}
  this.speed=k===2?3:this.previousSpeed??2
  this.choose(this.b,this.skin,true)
 }
 engage(code,down){
  if(!down){this.keys.delete(code);return}
  if(!this.live||!this.play&&!this.roomClock.frozen||this.keys.has(code))return
  this.keys.add(code)
  if(this.primed&&!code.startsWith('Shift')&&!this.pending&&this.stage.tape?.ready)this.holdRoom(false)
  if(this.pending||!this.stage.tape?.ready||this.roomClock.frozen){
   this.buffered.add(code)
   return
  }
  this.pulse(code)
 }
 pulse(code){
  if(code==='Space')this.stage.tape?.pilot?.flight.flap()
  if(code==='KeyX')this.stage.tape?.pilot?.flight.hop()
  if(this.inside&&code==='KeyZ')this.stage.roomView?.perch(this,this.stage.tape)
 }
 flushKeys(){
  for(const code of this.buffered)this.pulse(code)
  this.buffered.clear()
 }
 holdRoom(step){
  if(!this.inside)return
  if(this.pending||!this.stage.tape?.ready){this.holdNext=step;return}
  this.primed=false
  const timer=this.roomClock
  if(!step&&timer.frozen){
   timer.frozen=false
   this.flushKeys()
   this.toggle()
  }else{
   const tape=this.stage.tape
   this.pause()
   this.ui.room.consume()
   tape.pilot.assist=prefs.flaps
   this.flushKeys()
   timer.hold(this.emitPose,step)
   this.recorded()
  }
  this.dirty=true;this.ui.room.clock()
 }
 recorded(){
  this.count=this.stage.tape.frames.length
  this.cursor=this.index=this.count-1
  this.dirty=true
 }
 record(dt){
  const tape=this.stage.tape
  tape.pilot.assist=prefs.flaps
  if(this.inside){
   this.ui.room.consume()
   if(!this.roomClock.advance(dt,this.emitPose))return
  }else{
   this.acc+=dt*labHz*speeds[this.speed]
   if(this.acc<1)return
   while(this.acc>=1){tape.stepLive(this.keys);this.acc--}
  }
  this.recorded()
 }
 seal(){
  const tape=this.stage.tape
  if(!this.live)return
  if(this.pending||!tape?.ready){this.stopRequested=true;return}
  this.pause()
  if(this.inside){
   this.roomClock.hold(this.emitPose)
   this.speed=speeds.indexOf(this.roomClock.rate)
   this.ui.room.release()
   this.stage.finishRoom()
   this.bare=false;this.layout='quad';this.angles=resetAngles()
   this.focus=0;this.metric=false;this.zoom=1;this.flow=true;this.trace=false
  }
  this.live=false;this.keys.clear()
  tape.seal()
  this.count=tape.frames.length
  this.cursor=this.index=this.count-1
  this.cycle=0
  this.dirty=true;this.ui.refresh(true)
  this.ui.flash('Запись остановлена. Пробел — повтор с начала')
 }
 setWind(){
  const panel=this.ui
  const index=panel.windChoice,strength=panel.windStrength
  this.click('fl:weather')
  if(this.weather===index&&this.strength===strength)return
  this.weather=index;this.strength=strength
  if(this.live&&this.stage.tape?.pilot){
   this.stage.tape.pilot.weather(index,strength)
   this.ui.refresh();this.storeRoom();return
  }
  this.choose(this.b,this.skin)
 }
 silence(){
  monitorFlight(null)
  this.soundFrame=null
 }
 listen(t){
  if(!this.sound||!this.play)return
  const tape=this.stage.tape,f=tape.frames[this.index],p=f.points
  if(this.soundFrame===f)return
  if(this.soundFrame&&this.soundFrame.i>f.i)this.silence()
  const dt=this.soundFrame?(t-this.soundTime)*.001:1/labHz
  this.soundTime=t;this.soundFrame=f
  if(!this.audioGame){
   const actor={obj:{},pose:{m:{},r:{}}}
   const bird={id:'review',bird:this.b,actor}
   this.audioGame={id:bird.id,studio:true,s:{zone:2},cam:new PerspectiveCamera(),
    players:new Map([[bird.id,bird]]),bird}
  }
  const g=this.audioGame,a=g.bird.actor
  g.s.zone=tape.reel.free?1:2
  g.bird.bird=this.b
  g.flight=f;g.timeScale=speeds[this.speed]
  a.clock=p.phase;a.open=p.open;a.vaneMotion=p.flex;a.footCycle=p.gait
  a.pose.m.legs=p.leg;a.pose.m.wings=p.wing;a.pose.m.bounding=p.bounding
  a.pose.r.arrival=p.arrival
  const angle=this.layout==='quad'?labAngles[2]:this.angles[this.angle]
  g.cam.position.copy(f.p);g.cam.position.y+=tape.reel.height*.7
  g.cam.rotation.set(-angle.pitch,f.heading+angle.yaw,0,'YXZ')
  g.cam.updateMatrixWorld()
  monitorFlight(g,dt,g.cam)
 }
 advance(dt){
  if(this.live){this.record(dt);return}
  const step=this.cursor+dt*labHz*speeds[this.speed],k=labChapter(this.index,this.mode)
  const lo=this.cycle===1?this.chapters[k][0]:0
  const hi=this.cycle===1?this.chapters[k+1]?.[0]||this.count:this.count
  if(step>=hi&&this.cycle===2){
   this.choose((this.b+1)%birds.length,0,true)
   return
  }
  this.cursor=step>=hi?lo+(step-hi)%(hi-lo):step
  const next=clamp(Math.floor(this.cursor),0,this.count-1)
  if(next!==this.index){this.index=next;this.dirty=true}
 }
 draw(t){
  if(document.hidden){this.last=t;return}
  if(this.pending>0){
   if(--this.pending>0)return
   this.stage.load(this.b,this.skin,this.mode,this.weather,this.strength,this.room,this.other)
   this.ui.progress(.24)
   this.dirty=true;this.epoch++
   return
  }
  const tape=this.stage.tape
  if(!tape)return
  if(!tape.ready){
   const ready=tape.advance(14.36)
   this.ui.progress(.24+.76*tape.next/tape.frames.length)
   if(!ready)return
   this.count=tape.frames.length
   if(this.live){
    if(this.holdNext!==null)this.holdRoom(this.holdNext)
    else if(this.primed&&[...this.buffered].some(code=>!code.startsWith('Shift')))this.holdRoom(false)
    else if(this.play)this.flushKeys()
    this.holdNext=null
   }
   this.ui.refresh(true);this.last=now()
   this.warm=this.last+859;this.warmFrames=4
   this.dirty=true
  }else if(this.play)this.advance(clamp((t-this.last)*.001,0,.088))
  this.last=t
  if(this.stopRequested&&this.live&&(this.count>1||this.roomClock.frozen)){this.stopRequested=false;this.seal()}
  if(this.pending||!this.dirty&&t>=this.warm&&this.warmFrames<=0)return
  this.dirty=false
  if(this.warmFrames>0)this.warmFrames--
  const indices=this.layout==='quad'?Array(4).fill(this.index):this.layout==='pair'?[this.pin,this.index]:[this.index]
  if(!this.inside)this.listen(t)
  this.stage.draw(this,indices)
  this.ui.paint()
  if(!this.inside)annotations(this)
 }
 pause(){this.play=false;this.silence();this.ui.playing()}
 toggle(){
  if(this.play){this.pause();return}
  if(this.mode===2&&!this.live&&this.index===this.count-1)this.seek(0)
  this.last=now();this.play=true;this.ui.playing()
 }
 seek(index,stop=false){
  if(this.live)return
  this.silence()
  if(stop)this.pause()
  this.cursor=this.index=clamp(round(index),0,this.count-1)
  this.dirty=true;this.last=now()
  this.ui.paint(true)
 }
 view(angle){
  if(angle<0){
   this.angle=0;this.angles=resetAngles()
   this.layout='quad';this.pin=-1;this.zoom=1
  }else{
   this.angle=clamp(angle,0,3)
   if(this.layout!=='pair')this.layout='one'
  }
  this.ui.refresh(true);this.dirty=true
 }
 rotate(dx,dy){
  const view=this.angles[this.angle]
  view.yaw-=dx*.00702
  view.pitch=clamp(view.pitch+dy*.00677,-1.427,1.473)
  this.dirty=true
 }
 scale(factor){
  this.zoom=clamp(this.zoom*factor,.6,4.35)
  this.ui.refresh();this.dirty=true
 }
 compare(replace=false){
  if(this.live)return
  if(this.pin>=0&&!replace){
   this.pin=-1;this.layout=this.previous||'one'
  }else{
   if(this.layout!=='pair')this.previous=this.layout
   this.pin=this.index
   this.layout='pair'
   this.pause()
  }
  this.ui.refresh(true);this.dirty=true
 }
 link(){
  const url=new URL(location.pathname,location.origin)
  const q=url.searchParams
  q.set('birds',this.b);q.set('lab','1');q.set('frame',this.index+1)
  if(this.mode)q.set('mode',this.mode)
  if(this.weather)q.set('wind',this.weather)
  if(this.strength!==100)q.set('force',this.strength)
  if(this.flow!==!!this.mode)q.set('flow',+this.flow)
  if(!this.inertia)q.set('lock',1)
  if(this.skin)q.set('skin',this.skin)
  else if(variant(this.b))q.set('skin',0)
  if(this.speed!==2)q.set('speed',this.speed)
  if(this.pin>=0)q.set('ref',this.pin+1)
  if(this.layout!=='quad'){
   q.set('camera',this.angle+1)
   const {yaw,pitch}=this.angles[this.angle],defaultPose=labAngles[this.angle]
   const dx=yaw-defaultPose.yaw,dy=pitch-defaultPose.pitch
   if(Math.abs(dx)>.001)q.set('yaw',Math.atan2(Math.sin(dx),Math.cos(dx)).toFixed(4))
   if(Math.abs(dy)>.001)q.set('pitch',dy.toFixed(4))
  }
  if(Math.abs(this.zoom-1)>.001)q.set('zoom',round(this.zoom*100))
  if(this.trace)q.set('trace',1)
  if(this.inspect)q.set('inspect',1)
  if(this.metric)q.set('metric',1)
  if(this.focus)q.set('focus',this.focus)
  return url.href
 }
 async copy(url=this.link()){
  try{
   if(!navigator.clipboard?.writeText)throw new Error('Clipboard')
   await navigator.clipboard.writeText(url)
   if(this.host)this.ui.flash(this.inside?'Ссылка на зал скопирована':'Ссылка на кадр скопирована')
  }catch{
   if(this.host)window.prompt('Скопируйте ссылку на кадр',url)
  }
 }
 click(id=''){
  if(!id.startsWith('fl:'))return
  const [,op,arg]=id.split(':'),k=Number(arg)
  if(this.help&&op!=='help')return
  if(this.windPanel&&!['weather','wind','strength','apply'].includes(op))return
  switch(op){
   case'close':this.host.leaveLab();return
   case'room':this.enterRoom(k);return
   case'desk':this.desk();return
   case'linkRoom':this.copy(this.storeRoom());return
   case'rate':
    if(!this.inside)return
    if(roomRates.includes(k))this.roomClock.rate=k
    else this.roomClock.cycle(k===-1?-1:1)
    this.storeRoom();this.ui.room.clock();this.dirty=true
    return
   case'holdRoom':this.holdRoom(false);return
   case'stepRoom':this.holdRoom(true);return
   case'resetRoom':this.enterRoom(this.room,true,this.other);return
   case'swap':this.enterRoom(this.room,true,nextStart(this.room,this.other));return
   case'camera':
    this.viewMode=Number.isInteger(k)?k:(this.viewMode+1)%roomCameras.length
    this.storeRoom()
    break
   case'capture':if(this.ui.room.locked)this.ui.room.unlock();else this.ui.room.capture();return
   case'inspect':this.inspect=!this.inspect;this.storeRoom();break
   case'program':
    if(this.room){this.room=0;history.replaceState({},'','?birds='+this.b+'&lab=1')}
    this.program(k);return
   case'seal':this.seal();return
   case'refly':this.program(2);return
   case'wind':this.ui.selectWind(k,this.ui.windStrength);return
   case'strength':this.ui.selectWind(this.ui.windChoice,k);return
   case'apply':this.setWind();return
   case'weather':
    if(!this.windPanel){
     if(this.inside)this.ui.room.release()
     this.resumeWeather=this.play;this.pause();this.keys.clear()
     this.ui.selectWind(this.weather,this.strength)
    }else if(this.resumeWeather&&!this.play)this.toggle()
    this.windPanel=!this.windPanel
    break
   case'inertia':this.inertia=!this.inertia;break
   case'sound':
    if(this.sound){this.silence();this.sound=false}
    else if(prefs.mute||prefs.fx<=0)this.ui.flash('Включите звуковые эффекты в настройках игры')
    else if(!window.AudioContext)this.ui.flash('Этот браузер не поддерживает звук')
    else{startSound();this.sound=true}
    break
   case'next':case'prev':this.seek(this.index+(op==='next'?1:-1),true);return
   case'quad':this.view(-1);return
   case'cam':this.view(k);return
   case'bird':if(this.b!==k)this.choose(k);return
   case'skin':if(variant(this.b))this.choose(this.b,1-this.skin);return
   case'mark':this.seek(chapterEntry(k,this.play,this.mode));return
   case'speed':this.speed=k;break
   case'cycle':this.cycle=k;break
   case'focus':this.focus=k;this.zoom=1;if(k)this.metric=false;break
   case'toggle':this.toggle();return
   case'in':case'out':this.scale(op==='in'?1.22:1/1.22);return
   case'reset':this.zoom=1;this.angles=resetAngles();break
   case'pin':this.compare();return
   case'replace':this.compare(true);return
   case'trace':this.trace=!this.trace;break
   case'flow':this.flow=!this.flow;this.ui.refresh(true);return
   case'metric':this.metric=!this.metric;if(this.metric){this.focus=0;this.zoom=1}break
   case'link':if(this.mode!==2){this.pause();this.copy()}return
   case'bare':this.bare=!this.bare;this.storeRoom();this.ui.refresh(true);return
   case'help':
    if(!this.help){if(this.inside)this.ui.room.release();this.resumeHelp=this.play;this.pause();this.keys.clear()}
    else if(this.resumeHelp&&!this.play)this.toggle()
    this.help=!this.help
    break
   default:return
  }
  this.dirty=true;this.ui.refresh()
 }
 key(e){
  if(!(e.ctrlKey||e.altKey||e.metaKey)){
   const guide=e.code==='F1'||e.code==='Slash'
   if(guide||e.code==='KeyB'&&this.windPanel||e.code==='Enter'&&this.windPanel){
    e.preventDefault()
    if(!e.repeat){
     if(guide){
      if(this.windPanel)this.click('fl:weather')
      this.click('fl:help')
     }else this.click(e.code==='Enter'?'fl:apply':'fl:weather')
    }
    return
   }
  }
  if(this.inside&&this.ui.room.key(e))return
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const code=e.code
  if(code==='Escape'){
   e.preventDefault()
   if(this.help)this.click('fl:help')
   else if(this.windPanel)this.click('fl:weather')
   else if(this.bare)this.click('fl:bare')
   else if(this.live)this.seal()
   else if(this.pin>=0)this.compare()
   else if(this.layout!=='quad')this.view(-1)
   else this.host.leaveLab()
   return
  }
  if(this.help||this.windPanel)return
  if(code==='Tab'&&this.flow){
   e.preventDefault();if(!e.repeat)this.click('fl:inspect')
   return
  }
  if(this.live&&pilotKeys.includes(code)){
   e.preventDefault();this.engage(code,true)
   return
  }
  if(code==='KeyP'&&this.live){e.preventDefault();this.seal();return}
  if(code==='ArrowLeft'||code==='ArrowRight'){
   e.preventDefault();this.seek(this.index+(e.shiftKey?10:1)*(code==='ArrowRight'?1:-1),true)
   return
  }
  if(code==='PageUp'||code==='PageDown'){
   e.preventDefault()
   const k=labChapter(this.index,this.mode)+(code==='PageUp'?-1:1)
   this.seek(chapterEntry((k+this.chapters.length)%this.chapters.length,this.play,this.mode));return
  }
  if(e.repeat){if(code==='Space')e.preventDefault();return}
  if(/^Digit[0-4]$/.test(code)){e.preventDefault();this.view(Number(code.at(-1))-1);return}
  const actions={Space:'toggle',KeyH:'bare',KeyT:'trace',KeyC:'pin',KeyM:'metric',KeyR:'reset',KeyV:'flow',KeyB:'weather',KeyN:'sound',Slash:'help',Equal:'in',Minus:'out'}
  if(actions[code]){e.preventDefault();this.click('fl:'+actions[code])}
 }
 destroy(){
  this.ui.room.release()
  this.silence();this.listeners.abort()
  this.observer.disconnect()
  this.ui.dispose();this.stage.dispose();this.host=null
 }
}
