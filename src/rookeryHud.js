import {I,K,face,safe} from './ui'
import {watchName,nests,chapterNames,shortTime,hatchNames,shade,ground,gnarls,lamps,screenAt,beamLight,beamPhases,ridePhases,
 nestPos,lampPos,Z,SEA,netX,reefExit,outcrops,shoreline,surface,clamp,horizontal,gap,inReserve} from './rookeryRules'
import {knotNear,testPull,riderCanBoard,tensionLimits,tideClock,drift} from './rookeryWater'
import {watchSheet,iconFor} from './rookeryUI'

const stamp=(node,text='')=>{if(node.mwText!==text){node.innerHTML=text;node.mwText=text}}
const dist=r=>r<.97?Math.round(r*100)+' см':r.toFixed(r<10?1:0).replace('.',',')+' м'
const pct=k=>Math.round(clamp(k)*100)+'%'
const pair=(key,word)=>'<span>'+K(key)+' '+word+'</span>'
const arrow=(c,x,z,yaw,r)=>{
 c.save();c.translate(x,z);c.rotate(-yaw)
 c.beginPath();c.moveTo(0,-r*1.17);c.lineTo(r*.746,r);c.lineTo(0,r*.579);c.lineTo(-r*.746,r);c.closePath()
 c.fill();c.stroke();c.restore()
}
class Scope{
 constructor(canvas){this.c=canvas.getContext('2d')}
 draw(m,d,q,yaw,now,large){
  const c=this.c,W=c.canvas.width,x=W*.5
  c.clearRect(0,0,W,W)
  const angle=large?-Math.PI*.5:yaw,r=large?15.112:30.68
  const p=large?[-20.93,0,Z]:q
  const cs=Math.cos(angle),sn=Math.sin(angle)
  c.save()
  const at=v=>{
   const dx=v[0]-p[0],dz=v[2]-p[2]
   return [x+(dx*cs-dz*sn)*r,x+(dx*sn+dz*cs)*r]
  }
  const dot=(v,r,bg,outline='#0a2033',size=2.1)=>{
   const [px,py]=at(v)
   c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fillStyle=bg;c.fill()
   if(outline){c.strokeStyle=outline;c.lineWidth=size;c.stroke()}
  }
  const line=(a,b,color,width)=>{
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...at(a));c.lineTo(...at(b));c.stroke()
  }
  c.beginPath();c.arc(x,x,x-6,0,Math.PI*2);c.clip()
  c.fillStyle='#0b3645';c.fillRect(0,0,W,W)
  c.beginPath()
  c.moveTo(...at([-33,0,65.93]))
  for(let z=65.93;z<=75.23;z+=.125)c.lineTo(...at([shoreline(z),0,z]))
  c.lineTo(...at([-33,0,75.2]));c.closePath()
  c.fillStyle='#736d52';c.fill()
  c.strokeStyle='#c9b784';c.lineWidth=3.1;c.stroke()
  if(ridePhases(d.phase)){
   for(let xi=-22;xi<-10;xi+=1.84)for(let zi=67.05;zi<74.69;zi+=1.818){
    const t=tideClock(d,now),[vx,vz]=drift(xi,zi,t,d.hard)
    if(Math.hypot(vx,vz)<.083)continue
    c.fillStyle='#789eb3';c.strokeStyle='#407082';c.lineWidth=.9
    arrow(c,...at([xi,0,zi]),Math.atan2(-vx,-vz)-angle,4.7)
   }
  }
  for(const [a,b,h] of outcrops)dot([a,0,b],r*h*1.047,'#345466','#63868c',2)
  for(const [a,b,u,v,th] of gnarls)line([a,0,b],[u,0,v],'#3e3628',Math.max(3,r*th*2.15))
  if(d.phase==='shade'||d.phase==='hatch'){
   const n=nestPos(d.nest)
   for(const v of d.screens)if(!v.done){
    line(lampPos(v.i),n,'#ffb251',4)
    dot(lampPos(v.i),7.81,'#ffc866')
   }
   dot(n,10.8,'#fff6d8')
  }
  if(ridePhases(d.phase)&&!d.trip){
   if(d.phase==='release')dot(reefExit,1.076*r,'#64ecc965','#adffe9',3.3)
   else{
    line([netX,0,66.94],[netX,0,74.329],'#cc9f76',3.3)
    for(const k of d.knots)if(!k.cut)dot(k.q,7.77,k.ready?'#71fda4':'#ffb766')
   }
  }
  for(const v of d.spots)dot(v.q,.49*r,'#8feeff40','#cbf8ff',1.8)
  for(const v of d.babies)if(v.born&&!v.gone)dot(v.q,v.flip?7:5.511,v.flip?'#ffa36e':'#f8f6dd',v.lead?'#82e9fc':'#543d29',2.388)
  for(const v of d.crabs)if(!v.gone&&!ridePhases(d.phase))dot(v.q,5.931,v.prey>=0?'#ff8469':'#f4af65','#532719')
  for(const u of d.crew){
   const a=m.g.players.get(u.id)?.actor
   if(u.offline||!a||u.id===m.g.id)continue
   const v=a.obj.position
   dot([v.x,v.y,v.z],7.895,'#85eabf','#15412e',3.6)
  }
  c.fillStyle='#ffda78';c.strokeStyle='#122531';c.lineWidth=2.3
  arrow(c,...at(q),yaw-angle,14.1)
  c.restore()
  c.beginPath();c.arc(x,x,x-6,0,Math.PI*2);c.strokeStyle='#b9e8e682';c.lineWidth=3;c.stroke()
  c.strokeStyle='#d5fff9a3';c.lineWidth=2.8
  for(let i=0;i<32;i++){
   const a=i/32*Math.PI*2,cx=Math.sin(a),cy=Math.cos(a),r=x-(i%8?13:19)
   c.beginPath();c.moveTo(x+r*cx,x+r*cy);c.lineTo(x+(x-7)*cx,x+(x-7)*cy);c.stroke()
  }
 }
}
const heading=(icon,title,sub,detail,accent=false)=>
 '<header>'+I(icon,19)+'<b>'+sub+'</b></header><strong>'+title+'</strong><p'+(accent?' class="mwAccent"':'')+'>'+detail+'</p>'
function mission(m,d,u,q,now){
 let icon=iconFor(d.phase),name=chapterNames[d.phase],sub='Лунный патруль',task='',danger=false,cue='',bar=''
 const fit=d.phase==='shade'&&screenAt(d,q,m.g.flight.yaw)
 if(d.phase==='shade'){
  sub='Экраны · '+d.screens.filter(o=>o.done).length+' / '+d.screens.length
  if(fit){
   const current=d.screens.find(o=>o.i===fit.i)
   const far=fit.d>.51||fit.t<.097||fit.t>.889
   task=far?'Встаньте на золотую полосу между фонарём и гнездом.':
    fit.height>.283?'Опуститесь на песок.':fit.width<.56?'Повернитесь лицом к фонарю или гнезду.':
    fit.strength<.35?'Подойдите к центру круга на полосе.':'Держите лист поперёк световой дорожки.'
   if(!far&&fit.strength>.34)cue=K('R')+' '+(m.light?'Закрепляем лист':'Зажмите, чтобы раскрыть лист')
   if(current.strength>0||m.light)bar='<div class="mwProgress"><i style="width:'+pct(current.strength)+'"></i></div>'
  }
 }else if(d.phase==='hatch'){
  sub=nests[d.nest].name+' · гнездо'
  task='Малыши ищут дорогу к воде.'
 }else if(d.phase==='shore'){
  const rolled=d.babies.filter(v=>v.flip).sort((a,b)=>gap(q,a.q)-gap(q,b.q))[0]
  const attack=d.crabs.some(c=>c.prey>=0)
  const n=d.babies.filter(v=>v.afloat).length
  sub='На воде · '+n+' / '+d.babies.length
  if(rolled){
   danger=true;task=hatchNames[rolled.i]+' на спине. Подойдите и переверните клювом.'
   cue=K('P')+' Поднять · '+dist(gap(q,rolled.q))
  }else if(attack){
   danger=true;task='Краб подбирается к выводку. Подлетите низко и взмахните крыльями.'
   cue=u.cool>now?'Взмах через '+((u.cool-now)/1000).toFixed(1)+' с':K('F')+' Отогнать краба'
  }else{
   const count=d.babies.filter(v=>v.lead===u.id).length
   const team=d.spots.find(v=>v.id===u.id)?.team
   if(count)task=(team?'Блики соединились. ':'')+'За вами идут '+count+' из '+d.babies.length+'. Ведите их к воде.'
   else task=m.light?'Вернитесь ближе к белым точкам на карте, опустите блик на песок.':'Подойдите к малышам и ведите их бликом ракушки к воде.'
   if(!m.light)cue=K('R')+' Держать ракушку'
  }
 }else if(ridePhases(d.phase)){
  const nearby=riderCanBoard(q)
  const light=m.light||u.light
  const free=d.trip
  sub=free?'Лагуна · прогулка':d.phase==='release'?'У рифа · '+d.babies.filter(v=>v.freed).length+' / '+d.babies.length:'Лунный патруль'
  if(free)task=u.ray?'Удерживайте Shift, чтобы скат ускорился. Ход против течения гасит скорость.':'Подойдите к воде. Скат подхватит вас у берега.'
  if(!free)task=d.phase==='release'?'Впереди светлая заводь. Проведите туда всех малышей.':'Ведите малышей к рыбацкой сети. Огибайте тёмные отмели.'
  if(!u.ray)cue=nearby?K('E')+' Сесть на ската':'Спуститесь к кромке воды'
  if(!free&&d.phase!=='ropes'){
   if(!light&&u.ray)cue=K('R')+' Зажмите, чтобы вести выводок'
   if(light&&!d.babies.some(v=>v.lead===u.id)&&!d.babies.every(v=>v.freed))task='Малыши отстали. Подведите блик к белым точкам на карте.'
  }
  if(d.phase==='ropes'){
   const own=d.knots[u.grip],other=d.knots.find(k=>!k.cut&&(k.ready||k.latched))
   const pick=knotNear(d,q,u,'grip'),clip=knotNear(d,q,u,'cut')
   sub='Узлы · '+d.knots.filter(k=>k.cut).length+' / '+d.knots.length
   if(own){
    const pull=testPull(own,q,d.hard)
    task=pull.safe?'Замрите. Друг может расклевать узел сразу. В одиночку дождитесь фиксации.':
     !pull.good?'Тяните в сторону берега. Держитесь ближе к воде.':pull.dist<pull.lo?'Отойдите от узла в зелёную полосу.':'Слишком туго! Вернитесь немного к сети.'
    danger=pull.dist>pull.hi
    bar='<div class="mwTension"><span style="left:'+pct(pull.lo/pull.snap)+';width:'+pct((pull.hi-pull.lo)/pull.snap)+'"></span><i style="left:'+pct(pull.dist/pull.snap)+'"></i></div>'+
     '<div class="mwProgress"><i style="width:'+pct(own.hold)+'"></i></div>'
    cue=pull.safe&&u.ray?K('X')+' Удерживать ската':K('Q')+' Отпустить трос'
   }else if(clip||other){
    const k=clip||other
    task='Трос натянут. У зелёной метки клюньте узел.'+(k.latched?' Осталось '+Math.max(1,Math.ceil((k.latched-now)/1000))+' с.':'')
    cue=K('P')+' Расклевать · '+dist(gap(k.q,q))
   }else{
    task='Подойдите к поплавку и потяните за медное кольцо в сторону берега.'
    if(pick)cue=K('Q')+' Взять кольцо'
   }
  }
 }else if(!inReserve(q)){task='Возвращайтесь к гнезду.'}
 const text=heading(icon,name,sub,task,danger)
 return {text:text+bar,cue}
}
const keys=(d,u,view)=>{
 const list=d.phase==='shade'?[['R','Лист']]:d.phase==='shore'?[['R','Блик'],['F','Взмах'],['P','Поднять']]:d.phase==='hatch'?[['C','Пропустить']]:
  (u.ray?[['WASD','Скат'],['X','Стоп'],['E','Сойти']]:[['E','Скат']])
 if(ridePhases(d.phase)&&!d.trip){
  if(d.phase==='ropes')list.push(['Q','Кольцо'],['P','Узел'])
  else list.push(['R','Блик'])
 }
 if(d.phase!=='hatch')list.push(['C',view?'Камера':'Обзор'],['J','Справка'])
 return list.map(([k,v])=>pair(k,v)).join('')
}
export class WatchHud{
 constructor(m){
  this.m=m;this.root=m.g.overlay.root
  const node=document.createElement('div')
  node.id='watchOverlay';node.hidden=true
  node.innerHTML='<section class="mwMission"></section><div class="mwStats"></div><div class="mwCall"></div>'+
   '<div class="mwKeys"></div><div class="mwNote"></div><div class="mwRadar"><canvas width="412" height="412"></canvas><div></div></div>'+
   '<div class="mwMat"></div>'
  this.root.append(node)
  this.node=node
  for(const name of ['Mission','Stats','Call','Keys','Note','Radar','Mat'])this[name]=node.querySelector('.mw'+name)
  this.scope=new Scope(this.Radar.firstChild)
  this.offer=document.createElement('button')
  this.offer.className='mwOffer';this.offer.hidden=true
  this.root.append(this.offer)
  this.ttl=0;this.next=0
 }
 note(txt,icon='info',duration=2210){
  stamp(this.Note,I(icon,19)+'<b>'+safe(txt)+'</b>')
  this.ttl=this.m.g.now()+duration
  this.Note.hidden=false
 }
 prompt(){
  const m=this.m,{g}=m
  const ok=!m.busy()&&m.free()&&!g.dialog&&!g.story
  const invite=ok&&m.invitation?.phase!=='result'&&m.invitation
  const near=ok&&m.near
  this.offer.hidden=!near&&!invite
  if(this.offer.hidden)return
  this.offer.dataset.do='moon:'+(invite?'enter':'open')
  this.offer.classList.toggle('near',!!near)
  stamp(this.offer,I('moon',22)+'<span><b>'+watchName+'</b><small>'+
   (invite?safe(invite.name)+' зовёт на косу · '+invite.n+' / 6':'Спасение черепашек · 1–6 птиц')+'</small></span>'+K(near?'E':'U'))
 }
 set(panel,active){
  this.node.hidden=!active;this.offer.hidden=true
  this.root.classList.toggle('moon-patrol',active)
  this.root.classList.toggle('moon-menu',!!panel&&active)
  this.node.className=panel?'mwPaperOpen':''
  this.Mat.hidden=!panel;this.next=0
  if(!panel){stamp(this.Mat);this.panelId=''}
  if(!active)this.ttl=0
 }
 panel(){
  const m=this.m,d=m.d
  const key=[d?.sid,m.sheet,m.page,d?.leader,d?.trip,d?.hard,d?.nest,d?.crew.map(u=>u.id+(u.offline?'off':'')).join('.')].join('|')
  if(!d||key===this.panelId)return
  this.panelId=key
  const y=this.Mat.firstChild?.scrollTop||0
  stamp(this.Mat,watchSheet(m))
  if(this.Mat.firstChild)this.Mat.firstChild.scrollTop=y
 }
 update(now){
  const m=this.m,g=m.g,d=m.visual||m.d,u=m.u
  this.Note.hidden=now>this.ttl
  if(!d||!u){this.prompt();return}
  if(m.sheet){this.panel();return}
  if(now<this.next)return
  this.next=now+79
  const q=g.flight.p.toArray(),current=mission(m,d,u,q,now)
  const hatching=d.phase==='hatch'&&!m.skip
  stamp(this.Mission,current.text)
  stamp(this.Call,current.cue)
  stamp(this.Keys,keys(d,u,m.view))
  const n=d.crew.filter(v=>!v.offline).length
  stamp(this.Stats,'<span>'+I('timer',17)+shortTime(now-d.started)+'</span><span>'+I('users-round',17)+n+'</span>'+
   (d.trip?'':'<span>'+I('shell',17)+(d.hard?'Большая вода':'Отлив')+'</span>'))
  this.Radar.hidden=hatching
  this.node.classList.toggle('mwHatch',hatching)
  if(!hatching){
   this.Radar.classList.toggle('open',!!m.overview)
   this.scope.draw(m,d,q,g.flight.yaw,now,m.overview)
   stamp(this.Radar.lastChild,K('Tab')+(m.overview?' Риф наверху':' Вся коса'))
  }
 }
 destroy(){
  this.set('',false);this.node.remove();this.offer.remove()
 }
}
