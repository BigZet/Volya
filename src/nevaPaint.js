import * as T from 'three'
import {V,PI} from './geo'
import {toast,I,K} from './ui'
import {sfx} from './sound'
import {sheet,sheetHit,pigments,paintTool,getDab,handOf} from './nevaPigment'
import {signed} from './nevaGouache'

const {min,max,sin,cos,hypot}=Math
const center=V(sheet.x,sheet.y,sheet.z)
const high=V(),overhead=new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,0,'YXZ'))
function decode(ink){
 const raw=atob(ink||''),out=[]
 for(let i=0;i+3<raw.length;i+=4)out.push(raw.charCodeAt(i)|raw.charCodeAt(i+1)<<8|raw.charCodeAt(i+2)<<16|raw.charCodeAt(i+3)<<24)
 return out
}
function page(){return {ink:[],names:[],done:false,colors:new Set(),paper:new Set()}}
function cover(a,k){
 const b=getDab(k)
 if(b.c!==7){a.colors.add(b.c);a.paper.add((b.u>>6)*10+(b.v>>6))}
 return b
}
function load(data){
 const a=page()
 a.ink=decode(data.ink);a.names=data.names||[];a.done=data.done
 for(const k of a.ink)cover(a,k)
 return a
}
function panel(g){
 const tray=document.createElement('section')
 tray.className='pilot'
 tray.hidden=true
 tray.innerHTML='<div class="rideCard"><header>'+I('palette',20)+'Живые краски</header><div class="rideCount"></div><div class="rideMini"></div></div><footer></footer>'
 g.overlay.root.appendChild(tray)
 const status=tray.querySelector('.rideCount'),mini=tray.querySelector('.rideMini'),keys=tray.querySelector('footer')
 const tag=tray.querySelector('.rideCard')
 tag.style.minWidth='min(234px,36vw)'
 tag.style.padding='10px 15px'
 let old='',was=false
 function toggle(on){
  if(was===on)return
  was=on;tray.hidden=!on
  if(!g.rides.busy())g.overlay.root.classList.toggle('onRide',on)
 }
 function update(a,k,overview,amount){
  const next=[k.color,k.down,k.brush,a.done,min(a.colors.size,3),min(a.paper.size,16),overview,Math.floor(amount*30)].join(',')
  if(next===old)return
  old=next
  const [name,color]=pigments[k.color]
  status.innerHTML='<span style="display:inline-block;width:.92em;height:.92em;background:'+color+';border:1px solid #fff9;border-radius:50%;vertical-align:-.056em;margin-right:.45em"></span>'+(k.down?paintTool[k.brush]+' · '+name:'Лапки подняты')
  const swatches=pigments.map((pair,i)=>{
   const edge=i===k.color?'inset 0 0 0 1px #fff,0 0 0 2px #ffd584':'0 0 0 1px #fffa'
   const text=i===1||i===7?'#291709':'#fff'
   return '<span style="width:clamp(16px,1.62vw,24px);aspect-ratio:1;display:grid;place-items:center;border-radius:50%;box-shadow:'+edge+';font:bold 12px Manrope;color:'+text+';background:'+pair[1]+'">'+(i+1)+'</span>'
  }).join('')
  let hint=amount>0?'Перевернуть лист  ·  '+Math.round(amount*100)+'%':a.done?'Бабочки на свободе':'Для бабочек   ·   '+min(a.colors.size,3)+'/3 цвета   ·   '+min(a.paper.size,16)+'/16 участков'
  mini.innerHTML='<div style="display:flex;gap:6px;margin:12px 0">'+swatches+'</div><p>'+hint+'</p>'
  keys.innerHTML=K('E')+(overview?' Обычный вид':' Вид сверху')+K('Q')+(k.down?' Поднять лапки':' Рисовать')+K('C')+' Кисть'+K('ЛКМ')+' Клякса'+K('⌫')+' Отменить'+K('F')+' В альбом'+K('Del')+' Держать для нового листа'
 }
 return {toggle,update,remove(){toggle(false);tray.remove()}}
}
export function paintDesk(g){
 let desk,ui,a=page(),exhibit=page(),pen={color:0,brush:0,down:false}
 let top=false,blend=0,changing=false,turnTime=0,turnSent=false,open=false
 let next=0,pending=false,ready=0,entered=false,first=0
 const send=(a,i)=>g.send({t:'pigment',a,i})
 const here=()=>{
  const f=g.flight
  if(!desk||!f||f.fly||f.dock||f.seat)return
  return sheetHit(f.p.x,f.p.y,f.p.z)
 }
 const atFrame=()=>!!desk&&!g.flight.fly&&exhibit.ink.length>0&&desk.frameFace.distanceTo(g.flight.p)<2.023
 function begin(w){
  desk=w.paint;ui=panel(g)
 }
 function clear(){
  ui?.remove();ui=desk=null
  a=page();exhibit=page();pen={color:0,brush:0,down:false}
  top=changing=turnSent=open=pending=entered=false
  turnTime=blend=next=ready=first=0
 }
 function receive(m){
  if(!desk||m.t!=='pigment')return
  const {pages,flight}=desk
  const {desk:paper,easel}=pages
  if(m.a==='book'){
   open=true
   a=load(m);exhibit=load(m.show||{})
   paper.reset(a.ink);easel.reset(exhibit.ink,true)
   if(a.done)flight.emerge(a.ink,g.now()-3870)
   else flight.clear()
  }else if(m.a==='palette'){
   if(pen.color!==m.color&&here())sfx('switchboard',0,.269)
   pen={color:m.color,brush:m.brush,down:m.down}
  }else if(m.a==='name')a.names[m.n]=m.name
  else if(m.a==='ink'){
   const k=m.i,q=cover(a,k)
   desk.aim(q,g.t)
   paper.add(k,!a.ink.length);a.ink.push(k);pending=true
  }else if(m.a==='bloom'){
   flight.emerge(a.ink,m.at);a.done=true
   if(g.flight.p.distanceTo(center)<7.69){
    toast('Краски ожили! Бабочки взлетают с бумаги.','palette',3420)
    sfx('power',g.b,.476)
   }
  }else if(m.a==='turn'){
   exhibit=a;a=page()
   easel.reset(exhibit.ink,true);paper.reset([]);flight.clear()
   if(here())toast('Предыдущая картина теперь на мольберте. Рядом с ней F сохранит её в альбом.','palette',4610)
  }else if(m.a==='undo'){
   a.ink=a.ink.filter((k,i)=>i<m.i||handOf(k)!==m.n)
   a.colors.clear();a.paper.clear()
   for(const k of a.ink)cover(a,k)
   paper.reset(a.ink)
  }else if(m.a==='vote'&&g.flight.p.distanceTo(center)<6){
   toast(m.need?.includes(g.id)?m.by+' просит новый лист. Удерживайте Del, чтобы согласиться.':'Ждём согласия художников у стола.','palette',4971)
  }else if(m.a==='empty')toast('У вас пока нет штрихов.','palette',1610)
  else if(m.a==='full')toast('На листе закончилась краска. F в альбом, удерживайте Del для нового листа.','palette',4317)
  return true
 }
 function save(which=false){
  if(g.t<ready)return
  const target=which?exhibit:a
  if(!target.ink.length){toast('Выберите цвет и пройдитесь по листу.','palette',2210);return}
  ready=g.t+1.267
  const texture=which?desk.pages.easel:desk.pages.desk
  const img=signed(texture.tex.image,target.ink,target.names),scene=desk
  img.toBlob(async blob=>{
   if(g.dead||desk!==scene)return
   const ok=await g.darkroom.saveParty(blob,'Живые краски')
   if(ok&&!g.dead){toast('Картина в альбоме  ·  N','palette',2501);sfx('shutter',0,.576)}
  },'image/jpeg',.965)
 }
 function key(e,down){
  const code=e.code
  if(code==='Delete'&&!down)changing=turnSent=false
  if(!desk||!down||e.altKey||e.ctrlKey||e.metaKey||g.dialog||g.story)return
  if(!here()){
   if(code==='KeyF'&&atFrame()){if(!e.repeat)save(true);e.preventDefault();return true}
   return
  }
  const i=/^Digit[1-8]$/.test(code)?+code.at(-1)-1:-1
  if(!['KeyE','KeyQ','KeyC','KeyF','Backspace','Delete'].includes(code)&&i<0)return
  e.preventDefault()
  if(e.repeat)return true
  g.network()
  if(i>=0)send('color',i)
  else if(code==='KeyE'){
   top=!top
   if(top&&!pen.down&&!a.ink.length)send('color',pen.color)
   sfx('switchboard',0,.313)
  }else if(code==='KeyQ')send('lift')
  else if(code==='KeyC')send('brush')
  else if(code==='Backspace')send('undo')
  else if(code==='Delete'){
   if(a.ink.length){turnTime=g.t;changing=true;turnSent=false}
  }else save()
  return true
 }
 function before(input){
  if(!desk||!top)return
  if(input.up||!here()){top=false;return}
  // Keep the pilot's normal heading intact while the table is north up.
  const forward=input.forward,right=input.right,yaw=g.flight.yaw,len=max(1,hypot(forward,right))
  input.right=(cos(yaw)*right+sin(yaw)*forward)/len
  input.forward=(cos(yaw)*forward-sin(yaw)*right)/len
 }
 function camera(dt,busy){
  if(!desk)return
  if(busy||g.story||g.darkroom?.active?.()){top=false;blend=0;return}
  if(!here())top=false
  blend=max(0,min(1,blend+(top?1:-1)*dt*2.7))
  if(!blend)return
  const cam=g.cam,amount=blend*blend*(3-2*blend),f=g.flight
  const height=max(4.21,6.17/cam.aspect)
  const focus=cam.fov+(46-cam.fov)*amount
  high.set(sheet.x-.176,sheet.y+height*.5/Math.tan(46*PI/360),sheet.z-.061)
  cam.position.lerp(high,amount)
  cam.quaternion.slerp(overhead,amount)
  cam.fov=focus;cam.updateProjectionMatrix();cam.updateMatrixWorld()
  if(blend>.216)f.subject=true
 }
 function frame(dt,busy){
  if(!desk)return
  desk.update(g,dt)
  if(!open&&g.t>first&&g.flight.p.distanceToSquared(center)<490){
   first=g.t+2.067;send('open')
  }
  if(pending&&g.t>=next){
   desk.pages.desk.tex.needsUpdate=true
   pending=false;next=g.t+.039
  }
  const at=!!here()&&!busy&&!g.dialog&&!g.story
  ui.toggle(at)
  if(!at){
   changing=turnSent=false
   if(!here())entered=false
   return
  }
  if(!entered){
   g.overlay.label('Рисуйте лапками на ходу. Цвет выбирают в чашках или клавишами 1–8.',4.31)
   entered=true
  }
  const amount=changing?min(1,(g.t-turnTime)/1.452):0
  if(amount===1&&!turnSent){send('turn');turnSent=true;changing=false}
  ui.update(a,pen,top,amount)
 }
 function scan(o,sense){
  if(!desk||here())return
  if(atFrame()){o.pin('paintFrame',desk.frameFace.toArray(),'palette','F   ·   Картина на мольберте','tag');return}
  const d=center.distanceTo(g.flight.p)
  if(d<15||d<53&&sense)o.pin('paintStand',[sheet.x-.179,sheet.y+.262,sheet.z],'palette',d<4.2?'Садитесь на бумагу':'Живые краски','tag')
 }
 function peck(){
  if(here()?.u!==undefined){g.network();send('dab')}
 }
 return {begin,clear,receive,key,before,camera,frame,scan,peck,locked:()=>top,here}
}
