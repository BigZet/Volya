import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'
import {contact} from './wingShell'
import {caneFabric,canePanel,dyedCloth,carpet,folio,lampshade,plantPress} from './wingProps'
import {puff,throwPillow} from './lounge'
import {frame} from './workshop'
import {scenery} from './worldProps'
import {laundryDetails} from './homeTouch'
import {bathWater,toiletries} from './bathLife'
import {blueFeather} from './bruno'

function turquoiseTiles(){
 const map=tile('room/glazed',(c,w,h)=>{
  const next=rng(57251)
  const n=6,l=w/n
  c.fillStyle='#acac97';c.fillRect(0,0,w,h)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i*l,y=j*l
   let grad=c.createLinearGradient(x,y,x+.5*l,y+l)
   let a=next()
   grad.addColorStop(0,a>.69?'#91b7a7':a>.27?'#82b6a7':'#77aaa3')
   grad.addColorStop(.17,'#6fa094');grad.addColorStop(.79,a>.497?'#6d998e':'#6b9287');grad.addColorStop(1,'#4c716a')
   c.fillStyle=grad;c.fillRect(x+1,y+1,l-2,l-2)
   c.strokeStyle='#deecd48f';c.lineWidth=2
   c.beginPath();c.moveTo(x+3,y+l-4);c.lineTo(x+3,y+3);c.lineTo(x+l-3,y+3);c.stroke()
   for(let k=0;k<38;k++){
    c.fillStyle=next()<.4?'#3648300b':'#b3d4ad0c'
    c.beginPath();c.ellipse(x+l*next(),y+l*next(),4+14*next(),4+11*next(),next()*TAU,0,TAU);c.fill()
   }
  }
  const p=c.getImageData(0,0,w,h)
  for(let i=0;i<p.data.length;i+=4){
   const m=(next()-.5)*11;p.data[i]+=m;p.data[i+1]+=m;p.data[i+2]+=m
  }
  c.putImageData(p,0,0)
 },648)
 return mat(0xfffcf0,.306,.082,{map,bumpMap:map,bumpScale:.0022,envMapIntensity:1.076})
}
function laundryWalls(w,g,m){
 const face=turquoiseTiles()
 const base=china(0xeae3cb)
 for(let [x,z,d,a] of [[-8.72,-4.481,6.112,0],[-11.783,-2.308,4.274,PI*.5],[-5.666,-2.308,4.274,-PI*.5],[-10.129,-.141,3.262,PI],[-6.145,-.141,.851,PI]]){
  const p=group(g,x,0,z);p.rotation.y=a
  let geo=new T.PlaneGeometry(d,1.179)
  let uv=geo.attributes.uv
  const rep=1.179
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*d/rep,uv.getY(i))
  mesh(p,geo,face,0,.714,.011)
  box(p,0,1.314,.013,d,.056,.042,base,.006,1)
  box(p,0,1.28,.021,d,.013,.046,m.antique,.004,1)
  box(p,0,.159,.011,d,.036,.046,base,.008,1)
 }
 block(g,-10.651,1.484,-3.205,2.119,2.961,.191,m.whitewash,1.783)
 w.hit(-10.651,1.48,-3.205,2.119,2.96,.191)
 block(g,-10.651,2.893,-3.781,2.124,.145,1.337,m.whitewash,2.17)
 block(g,-9.709,1.467,-3.791,.239,2.89,1.34,m.whitewash,2.371)
 w.hit(-10.661,1.452,-3.813,2.133,2.904,1.244)
 // Framed recess for the washer and linen shelf.
 for(let i=0;i<2;i++){
  let y=1.853+i*.658
  block(g,-10.636,y,-2.862,2.124,.058,.486,m.oak,1.624,.014)
  for(let a of [-1,1]){
   let x=-10.627+a*.77
   rod(g,[x,y-.207,-3.091],[x,y-.023,-2.662],.012,m.antique,10)
   box(g,x,y-.116,-3.091,.034,.21,.041,m.iron)
  }
  w.hit(-10.636,y,-2.862,2.124,.058,.486)
 }
}
function washerPanel(){
 return tile('room/wash',(c,w,h)=>{
  c.fillStyle='#e7e3d9';c.fillRect(0,0,w,h)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#3f4e54';c.font='bold 36px Arial'
  c.fillText('A Q U A',167,71)
  c.font='22px Arial';c.fillText('7.5 kg',167,116)
  c.strokeStyle='#7a7c77';c.lineWidth=2
  c.strokeRect(16,17,294,151)
  c.beginPath();c.roundRect(66,114,208,26,8);c.fillStyle='#bac0ba';c.fill()
  c.fillStyle='#535d5c';c.fillRect(79,117,182,11)
  c.fillStyle='#313d44';c.font='bold 15px Arial'
  for(let [i,k] of ['Хлопок','Шёлк','Шерсть','Лён','Спорт','Сушка','Эко','Отжим'].entries()){
   c.fillText(k,i<4?409:675,39+36*(i%4))
  }
  c.translate(543,93)
  for(let i=0;i<27;i++){
   c.rotate(TAU/27)
   c.fillRect(-1,-81,i%3?2:4,i%3?6:9)
  }
  c.translate(-543,-93)
  c.fillStyle='#112a30';c.beginPath();c.roundRect(754,18,288,141,17);c.fill()
  c.fillStyle='#6eeadc';c.font='bold 74px Consolas';c.fillText('0:42',899,78)
  c.fillStyle='#8dcbc0';c.font='bold 15px Arial';c.fillText('30 °C       •       800       •       ЭКО',895,132)
  c.fillStyle='#566467';c.font='bold 18px Arial';c.fillText('СТАРТ',1121,157)
 },1192,188)
}
function washer(w,g,m){
 const x=-10.71,z=-2.63
 const p=group(g,x,0,z)
 const enamel=china(0xfffaec)
 const rubber=mat(0x293940,.437,.193,{map:grain('speckle')})
 for(let a of [-1,1])for(let s of [-1,1]){
  let px=a*.394,pz=.329*s
  cyl(p,px,.033,pz,.043,.059,m.dusk,13)
  contact(p,px,.001,pz,.213,.218,.683)
 }
 box(p,0,.497,0,.946,.913,.857,enamel,.033,2)
 box(p,0,.969,0,.961,.062,.902,m.snow,.022,1)
 box(p,0,.937,0,.952,.009,.872,0x807b6a,.004,1)
 box(p,0,.863,.418,.929,.157,.051,m.porcelain,.014,1)
 const ctrl=plane(p,0,.858,.445,.897,.142,mat(0xffffff,.396,.079,{map:washerPanel()}))
 ctrl.castShadow=false
 disk(p,-.041,.858,.461,.053,.033,m.chrome,38)
 disk(p,-.041,.858,.479,.045,.011,m.snow,31)
 box(p,-.041,.894,.486,.0027,.017,.002,0x333838)
 disk(p,.395,.869,.45,.026,.014,m.chrome,21)
 disk(p,.395,.869,.459,.022,.005,m.snow,23)
 let light=mat(0x49b9a1,.293,.162,{emissive:0x4adfce,emissiveIntensity:1.32})
 ring(p,.395,.869,.462,.019,.0023,light,20)
 // Deep drum and glass porthole.
 disk(p,0,.449,.437,.321,.035,m.chrome,58)
 disk(p,0,.449,.457,.294,.013,rubber,54)
 disk(p,0,.449,.466,.254,.016,m.dusk,52)
 disk(p,0,.449,.478,.228,.012,metal(0x3a545a,.37,.43),46)
 const drum=w.washerDrum=group(w.live,x,.449,z+.492)
 let next=rng(4481)
 for(let i=0;i<13;i++){
  const a=i*TAU/13,r=.143+.027*next()
  let layer=group(drum,Math.sin(a)*r,Math.cos(a)*r,next()*.011)
  layer.rotation.z=-a
  let tone=[0xccb6a2,0x446477,0xe3b471,0x759d9a,0xb85d41][i%5]
  let o=oval(layer,0,0,0,.066,.046,.019,tone,12)
  o.rotation.z=.41*Math.cos(i)
  pipe(layer,[[-.039,.006,.014],[0,.019,.017],[.042,.007,.016]],.0055,0xd5d3c3,5,4)
 }
 pack(drum)
 const glass=mat(0x44606f,.127,.457,{envMapIntensity:1.117,transparent:true,opacity:.689,depthWrite:false})
 oval(p,0,.449,.511,.226,.226,.041,glass,33)
 ring(p,0,.449,.494,.239,.024,rubber,54)
 ring(p,0,.449,.498,.271,.03,m.chrome,57)
 ring(p,0,.449,.486,.307,.016,m.gun,59)
 ring(p,0,.449,.469,.321,.009,m.snow,59)
 capsule(p,.296,.449,.49,.057,.217,.041,.021,m.iron)
 capsule(p,.313,.449,.519,.039,.173,.021,.014,m.chrome)
 for(let i=0;i<15;i++)box(p,-.297+i*.042,.089,.427,.028,.006,.011,0x545d5d)
 ring(p,.359,.147,.43,.059,.0029,m.chrome,26)
 disk(p,.359,.147,.434,.052,.009,m.porcelain,24)
 // Flexible supply lines lead through the tiled recess.
 for(let [dx,shade] of [[-.333,0x4b6570],[.342,0xa56944]]){
  pipe(p,[[dx,.808,-.387],[dx,1.082,-.456],[dx,1.191,-.424],[dx,1.251,-.392]],.0173,shade,12,7)
  disk(p,dx,1.269,-.461,.047,.018,m.chrome,19)
  disk(p,dx,1.27,-.429,.027,.062,m.gun,21)
  rod(p,[dx-.047,1.305,-.391],[dx+.047,1.305,-.391],.013,m.chrome,13)
 }
 w.hit(x,.499,z,.957,1.002,.901)
 w.hit(x,.45,z+.481,.579,.562,.113)
 contact(g,x,.001,z,1.412,1.407,.751)
 w.tick((t,dt,s)=>{
  drum.rotation.z=t*.724+.137*Math.sin(t*.96)
  light.emissiveIntensity=1.147+.491*Math.sin(t*2.96)
 })
}
function bottle(g,m,x,y,z,s,c,kind=0){
 const p=group(g,x,y,z);p.scale.setScalar(s)
 let glazed=china(c)
 if(kind===1){
  profile(p,0,0,0,[[0,0],[.051,0],[.058,.013],[.064,.106],[.063,.161],[.051,.181],[.022,.196],[.021,.209],[0,.209]],glazed,18)
  cyl(p,0,.214,0,.023,.02,m.antique,16)
  cyl(p,0,.232,0,.009,.025,m.chrome,13)
  box(p,.012,.244,0,.059,.013,.018,m.chrome,.005,1)
 }else{
  profile(p,0,0,0,[[0,0],[.048,0],[.054,.008],[.052,.176],[.036,.19],[.025,.196],[.025,.217],[0,.217]],glazed,18)
  cyl(p,0,.218,0,.027,.027,m.dusk,17)
 }
 cyl(p,0,.109,0,.054+.009*kind,.068,0xece1c3,19)
 for(let j=0;j<4;j++)box(p,0,.12-j*.009,.054+.009*kind,.044-j*.004,.003,.002,m.ink)
 contact(g,x,y,z,.2*s,.2*s,.521)
 return p
}
function bathTub(w,g,m){
 const x=-7.771,z=-3.589
 const p=group(g,x,0,z)
 let sample=(u,v)=>{
  let a=u*TAU
  let X=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.687
  let Z=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.721
  return [X*(1.013+.241*v),.092+.562*v+.106*(X**4)*v,Z*(.471+.116*v)]
 }
 let outer=m.snow,inner=m.shell
 mesh(p,stitch(grid(57,14,(u,v)=>sample(u,v)),57,14),outer)
 mesh(p,stitch(grid(57,8,(u,v)=>{
  let [x,y,z]=sample(u,v)
  return [x*.938,.111+y*.851,z*.883]
 },true),57,8),inner)
 mesh(p,grid(57,3,(u,v)=>{
  let [x,y,z]=sample(u,1)
  return [x*(1-.064*v),y*(1-.149*v)+.111*v+.006*Math.sin(v*PI),z*(1-.117*v)]
 }),m.porcelain)
 const rim=Array.from({length:56},(_,i)=>sample(i/56,1))
 pipe(p,rim,.016,outer,62,7,true)
 for(let a of [-1,1])for(let s of [-1,1]){
  cyl(p,.742*a,.076,.357*s,.059,.139,m.antique,13,.047)
 }
 bathWater(w,p,m,x,z,sample)
 // Freestanding brass mixer and handset.
 let mixer=group(p,-.727,.001,-.674)
 cyl(mixer,0,.424,0,.026,.861,m.antique,17)
 cyl(mixer,0,.021,0,.089,.044,m.chrome,21,.048)
 pipe(mixer,[[0,.746,0],[0,.971,.003],[0,1.057,.114],[0,1.014,.236],[0,.961,.247]],.022,m.chrome,18,8)
 for(let a of [-1,1]){
  rod(mixer,[0,.814,0],[a*.116,.814,0],.018,m.chrome,13)
  cyl(mixer,.114*a,.841,0,.023,.059,m.chrome,14)
  rod(mixer,[a*.114,.876,-.042],[a*.114,.876,.046],.011,m.chrome,11)
  cyl(mixer,.114*a,.887,0,.013,.01,a<0?0x3f79b4:0xd75a3f,11)
 }
 pipe(mixer,[[.027,.801,0],[.273,.519,-.054],[.399,.759,-.039],[.407,.963,-.01]],.009,m.chrome,21,5)
 rod(mixer,[.403,.943,-.01],[.453,1.151,.02],.021,m.antique,11)
 disk(mixer,.452,1.174,.023,.059,.037,m.chrome,18)
 disk(mixer,.452,1.174,.047,.051,.019,0x59757b,17)
 block(p,.394,.721,0,.441,.051,1.229,m.oak,1.093,.009)
 bottle(p,m,.397,.747,-.257,.88,0x539284,1)
 bottle(p,m,.391,.747,-.081,.71,0xe0b67f)
 oval(p,.412,.764,.243,.101,.027,.074,0xf7d68e,16)
 w.hit(x,.313,z,2.421,.612,1.136)
 w.hit(x+.394,.721,z,.441,.051,1.229)
 contact(g,x,.001,z,3.447,1.842,.646)
}
function linen(w,g,m,b){
 const next=rng(937)
 const textiles=[dyedCloth(0xb46e4d,.864),dyedCloth(0xf4ead5,.827),dyedCloth(0x708c83,.863)]
 toiletries(w,g,m)
 for(let i=0;i<5;i++)bottle(g,m,-10.744+.161*i,1.886,-2.849+.028*next(),.903+next()*.51,[0xb87757,0xe3d5b7,0x69957e,0x438984,0xf4e5c6][i],i%2)
 broadPlant(g,b,-10.979,2.54,-2.854,.471,.121,next,1,12,{quality:0,potColor:0xd8ab76})
 for(let j=0;j<3;j++){
  let p=group(g,-10.452+j*.204,2.651,-2.828)
  let cloth=textiles[j]
  disk(p,0,0,0,.104,.312,cloth,19)
  for(let k=0;k<5;k++)ring(p,0,0,.157,.094-.016*k,.006,cloth,16)
 }
 const rattan=caneFabric()
 const basket=group(g,-9.764,0,-2.529)
 let R=.338,H=.712
 const geo=stitch(grid(39,7,(u,v)=>{
  let a=u*TAU,r=R*(.784+.216*v)
  return {p:[Math.sin(a)*r,.032+H*v,Math.cos(a)*r],uv:[8*u,2.718*v]}
 }),39,7)
 mesh(basket,geo,rattan)
 for(let y of [.057,.097,.673,.723,.744])circ(basket,0,y,0,R*(.789+.217*y/H),.016,m.oak,29)
 for(let i=0;i<6;i++){
  let a=i*TAU/6
  const linen=group(basket,.128*Math.sin(a),.724+.041*next(),.128*Math.cos(a))
  linen.rotation.y=a
  linen.rotation.z=(next()-.5)*.55
  oval(linen,0,0,0,.188,.097,.112,textiles[i%3],15)
 }
 const sock=dyedCloth(0xe2d7b7,.862,'stripe');sock.side=T.DoubleSide
 mesh(basket,grid(12,23,(u,v)=>{
  let r=.233+.189*Math.sin(v*PI*.697)
  return [(u-.5)*.269-.033*v,.868-.357*v**1.995+.016*Math.sin(u*21+v*.763),r+.017*Math.sin(u*7+v*.884)]
 }),sock)
 blueFeather(g,-9.752,.825,-2.394,.211,.637)
 w.hit(-9.764,.392,-2.529,.593,.784,.564)
 contact(g,-9.764,.001,-2.529,1.044,1.066,.56)
}
function washBasin(w,g,m){
 let x=-6.078,z=-1.602,p=group(g,x,0,z);p.rotation.y=-PI*.5
 box(p,0,.467,0,1.596,.695,.691,m.jade,.016,1)
 for(let a of [-1,1]){
  block(p,.398*a,.471,.341,.771,.651,.046,m.oak,1.376,.011)
  edging(p,.398*a,.461,.361,.691,.529,.023,.021,m.nut)
  disk(p,a*.093,.649,.391,.022,.056,m.antique,17)
 }
 block(p,0,.849,0,1.664,.069,.774,china(0xe9e0cb),1.24,.017)
 const basin=profile(p,0,.883,.039,[[.066,0],[.213,.018],[.261,.059],[.294,.162],[.292,.181],[.281,.184],[.265,.163],[.222,.097],[.165,.051],[.043,.017],[0,.016]],m.shell,37)
 basin.scale.x=1.482
 cyl(p,0,.914,.041,.037,.016,m.chrome,18)
 pipe(p,[[0,.868,-.281],[0,1.111,-.281],[0,1.234,-.208],[0,1.242,-.083],[0,1.183,-.039]],.022,m.chrome,17,9)
 for(let a of [-1,1]){
  cyl(p,a*.137,.932,-.287,.031,.094,m.chrome,18)
  rod(p,[a*.127,.978,-.287],[a*.191,.997,-.237],.012,m.chrome,10)
 }
 bottle(p,m,.584,.884,-.092,.981,0xb56c42,1)
 bottle(p,m,.711,.884,-.107,.712,0xffffff,0)
 cyl(p,-.623,.963,-.143,.069,.158,m.jade,24,.076)
 for(let i of [-1,1]){
  let t=group(p,-.621,.941,-.138)
  t.rotation.z=.218*i
  box(t,0,.112,0,.013,.221,.023,i===1?0x263843:0xc45734,.004,1)
  box(t,0,.226,.017,.017,.048,.019,0xfde2ae)
 }
 plantPress(p,m,0,1.991,-.367,.823,1.16,0,0)
 w.hit(x,.472,z,.778,.823,1.665)
 w.hit(x-.045,.964,z,.542,.193,.791)
 contact(g,x,.001,z,1.276,2.192,.604)
}
function radiatingRack(w,g,m){
 const p=group(g,-9.913,.598,-.247);p.rotation.y=PI
 for(let i=0;i<11;i++)rod(p,[-.48,.133*i,0],[.48,.133*i,0],.018,m.chrome,13)
 for(let sign of [-1,1]){
  cyl(p,.474*sign,.679,0,.023,1.455,m.chrome,15)
  for(let y of [.112,1.19])rod(p,[.474*sign,y,0],[.474*sign,y,-.134],.019,m.chrome,12)
 }
 for(let [x,h,c] of [[-.218,.718,0xc88652],[.209,.552,0xf2d7a8]]){
  const towel=dyedCloth(c,.945,'stripe')
  towel.side=T.DoubleSide
  mesh(p,grid(22,14,(u,v)=>{
   const a=(u-.5)*.362
   return [x+a+.006*Math.sin(v*7),1.083-h*v+.012*Math.cos(u*9),.036+.014*Math.cos(u*23+v*1.4)+.018*v]
  }),towel)
 }
 w.hit(-9.913,1.256,-.219,1.018,1.433,.142)
}
export function laundry(w,m,b){
 const g=w.chunk()
 laundryWalls(w,g,m)
 washer(w,g,m)
 bathTub(w,g,m)
 linen(w,g,m,b)
 washBasin(w,g,m)
 radiatingRack(w,g,m)
 const towel=dyedCloth(0xdee2c0,.941,'grid')
 box(g,-8.291,.011,-2.371,1.683,.022,.782,towel,.011,1)
 w.hit(-8.291,.011,-2.371,1.683,.022,.782)
 laundryDetails(w,g,m)
 const soil=pot(g,-11.251,0,-.788,.207,.326,0xad6c41)
 scenery(w,'Monstera',[{x:-11.251,y:soil-.024,z:-.788,ry:.121,sx:.377,sy:.871,sz:.403}],{distance:26,tag:'Монстера'})
 w.hit(-11.251,.158,-.788,.413,.316,.411)
 contact(g,-11.251,.001,-.788,.68,.651,.58)
 pack(g)
}
