import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,mat,mesh,mix,oval,PI,plane,ring,rng,rod,TAU,textured,tint,V} from './geo'
import {circ,disk,grain,particles,profile,tile} from './details'
import {epiphyte,hangingVine,limb,liana,rootFan,solidLimb} from './jungleWood'
import {spray} from './canopy'
import {scenery} from './worldProps'
import {coords,Panorama} from './nevaMesh'

const ivory=0xfff0ca,gilt=0xfac165,jade=0x309997,verm=0xaa5235,basalt=0x514132,shade=0x252422
const greens=[0xf5eadd,0xd6d0bb,0xe6e8c6,0xe9e2de]
function patina(){
 return tile('temple/grime',(c,W,H)=>{
  const next=rng(1221)
  c.fillStyle='#dfdbc5';c.fillRect(0,0,W,H)
  for(let j=0;j<2056;j++){
   const x=next()*W,y=next()*H,r=.271+next()**13*15.733
   const shade=next()<.48?'85,59,37':'61,68,41'
   c.fillStyle='rgba('+shade+','+(.06+next()*.249)+')'
   c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
   if(next()>.61){
    c.fillStyle='rgba(54,41,25,.371)'
    c.fillRect(x,y,1+next()*3,1+next()*4)
   }
  }
 },256)
}
function worn(m,size=1){m.vertexColors=true;m.userData.metres=size;return m}
export function ruinWare(){
 const m={
  stone:worn(textured('mossy_sandstone',0xfff4ee,.79,.783),3.712),
  rock:worn(textured('mossy_stone_wall',0xffffff,.853,.771),2.912),
  cornice:worn(textured('mossy_rock',0xfff6eb,.726,.367),1.311),
  gilt:worn(mat(0xffffff,.519,.407,{map:patina()}),.864),
  enamel:worn(mat(0xffffff,.431,.177,{map:patina(),normalMap:imageTex('textures/mossy_rockN.webp',true),normalScale:new T.Vector2(.21,.21)}),.881),
  black:worn(mat(0xffffff,.848,.041,{map:grain('matte')}),.617)
 }
 return m
}
function inlaidMap(){
 return tile('temple/edging',(c,W,H)=>{
  const next=rng(116)
  c.fillStyle='#625243';c.fillRect(0,0,W,H)
  c.lineCap='square';c.lineJoin='miter'
  for(let [y,h,color] of [[0,10,'#a58554'],[12,3,'#bbad8b'],[17,91,'#2e6967'],[114,3,'#baa272'],[120,8,'#8d7654']]){
   c.fillStyle=color;c.fillRect(0,y,W,h)
  }
  for(let dx=-64;dx<W;dx+=128){
   c.save();c.translate(dx,0)
   c.beginPath()
   c.moveTo(-11,94);c.lineTo(22,94);c.lineTo(22,32);c.lineTo(79,32)
   c.lineTo(79,76);c.lineTo(48,76);c.lineTo(48,55);c.moveTo(46,94)
   c.lineTo(106,94);c.lineTo(106,32);c.lineTo(132,32)
   c.strokeStyle='#352e24';c.lineWidth=18;c.stroke()
   c.strokeStyle='#edc268';c.lineWidth=12;c.stroke()
   c.strokeStyle='#f6dc96';c.lineWidth=3;c.stroke()
   c.rotate(.7853);c.fillStyle='#c55a3e';c.fillRect(125,-59,16,16)
   c.restore()
  }
  for(let j=0;j<H;j+=11)for(let i=0;i<W;i+=12){
   c.strokeStyle='rgba(33,23,17,'+(.234+next()*.147)+')'
   c.strokeRect(i+(j%2)*6,j,12,11)
   c.fillStyle=next()>.7?'rgba(242,212,164,.101)':'rgba(42,32,24,'+(next()*.14)+')'
   c.fillRect(i+(j%2)*6,j,12,11)
  }
  for(let i=0;i<1864;i++){
   c.fillStyle='rgba(62,49,36,'+(.18+next()*.51)+')'
   let x=next()*W,y=next()*H,r=.8+next()**7*7.776
   c.fillRect(x,y,r,r*1.889)
  }
 },1024,128)
}
function band(q,m,x,y,z,width,height){
 if(!m.frieze)m.frieze=worn(mat(0xffffff,.582,.224,{map:inlaidMap()}))
 q.plane(x,y,z,width,height,m.frieze,0xffffff,coords(0,0,width/(8*height),1))
}
// All stone courses in this file are in world Y. The frame's X and Z are
// measured relative to the centre of the sun dial, making the actual stair
// surface agree with the contact box right up to its worn leading edge.
function stone(w,q,m,x,y,z,width,height,depth,c=0xffffff,material=m.stone,contact=true){
 const p=q.point(x,y-height*.5,z)
 q.box(x,p[1],z,width,height,depth,material,c,63,[.693,.769,.967,1])
 if(contact)w.hit(...p,width,height,depth)
}
function ledge(w,q,x0,x1,y,z,name='Ступени храма'){
 w.perch(q.point(x0,y,z),q.point(x1,y,z),name)
}
function steps(w,q,m,b,next){
 const levels=[
  [6.591,20.334,-10.179,8.369,4.446,m.rock],
  [7.243,18.137,-9.591,7.151,.835,m.rock],
  [7.982,16.115,-9.027,6.214,.933,m.stone],
  [8.638,14.738,-8.594,5.267,.867,m.stone],
  [9,13.844,-8.321,4.583,.417,m.cornice]
 ]
 for(let [h,width,z1,z2,r,material] of levels){
  let d=z2-z1,z=(z1+z2)*.5
  stone(w,q,m,0,h-.093,z,width-.136,r,d-.126,0xd6d8c9,material,false)
  // A trim projects over the plain bearing stone. Set both on a single slab.
  stone(w,q,m,0,h,z,width,.14,d,0xdad4c7,m.cornice,false)
  w.hit(...q.point(0,h-r*.5,z),width,r,d)
  for(let sign of [-1,1]){
   let x=sign*(width*.25+1.159)
   if(h>7)band(q,m,x,h-.241,z2-.061,width*.5-2.361,.166)
   for(let j=0;j<4;j++){
    const dx=(j-1.5)*.372
    q.box(sign*(width*.5-.966)+dx,h-.172,z2-.068,.241,.269,.191,m.cornice,0xe3c79b)
   }
  }
 }
 ledge(w,q,-6.463,-3.179,9,4.399,'Край площадки')
 ledge(w,q,3.179,6.463,9,4.399,'Край площадки')
 // A shallow flight of alternating stones.
 for(let j=0;j<17;j++){
  let h=9-.188*j,z=4.732+j*.294
  let d=.302
  stone(w,q,m,0,h,z,3.849,.779,d,0xf7efe6,m.stone)
  for(let k=-2;k<=2;k++){
   let x=k*.766
   let col=greens[Math.floor(next()*4)]
   q.box(x,h-.075,z+.058,.758,.142,.229,m.cornice,col,47,[.541,.784,1,1])
   if(k!==2)q.box(x+.382,h-.069,z+.167,.011,.122,.028,m.black,0x403829)
  }
  for(let sign of [-1,1]){
   const color=greens[Math.floor(next()*4)]
   stone(w,q,m,sign*2.122,h+.249,z,.421,1.33,d+.019,color,m.cornice)
  }
 }
 for(let sign of [-1,1]){
  q.pole([sign*2.124,9.236,4.734],[sign*2.124,6.296,9.349],.073,m.enamel,0x5fa28d,8)
  for(let j=0;j<4;j++){
   const x=sign*(4.156+.335*j)
   const z=5.019+j*.993
   let h=8.641-j*.67
   epiphyte(w.g,b,q.point(x,h-.037,z),.37+next()*.59,next,0x77b937,9)
  }
 }
}
// Feathered sun. These are true raised tesserae. One break on the lower
// west edge exposes the darker bed of mortar below.
export function rosette(q,m,x,y,z,r,ground=false,seed=93){
 const next=rng(seed)
 function at(a,t,h){
  const u=Math.cos(a)*r*t,v=Math.sin(a)*r*t
  return ground?q.point(x+u,y+h,z-v):q.point(x+u,y+v,z+h)
 }
 function segment(a,b,inner,outer,lift,material,col){
  const A=at(a,inner,lift),B=at(a,outer,lift),C=at(b,outer,lift),D=at(b,inner,lift)
  q.quad(material,col,A,B,C,inner?D:null)
  if(!ground&&lift>.028){
   q.quad(m.cornice,0xd8c3ac,B,at(a,outer,.007),at(b,outer,.007),C)
   q.quad(m.black,basalt,A,D,at(b,inner,.006),at(a,inner,.006))
  }
 }
 for(let j=0;j<48;j++){
  let a=j*TAU/48,b=(j+1)*TAU/48
  segment(a,b,0,1,.003,m.black,0x372f27)
  let k=next(),i=.008
  if(seed===93&&j>26&&j<32&&k<.58){segment(a,b,0,.291,ground?.009:.046,m.enamel,0x1f807d);continue}
  segment(a+i,b-i,.957,.999,.016,m.gilt,0xf0b763)
  let height=ground?.009:.089+.027*k
  if(j%3===0)segment(a+i,b-i,.733,.941,height*.86,m.enamel,verm)
  else segment(a+i,b-i,.711,.941,height*.831,m.enamel,j%3===1?jade:0x1b6362)
  const u=(a+b)/2
  segment(a+i,b-i,.667,.699,height*.7,m.gilt,ivory)
  segment(a+i,b-i,.359,.404,height*.71,m.enamel,0x38a9a1)
  if(j%2===0){
   q.quad(m.gilt,gilt,at(a+i,.413,height),at(u,.639,height),at(b-i,.413,height))
  }else{
   q.quad(m.enamel,0x95c2a1,at(a+i,.635,height),at(u,.46,height),at(b-i,.635,height))
  }
  segment(a+i,b-i,.301,.338,height*.33,m.gilt,gilt)
  segment(a,b,0,.291,ground?.009:.046,m.enamel,0x1f807d)
 }
 if(!ground){
  q.pole([x,y,z+.046],[x,y,z+.209],r*.249,m.gilt,0xd9a760,21,r*.213,true)
  q.pole([x,y,z+.202],[x,y,z+.267],r*.153,m.black,0x24221d,17,r*.12,true)
 }
}

// Carved guardians. A profile swept across the stone gives the bird a
// distinct forehead, orbital shelf, cutting edge and the curve of the hook.
function guardian(q,m,x,y,z,s=1){
 const f=q.cloneAt(x,z)
 function cube(X,Y,Z,a,b,c,tone=0xffdcae,material=m.cornice){
  f.box(X*s,y+Y*s,Z*s,a*s,b*s,c*s,material,tone)
 }
 const cap=[
  [-.32,-.61,.32],[-.43,.186,.417],[-.274,.489,.381],[.251,.519,.369],
  [.475,.428,.283],[.739,.263,.218],[.875,.017,.136],[.906,-.22,.062],
  [.883,-.413,.014],[.722,-.177,.132],[.499,-.094,.255],[.35,-.307,.31],
  [.233,-.674,.283],[-.211,-.653,.31]
 ]
 function p([Z,Y,r],sign){return f.point(r*s*sign,y+Y*s,Z*s)}
 const sideFill=(i,j,k,sign,col,material)=>{
  const a=p(cap[i],sign),b=p(cap[j],sign),c=p(cap[k],sign)
  if(sign===1)f.quad(material,col,a,b,c)
  else f.quad(material,col,a,c,b)
 }
 for(let j=0;j<cap.length;j++){
  const a=cap[j],b=cap[(j+1)%cap.length]
  let isBill=j>3&&j<10
  f.quad(isBill?m.enamel:m.cornice,isBill?0x356665:ivory,p(a,-1),p(b,-1),p(b,1),p(a,1))
 }
 for(let t of [-1,1]){
  for(let j=1;j<=2;j++)sideFill(0,j,j+1,t,0xf8d9a8,m.cornice)
  sideFill(0,3,11,t,ivory,m.cornice)
  sideFill(0,11,12,t,ivory,m.cornice)
  sideFill(0,12,13,t,ivory,m.cornice)
  sideFill(3,4,10,t,0xe1ceb3,m.stone)
  sideFill(3,10,11,t,0xe1ceb3,m.stone)
  for(let j=4;j<6;j++)sideFill(10,j,j+1,t,j===4?0x428f83:0x388376,m.enamel)
  sideFill(6,7,9,t,0x2a6258,m.enamel)
  sideFill(7,8,9,t,0x2a6258,m.enamel)
  sideFill(10,6,9,t,0x386b61,m.enamel)
  for(let [r,a,b,col,mx] of [[.214,.264,.432,0xb08347,m.cornice],[.164,.427,.474,gilt,m.gilt],[.107,.471,.518,shade,m.black],[.047,.513,.531,ivory,m.enamel]]){
   f.pole([t*s*a,y+s*.188,s*.137],[t*s*b,y+s*.188,s*.137],r*s,mx,col,14,r*s*.91,true)
  }
  for(let i=0;i<3;i++){
   const u=.127*i
   f.pole([t*.396*s,y+s*(-.12-u),.126*s],[t*.356*s,y+s*(-.165-u),-.231*s],.027*s,m.enamel,0x46877d,5)
  }
 }
 cube(0,-.691,-.148,.991,.193,1.037)
 cube(0,-.798,-.146,.894,.066,.951,jade,m.enamel)
 cube(0,-.885,-.154,1.233,.143,1.138,0xf8d395)
 for(let i=-2;i<=2;i++){
  let t=1-.239*Math.abs(i)
  f.pole([i*.118*s,y+.316*s,-.097*s],[i*.168*s,y+s*(.584+.213*t),-(.391+.107*t)*s],.109*s,m.cornice,0xe2ddd0,6,.063*s,true)
 }
}
function pillar(w,q,m,x,z,y,height,statue=false,broken=false){
 const offset=statue?1.075:.0
 const top=y+height-offset
 const size=statue?1.116:1.294
 const n=Math.max(1,Math.ceil((top-y-.611)/.511))
 const h=(top-y-.492)/n
 const next=rng(Math.floor(x*60+z*34+81))
 for(let j=0;j<n;j++){
  let t=j/n
  let r=size*.541*(1-t*.196)
  let color=greens[Math.floor(next()*4)]
  const p=y+.31+h*j
  q.pole([x,p,z],[x,p+h-.019,z],r,m.stone,color,11,r*.981,true)
  if(j%2===1){
   q.pole([x,p-.047,z],[x,p+.046,z],r*1.115,m.cornice,0xf2e1ce,12,r*1.115,true)
   q.pole([x,p-.014,z],[x,p+.017,z],r*1.125,m.enamel,j%3===0?verm:jade,12)
  }
 }
 q.box(x,y+.114,z,size*1.28,.231,size*1.28,m.cornice,0xd6c5aa)
 q.box(x,y+.281,z,size*1.117,.156,size*1.117,m.cornice,0xe6d9c3)
 if(broken){
  q.pole([x,top-.223,z],[x,top,z],size*.499,m.cornice,ivory,9,size*.434,true)
 }else{
  q.box(x,top-.219,z,size*.991,.167,size*.991,m.cornice,0xe7dbc4)
  q.box(x,top-.104,z,size*1.213,.207,size*1.213,m.cornice,ivory)
  band(q,m,x,top-.113,z+size*.608,size*1.216,.134)
 }
 let span=size*(broken?.694:1.068)
 w.hit(...q.point(x,(y+top)*.5,z),span,top-y,span)
 if(statue){
  guardian(q,m,x,top+.939,z+.211,1)
  w.hit(...q.point(x,top+.731,z+.343),.821,1.473,1.111)
  ledge(w,q,x-.263,x+.263,top+1.473,z+.121,'Птичий страж')
 }else ledge(w,q,x-.377,x+.377,top,z,'Колонна')
}
function sanctuary(w,q,m,next){
 // The two chambers truly connect. There is a second, much narrower
 // entrance at the back of the mound and small light slots in the roof.
 const bottom=9,back=-7.731,front=-3.353,depth=front-back,center=(front+back)*.5
 const half=5.741
 for(let s of [-1,1]){
  const low=front+.441
  const inner=1.424,outer=half
  stone(w,q,m,s*(inner+outer)*.5,12.238,front,outer-inner,3.247,.877,0xe3d7c1,m.rock)
  stone(w,q,m,s*5.291,12.738,center,.896,3.747,depth-.834,0xeff2d7,m.stone)
  stone(w,q,m,s*(half+.781)*.5,11.293,back,half-.781,2.303,.814,0xf5d3ae,m.rock)
  stone(w,q,m,s*(half+1.289)*.5,9.438,front+.177,half-1.289,.453,1.363,0xefe1ca,m.cornice)
  stone(w,q,m,s*(half+1.351)*.5,9.603,front+.173,half-1.351,.181,1.427,0xd4c1a7,m.cornice)
  for(let k=0;k<2;k++){
   const x=s*(1.811+3.426*k)
   stone(w,q,m,x,12.129,front+.429,.511,2.601,.632,0xdcd1be,m.stone)
   q.box(x,11.851,low+.254,.723,.247,.424,m.cornice,0xf1ddc5)
   q.box(x,9.742,low+.269,.634,.319,.466,m.cornice,0xfcf2d6)
   for(let j=0;j<5;j++){
    const a=9.846+.417*j
    q.box(x,a,low+.294,.47,.113,.11,m.enamel,j%2?0x985932:0x4f8071)
    q.box(x,a+.218,low+.307,.237,.227,.121,m.cornice,ivory)
    q.pole([x,a+.22,low+.359],[x,a+.22,low+.397],.061,m.gilt,gilt,8,.057,true)
   }
  }
  const x=s*3.529
  q.box(x,10.671,low+.028,2.541,2.162,.113,m.stone,0x866649)
  rosette(q,m,x,10.672,low+.093,.984,false,s===-1?93:73)
  for(let i=0;i<5;i++){
   const h=11.391+.157*i
   let d=.19*i
   stone(w,q,m,s*(1.694-d*.497),h,front,.561+d,.166,1.116,0xddcdb8,m.cornice)
  }
  // Matching inside cornice and slots for hanging offerings.
  q.box(s*4.729,11.587,center,.397,.313,3.772,m.cornice,0xc3af90)
  q.box(s*4.747,11.871,center,.701,.287,3.784,m.cornice,0xd5bea1)
  ledge(w,q,s*1.811,s*4.71,9.603,front+.796,'Порог святилища')
 }
 stone(w,q,m,0,12.941,back,11.479,1.677,.814,0xdfd4bf,m.rock)
 stone(w,q,m,0,12.583,front,11.484,.584,1.126,0xe4cdac,m.stone)
 for(let s of [-1,1])stone(w,q,m,s*3.967,12.499,front,3.555,.424,.918,0xd5c7a0,m.stone,false)
 for(let [y,width,d,h,material,color] of [
  [12.823,11.853,5.731,.269,m.cornice,0xe1d9c8],
  [13.067,12.177,6.035,.279,m.cornice,0xf3ebe3],
  [13.751,11.746,5.531,.701,m.rock,0xe4dbc2],
  [13.873,11.881,5.677,.136,m.stone,0xd6ba8e],
  [14.253,11.937,5.837,.396,m.cornice,0xe8dabf],
  [14.461,12.418,6.031,.231,m.cornice,0xefe4d3]
 ])stone(w,q,m,0,y,center,width,h,d,color,material)
 for(let sign of [-1,1]){
  const frame=q.cloneAt(0,center,sign<0?PI:0)
  band(frame,m,0,12.425,.567+depth*.5,11.348,.206)
  band(frame,m,0,14.032,2.924,11.793,.237)
  for(let j=-8;j<=8;j++){
   const x=.677*j
   if(Math.abs(j)<2)continue
   frame.box(x,13.403,2.809,.589,.58,.261,m.stone,0xf1e1c8)
   let token=next()
   if(token<.114)continue
   frame.box(x,13.394,2.943,.366,.387,.063,m.enamel,token<.447?0x205d5b:0x438e81)
   frame.pole([x,13.389,2.967],[x,13.389,3.049],.152,m.cornice,ivory,8,.091,true)
   frame.pole([x,13.39,3.041],[x,13.39,3.082],.061,m.gilt,gilt,9,.058,true)
  }
  guardian(frame,m,0,13.633,3.037,1.441)
 }
 w.hit(...q.point(0,13.805,center+3.375),1.663,2.717,.843)
 w.hit(...q.point(0,13.805,center-3.375),1.663,2.717,.843)
 ledge(w,q,1.769,5.866,14.461,center+2.837,'Фриз храма')
 ledge(w,q,-5.843,-1.739,14.461,center+2.837,'Фриз храма')
 // Crest, hollowed out around an open little high window.
 for(let j=0;j<7;j++){
  const h=14.876+.435*j
  const stop=4.832-.439*j
  const span=.811-.098*Math.max(0,j-3)
  for(let sign of [-1,1]){
   const x=sign*(span+stop)*.5
   stone(w,q,m,x,h,center,stop-span,.447,1.783,greens[Math.floor(next()*4)],j%2?m.stone:m.cornice)
   if(j<4){
    let sx=sign*(stop-.166)
    q.box(sx,h-.116,center+.911,.399,.243,.186,m.enamel,j%2?jade:verm)
   }
  }
 }
 stone(w,q,m,0,17.917,center,3.499,.517,1.993,0xe0dba7,m.cornice)
 stone(w,q,m,0,18.26,center,2.991,.376,1.659,0xddcebf,m.cornice)
 band(q,m,0,17.686,center+.998,3.338,.26)
 ledge(w,q,-1.252,1.252,18.26,center,'Венец храма')
 // The offering plinth is off to the side so the passage itself is clear.
 for(let sign of [-1,1]){
  const x=sign*3.511
  stone(w,q,m,x,9.189,center,1.827,.189,1.623,0xebd8b9,m.cornice)
  stone(w,q,m,x,9.817,center,1.354,.633,1.127,0xe3dfcc,m.rock)
  stone(w,q,m,x,10.069,center,1.677,.254,1.467,0xe2d6b7,m.cornice)
  rosette(q,m,x,10.069,center,.551,true,19)
  ledge(w,q,x-.611,x+.611,10.069,center+.627,'Подношение')
  const fp=q.point(x,10.80,center)
  glow(w.g,...fp,2.135,0xf4b663,.119)
 }
}


function overgrowth(w,q,m,b,f,next){
 const g=w.g
 for(let [x,z,top,h] of [[-5.73,-3.017,14.463,5.169],[-4.749,-2.963,14.464,2.864],[-2.943,-2.946,14.461,1.137],[1.882,-3.739,14.461,2.32],[5.132,-2.883,14.461,3.971],[4.969,-5.114,14.461,3.12],[-2.912,-7.938,14.461,4.589],[-1.211,-5.39,18.267,3.836],[1.078,-5.217,18.253,1.391]]){
  const [X,Y,Z]=q.point(x,top,z)
  epiphyte(g,b,[X,Y-.017,Z],.459+.732*next(),next,0x609122,11)
  let front=z> -5?-2.481:z< -6?-8.613:-4.459
  if(top>17)front=-4.463
  for(let j=0;j<4;j++){
   let off=next()*.511-.241,count=h*(.271+next()*.839)
   hangingVine(g,f,[X+off,Y,q.z+front],count,Math.floor(next()*71)+j*37,.511)
   rod(g,[X,Y+.012,Z],[X+off,Y+.036,q.z+front],.019,f.bark2,6)
  }
 }
 for(let j=0;j<5;j++){
  liana(g,f,q.point(-5.997+j*.716,14.375,-2.471),q.point(-1.878+j*.829,14.354,-2.482),1.089+.34*next(),321+j*3,18,true)
 }
 for(let [x,y,z] of [[-6.449,9,3.979],[5.747,9,1.914],[3.864,9,-2.148],[-1.787,9,3.591],[3.154,9,4.046],[-3.848,9,-1.741],[-4.491,9,-.427],[5.969,9,-7.311],[-2.792,9,-6.417]]){
  epiphyte(g,b,q.point(x,y-.027,z),.431+next()*.911,next,0x789b32,10)
 }
 for(let i=0;i<23;i++){
  const x=next()<.5?9.477+next()*3.642:-8.961-next()*2.93
  const z=-10.172+next()*20.847
  const p=q.point(x,0,z)
  p[1]=w.rawTerrain(p[0],p[2])-.094
  if(p[1]<.73||p[1]>10.978)continue
  epiphyte(g,b,p,.57+next()*1.776,next,0x5e932b,12)
 }
 // A fig rooted high on the roof; exposed runners cling to the masonry.
 const roots=[
  [[-4.618,14.453,-3.774],[-5.428,14.568,-2.651],[-5.632,12.619,-2.409],[-5.867,10.342,-2.886],[-6.407,9.137,-1.538],[-7.177,8.439,-.49],[-8.921,6.767,.322]],
  [[-4.842,14.453,-3.741],[-5.433,14.53,-3.398],[-6.184,14.288,-3.419],[-6.089,11.704,-3.378],[-6.183,9.191,-3.499],[-5.162,8.931,-2.093]],
  [[-4.423,14.453,-3.827],[-3.73,14.597,-3.431],[-3.111,14.583,-2.532],[-3.796,12.891,-2.492],[-4.642,11.761,-2.523],[-4.731,10.716,-2.835],[-4.011,9.277,-2.371],[-3.661,8.932,-1.341]],
  [[-4.633,14.453,-3.781],[-4.091,14.507,-4.917],[-4.073,14.532,-6.618],[-5.683,14.128,-7.674],[-5.922,13.847,-8.553],[-5.737,9.161,-8.233],[-6.616,8.893,-7.599]]
 ]
 for(let j=0;j<roots.length;j++){
  const path=roots[j].map(p=>q.point(...p))
  limb(g,f.bark,path,.223+.075*next(),.047,{n:23,sides:9,seed:671+j*3})
  path.splice(0,1)
  limb(g,f.bark2,path.map(([x,y,z])=>[x+.159,y,z+.102]),.131,.019,{n:18,sides:7,seed:173+j*15})
 }
 const stem=limb(g,f.bark,[[-4.735,14.411,-3.767],[-4.327,15.723,-3.498],[-4.441,16.779,-3.938],[-5.131,18.271,-3.214],[-5.739,19.618,-3.679]].map(p=>q.point(...p)),.401,.138,{n:18,sides:11,seed:29})
 solidLimb(w,stem,5)
 for(let j=0;j<14;j++){
  const a=j*2.397,h=.681+next()*.319
  const p=stem.path.getPointAt(h)
  const u=V(Math.cos(a),.441+.717*next(),Math.sin(a)),len=1.752+next()*1.889
  u.multiplyScalar(len)
  const mid=p.clone().addScaledVector(u,.65)
  const end=p.clone().add(u)
  mid.y-=.543
  limb(g,f.bark2,[p.toArray(),mid.toArray(),end.toArray()],.114,.019,{n:6,sides:6,seed:39+j*71})
  for(let k=0;k<5;k++){
   let t=k*2.413+.221*j,z=1.099+next()*1.343
   let tip=end.clone().lerp(mid,.573*next())
   spray(g,f.crown,tip.toArray(),t,z,z*.826,.21+next()*.67,.688+next()*.913,0xc4d971,k%4,1)
  }
 }
}
export function ruins(w,b,f){
 const q=new Panorama(null,43,-48),m=ruinWare(),next=rng(77329)
 steps(w,q,m,b,next)
 rosette(q,m,0,9,0,1.958,true)
 sanctuary(w,q,m,next)
 for(let sign of [-1,1]){
  pillar(w,q,m,sign*3.464,2.868,9,3.317,true)
  pillar(w,q,m,sign*5.796,3.123,9,sign===1?3.922:1.477,false,sign<0)
  pillar(w,q,m,sign*6.091,-.311,9,sign===-1?2.874:4.617,false,sign===1)
  pillar(w,q,m,sign*4.021,6.768,7.243,sign===-1?1.089:2.611,false,sign<0)
  pillar(w,q,m,sign*3.661,9.259,4.617,3.854,true)
 }
 overgrowth(w,q,m,b,f,next)
 ruinGarden(w,q,next)
 q.flush(w.g,{name:'Храм солнечных птиц'})
 particles(w,{count:94,origin:[43,11.631,-53.553],size:[8.769,4.851,7.399],radius:.049,alpha:.641,color:0xffcd74,speed:.076,movement:.457,glimmer:true,seed:218})
}

function ruinGarden(w,q,next){
 const place=(id,sites,wind=.071,distance=53)=>{
  scenery(w,id,sites.map(([x,y,z,...other])=>[...q.point(x,y,z),...other]),{distance,wind})
 }
 for(let sign of [-1,1]){
  for(let [x,z,width,d] of [[3.464,2.868,2.477,2.517],[5.796,3.123,2.674,2.473],[6.091,-.311,2.536,2.736],[3.511,-5.542,3.283,3.443]]){
   ao(w.g,...q.point(sign*x,9.004,z),width,d,.444)
  }
  ao(w.g,...q.point(sign*3.622,9.005,-2.173),7.61,2.07,.489)
 }
 place('Vine',[[-5.7,14.486,-2.459,0,1.053],[-4.921,14.418,-2.44,0,.684],[4.867,14.478,-2.511,.11,.663],[5.748,14.434,-2.471,1.37,.945],
  [1.548,17.917,-4.497,0,.479],[-4.492,14.43,-8.617,1.031,.777],[-1.709,14.464,-2.497,2.146,.376]],.083,61)
 place('Moss',[[-3.767,14.452,-2.419,.11,.633],[-1.261,17.892,-4.493,.147,1.226],[1.348,14.477,-2.468,.033,.769],
  [3.194,14.412,-2.417,-.179,.529],[5.516,14.458,-2.427,.194,.834],[5.722,14.441,-8.61,.322,1.163],[-4.264,14.385,-2.486,.341,.769]],.078,54)
 place('Ivy',[[-5.023,9.013,1.539,.733,2.263],[5.162,9.005,-1.912,1.77,1.839],[2.921,9.012,2.817,1.882,2.016],[-4.863,10.072,-5.163,2.79,.528],
  [-3.774,14.462,-3.266,.417,2.223],[2.751,14.465,-3.766,2.399,1.884],[-4.449,9.007,-1.798,1.713,1.457]],0,38)
 place('Monstera',[[-5.623,8.992,1.043,-.37,1.113],[4.898,8.984,-1.662,.776,.721],[-3.876,8.996,-1.494,1.482,.694],[3.627,8.969,3.463,1.917,.743],
  [-2.431,14.454,-3.729,2.118,.916],[4.768,14.455,-6.016,.937,1.191]],.057,47)
 place('Red',[[-5.416,8.987,1.973,.855,.863],[4.976,8.981,-1.717,1.678,1.157],[-3.867,14.454,-3.893,.115,.892],[2.913,7.221,6.778,1.745,.931]],.057,57)
 place('Crumbled',[[-4.121,6.581,7.707,.058,.863],[5.372,6.579,7.644,.12,.773]],0,54)
 place('Rubble',[[-7.717,7.212,-3.942,.713,.629],[7.671,7.972,-.298,-.918,.574],[-3.371,6.529,7.812,1.213,.621]],0,53)
 for(let [x,y,z,width,height,d] of [[-4.289,6.598,7.767,3.61,.583,.886],[5.443,6.584,7.618,3.471,.523,.809],[7.624,7.918,-.268,.783,.814,.817]]){
  w.hit(...q.point(x,y+height*.5,z),width,height,d)
 }
 // The last freestanding portal stands apart from the ceremonial mound.
 const x=40.843,z=-61.274,y=w.terrain(x,z)-.216
 scenery(w,'Door',[[x,y,z,0,1.27]],{distance:67,tag:'Заросшие ворота'})
 w.hit(x-1.777,y+1.783,z,1.481,3.588,1.984)
 w.hit(x+1.778,y+1.783,z,1.481,3.588,1.984)
 w.hit(x,y+4.037,z,5.077,1.241,1.683)
 w.perch([x-1.517,y+4.657,z],[x+1.439,y+4.657,z],'Каменные ворота')
}
