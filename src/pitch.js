import * as T from 'three'
import {group,lathe,rod,cyl,mat,flat,pipe,label,mesh,V,oval,box,ring,pack,PI,TAU,ao,grid,glow} from './geo'
import {sides,goalColor,field} from './pitchRules'
import {sites,clamp} from './shared'
import {$,I,K,sub,title,btn,toast,safe,mmss,prefs} from './ui'
import {sfx} from './sound'
import {toward} from './flight'
const {sin,cos,max,min,abs,atan2,hypot}=Math
const {x:X,z:Z,r,net,bar,half,deep,floor}=field
const theme=goalColor.map(s=>Number('0x'+s.slice(1)))
function vacuum(parent,i){
 const rob=group(parent)
 const body=group(rob),k=theme[i]
 const dark=mat(0x132126,.47,.208)
 cyl(body,0,.051,0,.179,.074,dark,42)
 cyl(body,0,.085,0,.177,.022,k,42,.168)
 cyl(body,0,.096,0,.159,.009,0xe7e7dc,42)
 cyl(body,0,.111,0,.028,.023,dark,19)
 ring(body,.011,.113,0,.033,.0031,k,19).rotation.x=-PI*.5
 for(let s of [-1,1]){
   oval(body,.164,.079,s*.056,.017,.023,.026,flat(0xfbffdc),14)
   oval(body,.18,.08,s*.056,.008,.012,.013,dark,10)
   box(body,.126,.098,s*.059,.013,.008,.046,dark).rotation.y=-s*.62
 }
 const sweep=group(rob,.014,.012,.03)
 for(let i=0;i<7;i++){
  const a=i*TAU/7
  const whisk=group(sweep)
  whisk.rotation.y=a
  for(let n=-2;n<=2;n++)rod(whisk,[.131,.001,0],[.222,.002,.057+n*.007],.0037,dark,5)
 }
 pack(sweep);pack(body);ao(rob,0,.001,0,.606,.656,.67)
 return {rob,sweep}
}
function fieldModel(w){
 const g=group(w.live,X,floor,Z)
 const parts=group(g)
 const cream=mat(0xf7e6b4),metal=mat(0x7d4430,.62,.2)
 for(let sign of [-1,1]){
  const side=sign===-1?0:1,color=theme[side]
  const netting=group(parts,sign*half,0,0)
  netting.scale.x=sign
  for(let n of [-1,1]){
   const l=group(netting,0,0,n*net)
   rod(l,[0,0,0],[0,bar,.0],.018,color,15)
   pipe(l,[[.213,.017,0],[.151,bar-.045,0],[.122,bar,0],[0,bar,0]],.011,0xf4efca)
   for(let k=0;k<5;k++){
    const book=group(l,-.03,.037+.047*k,n*.087)
    book.rotation.y=.159*sin(k+n)
    box(book,0,0,0,.217,.046,.129,k%2?0x1c3635:color,.004)
    box(book,.004,.001,0,.221,.034,.117,0xefdec3,.004)
   }
   for(let j=1;j<=7;j++){
    rod(l,[.013,j*.052,0],[.216-j*.011,j*.052,0],.0024,cream,4)
   }
  }
  rod(netting,[0,bar,-net],[0,bar,net],.022,color,14)
  for(let j=0;j<=18;j++){
   const z=(j/9-1)*net
   pipe(netting,[[0,bar,z],[.106,bar-.017,z],[.177,.208,z],[.209,.035,z]],.00258,cream,8,4)
  }
  for(let i=0;i<8;i++){
   rod(netting,[.206-i*.012,.043+i*.051,-net],[.206-i*.012,.043+i*.051,net],.0026,cream,4)
  }
  for(let j=-1;j<=1;j+=2){
   const rail=group(parts,sign*half*.5,.032,j*deep)
   box(rail,0,0,0,half,.055,.026,color,.008)
   for(let i=-6;i<7;i++)box(rail,i*.184,.006,0,.032,.05,.027,0xe5deb9,.004)
   box(parts,sign*half,.032,j*(deep+net)*.5,.033,.068,deep-net,color,.008)
   box(parts,sign*(half-.32),.003,j*(net+.167),.64,.002,.022,color)
  }
  box(parts,sign*(half-.639),.003,0,.021,.002,(net+.167)*2,color)
 }
 box(parts,0,.002,0,.014,.002,deep*2,0xf4e9c4)
 ring(parts,0,.003,0,.472,.009,0xebe5ca,42).rotation.x=-PI*.5
 cyl(parts,0,.004,0,.043,.005,0xebe5ca,17)
 pack(parts)
 const bots=[0,1].map(i=>vacuum(g,i)),aim=group(g)
 const shine=flat(0xffdf6d)
 cyl(aim,.293,.013,0,.011,.275,shine,10).rotation.z=-PI*.5
 cyl(aim,.468,.013,0,.05,.15,shine,12,.001).rotation.z=-PI*.5
 pack(aim)
 const circles=Array.from({length:6},()=>{
  let c=ring(g,0,.002,0,.139,.011,flat(0xff6bba),36);c.rotation.x=-PI*.5;return c
 })
 g.visible=false
 return {g,bots,aim,circles}
}
const word=side=>'<strong style="color:'+goalColor[side]+'">'+sides[side]+'</strong>'
export function pitch(g){
 let fieldModelLocal=null,board=null,groupUI=document.createElement('div')
 groupUI.className='pitchHUD';groupUI.hidden=true;g.overlay.root.append(groupUI)
 let next=V(),ang=0,charge=null,until=0,news='',hitTime=0,auto=true,lodged='',face=0,peckAt=0
 const side=()=>board?.team?.[g.id]
 const busy=()=>side()!==undefined
 function release(){
  g.overlay.root.classList.remove('pitchLive')
  groupUI.hidden=true
  if(g.flight){g.flight.inMatch=false;g.flight.precise=false}
  charge=null;until=0;lodged=''
 }
 function clear(){release();board=null;fieldModelLocal=null}
 function load(w){
  if(w.zone||!w.ball)return
  w.ballPhysics=true
  fieldModelLocal=fieldModel(w)
 }
 function receive(m){
  if(m.t==='pitch'){
   const live=busy();board=m.board
   if(!board){release();return}
   const [x,y,z]=board.ball
   next.set(x+X,y,z+Z)
   if(live&&!busy())release()
   if(!live&&busy()){
    if(g.dialog==='pitch')g.dismiss()
    groupUI.hidden=false;g.overlay.root.classList.add('pitchLive')
    auto=true;ang=side()?PI:0;lodged=''
   }
   return
  }
  if(m.t==='pitchSpawn'&&g.flight){
   if(g.dialog)g.dismiss()
   const f=g.flight
   f.reset(m.point)
   f.heading=m.side?PI*.5:-PI*.5;ang=m.side?PI:0
   f.yaw=0;f.pitch=-.378
   g.network()
   return
  }
  if(!board)return
  if(m.t==='pitchFrame'){
   board.ball=m.ball;board.robots=m.robots
   let [x,y,z]=board.ball
   next.set(x+X,y,z+Z)
  }
  if(m.t==='pitchHit'){
   if(busy()||g.flight?.p.distanceTo(next)<4)sfx('ball',0,.823)
   g.effects?.burst(next,'puff',1,4,.57)
   hitTime=g.t
  }
  if(m.t==='pitchGoal'){
   if(busy()||g.flight?.p.distanceTo(next)<4)sfx('catch')
   g.effects?.burst(next,'sun',1,19,1.34)
   news=m.scorer?'Гол!  ·  '+safe(g.players.get(m.scorer)?.name||'Птица'):'Гол!  ·  '+sides[m.team]
   until=g.t+2.04
  }
 }
 function aimAngle(){
  if(!auto)return -g.flight.yaw-PI/2
  const f=g.flight,d=side()?-1:1
  if(g.keys.has('KeyA')||g.keys.has('KeyD')||g.keys.has('KeyW')||g.keys.has('KeyS'))return ang
  const dx=X-next.x+half*d
  return atan2(Z-next.z,dx)
 }
 function shoot(passing=false,force=.38){
  if(g.t-peckAt<.235)return
  peckAt=g.t
  const p=g.flight.p,b=next
  if(hypot(p.x-b.x,p.z-b.z)>.515||abs(p.y+.119-b.y)>.409){
    g.overlay.label('Подбегите ближе к клубку',1.3);return
  }
  g.network()
  g.send({t:'pitchShoot',aim:aimAngle(),pass:passing,force})
 }
 function key(e,down){
  if(!busy()||g.dialog||g.story)return
  const k=e.code
  if(!['KeyE','KeyF','KeyR','KeyP','KeyV','KeyQ','KeyZ'].includes(k))return
  e.preventDefault()
  if(e.repeat)return true
  if(k==='KeyE'){
   if(down){charge=g.t}
   else if(charge!==null){shoot(false,clamp(.18+(g.t-charge)*1.18,0,1));charge=null}
  }else if(down){
   if(k==='KeyF')shoot(true,.072)
   if(k==='KeyP')shoot()
   if(k==='KeyV'){auto=!auto;g.flight.yaw=-ang-PI/2;g.flight.center=null;g.flight.pitch=-.392;g.flight.orbit=0}
   if(k==='KeyR')g.send({t:'pitchExit'})
  }
  return true
 }
 function before(dt,keys){
  if(!busy())return
  const f=g.flight
  f.inMatch=true
  if(auto){
   const dx=keys.right,dz=-keys.forward
   if(abs(dx)+abs(dz)>.01)ang=atan2(dz,dx)
   const tr=hypot(dx,dz)>0?1:0
   f.yaw=-ang-PI*.5;f.pitch=-.172;keys.forward=tr;keys.right=0
   f.heading=toward(f.heading,f.yaw,18,dt)
  }
 }
 function camera(dt){
  if(!busy()||!auto||g.story)return
  let c=g.cam
  c.position.set(X,3.21,Z+.56)
  c.lookAt(X,0,Z)
  c.fov=2*Math.atan(max(.559,.988/c.aspect))*180/PI
  c.updateProjectionMatrix()
  g.flight.subject=true
 }
 function hud(f){
  const now=g.now(),left=Math.max(0,board.end-now),score=board.score,ready=now-board.starts
  const i=side(),winner=board.winner
  let tip=winner!==undefined?(winner<0?'Ничья':winner===i?'Победа!':'Матч окончен'):ready<=0?'Старт через '+Math.ceil(-ready*.001):until>g.t?news:'Забейте в ворота '+(i?'слева':'справа')+'  ·  До трёх голов'
  const key=tip+Math.floor(left*.001)+score.join(' ')+Number(auto)+String(charge)
  if(lodged!==key){
    lodged=key
    groupUI.innerHTML='<div>'+[0,1].map(j=>word(j)+(i===j?'<small>Вы</small>':'')+'<b>'+score[j]+'</b>').join('<time>'+mmss(left)+'</time>')+'</div><p>'+tip+'</p>'+
    (charge===null?'':'<aside><i></i></aside>')+
    '<footer>'+K('E')+' Удар с замахом  '+K('ЛКМ')+' Клюнуть  '+K('F')+' Пас  '+K('V')+(auto?' С поля ':' Вид сверху ')+K('R')+' Уйти</footer>'
  }
  if(charge!==null){
   const stripe=groupUI.querySelector('aside i')
   stripe?.style.setProperty('transform','scaleX('+clamp(.18+(g.t-charge)*1.18,0,1)+')')
  }
 }
 function frame(dt){
  const ground=fieldModelLocal
  if(!ground)return
  const f=g.flight,w=g.world,p=w.ball
  ground.g.visible=!!board
  if(!board){
   if(w.pitchUsed){
    p.scale.setScalar(1);p.position.set(-1.25,.139,-1.25)
    w.ballShadow.position.set(-1.25,.017,-1.25);w.pitchUsed=false
   }
   return
  }
  w.pitchUsed=true
  const {g:root,bots,circles,aim}=ground
  p.scale.setScalar(.694)
  const [x,y,z,dx,dy,dz]=board.ball
  if(p.position.distanceToSquared(next)>.99)p.position.copy(next)
  else p.position.lerp(next,1-Math.exp(-29*dt))
  p.rotateOnWorldAxis(V(0,0,1),-dx*dt/r)
  p.rotateOnWorldAxis(V(1,0,0),dz*dt/r)
  w.ballShadow.position.set(p.position.x,.017,p.position.z)
  for(let i=0;i<2;i++){
   const data=board.robots?.[i]
   let {rob,sweep}=bots[i]
   rob.visible=!!data
   if(!data)continue
   rob.position.lerp(V(data[0],0,data[1]),1-Math.exp(-18*dt))
   rob.rotation.y=toward(rob.rotation.y,-data[2],9.582,dt)
   sweep.rotation.y=g.t*18
  }
  let j=0
  for(let [id,team]of Object.entries(board.team)){
   const actor=g.players.get(id)?.actor
   if(!actor||j>=circles.length)continue
   const point=actor.obj.position,e=circles[j++]
   e.visible=true;e.position.set(point.x-X,.012,point.z-Z)
   e.scale.setScalar(id===g.id?1.13:1)
   e.material.color.setHex(theme[team])
  }
  for(;j<circles.length;j++)circles[j].visible=false
  aim.visible=busy()&&p.position.distanceTo(f.p)<.528
  if(!busy())return
  if(aim.visible){
   aim.position.set(x,.007,z)
   aim.rotation.y=-aimAngle()
   aim.scale.x=charge===null?.862:1+.852*clamp((g.t-charge)*1.2,0,1)
  }
  hud(f)
 }
 function panel(id){
  if(id!=='pitch')return
  const players=[...g.players.values()]
  const choices=sides.map((name,i)=>{
   const list=players.filter(p=>board?.team[p.id]===i).map(p=>safe(p.name))
   return '<button data-do="kickoff'+i+'">'+word(i)+'<small>'+(list.length?list.join(', '):'Играть за эту команду')+'</small></button>'
  }).join('')
  return [title('circle-dot','Кубок дивана','Футбол в гостиной')+'<p>Забейте три гола клубком. Толкайте его грудью, бейте клювом или зажмите E для сильного удара. Когда игрок отпустит E, клубок полетит по стрелке. Клавиша F отдаёт пас.</p>'+
   '<div class="pitchPick">'+choices+'</div><p class="caption">Если соперников нет, вторые ворота займёт робот-пылесос. Друг может заменить его во время матча. Команды до трёх игроков.</p>','medium']
 }
 function click(id){
  if(!id?.startsWith('kickoff'))return
  g.use('ball',Number(id.slice(-1)))
  return true
 }
 return {key,load,clear,receive,busy,verb:id=>id==='ball'?'Кубок дивана':null,frame,camera,panel,click,before,peck(){if(busy()){shoot();return true}},hide(){return busy()}}
}
