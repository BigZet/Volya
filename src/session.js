import {wing} from './wing'
import {FormationClock} from './formationClock'
import {remember,samplePath} from './remote'
import {homing} from './homing'
import {rescue} from './rescue'
import {reserve} from './reserve'
import {temple} from './temple'
import {field} from './field'
import {north} from './north'
import {journey} from './journey'
import {grounding} from './grounding'
import {bazaar} from './bazaar'
import {fresnel} from './fresnel'
import {wind} from './wind'
import {lockwork} from './lockwork'
import {postal} from './postal'
import {quay} from './quay'
import {alley} from './alley'
import {rides} from './rides'
import {atlas} from './atlas'
import {darkroom} from './darkroom'
import {pitch} from './pitch'
import {cargo} from './cargo'
import {freeShoulder,dockman} from './berth'
import {shipmate,captainCloseup} from './captain'
import {testConsole} from './testConsole'
import {party} from './party'
import {raid} from './raid'
import {dive} from './dive'
import {rookery} from './rookery'
import {escape} from './escape'
import {statsMessage,updateMeters} from './profile'
import {newProfile} from './progression'
import {paintBird} from './pigment'
import {climbTarget} from './climbing'
import {rollBody,restoreRoot} from './stunts'
import {ceilingTarget,hanging} from './ceiling'
import {ballet} from './ballet'
import {ruby} from './ruby'
import {roost} from './roost'
import {museum} from './museum'
import {pocket} from './pocket'
import {reel} from './reel'
import {findRail,tryPerch} from './landing'
import * as T from 'three'
import {wear} from './attire'
import {hats,livery} from './collection'
import {Fitting} from './wardrobe'
import {World} from './world'
import {Bird,firstPerson} from './birds'
import {prepareBirds} from './rig'
import {V,group,ao,dispose,PI,mix} from './geo'
import {startPositions,sites,available,hint,pairIds,pairWin,zoneNames,beadNames,birds,clamp,dist,partIds,rings,vortex,isCage} from './shared'
import {attend} from './attention'
import {duetCue,duetStep} from './duet'
import {unpackMotion} from './motionWire'
import {Flight,wrap,toward,heights,cast} from './flight'
import {Moment} from './moment'
import {Effects} from './particles'
import {WindSight} from './windSight'
import {Overlay} from './overlay'
import {panel,response,refresh,followJournal} from './dialogs'
import {$,prefs,toast,showBox,hideBox,earn,get,set,persist,safe} from './ui'
import {quietFlight,ambient,sfx,sample,azimuth} from './sound'

import {trapeze} from './trapeze'
import {ceilingGame} from './ceilingGame'
import {toys} from './toys'
import {regatta} from './regatta'
import {tow} from './tow'
import {wash} from './wash'
import {Optic} from './optic'
const gestures=['peck','call','dance','preen','wave','heart','flap','juggle']
export class Session{
 constructor(o){
  this.o=o;this.send=o.send;this.cam=new T.PerspectiveCamera(prefs.fov,1,.013,430)
  this.canvas=$('#world')
  this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1
  this.renderer.shadowMap.type=T.PCFSoftShadowMap
  this.info=this.renderer.info
  this.optic=new Optic(this.renderer)
  this.world=null;this.flight=null;this.stats=newProfile();this.s={};this.players=new Map();this.marks=new Map()
  this.local=['127.0.0.1','localhost','[::1]'].includes(location.hostname)
  this.sharedTime=new FormationClock();this.t=0;this.lastTime=performance.now()
  this.active=false;this.dead=false;this.serial=0;this.lastSend=0;this.lastBird=-1;this.b=0;this.skin=0
  this.cool=0;this.ping=0;this.focus='';this.lastPeck=-2;this.didFly=false;this.lastSkill=0;this.lastRing=-1
  this.moments=new Set();this.keys=new Set();this.locked=false;this.blockPause=0;this.senseEnd=0;this.looked=false;this.dialog=''
  this.overlay=new Overlay(this)
  this.timers=new Set();this.signal=new AbortController()
  this.town={journal:path=>this.case.journal(path),facts:list=>this.case.facts(list),busy:()=>this.raid?.busy()||this.dive?.busy()||this.rookery?.busy()||this.wx?.busy()||this.alley?.busy()||this.quay?.busy()||this.case?.busy()||this.forest?.busy()||false}
  this.modules=[this.commands=testConsole(this),this.reel=reel(this),this.party=party(this),this.raid=raid(this),this.dive=dive(this),this.rookery=rookery(this),this.trapeze=trapeze(this),this.rafters=ceilingGame(this),this.regatta=regatta(this),this.tow=tow(this),this.wash=wash(this),this.ruby=ruby(this),this.roost=roost(this),this.museum=museum(this),this.pocket=pocket(this),this.ballet=ballet(this),this.journey=journey(this),this.field=field(this),this.temple=temple(this),this.rescue=rescue(this),this.homing=homing(this),this.forest=reserve(this),this.wx=wind(this),this.quay=quay(this),this.postal=postal(this),this.lockwork=lockwork(this),this.fresnel=fresnel(this),this.bazaar=bazaar(this),this.alley=alley(this),this.pitch=pitch(this),this.rides=rides(this),this.darkroom=darkroom(this),this.toys=toys(this),this.cargo=cargo(this),this.escape=escape(this),this.case=north(this),this.atlas=atlas(this),this.wing=wing(this)]
  this.applyPrefs();this.bind()
  this.clock=setInterval(()=>{this.send({t:'ping',n:Date.now()});if(!this.active||document.hidden)ambient(-1)},3800)
  this.frame()
 }
 hook(name,...args){
  for(let mod of this.modules){
   if(typeof mod[name]!=='function')continue
   const result=mod[name](...args)
   if(result)return result
  }
 }
 now(){return this.sharedTime?.read(performance.now())??Date.now()}
 // A portrait reverses the picture, not the direction of a peck or a landing.
 // Only the origin and direction are needed. No second render pass.
 get aimCam(){
  const f=this.flight
  if(f?.frontAngle==null)return this.cam
  const ray=this.beakView??={position:V(),getWorldDirection:out=>out.copy(this.flight.headingVector)}
  ray.position.set(f.p.x,f.p.y+f.viewHeight,f.p.z)
  return ray
 }
 later(fn,ms){
  let h=setTimeout(()=>{this.timers.delete(h);if(!this.dead)fn()},ms)
  this.timers.add(h)
 }
 applyPrefs(){
   const {renderer:r}=this
   r.shadowMap.enabled=prefs.quality>0
   const dpr=Math.min( [1,1.45,2.2][prefs.quality],Math.max(devicePixelRatio,prefs.quality===2?1.6:1),[1260,2100,3300][prefs.quality]/innerWidth)
   this.width=innerWidth;this.height=innerHeight
   r.setPixelRatio(dpr);r.setSize(this.width,this.height,false)
   this.optic.tune(prefs.quality)
   this.cam.aspect=this.width/this.height;this.cam.updateProjectionMatrix()
   if(this.world){
    this.world.quality=prefs.quality
    this.world.sunChoice=prefs.sunCycle||0
    const lit=this.world.sun
    const sw=[1024,2048,3072][prefs.quality]
    if(lit&&lit.shadow.mapSize.x!==sw){lit.shadow.mapSize.set(sw,this.world.zone?sw:sw/2);lit.shadow.map?.dispose();lit.shadow.map=null;lit.shadow.needsUpdate=true}
   }
 }
 receive(m){
  if(this.dead)return
  if(m.t==='pong')this.ping=Math.max(0,Date.now()-m.n)
  if(m.time||m.t==='frame')this.sharedTime?.receive(performance.now(),m.t==='frame'?m.at:m.time,m.t==='pong'?this.ping:null)
  if(this.hook('receive',m))return
  switch(m.t){
   case'medal':earn(m.id);break
   case'hello':
    this.id=m.id;this.code=m.code;this.b=m.bird;this.skin=m.skin;this.prize=!!m.prize
    this.stats=m.stats||newProfile();updateMeters(this)
    this.hat=m.hat||0;this.art=livery(m.art);this.hats=m.hats||[0,1,2,3]
    set('hat',this.hat);set('tickets',m.tickets||[])
    this.load(m.s,m.p,m.rot);break
   case'profile':statsMessage(this,m);if(this.dialog==='profile'&&(m.gain||this.waitStat)){this.waitStat=false;refresh(this)}break
   case'saved':toast(m.ok?'Путешествие сохранено · '+this.code:'Не удалось записать прогресс.','save');break
   case'hats':
    this.hats=m.hats;set('tickets',m.tickets)
    for(const i of m.earned)toast('Новая шляпа • '+hats[i][0]+'   ·   B','swatch-book',5700)
    if(this.dialog==='wardrobe')refresh(this)
    break
   case'zone':
    if(!m.testJump&&m.s.zone===1&&this.s.zone===0)earn({'Балкон':'balcony','Сумка курьера':'bag','Вентиляция':'vent'}[m.s.route]||'balcony')
    this.load(m.s,m.p,m.rot||[0,.027]);break
   case'info':this.population(m.players);break
   case'frame':
    if(m.zone===this.s.zone)for(let [id,x,y,z,yaw,pitch,flags,channels,stamp] of m.people){
     let p=this.players.get(id)
     if(!p||id===this.id)continue
     p.goal.set(x,y,z);p.turn=yaw;p.tilt=pitch;p.flags=flags
     p.motion=unpackMotion(p.motion,channels)
     remember(p,m.at,stamp,performance.now(),m.zone)
    }
    break
   case'pong':break
   case'msg':toast(m.text,m.icon);break
   case'state':this.change(m.s);break
   case'chat':
    this.overlay.chat(m.name,m.text)
    break
   case'act':this.animate(m);break
   case'modal':if(this.active)this.show(m.id);break
   case'prize':
    this.prize=true;earn('unlock');this.show('unlocked')
    break
  }
 }
 clearWorld(){
   this.hook('clear')
   this.leaveFitting()
   for(let m of this.moments)m.end()
   this.moments.clear()
   if(!this.world)return
   this.anemometer?.mesh.geometry.dispose()
  this.anemometer?.mesh.material.dispose()
  this.anemometer=null
  this.effects?.destroy()
   for(let p of this.players.values()){p.actor?.dispose();p.actor=null;if(p.shade)dispose(p.shade);p.shade=null}
   if(this.bill){dispose(this.bill);this.bill=null}
   this.cam.removeFromParent()
   this.world.dispose();this.world=null
 }
 async load(s,p,rot){
  const token=++this.serial
  const current=()=>this.dead||token!==this.serial
  this.active=false;this.release();this.dialog='';hideBox()
  this.s=s;this.cool=0;this.track=null;this.trackName=''
  this.keys.clear();this.marks.clear();this.sense=false;this.senseEnd=0;this.combo=[];this.focus=''
  this.nextHawk=0;this.lastRing=-1
  this.o.loading(['Готовим побег','Вылетаем в город','Подлетаем к лесу'][s.zone],['Распускаем перья…','Поднимайтесь на тёплых потоках воздуха','Солнце, вода и целое небо'][s.zone],s,this.world?.zone)
  this.clearWorld()
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  if(current())return
  try{
   await prepareBirds();if(current())return
   this.o.phase?.('Готовим место посадки',['Пробел  ·  Взмах крыльями','М  ·  Карта города','Z  ·  Посадка на ветку'][s.zone],.095)
   const world=this.world=new World(s.zone,this.s)
   this.portraitAt=null;this.overlay.root.classList.remove('postcardPose')
   if(s.zone===1){world.captain=shipmate(world);world.ready=Promise.all(world.pending)}
   world.scene.add(this.cam);this.hook('load',world)
   world.ready=Promise.all(world.pending)
   this.applyPrefs()
   this.effects=new Effects(world.scene)
   this.anemometer=new WindSight(this.effects.g,s.zone)
   this.rail=null;this.nextSeatHint=0
   this.flight=new Flight(world,this.s,p,this.b,rot,(key,v)=>this.motion(key,v))
   for(let pl of this.players.values())this.spawn(pl)
   this.overlay.onZone()
   this.o.phase?.('Расправляем крылья','V  ·  Вид из глаз, сзади и спереди',.375)
   await world.ready
   if(current())return
   this.o.phase?.('Собираем стаю','J  ·  Дневник и задания',.497)
   this.flight.camera(this.cam,.07,prefs)
   await world.prepare(this.renderer,this.cam,this.optic.rt,x=>{if(!current())this.o.progress?.(.53+.342*x)})
   if(current())return
   this.o.phase?.('Ещё мгновение','B  ·  Выбор птицы, шляпы и очков',.917)
   this.active=true;this.lastTime=performance.now()
   this.overlay.onZone()
   this.flight.camera(this.cam,.034,prefs)
   this.updateActors(.025)
   world.update(this.t,.016,this.s,this.flight.p,this.now())
   this.overlay.scan(.015)
   const actor=this.players.get(this.id)?.actor
   if(actor&&!this.flight.subject){
      // Prime the skin, feather blends, and shadow programs behind the
      // curtain. The camera toggle should never wait for the first skin draw.
      const player=this.flight.p,preview=this.cam.clone(false)
      preview.position.copy(player);preview.position.y+=.22;preview.position.z+=.68
      preview.lookAt(player.x,player.y+.16,player.z)
      preview.updateMatrixWorld()
      const r=this.renderer
      actor.obj.visible=true
      if(this.optic.enabled)r.setRenderTarget(this.optic.rt)
      try{r.setScissor(0,0,4,4);r.setScissorTest(true);r.render(world.scene,preview)}
      finally{r.setRenderTarget(null);r.setScissorTest(false);actor.obj.visible=false}
   }
   this.optic.draw(world.scene,this.cam)
   if(current())return
   this.lastTime=performance.now()
   this.o.done();this.network();this.hook('ready')
   if(this.restoreLock){this.restoreLock=false;if(!document.hidden&&document.hasFocus())this.lock()}
   if(this.s.finished&&s.zone===2&&!this.shownFinal){this.shownFinal=true;this.show('win')}
  }catch(error){
   if(current())return
   console.error(error);this.o.reset();toast('Не удалось загрузить сцену. Обновите страницу и проверьте настройки графики.','triangle-alert',6800)
  }
 }
 population(data){
  let online=new Set(data.map(p=>p.id))
  for(let [id,p] of this.players)if(!online.has(id)){
   p.actor?.dispose();if(p.shade)dispose(p.shade);this.players.delete(id);this.marks.delete(id)
  }
  for(let item of data){
   let p=this.players.get(item.id)
   if(!p){p={...item,goal:V(...item.p),turn:0,tilt:0,flags:0,lean:0,pitch:0};this.players.set(item.id,p)}
   const different=item.bird!==p.bird||item.skin!==p.skin
   Object.assign(p,item)
   if(!this.active||different)p.goal.fromArray(item.p)
   if(item.id===this.id){
    this.b=item.bird;this.skin=item.skin;this.hat=item.hat||0;this.art=livery(item.art);set('hat',this.hat);set('art',this.art);this.cool=item.cool||0
    if(this.flight)this.flight.b=this.b
    if(different){set('bird',item.bird);set('skin',item.skin)}
   }
   if(this.world&&(different||!p.actor))this.spawn(p)
   else if(p.actor){wear(p.actor,p.hat||0);paintBird(p.actor,p.art)}
  }
  this.overlay.paint()
  if(['invite','pause'].includes(this.dialog))refresh(this)
 }
 spawn(p){
  p.actor?.dispose();if(p.shade)dispose(p.shade)
  const world=this.world
  const actor=p.actor=new Bird(world.scene,p.bird,p.skin)
  wear(actor,p.hat||0);paintBird(actor,p.art)
  actor.obj.position.copy(p.goal);p.path=null
  p.shade=grounding(world.scene,actor,heights[p.bird])
  if(p.id===this.id){
   if(this.bill)dispose(this.bill)
   this.actor=world.self=actor
   this.bill=world.bill=firstPerson(this.cam,p.bird,p.skin)
   this.bill.rotation.y=0
   actor.obj.position.copy(this.flight.p)
   this.lastBird=this.b
  }
 }
 change(s){
  const prev=this.s
  if(s.zone!==prev.zone)return
  this.s=s
  this.hook('state',prev)
  if(!this.world||!this.flight)return
  followJournal(this)
  if(s.window!==prev.window){
   this.flight.attach(s)
   if(s.window&&!this.story&&!s.depart&&this.flight.p.distanceTo(V(...sites.window.pos))<1.49){
    this.flight.settle([.423+(this.b-.5)*.021,.825,-4.126],0)
   }
  }
  if(s.skylight!==prev.skylight)this.flight.attach(s)
  if(s.open!==prev.open){
   this.flight.attach(s);sfx('open')
   if(!s.solved&&s.by&&s.by!=='voice')earn('duo')
   if(this.dialog==='lock'||this.dialog==='toy')this.dismiss()
  }
  if(!prev.solved&&s.solved){
   sfx('catch');if(this.dialog==='lock')this.dismiss()
  }
  if(s.power!==prev.power||s.vent!==prev.vent||s.window!==prev.window){
   sfx('power');if(this.dialog==='panel')this.dismiss()
  }
  if(s.delivery&&!prev.delivery){
   sfx('catch');if(this.dialog==='delivery')this.dismiss()
   this.later(()=>{if(this.s.zone===0){toast('Курьер пришёл! Сумка у входной двери.','shopping-bag');sfx('bell',0)}},Math.max(1,s.delivery-this.now()))
  }
  if(s.pairs.length>prev.pairs.length){
   earn('pair')
   if(s.pairs.includes(1))earn('nest')
   if(s.pairs.includes(2))earn('date')
  }
  if(s.plumes.length===3)earn('plumes')
  if(s.fruits.length===3)earn('fruit')
  if(this.dialog.startsWith('vane')&&s.vanes[+this.dialog.at(-1)]){this.dismiss();sfx('catch')}
  if(this.dialog==='bench'&&s.parts.length===3)this.show('assembly')
  else if(['lock','panel','journal','bench'].includes(this.dialog)||this.dialog.startsWith('vane'))refresh(this)
  if(!prev.finished&&s.finished){
   earn('finish');this.shownFinal=true;sfx('catch')
   this.later(()=>{if(this.s.finished)this.show('win')},690)
  }
 }
 network(){
  if(this.active&&this.flight){
   const packet=this.flight.packet()
   packet.phaseAt=Math.round(this.t*1000)
   this.send(packet);this.lastSend=performance.now()
  }
 }
 link(){return location.origin+location.pathname+'?room='+this.code}
 async copy(text){
  try{await navigator.clipboard.writeText(text);toast('Скопировано','check-check')}
  catch{
   let field=$('#addr'),old=field?.value
   if(field){field.value=text;field.select()}
   let ok=false;try{ok=!!field&&document.execCommand('copy')}catch{}
   if(ok&&field)field.value=old
   toast(ok?'Скопировано':'Скопируйте выделенный текст вручную.','copy')
  }
 }
 leaveFitting(){if(this.fitting){this.fitting.dispose();this.fitting=null}}
 show(id){
  if(!this.active)return
  if(this.dialog==='replay'&&id!=='replay')this.reel.dismiss('replay')
  if(this.story)this.story.end()
  if(!this.dialog){
    this.restoreLock=this.locked;this.originMenu=false
  }
  if(id==='pause')this.originMenu=true
  this.release();this.keys.clear();this.sense=false;this.swipe=null;this.drag=0;this.touchX=this.touchF=0
  if(id!=='wardrobe')this.leaveFitting()
  this.dialog=id;this.flash=false
  if(id==='wardrobe'){this.pick=this.b;this.skinPick=this.skin;this.hatPick=this.hat||0;this.artPick=livery(this.art);this.dyeZone=0;this.styleTab=0;this.fitting??=new Fitting(this)}
  if(id==='journal'&&this.logPage==null)this.logPage=0
  if(id==='assembly')this.combo=[]
  panel(this,id)
 }
 dismiss(resume=true){
  this.hook('dismiss',this.dialog)
  this.leaveFitting()
  let relock=this.restoreLock
  this.dialog='';this.originMenu=false;this.restoreLock=false;hideBox();this.keys.clear()
  if(resume&&relock&&this.active)this.lock()
  else this.canvas.focus({preventScroll:true})
 }
 click(id,e){
  if(!id)return
  if(id==='skip')return this.story?.end()
  if(this.active&&!this.story&&!this.hook('click',id,e))response(this,id)
 }
 use(id=this.focus,v){
  if(!id||!available(id,this.s))return
  this.network();this.send({t:'use',id,v})
 }
 skill(){
  if(!this.active)return
  if(this.cool>this.now()){toast('Пока восстанавливается…','timer',1050);return}
  let id=this.focus
  let target=[['window'],['weight'],[],['phone'],['vent'],['vent','lock','latch','window','panel']][this.b].find(k=>available(k,this.s)&&this.flight.p.distanceTo(V(...sites[k].pos))<sites[k].reach+.195)
  this.network();this.send({t:'skill',id:target||id})
 }
 act(a){
  if(!this.active)return
  let q={t:'action',a}
  if(a==='hug'||a==='share'){
   let near=Infinity
   for(let p of this.players.values())if(p.id!==this.id&&p.actor){
    let d=p.actor.obj.position.distanceTo(this.flight.p)
    if(d<near){near=d;q.id=p.id}
   }
   if(!q.id){toast('В комнате пока нет второй птицы.','users');return}
  }
  if(a==='mark'){
   let f=this.flight,cam=this.aimCam,v=cam.getWorldDirection(V()),o=cam.position
   let d=cast(f.boxes,f.limits,o,v,this.s.zone?24:4.5)
   q.pos=this.focus?(this.s.freight?.[this.focus]?.pos??sites[this.focus].pos):o.clone().addScaledVector(v,d).toArray()
  }
  this.network();this.send(q)
 }
 peck(){
  if(!this.flight||this.t-this.lastPeck<.245)return
  if(this.hook('peck'))return
  this.lastPeck=this.t;this.act('peck')
  if(available('lock',this.s)){
   const cam=this.aimCam,eye=cam.position,v=cam.getWorldDirection(V())
   const d=(2.48-eye.z)/v.z
   const pt=eye.clone().addScaledVector(v,d)
   if(d>.001&&Math.abs(pt.y-1.76)<.118&&Math.abs(pt.x)<.274&&this.flight.p.distanceTo(V(...sites.lock.pos))<1.38){
    this.use('lock',clamp(Math.round(pt.x/.181)+1,0,2));return
   }
  }
  if(['switch','seed','food','water','bath','ball','pot','remote','radio','latch','weight','handle','twig0','twig1','twig2',...partIds].includes(this.focus))this.use()
 }
 motion(kind,index){
  if(kind==='exit'){this.network();this.send({t:'launch'});return}
  if(kind==='ring'){
   if(this.lastRing===index&&this.t-this.ringTime<.41)return
   this.lastRing=index;this.ringTime=this.t;this.network();this.send({t:'ring',i:index});return
  }
  if(kind==='stunt'){
   sample('wings',1.22,index===2?.674:.934,.227,.624)
   return
  }
  if(kind==='ceiling'){
   this.rail=null;this.network();sfx('tramRail',0,.246)
   this.overlay.label('Вниз головой! WASD — перебрать лапами, X — спрыгнуть.',2.73)
   return
  }
  if(kind==='hop'){sfx('step',0,.33);return}
  if(kind==='grip'||kind==='hook'){
   sfx(kind==='grip'&&index==='bars'?'tramRail':'step',0,kind==='grip'?.257:.163)
   return
  }
  if(kind==='cling'){
   this.rail=null;this.network()
   if(!this.clingIntro){this.clingIntro=true;this.overlay.label('Зацепились! W и S — вверх и вниз, A и D — вбок. Пробел — оттолкнуться.',4.39)}
   return
  }
  if(kind==='seat'){
   if(index===freeShoulder){
    const f=this.flight
    f.heading=f.yaw=PI*.5;f.pitch=.057;f.drive.look=0
    this.portraitAt=this.t
    this.rail=null;this.network()
    sfx('catch');this.effects?.burst(f.p,'sun',1,12,1.18)
    return
   }
   this.rail=null;this.network()
   if(!this.seatIntro){this.seatIntro=true;this.overlay.label('A и D — шаги по опоре. Пробел — взлететь.',3.5)}
   return
  }
  if(kind==='tired'){this.overlay.label('Пора передохнуть. Планируйте к опоре или перекусите на I.',3);return}
  if(kind==='jump'){this.didFly=true;return}
  if(kind==='bump'){
   sample('foley',.266+.86*index,.83+.17*this.b,.041,.218)
   const f=this.flight
   if(index>.385)this.effects.burst(f.p,'puff',this.b,Math.round(index*5),this.s.zone?.9:.51)
   if(this.actor&&index>.55)this.actor.move('startle',this.t,.19)
   return
  }
  if(kind==='beat'||kind==='land')return
  if(kind==='ski'){
   sfx('water',0,.49)
   this.overlay.label('По воде! A и D поворачивают, пробел подбрасывает вверх.',2.9)
   return
  }
  if(kind==='skiOff'){
   if(index>=5)this.overlay.label('Скольжение по воде · '+Math.floor(index)+' м')
   return
  }
  if(kind==='water'){
   this.effects.burst(this.flight.p,'puff',4,17,3.4)
   this.flight.energy=Math.min(1,this.flight.energy+.084)
  }
  sfx(kind)
 }
 animate(m){
   if(!this.active)return
   this.world.act(m)
   const {a,id,target,data}=m,me=id===this.id,f=this.flight,p=this.players.get(id)
   if(!p?.actor)return
   const local=p.actor.obj.position,pan=me?0:azimuth(this,local),dist=local.distanceTo(f.p),volume=me?1:clamp((this.s.zone?6:2)/(1+dist),.06,.85)
   const point=sites[target]?.pos
   const spawn=(kind,count)=>this.effects.burst(local,kind,p.bird,count,this.s.zone?1.8:1)
   const begin=key=>p.actor.move(key,this.t)
   if(gestures.includes(a))begin(a)
   duetCue(this,m)
   switch(a){
    case'peck':sfx('peck',p.bird,volume,pan);break
    case'call':sfx('call',p.bird,volume,pan);spawn('note',3);if(!me)this.overlay.label(p.name+' зовёт стаю');break
    case'preen':spawn('puff',4);break
    case'dance':spawn('note',7);break
    case'flap':case'wave':sfx('jump',0,volume,pan);break
    case'heart':spawn('heart',7);break
    case'wrong':sfx('fail');break
    case'bell':sfx('bell',data);this.overlay.label(beadNames[data],.82);break
    case'tick':sfx('peck',0,.39);break
    case'cat':
     begin('startle')
     sfx('cat',0,volume,pan)
     if(me){this.overlay.flash();f.fly=true;f.v.set(-2.4,1.72,2.64)}
     break
    case'eat':
      begin('peck');spawn('sun',5);sfx('peck',0,volume,pan)
      if(me){f.energy=1;f.slip=6;this.overlay.label(['water','bath','spring','fountain'].includes(target)?'Освежились. Силы восстановлены.':'Силы восстановлены')}
      break
    case'mark':this.marks.set(id,{pos:data,name:p.name,until:this.t+12});sfx('bell',2,.33);break
    case'drum':sfx('bell',(Math.floor(this.t*3)%3),volume,pan);begin('peck');spawn('note',4);break
    case'ring':sfx('catch',0,.86);spawn('sun',14);if(me)f.energy=1;break
    case'change':spawn('sun',17);sfx('power',0,volume,pan);break
    case'pair':{
      this.moments.add(new Moment(this,m))
      if(me||data===this.id)f.energy=1
      sfx('catch',0,volume,pan)
      break
    }
    case'hug':case'share':{
      let q=this.players.get(target)
      begin(a==='share'?'peck':'heart')
      q?.actor?.move(a==='share'?'peck':'heart',this.t)
      if(q?.actor)this.effects.burst(q.actor.obj.position,'heart',p.bird,6)
      spawn(a==='share'?'sun':'heart',8);sfx('catch',0,volume,pan)
      if(me||target===this.id){f.energy=1;this.overlay.label(a==='share'?'Угощение для друга':'Вместе теплее')}
      break
    }
    case'use':
      if(target==='post'||target==='toy')break
      begin('peck');sfx('peck',0,.44*volume)
      if(partIds.includes(target)||/^(twig|fruit|plume)/.test(target)){sfx('catch',0,volume,pan);spawn('sun',6)}
      break
    case'skill':{
      const mode=data.mode
      if(me)this.cool=data.cool
      begin(['shout','repeat','scan'].includes(mode)?'call':'flap')
      if(['shout','repeat'].includes(mode))sfx('call',p.bird,volume,pan)
      else sfx('power',0,volume,pan)
      spawn(p.bird===2?'heart':'sun',11)
      if(!me)break
      if(mode==='repeat'){
       this.show('toy');response(this,'listen')
      }else if(mode==='scan'){this.senseEnd=this.t+9;this.overlay.label('Подражание · слышны сигналы предметов')}
      else if(mode==='warp'){
        const q=this.players.get(target)
        if(q){f.reset(q.goal.toArray());f.yaw=q.turn;f.pitch=q.tilt;this.network();this.overlay.label('Вы рядом с '+q.name)}
      }else f.skill(mode)
      break
    }
   }
 }

 clearLook(){
  this.mouseFrame=null
  this.lookSince=performance.now()
  this.swipe=null;this.drag=null
  if(this.flight)this.flight.freeAim=false
 }
 release(){
   this.blockPause=performance.now()+330
   if(document.pointerLockElement===this.canvas)document.exitPointerLock()
   this.locked=false
   this.clearLook()
 }
 lock(){
   if(!this.active||this.dialog||this.locked||window.matchMedia('(pointer: coarse)').matches)return
   if(this.canvas.requestPointerLock){
    try{
     const ask=this.canvas.requestPointerLock()
     ask?.catch(()=>this.noMouse())
    }catch{this.noMouse()}
   }
 }
 noMouse(){
  this.lockDenied=true
  if(!this.explained){this.explained=true;toast('Для обзора удерживайте правую кнопку мыши или используйте стрелки.','mouse',4900)}
 }
 bind(){
  const canvas=this.canvas
  const listen=(e,n,f,o={})=>e?.addEventListener(n,f,{...o,signal:this.signal.signal})
  listen(window,'resize',()=>{this.clearLook();this.applyPrefs()})
  listen(document,'visibilitychange',()=>this.clearLook())
  listen(document,'pointerlockchange',()=>{
   const was=this.locked;this.locked=document.pointerLockElement===this.canvas
   this.clearLook()
   if(this.locked){this.looked=true;this.lockDenied=false;if(this.dialog||!this.active)this.release()}
   if(!this.locked&&was&&!this.dialog&&this.active&&performance.now()>this.blockPause)this.show('pause')
  })
  listen(document,'pointerlockerror',()=>this.noMouse())
  listen(canvas,'contextmenu',e=>e.preventDefault())
  listen(canvas,'pointerdown',e=>{
   if(!this.active||this.dialog||this.story)return
   if(this.hook('pointer',e,true))return
   if(e.button===2&&this.locked&&prefs.cam){this.flight.freeAim=true;return}
   if(e.pointerType==='touch'||e.button===2){
    this.swipe=[e.clientX,e.clientY,e.pointerId];this.drag=e.pointerId;this.looked=true
    if(!this.locked)try{canvas.setPointerCapture(e.pointerId)}catch{}
   }else if(e.button===0){
    if(!this.locked&&this.canvas.requestPointerLock&&!this.lockDenied)this.lock()
    else this.peck()
   }
  })
  listen(canvas,'wheel',e=>{
    if(!this.active||this.dialog||this.story)return
    if(this.hook('wheel',e)||!prefs.cam)return
    e.preventDefault()
    prefs.zoom=clamp((prefs.zoom||100)+Math.sign(e.deltaY)*9,58,185);persist()
  },{passive:false})
  const release=e=>{if(this.hook('pointer',e,false))return;if(e.button===2&&this.flight)this.flight.freeAim=false;if(e.pointerId===this.drag){this.swipe=null;this.drag=null}}
  listen(canvas,'pointerup',release);listen(canvas,'pointercancel',release)
  listen(document,'mousemove',e=>{
   if(this.locked&&this.active&&!this.dialog)this.moveLook(e.movementX,e.movementY,1,e.timeStamp)
  })
  listen(canvas,'pointermove',e=>{
    if(!this.locked&&this.active&&!this.dialog&&this.swipe&&e.pointerId===this.drag){
     this.moveLook(e.clientX-this.swipe[0],e.clientY-this.swipe[1],e.pointerType==='touch'?1.74:1,e.timeStamp)
     this.swipe=[e.clientX,e.clientY,e.pointerId]
    }
  })
  listen(window,'keydown',e=>this.key(e,true));listen(window,'keyup',e=>this.key(e,false))
  listen(window,'blur',()=>{this.clearLook();this.keys.clear();this.sense=false;this.touchF=this.touchX=0})
  listen(document,'submit',e=>{
    e.preventDefault()
    if(e.target.id==='chat-form')this.click('chat-send')
    else if(e.target.id==='phone-order')this.click('purchase')
  })
  const joy=$('#joy')
  if(joy){
   const set=e=>{
    const r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
    let k=Math.max(1,Math.hypot(x,y)/37)
    this.touchX=x/(37*k);this.touchF=-y/(37*k)
    joy.firstChild.style.transform='translate('+x/k+'px,'+y/k+'px)'
   }
   listen(joy,'pointerdown',e=>{joy.setPointerCapture(e.pointerId);set(e)})
   listen(joy,'pointermove',e=>{if(joy.hasPointerCapture(e.pointerId))set(e)})
   listen(joy,'lostpointercapture',()=>{this.touchF=this.touchX=0;joy.firstChild.style.transform=''})
   for(const el of document.querySelectorAll('[data-fly]')){
    let code=el.dataset.fly==='up'?'Space':'KeyX'
    listen(el,'pointerdown',e=>{el.setPointerCapture(e.pointerId);this.keys.add(code);if(code==='Space')this.flight?.flap()})
    listen(el,'lostpointercapture',()=>this.keys.delete(code))
   }
  }
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();this.active=false;this.o.loading('Возвращаем картинку','Связь с графическим процессором прервалась.')})
  listen(canvas,'webglcontextrestored',()=>{if(this.flight)this.load(this.s,this.flight.p.toArray(),[this.flight.yaw,this.flight.pitch])})
 }
 moveLook(x,y,factor=1,stamp=performance.now()){
  if(this.story||!this.flight||!Number.isFinite(x)||!Number.isFinite(y)||!(x||y))return
  // A cursor recenter can report half the desktop as one relative motion.
  // Discard that sample, not the genuine small deltas on either side.
  const k=(.00048+prefs.look*.000041)*factor
  const size=Math.hypot(x,y)
  if(!Number.isFinite(k)||size>400||size*k>1.05)return
  if(stamp>1e12)stamp-=performance.timeOrigin
  if(stamp<this.lookSince||performance.now()-stamp>90)return
  const orbit=!!this.flight.freeAim
  let m=this.mouseFrame
  if(!m||m.orbit!==orbit||m.k!==k||stamp-m.first>90){
    m=this.mouseFrame={x:0,y:0,k,first:stamp,orbit}
  }
  m.x+=x;m.y+=y
 }
 applyLook(now,elapsed){
  const m=this.mouseFrame
  this.mouseFrame=null
  // A stalled renderer may receive many queued events before one draw.
  // Never replay the backlog or carry a rejected turn into later frames.
  const stalled=elapsed>.095
  if(stalled)this.lookSince=Math.max(this.lookSince||0,now-32)
  if(!m||m.first<this.lookSince||now-m.first>90||m.orbit!==!!this.flight.freeAim)return
  const {x,y,k}=m
  if(Math.hypot(x,y)*k>(stalled?.55:1.3))return
  if(this.portraitAt&&this.t-this.portraitAt>1.34&&Math.abs(x)+Math.abs(y)>2)this.portraitAt=null
  if(this.hook('moveLook',x,y))return
  this.flight.look(x*k,y*k)
 }
 key(e,down){
   if(!this.active)return
   const key=e.code,k=this.keys
   if(this.hook('key',e,down)){if(!down)k.delete(key);return}
   if(!down){k.delete(key);if(key==='Tab')this.sense=false;return}
   if(e.metaKey||e.altKey||e.ctrlKey&&!key.startsWith('Control'))return
   if(this.story){
    e.preventDefault()
    if(!e.repeat&&(['KeyE','Space','Enter','Escape'].includes(key)||(['KeyW','KeyA','KeyS','KeyD','KeyX'].includes(key)&&this.story.time>.84)))this.story.end()
    return
   }
   if(this.dialog){
    if(key==='Escape'){e.preventDefault();this.click('close');return}
    if(this.dialog==='chat'||this.dialog==='delivery')return
    if(key==='KeyB'&&this.dialog==='wardrobe'){e.preventDefault();this.dismiss();return}
    if(key==='KeyN'&&this.dialog==='cameraRoll'){e.preventDefault();this.dismiss();return}
    if(key==='KeyI'&&this.dialog==='profile'||key==='KeyJ'&&this.dialog==='journal'||key==='KeyG'&&this.dialog==='emote'){e.preventDefault();this.dismiss();return}
    if(this.dialog==='lock'&&!e.repeat&&/^Digit[123]$/.test(key)){e.preventDefault();this.click('chime'+(+key.at(-1)-1))}
    if(this.dialog==='toy'&&(key==='Enter'||key==='KeyE')){e.preventDefault();this.dismiss()}
    return
   }
   if(key==='Escape'){if(!e.repeat)this.show('pause');return}
   if(['Tab','Space','ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Enter','KeyJ','KeyG'].includes(key))e.preventDefault()
   k.add(key)
   if(e.repeat)return
   switch(key){
    case'KeyX':
     if(!this.mount&&!this.party?.busy()&&!this.town.busy()&&!this.rides?.busy()&&!this.roost?.resting()&&!this.trapeze?.riding?.())this.flight.hop()
     break
    case'Space':this.flight.flap();this.didFly=true;break
    case'Tab':this.sense=true;break
    case'KeyL':this.show('party');break
    case'KeyB':this.show('wardrobe');break
    case'KeyV':this.click('view');break
    case'KeyF':this.act('call');break
    case'KeyJ':this.show('journal');break
    case'KeyI':this.show('profile');break
    case'KeyG':this.show('emote');break
    case'KeyR':this.act('mark');break
    case'KeyQ':this.skill();break
    case'KeyZ':if(this.s.depart)this.send({t:'stay'});else if(!tryPerch(this)&&this.rail)this.overlay.label('Здесь тесно, подлетите с другой стороны.');break
    case'KeyE':{
     this.overlay.scan()
     if(this.focus)this.click(this.overlay.key.dataset.do||'use')
     else{this.senseEnd=this.t+2.3;this.overlay.label('Подлетите поближе и посмотрите на предмет.')}
     break
    }
    case'KeyC':this.act('preen');break
    case'KeyP':this.peck();break
    case'KeyH':this.overlay.root.classList.toggle('hiddenUI');break
    case'Enter':case'KeyT':this.show('chat');break
   }
 }
 controls(dt,now=performance.now(),elapsed=dt){
  this.applyLook(now,elapsed)
  const held=(key)=>Number(this.keys.has(key))
  const dx=held('ArrowRight')-held('ArrowLeft'),dy=held('ArrowDown')-held('ArrowUp')
  if(dx||dy){this.flight.look(dx*dt*1.99,dy*dt*1.53);this.looked=true}
  return {
    forward:held('KeyW')-held('KeyS')+(this.touchF||0),right:held('KeyD')-held('KeyA')+(this.touchX||0),
    up:held('Space'),perch:held('KeyZ'),assist:prefs.flaps,down:Math.max(held('KeyX'),held('ControlLeft'),held('ControlRight')),run:held('ShiftLeft')||held('ShiftRight')
  }
 }
 updateActors(dt){
  duetStep(this)
  const f=this.flight
  for(const p of this.players.values()){
    let a=p.actor;if(!a)continue
    let obj=a.obj,me=p.id===this.id
    attend(this,p)
    if(me){
     obj.visible=f.subject;obj.position.copy(f.p);obj.rotation.y=f.heading
     f.drive.perch=!!(f.seat&&!f.seat.cling||f.perched&&!f.perched.id)
     a.update(this.t,dt,f.fly,f.walk,f.fast,f.pitch+f.orbitPitch,f.lean,f.glide,f.land,this.story?null:f.drive)
     this.bill.visible=!obj.visible
     if(this.bill.userData.animate)this.bill.userData.animate(f,this.t,this.t-this.lastPeck,prefs.sway,a)
     else {
     let t=this.t-this.lastPeck,hit=t<=.33?Math.sin(t/.33*PI):0
     const th=Math.tan(this.cam.fov*PI/360),fl=f.fly
     let bounce=(prefs.sway?.0018:0)*Math.sin(this.t*(fl?21:4))
     this.bill.rotation.x=(this.b===5?-.15:.258)+hit*.295+f.pitch*.035
     this.bill.position.set(-f.lean*.012,-.249*th-(this.b===5?.001:.017)+bounce+hit*.011,-.191+hit*.021)
     this.bill.scale.setScalar(.75)
     }
    }else{
     restoreRoot(obj)
     if(!samplePath(obj.position,p,performance.now())){
      if(obj.position.distanceToSquared(p.goal)>(this.s.zone?90:8))obj.position.copy(p.goal)
      obj.position.lerp(p.goal,1-Math.exp(-17*dt))
     }
     const d=p.onScreen||p.motion,bits=p.onScreen?.flags??p.flags
     const facing=p.onScreen?.turn??p.turn
     obj.rotation.y=p.onScreen?facing:toward(obj.rotation.y,facing,19,dt)
     p.lean=T.MathUtils.damp(p.lean,clamp(-wrap(facing-obj.rotation.y),-.59,.59),9,dt)
     p.pitch=T.MathUtils.damp(p.pitch,p.onScreen?.tilt??p.tilt,18,dt)
     if(d)d.perch=!!(bits&32)&&!d.rooftop&&!(d.climb>.3)
     const ride=this.rides?.pose?.(p,obj)
     a.update(this.t,dt,ride?.fly??!!(bits&1),ride?.walk??!!(bits&2),ride?.fast??!!(bits&4),p.pitch,d?.bank??p.lean,d?.gliding??(bits&8?1:0),d?.landing??(bits&16?.76:0),d)
     let center=obj.position.clone();center.y+=heights[p.bird]*.5
     obj.visible=this.cam.position.distanceTo(center)>.138
    }
    const drive=me?f.drive:(p.onScreen||p.motion),invert=drive?.invert||0
    rollBody(obj,invert>0?Math.PI*invert:drive?.twist,invert>0?(heights[p.bird]+.053)/.99:heights[p.bird])
    a.hat?.userData.tick?.(dt,me?f.fly:!!(p.flags&1),me?f.walk:!!(p.flags&2))
    if(me){
     if(f.seat||f.perched&&!this.mount||f.fly&&this.world.waterAt?.(f.p.x,f.p.z))p.shade.visible=false
     else p.shade.place(obj.position,obj.rotation.y,this.mount?0:f.p.y-f.ground)
    }else if((p.onScreen?.flags??p.flags)&1||((p.onScreen?.flags??p.flags)&32)&&!(p.onScreen||p.motion)?.rooftop)p.shade.visible=false
    else p.shade.place(obj.position,obj.rotation.y,0)
  }
 }
 hazards(dt){
  if(this.s.zone!==1||!this.world.hawk||this.s.hawk>this.now()||this.t<this.nextHawk)return
  const f=this.flight,d=f.p.distanceTo(this.world.hawk)
  if(d<6.5*(1+.2*(this.stats.skills.guard||0))&&this.t>(this.nearWarning||0)){this.overlay.label('Ястреб рядом. Нырните ниже или отпугните его криком аратинги.',2.6);this.nearWarning=this.t+6
   const gap=this.world.hawk.clone().sub(f.p),turn=Math.atan2(-gap.x,-gap.z)-f.heading
   if(!f.fly)this.players.get(this.id)?.actor?.move('startle',this.t,Math.atan2(Math.sin(turn),Math.cos(turn)))
  }
  if(d<1.75){
   this.nextHawk=this.t+7+1.4*(this.stats.skills.guard||0);this.overlay.flash();sfx('fail')
   f.v.y=-7;f.v.x+=7;f.energy*=.4
   toast('Ястреб сбил стаю с курса. Прячьтесь у крыш.','wind')
  }
 }
 frame=()=>{
  if(this.dead)return
  this.raf=requestAnimationFrame(this.frame)
  if(!this.active||document.hidden)return
  const now=performance.now(),delta=(now-this.lastTime)*.001
  // Respect displays at 100–240 Hz. A hard 96 Hz gate alternated between
  // a skipped frame and a double step on fast panels.
  if(delta<1/258)return
  let dt=Math.min(.075,delta)
  if(this.dialog==='replay'){
   this.lastTime=now
   if(now-this.lastSend>350)this.network()
   quietFlight()
   this.reel.screen(dt)
   return
  }
  this.t+=dt;this.lastTime=now
  const f=this.flight
  for(let m of this.moments){m.pose();if(m.ended)this.moments.delete(m)}
  if(!this.dialog&&!this.story){
   f.precise=!!this.focus
   f.stats=this.stats
   const input=this.controls(dt,now,delta)
   if(!this.hook('before',dt,input)){
   if(this.players.size>1||f.draft||f.slipstream>.01)f.formation(dt,this.players,this.id,this.now())
   if(!f.ignoreSeat&&!f.dock&&!f.seat?.cling&&this.t>=this.nextSeatHint){
    this.nextSeatHint=this.t+(f.fly?.047:.121)
    const ceiling=ceilingTarget(f,this.aimCam)
    const wall=climbTarget(f,this.aimCam)
    this.rail=hanging(f)||f.bound?null:ceiling||(!f.fly||wall?.cling?.kind==='rope'||wall?.distance<.39?wall:findRail(f,this.aimCam,false,this.rail)||wall)
    if(f.fly&&this.rail&&this.keys.has('KeyZ')&&!this.s.depart&&!input.up)tryPerch(this,this.rail)
    else if(this.rail?.catchable&&input.forward<-.1&&f.brake>.17&&!input.up&&f.speed<(f.zone?4.5:1.21))tryPerch(this,this.rail)
   }else if(f.seat?.cling||f.dock||f.ignoreSeat)this.rail=null
   f.airTime=this.now()-dt*1000
   const steps=Math.ceil(dt/(1/120))
   for(let i=0;i<steps;i++)f.stepPhysics(dt/steps,input,this.s)
   f.shoulders(dt)
   if(!this.party.busy?.()&&!this.raid?.busy())this.hazards(dt)
   }
  }
  if(now-this.lastSend>=(this.players.size>1&&f.fly?30:47))this.network()
  if(this.fitting){quietFlight();this.fitting.render(dt);return}
  f.hat=this.hat
  if(this.story)this.story.camera()
  else f.camera(this.cam,dt,prefs.cam===2&&this.darkroom.active()?{...prefs,cam:1}:prefs,this.t-this.lastPeck)
  this.hook('camera',dt)
  if(this.portraitAt){
    if(!f.seat||this.t-this.portraitAt>9.2||this.dialog)this.portraitAt=null
    else captainCloseup(this)
  }
  this.overlay.root.classList.toggle('postcardPose',!!this.portraitAt)
  this.updateActors(dt)
  this.world.update(this.t,dt,this.s,f.p,this.now())
  for(let m of this.moments)m.after()
  this.effects.update(dt)
  this.anemometer?.update(this,dt,prefs.quality)
  this.hook('frame',dt)
  this.reel.record()
  this.overlay.scan(dt)
  const view=this.hook('view')
  if(view?.scene&&view.scene!==this.world.scene)this.renderer.render(view.scene,view.cam||this.cam)
  else{
   const focus=prefs.depth&&f.frontAngle!=null&&!view&&!this.story&&f.subject
   this.optic.draw(this.world.scene,view?.cam||this.cam,focus?this.actor:null,f.fly?.661:1.034)
  }
  this.hook('after',dt)
  ambient(this.s.zone,this.s.zone===0&&this.s.music,this,dt,view?.cam)
 }
 destroy(){
  if(this.dead)return
  this.dead=true
  clearInterval(this.clock);for(let h of this.timers)clearTimeout(h)
  this.signal.abort();this.release();cancelAnimationFrame(this.raf)
  this.clearWorld();this.hook('destroy');this.players.clear();this.overlay.destroy()
  this.optic.dispose();this.renderer.dispose();this.renderer.forceContextLoss()
  this.canvas.replaceWith(this.canvas.cloneNode(false))
  ambient(-1)
 }
}
