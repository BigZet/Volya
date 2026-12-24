import * as T from 'three'
import {flatSpine} from './bookPress'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'
import {contact} from './wingShell'

// Palm cane, woven in three directions. Used for panels, hampers and chair backs.
export function caneFabric(color=0xffdda5){
 const map=tile('room/caning',(c,w,h)=>{
  let n=9,S=w/n,next=rng(81241)
  c.fillStyle='#412a14';c.fillRect(0,0,w,h)
  function strip(x,y,d,a,c1,c2){
   c.save();c.translate(x,y);c.rotate(a)
   const gr=c.createLinearGradient(0,-d/2,0,d/2)
   gr.addColorStop(0,'#422612');gr.addColorStop(.21,c1)
   gr.addColorStop(.56,c2);gr.addColorStop(.84,c1);gr.addColorStop(1,'#593516')
   c.fillStyle=gr;c.fillRect(-S,-d*.5,2*S,d)
   c.restore()
  }
  for(let i=-1;i<=n;i++)for(let j=-1;j<=n;j++){
   let x=S*(i+.5),y=S*(j+.5)
   strip(x,y,10,PI/4,'#bb8a59','#e3bb7d')
   strip(x,y,9,-PI/4,'#c1894c','#f8d495')
  }
  for(let j=-1;j<=n;j++)for(let i=-1;i<=n;i++){
   let x=S*(i+.5),y=S*(j+.5)
   for(let s of [-1,1])strip(x,y+s*.086*S,9,0,'#c78d4d','#ffd595')
   for(let s of [-1,1])strip(x+s*.086*S,y,9,PI/2,'#c29155','#f4cd8f')
  }
  const p=c.getImageData(0,0,w,h)
  for(let i=0;i<p.data.length;i+=4){
   let n=(next()-.5)*16
   p.data[i]+=n;p.data[i+1]+=n;p.data[i+2]+=n
  }
  c.putImageData(p,0,0)
 },576)
 return mat(color,.78,.05,{map,bumpMap:map,bumpScale:.0007,side:T.DoubleSide})
}
export function canePanel(g,m,x,y,z,w,h,caning,rep=.185){
 const geo=new T.PlaneGeometry(w-.027,h-.027)
 const a=geo.attributes.uv
 for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*w/rep,a.getY(i)*h/rep)
 mesh(g,geo,caning,x,y,z)
 edging(g,x,y,z+.005,w,h,.026,.025,m.oak)
 edging(g,x,y,z+.012,w-.048,h-.048,.017,.006,m.trim)
}
export function dyedCloth(col=0xe3d2b8,strength=.767,pattern='plain'){
 const m=cloth(col,strength)
 const map=tile('room/yarn/'+pattern,(c,w,h)=>{
  let next=rng(81),p=c.createImageData(w,h)
  const row=Array.from({length:h},()=>next()*7),col=Array.from({length:w},()=>next()*7)
  for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++){
   let noise=(next()-.5)*31+6*Math.sin(.5*PI*k+PI*j*.25)+7*Math.cos(j*PI*.5+k*PI*.25)+row[j]+col[k]
   let a=231+noise-(next()>.995?29:0)
   p.data[i++]=a;p.data[i++]=a-2;p.data[i++]=a-5;p.data[i++]=255
  }
  c.putImageData(p,0,0)
  if(pattern==='stripe'){
   for(let j=0;j<12;j++){
    c.fillStyle='#98735e52';c.fillRect(0,j*h/12,w,5)
    c.fillStyle='#62423170';c.fillRect(0,j*h/12+4,w,1.5)
   }
  }
  if(pattern==='grid'){
   for(let d=0;d<2;d++){
    c.save()
    if(d){c.translate(w,0);c.rotate(PI/2)}
    for(let j=0;j<5;j++){
     c.fillStyle='#49766840';c.fillRect(0,j*h/5,w,13)
     c.fillStyle='#72473234';c.fillRect(0,j*h/5+16,w,3)
    }
    c.restore()
   }
  }
  if(pattern==='wave'){
   c.lineWidth=2.22
   for(let j=-1;j<18;j++){
    c.beginPath()
    for(let i=0;i<81;i++)c.lineTo(i*w/80,h*j/17+12*Math.sin(i*PI/5))
    c.strokeStyle='#69493726';c.stroke()
   }
  }
 },512)
 m.map=map
 return m
}
export function carpet(w,g,m,x,z,width,depth,variant=0){
 let map=tile('room/mat/'+variant,(c,W,H)=>{
  let next=rng(9323)
  const [base,edge,line,seed]=[
   ['#d8ad77','#902f25','#e5c593','#35706c'],
   ['#375456','#7f9f8d','#dbb777','#794039'],
   ['#c4935d','#8e754a','#eabb89','#dd572b'],
   ['#913839','#34464f','#edbc7b','#849487']
  ][variant]
  c.fillStyle=base;c.fillRect(0,0,W,H)
  const stroke=(r,w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.strokeRect(r,r,W-r*2,H-r*2)}
  stroke(9,17,edge);stroke(20,5,line);stroke(47,41,seed);stroke(72,6,edge);stroke(82,8,line)
  function gem(x,y,s,col,light){
   c.save();c.translate(x,y);c.scale(s,s)
   c.fillStyle=col;c.beginPath()
   for(let i=0;i<12;i++){
    let a=i*TAU/12,r=i%3===0?1:i%3===1?.569:.57
    c.lineTo(r*Math.sin(a),r*Math.cos(a))
   }
   c.closePath();c.fill()
   c.lineWidth=.038;c.strokeStyle=base;c.stroke()
   c.beginPath()
   for(let i=0;i<8;i++){
    let a=i*TAU/8,r=i%2===0?.503:.271
    c.lineTo(r*Math.sin(a),r*Math.cos(a))
   }
   c.fillStyle=light;c.fill()
   c.fillStyle=line;c.fillRect(-.068,-.068,.136,.136)
   c.restore()
  }
  for(let j=0;j<2;j++){
   for(let i=0;i<16;i++)gem(47+(W-94)*i/15,j?H-48:48,22,i%2?line:edge,base)
   for(let i=1;i<16;i++)gem(j?W-48:48,47+(H-94)*i/16,22,i%2?edge:line,base)
  }
  for(let j=0;j<9;j++)for(let i=0;i<7+(j%2);i++){
   let x=(W-242)*(i+(j%2?.0:.5))/7+121,y=(H-244)*j/8+122
   gem(x,y,34,(i+j)%2===0?edge:seed,(i+j)%2===0?line:base)
   if(variant%2===0)gem(x-27,y,7,line,edge)
  }
  let p=c.getImageData(0,0,W,H)
  for(let y=0,i=0;y<H;y++){
   const row=next()*12-6
   for(let x=0;x<W;x++,i+=4){
    let f=(next()-.5)*37+row+9*Math.sin(x*PI*.5)
    p.data[i]+=f;p.data[i+1]+=f;p.data[i+2]+=f
   }
  }
  c.putImageData(p,0,0)
 },726,891)
 const fabric=cloth(0xfff3df,.78);fabric.map=map
 box(g,x,.0065,z,width,.013,depth,0xb2875b,.006,1)
 const rug=plane(g,x,.014,z,width,depth,fabric)
 rug.rotation.x=-PI*.5;rug.castShadow=false
 w.hit(x,.007,z,width,.014,depth)
 let next=rng(81993)
 for(let a of [-1,1])for(let i=0;i<width/.022;i++){
  const u=x-width*.5+.012+i*.022,v=z+a*depth*.5
  rod(g,[u,.009,v-.003*a],[u+next()*.018-.009,.004,v+a*(.037+.017*next())],.0053,0xc09c62,4,.0082)
 }
}
export function folio(g,m,x,y,z,s=.84,rot=0,items=3){
 const stack=group(g,x,y,z)
 stack.rotation.y=rot;stack.scale.setScalar(s)
 const palette=[0x435252,0xbc8057,0x94332e,0x264338,0xceb06f]
 let h=0
 for(let i=0;i<items;i++){
  let th=.034+(i%2)*.012,w=.331-.019*i,d=.245-.011*i
  let book=group(stack,0,h+th*.5,0)
  book.rotation.y=.073*Math.sin(i*3.41+.22)
  box(book,0,0,0,w-.012,th-.007,d-.012,0xf5e1c2)
  for(let a of [-1,1])box(book,0,a*(th-.005)*.5,0,w,.005,d,palette[i%5])
  flatSpine(book,0,0,d*.5-.005,w,th,i+Math.abs(Math.round(x*29+z*37)))
  h+=th+.0007
 }
 return h*s
}
export function lampshade(w,g,m,x,y,z,rad=.151,h=.34,body=m.jade){
 let lamp=group(g,x,y,z)
 profile(lamp,0,0,0,[[0,.005],[rad*.57,.004],[rad*.6,.017],[rad*.54,.053],[rad*.421,h*.25],[rad*.539,h*.435],[rad*.417,h*.584],[rad*.149,h*.613],[rad*.137,h*.733],[0,h*.733]],body,24)
 for(let [v,r] of [[.021,.582],[.422,.528],[.691,.141]])circ(lamp,0,h*v,0,rad*r,.0043,m.brass,24)
 cyl(lamp,0,h*.799,0,.022,h*.303,m.brass,16)
 const shade=dyedCloth(0xf0d19a,.54);shade.side=T.DoubleSide
 const bottom=h*.754,top=h*1.342
 let geo=stitch(grid(88,4,(u,v)=>{
  let a=TAU*u,r=rad*(1-v*.25+.028*Math.cos(a*43))
  return {p:[r*Math.sin(a),mix(bottom,top,v),r*Math.cos(a)],uv:[u,v*.421]}
 }),88,4)
 mesh(lamp,geo,shade)
 circ(lamp,0,bottom,0,rad,.006,m.nut,31)
 circ(lamp,0,top,0,rad*.75,.005,m.nut,27)
 const lampMat=mat(0xf7dab3,.43,0,{emissive:0xffe0a9,emissiveIntensity:.42})
 oval(lamp,0,h*.981,0,.044,.055,.044,lampMat,16)
 let halo=glow(lamp,0,bottom,0,.723,0xffbd64,.45)
 contact(g,x,y,z,rad*2,rad*1.971)
 w.tick((t,dt,s)=>{
  let lit=s.lights?1:.3
  lampMat.emissiveIntensity=lit*4
  shade.emissive.setHex(0xffc84e);shade.emissiveIntensity=.836*lit
  halo.material.opacity=.39*lit
 })
 return lamp
}
export function plantPress(g,m,x,y,z,width,height,rot=0,kind=0){
 let art=group(g,x,y,z);art.rotation.y=rot
 const map=tile('room/plant/'+kind,(c,W,H)=>{
  let next=rng(2191+kind),background=['#eae5cf','#e3d4b8','#eae0be'][kind%3]
  c.fillStyle=background;c.fillRect(0,0,W,H)
  const palettes=[['#305849','#5c7a51','#869556','#3a6f5e'],['#3d6045','#638342','#7c8f3e','#426f57'],['#23554b','#456a45','#70814c','#377b58']]
  const pal=palettes[kind%3]
  function leaf(x,y,r,a,col){
   c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
   c.fillStyle=col
   c.beginPath();c.moveTo(0,0)
   c.bezierCurveTo(14,-12,29,-42,12,-71)
   c.quadraticCurveTo(5,-82,0,-100)
   c.bezierCurveTo(-3,-83,-45,-46,0,0);c.fill()
   c.strokeStyle='#ecd286';c.lineWidth=.86;c.globalAlpha=.82
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(2,-52,0,-91);c.stroke()
   for(let i=0;i<10;i++){
    let d=8+i*6.3
    for(let s of [-1,1]){
     c.beginPath();c.moveTo(1,-d);c.quadraticCurveTo(7*s,-d-4,Math.sin((d+15)*PI/98)*14*s,-d-12);c.lineWidth=.52;c.stroke()
    }
   }
   c.restore()
  }
  for(let j=0;j<5;j++){
   let side=j%2?-1:1,l=309+next()*311,x=237+next()*87,dx=side*(11+j*33)
   const f=t=>[x+dx*(t*.58+t*t*.42)+10*Math.sin(t*2.6+j),701-l*t]
   c.strokeStyle=pal[j%4];c.lineWidth=4
   c.beginPath()
   for(let i=0;i<=24;i++)c.lineTo(...f(i/24))
   c.stroke()
   for(let i=1;i<11;i++){
    let t=.136+i*.081,[u,v]=f(t)
    leaf(u,v,(.51+next()*.449)*(1-.167*t),Math.atan2(dx,l)+(i%2?1:-1)*(.881+next()*.33),pal[(j+i)%4])
   }
   let [u,v]=f(.993)
   if((j+kind)%2){
    leaf(u,v,.66,Math.atan2(dx,l),pal[1])
   }else{
    c.save();c.translate(u,v)
    for(let i=0;i<12;i++){
     c.rotate(PI/6)
     c.fillStyle=i%3===0?'#ea7341':i%3===1?'#ad4d32':'#cc5b35'
     c.beginPath();c.ellipse(0,-19,8,19,0,0,TAU);c.fill()
    }
    c.fillStyle='#ce9928';c.beginPath();c.arc(0,0,9,0,TAU);c.fill();c.restore()
   }
  }
  c.fillStyle='#494f3e';c.font='italic 24px Georgia';c.textAlign='center'
  c.fillText(['I.   Flora litoral','II.   Mata atlântica','III.   Jardim tropical'][kind%3],W/2,H-38)
  let p=c.getImageData(0,0,W,H)
  for(let i=0;i<p.data.length;i+=4){
   let n=(next()-.5)*22;p.data[i]+=n;p.data[i+1]+=n;p.data[i+2]+=n
  }
  c.putImageData(p,0,0)
 },564,794)
 box(art,0,0,0,width,height,.039,m.oak)
 box(art,0,0,.021,width-.027,height-.027,.007,0xf8eed9)
 edging(art,0,0,.019,width+.011,height+.011,.059,.025,m.nut)
 edging(art,0,0,.036,width-.041,height-.041,.015,.007,m.brass)
 plane(art,0,0,.027,width-.113,height-.128,mat(0xffffff,.719,.013,{map}))
 return art
}
