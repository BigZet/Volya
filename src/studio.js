import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'
import {contact} from './wingShell'
import {caneFabric,canePanel,dyedCloth,carpet,folio,lampshade,plantPress} from './wingProps'
import {scenery} from './worldProps'
import {studyDetails} from './homeTouch'
import {cushions,loungeAO} from './homeTextiles'
import {puff} from './lounge'
import {frame} from './workshop'
import {voile} from './architecture'

function edgeGlow(g,m,x,y,z,width,height,c,alpha=.39){
 let map=tile('room/bloom',(c,w,h)=>{
  c.save();c.translate(w*.5,h*.5);c.scale(w*.5,h*.5)
  let fade=c.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,'#ffffffef');fade.addColorStop(.4,'#ffffff78');fade.addColorStop(.84,'#ffffff0f');fade.addColorStop(1,'#fff0')
  c.fillStyle=fade;c.fillRect(-1,-1,2,2)
  c.restore()
 },256)
 const o=plane(g,x,y,z,width,height,flat(c,{map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:alpha,toneMapped:false}))
 o.castShadow=false;o.renderOrder=4
 return o
}
function monitorMap(){
 return tile('room/console',(c,w,h)=>{
  let next=rng(1067),bg=c.createLinearGradient(0,0,0,h)
  bg.addColorStop(0,'#0f2044');bg.addColorStop(.4,'#5e4e85');bg.addColorStop(.563,'#ff877c');bg.addColorStop(.724,'#f6bc75');bg.addColorStop(1,'#24525f')
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  for(let i=0;i<95;i++){
   let x=next()*w,y=next()*h*.39
   c.fillStyle='#dfefe6';c.fillRect(x,y,.7+next()*2,.8+next()*2)
  }
  c.save();c.beginPath();c.arc(789,217,93,0,TAU);c.clip()
  c.fillStyle='#ffe7ab';c.fillRect(677,108,212,119)
  for(let i=0;i<8;i++)c.fillRect(689,229+i*11,203,9-.89*i)
  c.restore()
  c.fillStyle='#46667b';c.fillRect(0,293,w,h-293)
  for(let j=0;j<6;j++){
   const tones=['#b36078','#803d67','#393e6d','#263b5d','#112944','#0e1d33']
   c.fillStyle=tones[j];c.beginPath();c.moveTo(0,h)
   for(let i=0;i<134;i++){
    let x=9*i
    let y=240+j*29+Math.sin(i*.151+j*.71)*16+Math.cos(i*.062+j*.14)*25+next()*6
    y-=Math.max(0,1-Math.abs(x-141-j*56)/169)*100
    y+=Math.max(0,1-Math.abs(x-731-j*9)/203)*63
    c.lineTo(x,y)
   }
   c.lineTo(w,h);c.closePath();c.fill()
  }
  c.fillStyle='#235875';c.beginPath()
  c.moveTo(530,310)
  c.bezierCurveTo(901,321,943,328,831,339)
  c.bezierCurveTo(627,350,594,389,774,397)
  c.bezierCurveTo(1006,416,1123,454,1136,490)
  c.lineTo(319,490);c.bezierCurveTo(494,438,785,435,574,404)
  c.bezierCurveTo(452,365,588,362,770,331)
  c.bezierCurveTo(812,321,616,317,530,310);c.fill()
  c.strokeStyle='#f3bc8d';c.lineWidth=1.5
  for(let i=0;i<57;i++){
   let x=643+next()*182,y=326+next()*121
   c.fillStyle=i%3?'#dcc49e7d':'#e980896e'
   c.fillRect(x,y,next()*23+3,1+next()*2)
  }
  for(let i=0;i<8;i++){
   let x=645+next()*88,y=102+next()*49
   c.strokeStyle='#12243d';c.lineWidth=2.6
   c.beginPath();c.moveTo(x-9,y-3);c.quadraticCurveTo(x-4,y-3,x,y+3)
   c.quadraticCurveTo(x+6,y-3,x+9,y-3);c.stroke()
  }
  c.fillStyle='#ffffffce';c.font='bold 16px Arial'
  c.fillText('Р А Д И О С Т А Н Ц И Я',51,73)
  c.fillStyle='#ffffff';c.font='italic 84px Georgia';c.fillText('Охта-17',46,162)
  c.fillStyle='#ffdfaf';c.font='bold 17px Arial';c.fillText('59°  56′   С         30°  20′   В',54,208)
  c.fillStyle='#061527ca';c.beginPath();c.roundRect(439,414,241,43,17);c.fill()
  for(let i=0;i<6;i++){
   const x=453+i*39
   c.fillStyle=['#6b8db5','#ac718a','#417a6e','#975a61','#d19056','#488796'][i]
   c.beginPath();c.roundRect(x,421,27,27,6);c.fill()
   c.strokeStyle='#f4dfc6';c.lineWidth=1.7;c.beginPath();c.arc(x+13,434,7,0,TAU);c.stroke()
  }
 },1120,480)
}
function monitor(w,g,m,x,y,z){
 const p=group(g,x,y,z)
 p.rotation.y=PI
 const body=m.dusk,lcd=flat(0xffffff,{map:monitorMap(),toneMapped:false})
 const R=2.071,arc=.522,height=.497,top=.373
 const polar=(u,v,r=R,h=height)=>{
  const angle=arc*(u-.5)
  return [r*Math.sin(angle),top+(v-.5)*h,R-r*Math.cos(angle)]
 }
 // Front of a gently curved display. The metal housing follows the same arc.
 const screen=mesh(p,grid(44,1,(u,v)=>polar(.012+.976*u,.047+v*.929)),lcd)
 w.pcDisplay=screen
 screen.userData.dynamic=true
 mesh(p,grid(44,1,(u,v)=>polar(u,v,R+.002)),body)
 mesh(p,grid(44,1,(u,v)=>polar(u,v,R+.036),true),body)
 for(let a of [0,1]){
  const side=grid(44,1,(u,v)=>polar(u,a,R+.002+.034*v),a===0)
  mesh(p,side,body)
  mesh(p,grid(1,1,(u,v)=>polar(a,v,R+.002+.034*u),a===0),body)
 }
 box(p,0,top,-.06,.338,.271,.074,m.iron,.022,1)
 box(p,0,.184,-.097,.077,.343,.074,m.iron,.016,1)
 box(p,0,.105,-.112,.083,.191,.081,m.dusk,.008,1)
 for(let a of [-1,1]){
  let leg=group(p,0,.015,-.11)
  leg.rotation.y=a*1.111
  box(leg,0,0,.173,.039,.029,.368,m.iron,.012,1)
  box(leg,0,.013,.286,.021,.005,.121,m.chrome)
 }
 let badge=label(p,'O R L A',0,.136,.0008,.081,.014,'#181a22','#cbd1e2','bold',180)
 badge.material.toneMapped=false
 disk(p,.492,.136,.061,.003,.008,flat(0x7cefc8),8)
 for(let i=0;i<3;i++){
  let x=.088*i-.093
  pipe(p,[[x,.31,-.09],[x*.83,.056,-.22],[.084,.01,-.334],[.466,.01,-.412]],.0054,m.dusk,12,5)
 }
 contact(g,x,y,z+.054,.709,.341,.618)
 w.hit(x,y+top,z,1.072,height,.114)
 w.hit(x,y+.118,z+.108,.085,.218,.079)
 let border=edgeGlow(p,m,0,.326,-.563,2.081,1.19,0x35b4ea,.248)
 let puddle=edgeGlow(p,m,0,.0016,.059,1.679,.572,0x154cc8,.22)
 puddle.rotation.x=-PI/2
 const cursor=group(w.live,x,y+top,z-.019)
 cursor.rotation.y=PI
 const arrow=new T.Shape()
 arrow.moveTo(-.007,.011);arrow.lineTo(-.007,-.009);arrow.lineTo(-.002,-.003);arrow.lineTo(.006,-.004);arrow.closePath()
 mesh(cursor,new T.ShapeGeometry(arrow),flat(0xffffff,{toneMapped:false}))
 w.tick((t,dt,s,pos)=>{
  let q=.049*Math.sin(t*.439)+.11*Math.sin(t*.107)
  cursor.position.x=x+q
  cursor.position.y=y+top+.058*Math.sin(t*.43)
  cursor.position.z=z-.0018-q*q/(2*R)
 })
}
function fanArray(w,p,m,x,y,z,color){
 const g=group(p,x,y,z)
 const bladeMat=mat(0x5b7384,.47,.15,{emissive:color,emissiveIntensity:.24})
 const rim=mat(0xbbd4d3,.53,.1,{emissive:color,emissiveIntensity:2.17})
 disk(g,0,0,0,.069,.016,m.iron,24)
 ring(g,0,0,.011,.061,.0049,rim,28)
 ring(g,0,0,.011,.052,.0018,m.chrome,23)
 for(let i=0;i<9;i++){
  let a=group(g,0,0,.011);a.rotation.z=i*TAU/9
  let geo=grid(4,5,(u,v)=>{
   let r=.016+.04*v,theta=TAU/9*(.21*u+.397*v*u+v*.68)
   return [Math.sin(theta)*r,Math.cos(theta)*r,.002*(u-.5)]
  })
  mesh(a,geo,bladeMat)
 }
 disk(g,0,0,.015,.019,.013,m.dusk,19)
 ring(g,0,0,.023,.014,.0011,rim,14)
 w.tick((t)=>{rim.emissiveIntensity=1.27+.68*Math.cos(t*1.51+y*13)})
}
function computer(w,g,m,x,y,z){
 const p=group(g,x,y,z)
 p.rotation.y=PI
 const l=.291,h=.596,d=.572
 for(let a of [-1,1])for(let b of [-1,1])cyl(p,.106*a,.018,.216*b,.024,.036,m.iron,12)
 box(p,0,.103,0,l,.143,d,m.dusk,.022,1)
 box(p,0,h-.018,0,l,.036,d,m.dusk,.012,1)
 box(p,-.136,.338,0,.022,.448,d,m.dusk,.01,1)
 box(p,0,.34,-.273,l,.449,.027,m.iron,.011,1)
 for(let a of [-1,1])box(p,.132,.352,a*.258,.029,.429,.024,m.iron,.005,1)
 box(p,0,.347,.259,l-.028,.452,.031,m.iron,.005,1)
 for(let i=0;i<3;i++)fanArray(w,p,m,0,.199+.144*i,.28,[0x48d4e9,0x418be7,0x9652d9][i])
 const board=group(p,-.113,.369,.027)
 board.rotation.y=PI/2
 box(board,0,0,0,.397,.349,.009,m.deepwood,.012,1)
 for(let i=0;i<19;i++){
  let a=.019*i-.17
  box(board,a,.119,.013,.009,.083,.014,i%3?m.iron:m.chrome)
 }
 box(board,-.063,-.069,.085,.242,.045,.159,m.iron,.006,1)
 box(board,-.063,-.062,.166,.216,.017,.006,mat(0x82dee2,.36,.18,{emissive:0x55ced7,emissiveIntensity:1.49}))
 disk(board,-.007,.024,.018,.059,.049,m.iron,16)
 ring(board,-.007,.024,.049,.046,.005,mat(0x9ac9d3,.34,.21,{emissive:0x38a7df,emissiveIntensity:1.91}),18)
 for(let a of [-1,1]){
  pipe(board,[[.047,.012*a+.025,.026],[.077,.097,.107],[.035+.023*a,.172,.148]],.009,m.chrome,14,6)
  box(board,.114+.016*a,.014,.024,.021,.138,.038,m.iron,.003,1)
 }
 const glass=mat(0x87a4bb,.141,.39,{transparent:true,opacity:.297,envMapIntensity:1.23,side:T.DoubleSide,depthWrite:false})
 const window=plane(p,l*.5,.365,0,d-.046,.388,glass)
 window.rotation.y=PI/2
 for(let a of [-1,1])for(let b of [-1,1])rod(p,[l*.5,.359+.19*a,.25*b],[l*.5+.009,.359+.19*a,.25*b],.009,m.chrome,7)
 for(let a=0;a<12;a++)box(p,.103,.599,.178-.032*a,.039,.004,.006,m.gun)
 cyl(p,-.079,.598,.172,.018,.006,m.iron,18)
 circ(p,-.079,.601,.172,.016,.0015,flat(0x59e3ea),19)
 disk(p,0,.069,.287,.021,.004,m.gun,13)
 w.hit(x,y+h*.5,z,l,h,d+.016)
 contact(g,x,y,z,l*1.48,d*1.346,.668)
 let puddle=edgeGlow(p,m,0,.0017,.222,.527,.419,0x627fe7,.29)
 puddle.rotation.x=-PI*.5
}
function keyCaps(){
 return tile('room/keycap',(c,w,h)=>{
  c.fillStyle='#191f29';c.fillRect(0,0,w,h)
  const rows=['˵1234567890−=←','⇥QWERTYUIOP[]','⇧ASDFGHJKL;↵','⇧ZXCVBNM,.?⇧','⌘◇⌥    ▬    ⌥◆⌘']
  c.fillStyle='#d7e8ed';c.font='bold 32px Arial'
  c.textAlign='center';c.textBaseline='middle'
  for(let j=0;j<5;j++){
   const keys=Array.from(rows[j])
   for(let i=0;i<keys.length;i++){
    c.fillText(keys[i],(i+.5)*w/16,(j+.5)*h/5)
   }
  }
 },1024,320)
}
function keyboard(w,g,m,x,y,z){
 const p=group(g,x,y,z)
 p.rotation.y=PI+.041
 const mat1=mat(0x141821,.41,.059,{map:grain('silk')})
 const map=tile('room/topo',(c,W,H)=>{
  c.fillStyle='#142536';c.fillRect(0,0,W,H)
  for(let i=0;i<31;i++){
   c.strokeStyle=i%4===0?'#b3757c':'#485b69';c.lineWidth=i%4===0?1.75:1
   c.beginPath()
   for(let j=0;j<=72;j++){
    const a=j*TAU/72
    let r=(8+i*6.7)*(1+.138*Math.sin(3*a+.16*i)+.347*Math.cos(2*a)+.194*Math.sin(5*a))
    c.lineTo(612+r*Math.cos(a),126+r*Math.sin(a))
   }
   c.closePath();c.stroke()
  }
  for(let i=0;i<28;i++){
   c.strokeStyle=i%5?'#385466':'#689d9d';c.lineWidth=1
   c.beginPath()
   for(let j=0;j<111;j++)c.lineTo(j*5,11*i+33*Math.cos(j*.106+.71*i)+21*Math.sin(j*.035+i*.226))
   c.stroke()
  }
 },764,286)
 let pad=plane(p,.053,.0018,-.017,.779,.264,mat(0xffffff,.742,.021,{map}))
 pad.rotation.x=-PI/2
 const board=group(p,-.046,.005,-.017)
 const keyMat=flat(0xe4f4ff,{map:keyCaps(),toneMapped:false})
 const lit=mat(0x4b9aa7,.519,.21,{emissive:0x40c9d9,emissiveIntensity:.75})
 box(board,0,.008,0,.392,.016,.141,mat1,.009,1)
 box(board,0,.016,0,.377,.009,.126,lit,.005,1)
 for(let row=0;row<5;row++){
  let count=[14,13,12,12,14][row]
  let width=.365/count
  for(let col=0;col<count;col++){
   let n=row===4&&col===3?8:1
   let cx=width*(col+n*.5-count*.5),cz=(row-2)*.0245
   tapered(board,cx,.0235,cz,width*n-.0047,.012,.018,width*n-.0013,.0228,m.dusk)
   const geo=new T.PlaneGeometry(width*n-.0048,.0184)
   let uv=geo.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,(col+uv.getX(i)*n)/16,1-(row+1-uv.getY(i))/5)
   mesh(board,geo,keyMat,cx,.0297,cz).rotation.x=-PI/2
   if(n>1)col+=n-1
  }
 }
 let mouse=group(p,.302,0,.005)
 mouse.rotation.y=.19
 oval(mouse,0,.022,0,.041,.023,.067,m.dusk,16)
 oval(mouse,0,.02,0,.042,.007,.066,lit,16)
 for(let sign of [-1,1])box(mouse,.016*sign,.033,-.029,.03,.011,.048,m.iron,.005,1)
 rod(mouse,[-.004,.039,-.027],[.004,.039,-.027],.012,m.gun,16)
 pipe(p,[[.291,.021,-.055],[.302,.017,-.12],[.373,.015,-.201],[.599,.012,-.364],[.637,.009,-.673]],.0035,m.iron,17,5)
 pipe(p,[[-.047,.022,-.08],[-.062,.011,-.146],[-.329,.015,-.197],[-.406,.01,-.532]],.0039,m.iron,16,5)
 w.hit(x+.046,y+.016,z,.396,.032,.148)
 w.tick(t=>{lit.emissiveIntensity=.961+.14*Math.sin(t*1.81)})
}
function speakers(g,m,x,y,z){
 const shell=mat(0x4b433a,.341,.041,{map:grain('silk')})
 for(let side of [-1,1]){
  let p=group(g,x+side*.711,y,z)
  p.rotation.y=PI+side*.327
  box(p,0,.136,0,.184,.272,.203,shell,.021,1)
  box(p,0,.137,.091,.175,.263,.023,m.iron,.014,1)
  for(let [h,r] of [[.094,.071],[.209,.0316]]){
   disk(p,0,h,.105,r,.013,m.dusk,24)
   ring(p,0,h,.113,r,.0018,m.chrome,22)
   disk(p,0,h,.109,r*.859,.009,m.iron,24,r*.646)
   ring(p,0,h,.113,r*.711,.005,shell,23)
   oval(p,0,h,.117,r*.357,r*.357,.014,m.gun,14)
  }
  contact(g,x+side*.711,y,z,.289,.343,.591)
 }
}
function headphones(g,m,x,y,z){
 const p=group(g,x,y,z)
 p.rotation.y=PI-.592
 cyl(p,0,.013,0,.099,.023,m.iron,23)
 cyl(p,0,.191,0,.017,.352,m.dusk,14)
 rod(p,[-.046,.364,0],[.046,.364,0],.026,m.dusk,17)
 const cushion=dyedCloth(0x393536,.814)
 const band=ring(p,0,.252,.012,.132,.016,m.dusk,38,PI)
 band.scale.y=1.09
 ring(p,0,.254,.011,.135,.003,m.chrome,38,PI)
 for(let a of [-1,1]){
  const q=group(p,.118*a,.193,.018)
  q.rotation.y=a*PI/2
  rod(q,[0,0,.014],[0,.075,.014],.012,m.chrome,10)
  disk(q,0,0,0,.067,.039,m.dusk,22)
  disk(q,0,0,.016,.055,.021,m.iron,23)
  ring(q,0,0,.026,.044,.004,m.copper,22)
  ring(q,0,0,-.027,.051,.016,cushion,23)
  disk(q,0,0,.029,.017,.005,m.dusk,9)
 }
 pipe(p,[[.143,.148,0],[.118,.041,.092],[.044,.02,.132],[-.033,.023,.099],[-.06,.022,-.244]],.0036,m.dusk,12,5)
 contact(g,x,y,z,.341,.304,.634)
}
function desk(w,g,m,x,z){
 const width=3.148,depth=1.112,top=.8
 block(g,x,.769,z,width,.062,depth,m.cane,1.724,.018)
 block(g,x,.721,z+.016,width-.041,.036,depth-.041,m.nut,1.75,.006)
 w.hit(x,.751,z,width,.098,depth)
 for(let a of [-1,1]){
  let u=x+a*1.257
  const bank=group(g,u,0,z);bank.rotation.y=PI
  box(bank,0,.384,0,.54,.638,.928,m.dusk,.016,1)
  for(let i=0;i<3;i++){
   let y=.184+i*.199
   block(bank,0,y,.464,.515,.188,.045,m.nut,1.23,.009)
   box(bank,0,y+.027,.501,.218,.023,.046,m.iron,.009,1)
  }
  for(let side of [-1,1]){
   box(bank,side*.208,.043,0,.047,.086,.852,m.iron,.005,1)
  }
  w.hit(u,.356,z,.536,.705,.952)
  contact(g,u,.001,z,.961,1.282,.583)
 }
 box(g,x,.459,z+.429,2.571,.298,.044,m.dusk,.016,1)
 w.hit(x,.459,z+.429,2.571,.298,.044)
 const ledband=mat(0x74d1e7,.572,.171,{emissive:0x33c9ed,emissiveIntensity:1.71})
 box(g,x,.766,z-.553,2.953,.011,.008,ledband)
 for(let i=0;i<4;i++){
  pipe(g,[[x+.41*i-.61,.736,z+.368],[x+.317*i-.477,.303,z+.396],[x+.55,.319,z+.432],[x+.993,.736,z+.391]],.007,m.dusk,15,6)
 }
 monitor(w,g,m,11.6,.8,3.92)
 keyboard(w,g,m,11.578,.8,3.505)
 speakers(g,m,11.6,.8,4.011)
 computer(w,g,m,12.813,.8,3.924)
 headphones(g,m,10.39,.8,4.037)
}
function swivel(w,g,m,x,z){
 const base=group(g,x,.014,z)
 cyl(base,0,.15,0,.052,.163,m.iron,19,.064)
 cyl(base,0,.269,0,.034,.224,m.chrome,17)
 cyl(base,0,.345,0,.064,.11,m.dusk,17,.122)
 contact(g,x,.015,z,.944,.883,.659)
 for(let i=0;i<5;i++){
  const a=i*TAU/5+.39
  const arm=group(base);arm.rotation.y=a
  rod(arm,[0,.148,.031],[0,.088,.327],.036,m.iron,7,.019)
  cyl(arm,0,.067,.327,.023,.048,m.iron,12)
  const roller=group(arm,0,.036,.327)
  roller.rotation.y=.441*Math.sin(i)
  for(let a of [-1,1]){
   rod(roller,[.003*a,0,.007],[.021*a,0,.007],.034,m.dusk,12)
   rod(roller,[.021*a,0,.007],[.024*a,0,.007],.016,m.chrome,11)
  }
 }
 const p=group(base,0,0,0)
 p.rotation.y=-.329
 const cloth=dyedCloth(0x34353a,.772)
 puff(p,0,.451,0,.621,.135,.563,cloth,.293,0x5e635e)
 const upright=group(p,0,.485,-.219)
 upright.rotation.x=-.113
 puff(upright,0,.364,-.066,.57,.811,.114,cloth,.38,0x684e39)
 for(let sign of [-1,1]){
  const wing=group(upright,sign*.239,.397,-.011)
  wing.rotation.z=-sign*.049
  wing.rotation.y=-sign*.448
  puff(wing,0,0,0,.117,.637,.142,dyedCloth(0x965a39,.641),.611,0xa5724f)
  puff(p,.249*sign,.493,0,.132,.102,.512,cloth,.477,0x6c4b3b)
  box(p,.315*sign,.542,-.021,.036,.231,.063,m.dusk,.011,1)
  box(p,.316*sign,.661,0,.077,.053,.297,m.iron,.018,1)
  box(p,.288*sign,.397,-.021,.119,.033,.073,m.iron,.017,1)
 }
 puff(upright,0,.694,.006,.387,.187,.128,dyedCloth(0x684c3d,.671),.528,0xaa8558)
 puff(upright,0,.134,.004,.421,.191,.137,dyedCloth(0x4d5351,.671),.492,0x836451)
 w.hit(x,.472,z,.634,.151,.601)
 w.hit(x+.101,.862,z-.319,.565,.803,.206)
 w.hit(x,.209,z,.107,.412,.106)
}
function records(w,g,m,x,z){
 const cabinet=group(g,x,0,z)
 cabinet.rotation.y=PI
 let h=2.42,width=1.612,depth=.474
 block(cabinet,0,1.246,-.211,width,2.367,.039,m.nut,2.187)
 for(let a of [-1,1])block(cabinet,a*.782,1.249,0,.049,2.343,depth,m.oak,1.714,.011)
 for(let j=0;j<6;j++){
  let y=.121+j*.456
  block(cabinet,0,y,0,width,.045,depth,m.cane,1.944,.009)
 }
 block(cabinet,0,1.243,0,.039,2.258,.458,m.nut,1.118)
 const next=rng(732)
 for(let j=0;j<4;j++){
  for(let side of [-1,1]){
   let s=side<0?-.732:.036,y=.145+j*.456
   if((j===3&&side>0)||(j===1&&side<0)){
    const c=side>0?m.trim:m.jade
    box(cabinet,s+.348,y+.146,.016,.665,.29,.373,c,.017,1)
    box(cabinet,s+.348,y+.287,.016,.682,.035,.382,m.nut,.012,1)
    box(cabinet,s+.348,y+.169,.203,.171,.071,.021,m.brass,.007,1)
    box(cabinet,s+.348,y+.169,.216,.136,.048,.007,0xede0bc)
   }else{
    books(cabinet,s,y,.174,.68,.382,next)
   }
  }
 }
 books(cabinet,-.731,1.969,.181,.681,.344,rng(292))
 plantPress(cabinet,m,.408,2.172,.129,.276,.382,0,2)
 w.hit(x,1.233,z,width,2.379,depth)
 contact(g,x,.001,z,1.743,.817,.607)
}
function recordingBoard(w,g,m,b){
 const x=10.663
 let bg=group(g,x,0,.049)
 for(let i=-20;i<=20;i++){
  const px=i*.083
  block(bg,px,1.812,.009,.063,2.75,.037,i%4===0?m.nut:m.oak,1.238)
 }
 for(let y of [.41,2.319]){
  block(bg,0,y,.101,3.587,.068,.26,m.nut,1.82,.011)
  for(let u of [-1.307,1.307]){
   rod(bg,[u,y-.166,.018],[u,y-.029,.201],.012,m.antique,9)
   box(bg,u,y-.103,.028,.027,.171,.031,m.iron)
  }
  w.hit(x,y,.147,3.587,.068,.263)
 }
 plantPress(bg,m,-.908,1.524,.069,.576,.872,0,2)
 frame(bg,m,.161,1.617,.076,1.245,.712,'bay',0,.774,[.374,.461],.076,m.nut)
 frame(bg,m,1.159,1.484,.083,.433,.547,'red',0,.81,[.451,.506],.061,m.nut)
 books(bg,-1.467,2.355,.16,.661,.35,rng(629))
 folio(bg,m,.632,2.356,.139,.943,-.14,3)
 trailing(bg,b,1.493,2.357,.095,.107,rng(27),0xe1ba81,6)
 let p=group(g,x,.016,.811)
 const fabric=dyedCloth(0xc68252,.784,'grid')
 block(p,0,.198,0,2.214,.086,.723,m.nut,1.49,.018)
 for(let a of [-1,1])for(let sign of [-1,1]){
  tapered(p,.938*a,.11,.256*sign,.079,.192,.074,.054,.051,m.oak,.012)
 }
 puff(p,0,.332,0,2.224,.266,.741,fabric,.234,0x926142,.51,loungeAO)
 puff(p,0,.585,-.298,2.177,.663,.179,fabric,.279,0xa45933)
 for(let a of [-1,1]){
  block(p,a*1.105,.341,.012,.058,.509,.682,m.oak,1.74,.016)
 }
 cushions(w,'studio')
 w.hit(x,.329,.811,2.222,.29,.755)
 w.hit(x,.616,.509,2.181,.673,.188)
 contact(g,x,.015,.811,3.062,1.211,.581)
}
function wallLamp(g,m,x,y,z){
 let p=group(g,x,y,z)
 p.rotation.y=PI
 let color=mat(0xffd3a3,.4,.091,{emissive:0xffac74,emissiveIntensity:2.18})
 for(let i=-3;i<=3;i++){
  let r=.136
  let q=group(p,i*.218,i%2===0?0:.118,0)
  q.rotation.z=PI/6
  let disk1=disk(q,0,0,0,.126,.044,m.iron,6)
  let disk2=disk(q,0,0,.024,.116,.012,i%2?m.cane:color,6)
 }
 edgeGlow(p,m,0,0,-.045,2.414,.921,0xff9b64,.31)
}
export function studio(w,m,b){
 const g=w.chunk()
 carpet(w,g,m,11.342,2.179,3.314,2.006,3)
 desk(w,g,m,11.6,3.86)
 swivel(w,g,m,11.517,2.585)
 records(w,g,m,8.943,4.151)
 recordingBoard(w,g,m,b)
 wallLamp(g,m,11.564,2.288,4.441)
 studyDetails(w,g,m)
 scenery(w,'Aspidistra',[{x:13.181,y:.001,z:.623,ry:-.111,sx:1.197,sy:1.618,sz:1.227}],{distance:28,tag:'Аспидистра'})
 w.hit(13.181,.165,.623,.419,.331,.419)
 contact(g,13.181,.001,.623,.705,.769,.681)
 for(let [x,y,z,wid] of [[9.6,2.541,4.16,.104],[8.413,2.537,4.158,.109]])trailing(g,b,x,2.425,z,wid,rng(Math.floor(x*138)),0x9a603b,7)
 pack(g)
}
