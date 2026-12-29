import {Vector3,MathUtils} from 'three'
import {labHz,labChapter} from './flightLabMotion'
const {abs,min,max,round}=Math
const {clamp}=MathUtils
const blue='#74e9ef',amber='#ffce78',petal='#ff998c',fog='#e1ecec',edge='#021a23cb'
const lengths=[.005,.01,.02,.025,.05,.1,.2,.4,.5,1]
const point=new Vector3()
export const degrees=x=>round(x*180/Math.PI)+'°'
export const decimal=(x,d=1)=>x.toFixed(d).replace('.',',')
export const seconds=i=>decimal(i/labHz,2)+' с'
const metres=x=>x<.01?round(x*1000)+' мм':x<1?decimal(x*100,x*100%1>.001?1:0)+' см':decimal(x,1)+' м'
const stroke=(c,color,w)=>{c.lineWidth=w;c.strokeStyle=color;c.stroke()}
const line=(c,a,b)=>{c.beginPath();c.moveTo(...a);c.lineTo(...b)}
const swatch=(c,color,w)=>{stroke(c,edge,w+2.01);stroke(c,color,w)}
const disc=(c,[x,y],r,ink)=>{
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=ink;c.fill();stroke(c,'#02151d',1.31)
}
function project(v,view){
 point.copy(v).project(view.cam)
 const {width:w,height:h}=view.rect
 return [(1+point.x)*w*.5,(1-point.y)*h*.5]
}
function ruler(c,view,metric){
 const {width:w,height:h}=view.rect
 const scale=h/view.field,goal=clamp(w*.159,38,77)
 const m=lengths.find(v=>v*scale>=goal*.732)||1,n=m*scale
 const x=17,y=h-15
 if(metric){
  c.save()
  const [x0,y0]=project(point.set(0,0,0),view)
  const gap=max(1,n*.5)
  c.beginPath()
  for(let i=x0%gap;i<w;i+=gap){c.moveTo(i,0);c.lineTo(i,h)}
  for(let i=y0%gap;i<h;i+=gap){c.moveTo(0,i);c.lineTo(w,i)}
  stroke(c,'#fffce622',.91)
  c.setLineDash([6,7]);line(c,[0,y0],[w,y0]);stroke(c,'#fffce6a6',1.1);c.restore()
 }
 c.beginPath()
 c.moveTo(x,y-5);c.lineTo(x,y);c.lineTo(x+n,y);c.lineTo(x+n,y-5)
 for(let j=1;j<5;j++){c.moveTo(x+n*j/5,y);c.lineTo(x+n*j/5,y-3)}
 swatch(c,'#e6f4eb',1.25)
 c.fillStyle='#fffcf0';c.font='780 11px Manrope, sans-serif';c.textAlign='left'
 c.strokeStyle=edge;c.lineWidth=2.86;c.strokeText(metres(m),x,y-9)
 c.fillText(metres(m),x,y-9)
}
function strand(c,v,frames,index,key,color,ticks=16){
 const current=frames[index].points[key]
 if(!current)return
 let last=project(current,v)
 for(let j=1;j<=ticks&&index-j>=0;j++){
  const p=frames[index-j].points[key]
  if(!p)break
  const at=project(p,v)
  c.globalAlpha=1-j/(ticks+1)
  line(c,at,last);swatch(c,color,1.52)
  last=at
 }
 c.globalAlpha=1
 disc(c,project(current,v),3.7,color)
}
function eyes(c,view,frame){
 const m=frame.points,eye=project(m.eye,view)
 const left=m.leftEye?project(m.leftEye,view):eye
 const right=m.rightEye?project(m.rightEye,view):eye
 const sight=project(point.copy(m.eye).addScaledVector(m.axis,view.field*.212),view)
 c.globalAlpha=.72
 c.setLineDash([4.3,4.3]);line(c,[eye[0]-37,eye[1]],[eye[0]+37,eye[1]])
 swatch(c,fog,.95)
 c.setLineDash([]);c.globalAlpha=.91
 line(c,left,right);swatch(c,blue,1.36)
 line(c,eye,sight);swatch(c,blue,1.36)
 c.globalAlpha=1
 disc(c,left,2.1,blue);disc(c,right,2.1,blue)
}
function traces(c,view,tape,focus){
 const i=view.index,f=tape.frames[i]
 c.lineCap=c.lineJoin='round'
 if(focus===0||focus===1){
  const base=project(f.points.thorax,view),neck=project(f.points.head,view),eye=project(f.points.eye,view)
  c.globalAlpha=.83
  line(c,base,neck);c.lineTo(...eye);swatch(c,blue,1.067)
  disc(c,base,2.9,fog);disc(c,neck,2.4,fog);c.globalAlpha=1
  eyes(c,view,f)
  strand(c,view,tape.frames,i,'eye',blue,15)
 }
 if(focus===0||focus===2){
  for(const key of ['leftWing','rightWing'])strand(c,view,tape.frames,i,key,amber,15)
 }
 if(focus===0||focus===3){
  for(const key of ['leftFoot','rightFoot'])strand(c,view,tape.frames,i,key,petal,15)
 }
}
const up=new Vector3(0,1,0),tip=new Vector3(),trail=new Vector3()
const lilac='#cca4ff',lime='#bcf9bd'
function arrow(c,view,at,delta,from,to,color,width=1.55,dot=false){
 const mag=delta.length()
 if(mag<.029)return
 const a=project(tip.copy(at).addScaledVector(delta,view.field*from/mag),view)
 const b=project(tip.copy(at).addScaledVector(delta,view.field*to/mag),view)
 const x=b[0]-a[0],y=b[1]-a[1],length=Math.hypot(x,y)
 if(length<7){
  if(dot)disc(c,b,2.4,color)
  return
 }
 const r=clamp(length*.175,4,8.5),vx=x*r/length,vy=y*r/length
 line(c,a,b);c.lineTo(b[0]-vx-.55*vy,b[1]-vy+.55*vx)
 c.moveTo(...b);c.lineTo(b[0]-vx+.55*vy,b[1]-vy-.55*vx)
 swatch(c,color,width)
}
function arc(c,v,frames,i){
 // All earlier positions are translated and rotated into the current
 // camera basis. Compress distance uniformly. No change of curvature.
 const now=frames[i],at=now.points.thorax
 const scale=v.field*.056
 const base=project(at,v)
 let prior=base,space=0
 for(let k=2;k<=min(90,i);k+=2){
  const f=frames[i-k]
  if(!f.air)break
  const p=project(trail.subVectors(f.p,now.p).applyAxisAngle(up,-now.heading).multiplyScalar(scale).add(at),v)
  const dx=p[0]-prior[0],dy=p[1]-prior[1]
  const length=Math.hypot(dx,dy)
  if(length<1)continue
  const opacity=.716*(1-k/92)
  c.globalAlpha=opacity
  line(c,prior,p);swatch(c,fog,1.116)
  space+=length
  if(space>13&&k%6===0){disc(c,p,1.7,fog);space=0}
  prior=p
 }
 c.globalAlpha=1
}
function arrows(c,v,tape,focus){
 const i=v.index,f=tape.frames[i]
 if(!f.air||focus===3||focus===1)return
 const at=f.points.thorax
 c.lineCap=c.lineJoin='round'
 arc(c,v,tape.frames,i)
 c.globalAlpha=.89
 // Cyan feather stream travels from beak to tail. A second, lilac
 // arrow enters from the actual source of wind, independent of heading.
 arrow(c,v,at,f.flow,.024,.106+.198*Math.tanh(f.airSpeed/12),blue)
 const w=f.current.length()
 if(w>.161)arrow(c,v,at,f.current,-.151-.156*Math.tanh(w/2),-.049,lilac,1.67)
 const load=f.normal.length()
 if(load>.046)arrow(c,v,at,f.normal,.014,.061+.241*Math.tanh(load/1.49),lime,2.07,true)
 const push=f.power.length()
 if(push>.028){
  const p=.091+.195*Math.tanh(push/2.95)
  c.globalAlpha=.566+.434*clamp(f.drive.strokeForce,0,1)
  arrow(c,v,at,f.power,.019,p,amber,2.78)
 }
 c.globalAlpha=1
 disc(c,project(at,v),3.03,fog)
}
export function sizeFilm(canvas,w,h){
 const dpr=min(window.devicePixelRatio||1,2)
 if(canvas.width!==round(w*dpr)||canvas.height!==round(h*dpr)){
  canvas.width=max(1,round(w*dpr));canvas.height=max(1,round(h*dpr))
 }
 const c=canvas.getContext('2d')
 c.setTransform(dpr,0,0,dpr,0,0)
 c.clearRect(0,0,w,h)
 return c
}
export function annotations(m){
 const {stage,trace,metric,focus,layout,bare}=m
 const {x,y}=stage.size
 const c=sizeFilm(m.ui.Overlay,x,y)
 if(bare&&!trace&&!m.flow)return
 const n=layout==='quad'?4:layout==='pair'?2:1
 for(const v of stage.views.slice(0,n)){
  const r=v.rect
  c.save()
  c.translate(r.x,r.y);c.beginPath();c.rect(1,1,r.width-2,r.height-2);c.clip()
  if(!bare)ruler(c,v,metric)
  if(m.flow)arrows(c,v,stage.tape,focus)
  if(trace)traces(c,v,stage.tape,focus)
  c.restore()
 }
}
export function drawTimeline(m){
 const {stage,ui}=m
 const frames=stage.tape?.frames
 const w=ui.Chart.clientWidth||1,h=ui.Chart.clientHeight||1
 const c=sizeFilm(ui.Chart,w,h)
 if(!frames?.length||!stage.tape.ready)return
 const count=frames.length,marks=m.chapters
 const x=k=>k*w/max(1,count-1),base=h-5
 cueTimeline(m)
 // The trace is vertical speed. Short ticks mark wing strokes, the white
 // diamonds are actual seat contacts reported by Flight.
 c.save();c.lineJoin='round';c.lineCap='round'
 let scale=m.mode?16:8.5,force=2
 if(m.flow){
  // The press of space, the power stroke and the peak of climb are
  // separate events. This band is integrated work from Flight, with no
  // reliance on key repeat, nominal frequency or the animation clock.
  scale=1
  for(const f of frames){
   force=max(force,f.power.length())
   scale=max(scale,abs(f.v.y))
  }
  c.beginPath();c.moveTo(0,base)
  for(let i=0;i<count;i++)c.lineTo(x(i),base-(h-9)*frames[i].power.length()/force)
  c.lineTo(w,base)
  const glow=c.createLinearGradient(0,0,0,base)
  glow.addColorStop(0,'#ffb34eab');glow.addColorStop(1,'#ffb34e25')
  c.fillStyle=glow;c.fill()
  c.globalAlpha=.87;stroke(c,amber,1.22)
  line(c,[0,h*.44],[w,h*.44]);stroke(c,'#90ece737',.85)
  c.globalAlpha=1
 }
 const y=f=>h*.44-h*.392*clamp(f.v.y/scale,-1,1)
 const ink=c.createLinearGradient(0,0,w,0)
 for(let i=0;i<marks.length;i++){
  const a=clamp(marks[i][0]/count,0,1),b=clamp((marks[i+1]?.[0]||count)/count,0,1)
  const active=i===labChapter(m.index,m.mode)
  const hue=m.flow?(active?'#98eeef':'#72bfcb'):active?'#ffcd78':'#6aa79f'
  ink.addColorStop(a,hue);ink.addColorStop(b,hue)
 }
 c.beginPath()
 for(let i=0;i<frames.length;i++)c[i?'lineTo':'moveTo'](x(i),y(frames[i]))
 stroke(c,ink,1.53)
 c.lineTo(w,base);c.lineTo(0,base);c.closePath()
 c.globalAlpha=.104;c.fillStyle=ink;c.fill();c.globalAlpha=1
 for(const [a]of marks){
  line(c,[x(a),2],[x(a),base-3])
  stroke(c,'#e3f0e125',.95)
 }
 for(const v of stage.tape.reel.events){
  const px=x(v.i-frames[0].i)
  if(v.kind==='beat'&&!m.flow){
   line(c,[px,h-12],[px,base-1]);stroke(c,amber,1.57)
  }
  if(v.kind==='seat'||v.kind==='jump'){
   c.save();c.translate(px,5);c.rotate(Math.PI*.25);c.fillStyle=v.kind==='seat'?blue:fog;c.fillRect(-2.44,-2.44,4.88,4.88);c.restore()
  }
 }
 c.restore()
}

// Hovering the curve inspects a sample without altering the current
// view or changing the pinned comparison. The slider remains native.
function cueTimeline(m){
 const ui=m.ui,rail=ui.Chart.parentElement
 if(!rail||!ui.Time)return
 const details=m.flow?'Бирюзовая кривая показывает скорость по вертикали. Золотые пики показывают силу взмаха.':
   'Кривая показывает вертикальную скорость. Деления отмечают начало взмахов.'
 rail.removeAttribute('title')
 ui.Time.setAttribute('aria-description',details+' Перетащите для выбора кадра.')
 if(ui.probe){
  if(ui.probe.tape!==m.stage.tape||ui.probe.flow!==m.flow)ui.probe.clear()
  return
 }
 const hint=document.createElement('div'),stem=document.createElement('i')
 hint.className='flProbe';stem.className='flProbeRuler'
 hint.setAttribute('aria-hidden','true')
 hint.innerHTML='<strong></strong><span></span><b></b>'
 rail.append(stem,hint)
 const [stamp,travel,pulse]=hint.children
 let slot=-1
 const clear=()=>{slot=-1;hint.hidden=stem.hidden=true}
 const probe=ui.probe={clear}
 clear()
 function read(e){
  const tape=m.stage.tape
  if(!tape?.ready||m.live||m.pending||m.bare)return clear()
  const rect=rail.getBoundingClientRect()
  if(!rect.width)return
  const n=tape.frames.length-1
  const index=clamp(round((e.clientX-rect.left)*n/rect.width),0,n)
  if(slot===index&&probe.tape===tape&&probe.flow===m.flow)return
  const f=tape.frames[index]
  if(!f?.power)return clear()
  probe.tape=tape;probe.flow=m.flow;slot=index
  const x=index*rect.width/max(1,n)
  const vy=f.v.y
  stamp.textContent=seconds(index)+' · '+(index+1)
  travel.textContent=(abs(vy)<.005?'↕ ':vy<0?'↓ ':'↑ ')+decimal(abs(vy),2)+' м/с'
  pulse.textContent='Взмах '+decimal(f.power.length(),2)+' g'
  stem.style.left=x+'px'
  hint.hidden=stem.hidden=false
  hint.style.left=clamp(x-hint.offsetWidth*.5,0,max(0,rect.width-hint.offsetWidth))+'px'
 }
 for(const type of ['pointermove','pointerdown','pointerenter'])ui.Time.addEventListener(type,read)
 for(const type of ['pointerleave','pointercancel','lostpointercapture'])ui.Time.addEventListener(type,clear)
}
