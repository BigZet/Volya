import {neutral} from './air'
import {sfx} from './sound'
import {divePost,diveName,diveOpen,atScope,plotBits,chapter,pennants,booklet,rank,species,coordinate,active,clamp,distance} from './diveRules'
import {Aquarium,instrumentsData} from './diveScene'
import {diveStation} from './diveStation'
import {DiveHud} from './diveHud'
import {pageCount,currentPage} from './diveSheet'

const sfxFor={hook:'latch',ping:'bubbles',chime:'bell',key:'open',snap:'fail',recover:'trick',glass:'meow',wheel:'switch',
 gate:'open',bump:'water',release:'click',photo:'shutter',return:'water',rescue:'latch',flag:'switch'}
const joinable=invite=>invite&&!['result','feast'].includes(invite.phase)&&invite.n<6
const playPhase=d=>!!d&&active(d.phase)&&d.phase!=='feast'
export class Expedition{
 constructor(g){
  this.g=g
  this.d=this.u=this.invitation=this.visual=this.aqua=null
  this.keys=new Set();this.photos=new Map();this.notes=new Set()
  this.page=this.next=this.want=0;this.capture=-1
  this.sheet=this.dialogue='';this.chart=false
  this.hud=new DiveHud(this)
  this.blur=()=>{if(this.busy())this.halt(true)}
  window.addEventListener('blur',this.blur)
 }
 busy(){return !!(this.d&&this.u)}
 offered(){return joinable(this.invitation)?this.invitation:null}
 free(){
  const {g}=this
  return !!(g.active&&g.flight&&this.station&&diveOpen(g.s)&&!g.mount&&!g.party?.busy?.()&&!g.raid?.busy?.()&&!g.pitch?.busy?.()&&
   !g.rides?.busy?.()&&!g.wing?.busy?.()&&!g.trapeze?.riding?.()&&(!g.town?.busy?.()||this.busy()))
 }
 load(w){if(w.zone===0)this.station=diveStation(w)}
 state(){if((this.busy()||this.invitation)&&!diveOpen(this.g.s))this.end()}
 ready(){if(this.station&&this.busy())this.embark()}
 send(op,args={}){
  if(op==='open'||op==='start')this.g.network()
  this.g.send({t:'dive',op,sid:this.d?.sid||this.invitation?.sid,...args})
 }
 halt(stop=false){
  const g=this.g
  this.keys.clear();this.chart=false;this.bits=-1;this.next=0
  if(!this.busy())return
  g.keys.clear();g.sense=false;g.clearLook();g.rail=null;g.touchF=g.touchX=0
  if(stop&&playPhase(this.d))this.send('controls',{bits:64})
 }
 embark(){
  const {g}=this,f=g.flight
  if(!g.active||!f||!this.station)return
  this.saved??={flight:f,fly:f.fly,pitch:f.pitch}
  this.halt();g.release()
  if(g.dialog&&g.dialog!=='chat')g.dismiss(false)
  f.fly=false;f.v.set(0,0,0);f.pitch=-.026;f.lean=f.land=f.glide=0;neutral(f)
  g.network()
  this.refresh(true)
 }
 end(){
  this.halt()
  const {g,saved}=this
  this.aqua?.close();this.aqua=null
  if(saved&&saved.flight===g.flight&&g.active){
   const f=g.flight
   f.fly=saved.fly;f.pitch=saved.pitch;f.v.set(0,0,0);neutral(f);f.grace=.224
  }
  this.saved=this.d=this.u=this.invitation=this.visual=null
  this.sheet=this.dialogue='';this.page=0;this.rows=[];this.want=0;this.near=false
  this.notes.clear();this.photos.clear();this.capture=-1;this.print=-1;this.pencil=false
  this.hud.set('',false);g.overlay.prevItem='_'
 }
 clear(){this.end();this.station?.dispose();this.station=null}
 destroy(){this.clear();this.hud.destroy();window.removeEventListener('blur',this.blur)}
 refresh(force=false){
  const {g,d}=this
  if(!d)return
  const sheet=this.dialogue||(active(d.phase)?'':d.phase)
  if(sheet!==this.sheet||force){
   this.sheet=sheet;this.hud.set(sheet,true)
   if(sheet&&g.active){
    this.halt(true);g.release()
    g.overlay.root.classList.remove('hiddenUI')
   }
  }
  if(sheet)this.hud.panel()
 }
 note(label,icon='info',ms){this.hud.note(label,icon,ms)}
 event(m){
  const {g,d}=this
  if(!d)return
  const me=m.id===g.id,v=d.crew.find(w=>w.id===m.id)
  const name=v?.name||'Борт'
  this.aqua?.event(m)
  if(sfxFor[m.name])sfx(sfxFor[m.name],m.name==='chime'?m.i:0,me?.62:.33)
  switch(m.name){
   case'chapter':{
    const ch=chapter(m.phase)
    if(ch&&m.phase!=='inquest'&&m.phase!=='feast')this.note(ch[1],ch[2],1651)
    sfx(m.phase==='result'?'power':'bubbles',0,.467)
    break
   }
   case'echo':this.note(m.n===3?'Письма на карте. Ныряйте!':'Замер '+m.n+' из 3 · '+name,'radar',1361);break
   case'key':this.note(name+' снял ключ. Заводите лебёдки!','key-round');break
   case'recover':this.note(name+' · '+booklet[m.i],'mail');break
   case'wheel':this.note('Лебёдка '+(m.i+1)+' взведена','settings',1562);break
   case'gate':this.note('Груз прошёл кольцо '+(m.i+1),'anchor',1410);break
   case'snap':this.note('Обрыв троса · '+name+'. Можно зацепиться снова.','triangle-alert');break
   case'photo':
    if(me)this.capture=m.i
    this.note('Новый снимок · '+species[m.i].name+' · '+name,'camera');break
   case'flag':this.note(name+' · '+pennants[m.i][1]+' '+coordinate(m.q),pennants[m.i][0]);break
   case'rescue':this.note('Чемодан на месте. Снова берите на трос.','anchor');break
   case'return':if(me)this.note('Вы у причала.','life-buoy');break
  }
 }
 receive(m){
  if(m.t!=='dive')return
  const {g}=this
  if(m.op==='invite'){
   if(!this.d)this.invitation=m
   return true
  }
  if(m.op==='left'||m.op==='stop'){
   if(!m.sid||m.sid===this.d?.sid||m.sid===this.invitation?.sid)this.end()
   return true
  }
  if(this.d&&this.d.sid!==m.sid&&m.op!=='state')return true
  if(m.op==='event')this.event(m)
  if(m.op==='hint')this.note(m.text,m.icon,2587)
  if(m.op!=='state')return true
  const d=m.data,u=d.crew.find(v=>v.id===g.id)
  if(!u||!diveOpen(g.s))return true
  const first=this.d?.sid!==d.sid,change=first||this.d.phase!==d.phase
  if(first&&this.d)this.end()
  if(change){
   this.halt();this.dialogue='';this.pencil=false;this.notes.clear();this.visual=d
  }
  this.d=d;this.u=u;this.invitation=null;this.since=m.at;this.rows=m.rows||[]
  if(first)this.embark()
  else this.refresh(change)
  return true
 }
 open(){
  if(!this.free())return
  if(this.offered())this.send('enter')
  else if(this.near&&!this.invitation)this.send('open')
 }
 resume(){this.dialogue='';this.refresh()}
 help(page=currentPage(this.d.phase)){
  this.page=(page+pageCount)%pageCount
  this.dialogue='manual';this.refresh()
 }
 click(id){
  if(!id.startsWith('dive:')){
   if(this.busy()&&['use','ability','party','map','journal','wardrobe','perch','show','sense','mark','view'].includes(id)){
    if(id==='view'&&!this.sheet)this.aqua?.sight.cycle()
    if(id==='use'&&!this.sheet)this.send('magnet')
    return true
   }
   return
  }
  const {g,d}=this
  const [,op,k,n]=id.split(':')
  if(op==='open'){this.open();return true}
  if(!this.busy()||g.dialog||g.story)return true
  switch(op){
   case'back':this.resume();break
   case'quit':this.send('quit');break
   case'leave':case'rescue':this.dialogue=op;break
   case'lift':this.send('rescue');this.resume();break
   case'surface':this.send('surface');this.resume();break
   case'story':case'album':if(d.trip!==(op==='album'))this.send('trip');break
   case'hard':case'soft':if(d.hard!==(op==='hard'))this.send('hard');break
   case'start':case'watch':this.send(op);break
   case'manual':this.help(+k);break
   case'gallery':this.dialogue='album';break
   case'photo':this.print=+k;this.dialogue='portrait';break
   case'save':{
    const link=document.createElement('a'),src=this.photos.get(+k)
    if(src){link.href=src;link.download='Колба — '+species[+k].name+'.webp';link.click()}
    break
   }
   case'pencil':this.pencil=!this.pencil;break
   case'choose':{
    const key=k+':'+n
    if(this.pencil){if(!this.notes.delete(key))this.notes.add(key)}
    else{this.notes.delete(key);this.send('pick',{k:+k,n:+n})}
    break
   }
   case'sign':if(d.judge)this.send('sign',{revision:d.judge.revision});break
   case'flag':case'hail':this.send(op,{i:+k});break
  }
  this.refresh()
  return true
 }
 steer(now=this.g.now()){
  if(!playPhase(this.d)||this.sheet||this.g.dialog||this.g.story)return
  let bits=0
  for(const code of this.keys)bits|=plotBits[code]||0
  if(bits!==this.bits||now>=this.next){
   this.bits=bits;this.next=now+179
   this.send('controls',{bits})
  }
 }
 key(e,down){
  const {g,d}=this,key=e.code
  if(!down){
   if(key==='Tab')this.chart=false
   if(this.keys.delete(key))this.steer()
  }
  if(g.dialog||g.story||e.altKey||e.metaKey)return
  if(!this.busy()){
   if((key==='KeyE'&&this.near||key==='KeyU'&&this.offered())&&this.free()){
    e.preventDefault();if(down&&!e.repeat)this.open();return true
   }
   return
  }
  if(!down)return true
  if(key==='KeyT'){this.halt(true);return}
  if(key==='KeyH'&&!this.sheet||key==='F11'||key==='F12')return
  if(e.ctrlKey&&!key.startsWith('Control')&&!plotBits[key])return true
  e.preventDefault()
  if(e.repeat)return true
  if(key==='Escape'){
   if(this.dialogue)this.resume()
   else if(['lobby','result'].includes(d.phase))this.send('quit')
   else{this.dialogue='leave';this.refresh()}
   return true
  }
  if(this.sheet){
   if(key==='KeyJ')this.dialogue?this.resume():this.help()
   if(key==='Enter'){
    if(this.sheet==='lobby')this.send('start')
    else if(this.sheet==='result')this.send('quit')
    else if(this.sheet==='inquest')this.send('sign',{revision:d.judge.revision})
    else this.resume()
   }
   if(this.sheet==='manual'){
    if(key==='ArrowLeft')this.help(this.page-1)
    if(key==='ArrowRight')this.help(this.page+1)
   }
   return true
  }
  if(!playPhase(d))return true
  if(plotBits[key]){this.keys.add(key);this.steer();return true}
  if(/^(Digit|Numpad)[1-5]$/.test(key)&&d.phase==='chase')this.send('call',{i:+key.at(-1)-1})
  if(key==='KeyV')this.aqua?.sight.cycle()
  if(key==='KeyF')this.send('sonar')
  if(key==='KeyQ'||key==='KeyE')this.send('magnet')
  if(key==='Tab')this.chart=true
  if(key==='KeyJ'){
   if(d.phase==='free'){this.dialogue='album';this.refresh()}else this.help()
  }
  return true
 }
 pointer(e,down){
  if(!this.busy()||!down)return
  if(this.sheet||this.chart)return true
  if(e.pointerType==='touch'||e.button===2)return
  if(e.button===0)this.send(this.d.trip?'sonar':'magnet')
  return true
 }
 moveLook(x,y){
  if(!this.busy())return
  if(!this.sheet&&!this.chart)this.aqua?.sight.rotate(x,y,this.g.t)
  return true
 }
 wheel(e){
  if(!this.busy())return
  e.preventDefault()
  if(!this.sheet)this.aqua?.sight.zoom(Math.sign(e.deltaY))
  return true
 }
 before(){if(this.busy())return true}
 scan(o,sense){
  if(!this.free()||this.busy()||this.near)return
  const gap=distance(this.g.flight.p.toArray(),divePost)
  if((sense||gap<6.87)&&gap<19.56)o.pin('diveScope',[divePost[0],divePost[1]+.315,divePost[2]],'anchor',sense?'Батискафы':'','dvPin',false)
 }
 frame(dt){
  const {g,d}=this
  if(!g.flight||!this.station)return
  const now=g.now()
  this.station.visible(g.t,g.flight.p,!!d)
  this.near=!d&&this.free()&&atScope(g.flight.p.toArray())&&(!this.invitation||!!this.offered())
  if(d){
   if(!this.aqua&&++this.want>=2)this.aqua=new Aquarium(g)
   if(g.dialog||g.story){if(this.keys.size||this.chart)this.halt(true)}
   else this.steer(now)
   if(this.aqua&&d.phase!=='lobby'){
    this.visual=instrumentsData(d,this.visual,dt,clamp((now-this.since)*.001,0,.147))
    this.aqua.frame(this.visual,now,dt)
   }
  }
  this.hud.update(now)
 }
 view(){if(this.busy()&&this.d.phase!=='lobby')return this.aqua?.begin()}
 after(){
  if(this.capture>=0&&this.aqua){
   try{this.photos.set(this.capture,this.g.canvas.toDataURL('image/webp',.909))}
   catch{this.note('Снимок в атласе. Сохранить кадр с этого устройства не удалось.','camera')}
   this.capture=-1;this.hud.panelId=''
  }
  this.aqua?.after()
 }
}
