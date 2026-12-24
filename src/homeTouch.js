import * as T from 'three'
import {C,PI,TAU,group,box,block,cyl,flat,grid,mat,mesh,oval,pack,pipe,plane,ring,rng,rod,stitch,textured,V} from './geo'
import {bolt,capsule,circ,curved,disk,grain,tile} from './details'
import {scenery} from './worldProps'

// Double sockets face local +Z. A plug's strain relief and its flexible lead
// are continuous; wall installations and cables share the ordinary room batch.
function connect(w,g,m,x,y,z,angle,wire,port=1){
 scenery(w,'Socket',[[x,y,z,angle,1.14]],{cast:false,distance:19,tag:'Розетка'})
 if(!wire)return
 const p=group(g,x,y,z);p.rotation.y=angle
 const u=.0421*port
 disk(p,u,0,.029,.022,.034,m.iron,15,.023)
 disk(p,u,0,.046,.019,.016,m.gun,15,.014)
 const leadStart=[x+u*Math.cos(angle)+.049*Math.sin(angle),y,z-u*Math.sin(angle)+.049*Math.cos(angle)]
 pipe(g,[leadStart,...wire],.0047,m.iron,Math.max(24,wire.length*6),7)
}
function rocker(g,m,x,z,angle){
 const p=group(g,x,1.221,z);p.rotation.y=angle
 box(p,0,0,.006,.102,.107,.019,m.porcelain,.009,2)
 box(p,0,0,.014,.076,.081,.006,m.gun,.002,1)
 box(p,0,0,.021,.071,.074,.012,m.porcelain,.005,1).rotation.x=-.123
 for(let side of [-1,1])disk(p,.041*side,0,.015,.0025,.0019,m.chrome,9)
}
export function couchDetails(w,g,m){
 const top=.5735
 // The lower shelf carries the battery powering the delivery phone.
 const bank=group(g,-3.394,.244,.062)
 box(bank,0,.018,0,.207,.036,.119,m.iron,.014,2)
 box(bank,0,.025,0,.207,.006,.118,m.gun,.003,1)
 box(bank,-.108,.017,.004,.026,.012,.019,m.chrome,.003,1)
 box(bank,-.13,.017,.004,.033,.013,.018,m.iron,.004,1)
 for(let i=0;i<4;i++)box(bank,.044+i*.011,.036,0,.005,.0019,.009,i<3?m.shell:m.gun,.001,1)
 w.contact(-3.394,.244,.062,.341,.22,.79)
 const cord=[
  [-3.32,.746,.1],[-3.381,.744,.117],[-3.426,.717,.118],[-3.454,.599,.122],[-3.481,.577,.124],
  [-3.577,.577,.146],[-3.625,.566,.168],[-3.646,.539,.174],[-3.662,.362,.181],[-3.651,.261,.134],
  [-3.603,.242,.091],[-3.541,.261,.066]
 ]
 pipe(g,cord,.0044,m.iron,73,7)
 rod(g,[-3.327,.746,.103],[-3.362,.746,.113],.008,m.gun,8)
 w.contact(-3.531,top,.137,.191,.024,.622,-.215)
 const cupX=-3.274,cupZ=.71
 scenery(w,'Cappuccino',[[cupX,.5873,cupZ,-.726,1.261]],{tag:'Утренний кофе',distance:21})
 w.contact(cupX,.5876,cupZ,.254,.236,.821)
 w.contact(-3.286,top,-.333,.226,.234,.764)
 const spoon=group(g,cupX+.116,.593,cupZ)
 spoon.rotation.y=.175
 oval(spoon,0,.002,.047,.017,.0043,.026,m.chrome,12)
 rod(spoon,[0,.003,.032],[0,.011,-.083],.0033,m.chrome,9,.0057)
 oval(spoon,0,.011,-.074,.007,.005,.021,m.chrome,11)
 w.contact(cupX+.116,.5872,cupZ,.05,.225,.629,.175)
 const stain=mat(0x643415,.928,.037)
 const remnant=mesh(g,new T.TorusGeometry(.057,.0018,5,29,5.33),stain)
 remnant.position.set(-2.981,top-.0003,.838)
 remnant.scale.y=1.09;remnant.rotation.x=-PI*.5
 remnant.castShadow=false
 for(let i=0;i<5;i++){
  const mark=oval(g,-2.925+.012*Math.sin(i*19),top,.8-.019*i,.004,.00043,.006,stain,8)
  mark.castShadow=false
 }
}
export function nightDetails(w,g,m){
 scenery(w,'Wool',[[10.111,.505,-1.278,.044,.894,0xf3e2c8]],{tag:'Шерстяной плед',distance:22})
 w.contact(10.111,.51,-1.278,.809,.573,.746,.044)
 w.contact(9.295,.511,-1.289,.302,.337,.707,.181)
 w.contact(8.131,.741,-3.601,.282,.23,.782,.17)
 w.contact(8.25,.741,-3.901,.388,.355,.746)
 w.contact(11.647,.741,-4.006,.365,.354,.777,-.146)
 w.contact(11.102,.741,-4.011,.191,.172,.837)
 connect(w,g,m,7.681,.453,-3.517,PI*.5,[
  [7.779,.425,-3.563],[7.835,.442,-3.612],[7.869,.616,-3.836],[7.882,.707,-3.917],[7.919,.743,-3.941],
  [8.011,.744,-3.951],[8.099,.744,-3.948],[8.201,.744,-3.924]
 ])
 rocker(g,m,7.681,-2.696,PI*.5)
}
export function studyDetails(w,g,m){
 rocker(g,m,7.681,2.711,PI*.5)
 connect(w,g,m,11.469,.256,4.5,PI,[
  [11.438,.212,4.378],[11.528,.171,4.285],[11.811,.204,4.247],[12.257,.463,4.395],[12.639,.672,4.343]
 ])
 connect(w,g,m,13.355,.337,.001,0)
 w.contact(11.56,.8,3.95,.871,.439,.751)
 w.contact(12.78,.7986,3.96,.62,.757,.663)
}
export function petDetails(w,g,m){
 rocker(g,m,-5.64,1.998,-PI*.5)
 connect(w,g,m,-11.8,.319,.783,PI*.5,[[-11.717,.261,.721],[-11.593,.192,.523],[-11.414,.267,.364],[-11.197,.724,.353]])
}
export function laundryDetails(w,g,m){
 rocker(g,m,-8.646,-.155,PI)
 connect(w,g,m,-11.771,1.251,-1.982,PI*.5,[[-11.644,1.203,-2.034],[-11.589,.964,-2.129],[-11.428,.782,-2.248],[-11.054,.611,-2.718]])
}
export function mainDetails(w,g,m){
 connect(w,g,m,-5.498,.423,2.229,PI*.5,[[-5.371,.363,2.248],[-5.339,.299,2.293],[-5.334,.54,2.323],[-5.283,.879,2.285]])
 connect(w,g,m,4.622,1.206,-4.491,0)
 connect(w,g,m,5.449,1.153,-1.592,-PI*.5)
 rocker(g,m,-5.494,.446,PI*.5)
 rocker(g,m,5.495,1.922,-PI*.5)
}

// A sewn pennant over the climbing bridge. There is a little medal for each
// sleepless night, attached by thread rather than painted on the wall.
export function catMedals(g,m){
 const p=group(g,-11.787,2.461,2.348)
 p.rotation.y=PI*.5
 const ribbon=tile('pets/cup',(c,W,H)=>{
  const rnd=rng(151)
  const fill=c.createLinearGradient(0,0,W,H)
  fill.addColorStop(0,'#0e484d');fill.addColorStop(.36,'#266765')
  fill.addColorStop(.58,'#164846');fill.addColorStop(1,'#093a42')
  c.fillStyle=fill;c.fillRect(0,0,W,H)
  for(let i=0;i<1900;i++){
   c.fillStyle=rnd()<.5?'#f2d38e27':'#020a102b'
   if(i%2)c.fillRect(W*rnd(),0,.623,H)
   else c.fillRect(0,H*rnd(),W,.59)
  }
  c.fillStyle='#eed090'
  c.textAlign='center';c.font='bold 28px Georgia';c.fillText('К О Ш А Ч Ь Я   Л И Г А',W*.5,73)
  for(let i of [-1,1]){
   c.fillRect(W*.5+83*i-58,316,116,3)
   c.save()
   c.translate(W*.5,201);c.rotate(i*.613)
   c.fillStyle='#c5ac6f'
   c.fillRect(-6,68,12,40)
   c.beginPath();c.moveTo(-32,138);c.lineTo(0,99);c.lineTo(32,138);c.lineTo(0,127);c.fill()
   c.restore()
  }
  c.beginPath();c.arc(W*.5,198,96,0,TAU);c.fill()
  c.fillStyle='#943e2f'
  c.beginPath();c.arc(W*.5,198,87,0,TAU);c.fill()
  c.fillStyle='#f7dda9'
  for(let i of [-1,1]){
   c.beginPath();c.ellipse(W*.5+i*18,157,12,19,i*.244,0,TAU);c.fill()
   c.beginPath();c.ellipse(W*.5+i*48,178,11,16,i*.41,0,TAU);c.fill()
  }
  c.beginPath();c.ellipse(W*.5,226,44,28,0,0,TAU);c.fill()
  c.beginPath();c.arc(W*.5,206,28,0,TAU);c.fill()
  c.font='bold 57px Georgia';c.fillText('ЧЕМПИОН',W*.5,387)
  c.font='italic 34px Georgia';c.fillText('по ночному тыгыдыку',W*.5,432)
  c.strokeStyle='#f9db9b';c.lineWidth=4;c.strokeRect(22,25,W-44,H-46)
  c.lineWidth=1.5;c.strokeRect(31,33,W-62,H-62)
 },512,512)
 const cloth=mat(0xffffff,.83,0,{map:ribbon,side:T.DoubleSide})
 const sway=u=>.009*Math.cos(u*TAU*3+.78)+.003*Math.sin(u*TAU*6)
 const edge=(u,v)=>[(u-.5)*.71,v*.676-.075*Math.sin(u*PI)*(1-v)**5,.031+sway(u)]
 mesh(p,grid(47,17,(u,v)=>({p:edge(u,v),uv:[u,v]})),cloth)
 const thread=mat(0xecc88e,.741,.033,{map:grain('silk')})
 const hem=Array.from({length:32},(_,i)=>edge(i/31,0))
 pipe(p,hem,.006,thread,42,5)
 rod(p,[-.418,.681,.029],[.418,.681,.029],.014,m.cane,12)
 pipe(p,[[-.354,.68,.023],[0,.824,.019],[.354,.68,.023]],.004,thread,4,5)
 disk(p,0,.825,.014,.014,.033,m.antique,12)
 for(let a of [-1,1]){
  oval(p,.416*a,.681,.029,.02,.024,.024,m.antique,14)
  for(let i=0;i<7;i++)rod(p,[.35*a,.006,.029],[a*(.336+i*.004),-.081,.027+i*.002],.0034,thread,5)
 }
 for(let j=0;j<3;j++){
  const x=(j-1)*.142,h=-.071+(j===1?-.018:0),body=j===1?m.brass:j?m.copper:m.chrome
  const satin=mat(j?0x9b4838:0x398398,.638,.021,{map:grain('silk')})
  for(let i of [-1,1])box(p,x+.013*i,h-.014,.029,.024,.097,.006,satin).rotation.z=-.271*i
  disk(p,x,h-.096,.03,.038,.014,body,23)
  ring(p,x,h-.096,.038,.033,.0024,m.antique,21)
  for(let s of [-1,1])disk(p,x+s*.009,h-.086,.038,.007,.003,m.nut,9)
  disk(p,x,h-.104,.038,.013,.003,m.nut,12)
 }
}

