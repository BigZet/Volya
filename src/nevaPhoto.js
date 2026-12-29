import * as T from 'three'
import {PI,TAU,grid,mesh,group,canvasTex,plane,ring,mat,ao,lathe,pipe,pack} from './geo'
import {Panorama} from './nevaMesh'
import {plateBase,plateAxis,platePoint,railY,railZ,portraitLabel,slide,sittings} from './nevaPostcard'
import {artist} from './avenue'
import {smooth} from './details'

const brass=0xd49d51,champagne=0xf7de9a,cord=0x302a28,wine=0x682929
const dark=0x291e1a,wood=0x8e4525,ivory=0xffe7c2,ink=0x192f30,y0=plateBase[1]
const clamp=x=>Math.min(1,Math.max(0,x))
function countplate(){
 const text=canvasTex(512,128,()=>{}),c=text.image.getContext('2d')
 const face=new T.MeshBasicMaterial({map:text,toneMapped:false})
 let last=''
 function write(line,active){
  if(line===last)return
  last=line
  c.fillStyle=active?'#7c241f':'#163b38';c.fillRect(0,0,512,128)
  c.strokeStyle='#d5a155';c.lineWidth=4;c.strokeRect(7,7,498,114)
  c.fillStyle='#ffe1a0';c.font='bold 54px Georgia';c.textAlign='center';c.textBaseline='middle'
  c.fillText(line,256,68,470)
  text.needsUpdate=true
 }
 write('Садитесь на жёрдочку',false)
 return {face,write}
}
function display(parent){
 const card=canvasTex(1024,716,(c,w,h)=>{
  c.fillStyle='#ffe6bc';c.fillRect(0,0,w,h)
  c.strokeStyle='#955625';c.lineWidth=4;c.strokeRect(16,16,w-32,h-32)
  c.fillStyle='#233f3a';c.fillRect(28,28,w-56,h-56)
  c.fillStyle='#e2b974'
  c.textAlign='center';c.textBaseline='middle';c.font='italic 52px Georgia'
  c.fillText('Петербургское',w/2,101)
  c.font='bold 108px Georgia';c.fillStyle='#ffe6ac';c.fillText('Фотоателье',w/2,210)
  c.beginPath();c.moveTo(117,294);c.lineTo(w-117,294);c.lineWidth=3;c.strokeStyle='#ecc080';c.stroke()
  c.font='52px Georgia';c.fillStyle='#ffeabf';c.fillText('Сядьте на золотую жёрдочку',w/2,382)
  c.fillText('и свистните в объектив',w/2,454)
  c.fillStyle='#ac3828';c.fillRect(w/2-55,516,110,110)
  c.font='bold 81px Georgia';c.fillStyle='#ffdc96';c.fillText('F',w/2,576)
 })
 const picture=new T.MeshBasicMaterial({map:card,toneMapped:false})
 const sheet=plane(parent,0,1.399,.047,1.093,.764,picture)
 sheet.castShadow=sheet.receiveShadow=false
 const caption=countplate()
 plane(parent,0,.776,.042,1.051,.235,caption.face)
 return {
  print(canvas){
   card.image.getContext('2d').drawImage(canvas,0,0,card.image.width,card.image.height)
   card.needsUpdate=true
  },
  change(line,active,reveal){
   caption.write(line,active)
   picture.color.setScalar(.063+.937*reveal)
  }
 }
}
function back(parent){
 const poster=canvasTex(768,672,(c,w,h)=>{
  c.fillStyle='#8c2e21';c.fillRect(0,0,w,h)
  c.strokeStyle='#dca766';c.lineWidth=4;c.strokeRect(13,13,w-26,h-26)
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f9d28a'
  c.font='italic 52px Georgia';c.fillText('Фотография на память',w/2,83)
  c.font='bold 81px Georgia';c.fillStyle='#fff0c1';c.fillText('АЛЫЕ ПАРУСА',w/2,181,w-56)
  c.fillStyle='#db9854';c.fillRect(99,254,w-198,4)
  c.font='42px Georgia';c.fillStyle='#fff0c1';c.fillText('На жёрдочку целой стаей',w/2,320)
  c.fillText('Свистните и замрите!',w/2,382)
  c.font='bold 43px Georgia';c.fillText('Z   •   F',w/2,462)
  c.fillStyle='#e6ac70';c.font='italic 42px Georgia';c.fillText('Готовый снимок в альбоме',w/2,564)
  c.fillText('на клавише N',w/2,608)
 })
 const m=mat(0xffffff,.722,.024,{map:poster,emissiveMap:poster,emissive:0xffeab7,emissiveIntensity:.234})
 const sign=plane(parent,0,1.287,-.059,1.068,1.014,m)
 sign.rotation.y=PI
}
function board(w,parent,m){
 const g=group(parent,-1.192,0,-.339)
 g.rotation.y=.382
 const q=new Panorama()
 for(let s of [-1,1]){
  const x=s*.581
  q.box(x,1.269,0,.063,1.296,.083,m.wood,dark)
  q.box(x,1.857,0,.084,.093,.092,m.cast,brass)
  q.pole([x,1.78,-.004],[x,1.886,-.004],.024,m.cast,brass,8,.014,true)
  q.pole([x,1.895,-.004],[x,1.957,-.004],.044,m.cast,champagne,8,.006,true)
  for(let z of [-.241,.22]){
   q.pole([s*.533,.028,z],[s*.414,.998,0],.033,m.wood,wood,6)
   q.pole([s*.533,.028,z],[s*.523,.131,z*.902],.041,m.cast,brass,6)
  }
 }
 q.box(0,1.226,0,1.155,1.22,.079,m.wood,dark)
 for(let y of [.602,.936,1.818]){
  q.box(0,y,0,1.217,.055,.107,m.wood,wood)
  q.box(0,y,.048,1.198,.011,.036,m.cast,brass)
 }
 for(let x of [-.553,.553])q.box(x,1.402,.052,.023,.829,.013,m.cast,brass)
 q.flush(g,{name:'Витрина фотографа'})
 const [x,y,z]=platePoint(-1.192,.935,-.339)
 w.hit(x,y,z,1.247,1.91,.384)
 const [,h]=platePoint(0,1.881,0)
 w.perch([x-.481,h,z-.112],[x+.481,h,z+.112],'Витрина фотографа')
 back(g)
 return display(g)
}
function canopy(w,parent,q,m){
 // Alternating cloth gores sag between the ribs. The valance lifts in
 // the river wind, while seams and the umbrella's tip stay fixed.
 const x=.176,z=-.898,y=2.691,r=1.293,n=12,pole=-.459
 const clothMap=canvasTex(768,256,(c,W,H)=>{
  for(let i=0;i<n;i++){
   const u=i*64
   c.fillStyle=i%2?'#ffebc5':'#b93c25'
   c.fillRect(u,0,64,H)
   c.fillStyle='#b68754';c.fillRect(u,0,2,H)
   c.fillStyle='#f0c482';c.fillRect(u+2,0,1,H)
   c.fillStyle='#54362b30'
   for(let j=0;j<64;j+=2)c.fillRect(u+j,0,.37,H)
   c.fillStyle='#8c5c3050'
   for(let j=0;j<H;j+=4)c.fillRect(u+4,j,1,1)
  }
 })
 const cloth=mat(0xffffff,.887,.011,{map:clothMap,side:T.DoubleSide})
 const group0=group(parent,x,y,z)
 const point=(u,v)=>{
  const a=u*TAU,gap=Math.abs(Math.sin(u*n*PI))
  const radius=v*r*(1-.021*gap**2*v)
  const h=-.087*v-.367*v*v-.039*gap*v
  return [Math.sin(a)*radius,h,Math.cos(a)*radius]
 }
 const cap=mesh(group0,grid(n*6,7,point),cloth)
 const hem=mesh(group0,grid(n*6,4,(u,v)=>{
  const [x1,y1,z1]=point(u,1)
  const h=(.137+.06*Math.abs(Math.sin(PI*n*u)))*v
  return [x1,y1-h,z1]
 }),cloth)
 cap.castShadow=true;hem.castShadow=false
 const origin=(a,b,c)=>[x+a,y+b,z+c]
 for(let j=0;j<n;j++){
  const u=j/n
  for(let i=0;i<4;i++){
   const a=point(u,i/4),b=point(u,(i+1)/4)
   q.pole(origin(...a),origin(...b),.011,m.cast,brass,5)
  }
  q.pole(origin(0,-.458,0),origin(...point(u,.56)),.011,m.cast,brass,5)
 }
 q.pole(origin(0,-.499,0),origin(0,.163,0),.043,m.cast,brass,8,.024,true)
 q.pole(origin(0,.071,0),origin(0,.252,0),.063,m.cast,brass,8,.008,true)
 q.pole([pole,0,z],[pole,y-.559,z],.031,m.wood,wood,8)
 q.pole([pole,y-.558,z],[x,y-.45,z],.031,m.cast,brass,8)
 const [cx,cy,cz]=platePoint(x,y,z)
 const [px,,pz]=platePoint(pole,y,z)
 w.hit(px,y0+1.089,pz,.083,2.184,.083)
 for(let i=0;i<3;i++){
  const span=[2.09,1.676,1.039][i]
  w.hit(cx,cy-.444+.17*i,cz,span,.17,span)
 }
 w.perch([cx-.149,cy+.257,cz],[cx+.146,cy+.257,cz],'Зонт фотографа')
 const pos=hem.geometry.attributes.position,fabric=pos.array.slice()
 let next=0
 return t=>{
  if(t<next)return
  next=t+.032
  for(let i=n*6+1;i<pos.count;i++){
   const v=hem.geometry.attributes.uv.getY(i)
   const x=fabric[i*3],y=fabric[i*3+1],z=fabric[i*3+2]
   const lift=v*v*(.024*Math.sin(3.21*t+3.6*x+2.7*z)+.011*Math.sin(6.323*t+x-3.1*z))
   pos.setXYZ(i,x+lift,y+Math.abs(lift)*.306,z+.488*lift)
  }
  pos.needsUpdate=true
 }
}
function pole(w,q,m){
 const y=railY-y0,z=railZ
 q.pole([-.969,y-.031,z],[.969,y-.031,z],.031,m.cast,0xe8a449,14,.031,true)
 for(let i=-5;i<=5;i++){
  const x=i*.143
  q.pole([x-.007,y-.031,z],[x+.007,y-.031,z],.032,m.cast,champagne,10)
 }
 for(let s of [-1,1]){
  const x=s*.928
  q.pole([x,.014,z],[x,y-.033,z],.045,m.cast,ink,9,.027,true)
  q.pole([x,.024,z],[x,.115,z],.136,m.cast,ink,10,.083,true)
  for(let [h,r] of [[.135,.083],[.224,.059],[1.113,.047],[1.266,.057],[y-.07,.043]]){
   q.pole([x,h-.019,z],[x,h+.019,z],r,m.cast,brass,9,r,true)
  }
  for(let j=0;j<7;j++){
   const rim=t=>[x-s*.226*(1-Math.cos(t*PI*.5)),y-.331+.269*Math.sin(t*PI*.5),z]
   q.pole(rim(j/7),rim((j+1)/7),.012,m.cast,brass,5)
  }
  q.pole([x,y-.081,z],[x,y+.051,z],.046,m.cast,champagne,9,.063,true)
  q.pole([x,y+.047,z],[x,y+.128,z],.063,m.cast,brass,9,.016,true)
  const [xx,yy,zz]=platePoint(x,.719,z)
  w.hit(xx,yy,zz,.097,1.414,.097)
 }
 w.perch(platePoint(-.791,y,z),platePoint(.791,y,z),portraitLabel)
}
function trunk(q,m){
 q.box(-.668,.199,-.917,.775,.366,.438,m.wood,wood)
 for(const x of [-.973,-.373]){
  q.box(x,.193,-.917,.044,.377,.452,m.cast,brass)
  q.box(x,.381,-.918,.062,.025,.442,m.cast,brass)
 }
 q.box(-.668,.268,-.917,.793,.02,.46,m.wood,dark)
 q.box(-.675,.274,-1.156,.128,.071,.021,m.cast,brass)
 q.box(-.675,.183,-1.16,.119,.093,.022,m.cast,brass)
 for(let i=0;i<3;i++){
  q.box(-.89,.398+i*.037,-.954,.239,.028,.216,m.trim,i%2?ivory:0x355045)
 }
}
function cameraKit(w,parent,q,m){
 const black=mat(0x201c1a,.45,.46),bronze=mat(0xc49346,.284,.782)
 const body=group(parent,0,1.211,-.239)
 const box=new Panorama()
 const hinge=group(body,0,-.027,0)
 const focus=group(hinge,0,.027,.154)
 const movable=new Panorama()
 for(let i=0;i<3;i++){
  const a=.242+i*TAU/3,dx=Math.sin(a),dz=Math.cos(a)
  const leg=(r,h,side=0)=>[dx*r+dz*side,h,-.226+dz*r-dx*side]
  q.pole(leg(.391,.011),leg(.131,.832),.024,m.wood,wood,6,.037,true)
  q.pole(leg(.398,0),leg(.378,.071),.029,m.cast,brass,7,.034,true)
  q.pole(leg(.229,.583),leg(.212,.64),.054,m.cast,brass,7,.048,true)
  for(const s of [-1,1])q.pole(leg(.235,.563,s*.026),leg(.062,.989,s*.027),.018,m.wood,0xb97142,5)
  q.pole(leg(0,.367),leg(.274,.391),.01,m.cast,brass,5)
 }
 for(const [h,r,a] of [[.364,.059,.089],[.408,.024,.591],[.981,.139,.043],[1.002,.137,.032]]){
  q.pole([0,h,-.226],[0,h+a,-.226],r,m.cast,brass,12,r,true)
 }
 box.box(0,-.137,0,.341,.036,.378,m.wood,wood)
 for(let s of [-1,1]){
  box.box(s*.131,-.109,0,.017,.024,.387,m.cast,brass)
  box.box(s*.169,-.005,-.113,.024,.252,.07,m.wood,wood)
  box.pole([s*.156,-.113,-.103],[s*.156,.122,.151],.012,m.cast,brass,5)
  box.pole([s*.149,-.107,.145],[s*.149,.104,-.116],.012,m.cast,brass,5)
  for(let j=0;j<3;j++)box.pole([s*.162,-.081+j*.091,-.109],[s*.193,-.081+j*.091,-.109],.011,m.cast,brass,6,.012,true)
 }
 box.box(0,0,-.126,.336,.28,.087,m.wood,wood)
 box.box(0,0,-.182,.272,.216,.042,m.wood,dark)
 box.box(0,0,-.212,.213,.169,.028,m.trim,ink)
 for(let i=0;i<11;i++){
  const k=1-i*.012,z=-.082+.022*i
  box.box(0,.007,z,.268*k,.224*k,.017,m.trim,i%2===0?wine:cord)
  box.box(0,.006,z+.008,.251*k,.212*k,.016,m.trim,dark)
 }
 movable.box(0,0,-.031,.297,.25,.043,m.wood,wood)
 movable.box(0,0,-.004,.26,.219,.032,m.cast,brass)
 movable.box(0,0,.013,.228,.186,.018,m.wood,0x6a2818)
 for(let s of [-1,1])for(let a of [-1,1]){
  movable.pole([s*.096,a*.078,.017],[s*.096,a*.078,.035],.007,m.cast,champagne,7,.007,true)
 }
 box.pole([.141,-.064,-.096],[.213,-.064,-.096],.027,m.cast,brass,10,.027,true)
 box.flush(hinge,{cast:false,name:'Деревянная камера'})
 movable.flush(focus,{cast:false,name:'Салазки объектива'})
 const lens=lathe(focus,0,0,.023,[[.066,0],[.071,.012],[.064,.026],[.049,.029],[.049,.062],[.062,.07],[.061,.089],[.049,.095],[.048,.06]],bronze,26)
 lens.rotation.x=PI*.5
 for(let z of [.054,.068,.104])ring(focus,0,0,z,.052,.004,black,23)
 const glass=mesh(focus,new T.SphereGeometry(.044,21,12),mat(0x21353f,.104,.448),0,0,.107)
 glass.scale.z=.243
 pack(focus)
 const crank=group(hinge,.217,-.064,-.096)
 const wheel=new Panorama()
 wheel.pole([-.011,0,0],[.016,0,0],.037,m.cast,brass,13,.033,true)
 wheel.pole([.016,.023,0],[.048,.023,0],.008,m.wood,dark,7,.008,true)
 wheel.flush(crank,{cast:false})
 // Hand bulb, braided shutter cable and magnesium flash reflector.
 const reflector=group(hinge,.289,.264,0)
 ring(reflector,0,0,.071,.117,.009,bronze,26)
 const dish=lathe(reflector,0,0,0,[[.001,0],[.031,.008],[.072,.022],[.112,.067],[.119,.074]],mat(0xc9be9e,.278,.682,{side:T.DoubleSide}),25)
 dish.rotation.x=PI*.5
 const flash=mat(0xffdfae,.21,.21,{emissive:0xffecb2})
 mesh(reflector,new T.SphereGeometry(.037,13,9),flash,0,0,.043)
 const flashkit=new Panorama()
 flashkit.pole([.134,.087,-.044],[.291,.251,-.019],.013,m.cast,brass,7)
 flashkit.flush(hinge,{cast:false})
 pipe(parent,[[.179,1.11,-.23],[.263,.97,-.31],[.332,.912,-.456],[.243,1.09,-.523]],.006,black,13,5)
 mesh(parent,new T.SphereGeometry(.029,12,8),black,.243,1.105,-.523).scale.y=1.36
 const beamTex=canvasTex(128,128,c=>{
  const glow=c.createRadialGradient(64,64,1,64,64,64)
  for(let [u,a] of [[0,1],[.12,.87],[.33,.33],[1,0]])glow.addColorStop(u,'rgba(255,230,177,'+a+')')
  c.fillStyle=glow;c.fillRect(0,0,128,128)
 })
 const glint=new T.Sprite(new T.SpriteMaterial({map:beamTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 reflector.add(glint);glint.position.z=.103;glint.visible=false
 const [x,y,z]=platePoint(slide,.689,-.247)
 w.hit(x,y,z,.462,1.389,.482)
 let rack=0
 return {body,update(t,dt,aim,seek,pop){
  body.rotation.y=aim*.908
  hinge.rotation.x=-.192-.051*seek
  const setting=.32+.668*seek+.11*Math.sin(t*3.038)*seek
  rack+=(setting-rack)*(1-Math.exp(-dt*8.74))
  crank.rotation.x=rack*6.14
  focus.position.z=.132+.032*rack
  flash.emissiveIntensity=.216+pop*4.66
  glint.visible=pop>.022
  if(glint.visible){glint.material.opacity=pop*.817;glint.scale.setScalar(.472+pop*.534)}
 }}
}
export function cameraStand(w,m){
 const parent=group(w.live,...plateBase)
 parent.rotation.y=plateAxis
 parent.name='Фотоателье у моста'
 const q=new Panorama()
 pole(w,q,m);trunk(q,m)
 const shade=canopy(w,parent,q,m)
 const boardState=board(w,parent,m)
 const kit=cameraKit(w,group(parent,slide,0,0),q.cloneAt(slide,0),m)
 q.flush(parent,{name:'Старинное ателье'})
 const position=platePoint(slide-.167,0,-.714)
 const operator=artist(w,'photographer',position,plateAxis)
 w.hit(position[0],position[1]+.796,position[2],.394,1.594,.419)
 ao(parent,slide,.008,-.273,1.219,1.181,.383)
 ao(parent,-.712,.006,-.913,1.337,.96,.48)
 let close=0
 return sittings(w,{
  camera:kit.body,
  print:boardState.print,
  visible:d=>{parent.visible=d<86;if(d>56)operator.hide()},
  pose(t,dt,pos,{aim,clock,draw,display,approach}){
   const work=smooth(clock/.614)*smooth((4.182-clock)/.706)
   const flash=clock>=3.33?Math.exp(-(clock-3.33)*12.81):0
   const reveal=clock<3.33?1:smooth((clock-3.413)/1.16)
   const turn=smooth((clock-3.942)/.753)*smooth((6.28-clock)/.71)
   const lean=approach?.173:0
   const look=clamp(lean+work)
   close+=(look-close)*(1-Math.exp(-dt*5.82))
   shade(t)
   kit.update(t,dt,aim,close,flash)
   boardState.change(display,draw>0,reveal)
   operator(t,pos,{
    yaw:aim*.643-.745*turn+.136*Math.sin(t*.537)*(1-close),
    pitch:.216+.146*close+.087*turn,knee:.132*close,lean:.058+.343*close,
    turn:-.186*turn,roll:.061*close,
    left:[.367,1.111-.016*flash,.221,.853+.146*close],
    right:[-.053,1.161+.035*work,.352,.231+.768*close]
   })
  }
 })
}
