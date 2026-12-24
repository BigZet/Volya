import * as T from 'three'
import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,helpLevel,data,meter,postNames,step} from './escapeUI'
import {menu,fish,swim,tapFish,tuningProgress} from './escapeWindowRules.js'
import {activeAt,random32} from './escapeRules.js'
import {clamp} from './shared'
import {sfx} from './sound'

function arc(p,x,y,w,h,color,a=0){
 p.fillStyle=color;p.beginPath();p.ellipse(x,y,w,h,a,0,Math.PI*2);p.fill()
}
function path(p,s,c){
 p.fillStyle=c;p.fill(new Path2D(s))
}
function pupil(p,i,time){
 const [,body,fin,marks]=fish[i],flip=Math.sin(time*8.2+i)
 p.save()
 p.rotate(flip*.057)
 // A fan of translucent caudal rays behind the body.
 p.save()
 p.translate(-27,0);p.scale(.97+Math.cos(time*6.3+i)*.13,.9+i*.039);p.rotate(flip*.21)
 if(i===2||i===5){
  path(p,'M0 0 Q-24 -31 -40 -20 Q-45 0 -26 0 Q-43 8 -40 25 Q-25 27 0 0',fin)
  for(let j=-5;j<=5;j++){
   p.strokeStyle=body+'c8';p.lineWidth=1.8
   p.beginPath();p.moveTo(1,0);p.quadraticCurveTo(-21,j*5,-36,j*4);p.stroke()
  }
 }else{
  path(p,'M0 0 Q-12 -15 -33 -19 L-25 0 L-32 18 Q-10 12 0 0',fin)
  for(let j=-4;j<=4;j++){
   p.strokeStyle=body+'a0';p.lineWidth=1.5
   p.beginPath();p.moveTo(1,0);p.lineTo(-23,j*3.6);p.stroke()
  }
 }
 p.restore()
 if(i===1)p.scale(1.08,.78)
 if(i===3)p.scale(.9,1.18)
 if(i===5)p.scale(.79,.93)
 path(p,'M-13 -10 Q-26 -22 -12 -29 Q-3 -28 13 -13Z',fin)
 path(p,'M-19 12 Q-10 28 8 25 L17 7Z',fin)
 const shimmer=p.createLinearGradient(0,-23,1,21)
 shimmer.addColorStop(0,'#fff7c4');shimmer.addColorStop(.22,body);shimmer.addColorStop(.69,body);shimmer.addColorStop(1,fin)
 p.save()
 p.beginPath();p.moveTo(-37,0);p.bezierCurveTo(-16,-19,14,-35,40,-1);p.bezierCurveTo(21,27,-3,23,-37,0);p.closePath()
 p.fillStyle=shimmer;p.fill();p.clip()
 if(i===1||i===5){
  path(p,'M-36 -5 Q-3 -12 26 -6 L28 -1Q-1 -6 -39 1Z',marks)
  path(p,'M-35 4 Q-7 13 20 6 L25 11Q-10 22 -33 9Z',fin)
 }else if(i===2){
  arc(p,7,-14,13,9,marks,.47)
  arc(p,-13,4,10,6,marks,-.35)
  arc(p,33,13,11,8,marks,-.16)
 }else{
  for(let j=-1;j<=1;j++){
   let x=j*17-4
   p.save();p.translate(x,0);p.rotate(-.12+.1*j)
   path(p,'M-7 -26 Q4 2 -7 29 L1 29 Q12 2 1 -26Z',marks)
   p.restore()
  }
 }
 for(let j=-1;j<=1;j++)for(let k=-4;k<4;k++){
  p.beginPath();p.lineWidth=.8;p.strokeStyle='#ffffff58';p.arc(k*7,j*8,5,-.94,.94);p.stroke()
 }
 arc(p,0,-12,22,4,'#ffffff51',-.11)
 arc(p,5,19,24,5,'#ffe6ab9e')
 p.restore()
 p.save();p.translate(-2,4);p.rotate(.2+flip*.12)
 path(p,'M0 0 Q-7 18 -18 14 Q-27 4 0 0',fin+'e4')
 p.beginPath();p.moveTo(-2,3);p.lineTo(-16,10);p.strokeStyle=body;p.lineWidth=1.6;p.stroke()
 p.restore()
 arc(p,24,-5,6.5,6.5,'#f8efd9');arc(p,25,-5,4.9,5.1,'#192027');arc(p,26.5,-7,1.48,1.48,'white')
 p.strokeStyle='#412b325e';p.beginPath();p.lineWidth=1.5;p.arc(34,.5,3.6,.41,2.9);p.stroke()
 p.restore()
}
function plant(p,x,y,size,stem,t){
 p.save();p.translate(x,y);p.scale(size,size)
 let u=17*Math.sin(t*.67+x),e=stem?'#154e52':'#206e68'
 p.fillStyle=e
 p.beginPath();p.moveTo(-8,6);p.bezierCurveTo(-43,-83,29,-91,u,-219);p.bezierCurveTo(44,-116,-19,-73,11,0);p.fill()
 for(let i=0;i<7;i++){
  const y=-i*24-9,side=i%2?1:-1
  arc(p,side*14+u*.14,y,10,30,e,side*.81)
  arc(p,side*19+u*.14,y-6,2,24,'#84dec933',side*.81)
 }
 p.restore()
}
function drawTank(node,x,now,pointer,spot,signal){
 const b=x.bal,t=(now-b.since)*.001
 const p=node.getContext('2d')
 const W=840,H=541
 p.save();p.scale(node.width/W,node.height/H)
 const grad=p.createLinearGradient(0,0,0,H)
 grad.addColorStop(0,'#8bd7ca');grad.addColorStop(.23,'#2b8b99');grad.addColorStop(.62,'#0c5166');grad.addColorStop(1,'#072a3e')
 p.fillStyle=grad;p.fillRect(0,0,W,H)
 for(let i=0;i<8;i++){
  const y=i*171+Math.sin(t*.53+i*21)*43
  const rays=p.createLinearGradient(y,0,y-100,H*.8)
  rays.addColorStop(0,'#e9fabc4a');rays.addColorStop(1,'#a4e2c900')
  p.fillStyle=rays;p.beginPath();p.moveTo(y,0);p.lineTo(y+55,0);p.lineTo(y-141,H);p.lineTo(y-263,H);p.closePath();p.fill()
 }
 for(let i=0;i<6;i++){
  p.beginPath();p.strokeStyle='#ccf6df37';p.lineWidth=5
  for(let j=-10;j<105;j++)p.lineTo(j*9,5+i*9+Math.cos(t*.63+i+j*.152)*4.57+Math.sin(t+j*.342)*5)
  p.stroke()
 }
 for(let i=0;i<14;i++)plant(p,30+i*66,H,.4+.39*Math.cos(i*.748),true,t)
 const seed=random32(318)
 for(let i=0;i<150;i++){
  arc(p,seed()*W,H-50*seed(),5+21*seed(),5+11*seed(),['#3c646d','#315962','#4e715f','#25445c','#265263'][i%5])
 }
 for(let i=0;i<40;i++){
  let u=seed()*W+12*Math.sin(t*.87+i*.7),v=H-((seed()*1738+t*(16+seed()*20))%H),r=2+seed()*5
  p.strokeStyle='#defff660';p.lineWidth=1.28;p.beginPath();p.arc(u,v,r,0,7);p.stroke()
  arc(p,u-r*.37,v-r*.61,r*.27,r*.15,'#caffeed2',-.32)
 }
 for(let i=0;i<6;i++){
  const f=swim(x.seed,i,now-b.since)
  p.save();p.translate(f.x*W,f.y*H);p.rotate(f.angle);p.scale(f.dir*f.turn,1)
  pupil(p,i,t);p.restore()
 }
 plant(p,7,H,1.12,false,t);plant(p,W-28,H,.72,false,t)
 const goal=menu(x.seed,b.tuned)
 if(spot&&b.tuned<3){
  const p0=swim(x.seed,goal,now-b.since)
  p.save();p.strokeStyle='#ffeb8a';p.lineWidth=3.5;p.setLineDash([11,9]);p.lineDashOffset=-18*t
  p.beginPath();p.arc(p0.x*W,p0.y*H,64,0,Math.PI*2);p.stroke();p.restore()
 }
 if(pointer){
  const u=pointer.x*W,v=pointer.y*H
  const stroke=signal?.effect===1?'#80ffbb':signal?.effect===-1?'#ff8c76':'#fff4cd'
  const radius=signal?.boost?86:61
  p.save();p.translate(u,v)
  p.strokeStyle=stroke;p.lineWidth=pointer.hold?4:2.6
  p.fillStyle=stroke+(pointer.hold?'30':'10')
  p.beginPath();p.arc(0,0,radius,0,7);p.fill();p.stroke()
  for(let i=0;i<4;i++){
   p.beginPath();p.moveTo(radius-17,0);p.lineTo(radius+9,0);p.stroke();p.rotate(Math.PI/2)
  }
  p.lineWidth=9;p.beginPath();p.arc(0,0,radius+5,-1.57,-1.57+6.28*(signal?.progress||0));p.stroke()
  if(pointer.hold){arc(p,0,0,6,6,'#ee826b');arc(p,0,0,3.7,3.7,'#fff3b7')}
  p.restore()
 }
 const shade=p.createRadialGradient(W*.51,H*.49,H*.27,W*.5,H*.5,W*.63)
 shade.addColorStop(0,'#03212600');shade.addColorStop(.8,'#03141e52');shade.addColorStop(1,'#030b0bc0')
 p.fillStyle=shade;p.fillRect(0,0,W,H)
 p.restore()
}
function tvBody(ctx,tower){
 const {x,n}=ctx,b=x.bal
 const p=menu(x.seed,b.tuned)
 const [name,color]=fish[p]
 const other=postNames(ctx,tower?'remote':'escapeTower')
 const display=`<div class="esTV"><div class="esTVscreen"><canvas id="esTank" width="840" height="541" aria-label="Кошачий телеканал"></canvas><span>17 &nbsp; КОТ.ТВ</span></div>
 <div class="esTVfoot"><i></i><b>ЛАДОГА</b><span></span></div></div>`
 if(b.tuned===3)return pair(display,
  step('Кот у телеэкрана','Все три рыбки в программе. Латунную ручку можно забрать со стола.','cat',true)+
  text('Если кот вернётся к столу, запустите повтор пультом. Второй раз ловить рыбок не придётся.')+
  (tower?'':action('replay','Включить повтор','tv'))+
  (ctx.s.handle?track('Лететь к щитку',['panel'],'zap'):track('Отметить ручку',['handle'],'key-round'))
 )
 const target=`<div class="esTVchoice"><canvas id="esFish" width="196" height="101"></canvas><div><small>Кот просит</small><b style="color:${color}">${name}</b></div></div>`
 const remoteText=text('Держите лупу на нужной рыбке, <b>зажав левую кнопку мыши</b>. Следуйте за ней. Чужая рыбка сбивает настройку.')
 const towerText=text('Кот машет хвостом. Подсветите нужную рыбку лазером другу у пульта. Лупа на экране увеличится на несколько секунд.')
 const aid=tower?action('laser','Подсветить цель','scan-line','primary'):`<div class="esAlt">${K('WASD')} двигать ${K('Пробел')} держать</div>`
 const link=n>1?status(other?'На связи · '+other:tower?'Другу нужен пульт у дивана.':'Друг с кошачьей башни может подсветить цель.','radio',other?'ready':''):''
 return pair(display,(tower?towerText:remoteText)+target+
  plate(`<div class="esCatch"><b id="esCaught">Шкала интереса</b><span id="esCatchPct">0%</span></div>`+meter('esAttention',0),'deep')+
  aid+link+(tower&&!other?track('К пульту у дивана',['remote'],'tv'):''))
}
export function tvPanel(ctx){
 const tower=ctx.id==='escapeTower'
 return shell(ctx,{
  ico:tower?'cat':'tv',title:tower?'Лазер на кошачьей башне':'Личный канал кота',
  kicker:tower?'Комната питомцев · лазер':'Пульт · гостиная',
  top:tag(ctx.x.bal.tuned+'/3','fish',ctx.x.bal.tuned===3?'on':''),
  body:tvBody(ctx,tower),stations:['remote','escapeTower'],key:'tv',
  hints:[
   'Смотрите на рыбку рядом с надписью «Кот просит». Цвет и рисунок на боку точно такие же, как у цели на экране.',
   'Если сложно удержаться, пустите кнопку и ждите разворота у края. Накопленный интерес убывает медленно.',
   'Помощник включён. Нужная рыбка теперь обведена золотым кружком. За столом также поможет крик аратинги на Q.'
  ],footer:'Прямой эфир из аквариума'
 })
}
function bind(node,data){
 node.dataset.ready='1'
 const position=e=>{
  const r=node.getBoundingClientRect()
  data.x=clamp((e.clientX-r.left)/r.width,0,1)
  data.y=clamp((e.clientY-r.top)/r.height,0,1)
 }
 node.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  e.preventDefault()
  node.setPointerCapture(e.pointerId);position(e);data.hold=1
 })
 node.addEventListener('pointermove',position)
 node.addEventListener('pointerup',()=>{data.hold=0})
 node.addEventListener('lostpointercapture',()=>{data.hold=0})
 node.addEventListener('pointercancel',()=>{data.hold=0})
}
export function tvFrame(ctx,dt){
 const node=$('#esTank')
 if(!node)return
 const {local:c,x,g,held,id}=ctx,b=x.bal
 const tower=id==='escapeTower',signal=c.tv
 const mouse=c.pointer??={x:.5,y:.5,hold:0,at:0}
 if(!node.dataset.ready&&!tower&&b.tuned<3)bind(node,mouse)
 const key=k=>Number(held.has(k))
 mouse.x=clamp(mouse.x+(key('KeyD')-key('KeyA'))*dt*.53,0,1)
 mouse.y=clamp(mouse.y+(key('KeyS')-key('KeyW'))*dt*.73,0,1)
 const here={x:mouse.x,y:mouse.y,hold:mouse.hold||key('Space')}
 if(!tower&&b.tuned<3&&(g.t-mouse.at>.076||mouse.sent!==here.hold)){
  ctx.send('follow',[here.x,here.y,here.hold]);mouse.at=g.t;mouse.sent=here.hold
 }
 const spot=tower||signal?.boost||helpLevel(ctx,'tv')>=3
 drawTank(node,x,g.now(),b.tuned===3?null:tower?signal:here,spot,signal)
 if(b.tuned===3)return
 const fishCanvas=$('#esFish')
 if(fishCanvas){
  const p=fishCanvas.getContext('2d')
  p.clearRect(0,0,196,101);p.save();p.translate(111,52);p.scale(1.52,1.52)
  pupil(p,menu(x.seed,b.tuned),g.t)
  p.restore()
 }
 const pct=Math.round(100*(signal?.progress||0))
 data('#esCatchPct',pct+'%')
 data('#esCaught',signal?.effect===1?'Кот не отрывается':signal?.effect===-1?'Не та рыбка':'Шкала интереса')
 const bar=$('#esAttention')
 if(bar){bar.style.width=pct+'%';bar.style.background=signal?.effect===-1?'var(--es-bad)':'var(--es-aqua)'}
 const laser=$('[data-do="escape.laser"]')
 if(laser){laser.disabled=!!signal?.boost;data('[data-do="escape.laser"] span',laser.disabled?'Цель подсвечена':'Подсветить цель')}
}
export function tvClick(ctx,op){
 if(op==='laser')ctx.send('laser')
 if(op==='replay')ctx.send('tvAgain')
}
export function tvKey(ctx,code,down){
 if(code==='Space'&&ctx.id==='escapeTower'&&down)ctx.send('laser')
 return ['Space','KeyW','KeyA','KeyS','KeyD'].includes(code)
}
export function tvDisplay(w,g,c){
 const screen=w.tvDisplay
 if(!screen)return
 const original=screen.material.map
 let texture,tick=-1
 w.tick((t,dt,s,pos,now)=>{
  const x=s.escape,b=x?.bal
  if(!b?.since||b.tuned===3||!activeAt(x,'remote')||pos.distanceToSquared(screen.position)>100){
   if(texture&&screen.material.map===texture)screen.material.map=original
   return
  }
  if(!texture){
   const cv=document.createElement('canvas')
   cv.width=560;cv.height=357
   texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace
   texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
  }
  screen.visible=true;screen.material.map=texture
  if(t-tick<.083)return
  tick=t
  drawTank(texture.image,x,now,c.tv,c.tv?.boost,c.tv)
  texture.needsUpdate=true
 })
 w.cleanup.push(()=>{if(texture){screen.material.map=original;texture.dispose()}})
}

