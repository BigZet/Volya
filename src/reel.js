import {V} from './geo'
import {I,K,$,safe,toast,square,face,prefs} from './ui'
import {clamp} from './shared'
import {sfx} from './sound'
import {Take} from './poseTape'
import {CineCamera,viewNames} from './reelCamera'
import {clipType,recorder} from './reelClip'
const rate=[.125,.25,.5,1]
const phaseNames=['На земле','Шаг','Взмах','Планирование','Посадка','На опоре','Глиссирование','Лазание','Бочка','Свеча']
const shade=['#66857f','#85bfba','#ffbf4a','#59d9dd','#ee8867','#a1b47d','#5597e2','#f496d2','#9d8aed','#df9e4e']
const {abs,min,max}=Math
const clock=t=>String(Math.floor(t)).padStart(2,'0')+','+String(Math.floor((t+.0001)%1*100)).padStart(2,'0')
const clamp01=x=>clamp(x,0,1)
const blank=()=>({left:0,right:0,cursor:0,run:false,rate:2})
export function reel(g){
 const tape=new Take()
 let shot,stage,range=blank(),pilot='',drag,flash=false,film=null,making=false,last=-1,ready=false
 let pending=false,ruler='',label=''
 const origin=V(),visible=new Map(),placed=[]
 const choice=()=>g.players.get(pilot)
 const busy=()=>g.story||g.mount||g.party?.busy()||g.town?.busy()||g.pitch?.busy?.()||g.trapeze?.riding?.()||g.darkroom?.active()
 const open=()=>g.dialog==='replay'
 const now=()=>tape.duration
 const can=()=>!busy()&&tape.actors.has(g.id)&&now()>.44
 function record(){
  if(!g.active||g.story||g.dialog||g.party.busy()||g.raid?.busy?.())return
  tape.record(g)
 }
 function reset(){
  if(film)film.stop(true)
  film=null;pending=making=ready=flash=false
  stage=null;drag=null;shot=null;tape.clear()
  document.body.classList.remove('cutting')
 }
 function enter(){
  if(!can()){
   toast(busy()?'Закончите занятие, чтобы посмотреть повтор.':'Подвигайтесь немного, чтобы записать первый кадр.','film',2200)
   return
  }
  ready=false;last=-1;label=ruler='';pilot=g.id
  range={left:0,right:now(),cursor:0,run:true,rate:2}
  const typed=tape.slice(pilot)
  for(let i=typed.length-1;i>=0;i--){
   const event=typed[i]
   if(event.cut&&event.from>0&&now()-event.from>.73){range.left=event.from;break}
  }
  range.cursor=range.left
  shot=new CineCamera(g)
  shot.set(0)
  g.show('replay')
  document.body.classList.add('cutting')
  bind()
  line()
  ready=true
  g.originMenu=false
 }
 function dismiss(id){
  if(id!=='replay')return
  if(film)film.stop(true)
  document.body.classList.remove('cutting')
  g.clearLook()
  film=null;pending=making=flash=ready=false;stage=null;shot=null
  g.lastTime=performance.now()
 }
 function panel(id){
  if(id!=='replay')return
  const p=choice()
  const speed=rate.map((n,k)=>'<button data-do="rvSpeed'+k+'">'+(k===0?'⅛':k===1?'¼':k===2?'½':'1')+'×</button>').join('')
  let cameras=viewNames.map((name,i)=>'<button data-do="rvCam'+i+'">'+K(i+1)+(i===4?'Штатив':name)+'</button>').join('')
  const video=!!clipType(g.canvas)
  const html='<div class="rv-drag" aria-label="Вращение камеры"></div><div class="rv-head">'+
   '<div class="rv-log"><strong>'+I('film',20)+' Повтор</strong><span>Последние '+String(now().toFixed(1)).replace('.',',')+' с</span></div>'+
   '<button class="rv-name" data-do="rvNext" title="Сменить птицу · Tab"></button>'+
   '<div class="rv-info"><b></b><small></small></div></div>'+
   '<div class="rv-ctrl"><div class="rv-opt"><div class="rv-cams">'+cameras+'</div>'+
   '<div class="rv-export">'+square('rvMin','eye-off','Скрыть панель · H')+
   '<button data-do="rvPhoto" title="Сохранить кадр в альбоме N · O">'+I('camera')+'<span>В альбом</span></button>'+
   (video?'<button data-do="rvMovie" title="Скачать фрагмент без звука">'+I('video')+'<span>Скачать видео</span></button>':'')+'</div></div>'+
   '<div class="rv-track"><button data-do="rvPlay" title="Воспроизвести или поставить на паузу · Пробел"></button>'+
   '<div class="rv-center"><div class="rv-progress"><div class="rv-path"></div><i class="rv-span"></i><b class="rv-headpin"></b></div>'+
   '<input type="range" min="0" max="1" step=".0001" value="0" aria-label="Время повтора" class="rv-time">'+
   '<div class="rv-keys"><div class="rv-read"><strong>00,00</strong><i> / '+clock(now())+' с</i></div>'+
   '<div class="rv-slice"><button data-do="rvIn">[ Начало</button><button data-do="rvAll">Весь</button><button data-do="rvOut">Конец ]</button></div></div></div>'+
   '<div class="rv-speed">'+speed+'</div></div>'+
   '<small class="rv-help"><span>Вращайте мышью · Колесо приближает · ↑ ↓ высота · ← → по кадрам</span><span>Стая продолжает играть</span></small></div>'+
   '<button data-do="rvMin" class="rv-back">'+I('eye',18)+' Показать панель</button><div class="rv-out">'+I('circle-dot',17)+' Запись</div>'
  return [html,'']
 }
 function bind(){
  stage=$('.dialog-replay')
  if(!stage)return
  const glass=stage.querySelector('.rv-drag')
  glass.oncontextmenu=e=>e.preventDefault()
  glass.onpointerdown=e=>{
   e.preventDefault()
   glass.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,right:e.button===2,id:e.pointerId}
   glass.classList.add('rv-moving')
  }
  glass.onpointermove=e=>{
   if(drag?.id!==e.pointerId||!shot)return
   shot.drag(e.clientX-drag.x,e.clientY-drag.y,drag.right)
   drag.x=e.clientX;drag.y=e.clientY
  }
  glass.onlostpointercapture=()=>{drag=null;glass.classList.remove('rv-moving')}
  glass.onwheel=e=>{e.preventDefault();shot?.wheel(e.deltaY)}
  const input=stage.querySelector('.rv-time')
  input.oninput=e=>{
   e.stopPropagation()
   move(+input.value*now())
  }
  input.onpointerdown=()=>{if(!making)range.run=false}
 }
 function line(){
  if(!stage||!choice())return
  const p=choice()
  const name=stage.querySelector('.rv-name')
  name.innerHTML=face(p.bird,'',p.skin)+'<span>'+safe(p.name)+'</span>'+(tape.actors.size>1?I('rotate-cw',15):'')
  name.disabled=tape.actors.size<2
  const events=tape.slice(pilot)
  const start=events[0]?.from||0
  if(range.cursor<start)range.cursor=start
  range.left=max(start,range.left)
  if(range.right<=range.left+.1)range.right=now()
  const pieces=events.map((q,i)=>{
   const end=events[i+1]?.from??now()
   return '<i style="left:'+(100*q.from/now())+'%;width:'+(100*(end-q.from)/now())+'%;background:'+shade[q.mode]+'" title="'+phaseNames[q.mode]+'"></i>'
  })
  stage.querySelector('.rv-path').innerHTML=pieces.join('')
  stage.querySelector('.rv-time').min=start/now()
  ruler=label=''
 }
 function sync(pose){
  const progress=range.cursor/now()
  const code=[range.left,range.right,range.run,range.rate,shot.mode,making].join()
  if(code!==ruler){
   ruler=code
   stage.classList.toggle('rv-saving',making)
   const play=stage.querySelector('[data-do="rvPlay"]')
   play.innerHTML=I(range.run?'pause':'play',19);play.setAttribute('aria-label',range.run?'Пауза':'Играть')
   const record=stage.querySelector('[data-do="rvMovie"]')
   if(record)record.innerHTML=making?I('square')+'<span>Закончить</span>':I('video')+'<span>Скачать видео</span>'
   for(let [i,el]of Array.from(stage.querySelectorAll('.rv-speed button')).entries())el.classList.toggle('chosen',i===range.rate)
   for(let [i,el]of Array.from(stage.querySelectorAll('.rv-cams button')).entries())el.classList.toggle('chosen',i===shot.mode)
   stage.style.setProperty('--from',(100*range.left/now())+'%')
   stage.style.setProperty('--to',(100*range.right/now())+'%')
   stage.querySelector('[data-do="rvIn"]').textContent='[ '+clock(range.left)
   stage.querySelector('[data-do="rvOut"]').textContent=clock(range.right)+' ]'
  }
  if(last!==progress){
   stage.style.setProperty('--at',(progress*100).toFixed(4)+'%')
   stage.querySelector('.rv-time').value=String(progress)
   stage.querySelector('.rv-read strong').textContent=clock(range.cursor)
   last=progress
  }
  const pace=Math.round(pose.speed*3.6),altitude=(pose.y-g.flight.limits[1]).toFixed(1).replace('.',',')
  const s=pose.mode+'-'+pace+'-'+altitude
  if(label!==s){
   label=s
   stage.querySelector('.rv-info b').textContent=phaseNames[pose.mode]
   stage.querySelector('.rv-info small').textContent=pace+' км/ч · '+altitude+' м'
   stage.style.setProperty('--phase',shade[pose.mode])
  }
 }
 function minimum(){return max(0,tape.slice(pilot)[0]?.from||0)}
 function move(to){
  if(making)return
  range.run=false
  const next=clamp(to,minimum(),now())
  if(next<range.left||next>range.right){range.left=minimum();range.right=now()}
  if(abs(next-range.cursor)>.238)shot.jump=true
  range.cursor=next
 }
 function finish(){
  if(!making)return
  making=false;pending=false
  film?.stop();film=null
  range.run=false
 }
 function movie(){
  if(making){finish();return}
  if(!clipType(g.canvas))return
  making=pending=true;range.cursor=range.left;range.run=true
  shot.jump=true
 }
 function capture(){
  if(flash){
   flash=false
   const player=choice(),subject=player?.name||'Стая'
   const where=player?.actor?.obj.position.toArray()
   g.canvas.toBlob(async blob=>{
    const yes=await g.darkroom.saveParty(blob,'Повтор · '+subject,where,player)
    if(yes)toast('Кадр из повтора в альбоме · N','camera',1864)
   },'image/jpeg',.951)
   sfx('shutter',0,.52)
  }
  if(pending){
   pending=false
   try{
    film=recorder(g.canvas,ok=>{
     if(g.dead)return
     if(!ok){making=false;film=null}
     toast(ok?'Видео сохранено в загрузках':'Браузер не смог записать видео.',ok?'video':'info',2660)
    })
   }catch{
    making=false;film=null
    toast('Выберите другой браузер для записи видео.','video',2200)
   }
  }
 }
 function click(id){
  if(id==='replay'){enter();return true}
  if(!open()||!stage||!id.startsWith('rv'))return
  if(making&&!['rvMovie','rvMin','rvPhoto'].includes(id))return true
  const t=range.cursor
  switch(id){
   case'rvPlay':
    if(range.cursor>=range.right-.004){range.cursor=range.left;shot.jump=true}
    range.run=!range.run
    break
   case'rvAll':range.left=minimum();range.right=now();break
   case'rvIn':range.left=min(range.right-.145,t);break
   case'rvOut':range.right=max(range.left+.145,t);break
   case'rvMin':stage.classList.toggle('rv-min');break
   case'rvMovie':movie();break
   case'rvPhoto':flash=true;break
   case'rvNext':{
    const options=Array.from(tape.actors.keys()).filter(id=>g.players.get(id)?.actor===tape.actors.get(id).actor&&tape.slice(id).length)
    const n=options.indexOf(pilot)
    if(options.length){
     pilot=options[(n+1)%options.length];shot.set(shot.mode)
     range.left=0;range.right=now();line()
    }
    break
   }
   default:
    if(id.startsWith('rvSpeed'))range.rate=+id.at(-1)
    if(id.startsWith('rvCam'))shot.set(+id.at(-1))
  }
  return true
 }
 function key(e,down){
  const code=e.code
  if(!down||e.altKey||e.ctrlKey||e.metaKey)return
  if(!g.dialog&&!g.story&&code==='Digit5'&&!e.repeat&&!g.party?.busy()&&!g.raid?.busy()&&!g.rides?.painting?.()){
   e.preventDefault();enter();return true
  }
  if(!open())return
  e.preventDefault()
  if(e.repeat&&!code.startsWith('Arrow'))return true
  if(code==='Escape'){g.dismiss();return true}
  if(!shot)return true
  if(/^Digit[1-5]$/.test(code)){click('rvCam'+(+code.at(-1)-1));return true}
  if(code==='ArrowLeft'||code==='ArrowRight'){
   const factor=code==='ArrowLeft'?-1:1
   move(range.cursor+factor*(e.shiftKey?.333:1/60))
  }else if(code==='ArrowUp'||code==='ArrowDown'){
   shot.drag(0,code==='ArrowUp'?23:-23,true)
  }else{
   const action={Tab:'rvNext',KeyO:'rvPhoto',KeyH:'rvMin',Space:'rvPlay',BracketLeft:'rvIn',BracketRight:'rvOut',KeyV:'rvMovie'}[code]
   if(action)click(action)
  }
  return true
 }
 function screen(dt){
  if(!ready||!stage?.isConnected||!shot){if(open())g.dismiss();return}
  if(!choice()||choice().actor!==tape.actors.get(pilot)?.actor){
   if(making)finish()
   if(!g.players.get(g.id)?.actor||g.players.get(g.id)?.actor!==tape.actors.get(g.id)?.actor){g.dismiss();return}
   pilot=g.id;line();shot.set(0)
  }
  if(g.party?.busy()||g.town?.busy()){g.dismiss();return}
  if(range.run&&!pending){
   range.cursor+=min(dt,.092)*rate[range.rate]
   if(range.cursor>=range.right){
    if(making){range.cursor=range.right;finish()}
    else {range.cursor=range.left;shot.jump=true}
   }
  }
  const frame=tape.locate(range.cursor)
  if(!frame){g.dismiss();return}
  let pose
  visible.clear();placed.length=0
  // Temporarily pose the same actors for a single render. Restore everything
  // before the next packet or control tick so the server never sees a replay.
  const bill=g.bill?.visible,fx=g.effects?.g?.visible
  try{
   for(let [id,p]of g.players){
    if(!p.actor)continue
    const a=tape.actors.get(id)
    if(!a||p.actor!==a.actor||a.from>frame.left||g.party.hidden(id)){
     visible.set(p.actor.obj,p.actor.obj.visible)
     p.actor.obj.visible=false
     if(p.shade){visible.set(p.shade,p.shade.visible);p.shade.visible=false}
     continue
    }
    placed.push(a)
    const result=a.apply(frame)
    if(id===pilot)pose=result
   }
   if(!pose){if(making)finish();g.dismiss();return}
   if(g.bill)g.bill.visible=false
   if(g.effects?.g)g.effects.g.visible=false
   origin.set(pose.x,pose.y,pose.z)
   g.world.update(frame.t,0,g.s,origin,frame.now)
   const cam=shot.shoot(pose,choice(),dt)
   g.optic.draw(g.world.scene,cam,shot.mode===3&&prefs.depth?choice().actor:null,1.376)
   capture()
   sync(pose)
  }finally{
   for(const a of placed)a.restore()
   for(let [o,v]of visible)o.visible=v
   if(g.bill)g.bill.visible=bill
   if(g.effects?.g)g.effects.g.visible=fx
  }
 }
 return {record,screen,click,key,panel,dismiss,clear:reset}
}
