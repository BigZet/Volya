import * as T from 'three'
import {TAU,rng,tex,canvasTex,mat} from './geo'

// Algae, worn shell ridges and skin scales are painted once, in UV space.
// Both juvenile and adult animals share the same atlas across repeat visits.
function surface(key,w,h,draw){
 return tex('moonwatch/'+key,()=>canvasTex(w,h,(ctx,W,H)=>{
  draw(ctx,W,H)
  const data=ctx.getImageData(0,0,W,H),p=data.data,random=rng(75441)
  for(let i=0;i<p.length;i+=4){
   const grain=(random()+random()+random()-1.5)*12
   p[i]+=grain;p[i+1]+=grain;p[i+2]+=grain
  }
  ctx.putImageData(data,0,0)
 }))
}
function polygon(c,points){
 c.beginPath()
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.closePath()
}
function regions(points,box){
 return points.map(([x0,y0],i)=>{
  let poly=box
  for(let j=0;j<points.length;j++){
   if(j===i)continue
   const x=points[j][0]-x0,y=points[j][1]-y0
   const max=(x*x+y*y)*.5
   const d=a=>(a[0]-x0)*x+(a[1]-y0)*y-max
   const next=[]
   for(let k=0;k<poly.length;k++){
    const a=poly[k],b=poly[(k+1)%poly.length],s=d(a),t=d(b)
    if(s<=0)next.push(a)
    if((s<=0)!==(t<=0)){
     const u=s/(s-t)
     next.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u])
    }
   }
   poly=next
  }
  return poly
 })
}
const circ=(r,a)=>[Math.sin(a)*r,-Math.cos(a)*r]
export function shellPaint(adult){
 return surface('scutes/'+adult,1024,1024,(c,W,H)=>{
  const random=rng(27713)
  c.translate(W/2,H/2);c.scale(W/2,H/2)
  c.fillStyle=adult?'#ae9b66':'#e0dbb7';c.fillRect(-1,-1,2,2)
  c.lineJoin='round'
  const points=[-.706,-.359,.011,.384,.732].map(y=>[.012*(random()-.5),y])
  for(const s of [-1,1])for(const y of [-.544,-.194,.197,.566])points.push([s*(Math.abs(y)>.4?.404:.493),y])
  const cells=regions(points,Array.from({length:96},(_,i)=>circ(.837+.012*Math.sin(13*i),TAU*i/96)))
  for(let i=0;i<24;i++){
   const a=TAU*(i-.5)/24,b=TAU*(i+.5)/24
   const poly=[circ(.831,a),circ(.911,a+.013),circ(.993,a-.022),circ(.999,(a+b)*.5),circ(.985,b-.017),circ(.932,b+.014),circ(.833,b),circ(.831,(a+b)*.5)]
   points.push(circ(.897,(a+b)*.5));cells.push(poly)
  }
  for(const [i,p] of cells.entries()){
   const [x,y]=points[i],span=i<13?.33:.129
   c.save();polygon(c,p);c.clip()
   const g=c.createRadialGradient(x-.05*span,y-.16*span,0,x,y,span)
   if(adult){
    g.addColorStop(0,['#928552','#97855a','#8e7f43'][i%3]);g.addColorStop(.68,'#6c5833');g.addColorStop(1,'#3f351c')
   }else{
    g.addColorStop(0,['#5b635b','#616766','#62645a'][i%3]);g.addColorStop(.75,'#454e4c');g.addColorStop(1,'#2d3333')
   }
   c.fillStyle=g;c.fillRect(-1,-1,2,2)
   for(let k=0;k<110;k++){
    const a=k*(TAU/110)+random()*.067,f=random(),t=.05+.91*random()
    const l=span*(.61+random()*.765)
    const dx=Math.cos(a)*l,dy=Math.sin(a)*l
    c.strokeStyle=adult?(f<.45?'#26191034':'#ecc27136'):(f<.42?'#101b1c42':'#b8ba9a38')
    c.lineWidth=.0017+random()*.012
    c.beginPath();c.moveTo(x+dx*t,y+dy*t)
    c.bezierCurveTo(x+dx*.75+.014,y+dy*.72,x+dx*.82-.024,y+dy*.79,x+dx,y+dy)
    c.stroke()
   }
   for(let a=0;a<37;a++){
    const u=x+(random()-.5)*span*2,v=y+(random()-.5)*span*2,r=(random()*.614+.046)*span
    const patch=c.createRadialGradient(u,v,0,u,v,r)
    patch.addColorStop(0,a%3?'#1f180832':'#d7c5792a');patch.addColorStop(1,'#17251e00')
    c.fillStyle=patch;c.fillRect(u-r,v-r,r*2,r*2)
   }
   for(let k=1;k<10;k++){
    const n=k/10
    polygon(c,p.map(([a,b])=>[x+(a-x)*n,y+(b-y)*n]))
    c.strokeStyle=k%2?'#151d1b32':'#dbc09019';c.lineWidth=.003+random()*.005;c.stroke()
   }
   polygon(c,p)
   c.strokeStyle='#1f2218ac';c.lineWidth=.029;c.stroke()
   c.strokeStyle=adult?'#c2a15fa6':'#b4b49081';c.lineWidth=.013;c.stroke()
   c.strokeStyle=adult?'#2d2014':'#181e1c';c.lineWidth=.006;c.stroke()
   c.restore()
  }
  c.strokeStyle=adult?'#c6a463':'#dbdbbc'
  c.lineWidth=.022;c.beginPath();c.arc(0,0,.996,0,TAU);c.stroke()
 })
}
export function scalePaint(adult,face=false){
 const W=face?768:1024,H=face?512:448
 return surface('turtle-scale/'+adult+'/'+face,W,H,(c,w,h)=>{
  const next=rng(face?5938:26583),pts=[]
  c.fillStyle=adult?'#e4d59f':'#9f9e89'
  c.fillRect(0,0,w,h)
  const cols=face?15:31,rows=face?10:13
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   pts.push([(j+.26+.49*next())*w/cols,(i+.16+.68*next())*h/rows])
  }
  const poly=regions(pts,[[0,0],[w,0],[w,h],[0,h]])
  c.lineJoin='round'
  for(let i=0;i<pts.length;i++){
   const [x,y]=pts[i],f=face?(adult?.877:.924):.919
   const patch=poly[i].map(([a,b])=>[x+(a-x)*f,y+(b-y)*f])
   polygon(c,patch)
   const light=next(),g=c.createLinearGradient(x,y-h/rows*.44,x,y+h/rows*.56)
   const shade=adult?(light>.65?'#635839':'#453b27'):(light>.41?'#333b38':'#434943')
   g.addColorStop(0,adult?'#957f52':'#676e66');g.addColorStop(.62,shade);g.addColorStop(1,adult?'#302719':'#262925')
   c.fillStyle=g;c.fill()
   c.lineWidth=face?2.75:1.75;c.strokeStyle=shade;c.stroke()
   c.lineWidth=1.44;c.strokeStyle=adult?'#1e180da8':'#1b211fb0';c.stroke()
  }
  if(face){
   const g=c.createLinearGradient(0,0,0,H)
   g.addColorStop(0,'#e0d39d00');g.addColorStop(.65,'#efd39f00')
   g.addColorStop(.91,adult?'#e3ce94cb':'#acaa85ae');g.addColorStop(1,adult?'#d8c495':'#a2a488')
   c.fillStyle=g;c.fillRect(0,0,W,H)
  }
 })
}
export function rayPaint(){
 return surface('eagle-ray',1024,768,(c,w,h)=>{
  const next=rng(71561)
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#3f555c');g.addColorStop(.34,'#304950');g.addColorStop(.74,'#2d464c');g.addColorStop(1,'#6d7772')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<1700;i++){
   const x=next()*w,y=next()*h,r=next()**3*29+3
   const d=c.createRadialGradient(x,y,0,x,y,r)
   d.addColorStop(0,i%2?'#6a8e7e4f':'#16293357');d.addColorStop(1,'#6a8e7e00')
   c.fillStyle=d;c.fillRect(x-r,y-r,2*r,2*r)
  }
  c.lineCap='round'
  for(let j=0;j<36;j++)for(let i=0;i<43;i++){
   if(next()<.23)continue
   const x=(i+.13+next()*.81)*w/43,y=(j+.21+next()*.73)*h/36,r=(.53+next()**1.4)*4.91
   c.strokeStyle='#17282a6a';c.lineWidth=2.8
   c.fillStyle=next()>.55?'#c9ddcd':'#afbfb2'
   c.beginPath();c.ellipse(x,y,r*.76,r,next()*.83,0,TAU);c.stroke();c.fill()
  }
 })
}
export const painted=(map,tone=0xffffff,rough=.527)=>mat(tone,rough,.021,{map,side:T.DoubleSide})
