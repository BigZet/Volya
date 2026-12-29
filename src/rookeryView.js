import {PI,V} from './geo'
import {cast} from './flight'
import {sfx} from './sound'
import {CoastalScene} from './rookeryScenes'
import {WatchHud} from './rookeryHud'
import {sectors,iconFor} from './rookeryUI'
import {watchOpen,watchName,watchPost,byPost,chapterNames,nests,netX,reefExit,hatchNames,
 nestPos,lampPos,Z,SEA,blend,clamp,smooth,wrap,rotate,ease,horizontal,gap,inReserve,relative,
 surface,ground,toward,screenAt,beamPhases,ridePhases,shoreline} from './rookeryRules'
import {paddleBits,seatAt,riderCanBoard,knotNear} from './rookeryWater'

const block=new Set(['KeyJ','KeyL','KeyM','KeyI','KeyB','KeyG','KeyY','KeyE','KeyU','KeyR','KeyQ','KeyF','KeyC','KeyP','Tab','Escape'])
const active=d=>d&&d.phase!=='lobby'&&d.phase!=='result'
const rise=(q,y)=>[q[0],q[1]+y,q[2]]
const nearest=(rows,p,point)=>rows.reduce((best,row)=>!best||gap(p,point(row))<gap(p,point(best))?row:best,null)
function interpolate(prev,d,self,now,age,dt){
 const crew=d.crew.map(u=>{
  if(!u.ray)return u
  const old=prev?.crew.find(p=>p.id===u.id)?.ray,r=u.ray
  const ray={...r}
  if(old&&r.arrival===old.arrival){
   const target=relative(r.q,r.yaw,0,0,r.speed*age),f=1-Math.exp(-dt*23)
   ray.q=gap(old.q,target)<.89?blend(old.q,target,f):target
   ray.yaw=rotate(old.yaw,wrap(ray.yaw+ray.w*age),dt,21)
   ray.w=ease(old.w,ray.w,dt,22)
  }
  return {...u,ray}
 })
 const local=crew.find(u=>u.id===self.g.id)
 if(local&&local.light!==self.light)crew[crew.indexOf(local)]={...local,light:self.light}
 return {...d,crew}
}
const sounds={skate:'water',dive:'bubbles',splash:'water',plant:'latch',claws:'click',roll:'ball',gust:'flurry',rescue:'catch',
 grip:'latch',catch:'switch',clip:'open',loose:'ball',snap:'fail',bump:'water'}

export class Moonwatch{
 constructor(g){
  this.g=g;this.d=this.u=this.invitation=null
  this.sheet=this.dialogue='';this.locked=false;this.view=1
  this.keys=new Set()
  this.light=this.overview=false
  this.next=0;this.nextHeat=0;this.aim=0
  this.hud=new WatchHud(this)
  this.blur=()=>{if(this.busy())this.halt(true)}
  window.addEventListener('blur',this.blur)
 }
 busy(){return !!(this.d&&this.u)}
 free(){
  const {g}=this
  return !!(g.active&&g.flight&&this.coast&&watchOpen(g.s)&&!g.mount&&!g.party?.busy?.()&&!g.rides?.busy?.()&&!g.pitch?.busy?.()&&
   (!g.town?.busy?.()||this.busy()))
 }
 load(w){
  if(w.zone===2)this.coast=new CoastalScene(w,this.g)
 }
 ready(){if(this.coast&&this.busy())this.refresh(true)}
 state(){if((this.busy()||this.invitation)&&!watchOpen(this.g.s))this.end()}
 halt(send=false){
  if(this.busy()){
   const g=this.g
   this.light=this.overview=false
   this.keys.clear();this.bits=0;this.next=0
   if(send&&active(this.d))this.send('pilot',{light:false,bits:16})
   g.keys.clear();g.sense=false;g.clearLook();g.rail=null;g.touchF=g.touchX=0
  }
  this.last=this.focus=null
  this.aim=0
 }
 releaseRay(q,yaw){
  const f=this.g.flight
  if(!f||f.zone!==2)return
  const p=q.slice()
  p[1]=Math.max(p[1],SEA+.427)
  f.reset(p);f.pitch=-.134;f.yaw=f.heading=yaw
  f.energy=Math.max(.56,f.energy)
  f.fly=true;f.v.y=1.859;f.grace=.282
  this.last=this.focus=null
 }
 end(){
  const {g,u}=this
  if(u?.ray&&g.active)this.releaseRay(g.flight.p.toArray(),u.ray.yaw)
  this.halt()
  this.d=this.u=this.invitation=this.visual=null
  this.sheet=this.dialogue='';this.near=false;this.page=0;this.view=1;this.skip=false
  this.panel='';this.locked=false;this.last=null
  this.hud.set('',false)
  g.overlay.prevItem='_'
 }
 clear(){
  this.end()
  this.coast?.dispose();this.coast=null
 }
 destroy(){
  this.clear();this.hud.destroy()
  window.removeEventListener('blur',this.blur)
 }
 send(op,args={}){
  if(['open','peck','board','grip','flap'].includes(op))this.g.network()
  this.g.send({t:'rookery',op,sid:this.d?.sid||this.invitation?.sid,...args})
 }
 refresh(force=false){
  const {g,d,u}=this
  const sheet=!d||!u?'':active(d)?this.dialogue:d.phase
  const key=[d?.sid,sheet,!!u?.ray].join('/')
  if(force||key!==this.panel){
   this.sheet=sheet;this.panel=key
   if(sheet&&g.active){
    this.locked=this.locked||g.locked
    this.halt(true);g.release()
   }
   this.hud.set(sheet,this.busy())
  }
  if(sheet)this.hud.panel()
 }
 note(text,icon,time){this.hud.note(text,icon,time)}
 message(m){
  const g=this.g,me=g.id===m.id
  this.coast?.event(m,g.t)
  if(sounds[m.name])sfx(sounds[m.name],0,me?.682:.411)
  switch(m.name){
   case'chapter':
    sfx(m.phase==='result'?'power':m.phase==='hatch'?'bubbles':'switch',0,.681)
    if(!['hatch','result'].includes(m.phase))this.note(chapterNames[m.phase],iconFor(m.phase),1650)
    break
   case'plant':this.note('Лист встал на место','leaf',1260);break
   case'roll':this.note(hatchNames[m.i]+' на спине! Подойдите и нажмите P.','shell');break
   case'rescue':this.note(hatchNames[m.i]+' снова на лапах.','heart',1620);break
   case'skate':if(me)this.note('Скат подхватил вас. Управляйте на WASD.','waves');break
   case'grip':if(me)this.note('Тяните назад, в сторону берега.','anchor',1720);break
   case'snap':this.note('Трос выскользнул! Можно взять кольцо снова.','anchor');break
   case'loose':this.note('Буй отцепился. Попробуйте ещё раз.','anchor',1630);break
   case'catch':this.note('Буй на зацепе. Возвращайтесь к узлу и клюйте на P.','anchor');break
   case'clip':this.note('Узел развязан.','check',1171);break
   case'gust':if(m.count)this.note('Крабы разбежались.','wind',1100);break
   case'dive':this.note(hatchNames[m.i]+' у рифа!','fish',1200);break
  }
 }
 receive(m){
  if(m.t!=='rookery')return
  const {g}=this
  if(m.op==='invite'){
   if(!this.d)this.invitation=m
   return true
  }
  if(m.op==='left'||m.op==='stop'){
   if(!m.sid||m.sid===this.d?.sid||m.sid===this.invitation?.sid)this.end()
   return true
  }
  if(this.d&&m.sid!==this.d.sid&&m.op!=='state')return true
  if(m.op==='event'&&this.d)this.message(m)
  if(m.op==='hint')this.note(m.text,m.icon,2690)
  if(m.op!=='state')return true
  const d=m.data,u=d.crew.find(v=>v.id===g.id)
  if(!u||!watchOpen(g.s))return true
  const prev=this.d,old=this.u,first=prev?.sid!==d.sid,change=first||prev.phase!==d.phase
  const board=!!old?.ray!==!!u.ray
  if(change||board){
   this.halt()
   this.skip=false;this.dialogue=''
   if(first)this.view=1
   if(u.ray&&g.flight){
    g.flight.seat=g.flight.dock=g.flight.perched=null
    g.flight.orbit=g.flight.orbitPitch=0
    this.view=1
   }else if(old?.ray&&g.active)this.releaseRay(g.flight.p.toArray(),old.ray.yaw)
  }
  if(old?.grip!==u.grip&&u.grip>=0)this.light=false
  this.d=d;this.u=u;this.invitation=null;this.since=m.at
  if(change||board)this.visual=d
  this.refresh(change||board)
  return true
 }
 open(){
  if(!this.free())return
  if(this.invitation)this.send('enter')
  else if(this.near)this.send('open')
 }
 resume(){
  this.dialogue='';this.refresh()
  if(this.locked&&!this.sheet){this.g.lock();this.locked=false}
 }
 help(v=sectors.findIndex(([p])=>p===this.d.phase)){
  this.page=(Math.max(-1,v)+sectors.length)%sectors.length
  if(this.d.phase==='hatch')this.page=1
  if(this.d.phase==='free')this.page=2
  this.dialogue='manual';this.refresh()
 }
 click(id){
  if(!id.startsWith('moon:')){
   if(this.busy()&&['use','ability','party','map','journal','wardrobe','perch','show','sense','mark','view'].includes(id)){
    if(id==='view'&&!this.sheet){this.view=0;return}
    if(id==='use'&&!this.sheet)this.send('board')
    return true
   }
   return
  }
  const [,action,i]=id.split(':')
  if(!this.busy()){if(action==='enter'||action==='open')this.open();return true}
  switch(action){
   case'start':case'free':case'hard':case'quit':this.send(action);break
   case'nest':this.send('nest',{i:+i});break
   case'copy':this.g.copy(this.g.link());break
   case'resume':this.resume();break
   case'page':this.help(+i);break
   case'help':this.help();break
  }
  return true
 }
 pilot(now=this.g.now(),force=false){
  const {g,u}=this
  if(!u||!active(this.d))return
  let bits=0
  if(u.ray)for(const k of this.keys)bits|=paddleBits[k]||0
  const changed=bits!==this.bits||this.light!==this.sentLight
  if(!force&&!changed&&(now<this.next||!this.light&&!u.ray))return
  this.send('pilot',{bits,light:this.light,yaw:g.flight.yaw})
  this.bits=bits;this.sentLight=this.light;this.next=now+(this.light?172:235)
 }
 key(e,down){
  const {g,d,u}=this,code=e.code
  if(g.dialog||g.story||e.altKey||e.metaKey||e.ctrlKey&&!code.startsWith('Control'))return
  if(!this.busy()){
   if((code==='KeyE'&&this.near||code==='KeyU'&&this.invitation)&&this.free()&&this.invitation?.phase!=='result'){
    e.preventDefault();if(down&&!e.repeat)this.open();return true
   }
   return
  }
  if(!down){
   if(code==='KeyR'){this.light=false;this.pilot()}
   if(code==='Tab')this.overview=false
   if(this.keys.delete(code))this.pilot()
   return
  }
  if(code==='KeyH'||code==='KeyT'||code==='F11')return
  if(code==='Escape'){
   e.preventDefault()
   if(!e.repeat){
    if(this.dialogue)this.resume()
    else if(this.sheet)this.send('quit')
    else{this.dialogue='leave';this.refresh()}
   }
   return true
  }
  if(this.sheet){
   e.preventDefault()
   if(e.repeat)return true
   if(code==='KeyJ'&&active(d))this.dialogue?this.resume():this.help()
   if(code==='Enter'){
    if(this.sheet==='lobby')this.send('start')
    else if(this.sheet==='result')this.send('quit')
    else this.resume()
   }
   if(this.sheet==='manual'){
    if(code==='ArrowLeft')this.help(this.page-1)
    if(code==='ArrowRight')this.help(this.page+1)
   }
   return true
  }
  if(code==='KeyV'){this.view=0;this.last=this.focus=null;this.skip=true;return}
  if(u.ray&&paddleBits[code]){
   e.preventDefault()
   if(!e.repeat){this.keys.add(code);this.pilot()}
   return true
  }
  if(!u.ray&&!block.has(code))return
  e.preventDefault()
  if(e.repeat)return true
  switch(code){
   case'KeyJ':case'KeyL':this.help();break
   case'KeyC':
    if(d.phase==='hatch')this.skip=true
    else this.view=1-this.view
    this.last=this.focus=null;this.aim=0
    break
   case'Tab':this.overview=true;break
   case'KeyE':
    if(ridePhases(d.phase))this.send('board')
    else if(d.phase==='hatch')this.skip=true
    else this.note(d.phase==='shade'?'Раскройте лист на золотой полосе, удерживая R.':'Ведите выводок бликом ракушки на R.','shell')
    break
   case'Space':if(u.ray)this.send('board');break
   case'KeyR':
    if(u.grip<0&&(d.phase==='shade'||beamPhases(d.phase))){this.light=true;this.pilot()}
    break
   case'KeyQ':if(d.phase==='ropes')this.send('grip');break
   case'KeyF':if(d.phase==='shore')this.send('flap');break
   case'KeyP':this.peck();break
  }
  return true
 }
 peck(){
  if(!this.busy())return
  if(!this.sheet&&['shore','ropes'].includes(this.d.phase)){
   this.g.lastPeck=this.g.t;this.send('peck')
  }
  return true
 }
 pointer(e,down){
  if(this.sheet)return true
  if(this.busy()&&this.u?.ray&&e.button===0){
   if(down)this.peck()
   return true
  }
 }
 moveLook(x,y){
  if(this.sheet)return true
  if(this.busy()&&this.u.ray){
   this.aim=clamp(this.aim-x,-1.207,1.207)
   this.lastAim=this.g.t
   return true
  }
 }
 wheel(){if(this.sheet||this.u?.ray)return true}
 sync(now,dt){
  this.visual=interpolate(this.visual,this.d,this,now,clamp((now-this.since)*.001,0,.159),dt)
  this.vTime=this.g.t
 }
 before(dt,input){
  const {g,d,u}=this
  if(!this.busy())return
  const f=g.flight,now=g.now()
  this.sync(now,dt)
  if(!this.sheet)this.pilot(now)
  const ray=this.visual.crew.find(v=>v.id===g.id)?.ray
  const reveal=d.phase==='hatch'&&!this.skip&&this.view&&inReserve(f.p.toArray())
  if(!this.sheet&&!ray&&!reveal){
   if(this.light&&beamPhases(d.phase)&&!f.fly&&!input.run){
    input.forward*=.621;input.right*=.671
   }
   if(this.view&&inReserve(f.p.toArray())&&!f.fly)f.pitch=clamp(f.pitch,-.39,.347)
   return
  }
  f.walk=f.fast=false;f.precise=false;f.flaps=f.command=0;f.queued=false;f.stroke=-1
  f.v.set(0,0,0);g.rail=null
  if(!ray)return true
  const q=seatAt(ray,now),t=clamp((now-ray.arrival)/639),live=t<1
  f.p.fromArray(q)
  if(g.t>(this.lastAim||0)+.62)this.aim=ease(this.aim,0,dt,3.717)
  f.heading=f.yaw=ray.yaw;f.orbit=0;f.orbitPitch=0
  f.pitch=ease(f.pitch,live?.109-t*.241:-.095,dt,12)
  f.lean=ease(f.lean,clamp(-ray.w*.068+.031*Math.sin(g.t*3.746),-.159,.159),dt,12)
  f.fly=live;f.ground=q[1];f.land=live?clamp((t-.623)*2.65):ease(f.land,0,dt,14)
  f.glide=0;f.liftBody=null;f.eyeScale=null
  f.speed=live?1.648:0
  const a=f.drive
  a.rate=live?[18.212,24.61,26.8,20.23,18.42,19.1][f.b]:0
  a.phase=(a.phase+dt*a.rate)%(2*PI)
  a.cruise=live?.43:0;a.span=live?.91:.84;a.path=live?f.pitch*1.728:0
  a.brake=live?f.land:0;a.impact=clamp((f.land-.11)*.72)
  a.launch=live?clamp(1-t*5.2):0;a.push=0;a.groundSpeed=0
  a.reach=f.land;a.yawSpeed=clamp(ray.w*.318,-1.7,1.7)
  a.climb=a.twist=a.candle=a.grabPhase=a.grabX=a.grabY=a.gripDistance=0
  a.clearance=live?Math.max(0,4*t*(1-t)*.36):0
  a.verticalSpeed=live?.517*(1-2*t):0
  a.landingTime=live?.639*(1-t):0
  f.shoulders(dt)
  return true
 }
 camera(dt){
  const {g,d,u}=this
  if(!active(d)||g.dialog||g.story||!u||!this.view)return
  const f=g.flight,p=f.p.toArray(),cam=g.cam,now=g.now()
  if(!inReserve(p)&&!u.ray)return
  let eye,focus,fov=59
  if(d.phase==='hatch'&&!this.skip){
   const b=nestPos(d.nest),v=clamp((now-d.at)/4180)
   const yaw=1.054+.693*smooth(v)
   const dir=relative(b,yaw,0,.342+.148*v,-1.013-.221*v)
   eye=V(...dir);focus=V(...rise(b,.089));fov=41
  }else{
   const base=V(...rise(p,f.viewHeight*.72))
   const yaw=f.yaw+(u.ray?this.aim:0),fly=f.fly&&!u.ray
   const rear=u.ray?1.91:fly?1.843:1.524
   const top=u.ray?1.776:fly?.989:1.301
   const fwd=u.ray?.472:fly?1.1:.553
   const offset=.144
   const pitch=clamp(f.pitch,-.42,.631)
   const angle=relative(p,yaw,offset,top-pitch*.882,-rear)
   let dir=V(...angle).sub(base)
   const len=dir.length()
   dir.normalize()
   const reach=cast(f.cameraBoxes,f.limits,base,dir,len,.058)
   eye=base.clone().addScaledVector(dir,Math.min(len,Math.max(.253,reach-.043)))
   eye.y=Math.max(eye.y,surface(eye.x,eye.z)+.193)
   focus=V(...relative(p,yaw,offset*.47,.156+pitch*.412,fwd))
   if(this.last&&this.last.distanceTo(eye)<1.714){
    eye.lerp(this.last,Math.exp(-dt*18.31));focus.lerp(this.focus,Math.exp(-dt*21))
   }
   this.last=eye.clone();this.focus=focus.clone()
  }
  f.subject=true;f.frontAngle=null;f.occlude=false
  cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(focus)
  cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 frame(dt){
  const {g,d}=this
  if(!this.coast||!g.flight)return
  const f=g.flight,now=g.now()
  this.near=this.free()&&byPost(f.p.toArray())
  if(d&&this.vTime!==g.t)this.sync(now,dt)
  if(d&&g.dialog&&!this.paused){this.paused=true;this.halt(true)}
  if(!g.dialog)this.paused=false
  this.coast.frame(g.t,dt,now,f.p,this.visual||d)
  if(this.busy()&&this.u?.ray){
   const p=g.players.get(g.id)
   if(p?.shade)p.shade.visible=false
  }
  this.hud.update(now)
 }
 scan(o,sense){
  const {g,u}=this,d=this.visual||this.d
  if(!g.active||!this.coast||g.story||g.dialog||this.sheet||!watchOpen(g.s))return
  const p=g.flight.p.toArray()
  const pin=(id,q,icon,title='',show=true,tone='')=>o.pin('watch'+id,q,icon,title,'mwPin '+tone,show)
  if(!this.busy()){
   if(!this.free()||this.near)return
   if((sense||gap(p,watchPost)<8.61)&&gap(p,watchPost)<27)pin('post',rise(watchPost,.483),'moon',sense?watchName:'',false)
   return
  }
  if(!active(d))return
  if(!inReserve(p)){
   pin('back',rise(nestPos(d.nest),.73),'moon','Вернуться к патрулю')
   return
  }
  if(d.phase==='shade'){
   const fit=screenAt(d,p,g.flight.yaw)
   for(const v of d.screens)if(!v.done){
    const spot=blend(lampPos(v.i),nestPos(d.nest),.494)
    const q=ground(spot[0],spot[2],.247)
    if(horizontal(q,p)>1.169)pin('patch'+v.i,q,'leaf',fit?.i===v.i?'Закрыть свет':'',fit?.i===v.i,'leaf')
   }
   return
  }
  if(d.phase==='hatch')return
  const stranded=d.babies.filter(v=>!v.freed&&!v.gone&&(d.phase!=='shore'||!v.afloat))
  const left=stranded.filter(v=>!v.lead&&gap(p,v.q)>2.016)
  const guide=nearest(left,p,v=>v.q)
  for(const v of stranded){
   if(v.flip)pin('flip'+v.i,rise(v.q,.254),'heart',hatchNames[v.i],true,'alarm')
   else if(v===guide&&d.phase!=='ropes')pin('baby'+v.i,rise(v.q,.243),'shell','Малыши')
   else if(this.overview)pin('baby'+v.i,rise(v.q,.223),'shell',hatchNames[v.i],false)
  }
  if(d.phase==='shore'){
   for(const c of d.crabs)if(c.prey>=0)pin('claw'+c.i,rise(c.q,.261),'wind','',false,'alarm')
   const n=nests[d.nest],r=[shoreline(n.z),.468,n.z]
   if(horizontal(p,r)>1.47)pin('ocean',r,'waves','К воде',true)
  }
  if(d.phase==='channel')pin('net',[netX,.963,Z],'anchor','Сеть')
  if(d.phase==='release')pin('reef',rise(reefExit,.669),'fish','За риф')
  if(d.phase==='free'&&!u.ray&&!riderCanBoard(p))pin('skate',[-22.433,.611,Z],'waves','К скатам')
  if(d.phase==='ropes'){
   const available=d.knots.filter(v=>!v.cut)
   const near=nearest(available,p,k=>k.handle)
   for(const k of available){
    if(k.who===u.id)continue
    const use=k.ready
    if(!k.who||use)pin('knot'+k.i,rise(use?k.q:k.handle,.414),use?'feather':'anchor',
     use?'Клюнуть':k===near?'Взять кольцо':'',use||k===near,use?'leaf':'alarm')
   }
  }
 }
}
