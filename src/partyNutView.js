import * as T from 'three'
import {I,K,safe} from './ui'
import {V,group,pipe,oval,cyl,ring,grid,mat,mesh,flat,glow,pack,rod,textured,stitch} from './geo'
import {sfx} from './sound'
import {ArenaView,stamp,cd,glow as flash} from './partyArenaView'
import {keyCap} from './partyHud'
import {taggedName,gameColors,distanceText} from './partyRules.js'
import {sum,delta,dist,unit,dot,len,clamp,lerp} from './partyTracks.js'
import {tau,chest} from './partyArena.js'
import {displayProp,pennants} from './partyArenaArt'
import {lobPoint,nutOrigin,nutReach,touchRadius} from './partyNut.js'

function walnut(parent){
 const shell=group(parent),root=group(shell)
 function at(a,t){
  const yaw=a*tau,y=t*Math.PI,noise=.052*Math.cos(12*yaw+Math.sin(t*15)*1.6)+.016*Math.cos(8*yaw-t*29)
  const r=.103*(1+noise+.009*Math.sin(21*yaw-11*t))*(1.01-.062*Math.cos(y))*Math.sin(y)
  return [r*Math.cos(yaw),.122*Math.cos(y),r*Math.sin(yaw)*.92]
 }
 const grain=textured('oak_veneer_01',0xdba26a,.823,.61)
 mesh(root,stitch(grid(88,38,at),88,38),grain)
 for(let i=0;i<13;i++){
  const pts=Array.from({length:18},(_,j)=>at(i/13+.011*Math.sin(.72*j+i),.084+j*.049))
  pipe(root,pts,.0025,i%2===0?0x874e2b:0xc18b56,23,5)
 }
 for(let k of [0,.5]){
  const pts=Array.from({length:16},(_,j)=>at(k,.01+j*.065).map(n=>n*1.037))
  pipe(root,pts,.0061,0x805231,21,6)
 }
 const red=0xc94b31
 ring(root,0,.007,0,.104,.015,red,28).rotation.x=Math.PI/2
 ring(root,0,.021,0,.101,.0035,0xf7d593,28).rotation.x=Math.PI/2
 cyl(root,0,.118,0,.032,.045,0x775743,12,.024)
 pipe(root,[[0,.127,0],[.006,.18,0],[.06,.207,0],[.079,.189,0]],.008,0x5b392b,11,5)
 displayProp(pack(root))
 const sparks=group(shell,.079,.188,0),flame=flat(0xffc52a)
 for(let i=0;i<9;i++){
  const w=tau*i/9
  const x=Math.sin(w),y=Math.cos(w)
  rod(sparks,[x*.012,y*.012,0],[x*.041,y*.041,.021*Math.sin(w*3)],.003,flame,4)
 }
 const fire=glow(shell,.079,.188,0,.19,0xff890b,.97)
 const haze=glow(shell,0,0,0,.43,0xff4910,.39)
 return {shell,sparks,fire,haze}
}
const fuseWord=(me,d)=>me.lives===0?me.out?'На трибуне':'Второй шанс':d.holder===me.id?'Орех у вас':'Улетайте!'
const shotOffset=(field,distF)=>Math.sin(Math.PI*clamp(distF/nutReach(field)))*field.scale*.2
export class NutView extends ArenaView{
 start(){
  const h=this.m.hud
  pennants(this.m.group,this.field,true)
  this.nut=walnut(this.m.group)
  h.pCross.className='pCross pAim'
  stamp(h.pCross,[0,1,2,3].map(n=>'<i style="--i:'+n+'"></i>').join('')+'<b></b>')
  h.pDetail.className='pDetail pHeat'
  stamp(h.pDetail,'<div></div><span>'+I('bean',23)+'<b></b></span>')
  this.heat=h.pDetail.firstElementChild
  this.indicator=h.pDetail.lastElementChild
  this.contact=0
 }
 help(){
  return 'Дотроньтесь до соперника или бросьте орех, наведя прицел и нажав F или ЛКМ. После промаха он вернётся. Рывок на Q без ореха даёт короткую защиту. Перехватите орех в полёте после вылета, чтобы один раз получить вторую жизнь. Побеждает последний в игре.'
 }
 get carrier(){return this.m.a.data.holder===this.g.id}
 aim(){
  const {m,g,field}=this,d=m.a.data
  const aim=g.aimCam,src=nutOrigin(field,this.chest()),v=aim.getWorldDirection(V()).toArray(),eye=aim.position.toArray()
  let best=null,score=Infinity
  for(let [id,r]of this.pilots){
   if(id===g.id||r.m.slip>g.now()||r.m.out||r.m.lives===0||id===d.from&&g.now()<d.backAt)continue
   const diff=delta(r.p,eye),depth=dot(diff,v)
   if(depth<.01||dist(src,r.p)>nutReach(field)*1.05)continue
   const gap=dist(sum(eye,v,depth),r.p)
   const s=gap/(touchRadius(field)*.98+depth*.016)
   if(s<1&&s<score&&this.clearShot(src,r.p)){
    best=r;score=s
   }
  }
  let q=best?sum(best.p,best.v,.268*dist(src,best.p)/nutReach(field)):sum(eye,v,field.scale*3.5)
  q[1]-=shotOffset(field,dist(src,q))
  return {target:best,dir:unit(delta(q,src))}
 }
 peck(){
  const {g,m}=this,d=m.a.data,now=g.now()
  if(!this.carrier||m.a.phase!=='live'||d.lob)return
  if(d.hitAt>now||m.me.toss>now){m.hud.toast('Орех ещё горячий!','hourglass','#ffd088',650);return}
  m.input('toss',{dir:this.aim().dir})
 }
 key(code,repeat){
  if(code==='KeyQ'){
   if(!repeat&&this.m.a.phase==='live')this.m.input('dash',{dir:this.g.aimCam.getWorldDirection(V()).toArray()})
   return true
  }
  if(code==='KeyF'){if(!repeat)this.peck();return true}
 }
 event(e){
  const {m,g}=this,h=m.hud,own=e.id===g.id
  if(e.what==='skip'){
   const p=this.pilots.get(e.id)
   if(p)g.effects.burst(V(...p.p),'puff',p.m.bird,6,1)
   if(own){
    const f=g.flight
    f.dock=null;f.unseat();f.skill('dash')
    this.boost=e.at+535
    sfx('jump',0,.84)
   }
  }
  if(e.what==='give'||e.what==='newFuse'){
   const rescued=e.why==='rescue'
   const label=own?rescued?'Второй шанс!':'Ловите!':rescued?'В игру возвращается '+taggedName(m.a,e.id):'Ловит · '+taggedName(m.a,e.id)
   h.toast(label,'bean',own?'#ffad77':'#fadd8b',970)
   if(own||e.from===g.id)sfx(own?'ball':'catch',0,.71)
   if(own)flash(this.heat,427)
  }
  if(e.what==='burn'){
   h.toast(own?e.lives?'Минус сердечко':'Вы выбыли':taggedName(m.a,e.id)+' теряет сердечко','heart','#ff9c7a',1850)
   g.effects.burst(V(...e.p),'sun',1,22,this.field.scale)
   sfx('bell',2,.67)
   if(own)flash(this.heat,660)
  }
  if(e.what==='lob'){
   sfx('jump',0,own?.61:.24);this.actors.actor(e.id)?.move('peck',g.t)
  }
  if(e.what==='missedNut')h.toast('Вернулся!','rotate-ccw','#ffb084',650)
  if(e.what==='boundary')h.toast('Вернулись на арену','flag')
 }
 before(dt,input){
  const {g,m}=this
  if(m.a.phase==='live'&&this.boost>g.now()){g.flight.energy=1;return false}
  return this.float(dt,input)
 }
 frame(now,dt){
  const {m,g,nut,field}=this,{a,me}=m,d=a.data
  this.observe(dt)
  const player=this.pilots.get(d.holder),own=this.carrier
  const point=player?nutOrigin(field,player.p):null
  const obj=nut.shell
  obj.visible=!!(point&&(!own||g.flight.subject||d.lob))
  if(obj.visible){
   const q=d.lob?lobPoint(field,d.lob,now,point):point
   obj.position.fromArray(q)
   obj.rotation.set(d.lob?(now-d.lob.at)*.008:.14*Math.sin(now*.004),now*.00143,.21*Math.cos(now*.007))
   const r=field.scale,hot=Math.max(0,1-(a.end-now)*.00024)
   obj.scale.setScalar(r*(1+hot*(.16+.055*Math.sin(now*.02))))
   nut.sparks.rotation.z=now*.011
   nut.fire.material.opacity=.81+.13*Math.sin(now*.051)
   nut.haze.material.opacity=.32+.34*hot
  }
  this.target=own?this.aim().target:null
  const h=m.hud
  h.pCross.hidden=!own||a.phase!=='live'
  h.pCross.classList.toggle('lock',!!this.target)
  this.indicator.hidden=!own||a.phase!=='live'
  if(!this.indicator.hidden){
   const left=Math.max(0,a.end-now),sec=(left*.001).toFixed(1).replace('.',',')
   this.indicator.querySelector('b').textContent=sec+' с'
   this.indicator.classList.toggle('last',left<3150)
   const tick=Math.ceil(left/(left<1210?250:left<3840?500:1000))
   if(this.lastTick!==tick)sfx('switch',0,left<3150?.55:.32)
   this.lastTick=tick
  }
 }
 scan(overlay){
  const {m,g,field}=this,{a,me}=m,d=a.data
  this.centerPin(overlay)
  if(a.phase==='gap')return
  for(let [id,r]of this.pilots){
   if(id===g.id||r.m.out||r.m.lives===0)continue
   const owner=id===d.holder
   if(!owner&&!this.carrier&&me.lives)continue
   const target=owner?d.lob?lobPoint(field,d.lob,g.now(),nutOrigin(field,r.p)):nutOrigin(field,r.p):r.p
   const above=sum(target,[0,(owner?.159:.146)*field.scale+dist(target,g.cam.position.toArray())*.092,0])
   const shield=r.m.slip>g.now()||d.from===id&&g.now()<d.backAt
   overlay.pin('nut-'+id,above,owner?'bean':shield?'shield-check':'bird',r.m.name,owner?'pPartyNut':'pPlayerPin',true)
  }
 }
 hud(h,now){
  const {m,g,field}=this,{a,me}=m,d=a.data
  const ready=a.phase==='ready',last=a.phase==='gap',dash=cd(me.dash,now),toss=cd(me.toss,now)
  const role=fuseWord(me,d)
  const text=last?'Новый раунд':ready?'Горячий орех':role
  const desc=last?'Сердечко теряет '+safe(taggedName(a,d.loser)):this.carrier?'Коснитесь соперника или бросайте':'Орех держит '+safe(taggedName(a,d.holder))
  h.action(text,desc,d.duration&&!last?(a.end-now)/d.duration:null,'Раунд '+a.round)
  h.scores(x=>x.lives?'♥'.repeat(x.lives):x.out?'—':I('rotate-ccw',13))
  let msg=this.limitText(now)
  if(!msg&&!last){
   if(me.lives===0)msg=me.out?'Выбыли. Наблюдайте за финалом':'Перехватите брошенный орех, чтобы вернуться!'
   else if(me.slip>now)msg=I('shield-check',15)+' Неуязвимость'
   else if(this.carrier&&this.target)msg=K('F')+' Бросок · '+safe(this.target.m.name)
   else if(ready||now-a.from<2550&&a.round===1)msg=this.carrier?'Передайте орех до звонка':'Рывок на Q даёт короткую защиту'
  }
  h.line(msg)
  h.control(keyCap('Q',dash?dash+' с':'рывок')+keyCap('F',toss?toss+' с':'бросок'))
 }
 time(h,now){
  const {a}=this.m,ms=a.end-now
  h.time(a.phase==='gap'?'Пауза':a.phase==='ready'?'До старта':'До звонка',ms+999,false,ms<3900&&a.phase==='live')
  h.count(now,'Лови!')
 }
 destroy(){this.m.hud.pCross.hidden=false;super.destroy()}
}
