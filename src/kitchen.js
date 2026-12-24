import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {cage,sites} from './shared'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'
import {fruitPile} from './fruitStill'
import {pantryLife,spice,spiceLabels} from './pantryLife'
import {guardCat} from './worldActors'

const palette=[0xdf642e,0xb39f6a,0x9f3d2a,0xd89753,0x723624,0xf0d69a,0x547052]
function stone(){
 const map=tile('terrazzo',(c,w,h)=>{
  let next=rng(24)
  c.fillStyle='#ebdfc8';c.fillRect(0,0,w,h)
  for(let j=0;j<4900;j++){
   const x=next()*w,y=next()*h,r=next()**3*4.9+.21
   c.fillStyle=['#ede7d2','#beb19a','#ebe9e1','#bd9870','#e4d8b8','#887c6b','#ffffff'][j%7]
   c.globalAlpha=next()*.55+.07
   c.beginPath()
   for(let i=0;i<6;i++){
    const ang=TAU*i/6,radius=r*(.22+.78*next())
    c.lineTo(x+radius*Math.sin(ang),y+radius*Math.cos(ang))
   }
   c.closePath();c.fill()
  }
 },768)
 return mat(0xfff5e7,.36,.048,{map})
}
function pantry(g,m,x,y,z,count,width,height,depth,color,upper=false){
 const step=width/count
 const f=group(g,x,y,z)
 block(f,0,height*.5,-depth*.5-.021,width,height,depth,m.oak,1.67,.006)
 for(let i=0;i<count;i++){
  const xb=(i-(count-1)*.5)*step
  const h=height-.009,u=step-.007
  box(f,xb,height*.5,0,u,h,.032,color,.004,1)
  edging(f,xb,height*.5,.023,u-.005,h-.007,.018,.044,color)
  edging(f,xb,height*.5,.018,u-.11,h-.11,.008,.007,m.antique)
  let off=xb+(i%2===0?1:-1)*(u*.5-.074)
  let cy=upper?.153:height-.163
  for(let a of [-1,1])disk(f,off,cy+.069*a,.047,.013,.046,m.antique,12)
  cyl(f,off,cy,.069,.009,.177,m.brass,14)
 }
 return f
}
function tiles(g){
 const map=tile('tiles',(c,w,h)=>{
  let next=rng(673)
  c.fillStyle='#9a9185';c.fillRect(0,0,w,h)
  const sx=w/4,sy=h/8
  for(let j=0;j<8;j++)for(let i=-1;i<=4;i++){
   let x=(i+.5*(j%2))*sx,y=j*sy
   const grad=c.createLinearGradient(0,y,0,y+sy)
   grad.addColorStop(0,'#ffffff');grad.addColorStop(.071,'#e9ece6')
   grad.addColorStop(.87,'#f8f6eb');grad.addColorStop(1,'#b9b7a6')
   c.fillStyle=grad;c.beginPath();c.roundRect(x+1,y+1,sx-2,sy-2,4);c.fill()
   c.fillStyle='rgba(111,126,105,'+next()*.16+')'
   c.fillRect(x+2,y+2,sx-4,sy-4)
  }
 })
 block(g,5.472,1.805,-2.396,.046,1.701,4.097,mat(0xffffff,.28,.017,{map}),.858,.005)
}
function cabinets(w,m){
 const g=w.g
 const counter=stone()
 const paint=mat(0x2e6960,.47,.13,{map:grain('matte')})
 const pale=mat(0xe7dfca,.43,.09,{map:grain('matte')})
 // Cook line faces west, the short return and wash basin face the dining table.
 let left=pantry(g,m,4.685,.114,-2.119,6,3.321,.79,.748,paint)
 left.rotation.y=-PI/2
 pantry(g,m,3.873,.114,-3.749,5,3.151,.79,.682,paint)
 block(g,5.108,.065,-2.125,.646,.129,3.36,m.gun,1.2)
 block(g,3.862,.065,-4.148,3.05,.121,.51,m.gun,1.2)
 block(g,5.039,.936,-2.093,.859,.069,3.342,counter,.918,.009)
 w.hit(5.055,.487,-2.094,.89,.974,3.32)
 w.hit(3.876,.487,-4.088,3.212,.974,.8)
 // The sink is a recessed ceramic basin cut into four countertop strips.
 block(g,2.49,.936,-4.067,.463,.069,.787,counter,.94,.005)
 block(g,4.438,.936,-4.067,2.034,.069,.787,counter,.94,.005)
 block(g,3.073,.936,-4.387,.711,.069,.154,counter,.94,.005)
 block(g,3.073,.936,-3.756,.711,.069,.168,counter,.94,.005)
 box(g,3.07,.911,-4.07,.726,.036,.505,m.shell,.012)
 for(let x of [2.733,3.403])box(g,x,.949,-4.08,.041,.077,.477,m.shell,.012)
 for(let z of [-4.322,-3.84])box(g,3.065,.949,z,.707,.074,.037,m.shell,.011)
 let front=group(g,3.078,0,-4.066)
 pipe(front,[[0,.971,-.317],[0,1.252,-.317],[0,1.367,-.247],[0,1.368,-.078],[0,1.306,-.009],[0,1.238,-.009]],.017,m.brass,22,12)
 cyl(front,0,1,-.317,.036,.064,m.antique,22)
 cyl(front,0,1.236,-.009,.021,.034,m.gun,21)
 for(let a of [-1,1]){
  cyl(front,.126*a,1.002,-.319,.022,.063,m.antique,16)
  rod(front,[.126*a,1.033,-.319],[.194*a,1.033,-.319],.009,m.brass,10)
 }
 const water=mat(0x66bfc9,.085,.31,{envMapIntensity:1.38,transparent:true,opacity:.79})
 const surface=box(w.live,3.07,.958,-4.079,.651,.007,.444,water,.003,1)
 const drip=oval(w.live,3.078,1.22,-4.076,.005,.011,.005,0x92d2e4,8)
 let ripple=circ(w.live,3.078,.963,-4.076,.193,.0023,flat(0xf7fff4,{transparent:true,opacity:.55,depthWrite:false}),32)
 let splash=6
 w.on('eat',m=>{if(m.target==='bath')splash=0})
 w.tick((t,dt)=>{
  let f=(t*.37)%1
  splash+=dt
  drip.visible=f<.135
  if(drip.visible)drip.position.y=1.214-.247*(f/.135)**2
  let k=splash<1.85?(splash*2.35)%1:saturate((f-.135)*2.7)
  ripple.scale.setScalar(.021+k)
  ripple.material.opacity=.66*Math.sin(k*PI)
  surface.position.y=.958+.001*Math.sin(t*3)
 })
 tiles(g)
 let upper=pantry(g,m,5.05,1.849,-2.942,5,2.881,1.079,.357,pale,true)
 upper.rotation.y=-PI/2
 w.hit(5.256,2.39,-2.936,.467,1.096,2.887)
 block(g,5.238,1.839,-2.942,.459,.032,2.922,m.oak,1.46,.006)
 block(g,5.246,2.948,-2.942,.443,.033,2.926,m.oak,1.84,.004)
 const line=mat(0xffde9b,.37,.11,{emissive:0xffb967,emissiveIntensity:.45})
 box(g,5.162,1.816,-2.914,.023,.014,2.739,line,.003,1)
 w.tick((t,dt,s)=>line.emissiveIntensity=s.lights?2.47:.13)
 // Extractor, ribbed filter and stainless steel gas hob.
 block(g,5.263,2.647,-.933,.412,1.27,.451,m.chrome,2)
 let hood=tapered(g,5.097,2.134,-.942,.469,.336,.55,.839,1.064,m.chrome,.016);hood.rotation.y=.001
 box(g,5.068,1.952,-.946,.75,.085,1.056,m.chrome,.011)
 box(g,5.07,1.907,-.947,.696,.02,.977,m.gun,.006)
 for(let i=0;i<16;i++)box(g,5.053,1.895,-1.39+i*.059,.557,.011,.016,m.chrome,.003,1)
 w.hit(5.088,2.079,-.934,.752,.338,1.044)
 block(g,5.012,.987,-.968,.679,.031,.937,m.iron,.7,.011)
 for(let i of [-1,1])for(let j of [-1,1]){
  let zx=-.97+j*.231,xx=5.066+i*.136
  cyl(g,xx,1.012,zx,.092,.021,m.gun,20)
  circ(g,xx,1.022,zx,.108,.006,m.iron,22)
  for(let a=0;a<4;a++){
   let phi=a*PI/2
   rod(g,[xx+.056*Math.sin(phi),1.031,zx+.056*Math.cos(phi)],[xx+.138*Math.sin(phi),1.031,zx+.138*Math.cos(phi)],.008,m.iron,6)
  }
 }
 for(let j=0;j<4;j++){
  let z=-1.238+j*.179
  cyl(g,4.738,1.019,z,.039,.039,m.chrome,16)
  box(g,4.747,1.04,z,.026,.005,.006,m.gun)
 }
}
function cookware(w,m,b){
 const g=w.g
 const instance=group(w.live,5.011,1.035,-.716)
 const points=[[0,0],[.131,0],[.154,.009],[.163,.04],[.164,.208],[.169,.226],[.166,.233],[.159,.232],[.157,.218],[.154,.038],[.14,.018],[0,.018]]
 profile(instance,0,0,0,points,m.copper,38)
 circ(instance,0,.229,0,.167,.006,m.chrome,33)
 circ(instance,0,.03,0,.163,.003,m.antique,35)
 for(let a of [-1,1]){
  pipe(instance,[[.069,.151,a*.142],[.08,.18,a*.202],[0,.184,a*.223],[-.078,.18,a*.202],[-.069,.151,a*.142]],.012,m.brass,11,8)
 }
 pack(instance)
 let pulse=5
 w.on('drum',()=>{pulse=0})
 w.tick((t,dt)=>{
  pulse+=dt;instance.rotation.x=.151*Math.sin(pulse*42)*Math.exp(-pulse*7)
  instance.position.y=1.035+.027*Math.exp(-pulse*8)*Math.sin(pulse*23)**2
 })
 const lid=group(g,5.121,1.066,-1.224)
 profile(lid,0,0,0,[[0,0],[.166,0],[.169,.012],[.126,.043],[.059,.056],[0,.056]],m.chrome,28)
 oval(lid,0,.079,0,.034,.029,.034,m.iron,14)
 // Glass jars, pepper mill and ladles around the prep area.
 const next=rng(211),labels=spiceLabels()
 for(let i=0;i<4;i++){
  const x=5.304+.034*next(),z=-1.661-i*.336,r=.077+next()*.034,h=.134+next()*.128
  const p=group(g,x,.969,z)
  const color=mat(palette[i],.54,.08,{map:grain('speckle')})
  profile(p,0,0,0,[[0,0],[r*.82,0],[r,.029],[r,h-.033],[r*.81,h],[r*.78,h+.016],[0,h+.016]],color,21)
  cyl(p,0,h+.023,0,r*.859,.043,m.oak,18)
  cyl(p,0,h*.56,0,r*1.01,.049,m.shell,24)
  spice(p,labels,r,h*.56,i)
  circ(p,0,h*.56-.019,0,r*1.014,.002,m.brass,22)
  circ(p,0,h*.56+.019,0,r*1.014,.002,m.brass,22)
  ao(g,x,.971,z,r*3.14,r*3.14,.66)
 }
 const jug=group(g,4.956,.972,-1.631)
 ao(g,4.956,.971,-1.631,.257,.267,.67)
 profile(jug,0,0,0,[[0,0],[.066,0],[.083,.129],[.079,.189],[.071,.19],[.052,.067],[0,.05]],m.jade,25)
 circ(jug,0,.187,0,.078,.004,m.brass,24)
 for(let i=0;i<5;i++){
  let a=TAU*i/5,dir=V(Math.sin(a),0,Math.cos(a)),top=dir.clone().multiplyScalar(.127)
  top.y=.299+.125*next()
  let tool=i%2?m.chrome:m.oak
  rod(jug,[0,.063,0],top,.0097,tool,9)
  oval(jug,top.x,top.y,top.z,.031,.067,.019,tool,12).rotation.y=a
 }
 block(g,4.992,.991,-2.421,.506,.038,.761,m.oak,1.2,.012)
 let knife=group(g,4.926,1.018,-2.578)
 knife.rotation.y=.51;knife.rotation.x=-.009
 box(knife,0,0,0,.055,.008,.189,m.chrome,.003,1)
 box(knife,0,.004,.138,.032,.022,.123,m.iron,.009)
 for(let i of [.109,.178])cyl(knife,0,.016,i,.004,.005,m.chrome,9)
 broadPlant(g,b,5.021,.975,-3.671,.824,.115,next,4,14,{quality:1,potColor:0xe5a661})
 // Narrow herb rail and glasses.
 rod(g,[5.356,1.618,-1.636],[5.356,1.618,-3.752],.012,m.brass,12)
 for(let z of [-1.636,-3.752])rod(g,[5.354,1.618,z],[5.465,1.618,z],.018,m.antique,11)
 for(let i=0;i<5;i++){
  let z=-2.018-i*.291
  ring(g,5.357,1.589,z,.041,.005,m.gun,14)
  let cup=group(g,5.348,1.486,z-.044)
  cup.rotation.x=-.711
  profile(cup,0,-.128,0,[[0,0],[.054,0],[.064,.126],[.059,.126],[.05,.015],[0,.015]],i%2?m.jade:m.porcelain,18)
  ring(cup,0,.021,.079,.032,.009,i%2?m.jade:m.porcelain,16).rotation.y=PI*.5
 }
}
function fridge(w,m,b){
 const g=w.g,x=5.003,z=.191
 const p=group(g,x,0,z)
 const enamel=mat(0xc0d6c2,.255,.23,{map:grain('matte')})
 p.rotation.y=-PI*.5
 box(p,0,1.086,0,1.016,2.074,.762,enamel,.049,3)
 for(let a of [-1,1])for(let j of [-1,1])cyl(p,.36*a,.034,j*.293,.053,.069,m.iron,12)
 for(let [h,v] of [[.679,.414],[1.331,1.438]]){
  box(p,0,v,.387,1.013,h,.033,m.iron,.014)
  box(p,0,v,.427,1.027,h-.016,.124,enamel,.048,3)
  pipe(p,[[.379,v-.178,.483],[.379,v-.169,.556],[.379,v+.17,.556],[.379,v+.179,.483]],.017,m.chrome,11,11)
 }
 for(let i=0;i<4;i++){
  const g=group(p,-.293+i*.162,1.732+.038*Math.sin(i*2.88),.496)
  g.rotation.z=.126*Math.sin(i*2.2)
  box(g,0,-.082,0,.161,.204,.006,0xfff4d7)
  const map=imageTex('art/'+['forest','bay','red','forest'][i]+'.webp')
  plane(g,0,-.063,.004,.14,.144,mat(0xffffff,.61,.03,{map}))
  disk(g,0,.005,.009,.017,.011,palette[i],14)
 }
 label(p,'Б А Л Т И К А',-.25,1.963,.491,.249,.062,null,'#54564c','bold',288)
 ao(g,x,0,z,1.653,1.625,.71)
 w.hit(4.962,1.069,.191,.967,2.139,1.056)
 trailing(g,b,4.848,2.125,.373,.124,rng(637),0xcb8641,4)
}
function vent(w,m){
 let p=group(w.g,5.457,2.63,1.67)
 p.rotation.y=-PI*.5
 let grate=group(w.live,5.332,2.34,1.67)
 grate.rotation.order='YXZ';grate.rotation.y=-PI*.5
 box(p,0,0,0,.947,.703,.091,m.gun,.023)
 box(p,0,0,.049,.837,.588,.017,0x111c21,.008)
 edging(p,0,0,.092,.849,.607,.121,.025,m.chrome)
 for(let i=0;i<4;i++){
  edging(p,0,0,.057+i*.027,.531+i*.072,.303+i*.056,.009,.007,0x2d3d40)
 }
 box(p,0,0,.131,.462,.225,.013,0x131b21)
 const g=group(grate,0,.29,0)
 edging(g,0,0,.041,.879,.638,.037,.047,m.shell)
 for(let j=0;j<11;j++){
  let y=-.25+.0491*j
  let slat=box(g,0,y,.041,.798,.033,.056,m.shell,.005,1)
  slat.rotation.x=-.466
 }
 for(let a of [-1,1]){
  for(let v of [-1,1])bolt(g,.415*a,.29*v,.062,.009,m.gun,a+v)
  box(g,.233*a,.241,.082,.021,.136,.019,0xd95329,.007)
  box(g,.233*a,.212,.092,.032,.023,.014,0xc24323,.004)
 }
 pack(g)
 let fall=0
 w.tick((t,dt,s)=>{
  fall=ease(fall,s.vent||s.escape?.duct?.ties===true?1:0,4.9,dt)
  grate.rotation.x=2.73*fall+.097*Math.sin(12*fall)
 })
}
export function kitchen(w,m,b){
 const g=w.g
 w.g=w.chunk()
 cabinets(w,m)
 cookware(w,m,b)
 fridge(w,m,b)
 pantryLife(w,m)
 vent(w,m)
 pack(w.g);w.g=g
}

function chair(w,m,x,z,angle){
 const g=group(w.g,x,0,z);g.rotation.y=angle
 for(let a of [-1,1])for(let j of [-1,1]){
  const tx=.208*a,tz=.211*j
  rod(g,[.239*a,.019,.236*j],[tx,.467,tz],.021,m.oak,11,.029)
  cyl(g,.239*a,.018,.236*j,.022,.031,m.antique,10)
  ao(g,.239*a,.001,.236*j,.109,.11,.45)
 }
 for(let a of [-1,1]){
  rod(g,[.223*a,.241,-.222],[.223*a,.241,.222],.013,m.oak,10)
  pipe(g,[[.203*a,.384,-.203],[.231*a,.579,-.226],[.262*a,.726,-.251],[.262*a,.949,-.301]],.024,m.oak,11,9)
  box(g,0,.448,.223*a,.441,.061,.029,m.oak,.009,1)
 }
 let wood=capsule(g,0,.478,0,.557,.556,.026,.107,m.oak,7)
 wood.rotation.x=-PI*.5
 let cushion=box(g,0,.509,0,.558,.061,.543,cloth(0x668a76),.031,3)
 for(let j=0;j<7;j++){
  let x=.0636*(j-3)
  pipe(g,[[x,.476,-.199],[x,.599,-.264],[x,.808,-.307],[x,.939,-.313+.36*x*x]],.012,m.cane,7,6)
 }
 let back=[[.273,.91,-.271],[.21,.949,-.311],[0,.98,-.34],[-.21,.949,-.311],[-.273,.91,-.271]]
 for(let i=0;i<3;i++)pipe(g,back.map(([x,y,z])=>[x,y-.023*i,z]),.021,m.oak,13,9)
 let xx=x-.296*Math.sin(angle),zz=z-.296*Math.cos(angle)
 w.hit(x,.482,z,.544,.11,.544)
 w.hit(xx,.714,zz,.514*Math.abs(Math.cos(angle))+.061,.49,.514*Math.abs(Math.sin(angle))+.061)
}
export function dining(w,m,b){
 let save=w.g
 const g=w.g=w.chunk(),x=2.976,z=-.028
 // The table surface is an actual landing, with a free flight path underneath.
 block(g,x,.827,z,1.495,.088,2.132,m.cane,1.821,.024)
 w.hit(x,.827,z,1.495,.088,2.132)
 for(let a of [-1,1])for(let j of [-1,1]){
  const tx=x+a*.619,tz=z+j*.929
  tapered(g,tx,.397,tz,.112,.784,.112,.069,.069,m.oak,.008)
  box(g,tx,.048,tz,.076,.083,.076,m.antique,.005,1)
  ao(g,tx,0,tz,.313,.296,.54)
  w.hit(tx,.401,tz,.101,.796,.101)
 }
 for(let a of [-1,1]){
  block(g,x,.734,z+.927*a,1.236,.12,.06,m.oak,1.97,.008)
  block(g,x+.613*a,.734,z,.061,.12,1.818,m.oak,1.813,.008)
 }
 let linen=cloth(0x29685f,.76)
 box(g,x,.874,.543,1.486,.008,.479,linen,.003,1)
 for(let a of [-1,1]){
  box(g,x+a*.75,.77,.543,.008,.206,.478,linen,.002,1)
  for(let i of [0,1,2]){
   const px=x+a*(.556+i*.028)
   box(g,px,.879,.543,.009,.002,.479,i===2?0xd99142:0xf4d592)
  }
  for(let j=0;j<24;j++)cyl(g,x+a*.75,.637,.331+.0184*j,.0032,.073,0xf4dcaa,5)
 }
 fruitPile(w,m)
 guardCat(w,3.137,.872,-.341)
 ao(g,x,0,z,2.895,3.448,.36)
 let leverShadow=ao(g,2.688,.872,-.233,.211,.262,.34)
 leverShadow.rotation.z=.41
 ao(g,3.143,.872,-.331,.691,.673,.12)
 let mug=group(g,3.422,.874,-.805)
 profile(mug,0,0,0,[[0,0],[.063,0],[.069,.014],[.076,.156],[.071,.163],[.066,.163],[.061,.018],[0,.018]],m.jade,26)
 ring(mug,.078,.087,0,.047,.009,m.jade,20)
 circ(mug,0,.162,0,.072,.002,m.brass,24)
 cyl(mug,0,.136,0,.066,.004,0x3f261b,24)
 ao(mug,0,.001,0,.216,.221,.71)
 ao(mug,0,.0014,0,.156,.166,.87)
 ao(mug,.025,.001,.04,.382,.418,.32)
 for(let [a,j,angle] of [[-1,-1,PI*.47],[-1,1,PI*.55],[1,-1,-PI*.51],[1,1,-PI*.52]]){
  chair(w,m,x+a*(a<0?1.048:.973),z+j*.571,angle)
 }
 chair(w,m,x,-1.423,.06)
 pack(g)
 w.g=save
}
