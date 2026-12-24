import * as T from 'three'
import {ao,box,C,cyl,grid,group,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,V} from './geo'
import {circ,cloth,disk,grain,metal,profile,tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {centred,mounted,scuff} from './nevaSigns'

const paper=0xf3dfb5,brass=0xd49b5a,green=0x1c4b43,walnut=0x956d53
const palettes=[
 ['#d55c34','#f5e6bd','#253e43','РЯБИНА'],
 ['#dbac47','#8d3424','#f8e7c0','ПШЕНО'],
 ['#27645e','#dcb46a','#f6ecd9','СЕМЕЧКИ'],
 ['#d8ccaf','#285156','#793427','ГРЕЧА'],
 ['#efe4c5','#a4492c','#1c4948','КЛЮКВА'],
 ['#407479','#fad585','#fff6d1','ОРЕХИ'],
 ['#b84232','#f4d56b','#ffe9c2','ЧУМИЗА'],
 ['#385e80','#eddab1','#fde4a0','ЛЁН'],
 ['#286e73','#e7dbba','#eaf0d1','СНАСТИ'],
 ['#56392d','#efbc6f','#f4d5a9','КАТУШКА'],
 ['#db7a36','#472822','#ffe4b6','БЛЁСНЫ'],
 ['#ebd3a4','#2f4d58','#794634','ЛЕСКА'],
 ['#a85237','#f4d798','#edd9bf','ПЕРЬЯ'],
 ['#26535d','#f4cd69','#f8e5d1','БАНТЫ'],
 ['#cca74d','#5d5141','#633521','БУСЫ'],
 ['#ede0bf','#984223','#253d47','ЛЕНТЫ']
]
function randomSeed(c,tone,x,y,r){
 c.save();c.translate(x,y);c.rotate(x*1.495)
 c.fillStyle=tone;c.beginPath();c.ellipse(0,0,r,r*1.94,0,0,TAU);c.fill()
 c.fillStyle='#6e3715aa';c.fillRect(-.67,-r*1.23,1.34,r*2.47)
 c.restore()
}
function packageAtlas(){
 return tile('neva/packages',(c,W,H)=>{
  const next=rng(77)
  for(let i=0;i<16;i++){
   const [bg,ink,text,title]=palettes[i]
   c.save();c.translate((i%4)*256,Math.floor(i/4)*256)
   c.beginPath();c.rect(0,0,256,256);c.clip()
   c.fillStyle=bg;c.fillRect(0,0,256,256)
   c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(12,13,232,230)
   c.lineWidth=1;c.strokeRect(18,18,220,220)
   c.fillStyle=ink;c.fillRect(14,195,228,36)
   c.beginPath();c.arc(128,102,57,0,TAU);c.fill()
   c.fillStyle=bg;c.beginPath();c.arc(128,102,51,0,TAU);c.fill()
   centred(c,'ПТИЧЬЯ ЛАВКА',128,32,177,17,text,'Georgia','bold',true)
   if(i<8){
    for(let k=0;k<21;k++){
     let phi=next()*TAU,u=next()*44
     randomSeed(c,k%2===0?'#fcc76d':'#e3b16a',128+Math.sin(phi)*u,103+Math.cos(phi)*u,3+next()*3.1)
    }
   }else if(i<12){
    c.fillStyle=ink;c.beginPath();c.ellipse(120,101,33,17,.081,0,TAU);c.fill()
    c.beginPath();c.moveTo(145,101);c.lineTo(166,82);c.lineTo(166,116);c.fill()
    c.fillStyle=bg;c.beginPath();c.arc(102,98,4.3,0,TAU);c.fill()
    c.strokeStyle=text;c.lineWidth=2.3
    c.beginPath();c.moveTo(105,130);c.lineTo(139,130);c.stroke()
   }else{
    c.fillStyle=ink;c.beginPath();c.ellipse(128,95,31,22,0,PI,0);c.lineTo(160,115);c.lineTo(96,115);c.fill()
    c.fillRect(83,114,89,6)
    c.fillStyle=bg;c.fillRect(95,105,67,6)
   }
   centred(c,title,128,177,188,29,text,'Georgia')
   centred(c,i<8?'ОТБОРНЫЕ   •   200 г':'СДЕЛАНО В ПЕТЕРБУРГЕ',128,213,201,17,bg,'Arial')
   scuff(c,256,256,i*73,.061)
   c.restore()
  }
 },1024)
}
const productUV=i=>coords((i%4+.008)*.25,(3-Math.floor(i/4)+.008)*.25,.246,.246)
function carton(p,m,x,y,z,w,h,d,i){
 const c=Number.parseInt(palettes[i][0].slice(1),16)
 p.box(x,y+h*.5,z,w,h,d,m.trim,c,14)
 p.plane(x,y+h*.5,z+d*.5,w,h,m.packages,0xffffff,productUV(i))
 p.box(x,y+h-.014,z,w+.006,.027,d+.008,m.trim,0xf0dcbc,11)
}
function basket(p,m,x,y,z,w,h,d){
 p.box(x,y+.028,z,w,.054,d,m.wood,walnut,31)
 for(let a of [-1,1]){
  for(let k=0;k<3;k++)p.box(x,y+h*(k+.5)/3,z+a*d*.5,w+.031,h*.264,.022,m.wood,0xe7bc83,31)
  p.box(x+a*(w*.5-.016),y+h*.5,z,.038,h,d,m.wood,0xfece91,31)
 }
}
function net(p,m,x,y,z){
  p.pole([x,y,z],[x,y+1.017,z],.016,m.cast,0x847b65,7)
  p.pole([x,y,z],[x,y+.271,z],.031,m.trim,0xb15235,8)
  const side=.201,mid=y+1.248
  for(let j=0;j<15;j++){
   const a=TAU*j/15,b=TAU*(j+1)/15
   p.pole([x+side*Math.sin(a),mid-side*1.222*Math.cos(a),z],[x+side*Math.sin(b),mid-side*1.222*Math.cos(b),z],.012,m.cast,0xd9d3c3,5)
  }
  for(let j=-4;j<=4;j++){
   const u=j/5,v=Math.sqrt(1-u*u)
   p.pole([x+u*side,mid-v*side*1.222,z],[x+u*side,mid+v*side*1.222,z],.003,m.cast,0xcecdad,3)
   p.pole([x-v*side,mid-u*side*1.222,z],[x+v*side,mid-u*side*1.222,z],.003,m.cast,0xcecdad,3)
  }
}
function speciesHat(g,m,i){
 const brim=mat([0xddbb7a,0x384766,0xbd6b36,0x285552][i%4],.729,.083,{map:grain('silk')})
 const stripe=mat([0x8c4228,0xc2a85d,0x504033,0xb7c0a7][i%4],.621,.014)
 if(i===1){
  cyl(g,0,.071,0,.142,.138,brim,16,.082)
  let visor=oval(g,0,.021,.091,.133,.019,.111,brim,11)
  visor.rotation.x=.141
  circ(g,0,.043,0,.131,.015,stripe,17)
 }else{
  cyl(g,0,.023,0,.217,.033,brim,21,.208)
  cyl(g,0,.106,0,.141,.152,brim,17,.118)
  cyl(g,0,.071,0,.145,.041,stripe,18,.138)
 }
}
function shelf(w,p,small,m,x0,z0,ry,kind,next,base=3.212,width=2.377){
 const q=p.cloneAt(x0,z0,ry),f=small.cloneAt(x0,z0,ry)
 const end=width*.5
 const h=2.404
 const shelves=kind===1?4:5
 const b=0x36463b
 q.box(0,base+h*.5,-.179,width,h,.076,m.wood,0x89674e,15)
 q.box(0,base+.196,.074,width,.391,.573,m.wood,0xae7b55,31)
 q.box(0,base+.086,.061,width+.062,.147,.631,m.wood,0x715237,31)
 q.box(0,base+h+.127,.073,width+.127,.301,.562,m.wood,0xba8958,31)
 for(let sign of [-1,1]){
  q.box(sign*end,base+h*.5,.021,.082,h,.586,m.wood,0xc28c58,63)
  q.pole([sign*(end-.031),base+.291,.346],[sign*(end-.031),base+h+.218,.346],.019,m.cast,brass,7)
 }
 const heading=['КОРМ И ЛАКОМСТВА','ДЛЯ РЫБАЛКИ','АКСЕССУАРЫ'][kind]
 const plaque=m['plaque'+kind]
 q.plane(0,base+h+.127,.369,width-.097,.247,plaque,0xffffff,coords())
 for(let k=0;k<shelves;k++){
  let y=base+.411+k*.397
  if(kind===1&&k>0&&k<4){
   // The left bay is tall enough for fishing rods and landing nets.
   q.box(.468,y,.086,width-.932,.047,.521,m.wood,0xdca56e,31)
  }else q.box(0,y,.086,width,.047,.521,m.wood,0xdca56e,31)
  if(kind===2&&k===shelves-1){
   for(let j=0;j<4;j++){
    const g=group(w.g,...q.point(-.744+j*.504,y+.029,.129))
    g.rotation.y=ry+(next()-.5)*.331
    speciesHat(g,m,j)
   }
   continue
  }
  const n=kind===1?6:9
  const edge=kind===1?-.098:-end+.164
  const step=(end-.053-edge)/n
  const itemIndex=kind===0?Math.floor(next()*8):kind===1?8+k:12+k
  for(let i=0;i<n;i++){
   const u=edge+step*(i+.47)
   const hh=.238+next()*.077
   const size=step*(.674+next()*.222)
   if(next()>.926)continue
   carton(f,m,u,y+.026,.124,size,hh,.278,(itemIndex+(i>n*.69?1:0))%(kind===0?8:16))
  }
  if(kind!==1){
   for(let i=0;i<3;i++){
    const x=-.814+.811*i
    f.box(x,y-.007,.362,.162,.073,.021,m.trim,paper,15)
    f.plane(x,y-.006,.377,.131,.051,m.price,0xffffff,coords())
   }
  }
 }
 if(kind===1){
  net(f,m,-.391,base+.642,.174)
  net(f,m,-.85,base+.451,.207)
  for(let j=0;j<4;j++){
   const x=-1.077+j*.18
   f.pole([x,base+.43,.266],[x+.039,base+2.328,.224],.013,m.cast,0xc47238,6,.009)
   f.pole([x,base+.415,.263],[x,base+.759,.26],.024,m.cast,0x343849,7)
  }
 }
 const [cx,,cz]=q.point(0,0,.086)
 const a=q.point(-end,0,-.211),b1=q.point(end,0,.422)
 w.hit(cx,base+1.324,cz,Math.abs(a[0]-b1[0]),2.651,Math.abs(a[2]-b1[2]))
 w.perch(q.point(-end,base+2.681,.286),q.point(end,base+2.681,.286),'Полка лавки')
}
function shelfLabel(text){
 const map=tile('neva/shelf/'+text,(c,W,H)=>{
  c.fillStyle='#173a3a';c.fillRect(0,0,W,H)
  c.strokeStyle='#e3b168';c.lineWidth=3;c.strokeRect(5,5,W-10,H-10)
  centred(c,text,W*.5,H*.511,W*.863,H*.616,'#f3d9ac','Georgia','bold',true)
 },512,64)
 return mat(0xffffff,.376,.124,{map,vertexColors:true})
}
export function goods(w,m,q,small){
 const next=rng(9341)
 m.packages=mat(0xffffff,.666,.038,{map:packageAtlas(),vertexColors:true})
 m.packages.userData.shadow=false
 const map=tile('neva/price',(c,W,H)=>{
  c.fillStyle='#f9eeca';c.fillRect(0,0,W,H)
  centred(c,'79 ₽',W/2,H*.5,W*.747,H*.76,'#672916','Georgia')
 },128,64)
 m.price=mat(0xffffff,.631,.031,{map,vertexColors:true})
 for(let [i,title] of ['КОРМ И ЛАКОМСТВА','ДЛЯ РЫБАЛКИ','АКСЕССУАРЫ'].entries())m['plaque'+i]=shelfLabel(title)
 for(let [x,z,a,type] of [[.447,16.721,1,0],[.447,19.313,1,0],[.447,21.965,1,2],
   [10.553,16.721,-1,2],[10.553,19.313,-1,1],[10.553,21.965,-1,1],[2.114,24.617,2,0],[8.773,24.617,2,2]]){
  shelf(w,q,small,m,x,z,PI*.5*a,type,next)
 }
 // A low fruit display creates a perch, without closing either aisle.
 for(let i=0;i<2;i++){
  const x=2.897,z=18.163+i*1.11
  const g=group(w.g,x,4.013,z)
  basket(q,m,x,3.221,z,1.334,.687,.989)
  q.box(x,3.934,z,1.371,.072,1.044,m.wood,0xe7c58a)
  w.hit(x,3.657,z,1.39,.906,1.056)
  for(let k=0;k<6;k++)for(let j=0;j<4;j++){
   let f=oval(g,(k-2.5)*.204+.03*next(),.06+next()*.026,(j-1.5)*.217,.101,.107,.107,
    i?(next()<.5?0xf8a440:0xe98924):(next()<.5?0xb03723:0xd55526),9)
   f.rotation.set(next()*.31,0,next()*.42)
  }
 }
}

