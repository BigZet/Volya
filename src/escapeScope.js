import {I,K,safe,$,action,small,plate,row,pair,tag,text,subhead,status,tabs,tab,track,shell,helpLevel,data,meter,postNames} from './escapeUI'
import {band,alignScope,optics,lensRatio,signalLocations} from './escapeRules.js'
import {records,noteText,sightSplit} from './escapeChart'
import {clamp} from './shared'
import {sfx} from './sound'

let panorama
function prepare(){
 if(!panorama){
  panorama=new Image()
  panorama.src='art/escape-sky.webp'
 }
 return panorama
}
export const makeLens=()=>({x:.48,y:.52,focus:50,zoom:1.35})
function keepInFrame(a){
 a.zoom=clamp(a.zoom,1,6);a.focus=clamp(a.focus,0,100)
 const bx=.5/a.zoom/lensRatio,by=.5/a.zoom
 a.x=clamp(a.x,bx,1-bx);a.y=clamp(a.y,by,1-by)
}
function closest(ctx){
 const {x,local:{lens}}=ctx
 let best=Infinity,current
 for(let i=0;i<3;i++){
  let d=alignScope(x.seed,lens,i)
  const score=d.distance+(x.signals[i]?.226:0)
  if(score<best){best=score;current={i,...d}}
 }
 return current
}
const names=['Маяк','Пёстрая труба','Кирпичный завод']
function controls(ctx){
 const {x,local:c,n}=ctx,read=c.scopeRead??(x.count===3)
 const lens=c.lens??=makeLens()
 const links=band.map((b,i)=>`<button title="${names[i]}" data-do="escape.target.${i}" class="${x.signals[i]?'found':''}" style="--token:${b.color}">${I(x.signals[i]?'circle-check':b.icon,17)}${b.name}</button>`).join('')
 const scale=(key,icon,label,value,low,hi,step,formatted)=>`<label class="esSlider"><span>${I(icon,19)} ${label}</span><input type="range" data-esc-knob="${key}" min="${low}" max="${hi}" step="${step}" value="${value}" aria-label="${label}"><output id="es-${key}">${formatted}</output></label>`
 return tabs(tab('scope','Наведение','telescope',!read),tab('notes','Замеры','notebook-tabs',read),n>1?tab('pencilOpen','Карта','pen-line',false):'')+
 (read?records(ctx)+(n===1?track('К карте на компьютере',['escapePC'],'monitor'):
 status(sightSplit(ctx)?'Передайте картографу столбец «От поста». За столбец «Далее» отвечает дежурный у будильника.':'Продиктуйте расстояния картографу или отправьте кнопкой справа от записи.','radio','ready')):
  text('Перетаскивайте вид в трубе. Поймайте <b>мигающий огонёк</b> в центр. Приблизьте колёсиком и наведите резкость.')+
  `<div class="esLensLinks">${links}</div>`+
  plate(scale('zoom','zoom-in','Кратность',lens.zoom,1,6,.05,lens.zoom.toFixed(1)+'×')+
   scale('focus','focus','Резкость',lens.focus,0,100,1,lens.focus)+
   '<div class="esStatus" id="esLensStatus">'+I('crosshair',17)+'<span>Ищите мерцающие огни</span></div>'+
   meter('esSharp',0),'deep')+
  action('catch','Снять показания','scan-line','primary')+
  `<div class="esAlt">${K('WASD')} вести ${K('Q')}${K('E')} резкость ${K('Пробел')} снять</div>`)
}
export function scopePanel(ctx){
 const {x,local:c}=ctx
 prepare()
 const scene=`<div class="esLensOuter"><div class="esRim"><canvas aria-label="Петербург в подзорной трубе" id="esLens" width="820" height="820"></canvas></div>
 <div class="esCompass">${I('compass',16)} <span id="esBearing">СВ</span><i></i><b>Л-17</b> &nbsp; 6×42</div></div>`
 const focus=band.map((b,i)=>b.name+' '+optics(x.seed,i).target).join(' · ')
 const hints=[
  'Начните на малой кратности. Цветные указатели по краю трубы ведут к огонькам. Перетащите город так, чтобы огонёк был в центре.',
  'Нажмите название здания. Труба повернётся в его сторону. Увеличьте до 4× и двигайте ползунок резкости, пока шкала не станет зелёной.',
  'Зум 4×. Значения резкости у разных зданий различаются. '+focus+'. Совместите середину прицела с огоньком.'
 ]
 return shell(ctx,{
  ico:'telescope',kicker:'Лоджия · подзорная труба',title:'Огоньки над каналом',top:tag(x.count+'/3','radio-tower',x.count===3?'on':''),
  body:pair(scene,controls(ctx)),key:'scope',hints,footer:'Восточная сторона · Санкт-Петербург'
 })
}
function steer(ctx,dx,dy){
 const l=ctx.local.lens
 l.x+=dx/(lensRatio*l.zoom);l.y+=dy/l.zoom
 keepInFrame(l)
}
function bind(ctx,canvas){
 const c=ctx.local,l=c.lens
 canvas.dataset.ready='yes'
 const point=e=>({x:e.clientX,y:e.clientY})
 for(let knob of document.querySelectorAll('[data-esc-knob]')){
  knob.addEventListener('input',e=>{
   e.stopPropagation()
   l[knob.dataset.escKnob]=Number(knob.value)
   keepInFrame(l)
  })
 }
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  l.zoom-=Math.sign(e.deltaY)*.24;keepInFrame(l)
 },{passive:false})
 let last,origin
 canvas.addEventListener('pointerdown',e=>{
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId);origin=last=point(e)
  canvas.classList.add('held')
 })
 canvas.addEventListener('pointermove',e=>{
  if(!last||!canvas.hasPointerCapture(e.pointerId))return
  const now=point(e),w=canvas.getBoundingClientRect().width
  steer(ctx,(last.x-now.x)/w,(last.y-now.y)/w)
  last=now
 })
 canvas.addEventListener('pointerup',e=>{
  if(!origin)return
  if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<4){
   const rect=canvas.getBoundingClientRect()
   steer(ctx,(e.clientX-rect.left)/rect.width-.5,(e.clientY-rect.top)/rect.height-.5)
  }
  last=origin=null;canvas.classList.remove('held')
 })
 canvas.addEventListener('pointercancel',()=>{last=origin=null;canvas.classList.remove('held')})
}
function drawLens(ctx,canvas,t){
 const {x,local:c}=ctx,l=c.lens
 const p=canvas.getContext('2d',{alpha:false}),w=canvas.width,half=w*.5
 const bg=prepare(),sw=bg.width/(l.zoom*lensRatio),sh=bg.height/l.zoom
 const offsets=signalLocations.map(([a,b])=>[(a-l.x)*l.zoom*lensRatio*w,(b-l.y)*l.zoom*w])
 const current=closest(ctx)
 p.save()
 p.fillStyle='#204447';p.fillRect(0,0,w,w)
 p.translate(half,half)
 if(bg.naturalWidth){
  p.imageSmoothingEnabled=true;p.imageSmoothingQuality='high'
  const off=clamp((current.clarity-4)/60,0,1)*clamp((l.zoom-1.7)/1.3,0,1)
  if(off>.025){
   const film=c.film??=document.createElement('canvas')
   if(film.width!==108){film.width=108;film.height=108}
   const fp=film.getContext('2d')
   fp.drawImage(bg,bg.width*l.x-sw/2,bg.height*l.y-sh/2,sw,sh,0,0,108,108)
   p.drawImage(film,-half,-half,w,w)
   p.globalAlpha=1-off*.92
  }
  p.drawImage(bg,bg.width*l.x-sw/2,bg.height*l.y-sh/2,sw,sh,-half,-half,w,w)
  p.globalAlpha=1
 }
 // The focus lamp widens out of focus. No extra full-scene camera pass.
 for(let i=0;i<3;i++){
  const [a,b]=offsets[i],d=Math.hypot(a,b)
  p.save()
  if(d>half*.87&&!x.signals[i]){
   p.rotate(Math.atan2(b,a));p.translate(w*.437,0)
   p.fillStyle=band[i].color;p.strokeStyle='#131b20';p.lineWidth=2.2
   p.beginPath();p.moveTo(13,0);p.lineTo(-8,-13);p.lineTo(-4,0);p.lineTo(-8,13);p.closePath();p.fill();p.stroke()
  }else if(d<half*1.23){
   p.translate(a,b)
   const picked=x.signals[i],q=alignScope(x.seed,l,i)
   const pulse=.5+.5*Math.sin(t*4.7+i*.83)
   const blur=Math.min(61,q.clarity*.82+.56),radius=18+blur+8*l.zoom
   const clr=band[i].color
   if(picked){
    p.strokeStyle='#0c4432';p.fillStyle='#82ffbe'
    p.lineWidth=2.5;p.beginPath();p.arc(0,0,14,0,Math.PI*2);p.fill();p.stroke()
    p.lineWidth=3.5;p.beginPath();p.moveTo(-7,0);p.lineTo(-2,5);p.lineTo(7,-5);p.stroke()
   }else{
    let halo=p.createRadialGradient(0,0,1,0,0,radius)
    halo.addColorStop(0,'#ffffed');halo.addColorStop(.15,clr);halo.addColorStop(.42,clr+'88');halo.addColorStop(1,clr+'00')
    p.globalAlpha=.53+pulse*.47
    p.fillStyle=halo;p.beginPath();p.arc(0,0,radius,0,Math.PI*2);p.fill()
    p.globalAlpha=.8
    p.strokeStyle='#0b352d';p.lineWidth=1.74
    p.beginPath();p.arc(0,0,blur*.48+4*l.zoom,0,Math.PI*2);p.stroke()
    p.strokeStyle=clr;p.lineWidth=2
    p.beginPath();p.arc(0,0,blur*.48+4*l.zoom+1.96,0,Math.PI*2);p.stroke()
    p.fillStyle='#fffad4';p.globalAlpha=.64+pulse*.36
    p.beginPath();p.arc(0,0,Math.max(4,2.2*l.zoom),0,Math.PI*2);p.fill()
   }
  }
  p.restore()
 }
 let edge=p.createRadialGradient(-w*.06,-w*.05,w*.123,0,0,w*.51)
 edge.addColorStop(0,'#e8fdff00');edge.addColorStop(.63,'#19404714');edge.addColorStop(.82,'#0c1a2c25');edge.addColorStop(.96,'#02121b96');edge.addColorStop(1,'#03090cfc')
 p.fillStyle=edge;p.fillRect(-half,-half,w,w)
 for(let pass=0;pass<2;pass++){
  p.lineWidth=pass?1.6:3.4;p.strokeStyle=pass?'#0b181ae6':'#ffffeb88'
  p.beginPath();p.arc(0,0,56,0,Math.PI*2)
  for(let d=0;d<4;d++){
   p.moveTo(61,0);p.lineTo(half,0)
   for(let j=1;j<12;j++){
    const at=62+j*24,h=j%3===0?16:7
    p.moveTo(at,-h);p.lineTo(at,h)
   }
   p.moveTo(0,4);p.lineTo(0,26)
   p.rotate(Math.PI*.5)
  }
  p.stroke()
 }
 p.strokeStyle='#ffeed4c0';p.lineWidth=2
 p.beginPath()
 for(let i=0;i<120;i++){
  p.moveTo(397,0);p.lineTo(i%5?390:380,0);p.rotate(Math.PI/60)
 }
 p.stroke()
 if(current.distance<.072&&!x.signals[current.i]){
  p.strokeStyle=current.ready?'#72ffb3':'#ffcd55';p.lineWidth=4
  p.beginPath();p.arc(0,0,52,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,1-current.clarity/63));p.stroke()
 }
 p.restore()
}
function lensInfo(ctx){
 const {local:c,x}=ctx,l=c.lens,q=closest(ctx)
 let message
 if(x.count===3)message='Все три отметки приняты. Проверьте замеры.'
 else if(q.distance>.30||x.signals[q.i])message='Поверните трубу к цветной стрелке'
 else if(q.distance>.072)message=band[q.i].name+' · сдвиньте огонёк в центр'
 else if(l.zoom<q.minZoom)message='Приблизьте огонёк колёсиком или ползунком'
 else if(q.ready)message='Есть сигнал! Снимайте показания.'
 else message='Поймайте резкость. Смотрите на шкалу.'
 data('#es-zoom',l.zoom.toFixed(1).replace('.',',')+'×');data('#es-focus',Math.round(l.focus))
 for(const k of ['zoom','focus']){
  const knob=$('[data-esc-knob="'+k+'"]')
  if(knob&&+knob.value!==l[k])knob.value=l[k]
 }
 data('#esBearing',Math.round(64+Math.atan((l.x-.5)*1.68)*180/Math.PI)+'°')
 data('#esLensStatus span',message)
 const el=$('#esLensStatus')
 if(el)el.classList.toggle('ready',q.ready)
 const bar=$('#esSharp')
 if(bar){
  const pct=clamp(1-q.clarity/62,0,1)*clamp(1.35-q.distance*4.1,0,1)*clamp(l.zoom/q.minZoom,0,1)
  bar.style.width=pct*100+'%';bar.style.background=q.ready?'var(--es-aqua)':''
 }
 const btn=$('[data-do="escape.catch"]')
 if(btn){btn.classList.toggle('esHot',q.ready);btn.disabled=x.count===3}
}
export function scopeFrame(ctx,dt){
 const node=$('#esLens')
 if(!node)return
 const {local:c,held}=ctx,l=c.lens
 if(!node.dataset.ready)bind(ctx,node)
 const key=a=>Number(held.has(a))
 const dx=key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft'),dy=key('KeyS')+key('ArrowDown')-key('KeyW')-key('ArrowUp')
 l.focus=clamp(l.focus+dt*(key('KeyE')-key('KeyQ'))*47,0,100)
 l.zoom=clamp(l.zoom+dt*(key('Equal')-key('Minus'))*2.4,1,6)
 steer(ctx,dx*dt*.62,dy*dt*.62)
 // Quantize the mount, only while there are other birds in the flat.
 if(ctx.n>1&&ctx.g.t>(c.panReady||0)){
  const u=Math.round(l.x*255),v=Math.round(l.y*255)
  if(u!==c.panU||v!==c.panV||ctx.g.t>c.panKeep){
   c.panReady=ctx.g.t+.169;c.panKeep=ctx.g.t+2.44;c.panU=u;c.panV=v
   ctx.send('pan',[u,v])
  }
 }
 if(ctx.g.t-(c.lastLens||0)>.027||!node.dataset.drawn){
  c.lastLens=ctx.g.t;node.dataset.drawn='yes'
  drawLens(ctx,node,ctx.g.t);lensInfo(ctx)
 }
}
export function scopeClick(ctx,op,value){
 const {x,local:c,send,paint}=ctx,l=c.lens
 if(op==='scope'||op==='notes'){c.scopeRead=op==='notes';paint();return}
 if(op==='target'){
  const i=+value,target=optics(x.seed,i)
  l.zoom=2.25
  l.x=target.x+.043/lensRatio;l.y=target.y+.057
  keepInFrame(l);sfx('latch',0,.43);return
 }
 if(op==='share'){ctx.say(noteText(x,+value,true,sightSplit(ctx)));return}
 if(op==='catch'){
  const q=closest(ctx)
  if(!q.ready||x.signals[q.i]){
   sfx('fail',0,.42)
   $('#esLensStatus')?.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:180})
   return
  }
  c.scopeRead=x.count===2
  send('read',{i:q.i,x:l.x,y:l.y,zoom:l.zoom,focus:l.focus})
 }
}
export function scopeKey(ctx,code,down){
 if(code==='Space'){
  if(down)scopeClick(ctx,'catch');return true
 }
 return ['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyS','KeyW','KeyQ','KeyE','Minus','Equal'].includes(code)
}
