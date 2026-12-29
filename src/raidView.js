import {V,PI,group,dispose} from './geo'
import {cast} from './flight'
import {sfx} from './sound'
import {raidDock,raidTitle,raidOpen,raidNear,routes,bells,board,flatGap,gap,bound,lerp,ease,heading,lead,shortest,
 idleRide,rideMain,basket,centerOf,jumpPower,planJump,jumpPoint,userAt,approach,itemCount,cargoAim,throwOrigin} from './raidRules'
import {palette,locomotive,dock,markers,newspaper} from './raidMachine'
import {parkour,gantry,cargoScene} from './raidFreight'
import {inspector} from './raidGuard'
import {RailHUD} from './raidHud'
import {chapters,rider} from './raidDesk'
import {SolidProps} from './raidObstacles'
import {tossYarn,windUpYarn,volleyRoom,yarnAt} from './raidYarn'
import {nearestPaper,paperMark,paperTotal} from './raidPress'

const bits={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,KeyW:4,ArrowUp:4,KeyS:8,ArrowDown:8,KeyQ:16}
const intercept=new Set(['KeyJ','KeyI','KeyL','KeyC','KeyG','KeyM','KeyR','KeyB','KeyQ','KeyF','KeyE','KeyU','Escape','Tab','KeyY'])
const activePart=d=>!!d&&!['lobby','result'].includes(d.phase)
const onSeat=u=>u?.mount==='hop'||u?.mount==='drive'
const raise=(q,y)=>[q[0],q[1]+y,q[2]]
const jumpTarget=(d,u,now)=>u.jump?.target||centerOf(u.route,u.at+1,now,d.tracks[u.route])
const interpYaw=(angle,next,hz,dt)=>shortest(angle+shortest(next-angle)*(1-Math.exp(-hz*dt)))
const stateTone={jump:'jump',bump:'ball',lift:'flurry',seat:'switch',load:'reel',pass:'jump',
 magnet:'latch',spill:'fail',desk:'page',sign:'switchboard',reject:'fail',swap:'latch',claw:'cat',note:'switch',
 watch:'meow',drop:'reel',hold:'swing',store:'catch',station:'tramBell',lure:'ball',miss:'ball',got:'peck'}

function snapshot(before,d,age,now,dt){
 const blend=(v,q,hz)=>v&&gap(v,q)<.981?lerp(v,q,1-Math.exp(-hz*dt)):q
 const ride={...d.ride},cat=d.cat?{...d.cat}:null,hook={...d.hook}
 if(before&&before.phase===d.phase){
  const rv=before.ride
  if(ride.slots.length||Math.abs(ride.v)>.009){
   const expect=lead(ride.q,ride.yaw,0,0,ride.v*age)
   ride.q=blend(rv.q,expect,21)
   ride.yaw=interpYaw(rv.yaw,ride.yaw+ride.w*age,22,dt)
   ride.hitch=interpYaw(rv.hitch||0,ride.hitch||0,18,dt)
   ride.roll=interpYaw(rv.roll||0,(ride.roll||0)-ride.v*age/.047,19,dt)
   ride.axle=ease(rv.axle||0,ride.axle||0,21,dt)
  }
  if(cat&&before.cat){
   if(cat.phase==='leap'&&cat.swipe)cat.q=jumpPoint(cat.swipe,now)
   else cat.q=blend(before.cat.q,cat.q,18)
   cat.walk=ease(before.cat.walk,cat.walk,16,dt)
   cat.yaw=interpYaw(before.cat.yaw,cat.yaw,21,dt)
  }
  if(d.phase==='crane'){
   for(const key of ['angle','radius','x','z'])hook[key]=ease(before.hook[key],hook[key],19,dt)
  }
 }
 return {...d,ride,cat,hook}
}

export class Express{
 constructor(g){
  this.g=g;this.d=this.u=this.invitation=null
  this.keys=new Set()
  this.since=0;this.pressed=false;this.press=0;this.nextSteer=0
  this.changed=0;this.selected=0;this.cab=0
  this.pages=[];this.page=0;this.slot=-1;this.askPages=0
  this.hud=new RailHUD(this);this.solids=new SolidProps()
  this.blur=()=>{if(this.busy())this.halt()}
  window.addEventListener('blur',this.blur)
 }
 busy(){return !!this.d&&!!this.u}
 free(){
  const {g}=this
  return !!(g.active&&g.flight&&raidOpen(g.s)&&!g.mount&&!g.party?.busy?.()&&!g.pitch?.busy?.()&&!g.rides?.busy?.()&&(!g.town?.busy?.()||this.busy()))
 }
 load(w){
  if(w.zone!==0)return
  this.w=w
 }
 ready(){
  if(!this.w)return
  this.state()
  if(this.d){this.activate();this.refresh(true)}
 }
 state(){
  if(!raidOpen(this.g.s)){
   if(this.d||this.invitation)this.end()
   this.solids.release()
   if(this.base)this.base.visible=false
  }
 }
 baseProps(){
  if(this.base||!this.w)return
  const scene=this.base=group(this.w.scene),m=palette()
  this.dock=dock(scene,m)
  this.engine=locomotive(scene,m)
  this.idle=idleRide()
  this.engine.pose(this.idle,this.g.now(),.01,0,false)
 }
 activate(){
  const {d,g}=this
  if(!g.active||!this.w)return
  if(g.dialog&&this.busy()&&g.dialog!=='chat')g.dismiss(false)
  if(!activePart(d)){
   this.dropScene();return
  }
  if(this.stage)return
  this.baseProps()
  const scene=this.stage=group(this.w.scene),m=palette()
  this.course=parkour(scene,m)
  this.stations=markers(scene,m)
  this.cabinet=gantry(scene,m)
  this.cargo=cargoScene(scene,m,g)
  this.paper=newspaper(scene,m)
  this.cat=inspector(scene,m,this.w)
 }
 dropScene(){
  if(!this.stage)return
  this.cat?.dispose()
  dispose(this.stage)
  this.cat=this.stage=this.course=this.stations=this.cabinet=this.paper=this.cargo=this.visual=null
 }
 end(){
  this.halt()
  this.dropScene()
  this.d=this.u=this.invitation=null
  this.near=false;this.slot=-1;this.page=0;this.pages=[];this.selected=0;this.cab=0
  this.sheet=this.dialogue='';this.panelId='';this.locked=false
  this.target=this.aim=this.preview=this.last=null
  this.hud.set('',false)
  this.g.overlay.prevItem='x'
 }
 clear(){
  this.end()
  this.solids.release()
  if(this.base)dispose(this.base)
  this.base=this.dock=this.engine=this.w=null
 }
 destroy(){
  this.clear()
  this.hud.destroy()
  window.removeEventListener('blur',this.blur)
 }
 send(op,args={}){
  if(['use','pass','open','lure'].includes(op))this.g.network()
  this.g.send({t:'raid',sid:this.d?.sid||this.invitation?.sid,op,...args})
 }
 refresh(force=false){
  const {g,d,u}=this
  let sheet=this.dialogue
  if(d?.phase==='lobby'||d?.phase==='result')sheet=d.phase
  else if(u?.mount==='desk'&&!sheet)sheet='desk'
  if(!d||!u)sheet=''
  const key=[d?.sid,sheet,u?.mount].join('/')
  if(force||key!==this.panelId){
   this.sheet=sheet;this.panelId=key
   if(sheet&&g.active){
    this.locked=this.locked||g.locked
    this.halt();g.release()
   }
   this.hud.set(sheet,this.busy())
  }
  if(sheet)this.hud.panel(sheet,g.now())
 }
 halt(){
  const {g}=this
  if(this.busy()){
   if(this.keys.size&&this.u?.mount)this.send('steer',{bits:0})
   g.keys.clear();g.sense=false;g.clearLook();g.rail=null;g.portraitAt=null
   g.touchF=g.touchX=0
  }
  this.keys.clear();this.press=0;this.pressed=false;this.nextSteer=0;this.lastBits=0
  this.windAt=0;this.wool=null;this.volley=false
  this.rolling=false;this.pressAt=0;this.fold=null
 }
 note(txt,icon,time){this.hud.note(txt,icon,time)}
 message(m){
  const local=m.id===this.g.id,sound=stateTone[m.name]
  if(sound)sfx(sound,0,!m.id||local?.61:.337)
  const {d}=this
  switch(m.name){
   case'chapter':{
    sfx(m.phase==='result'?'power':'tramBell',0,.77)
    const next=chapters.find(([key])=>key===m.phase)
    if(next)this.note(next[1],next[2],1850)
    break
   }
   case'land':
    sfx(m.ok?'land':'fail',0,local?.74:.29)
    if(local&&!m.ok)this.note(m.miss+' · попробуйте снова','rotate-ccw',1300)
    break
   case'hold':if(this.u?.route===m.i||local)this.note('Качели закреплены','anchor');break
   case'got':if(local)this.note((routes[m.item]?.thing||'Банка')+' в клюве','feather');break
   case'spill':this.note('Банка укатилась. Подберите её!','fish-off');break
   case'store':this.note(m.item<3?routes[m.item].thing+' на месте':'Банка в прицепе',m.item<3?'cog':'fish',1630);break
   case'miss':this.note('Мимо! Подберите банку клювом или магнитом.','magnet');break
   case'lure':if(local)this.note('Клубок брошен','cat',1270);break
   case'bat':
    if(local)this.note('Подача кота! Поймайте на P.','cat',1500)
    sfx('ball',0,.52);break
   case'crease':sfx('page',0,.38);break
   case'folded':
    this.note((m.pair?'В четыре лапы! ':'')+'Газета свёрнута · '+Math.min(3,paperTotal(d)+1)+' / 3','newspaper',1730)
    sfx('latch',0,.65);break
   case'volley':
    sfx(m.chain===3?'purr':'catch',0,.753)
    this.note(m.chain===3?'Три подачи! Палыч теперь свой.':'Отбили клубок · '+m.chain+' / 3','cat',1710)
    break
   case'claw':if(m.hit)this.note('Билеты, граждане!','paw-print',1440);break
   case'watch':if(local||m.id==='ride'&&this.u?.mount==='drive')this.note('Контролёр целится!','cat',993);break
   case'station':if(m.bell!==1)this.note('Остановка · '+bells[m.bell].name,'flag');break
   case'swap':this.slot=-1;break
   case'seat':if(local&&m.where==='hop')this.pressed=false;break
  }
 }
 receive(m){
  if(m.t!=='raid')return
  if(m.op==='invite'){
   if(!this.d)this.invitation=m
   return true
  }
  if(m.op==='stop'||m.op==='left'){
   if(!m.sid||m.sid===this.d?.sid||m.sid===this.invitation?.sid)this.end()
   return true
  }
  if(this.d&&m.sid!==this.d.sid&&m.op!=='state')return true
  if(m.op==='hint')this.note(m.text,m.icon,3220)
  if(m.op==='pages'){
   this.pages=m.pages||[];this.changed++
   if(!this.pages.some(p=>p.index===this.page))this.page=this.pages[0]?.index||0
   return true
  }
  if(m.op==='event'&&this.d)this.message(m)
  if(m.op!=='state')return true
  const {g}=this,d=m.data,u=d.crew.find(w=>w.id===g.id)
  if(!u||!raidOpen(g.s))return true
  const past=this.d,prev=this.u,start=d.sid!==past?.sid,chapter=start||d.phase!==past?.phase
  const seat=start||u.mount!==prev?.mount
  if(start||seat||chapter)this.halt()
  this.d=d;this.u=u;this.invitation=null;this.since=m.at;this.changed++
  if(chapter){
   this.dialogue='';this.page=0;this.slot=-1;this.selected=0;this.cab=0
   if(d.phase!=='manifest')this.pages=[]
   this.aim=this.preview=this.target=null
   this.activate()
  }
  if(seat||chapter){
   this.halt();this.last=null;this.arm=0;this.viewYaw=null
   if(u.mount==='hop')this.selected=u.route
   if(prev?.mount==='desk'&&u.mount!=='desk'){this.pages=[];this.slot=-1}
   if(onSeat(prev)&&!onSeat(u)&&g.flight){
    const f=g.flight,yaw=f.yaw,at=f.p.toArray()
    if(prev.jump?.good&&u.item===prev.route)at.splice(0,3,...prev.jump.target)
    if(d.phase==='manifest'&&prev.mount==='drive')at.splice(0,3,...userAt(past,prev,g.now()))
    f.reset(at);f.yaw=f.heading=yaw;f.pitch=-.142
   }
   if(u.mount&&g.flight){
    g.flight.dock=g.flight.perched=g.flight.seat=null
    g.flight.orbit=g.flight.orbitPitch=0
   }
  }
  if(prev?.jump!==u.jump&&u.jump)this.press=0
  if(d.phase==='relay'&&d.items[this.selected]?.mode!=='post'){
   const next=d.items.findIndex((it,i)=>it.mode==='post'&&!d.tracks[i].user)
   if(next>=0)this.selected=next
  }
  this.refresh(start||chapter||seat)
  return true
 }

 guide(view=chapters.findIndex(([id])=>id===this.d?.phase)){
  this.chapter=(Math.max(-1,view)+chapters.length)%chapters.length
  this.dialogue='guide';this.refresh()
 }
 handIn(){
  const pages=this.d?.desk?.users.find(p=>p.id===this.g.id)?.books
  if(!pages?.includes(this.page))return
  this.send('sign',{page:this.page,rev:this.d.desk.rev})
 }
 chooseSlot(i){
  const desk=this.d?.desk
  if(!desk||!Number.isInteger(i)||i<0||i>=desk.order.length)return
  if(this.slot<0)this.slot=i
  else{
   if(this.slot!==i)this.send('swap',{from:this.slot,to:i,rev:desk.rev})
   this.slot=-1
  }
  this.refresh()
 }
 nextPage(){
  const mine=this.d?.desk?.users.find(p=>p.id===this.g.id)
  if(!mine)return
  this.page=mine.books[(mine.books.indexOf(this.page)+1)%mine.books.length]
  this.refresh()
 }
 openSeat(){
  if(!this.free())return
  if(this.invitation)this.send('enter')
  else if(this.near)this.send('open')
 }
 click(id){
  const {g,d,u}=this
  if(!id.startsWith('raid:')){
   if(this.busy()&&['use','ability','party','map','journal','wardrobe','perch','show','sense','mark','view'].includes(id)){
    if(id==='view'&&!u.mount&&!this.sheet)return
    if(id==='view'&&u.mount==='drive')this.cab=1-this.cab
    if(id==='use'&&!this.sheet)this.interact()
    return true
   }
   return
  }
  const [,verb,x,y]=id.split(':')
  if(!this.busy()){
   if(verb==='open'||verb==='enter')this.openSeat()
   return true
  }
  switch(verb){
   case'start':case'hard':this.send(verb);break
   case'copy':g.copy(g.link());break
   case'quit':
    if(['lobby','result'].includes(d.phase))this.send('quit')
    else{this.dialogue='confirm';this.refresh()}
    break
   case'leave':this.send('quit');break
   case'help':this.guide();break
   case'guide':this.guide(+x);break
   case'book-next':this.guide(this.chapter+1);break
   case'book-prev':this.guide(this.chapter-1);break
   case'return':
    this.dialogue='';this.refresh()
    if(this.locked&&!this.sheet){g.lock();this.locked=false}
    break
   case'use':this.send('use');break
   case'slot':this.chooseSlot(+x);break
   case'page':this.page=+x;this.refresh();break
   case'next':this.nextPage();break
   case'sign':this.handIn();break
   case'note':this.send('note',{page:+x,clue:+y});break
  }
  return true
 }
 cycleRoute(){
  for(let n=1;n<4;n++){
   const ix=(this.selected+n)%3
   if(this.d.items[ix]?.mode!=='post')continue
   this.selected=ix;this.hud.next=0
   this.note(routes[ix].name+' · '+routes[ix].thing,routes[ix].icon,1132)
   break
  }
 }
 interact(){
  const {g,d,u}=this
  if(!u||!g.flight)return
  if(u.mount){this.send('use');return}
  if(u.item>=0){
   const dir=g.aimCam.getWorldDirection(V()).normalize().toArray()
   this.send('pass',{dir})
   return
  }
  const what=approach(d,u,g.flight.p.toArray())?.what
  if(what)this.send('use',{what})
  else this.note('Подлетите ближе к отмеченному месту.','map-pin')
 }
 steer(now=this.g.now(),force=false){
  if(!this.u?.mount||this.u.mount==='desk')return
  let mask=0
  for(const key of this.keys)mask|=bits[key]||0
  if(force||mask!==this.lastBits||mask&&now>=this.nextSteer){
   this.send('steer',{bits:mask});this.lastBits=mask;this.nextSteer=now+177
  }
 }
 startPress(){
  if(this.u?.mount!=='hop'||this.u.jump||this.pressed)return
  this.pressed=true;this.press=this.g.now()
  this.send('crouch',{at:this.press})
 }
 endPress(){
  if(!this.pressed)return
  this.pressed=false;this.press=0
  if(this.u?.mount==='hop'&&!this.u.jump)this.send('jump',{at:this.g.now()})
 }
 openMenu(){
  if(this.sheet==='guide'||this.sheet==='confirm')this.click('raid:return')
  else if(this.sheet==='desk')this.send('use')
  else if(this.sheet)this.send('quit')
  else this.guide()
 }
 key(e,down){
  const {g,d,u}=this,code=e.code
  if(g.dialog||g.story||e.altKey||e.metaKey||e.ctrlKey&&!code.startsWith('Control'))return
  if(!this.busy()){
   if((code==='KeyE'&&this.near||code==='KeyU'&&this.invitation)&&this.free()&&this.invitation?.phase!=='result'){
    e.preventDefault();if(down&&!e.repeat)this.openSeat();return true
   }
   return
  }
  if(!down){
   if(code==='KeyR'&&this.rolling){
    this.send('roll',{down:false});this.rolling=false
   }
   if(code==='KeyF'&&this.windAt){
    this.send('lure',{yaw:g.flight.yaw,amount:windUpYarn(this.windAt,g.now())})
    this.windAt=0;this.wool=null
   }
   if(code==='Space')this.endPress()
   if(this.keys.delete(code))this.steer()
   return
  }
  if(code==='KeyH'||code==='KeyT'||code==='F11')return
  if(code==='Escape'){e.preventDefault();if(!e.repeat)this.openMenu();return true}
  if(this.sheet){
   e.preventDefault()
   if(e.repeat)return true
   if(code==='KeyJ'&&activePart(d)){
    if(this.dialogue)this.click('raid:return')
    else this.guide()
    return true
   }
   if(this.sheet==='lobby'&&code==='Enter')this.send('start')
   if(this.sheet==='result'&&['Enter','KeyE'].includes(code))this.send('quit')
   if(this.sheet==='confirm'&&code==='Enter')this.click('raid:return')
   if(this.sheet==='guide'){
    if(code==='ArrowLeft')this.guide(this.chapter-1)
    if(code==='ArrowRight')this.guide(this.chapter+1)
    if(code==='Enter')this.click('raid:return')
   }
   if(this.sheet==='desk'){
    if(code==='Enter')this.handIn()
    if(code==='Tab')this.nextPage()
    if(code==='KeyE')this.send('use')
    if(/^(Digit|Numpad)[1-7]$/.test(code))this.chooseSlot(+code.at(-1)-1)
   }
   return true
  }
  if(u.mount&&bits[code]){
   e.preventDefault()
   if(!e.repeat){this.keys.add(code);this.steer()}
   return true
  }
  if(!u.mount&&!intercept.has(code))return
  e.preventDefault()
  if(e.repeat)return true
  switch(code){
   case'KeyE':this.interact();break
   case'KeyJ':case'KeyL':this.guide();break
   case'KeyQ':if(d.phase==='relay')this.cycleRoute();break
   case'KeyF':if(g.now()>=u.lure&&d.phase!=='manifest')this.windAt=g.now();break
   case'KeyR':
    if(u.mount==='drive')this.send('magnet')
    else if(this.fold){
     g.network();this.send('roll',{down:true});this.rolling=true;this.pressAt=g.now()+192
    }
    break
   case'KeyV':if(u.mount==='drive'){this.cab=1-this.cab;this.last=null;this.arm=0}break
   case'Space':
    if(u.mount==='hop')this.startPress()
    if(u.mount==='drive')this.send('bunny')
    if(u.mount==='hoist')this.send('drop')
    break
  }
  return true
 }
 peck(){
  if(!this.busy())return
  if(!this.sheet&&this.volley)this.send('volley',{yaw:this.g.flight.yaw})
  else if(!this.sheet&&this.u?.item>=0)this.interact()
  return true
 }
 pointer(e,down){
  if(!this.busy()||!this.sheet&&!this.u?.mount)return
  if(e.button===0&&!this.sheet){
   if(this.u.mount==='hop')down?this.startPress():this.endPress()
   else if(down&&this.u.mount==='drive')this.send('bunny')
   else if(down&&this.u.mount==='hoist')this.send('drop')
  }
  return true
 }
 moveLook(){if(this.sheet||this.u?.mount)return true}
 wheel(){if(this.sheet||this.u?.mount)return true}

 sync(now,dt){
  this.visual=snapshot(this.visual,this.d,bound((now-this.since)*.001,0,.139),now,dt)
  this.vTime=this.g.t
 }
 before(dt){
  const {g,d,u}=this
  if(!this.busy())return
  const f=g.flight,now=g.now()
  if(activePart(d))this.sync(now,dt)
  if(this.rolling&&this.pressAt<=now){this.send('roll',{down:true});this.pressAt=now+202}
  if(!this.sheet)this.steer(now)
  if(!this.sheet&&!u.mount&&u.stunned<=now)return
  f.walk=f.fast=false;f.precise=false;f.energy=1;f.flaps=f.command=0;f.queued=false;f.stroke=-1
  f.v.set(0,0,0);g.rail=null
  if(!onSeat(u))return true
  const v=this.visual||d
  const q=userAt(v,u,now)
  if(q)f.p.fromArray(q)
  const hop=u.mount==='hop',j=u.jump
  const progress=j?bound((now-j.start)/j.span):0
  const live=!!j&&(progress<1||!j.good)
  const yaw=hop?heading(j?.from||q,jumpTarget(v,u,now)):v.ride.yaw
  const yr=shortest(yaw-f.heading)
  f.heading=f.yaw=hop?interpYaw(f.heading,yaw,17,dt):yaw
  f.orbit=f.orbitPitch=0
  f.pitch=ease(f.pitch,live&&progress<1?.155-.374*progress:0,12,dt)
  f.lean=ease(f.lean,hop?u.side*-.151:bound(v.ride.w*-.066,-.137,.137),13,dt)
  f.fly=live;f.ground=q[1];f.land=live?bound((progress-.761)*4):ease(f.land,0,13,dt)
  f.glide=0;f.liftBody=null;f.eyeScale=null
  f.speed=live?flatGap(j.from,j.to)*1000/j.span:0
  const a=f.drive
  a.rate=live?[18.219,23.452,27.975,20.23,18.42,19.1][f.b]:0
  a.phase=(a.phase+dt*a.rate)%(2*PI)
  a.cruise=live?.44:0;a.span=live?.917:.83;a.path=live?f.pitch*1.873:0
  a.brake=live?f.land:0;a.impact=bound((f.land-.11)*.72)
  a.launch=live?bound(1-progress*5.2):0;a.push=!j&&this.press?.803:0;a.groundSpeed=0
  a.reach=f.land;a.yawSpeed=bound(yr*5,-1.7,1.7)
  a.climb=a.twist=a.candle=a.grabPhase=a.grabX=a.grabY=a.gripDistance=0
  a.clearance=live?Math.max(0,4*progress*(1-progress)*j.height):0
  a.verticalSpeed=live?((j.to[1]-j.from[1])+4*j.height*(1-2*progress))*1000/j.span:0
  a.landingTime=live?Math.max(0,(j.span-(now-j.start))*.001):0
  f.shoulders(dt)
  return true
 }
 camera(dt){
  const {g,u,d}=this
  if(!u?.mount||u.mount==='desk'||g.story)return
  const f=g.flight,cam=g.cam,v=this.visual||d,now=g.now()
  let eye,focus,fov=57
  const drive=u.mount==='drive'
  if(u.mount==='hoist'){
   eye=V(1.942,2.371,-1.161)
   focus=V(2.777,.694,-2.678);fov=56
  }else if(drive&&this.cab){
   eye=V(...lead(v.ride.q,v.ride.yaw,0,.358,.173))
   focus=V(...lead(v.ride.q,v.ride.yaw,0,.199,1.178));fov=78
  }else{
   let base,angle,length,offset,rise
   if(drive){
    base=raise(v.ride.q,.323)
    angle=this.viewYaw==null?v.ride.yaw:interpYaw(this.viewYaw,v.ride.yaw,18,dt)
    this.viewYaw=angle
    length=1.329;offset=.034;rise=1.316
    focus=V(...lead(base,angle,0,-.074,.211))
    fov=67
   }else{
    const origin=routes[u.route].posts[u.at].slice(0,3)
    const target=routes[u.route].posts[u.at+1].slice(0,3)
    const yaw=heading(origin,target)
    angle=this.viewYaw==null?yaw:interpYaw(this.viewYaw,yaw,7.7,dt)
    this.viewYaw=angle
    const radius=flatGap(origin,target)
    base=raise(origin,.217)
    length=1.097+radius*.355;offset=u.route===0?-.61:.631
    rise=1.217+radius*.238+Math.max(0,target[1]-origin[1])*.57
    focus=V(...lead(base,angle,0,(target[1]-origin[1])*.424-.073,radius*.437))
    if(u.route===2&&u.at===2)focus=V(...lead(base,angle,0,.061,.307))
    fov=63.5
   }
   const anchor=V(...base)
   let pos=V(...lead(base,angle,offset,rise,-length))
   let dir=pos.clone().sub(anchor),distance=dir.length()
   dir.normalize()
   const reachFor=(v,len,size)=>{
    const d=cast(f.cameraBoxes,f.limits,anchor,v,len,size)
    return f.extraBoxes?.length?cast(f.extraBoxes,f.limits,anchor,v,d,size):d
   }
   let room=reachFor(dir,distance,.095)
   if(room<distance*.736){
    for(const dy of [1.32,2.55,drive?.22:3.85]){
     const alt=V(...lead(base,angle,offset*.327,rise*dy,-length*(dy>=2?.29:dy<1?.658:.75)))
     const ray=alt.clone().sub(anchor),far=ray.length()
     const reach=reachFor(ray.normalize(),far,.083)
     if(reach>room*1.07&&reach>.51){
      room=reach;dir=ray
      if(reach>distance*.59)break
     }
    }
   }
   this.arm=Math.min(room,Math.max(.15,this.arm?ease(this.arm,room,8,dt):room))
   const safe=anchor.clone().addScaledVector(dir,this.arm)
   eye=this.last?this.last.clone().lerp(safe,1-Math.exp(-dt*(drive?31:12))):safe
   const aim=eye.clone().sub(anchor)
   const visible=reachFor(aim.normalize(),anchor.distanceTo(eye),.059)
   if(visible<anchor.distanceTo(eye)-.018)eye=safe
   if(!drive&&this.last&&this.lastFocus)focus.lerp(this.lastFocus,Math.exp(-dt*12.61))
   this.last=eye.clone();this.lastFocus=focus.clone()
  }
  f.subject=true;f.frontAngle=null;f.occlude=false
  if(f.drive)f.drive.look=0
  cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(focus)
  cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 aimAt(){
  const {g,d,u}=this
  if(!d||!u||u.item<0)return null
  const f=g.flight,p=throwOrigin(f.p.toArray(),u.bird,f.fly)
  const dir=g.aimCam.getWorldDirection(V()).normalize().toArray()
  const crew=[]
  for(const person of d.crew){
   if(person===u||person.mount||person.offline||person.item>=0)continue
   const peer=g.players.get(person.id)
   const at=peer?.actor?.obj?.position?.toArray()
   if(!at)continue
   crew.push({id:person.id,q:throwOrigin(at,person.bird,peer.flags&1),word:person.name})
  }
  return cargoAim(d,p,dir,crew,u.id)
 }
 propose(now){
  const {d,u}=this
  if(!d||u?.mount!=='hop'||u.jump)return null
  const side=u.side,clock=d.tracks[u.route]
  const at=this.press||u.charge
  return at?planJump(u.route,u.at,now,side,jumpPower(at,now),d.hard,clock):null
 }
 frame(dt){
  const {g,d,u}=this,now=g.now()
  if(!this.w||!raidOpen(g.s)||!g.active){this.hud.offer.hidden=true;return}
  this.baseProps()
  const p=g.flight.p.toArray()
  this.near=raidNear(p)
  this.base.visible=!g.party?.busy?.()
  this.solids.update(g.flight,d,this.idle,this.base.visible)
  if(this.base.visible){
   this.dock.update(g.t)
   if(!activePart(d)){
    this.engine.pose(this.idle,now,dt,0,false)
    this.engine.root.visible=gap(raidDock,p)<8.313
   }
  }
  if(!this.busy()){this.hud.update(now);return}
  if(!activePart(d)||!this.stage){this.hud.update(now);return}
  if(this.vTime!==g.t)this.sync(now,dt)
  const v=this.visual
  this.target=approach(d,u,p)
  this.fold=nearestPaper(d,u,p,now)
  this.aim=this.aimAt()
  this.preview=this.propose(now)
  this.engine.root.visible=true
  this.engine.pose(v.ride,now,dt,itemCount(d,true),true)
  this.stations.update(v,g.t)
  this.paper.update(v,dt)
  this.course.update(v,u,now,g.t,this.selected,this.preview)
  this.cabinet.update(v,u,now,dt)
  this.volley=volleyRoom(v,u,p,now)
  this.wool=this.windAt&&now-this.windAt>112?tossYarn(p,g.flight.yaw,windUpYarn(this.windAt,now),now,g.id):null
  if(v.cat)this.cat.update(v.cat,now,dt,this.wool)
  for(const crew of d.crew){
   if(crew.offline||!onSeat(crew))continue
   const player=g.players.get(crew.id),o=player?.actor?.obj
   if(!o)continue
   const position=userAt(v,crew,now)
   o.position.fromArray(position)
   if(crew.mount==='drive'){
    o.rotation.y=v.ride.yaw
    if(crew.id===g.id&&this.cab)o.visible=false
   }else if(crew.id!==g.id)o.rotation.y=heading(crew.jump?.from||position,jumpTarget(v,crew,now))
   if(player.shade)player.shade.visible=false
  }
  this.cargo.update(v,g.t,now)
  if(v.ride.slots.length&&now>(this.nextEngine||0)&&Math.abs(v.ride.v)>.319){
   const atten=1/(1+flatGap(p,v.ride.q))
   sfx('toyCar',0,.213*atten);this.nextEngine=now+2170
  }
  if(u.mount==='desk'&&d.desk?.users.length&&now>this.askPages&&!this.pages.length){
   this.send('pages');this.askPages=now+1020
  }
  this.hud.update(now)
 }
 clearSight(q){
  const cam=this.g.cam,f=this.g.flight
  const ray=V(...q).sub(cam.position),far=ray.length()
  return far<.174||cast(f.cameraBoxes,f.limits,cam.position,ray.normalize(),far,.009)>=far-.088
 }
 scan(o,sense){
  const {g,d,u}=this
  if(!this.w||!g.active||!raidOpen(g.s)||g.story||g.dialog||this.sheet)return
  const pin=(id,q,icon,title,show=true,kind='')=>o.pin('rail'+id,q,icon,title,'rsPin '+kind,show)
  if(!this.busy()){
   if(!this.free()||this.near)return
   const q=raise(raidDock,.316)
   if(!this.clearSight(q))return
   if(sense||gap(g.flight.p.toArray(),raidDock)<4.768)pin('dock',q,'ticket',sense?raidTitle:'',false)
   return
  }
  if(!activePart(d)||u.mount==='hop'||u.mount==='hoist')return
  const v=this.visual||d,flags=['road','getaway'].includes(d.phase)
  const play=v.cat?.play
  if(!u.mount&&!this.volley&&play?.returning&&play.until>g.now()&&u.item<0){
   pin('serve',raise(yarnAt(play,g.now()),.227),'cat','Отбить клубок',false,'lost')
  }
  if(this.fold?.held){
   const {i,side}=this.fold
   pin('press',paperMark(i,side?.06:.94,.26),'newspaper','Сюда',true,'c0')
  }
  if(u.item>=0){
   const q=raise(u.item<3?rideMain(v.ride):basket(v.ride),.215)
   pin('throw',q,'target',u.item<3?'Пылесос':'Корзина')
   return
  }
  for(const item of d.items){
   if(item.mode==='lost')pin('lost'+item.id,raise(item.q,.235),item.id<3?routes[item.id].icon:'fish','Забрать',true,'lost')
  }
  if(d.phase==='relay'){
   for(let i=0;i<routes.length;i++){
    const item=d.items[i],route=routes[i]
    if(item.mode!=='post')continue
    const main=i===this.selected
    pin('spool'+i,raise(route.posts[0],.321),route.icon,main||sense?route.thing:'',main,'c'+i)
   }
  }
  if(['manifest','crane'].includes(d.phase)&&!d.hook.operator)pin('desk',raise(board,.338),'notebook-pen',d.phase==='manifest'?'Накладная':'Кран')
  if((flags||d.phase==='crane')&&!u.mount){
   pin('ride',raise(rideMain(v.ride),.489),'ticket','Пылесос',d.phase!=='crane')
  }
  if(flags&&(u.mount==='drive'||sense))pin('bell',raise(bells[d.bell].pos,.493),'flag',bells[d.bell].name)
 }
}
