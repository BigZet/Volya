import * as T from 'three'
import {PI,TAU,rng,tex,canvasTex,mat,textured,mesh} from './geo'
const {cos,sin}=Math

function arc(c,x,y,r,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()
}
function rosette(c,x,y,r,n,color,shape=.32,turn=0){
 c.save();c.translate(x,y);c.rotate(turn)
 c.fillStyle=color
 for(let i=0;i<n;i++){
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(-shape*r,r*.37,-shape*r*.25,r*.87,0,r)
  c.bezierCurveTo(shape*r*.25,r*.87,shape*r,r*.37,0,0)
  c.fill();c.rotate(TAU/n)
 }
 c.restore()
}
function gild(c,x,y,w,h,th=5,round=1){
 c.lineWidth=th;c.strokeStyle='#4a261b'
 c.beginPath();c.roundRect(x-.1*th,y+.6*th,w,h,round);c.stroke()
 c.strokeStyle='#ad742e';c.beginPath();c.roundRect(x,y,w,h,round);c.stroke()
 c.strokeStyle='#f6d87e';c.lineWidth=th*.34
 c.beginPath();c.roundRect(x,y-.27*th,w,h,round);c.stroke()
}
function weave(c,w,h,alpha=.09){
 const rnd=rng(317)
 for(let i=0;i<13000;i++){
  c.fillStyle=rnd()>.52?'rgba(26,12,4,'+alpha+')':'rgba(255,239,189,'+alpha+')'
  c.fillRect(rnd()*w,rnd()*h,rnd()*2.9,.45+rnd()*1.23)
 }
}
function damask(tint){
 return tex('palace/wall'+tint,()=>canvasTex(512,512,(c,w,h)=>{
  c.fillStyle=tint;c.fillRect(0,0,w,h)
  for(let i=0;i<w;i+=3){c.fillStyle='#ffecd619';c.fillRect(i,0,.79,h)}
  for(let j=0;j<=4;j++)for(let i=0;i<3;i++){
   const x=i*256-j%2*128,y=128*j
   c.save();c.translate(x,y)
   c.globalAlpha=.43
   rosette(c,0,0,27,6,'#cfb067',.428)
   c.scale(1,1.56)
   for(let side of [-1,1]){
    c.save();c.scale(side,1)
    for(let k=0;k<2;k++){
     c.save();c.scale(1,k?-1:1)
     c.lineWidth=1.77;c.strokeStyle='#efd385'
     c.beginPath();c.moveTo(0,81)
     c.bezierCurveTo(8,45,79,51,65,21)
     c.bezierCurveTo(51,-1,27,9,38,19);c.stroke()
     c.beginPath();c.moveTo(23,66);c.bezierCurveTo(57,41,98,63,119,4);c.stroke()
     c.fillStyle='#b69257'
     c.beginPath();c.ellipse(17,35,6,17,.719,0,TAU);c.fill()
     c.beginPath();c.ellipse(87,21,6,23,.672,0,TAU);c.fill()
     c.restore()
    }
    c.restore()
   }
   c.restore()
  }
  weave(c,w,h)
 }))
}
function coffers(col){
 return tex('palace/vault'+col,()=>canvasTex(768,768,(c,w,h)=>{
  c.fillStyle='#927547';c.fillRect(0,0,w,h)
  c.fillStyle=col;c.fillRect(14,14,w-28,h-28)
  for(let i of [25,43,78])gild(c,i,i,w-i*2,h-i*2,i===43?14:7,28)
  for(let i=0;i<4;i++){
   c.translate(w,0);c.rotate(PI/2)
   rosette(c,146,146,62,7,'#785126',.46)
   rosette(c,146,144,61,7,'#dcc182',.37)
   for(let j=0;j<21;j++)rosette(c,178+j*20.55,57,9,4,'#ffecb7')
  }
  const shade=c.createRadialGradient(384,384,100,384,384,358)
  shade.addColorStop(0,'#eafdd912');shade.addColorStop(1,'#0e06177a')
  c.fillStyle=shade;c.fillRect(84,84,w-168,h-168)
  for(let i of [248,221,116])arc(c,384,384,i,i===221?8:4,'#be9c58')
  rosette(c,384,384,214,22,'#674521',.239)
  rosette(c,384,384,207,22,'#c7a361',.188)
  rosette(c,384,384,97,9,'#694423',.419)
  rosette(c,384,384,94,9,'#ecd18c',.354)
  weave(c,w,h)
 }))
}
function marquetry(){
 return tex('palace/mosaic',()=>canvasTex(1024,1024,(c,w,h)=>{
  const random=rng(9401)
  c.translate(w/2,h/2)
  const poly=(pts,fill)=>{
   c.fillStyle=fill;c.strokeStyle='#51341f';c.lineWidth=2
   c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill();c.stroke()
  }
  c.save()
  c.beginPath();c.arc(0,0,510,0,TAU);c.clip()
  c.fillStyle='#c89156';c.fillRect(-512,-512,1024,1024)
  for(let i=0;i<40;i++){
   c.rotate(TAU/40)
   const r=465,a=Math.PI/40
   poly([[0,0],[-r*sin(a),r*cos(a)],[0,r]],i%2?'#52332a':'#d39b55')
   poly([[0,0],[r*sin(a),r*cos(a)],[0,r]],i%2?'#835038':'#87542b')
   poly([[-31,419],[0,391],[31,419],[0,453]],i%2?'#e7c182':'#432319')
  }
  for(const [r,m]of [[501,19],[476,21],[459,8],[387,5],[367,16],[133,12]]){
   arc(c,0,0,r,m+5,'#392622');arc(c,0,0,r,m,m===21?'#315253':'#d0a15b')
  }
  for(let j=0;j<16;j++){
   c.rotate(TAU/16)
   const k=j%2?277:347
   poly([[0,0],[0,k],[69,133]],'#463126')
   poly([[0,0],[0,k],[-69,133]],'#eec681')
  }
  arc(c,0,0,88,45,'#371d19')
  arc(c,0,0,87,28,'#b37835')
  rosette(c,0,0,62,8,'#143739')
  for(let i=0;i<85000;i++){
   c.fillStyle=random()>.36?'#210b0014':'#fff79e0d'
   c.fillRect(random()*1024-512,random()*1024-512,random()*12,.36+random())
  }
  c.restore()
 }))
}
function glass(){
 return tex('palace/glass',()=>canvasTex(320,768,(c,w,h)=>{
  c.fillStyle='#f5cb91';c.fillRect(0,0,w,h)
  const l=c.createLinearGradient(0,0,0,h)
  l.addColorStop(0,'#558eab');l.addColorStop(.43,'#ecdab9');l.addColorStop(.6,'#fff4c9');l.addColorStop(1,'#bb7323')
  c.fillStyle=l;c.fillRect(0,0,w,h)
  for(let i=0;i<10;i++)for(let j=0;j<4;j++){
   const x=j*80+40,y=i*80+24
   c.beginPath();c.moveTo(x,y+40);c.lineTo(x-40,y);c.lineTo(x,y-40);c.lineTo(x+40,y);c.closePath()
   c.fillStyle=['#a6efff29','#fcd66e3b','#f4eaba49'][(i+j)%3];c.fill()
   c.strokeStyle='#624623bd';c.lineWidth=3.1;c.stroke()
   arc(c,x+40,y,4.5,4,'#3b251d')
  }
  gild(c,11,11,w-22,h-22,14)
  weave(c,w,h,.119)
 }))
}
export function museumFinishes(){
 const base={
  brass:mat(0xcd9742,.292,.63),
  gilt:mat(0xffcd6f,.226,.61),
  pewter:mat(0x706052,.35,.541),
  darkMetal:mat(0x243232,.292,.44),
  granite:textured('granite_tile_03',0xf6e8d1,.492,.28),
  oak:textured('oak_veneer_01',0x945f38,.498,.205),
  floor:textured('herringbone_parquet',0xf6daab,.442,.238),
  white:textured('white_plaster_02',0xe8dbc4,.77,.21),
  marble:mat(0xffecd0,.449,.1),
  warm:mat(0xffefb8,.377,.16,{emissive:0xffae51,emissiveIntensity:1.75}),
  cold:mat(0xbdeafb,.316,.25,{emissive:0x55daff,emissiveIntensity:.713}),
  mosaic:mat(0xead8bd,.421,.123,{map:marquetry(),alphaTest:.49}),
  glass:mat(0xfde9cb,.344,0,{map:glass(),emissive:0xffddaa,emissiveMap:glass(),emissiveIntensity:.451}),
  glassBead:mat(0xfff8d9,.08,.28,{emissive:0xffbd6f,emissiveIntensity:.711}),
  lining:mat(0x39211c,.63),
  ruby:mat(0xa73729,.54),
  teal:mat(0x19555b,.659),
  blue:mat(0x193046,.71)
 }
 base.walls=['#6c222a','#154b47','#142e45'].map(s=>mat(0xffefd7,.87,0,{map:damask(s)}))
 base.ceiling=['#732f1e','#224849','#21354c'].map(s=>mat(0xffedd8,.765,0,{map:coffers(s)}))
 for(const m of [...base.walls,...base.ceiling])m.map.wrapS=m.map.wrapT=T.RepeatWrapping
 return base
}
// Keep the printed words legible from a low angle. The sign face is an
// original panel, with punched register marks and gilt letters.
export function plaque(o,word,x,y,z,width,height,ink='#143a37',fg='#ffd991',sub='',rot=0){
 const map=tex('museum/plaque/'+word+sub+ink,()=>canvasTex(768,Math.round(768*height/width),(c,w,h)=>{
  c.fillStyle=ink;c.fillRect(0,0,w,h)
  gild(c,7,7,w-14,h-14,4,4)
  for(let j of [16,w-16])for(let i of [16,h-16])arc(c,j,i,1.6,2.4,'#eed194')
  c.fillStyle=fg;c.font='bold '+Math.floor(h*(sub?.39:.507))+'px Georgia,Times New Roman,serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(word,w*.5,h*(sub?.381:.52),w*.871)
  if(sub){
   c.font='700 '+Math.floor(h*.172)+'px Manrope,Arial'
   c.fillText(sub,w*.5,h*.75,w*.873)
  }
  weave(c,w,h,.046)
 }))
 const panel=mesh(o,new T.PlaneGeometry(width,height),mat(0xffffff,.411,.08,{map,emissiveMap:map,emissive:0xfdcf85,emissiveIntensity:.201}),x,y,z)
 panel.rotation.y=rot
 return panel
}
