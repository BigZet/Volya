import {I,K,safe} from './ui'
import {V} from './geo'
import {sfx} from './sound'
import {keyCap} from './partyHud'
import {delta,dist,unit,sum,len,dot,lerp,clamp} from './partyTracks.js'
import {ArenaView,stamp,cd,glow} from './partyArenaView'
import {BattleArt} from './partyArenaArt'
import {timeText,gameColors,taggedName} from './partyRules.js'
import {balloonPos,balloonRadius,foodAt,magazine,targetRay,reloadTimes} from './partyArena.js'

const white='#fff2bc',green='#a5f8d1',red='#ff9b7c',blue='#9ad8ff'
const pad=(i,cap,n=3)=>'<span class="pHearts">'+Array.from({length:n},(_,k)=>'<i class="'+(k<i?'yes':'')+'">'+I(cap,17)+'</i>').join('')+'</span>'
const names=['Обычный шар','Бронированный шар','Шустрый шар']
const seconds=(t,now)=>Math.max(0,Math.ceil((t-now)/100)*.1).toFixed(1).replace('.',',')
const dirs=[0,1,2,3]

export class BattleView extends ArenaView{
 constructor(m){
  super(m)
  this.swarm=m.a.mode==='swarm'
  this.pointer=false;this.held=false;this.nextShot=0;this.nextHud=0;this.nextBlip=0
  this.borders=new Map();this.arrows=new Map()
 }
 help(){
  const base='Удерживайте ЛКМ или P для стрельбы. Ведите цель по маленькому кружку упреждения. Отпустите клавиши полёта, чтобы зависнуть. На F залп из пяти семечек. На R перезарядка. Нажмите R ещё раз в золотой зоне, и следующая семечка нанесёт двойной урон. '
  return base+(this.swarm?'На Q взмах отгоняет котов вокруг вас. У красных шаров две жизни, синие петляют. Защитите корзину вместе.':'Щит на Q отражает семечки на секунду. За каждое попадание получаете очко, за последнее сердечко ещё три. Корзинка пополняет запас семечек и лечит.')
 }
 start(){
  const {m,g}=this,h=m.hud
  this.art=new BattleArt(this)
  const signal=this.signal.signal,release=()=>{this.pointer=false;this.held=false}
  g.canvas.addEventListener('pointerdown',e=>{
   if(!g.dialog&&(g.locked||g.lockDenied)&&e.button===0&&e.pointerType!=='touch')this.pointer=true
  },{signal})
  document.addEventListener('pointerup',e=>{if(e.button===0)this.pointer=false},{signal})
  document.addEventListener('pointercancel',release,{signal})
  window.addEventListener('blur',release,{signal})
  h.pCross.className='pCross pAim'
  stamp(h.pCross,dirs.map(n=>'<i style="--i:'+n+'"></i>').join('')+'<b></b><em>×</em>')
  h.pDetail.className='pDetail pCombat'
  stamp(h.pDetail,'<div class="pDamaged"></div><div class="pLead"><i></i></div><div class="pFlock"></div>'+
    '<div class="pHold"><div class="pMagazine"></div><div class="pReload" hidden><i></i><u></u></div></div>'+
    '<div class="pDown" hidden><strong></strong><b></b></div>')
  for(let x of ['pDamaged','pLead','pFlock','pHold','pMagazine','pReload','pDown'])this[x]=h.pDetail.querySelector('.'+x)
  this.center=h.pCross
  this.reloadCursor=this.pReload.lastElementChild
  this.meHit=h.pCross.querySelector('em')
 }
 invalidate(){
  this.nextShot=this.g.now()+75
 }
 state(prev){
  const id=this.g.id,u=this.m.me
  const old=prev?.members.find(x=>x.id===id)
  if(u.down||old?.down||u.reload)this.invalidate()
  if(!old||old.reload===u.reload)return
  if(u.reload)sfx('switch',0,.46)
  else if(!u.gold)sfx('latch',0,.4)
 }
 event(e){
  const {m,g,swarm}=this,h=m.hud
  this.art.event(e)
  const my=e.id===g.id
  if(e.what==='shots'){
   let k=e.bullets[0],own=k.owner===g.id
   this.actors.actor(k.owner)?.move('peck',g.t)
   if(own||V(...k.from).distanceTo(g.flight.p)<this.field.scale*2.6)sfx('peck',0,own?.69:.22)
   if(own&&e.bullets.length>1)sfx('jump',0,.72)
   return
  }
  if(e.what==='impact'){
   const own=e.from===g.id
   if(e.amount&&e.p)g.effects.burst(V(...e.p),'puff',e.kind??1,e.down?11:4,.91)
   if(own){
    this.meHit.style.color=e.amount?e.down?white:green:blue
    glow(this.meHit,260)
    if(e.shield)h.toast('В щит!','shield-check',blue,720)
    if(e.amount){
     sfx(e.down?'power':'catch',0,e.down?.54:.47)
     if(e.down&&!swarm)h.toast(taggedName(m.a,e.to)+' теряет высоту · +'+(3+e.amount),'wind',white)
     if(e.down&&swarm&&g.now()>this.nextBlip){sfx('meow',e.kind,.39);this.nextBlip=g.now()+1860}
    }
   }else if(e.to===g.id){
    this.pDamaged.style.setProperty('--hit',e.amount?'#ff632b99':'#20a3d455')
    glow(this.pDamaged,357)
    if(e.amount){sfx('fail',0,.62);if(e.down)this.downBy=taggedName(m.a,e.from)}
   }
   return
  }
  if(e.what==='burglar'){h.toast('Кот утащил сухарик!','cat',red,1520);sfx('meow',0,.57)}
  if(e.what==='breath'){h.toast('Волна отбита! Переведите дух.','shield-check',green,2440);sfx('power',0,.91)}
  if(e.what==='gust'){
   if(my)h.toast(e.n?'Отогнали котов · '+e.n:'Слишком далеко от котов','wind',e.n?green:white)
   sfx('jump',0,my?.77:.37)
  }
  if(e.what==='shield'&&my)sfx('open',0,.52)
  if(e.what==='treat'){h.toast(my?'Семечки и здоровье!':'Корзинку забирает '+taggedName(m.a,e.id),'shopping-basket',white);sfx('catch',0,.61)}
  if(e.what==='reload'&&my){h.toast('Точно! Двойной урон','star',white,1390);sfx('power',0,.61)}
  if(e.what==='boundary')h.toast('Вернулись на арену','flag',white)
 }
 key(code,repeat){
  const {m}=this
  if(code==='KeyP'){if(!repeat){this.held=true;this.fire()}return true}
  if(code==='KeyF'){if(!repeat)this.fire(true);return true}
  if(code==='KeyR'||code==='KeyQ'){
   if(!repeat&&m.a.phase==='live')m.input(code==='KeyQ'?'guard':'reload')
   return true
  }
 }
 release(code){if(code==='KeyP')this.held=false}
 peck(){this.fire()}
 aim(now){
  const {g,m,swarm,field}=this,cam=g.aimCam
  const src=this.chest(),eye=cam.position.toArray(),dir=cam.getWorldDirection(V()).toArray()
  const opts=swarm?m.a.data.balloons:[...this.pilots.values()]
  let best,score=Infinity
  for(let target of opts){
   if(target.id===g.id)continue
   let p=swarm?balloonPos(field,target,now):target.p,v=swarm?delta(balloonPos(field,target,now+211),p).map(n=>n/.211):target.v
   let point=targetRay(field,src,p,v,swarm?.96:.77)
   const z=dot(dir,delta(point,eye)),zBody=dot(dir,delta(p,eye))
   if(z<.05||zBody<.05)continue
   const offset=dist(point,sum(eye,dir,z)),gap=dist(p,sum(eye,dir,zBody))
   const weight=Math.min(offset/z,gap/zBody+.018)
   const r=swarm?balloonRadius(field,target):field.hit
   if(weight>.63||weight>=score||!this.clearShot(src,p))continue
   const locked=offset<r*.81+.028*z
   score=weight
   best={id:target.id,point,q:p,r,z,gap,locked,offset,center:sum(eye,dir,z)}
  }
  // Project the crosshair out at the tracked distance rather than firing
  // along the camera vector from a different point in third-person view.
  return {best,dir:unit(delta(best?best.locked?lerp(best.center,best.point,.73):best.center:sum(eye,dir,field.scale*3.85),src))}
 }
 fire(cluster=false){
  const {g,m}=this,now=g.now(),me=m.me
  if(g.dialog||m.a.phase!=='live'||me.down||me.awayAt||me.reload>now)return
  if(cluster&&me.cluster>now)return
  if(now<this.nextShot)return
  if(!me.ammo||cluster&&me.ammo<3){
   if(cluster)m.hud.toast('Не хватает семечек','bean',white,850)
   return
  }
  this.nextShot=now+(cluster?647:293)
  m.input(cluster?'cluster':'shot',{dir:this.aim(now).dir})
  const duration=cluster?244:154
  this.center.animate([{transform:'translate(-50%,-50%) scale('+(cluster?1.46:1.26)+')'},{transform:'translate(-50%,-50%) scale(1)'}],{duration})
 }
 before(dt,input){
  if(this.m.me.down){this.g.flight.v.set(0,0,0);return true}
  return this.float(dt,input)
 }
 arrow(id,kind,glyph,p,head,shade,force=false){
  const {g}=this
  let q=V(...p).applyMatrix4(g.cam.matrixWorldInverse)
  const back=q.z>-.025
  if(back)q.z=-Math.max(.025,q.z)
  q.applyMatrix4(g.cam.projectionMatrix)
  let x=q.x,y=-q.y,edge=back||Math.abs(x)>.886||Math.abs(y)>.704
  if(!edge&&!force&&!head)return
  if(edge){
   if(back&&Math.abs(x)<.7&&Math.abs(y)<.72)x=x<0?-.95:.95
   const k=Math.min(.89/Math.max(.001,Math.abs(x)),.65/Math.max(.001,Math.abs(y)))
   x*=k;y*=k
  }
  let el=this.arrows.get(id)
  if(!el){
   el=document.createElement('div')
   this.pFlock.append(el);this.arrows.set(id,el)
  }
  el.className='pMarker '+kind+(edge?' edge':'')
  el.hidden=false;el.live=true
  el.style.transform='translate3d('+Math.round((1+x)*g.width*.5)+'px,'+Math.round((1+y)*g.height*.5)+'px,0) translate(-50%,-50%)'
  el.style.setProperty('--tag',shade)
  el.style.setProperty('--yaw',Math.atan2(y*g.height,x*g.width)+'rad')
  stamp(el,edge?I(glyph,15)+'<i></i>':head)
 }
 mark(now){
  const {g,m,field}=this,a=m.a,d=a.data,me=m.me,src=this.chest()
  for(let el of this.arrows.values())el.live=false
  if(this.swarm){
   const threats=d.balloons.slice().sort((x,y)=>x.period+x.since-y.period-y.since)
   for(let [i,b]of threats.entries()){
    const left=(b.period+b.since-now)/1000
    const p=balloonPos(field,b,now)
    const cp=sum(p,[0,field.scale*.32,0])
    const stamp=left<4?'<b>'+Math.max(1,Math.ceil(left))+' с</b>':b.hp>1?'<b>×2</b>':''
    this.arrow(b.id,'ball','cat',cp,stamp,left<4?red:[white,red,blue][b.kind],false)
   }
  }else{
   for(let [id,u]of this.pilots){
    if(id===g.id||u.m.awayAt||!this.clearShot(src,u.p))continue
    const p=sum(u.p,[0,Math.max(.328,field.hit*1.57),0])
    const text='<span><i>'+safe(u.m.name)+'</i><b>'+(u.m.bubble>now?I('shield-check',11):'♥'.repeat(u.m.hp))+'</b></span>'
    this.arrow(id,'enemy','bird',p,text,gameColors[u.m.place%6],true)
   }
   if(now>=d.treatAt&&(me.hp<3||me.ammo<=3))this.arrow('_heal','heal','heart',foodAt(field,now),'',green)
  }
  for(let [id,el]of this.arrows){
   if(!el.live){el.remove();this.arrows.delete(id)}
  }
 }
 frame(now,dt){
  const {m,g}=this,{a,me}=m
  this.observe(dt);this.art.update(now)
  if(g.dialog){this.pointer=false;this.held=false}
  else if(this.pointer||this.held)this.fire()
  this.mark(now)
  let b=this.aim(now).best
  this.target=b
  this.pLead.hidden=!b||me.down>0||g.dialog||b.locked
  this.center.classList.toggle('lock',!!b?.locked)
  this.center.classList.toggle('empty',!!me.reload)
  if(b&&!this.pLead.hidden){
   const q=V(...b.point).project(g.cam)
   this.pLead.style.transform='translate3d('+Math.round(g.width*.5*(1+q.x))+'px,'+Math.round(g.height*.5*(1-q.y))+'px,0) translate(-50%,-50%)'
  }
  this.pReload.hidden=!me.reload||me.reload<=now
  if(!this.pReload.hidden){
   this.reloadCursor.style.left=(reloadTimes(me,now)*100)+'%'
   this.pReload.classList.toggle('jam',me.jam)
  }
 }
 scan(overlay){this.centerPin(overlay)}
 hud(h,now){
  const {m,g,swarm}=this,{a,me}=m,d=a.data,ready=a.phase==='ready'
  const next=cd(me.guard,now),blast=cd(me.cluster,now)
  let sub=swarm?pad(d.hp,'croissant',d.max):pad(me.hp,'heart')
  const guard=me.bubble>now?I('shield-check',17)+' Щит':next?next+' с':'Готово'
  h.scores(x=>x.down?I('wind',14):x.score)
  h.action(swarm?'Волна '+a.round+' из 4':this.field.name,sub+(swarm?'':'<em> · '+guard+'</em>'),swarm&&d.target?(d.arrived-d.balloons.length)/d.target:null)
  const ammo=Array.from({length:magazine},(_,i)=>'<i class="'+(i<me.ammo?'full':'')+'"></i>').join('')
  stamp(this.pMagazine,I(me.gold?'star':'bean',18)+'<div class="'+(me.gold?'gold':'')+'">'+ammo+'</div><b>'+me.ammo+'</b>')
  let msg=this.limitText(now)
  if(!msg){
   if(me.down)msg=''
   else if(me.reload>now)msg=me.jam?'Перезарядка…':K('R')+' Нажмите в золотой зоне'
   else if(ready)msg=swarm?'Стреляйте по шарам. Защитите сухарики.':'Берегите три сердечка. За последнее попадание дают бонус.'
   else if(d.breathe)msg='До следующей волны '+cd(d.breathe,now)+' с'
   else if(swarm&&a.round===2&&now-d.waveAt<5100)msg='Красный шар выдержит два попадания'
   else if(swarm&&a.round===3&&now-d.waveAt<5100)msg='Синие шары петляют'
   else if(now-d.liveAt<6100)msg=I('crosshair',15)+' Наводите прицел на белый кружок'
   else if(!swarm&&now>=d.treatAt&&me.hp===1)msg=I('shopping-basket',15)+' Корзинка в центре лечит'
  }
  h.line(msg)
  h.control(keyCap('ЛКМ','огонь')+keyCap('F',blast?blast+' с':'залп')+keyCap('Q',next?next+' с':swarm?'сдуть':'щит')+keyCap('R','зарядить'))
  this.pDown.hidden=!me.down
  if(me.down){
   this.pDown.firstElementChild.textContent='Возвращение через '+cd(me.down,now)
   this.pDown.lastElementChild.textContent=(this.downBy||'Соперник')+' попал в вас'
  }
 }
 time(h,now){
  const {a}=this.m,d=a.data
  h.count(now,this.swarm?'В бой!':'Огонь!')
  const t=a.end-now
  if(this.swarm&&d.liveAt)h.time('Защита',now-d.liveAt)
  else h.time(a.phase==='ready'?'Начало':'Осталось',t+999,false,t<12000&&a.phase==='live')
 }
 destroy(){this.art.destroy();super.destroy()}
}
