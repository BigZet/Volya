import * as T from 'three'
import {canvasTex,rng,PI,TAU} from './geo'
import {sheet,pigments,getDab,handOf} from './nevaPigment'

const W=sheet.ux,H=sheet.uy
function circle(c,x,y,r){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function handprint(c,x,y,a,side,random){
 c.save();c.translate(x,y);c.rotate(a)
 c.translate(0,side*(7+random()*2))
 c.scale(1+random()*.2,side*(.889+.22*random()))
 c.lineCap='round'
 c.globalAlpha=.83
 // A parrot leaves two toes pointing forward and two back.
 for(const [x,y,w] of [[11,2,3.54],[8,-6,3.24],[-6,-4,3.27],[-9,4,3.034]]){
  c.lineWidth=w
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x*.5,y*.3,x,y);c.stroke()
  c.lineWidth=1.044
  c.beginPath();c.moveTo(x,y);c.lineTo(x*1.27,y*1.34);c.stroke()
 }
 circle(c,.3,.2,3.4)
 for(let i=0;i<4;i++)circle(c,random()*28-14,random()*18-9,.31+.81*random())
 c.restore()
}
function spatter(c,x,y,random){
 c.beginPath()
 const r=16+random()*5,seed=random()*TAU
 for(let i=0;i<57;i++){
  const t=TAU*i/57
  const a=r*(1+.132*Math.sin(t*5+seed)+.081*Math.cos(t*9+seed)+random()**6*.571)
  c.lineTo(x+a*Math.cos(t),y+a*Math.sin(t))
 }
 c.closePath();c.fill()
 for(let i=0;i<25;i++){
  const t=TAU*random(),a=r*(1.112+random()*1.318)
  circle(c,x+a*Math.cos(t),y+a*Math.sin(t),.4+random()**3*3.1)
 }
 c.beginPath()
 c.strokeStyle='rgba(255,235,186,.48)';c.lineWidth=1.3
 c.arc(x,y,r*.746,3.6,4.76);c.stroke()
}
function paint(c,prev,k){
 const {u,v,n,c:color,brush,start}=getDab(k),b=start?null:prev[n]
 const random=rng((k^0xaca1373)>>>0)
 const hue=pigments[color][1]
 c.strokeStyle=c.fillStyle=hue
 const x=b?.u??u,y=b?.v??v
 const dist=Math.hypot(u-x,v-y)
 const angle=Math.atan2(v-y,u-x)
 const side=b?.side||((k&1)?1:-1)
 const q={u,v,side,wait:b?.wait??0}
 c.globalAlpha=color===7?1:brush===0?.973:.912
 c.lineCap='round'
 if(brush===3)spatter(c,u,v,random)
 else if(brush===1){
  let d=q.wait
  while(d<=dist){
   handprint(c,x+Math.cos(angle)*d,y+Math.sin(angle)*d,angle,q.side,random)
   q.side*=-1;d+=17.26+random()*4.6
  }
  q.wait=d-dist
 }else{
  const w=(brush===0?17.4:5.86)*(1+.112*Math.cos(u*.049+v*.063+n))
  c.lineWidth=w
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  if(!dist)circle(c,u,v,w*.486)
  if(brush===0){
   const nx=Math.sin(angle)*w,ny=-Math.cos(angle)*w
   for(let j=0;j<4;j++){
    const a=1-(j&1)*2,b=a*(.488+.215*random())
    c.lineWidth=.53+random()*1.76
    c.globalAlpha=.338+.48*random()
    c.beginPath();c.moveTo(x+nx*b,y+ny*b);c.lineTo(u+nx*b+random(),v+ny*b);c.stroke()
   }
   c.globalAlpha=.143;c.strokeStyle='#fff4dc'
   c.lineWidth=.59
   c.beginPath();c.moveTo(x-.298*nx,y-.298*ny);c.lineTo(u-nx*.302,v-ny*.302);c.stroke()
  }
 }
 c.globalAlpha=1
 prev[n]=q
}
function vellum(c,w,h){
 c.fillStyle='#fff8e6';c.fillRect(0,0,w,h)
 const noise=rng(843117)
 for(let i=0;i<4700;i++){
  c.fillStyle=i%3?'rgba(181,141,83,.12)':'rgba(128,97,51,.1)'
  c.fillRect(noise()*w,noise()*h,noise()*2+.7,noise()+.14)
 }
 c.strokeStyle='rgba(132,82,56,.14)';c.lineWidth=.61
 for(let i=0;i<=w;i+=5){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke()}
 const g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'rgba(194,145,86,.18)')
 g.addColorStop(.124,'rgba(247,218,168,.043)')
 g.addColorStop(.944,'rgba(247,218,168,.039)')
 g.addColorStop(1,'rgba(177,113,62,.158)')
 c.fillStyle=g;c.fillRect(0,0,w,h)
}
function greeting(c){
 c.save()
 c.translate(W/2,H/2)
 c.fillStyle='#966538';c.font='italic 73px Georgia';c.textAlign='center'
 c.fillText('Живые краски',0,-44)
 c.font='bold 34px Georgia';c.fillStyle='#355346'
 c.fillText('Окуните лапки в краску',0,50)
 c.fillText('и пройдитесь по бумаге',0,95)
 c.fillStyle='#b68754'
 for(let i=0;i<4;i++)circle(c,(i-1.5)*15,-5,i===1||i===2?3:2)
 for(let j=0;j<14;j++){
  const t=j/13
  c.strokeStyle=c.fillStyle=pigments[j%7][1]
  handprint(c,314-665*t,147+84*t-22*Math.sin(t*TAU),2.95,(j%2)?1:-1,rng(j*661))
  handprint(c,-314+660*t,-157-62*t+17*Math.sin(t*TAU),-.37,(j%2)?1:-1,rng(j*349))
 }
 c.restore()
}
function portrait(c){
 c.save();c.scale(W/1024,H/608)
 const sky=c.createLinearGradient(0,0,0,608)
 sky.addColorStop(0,'#83adc0');sky.addColorStop(.52,'#ffdeab');sky.addColorStop(.6,'#cb7963')
 sky.addColorStop(.74,'#416478');sky.addColorStop(1,'#577681')
 c.fillStyle=sky;c.fillRect(0,0,W,H)
 c.fillStyle='#ffecb4';circle(c,712,239,83)
 const r=rng(6412)
 c.globalAlpha=.642
 for(let i=0;i<44;i++){
  const x=r()*1064-50,y=r()*249
  c.fillStyle=i%3?'#fde0af':'#e89779';c.fillRect(x,y,29+r()*142,4+r()*17)
 }
 c.globalAlpha=1
 c.fillStyle='#453848'
 for(let x=-28;x<1024;x+=72)c.fillRect(x,312+r()*47,86,111)
 c.fillStyle='#665451'
 for(let i=0;i<32;i++){
  const x=230+i*9
  c.fillRect(x,254,6,111)
 }
 c.fillStyle='#413542'
 c.fillRect(216,236,319,37);c.fillRect(249,194,249,43)
 c.fillRect(211,331,323,55)
 c.fillStyle='#b96b35';circle(c,373,188,77)
 c.fillRect(296,183,154,46)
 c.fillStyle='#fbc271';c.beginPath();c.arc(373,188,56,-PI/2,-.068);c.lineTo(423,216);c.lineTo(396,225);c.fill()
 c.fillStyle='#4b3b40';c.fillRect(358,93,30,37);c.fillRect(369,47,7,64);c.fillRect(356,62,33,7)
 for(let s of [-1,1]){
  const x=373+s*126
  circle(c,x,222,21);c.fillRect(x-21,221,42,19)
 }
 c.fillRect(0,388,1024,23)
 for(let i=0;i<164;i++){
  c.fillStyle=i%3?'#7aa1a4':'#25394d';c.fillRect(r()*1024,413+183*r(),14+86*r(),2+r()*9)
 }
 for(let i=0;i<44;i++){
  c.fillStyle=i%2?'#f7b76b':'#fce5a2';c.fillRect(580+r()*162,413+187*r(),36+r()*69,3+r()*7)
 }
 for(let i=0;i<3;i++){
  const x=724+i*57,y=183+Math.sin(i*33)*26
  c.strokeStyle='#403344';c.lineWidth=5
  c.beginPath();c.moveTo(x-25,y-15);c.quadraticCurveTo(x-6,y-16,x,y);c.quadraticCurveTo(x+3,y-17,x+21,y-21);c.stroke()
 }
 c.restore()
}
function paper(){
 const tex=canvasTex(W,H,vellum),c=tex.image.getContext('2d')
 tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 let prev=[]
 function reset(ink=[],exhibit=false){
  vellum(c,W,H);prev=[]
  if(!ink.length)(exhibit?portrait:greeting)(c)
  for(const k of ink)paint(c,prev,k)
  tex.needsUpdate=true
 }
 function add(k,first){
  if(first)reset([k])
  else paint(c,prev,k)
 }
 return {tex,reset,add}
}
export function atelierSheets(){
 const desk=paper(),easel=paper()
 desk.reset();easel.reset([],true)
 return {desk,easel}
}
export function signed(canvas,marks,names){
 const image=document.createElement('canvas'),w=image.width=1536,h=image.height=1038
 const c=image.getContext('2d')
 vellum(c,w,h)
 c.strokeStyle='#976035';c.lineWidth=1.8;c.strokeRect(17,17,w-34,h-34)
 c.strokeStyle='#c58846';c.lineWidth=1;c.strokeRect(23,23,w-46,h-46)
 c.fillStyle='#4c3842';c.fillRect(43,38,w-86,864)
 c.drawImage(canvas,46,41,w-92,858)
 c.fillStyle='#206157';c.textAlign='left';c.textBaseline='middle'
 c.font='italic 42px Georgia';c.fillText('Живые краски',49,963)
 c.font='22px Georgia';c.fillStyle='#714630';c.textAlign='right'
 c.fillText(new Date().toLocaleDateString('ru-RU'),w-49,967)
 c.fillStyle='#4b3131';c.font='italic 35px Georgia';c.textAlign='center'
 c.fillText([...new Set(marks.map(k=>names[handOf(k)]))].filter(Boolean).join('   ·   '),w*.543,965,842)
 return image
}
