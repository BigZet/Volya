import * as T from 'three'
import {C,mat,PI,rng,TAU} from './geo'
import {tile} from './details'
import {coords} from './nevaMesh'
import {windowMaterial} from './nevaRooms'

function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function halo(c,x,y,w,a,b){
 const grad=c.createRadialGradient(x,y,.1,x,y,w)
 grad.addColorStop(0,a);grad.addColorStop(1,b)
 rect(c,grad,x-w,y-w,w*2,w*2)
}
function line(c,color,size,x,y,dx,dy){
 c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy)
 c.lineWidth=size;c.strokeStyle=color;c.stroke()
}
function bulb(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function fill(c,color,pts){
 c.beginPath()
 for(let [x,y] of pts)c.lineTo(x,y)
 c.closePath();c.fillStyle=color;c.fill()
}
function curtains(c,side,next,warm,tied=false){
 c.save()
 c.translate(side===1?256:0,0)
 c.scale(-side,1)
 const w=34+next()*82
 for(let j=0;j<16;j++){
  const u=1-j/16
  const center=77+(1-u)*123
  const x=w*u
  const val=128+Math.floor(next()*87)
  const tone=warm?'rgba('+val+','+Math.floor(val*.868)+','+Math.floor(val*.691)+',.393)':'rgba('+Math.floor(val*.942)+','+val+','+Math.floor(val*.979)+',.269)'
  c.fillStyle=tone
  c.beginPath();c.moveTo(-2,-5);c.lineTo(x,-5)
  if(tied){
   c.bezierCurveTo(x*1.08,center,x*.743,231,x*.421,298)
   c.bezierCurveTo(x*.471,336,x*.651,413,x*.971,505)
  }else c.bezierCurveTo(x*.967,98,x*1.116,287,x*1.062,507)
  c.lineTo(-1,515);c.fill()
  if(j%2===0){c.globalCompositeOperation='multiply';c.fillStyle='rgba(55,60,60,.47)';c.fill();c.globalCompositeOperation='source-over'}
 }
 c.restore()
}
function geranium(c,x,y,next){
 const pot=11+next()*8
 c.save();c.translate(x,y)
 rect(c,'#632f25',-pot*.88,0,pot*1.76,-pot*1.77)
 rect(c,'#bc613d',-pot,-pot*1.97,pot*2,pot*.5)
 for(let i=0;i<8;i++){
  const h=-23-next()*77
  const u=next()*52-26
  line(c,'#455a34',1,0,-27,u,h+27)
  c.save();c.translate(u,h);c.rotate(next()*2.2-1.1)
  c.beginPath();c.ellipse(0,0,7,17,0,0,TAU);c.fillStyle=i%2?'#47603c':'#657342';c.fill()
  if(next()>.64){bulb(c,0,-8,7,'#b44943');bulb(c,-4,-11,4,'#e87361')}
  c.restore()
 }
 c.restore()
}
function roomPane(c,row,id,transparent=false){
 const next=rng(37113+row*1327+id*2787)
 const warm=id===1||id===6&&row===1,shades=id===4||id===5&&row===3
 const indoor=c.createLinearGradient(0,1,0,461)
 indoor.addColorStop(0,warm?'#834526':'#222933')
 indoor.addColorStop(.47,warm?'#c88849':'#313b42')
 indoor.addColorStop(.91,warm?'#54382b':'#1b2126')
 rect(c,indoor,0,0,256,512)
 if(warm){
  halo(c,156,171,208,'#ffd479e3','#ffad5500')
  line(c,'#663922',2,147,-2,0,130)
  fill(c,'#ffd78f',[[114,166],[131,123],[164,123],[182,166]])
  bulb(c,148,167,11,'#fff0c6')
 }else{
  const height=173+next()*140
  rect(c,'#6773813f',0,0,255,height)
  for(let i=0;i<6;i++){
   let x=i*43-22,drop=next()*54
   rect(c,'#15171274',x,height-drop,62,512)
   for(let j=0;j<4;j++)rect(c,'#a7a18e24',x+31,height+18+j*46,10,24)
  }
 }
 if(id===2||id===6){
  const x=id===2?22:148
  rect(c,'#201e1b91',x,179,92,226)
  for(let i=0;i<3;i++){
   const y=233+56*i
   rect(c,'#99735b',x,y,92,4)
   for(let j=0;j<7;j++){
    const tint=['#7e463a','#68614e','#924e3b','#3b515c'][Math.floor(next()*4)]
    rect(c,tint,x+4+11*j,y,9,-26-next()*18)
   }
  }
 }
 if(transparent)c.clearRect(0,0,256,512)
 if(shades){
  let v=112+next()*309
  for(let j=0;j<v;j+=11){
   rect(c,'#6c706d',12,j,234,8);rect(c,'#a0a29e',12,j,234,3)
  }
  line(c,'#454443',2,59,0,0,v+3)
  line(c,'#454443',2,196,0,0,v+3)
 }else if(id!==0&&row!==3){
  curtains(c,-1,next,warm,id===1||id===7)
  curtains(c,1,next,warm,id===1||id===7)
 }
 if(!transparent&&(id===3||id===5||id===7)){
  geranium(c,54,477,next)
  geranium(c,211,479,next)
  if(id===3)geranium(c,94,481,next)
 }
 const lacquer=c.createLinearGradient(0,0,99,501)
 lacquer.addColorStop(0,warm?'#4e697330':'#9cbdcb73')
 lacquer.addColorStop(.43,warm?'#4f696b2d':'#48718952')
 lacquer.addColorStop(.67,'#243e482e')
 lacquer.addColorStop(1,'#152c3957')
 c.globalAlpha=transparent?.377:1
 rect(c,lacquer,0,0,256,512)
 c.globalAlpha=1
 const frame=['#d4bd92','#dedbd1','#716355','#375054'][row]
 const second=['#947a58','#959187','#493f37','#172d33'][row]
 const rail=(x,y,w,h)=>{
  rect(c,'#070a0c85',x+6,y+7,w,h)
  rect(c,second,x-2,y-2,w+4,h+4)
  rect(c,frame,x,y,w,h)
  rect(c,'#ffffe847',x,y,w,2)
  rect(c,'#ffffff61',x,y,1.8,h)
  rect(c,'#1409014d',x+w-2,y,2,h)
  rect(c,'#120b0b5d',x,y+h-2,w,2)
 }
 rail(3,3,250,19);rail(4,487,248,18)
 rail(1,5,19,500);rail(236,4,20,502)
 if(row===3||row===0&&id===4){
  rail(84,15,9,476);rail(164,15,9,476)
  for(let i=1;i<5;i++)rail(17,i*95,225,8)
 }else{
  rail(116,16,19,474)
  rail(18,row===1?134:157,222,14)
  if(id%3===1)rail(130,254,110,11)
  if(row===0&&id!==7)rail(16,328,222,8)
  rect(c,second,111,237,7,28)
  rect(c,'#ded7bd',110,237,4,21)
 }
 // Light grime in the rebate, cast shadows from the outer frame.
 const border=c.createLinearGradient(0,0,0,512)
 border.addColorStop(0,'#000000ae');border.addColorStop(.15,'#00000008')
 border.addColorStop(.9,'#00000001');border.addColorStop(1,'#0000007e')
 rect(c,border,0,0,256,512)
 const side=c.createLinearGradient(0,0,256,0)
 side.addColorStop(0,'#00000085');side.addColorStop(.13,'#00000008')
 side.addColorStop(.77,'#1b1e1f01');side.addColorStop(1,'#0c0e12ac')
 rect(c,side,0,0,256,512)
}
function paneMap(transparent=false){
 return tile('neva/window'+(transparent?'/glass':''),(c,W,H)=>{
  for(let row=0;row<4;row++)for(let i=0;i<8;i++){
   c.save();c.translate(i*256,row*512)
   c.beginPath();c.rect(0,0,256,512);c.clip()
   roomPane(c,row,i,transparent)
   c.restore()
  }
 },2048)
}
function innerDoor(c,id){
 const next=rng(762+id)
 const wood=['#673627','#254345','#4d5d4d','#433c34'][id]
 const upper=['#ac7758','#73918d','#95a28e','#84786a'][id]
 const deep=['#331712','#142124','#21312b','#221c18'][id]
 rect(c,deep,0,0,512,768)
 for(let s=0;s<2;s++){
  const x=27+s*230
  rect(c,wood,x,14,225,730)
  for(let j=0;j<1300;j++){
   rect(c,j%2?'#1c151116':'#e2c0a011',x+next()*225,15+next()*682,1+next()*3,32+next()*37)
  }
  for(let [top,h] of [[44,353],[430,211],[662,56]]){
   rect(c,deep,x+18,top,189,h)
   rect(c,upper,x+19,top+3,187,h-2)
   rect(c,wood,x+22,top+3,180,h-6)
   rect(c,deep,x+25,top+6,174,h-12)
   rect(c,upper,x+26,top+9,172,h-14)
   rect(c,deep,x+31,top+9,162,h-19)
   rect(c,wood,x+37,top+15,151,h-32)
   if(top===44&&id!==2){
    const glass=c.createLinearGradient(0,top,0,top+h)
    glass.addColorStop(0,'#43586a');glass.addColorStop(1,'#171d21')
    rect(c,glass,x+34,top+14,157,h-28)
    for(let j=0;j<3;j++){
     line(c,deep,8,x+34,top+15+108*j,157,108)
     line(c,deep,8,x+34,top+15+108*(j+1),157,-108)
     bulb(c,x+112,top+69+108*j,13,'#a98c5c')
    }
   }
  }
  const u=s?x+13:x+212
  rect(c,'#392611',u-8,423,16,82);rect(c,'#b28641',u-7,415,14,82)
  rect(c,'#eed695',u-4,418,5,76)
  for(let y of [417,491])bulb(c,u,y,7,'#cc9650')
 }
 rect(c,upper,4,2,22,743);rect(c,upper,483,2,21,743)
 rect(c,deep,0,735,512,33)
}
function doorMap(){
 return tile('neva/door',(c,W,H)=>{
  for(let i=0;i<4;i++){
   c.save();c.translate(i*512,0);innerDoor(c,i);c.restore()
  }
 },2048,768)
}
export function glazing(m){
 if(m.streetMap){
  m.glass=windowMaterial(paneMap(true))
  m.entry=mat(0xffffff,.498,.134,{map:doorMap(),vertexColors:true})
  return
 }
 const map=paneMap()
 const glass=m.glass=mat(0xffffff,.213,.316,{map,vertexColors:true,emissiveMap:map,emissive:0x77706a,emissiveIntensity:.81,envMapIntensity:.94})
 glass.userData.shadow=true
 glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   // A low room glow survives on the shaded side of the avenue.
   float lamp=clamp((diffuseColor.r-diffuseColor.b)*3.1,0.,1.);
   outgoingLight=mix(outgoingLight,outgoingLight*.517+diffuseColor.rgb*.986,lamp*.761);
   #include <opaque_fragment>
  `)
 }
 m.entry=mat(0xffffff,.498,.134,{map:doorMap(),vertexColors:true})
}
export const windowUV=(row,id)=>coords((id+.008)*.125,(3-row+.006)*.25,.123,.247)
export const doorUV=i=>coords((i+.006)*.25,.005,.247,.99)
export const doorIndex=k=>['bakery','tailor','palace','grocer','hotel','bookshop'].indexOf(k)&3
