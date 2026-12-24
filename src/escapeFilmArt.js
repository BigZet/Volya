import {rng,TAU,PI} from './geo'
import {rows,strips,targets,extent} from './escapeFilmRules.js'

const [width,height]=extent
const W=1080,H=720,U=W/width
const ink='#141c29',paper='#ffedbc',white='#fffae3'
const skyColors=[
 ['#2f7ca3','#f5b394','#fce1a7','#6788a5','#39496c','#182d48'],
 ['#2d3567','#d9707d','#fdb881','#714775','#422d57','#191d39'],
 ['#152436','#35616c','#b5ba9c','#255768','#164557','#0d2937'],
 ['#205079','#8296bf','#f7cab5','#527197','#304f72','#1b2c4e']
]
function rect(c,x,y,w,h,tint){
 c.fillStyle=tint;c.fillRect(x,y,w,h)
}
function point(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
}
function path(c,shape,fill,stroke,width=1){
 const p=new Path2D(shape)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function stroke(c,x,y,u,v,tint,w=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
 c.strokeStyle=tint;c.lineWidth=w;c.stroke()
}
function gradient(c,x,y,u,v,...cols){
 const q=c.createLinearGradient(x,y,u,v)
 for(let [i,col]of cols.entries())q.addColorStop(i/(cols.length-1),col)
 return q
}
function glow(c,x,y,r,from,to){
 const q=c.createRadialGradient(x,y,0,x,y,r)
 q.addColorStop(0,from);q.addColorStop(1,to);point(c,x,y,r,q)
}
function text(c,label,x,y,size,color,weight='700',font='Manrope,Arial'){
 c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.fillText(label,x,y)
}
function arches(c,x,y,n,w,h,color){
 for(let i=0;i<n;i++){
  c.beginPath();const xx=x+w*i
  c.moveTo(xx,y);c.lineTo(xx,y+h);c.lineTo(xx+w*.093,y+h)
  c.bezierCurveTo(xx+w*.093,y+h*.17,xx+w*.907,y+h*.17,xx+w*.907,y+h)
  c.lineTo(xx+w,y+h);c.lineTo(xx+w,y);c.closePath()
  c.fillStyle=color;c.fill()
 }
}
function sky(c,r,bg,i){
 const [top,middle,horizon]=bg
 rect(c,0,0,W,H,gradient(c,0,0,0,440,top,middle,horizon))
 const [sx,sy,radius]=[[730,274,91],[470,347,61],[362,245,39],[267,219,71]][i]
 glow(c,sx,sy,radius*3.25,i===2?'#ecf4dd61':'#ffecb7cb','#fff0be00')
 point(c,sx,sy,radius,i===2?'#cfcfb7':i===3?'#ede8cc':'#fff1bf')
 for(let k=0;k<355;k++){
  const x=r()*W,y=r()*280+37
  if(i===2||i===3){
   if(Math.hypot(x-sx,y-sy)>radius)point(c,x,y,r()*1.8+.27,r()<.34?'#f7e7caad':'#d8dbd92f')
  }
 }
 // Layered cloud bands in the light of the projector.
 for(let k=0;k<22;k++){
  const d=r(),x=r()*1360-200,y=82+d*331
  const l=(1-d)*310+r()*180+95,h=(1-d)*28+r()*13+7
  const shade=k%3===0||i===2
  c.save();c.translate(x,y);c.scale(l/315,h/67)
  path(c,'M0 66 Q66 60 82 43 Q88 32 116 33 Q131 10 169 13 Q194 -9 222 23 Q249 13 269 44 Q295 57 333 64 L219 63 L237 68 L58 66Z',shade?top+(i===2?'58':'26'):'#ffeedc57')
  stroke(c,48,67,312,67,shade?'#ffedc91d':'#fffbd578',1.9)
  c.restore()
 }
 // Tiny swifts recede over the far bank.
 for(let k=0;k<(i===3?7:14);k++){
  let x=50+r()*935,y=125+r()*205,z=1.8+r()*4.7
  c.save();c.translate(x,y);c.scale(z,z);c.rotate(r()*.6-.27)
  path(c,'M-2 .2 Q-.7 -.58 0 .52 Q1 -.63 1.9 .18 Q.46 0 0 1 Q-.74 .04 -2 .2Z',ink+'bd');c.restore()
 }
}
function neva(c,r,bg,i){
 const [,a,b,middle,near,dark]=bg
 const l=414
 rect(c,0,l,W,H-l,gradient(c,0,l,0,H,i===2?'#b8c0b3':b,middle,near,dark))
 for(let k=0;k<650;k++){
  const d=r(),x=r()*1190-74,y=l+300*d
  const length=8+r()*49+88*d
  const light=r()<.46
  c.lineCap='round'
  stroke(c,x,y,x+length,y+(r()-.5)*2.61,(light?'#fff1ca':dark)+(r()>.5?'40':'23'),(1+d)*2.8)
 }
 if(i===2)return
 const cx=[730,470,362,267][i]
 for(let k=0;k<151;k++){
  const d=r(),x=cx+(r()-.64)*(52+240*d)
  c.globalAlpha=.8-.66*d
  stroke(c,x,l+300*d,x+4+r()*48,l+300*d,paper,1+r()*4)
 }
 c.globalAlpha=1
}
function skyline(c,r,bg,layer){
 const far=layer===0,d=far?.54:.912
 const base=far?417:440,clr=bg[far?3:4]
 let x=-22
 while(x<W){
  const w=d*(r()*143+51),h=d*(r()*65+44),y=base-h
  const shade=far?'#eceee817':'#ffebcf35'
  rect(c,x,y,w,h,clr)
  c.beginPath()
  c.moveTo(x-3,y+1);c.lineTo(x+w*.088,y-h*.119)
  c.lineTo(x+w*.896,y-h*.119);c.lineTo(x+w+3,y+1);c.closePath()
  c.fillStyle=clr;c.fill()
  for(let j=0;j<r()*4;j++)rect(c,x+w*(.23+r()*.37),y-h*.273,w*.056,h*.27,clr)
  for(let k=x+6;k<x+w-7;k+=d*16){
   for(let yy=base-13*d;yy>y+5*d;yy-=18*d){
    rect(c,k,yy,6*d,9*d,r()<.36?'#ffe9a491':shade)
   }
  }
  stroke(c,x+3,y+3,x+w-3,y+3,shade,2)
  stroke(c,x+2,y+7,x+2,base-9,shade,3)
  stroke(c,x,base-12,x+w,base-12,shade,1)
  x+=w-1
 }
}
function spire(c,x,y,scale,color){
 c.save();c.translate(x,y);c.scale(scale,scale)
 const line='#ffdfb7'
 rect(c,-87,-49,174,49,color)
 arches(c,-73,-43,9,16,42,'#fff8cb22')
 rect(c,-24,-105,48,81,color)
 rect(c,-28,-112,56,7,color)
 rect(c,-23,-153,46,34,color)
 path(c,'M-28 -111 L-15 -130 L-14 -157 Q-8 -162 -6 -173 L0 -288 L6 -173 Q8 -162 14 -157 L15 -130 L28 -111Z',color)
 for(let side of [-1,1])for(let k of [9,19]){
  rect(c,side*k-1.5,-106,3,76,'#ffecab40')
  rect(c,side*k-1.5,-148,3,29,'#ffecab67')
 }
 point(c,0,-74,11,line);point(c,0,-74,8,color)
 stroke(c,0,-74,0,-81,line,1.8);stroke(c,0,-74,6,-74,line,1.8)
 point(c,0,-264,4,color);point(c,0,-286,3,color)
 stroke(c,0,-289,0,-306,color,2);stroke(c,-7,-301,7,-301,color,2)
 c.restore()
}
function basilica(c,x,y,scale,color){
 c.save();c.translate(x,y);c.scale(scale,scale)
 rect(c,-124,-108,248,119,color)
 rect(c,-84,-159,168,52,color)
 point(c,0,-154,80,color)
 rect(c,-17,-254,34,34,color)
 point(c,0,-253,17,color)
 stroke(c,0,-266,0,-292,color,5)
 stroke(c,-9,-280,9,-280,color,4)
 for(let side of [-1,1]){
  rect(c,side*111-19,-151,38,57,color)
  point(c,side*111,-152,19,color)
  stroke(c,side*111,-184,side*111,-151,color,3)
 }
 for(let k=0;k<17;k++){
  const t=(k-8)/10
  if(k%2===0)stroke(c,t*95,-146,t*95,-107,'#fff2d94b',3)
  c.beginPath();c.moveTo(1,-234)
  c.bezierCurveTo(t*62,-228,t*93,-193,t*94,-162)
  c.strokeStyle='#fff1bf50';c.lineWidth=1.5;c.stroke()
 }
 for(let k=0;k<11;k++)rect(c,(k-5)*20-4,-80,8,78,'#ffecbc66')
 path(c,'M-131 -79 L0 -126 L131 -79Z',color,'#f9dabc67',2.8)
 rect(c,-128,-80,256,4,color);rect(c,-128,-78,256,5,'#fff5c740')
 c.restore()
}
function leave(c,x,y,angle,flip,color){
 c.save();c.translate(x,y);c.scale(flip,1);c.rotate(angle)
 rect(c,-13,-21,358,10,color);rect(c,-14,-37,359,3,color)
 for(let k=0;k<17;k++)rect(c,k*21,-36,3,17,color)
 path(c,'M-20 -12 L338 -12 L320 -4 Q95 -5 33 65 L-24 59Z',color)
 for(let k=0;k<4;k++){
  const xx=k*46
  path(c,`M${xx+8} -9 h32 l-23 ${35-7*k}Z`,'#f5beb335')
 }
 for(let k=0;k<3;k++){
  const xx=k*134
  rect(c,xx,-89,5,68,color)
  point(c,xx+2.5,-91,8,paper)
  glow(c,xx+3,-91,37,'#ffe5a8d0','#fff2d500')
 }
 c.restore()
}
function bridge(c,bg){
 const color=bg[5]
 arches(c,-14,441,2,139,80,color)
 arches(c,W-256,441,2,139,80,color)
 for(let side of [0,1]){
  const x=side?W-221:221
  leave(c,x,460,-.745,side?-1:1,color)
  rect(c,x-43,452,86,49,color)
  rect(c,x-48,479,96,24,color)
  for(let k=0;k<4;k++)stroke(c,x-36+k*19,493,x-15+k*19,493,'#ffecab3d',2)
  stroke(c,x-50,508,x+66,508,'#fcd48b8c',3)
  stroke(c,x-79,514,x+26,514,'#fff0b856',2)
 }
}
function boat(c,x,y,d,color){
 c.save();c.translate(x,y);c.scale(d,d)
 const light='#ffe2a5'
 path(c,'M0 -8 H305 L254 35 H27Z',color)
 rect(c,21,-49,222,42,color);rect(c,69,-85,124,34,color)
 rect(c,115,-122,27,46,color);rect(c,112,-126,33,7,color)
 stroke(c,81,-136,81,-75,color,3);stroke(c,0,-3,81,-125,color,1)
 stroke(c,164,-96,277,-4,color,1)
 path(c,'M81 -138 L116 -132 L81 -126Z','#dc5c4c')
 for(let k=0;k<10;k++)rect(c,35+20*k,-38,13,21,light)
 for(let k=0;k<5;k++)rect(c,84+20*k,-78,13,16,'#f9dbac71')
 stroke(c,18,14,275,14,'#da6651',4)
 stroke(c,-52,38,291,38,'#fbe4a5bd',4)
 stroke(c,32,46,239,46,'#fcf4d57a',6);c.restore()
}
function storm(c,r,bg){
 path(c,'M821 227 L16 119 V484 L826 252Z',gradient(c,0,0,810,0,'#f8ecaf00','#fcdfae26','#ffec96da'))
 path(c,'M455 147 L387 267 H406 L340 372 L365 305 H341Z','#fff4d887')
 for(let i=0;i<900;i++){
  const x=r()*1150,y=r()*720
  stroke(c,x,y,x-9,y+15,'#fff9db23',.97)
 }
 const coal=bg[5],rust='#ae544b',lime='#f7e4ad'
 c.save();c.translate(818,232)
 path(c,'M-63 253 L-30 30 H30 L63 253Z',lime)
 path(c,'M-53 186 L-48 145 H48 L53 186Z M-40 91 L-33 47 H33 L40 91Z',rust)
 path(c,'M0 31 L18 31 L63 258 L2 257Z','#1f384779')
 for(let i=0;i<4;i++)rect(c,-5,56+i*46,11,17,coal)
 rect(c,-38,-38,76,68,coal);rect(c,-31,-32,62,56,lime)
 path(c,'M-46 -38 L0 -73 L46 -38Z',coal)
 stroke(c,0,-70,0,-104,coal,3)
 rect(c,-48,21,96,8,coal);rect(c,-49,2,98,2,coal)
 for(let k=0;k<7;k++)rect(c,-48+k*16,0,2,21,coal)
 point(c,0,-5,18,'#fff8d7');glow(c,0,-4,89,'#ffe98c','#fff2b300')
 c.restore()
 path(c,'M603 495 L698 417 L743 426 L779 404 L879 435 L905 390 L997 377 L1094 325 V530 H611Z',coal)
 for(let j=0;j<7;j++){
  const y=483+j*39
  c.beginPath();const xx=-123+45*Math.sin(j)
  c.moveTo(xx,y)
  for(let i=0;i<7;i++){
   const x=xx+i*224
   c.bezierCurveTo(x+28,y+15,x+72,y+18,x+116,y-9)
   c.bezierCurveTo(x+162,y-37,x+174,y-18,x+224,y)
  }
  c.lineTo(1400,y+67);c.lineTo(-200,y+67);c.closePath();c.fillStyle=bg[3+j%3];c.fill()
  for(let i=0;i<7;i++){
   const x=xx+i*224
   c.save();c.translate(x,y);c.scale(1,(j+8)*.085)
   path(c,'M42 17 Q79 10 116 -12 Q155 -31 189 -9 Q178 -13 177 0 Q138 -19 110 0 Q77 21 42 17Z','#d4e8de93')
   c.restore()
  }
 }
}
function lithograph(c,i){
 const r=rng(397+i*1828),bg=skyColors[i],night=i===3
 c.lineCap='round';c.lineJoin='round'
 sky(c,r,bg,i)
 neva(c,r,bg,i)
 if(i!==2){
  skyline(c,r,bg,0)
  if(i!==1)spire(c,i===0?254:747,424,.88,bg[4])
  basilica(c,i===1?496:night?521:875,428,i===1?.38:night?.54:.47,bg[4])
  skyline(c,r,bg,1)
  if(i===1)bridge(c,bg)
  if(i===3){
   arches(c,-66,451,6,214,78,bg[5])
   for(let x=12;x<W;x+=118){
    rect(c,x,403,4,49,bg[5]);point(c,x+2,402,5,paper);glow(c,x,403,29,'#ffd28eb5','#fdd08000')
   }
  }
  const [x,y,d]=[[513,521,.73],[437,477,.44],[],[219,573,.50]][i]
  boat(c,x,y,d,bg[5])
 }else storm(c,r,bg)
 if(i===0||night){
  const x=i===0?113:964,y=593
  rect(c,x-11,y-273,22,279,ink)
  rect(c,x-24,y-53,48,62,ink)
  for(let j of [-1,0,1]){
   const cx=x+j*53,cy=y-330+(j?32:6)
   c.save();c.translate(cx,cy)
   path(c,'M-2 11 L-19 -27 H19 L2 11Z',paper,ink,6)
   path(c,'M-25 -28 L0 -50 L25 -28 H-25',ink)
   rect(c,-2,-64,4,21,ink)
   path(c,`M0 9 Q0 76 ${-j*55} 91`,null,ink,9)
   glow(c,0,-8,63,'#ffdfaf7a','#ffe1aa00');c.restore()
  }
  rect(c,0,581,W,8,ink)
  for(let k=0;k<16;k++){
   const xx=73*k+4
   rect(c,xx,582,8,73,ink)
   c.beginPath();c.arc(xx+40,623,31,0,TAU);c.strokeStyle=ink;c.lineWidth=4;c.stroke()
  }
 }
 const shade=c.createRadialGradient(543,338,104,540,353,672)
 shade.addColorStop(0,'#f9dea207');shade.addColorStop(.72,'#d0ab7e04');shade.addColorStop(1,'#130f20a3')
 rect(c,0,0,W,H,shade)
 // Grain is generated only once for each reel and never during flight.
 const data=c.getImageData(0,0,W,H)
 for(let k=0;k<data.data.length;k+=4){
  const grain=(r()-.5)*19
  data.data[k]+=grain;data.data[k+1]+=grain;data.data[k+2]+=grain
 }
 c.putImageData(data,0,0)
 rect(c,0,0,W,68,ink+'dc')
 rect(c,0,H-79,W,79,ink+'df')
 rect(c,22,66,W-44,2,paper+'88')
 rect(c,23,H-79,W-46,2,paper+'88')
 for(let k=0;k<21;k++){
  rect(c,0,k*35,16,22,ink+'bc')
  rect(c,W-16,k*35,16,22,ink+'bc')
 }
 c.textAlign='left';text(c,'КАДР   0'+(i+1),42,44,22,paper,'800')
 c.textAlign='center';text(c,strips[i].name,540,49,41,white,'italic 600','Georgia')
 c.textAlign='right';text(c,'НЕВА   /   17',1038,44,22,paper,'800')
}


// Keys are in the same order as the wardrobe. Contours are hinged at the ankles.
const tail=[
 'M-17 -49 L-5 -20 L-49 17 L-42 5 L-67 18 L-56 5 Q-81 19 -84 16Z',
 'M-18 -50 L-6 -24 L-48 10 L-38 -2 L-60 8 L-55 -2 L-70 1Z',
 'M-18 -45 L-6 -24 Q-22 -9 -39 -9 L-39 -15 L-46 -12Z',
 'M-16 -45 L-7 -22 L-43 -2 L-29 -9 Q-37 -6 -55 -8Z',
 'M-17 -47 L-5 -22 L-39 1 L-32 -8 L-54 0 L-50 -10 L-59 -8Z'
]
const bird='M-29 -32 Q-27 -67 0 -78 Q7 -104 33 -97 Q45 -92 45 -82 Q60 -76 55 -54 Q50 -65 45 -64 Q39 -55 32 -59 L28 -56 Q30 -23 0 -18 L-35 -12Z'
const crew='M5 -84 L2 -114 L10 -109 L15 -125 L19 -108 L29 -125 L26 -97 L32 -104 L35 -94Z'
const tool='M-38 4 L-25 10 L13 -52 L16 -48 L-6 9 L1 11 L29 -56 L41 -62 L54 -62 L39 -69 L24 -68 L25 -82 L44 -86 L56 -78 Q53 -99 30 -99 L9 -88 L5 -61Z'
function imprint(c,x,y,d,b,sign,fill,edge,dashed=false,pose=0,hat=false){
 c.save()
 c.translate(x,y)
 const z=.925/d
 c.scale(z*sign,z)
 c.lineJoin='round'
 const silhouette=new Path2D()
 if(b===5)silhouette.addPath(new Path2D(tool))
 else{
  if(b===4)silhouette.addPath(new Path2D(crew))
  silhouette.addPath(new Path2D(tail[b]||tail[0]))
  silhouette.addPath(new Path2D(bird))
  silhouette.addPath(new Path2D('M-9 -24 L0 -25 L-4 -4 L3 -5 L6 0 H-13 L-9 -4Z M8 -26 L16 -26 L14 -5 L20 -6 L24 0 H5 L9 -4Z'))
 }
 if(hat)silhouette.addPath(new Path2D('M3 -97 L3 -101 H14 V-112 H35 V-101 H48 V-97Z'))
 if(edge){
  if(dashed)c.setLineDash([6,4])
  c.lineWidth=dashed?5.1:3.7;c.strokeStyle=ink+'cc';c.stroke(silhouette)
  c.lineWidth=dashed?3.3:2;c.strokeStyle=edge;c.stroke(silhouette)
  if(dashed)c.setLineDash([])
 }
 c.fillStyle=fill;c.fill(silhouette)
 if(!dashed){
  if(b===5){point(c,19,-69,3.5,edge||paper);point(c,21,-57,2.2,edge||paper)}
  else{
   point(c,30,-83,3,edge||paper)
   point(c,30,-83,1.6,ink)
   path(c,'M42 -82 Q35 -73 37 -66 M41 -63 L47 -67 L50 -66',null,edge||paper,1.2)
   path(c,'M30 -77 Q20 -73 16 -80 M28 -73 Q19 -69 15 -76',null,'#feebae87',.71)
   if(pose){
    c.save();c.translate(-3,-56);c.rotate(pose)
    path(c,'M3 6 Q-14 -28 -98 -19 L-89 -12 L-100 -6 L-80 -2 L-92 3 Q-34 25 3 6Z',fill)
    c.restore()
   }else path(c,'M8 -63 Q-18 -64 -25 -37 L-39 -20 Q1 -24 7 -44',null,'#f9e6a36b',1.8)
  }
 }
 c.restore()
}
export function animation(){
 let previous=-1
 const art=document.createElement('canvas');art.width=W;art.height=H
 const draw=(c,f,now,visitors)=>{
  if(f.index!==previous){
   lithograph(art.getContext('2d',{willReadFrequently:true}),f.index);previous=f.index
  }
  c.drawImage(art,0,0)
  c.textAlign='center'
  const poses=targets(f,now)
  c.save();c.beginPath();c.rect(18,69,W-36,H-149);c.clip()
  for(let {row,u,v,d,print,center}of poses){
   const at=W*.5+U*u,y=H*.5-U*v,tint=rows[row].color,sign=center>.08?-1:1
   if(print){
    const sag=43+6*row
    const wire=new Path2D()
    wire.moveTo(0,y-sag);wire.quadraticCurveTo(at*.53,y,at,y)
    wire.quadraticCurveTo(at+(W-at)*.47,y,W,y-sag)
    c.lineWidth=3.3;c.strokeStyle=ink+'e1';c.stroke(wire)
    c.lineWidth=.68;c.strokeStyle=paper+'80';c.stroke(wire)
    stroke(c,at-37/d,y,at+37/d,y,ink,7)
    stroke(c,at-36/d,y+1,at+36/d,y+1,paper+'b2',1.8)
    glow(c,at,y-38/d,102/d,'#fff4c555','#ffd19700')
    imprint(c,at,y,d,print.bird,sign,ink,paper,false,0,!!print.hat)
    continue
   }
   const width=68
   c.lineCap='round'
   glow(c,at,y-34/d,79/d,tint+'8f',tint+'00')
   stroke(c,at-width,y,at+width,y,ink,12)
   stroke(c,at-width,y,at+width,y,tint,4)
   for(let x of [at-width,at+width]){
    stroke(c,x,y+12,x,y-13,ink,11)
    stroke(c,x,y+12,x,y-13,tint,4)
   }
   imprint(c,at,y,d,0,sign,tint+'61',tint,true)
   c.lineWidth=5;c.strokeStyle=ink;c.font='900 22px Manrope,Arial'
   c.strokeText(String(row+1),at-95*sign,y+4)
   text(c,String(row+1),at-95*sign,y+4,22,tint,'900')
  }
  for(let visitor of visitors){
   const {u,v,d,row,b,wing,hat,sign,ok}=visitor
   const marker=poses.find(t=>t.row===row)
   if(marker?.print&&Math.abs(marker.u-u)<.104)continue
   const side=marker?marker.center>.08?-1:1:sign
   const dx=W*.5+U*u,dy=H*.5-U*v
   c.globalAlpha=ok?.96:.79
   if(ok)glow(c,dx,dy-48/d,117/d,'#7ef7d168','#6eeace00')
   imprint(c,dx,dy,d,b,side,ink,ok?'#a2ffd8':'#e1dfcc',false,wing,hat)
   c.globalAlpha=1
  }
  c.restore()
  let caption=f.next?strips[f.index].line:'Поставьте лапки на линии и крикните на F'
  if(!f.next&&poses.some(t=>t.moving))caption='Ловите момент, когда тени совпадут'
  if(!f.next&&poses.some(t=>t.print))caption='Плёнка помнит вашу тень. Остальные можно снять по очереди.'
  text(c,caption,W*.5,H-31,27,paper,'italic 600','Georgia')
  if(f.flash&&now>=f.flash&&now-f.flash<330){
   c.globalAlpha=.81*(1-(now-f.flash)/330)**2
   rect(c,0,0,W,H,'#fff3db');c.globalAlpha=1
  }
 }
 return {draw,W,H}
}
