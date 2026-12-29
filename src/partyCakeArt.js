import * as T from 'three'
import {PI,TAU,V,ao,block,box,canvasTex,cyl,dispose,flat,glow,grid,group,imageTex,lathe,mat,mesh,oval,pack,pipe,plane,ring,rng,rod,stitch,tex,textured} from './geo'
import {clamp} from './partyTracks.js'
import {lineBetween,lerpScalar} from './partyCabinet'
import {cakeIcing,cakeLimit,cakeWind,cakePoint,cakeHold,cakeAim,cakeSpan} from './partyCake.js'

const gold=()=>mat(0xdb9245,.33,.56)
const copper=()=>mat(0xb95228,.36,.48)
const dark=0x2d1714,print=0x194342,mustard=0xe7a542,milk=0xffecd3,mint=0x47877b
const circle=(p,x,y,z,r,w,m,n=32)=>{
 const a=ring(p,x,y,z,r,w,m,n)
 a.rotation.x=PI*.5;return a
}
const pastry=(p,x,y,z,r,w,m,n=24)=>{
 const c=cyl(p,x,y,z,r,w,m,n)
 c.rotation.x=PI*.5;return c
}
function rosette(p,x,y,z,size,m,spin=0){
 const g=group(p,x,y,z)
 for(let i=0;i<6;i++){
  const t=i*TAU/6
  const petal=oval(g,.43*Math.sin(t),.57,.43*Math.cos(t),.44,.62,.416,m,8)
  petal.rotation.y=t;petal.rotateX(-.38)
 }
 oval(g,0,1.04,0,.43,.442,.42,m,10)
 g.rotation.y=spin;g.scale.setScalar(size)
}
function leaf(g,x,y,z,a=0,r=.86){
 const b=group(g,x,y,z)
 const q=oval(b,.033,0,.005,.052,.009,.025,0x45933e,10)
 q.rotation.x=.701;q.rotation.z=.384
 rod(b,[-.021,-.011,.013],[.071,.009,.013],.0026,0x92ad55,6,.001)
 b.scale.setScalar(r);b.rotation.z=a
}
function berry(g,x,y,z,size=.028,stem=false){
 oval(g,x,y,z,size,size*.954,size,mat(0xb71131,.25,.04),14)
 oval(g,x-size*.281,y+size*.347,z+size*.78,size*.13,size*.17,size*.086,0xffafad,8)
 if(stem){
  pipe(g,[[x,y+size*.8,z],[x+.013,y+size*1.65,z],[x+.05,y+size*2.35,z]],.0048,0x4c5728,9,6)
  leaf(g,x+.033,y+size*1.95,z,.66,1)
 }
}
function heart(g,x,y,z,color){
 const s=new T.Shape()
 s.moveTo(0,-.071)
 s.bezierCurveTo(-.161,.017,-.05,.118,0,.049)
 s.bezierCurveTo(.05,.118,.161,.017,0,-.071)
 const geo=new T.ExtrudeGeometry(s,{depth:.021,steps:1,bevelSegments:2,bevelThickness:.008,bevelSize:.008,curveSegments:9})
 mesh(g,geo,mat(color,.35),x,y,z)
}
function topping(p,type){
 const g=group(p)
 if(type===0){
  berry(g,-.039,-.021,0,.054,true)
  berry(g,.04,-.034,.015,.05)
  pipe(g,[[.045,.007,.015],[.041,.039,.006],[.011,.103,0]],.0049,0x4c5728,9,6)
 }else if(type===1){
  const silver=mat(0xa6c7d2,.34,.22)
  oval(g,-.009,0,0,.111,.049,.043,silver,20)
  oval(g,-.011,.021,-.003,.103,.033,.039,0x31597b,18)
  for(const z of [-1,1]){
   oval(g,-.077,.009,.033*z,.013,.013,.006,milk,12)
   oval(g,-.08,.009,.039*z,.008,.008,.004,0x181513,10)
   oval(g,-.021,-.015,.043*z,.03,.008,.009,0x47798a,10).rotation.z=-.49
  }
  for(const d of [-1,1])oval(g,.105,d*.023,-.001,.053,.019,.012,0x9eaabb,12).rotation.z=d*.651
  for(let i=0;i<5;i++)oval(g,.009+.011*i,.005,.041-i*.0014,.00245,.028-.0017*i,.003,0x477589,8).rotation.z=-.256
 }else if(type===2){
  heart(g,0,-.005,0,0xcc133c)
  oval(g,-.033,.036,.03,.012,.008,.004,0xffcdaa,10).rotation.z=.73
 }else if(type===3){
  for(let i=0;i<5;i++)leaf(g,0,0,0,i*1.256,1.38)
  berry(g,0,0,.021,.022)
 }else{
  oval(g,0,0,0,.073,.047,.045,0x9455ad,12)
  for(const s of [-1,1]){
   cyl(g,.091*s,0,0,.011,.078,0xe4c6ff,8,.046).rotation.z=-s*PI*.5
   cyl(g,.063*s,0,0,.022,.012,mustard,10).rotation.z=PI*.5
  }
  for(let i=-1;i<=1;i++)ring(g,i*.028,0,0,.047-Math.abs(i)*.005,.006,milk,15).rotation.y=PI*.5
  g.rotation.z=.54
 }
 return pack(g)
}
function layer(p,y,r,h,order,small){
 const {cap,cream,icing}=order
 const outer=mat(cream,.65),inner=mat(icing,.47)
 lathe(p,0,y,0,[[0,0],[r-.012,0],[r,.009],[r,h-.014],[r-.015,h],[0,h]],outer,48)
 for(let i=0;i<(small?2:3);i++)cyl(p,0,y+.031+.042*i,0,r+.001,.021,i===1?cap:icing,48)
 // Rounded scalloped edge: the height and azimuth of each drip vary.
 const glaze=stitch(grid(108,8,(u,v)=>{
  const t=u*TAU
  const b=.017+.031*Math.pow(.5+.5*Math.cos(t*(small?13:19)),2)*(.71+.31*Math.sin(t*7))
  const s=v*8,edge=s<2?-.006+.0052*s:s<6?.004-.002*(s-2):-.004-(s-6)*r*.495
  const top=s<1?h-b-.009*s:s<4?h-b*(4-s)/3-.012:h-.012+.015*Math.min(1,(s-4)/2)
  return [Math.sin(t)*(r+edge),top+y,Math.cos(t)*(r+edge)]
 }),108,8)
 mesh(p,glaze,inner)
 const count=small?15:23
 for(let i=0;i<count;i++){
  const t=i*TAU/count
  const x=Math.sin(t)*(r-.025),z=Math.cos(t)*(r-.025)
  if(i%3===0)berry(p,x,y+h+.021,z,small?.018:.022)
  else rosette(p,x,y+h,z,small?.02:.025,cream,i)
  if(i%2===0)oval(p,Math.sin(t)*r,y+.024,Math.cos(t)*r,.014,.014,.014,cream,9)
 }
 circle(p,0,y+.008,0,r,.009,cap,44)
}
function dessert(p,order){
 const casework=group(p),jar=group(casework)
 const lip=gold()
 box(jar,0,-.026,0,cakeSpan*2,.049,.673,textured('wood_table_001',0xa87651,.56,.27),.024)
 box(jar,0,-.043,0,cakeSpan*2+.002,.009,.676,lip)
 for(let dir of [-1,1]){
  const side=group(jar,dir*.638,.009,0)
  pipe(side,[[0,0,-.163],[dir*.082,.038,-.16],[dir*.103,.039,.14],[0,0,.167]],.0125,lip,16,8)
  for(const z of [-1,1])oval(side,0,0,z*.17,.023,.02,.02,lip,11)
 }
 pack(jar)
 const plate=group(casework),sweet=group(plate)
 cyl(sweet,0,.013,0,.341,.021,milk,40,.344)
 circle(sweet,0,.024,0,.34,.0077,lip,40)
 layer(sweet,.025,.303,.205,order,false)
 layer(sweet,.234,.198,.155,order,true)
 const wicks=[]
 for(let i=0;i<3;i++){
  const xx=(i-1)*.067
  cyl(sweet,xx,.468,-.091,.011,.145,0xfff0d7,12)
  for(let k=0;k<4;k++)cyl(sweet,xx,.428+k*.029,-.091,.0113,.012,i===1?0x338686:order.cap,11)
  cyl(sweet,xx,.546,-.091,.003,.021,dark,7)
  const wick=group(plate,xx,.552,-.091)
  oval(wick,0,.022,0,.013,.031,.013,flat(0xffed62),12)
  glow(wick,0,.019,.01,.198,0xffbc41,.66)
  wicks.push(wick)
 }
 pack(sweet)
 return {casework,plate,wicks}
}
function fasciaTexture(){
 return tex('cake-tile',()=>canvasTex(512,512,c=>{
  c.fillStyle='#504b43';c.fillRect(0,0,512,512)
  const random=rng(219)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const x=i*128,y=j*128
   const c1=(x+y)%256?'#9ba696':'#b0a694'
   const glaze=c.createLinearGradient(x,y,x+53,y+138)
   glaze.addColorStop(0,'#e1d4b8');glaze.addColorStop(.043,c1);glaze.addColorStop(.79,c1);glaze.addColorStop(1,'#88765c')
   c.fillStyle=glaze;c.beginPath();c.roundRect(x+1.5,y+1.5,125,125,5);c.fill()
   if((x+y)%256)continue
   c.save();c.translate(x+64,y+64)
   c.strokeStyle='#4b6859';c.lineWidth=2
   for(let p=0;p<4;p++){
    c.rotate(PI*.5);c.beginPath();c.moveTo(0,4)
    c.bezierCurveTo(41,32,1,44,0,52);c.bezierCurveTo(-1,43,-41,32,0,4);c.stroke()
    c.fillStyle='#796f42';c.beginPath();c.arc(28,28,5,0,TAU);c.fill()
    c.fillStyle='#5e7560';c.beginPath();c.ellipse(0,26,6,9,0,0,TAU);c.fill()
   }
   c.restore()
  }
  for(let i=0;i<3200;i++){c.fillStyle='rgba(81,50,21,'+(random()*.38)+')';c.fillRect(random()*512,random()*512,random()*2,random()*3)}
 }))
}
function logo(p,x,y,z,text,note,w=1.56,h=.94){
 const plaque=tex('cake-sign-'+text+'-'+note,()=>canvasTex(768,464,c=>{
  c.fillStyle='#1c3531';c.fillRect(0,0,768,464)
  c.strokeStyle='#c39762';c.lineWidth=5;c.strokeRect(12,12,744,440)
  c.lineWidth=2;c.strokeRect(23,23,722,418)
  c.save();c.translate(384,80);c.strokeStyle='#d5bc8d';c.lineWidth=3
  for(let i=0;i<3;i++){c.rotate(TAU/3);c.beginPath();c.ellipse(0,16,8,17,0,0,TAU);c.stroke()}
  c.restore();c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ecd2ab';c.font='italic bold 109px Georgia, serif';c.fillText(text,384,215,667)
  c.fillStyle='#cba481';c.font='bold 34px Georgia, serif';c.fillText(note,384,343,607)
  c.beginPath();c.moveTo(270,131);c.lineTo(498,131);c.stroke()
  const rnd=rng(394)
  for(let i=0;i<9500;i++){c.fillStyle='rgba(250,220,180,'+rnd()*.069+')';c.fillRect(rnd()*768,rnd()*464,rnd()*3,rnd()*5)}
 }))
 plane(p,x,y,z,w,h,mat(0xffffff,.82,0,{map:plaque}))
}
function tins(p,x,y,z,i){
 const colors=[0x903d26,0x684433,0x3c6b5c,0xa47645,0x967f57]
 const h=.55+(i%3)*.113
 const color=colors[i%5]
 lathe(p,x,y,z,[[0,0],[.148,0],[.16,.024],[.16,h-.047],[.137,h-.012],[.139,h],[0,h]],color,20)
 cyl(p,x,y+h,z,.15,.043,gold(),20)
 cyl(p,x,y+h+.055,z,.032,.069,dark,14,.061)
 const kinds=['КАКАО','КОФЕ','МЯТА','МУКА','САХАР']
 const t=kinds[i%kinds.length]
 const map=tex('cake-tea-'+t,()=>canvasTex(184,198,c=>{
  c.fillStyle='#efe1b1';c.fillRect(0,0,184,198);c.lineWidth=2;c.strokeStyle='#7d3625'
  c.strokeRect(6,6,172,186);c.strokeRect(10,10,164,178)
  c.fillStyle='#432211';c.textAlign='center';c.font='bold 34px Georgia';c.fillText(t,92,101,132)
  c.fillStyle='#934631';c.font='bold 15px Georgia';c.fillText('1 фунтъ',92,145,111)
  for(let k=-1;k<=1;k++){c.beginPath();c.arc(92+k*14,44,k?4:6,0,TAU);c.fill()}
 }))
 const stamp=grid(10,1,(u,v)=>{
  const a=(u-.5)*1.46
  return [.162*Math.sin(a),v*.217-.108,.162*Math.cos(a)]
 })
 mesh(p,stamp,mat(0xfffbde,.68,0,{map}),x,y+h*.49,z)
}
function herb(p,x,y,z,rnd,flower){
 const g=group(p,x,y,z)
 const soil=0x42281b
 const color=flower?0x974930:0xb9784d
 const h=flower?.348:.439,r=flower?.177:.216
 lathe(g,0,0,0,[[.116,0],[.117,.01],[r,h-.038],[r+.021,h-.031],[r+.021,h+.029],[r-.002,h+.036],[r-.009,h-.012]],color,21)
 cyl(g,0,h-.008,0,r-.004,.013,soil,18)
 const leaves=flower?13:18
 for(let i=0;i<leaves;i++){
  const spin=i*2.39
  const bend=1-i/leaves
  const len=.21+rnd()*.213
  const angle=.322+bend*.922+rnd()*.3
  const line=group(g,0,h,0)
  line.rotation.y=spin;line.rotateZ(-angle)
  const curve=grid(4,6,(u,v)=>{
   const span=.086*Math.pow(Math.sin(PI*v),.826)
   const height=1.48*len*v
   return [v*v*len*.542+span*(u-.5)**2*.81,height,(u-.5)*span*2]
  })
  const shade=i%3===0?0x466925:i%3===1?0x336037:0x709145
  mesh(line,curve,mat(shade,.68,0,{side:T.DoubleSide}))
  if(i%2===1)pipe(line,[[.003,0,0],[.14*len,.756*len,0],[.469*len,1.37*len,0]],.0019,0xadc26e,6,4)
 }
 if(flower)for(let k=0;k<5;k++){
  const a=2.39*k
  const top=[Math.cos(a)*.143,h+.252+rnd()*.321,Math.sin(a)*.13]
  rod(g,[0,h,0],top,.006,0x35512b,6)
  for(let j=0;j<5;j++)oval(g,top[0]+Math.cos(j*2.49)*.043,top[1]+Math.sin(j*2.49)*.04,top[2],.039,.038,.039,k%3===0?0xedd771:0xb53138,8)
  oval(g,top[0],top[1],top[2]+.016,.031,.033,.031,0x8c4719,8)
 }
}
function bowl(p,x,y,z,r,color){
 const g=group(p,x,y,z)
 lathe(g,0,0,0,[[.39,0],[.42,.05],[.665,.16],[.955,.416],[1,.705],[.95,.722],[.853,.437],[.511,.129],[0,.128]],color,23)
 circle(g,0,.71,0,.979,.031,0xbd964e,23)
 g.scale.setScalar(r)
}
function oven(parent,off,pic){
 const g=group(parent),stage=group(g)
 const counter=textured('oak_veneer_01',0x88614c,.53,.26)
 const wood=textured('wood_table_001',0x805449,.66,.23)
 const tile=mat(0xbbd8c6,.49,.04,{map:fasciaTexture()})
 const trim=gold()
 const stone=textured('granite_tile_03',0xe8caae,.55,.31)
 const random=rng(1237+off)
 const W=4.03
 for(const x of [-1,1])for(const y of [.752,2.77]){
  plane(stage,x*W*.25,y,-2.62,W*.5,2.024,tile)
 }
 // Dark varnished trim and a thin brass inlay at the edge of the counter.
 block(stage,0,-.074,-.664,W,.148,2.61,stone,.814)
 block(stage,0,-.661,.246,W,1.103,.69,wood,1.32)
 box(stage,0,-.148,.581,W,.033,.075,trim)
 box(stage,0,-.181,.571,W,.038,.038,dark)
 for(let i=0;i<2;i++){
  const x=(i-.5)*W*.5
  block(stage,x,-.512,.59,W*.5-.071,.529,.069,counter,1.15,.016)
  box(stage,x,-.49,.657,.57,.093,.051,dark,.02,1)
  rod(stage,[x-.221,-.48,.726],[x+.221,-.48,.726],.024,trim)
  for(const s of [-1,1])pastry(stage,x+.211*s,-.48,.68,.045,.086,trim,12)
 }
 block(stage,0,.061,-2.012,W,.132,.886,counter,1.32,.01)
 box(stage,0,.066,-1.571,W,.032,.012,trim)
 for(const x of [-1,1])block(stage,x*1.976,1.721,-2.503,.076,3.8,.12,wood,2.3)
 if(off===1||off===3){
  const sun=flat(0xc3b69e,{map:pic,toneMapped:true})
  plane(stage,0,1.649,-2.579,3.52,2.72,sun)
  for(const s of [-1,1]){
   block(stage,s*1.762,1.663,-2.489,.174,2.831,.16,counter,1.25)
   block(stage,0,1.644+s*1.335,-2.47,3.64,.148,.22,counter,1.33)
  }
  for(const x of [-1,0,1])box(stage,x*.84,1.63,-2.495,.056,2.68,.112,0x59473b)
  for(const y of [.896,2.241])box(stage,0,y,-2.48,3.37,.052,.131,0x59473b)
  for(let i=0;i<5;i++){
   const x=i*.726-1.42
   herb(stage,x,.127,-1.911,random,(i+off)%3===0)
  }
 }else{
  const header=[['Крошки','К О Н Д И Т Е Р С К А Я'],null,['Пышки','С   П Ы Л У   С   Ж А Р У'],null,['К чаю','Л И С Т О В О Й   Ч А Й']]
  const words=header[off]
  logo(stage,0,1.57,-2.529,words[0],words[1],1.995,1.187)
  for(const s of [-1,1]){
   const x=1.472*s
   for(const y of [.216,1.166,2.122]){
    block(stage,x,y,-2.235,.812,.062,.61,counter,1.25)
    for(let i=0;i<2;i++)tins(stage,x+(i-.5)*.381,y+.038,-2.218,i+Math.round(y+s+off+1))
   }
  }
  for(let i=0;i<5;i++){
   const x=(i-2)*.411
   const n=Math.floor(random()*4)+2
   for(let j=0;j<n;j++)bowl(stage,x,.131+j*.049,-1.95,.198,j%2===0?0xc6b69a:0x4e7977)
  }
 }
 for(const s of [-1,1]){
  const x=s*1.477,z=-1.342
  cyl(stage,x,3.368,z,.01,1.21,dark,7)
  cyl(stage,x,2.953,z,.061,.16,trim,14)
  lathe(stage,x,2.84,z,[[.047,.128],[.078,.084],[.104,.036],[.281,-.113],[.301,-.182],[.305,-.209],[.274,-.208],[.063,0],[0,.077]],0x285248,30)
  circle(stage,x,2.628,z,.301,.014,trim,24)
  oval(stage,x,2.657,z,.097,.125,.097,flat(0xffcc88),14)
  glow(stage,x,2.608,z+.042,.86,0xffbd63,.53)
 }
 pack(stage)
 return g
}
function backdrop(scene){
 const pic=imageTex('art/escape-sky.webp')
 const rooms=Array.from({length:5},(_,i)=>oven(scene,i,pic))
 scene.fog=new T.Fog(0x785442,7.53,15.28)
 return x=>{
  const c=Math.floor(x/4.03+.5)
  for(let i=-2;i<=2;i++){
   const n=c+i,g=rooms[(n+10)%5]
   g.visible=Math.abs(x-n*4.03)<7.46
   g.position.x=n*4.03
  }
 }
}
function kettle(p,o){
 const groupAt=group(p,o.x,0)
 const pot=group(groupAt)
 const h=o.y-.071
 const cu=copper(),brass=gold()
 const base=h-.367
 if(base>0){
  box(pot,0,base*.5,0,.461,base,.461,print)
  for(let s of [-1,1])box(pot,0,base*.5+s*(base*.5-.032),0,.473,.016,.473,brass)
 }
 lathe(pot,0,base,0,[[.01,0],[.172,0],[.213,.034],[.24,.099],[.249,.188],[.237,.231],[.18,.261],[.147,.286],[.001,.286]],cu,32)
 for(const s of [-1,1])pipe(pot,[[s*.21,base+.224,0],[s*.345,base+.247,0],[s*.337,base+.169,0],[s*.22,base+.15,0]],.018,brass,15,8)
 circle(pot,0,base+.047,0,.222,.008,brass)
 circle(pot,0,base+.277,0,.158,.014,brass)
 cyl(pot,0,base+.291,0,.162,.026,cu,24,.127)
 cyl(pot,0,base+.317,0,.044,.043,dark,16,.035)
 oval(pot,0,base+.346,0,.068,.024,.064,dark,12)
 logo(pot,0,Math.max(.049,base+.156),.254,'Чай','Т Е П Л О',.221,.133)
 ao(groupAt,0,0,0,1.35,.91,.74)
 pack(pot)
 return groupAt
}
function press(p,o){
 const anchor=group(p,o.x,0)
 anchor.rotation.y=.967
 const log=group(anchor,0,.967)
 const wood=textured('oak_veneer_01',0xdea776,.5,.21)
 const brass=gold()
 const pin=group(log)
 for(let s of [-1,1]){
  cyl(pin,0,0,s*.457,.069,.18,0x6b3228,20,.051).rotation.x=PI*.5*s
  pastry(pin,0,0,s*.404,.098,.064,brass)
  rod(anchor,[0,.968,s*.431],[0,2.917,s*.431],.017,brass,12)
  ring(anchor,0,.967,s*.415,.12,.02,0xd7a453,24)
  rod(anchor,[0,1.055,s*.431],[0,2.156,s*.431],.03,0x1d403b,12)
 }
 pastry(pin,0,0,0,.183,.761,wood,36)
 for(let z of [-.322,-.31,.31,.322])circle(pin,0,0,z,.184,.006,0xa74523).rotation.x=0
 pastry(pin,0,0,.556,.046,.026,dark,16)
 pack(pin)
 return {anchor,log}
}
function pump(p,o){
 const base=group(p,o.x,0,0),plate=group(base)
 box(plate,0,.011,0,.61,.021,.67,print,.01)
 for(let i=0;i<12;i++){
  const x=(i-5.5)*.048
  box(plate,x,.023,0,.015,.013,.589,i%3===0?0xa64c2b:0xc9a677)
 }
 pack(plate)
 const vapor=[]
 for(let i=0;i<10;i++){
  const steam=pipe(base,[[0,0,0],[.038,.141,0],[-.046,.319,0],[0,.407,0]],.009,flat(0xe4faf4,{transparent:true,opacity:.38,depthWrite:false}),10,5)
  vapor.push(steam)
 }
 const spout=glow(base,0,.061,.052,1,0x72ffff,.5)
 return {base,vapor,spout}
}
function placeSetting(p,x,layout){
 const g=group(p,x,0),staticProps=group(g)
 const color=layout.order.cap
 const brass=gold()
 const runner=textured('fabric_pattern_07',color,.84,.573)
 box(staticProps,0,.005,-.562,1.929,.011,2.392,runner)
 box(staticProps,0,-.37,.652,1.929,.763,.019,runner)
 for(let s of [-1,1]){
  box(staticProps,s*.9,.014,-.55,.018,.009,2.38,0xf6d39e)
  box(staticProps,s*.9,-.368,.664,.018,.771,.013,0xf6d39e)
 }
 cyl(staticProps,0,.035,0,.526,.034,0xeccd8d,34,.559)
 cyl(staticProps,0,.049,0,.554,.011,milk,34)
 circle(staticProps,0,.049,0,.551,.006,brass,34)
 const cup=group(staticProps,1.34,.007,-.15)
 lathe(cup,0,0,0,[[0,0],[.132,0],[.174,.062],[.193,.153],[.195,.296],[.182,.291],[.164,.041],[0,.041]],milk,30)
 cyl(cup,0,.265,0,.182,.014,dark,25)
 circle(cup,0,.294,0,.192,.005,brass)
 ring(cup,.212,.159,0,.085,.023,milk,17)
 for(let j=0;j<12;j++){
  const t=TAU*j/12
  oval(cup,.192*Math.cos(t),.223,.192*Math.sin(t),.012,.013,.012,color,8)
 }
 ao(g,1.298,.002,-.16,.991,.58,.67)
 logo(staticProps,0,1.593,-.925,layout.order.flavour,layout.order.customer,1.63,.994)
 for(const dir of [-1,1]){
  const stem=dir*.887
  rod(staticProps,[stem,0,-.981],[stem,2.279,-.981],.0145,brass)
  oval(staticProps,stem,2.279,-.981,.04,.04,.04,brass,12)
  rod(staticProps,[stem,2.046,-.981],[stem-.101*dir,2.046,-.963],.0145,brass)
 }
 pack(staticProps)
 return g
}
function orderMarker(g,o,i){
 if(o.type<0)return null
 const token=group(g,o.x,0)
 const glass=group(token)
 const metal=gold()
 const small=flat(0xffda73)
 ring(glass,0,.002,0,.176,.01,metal)
 ring(glass,0,.002,.001,.155,.0036,small)
 for(let j=0;j<8;j++){
  const t=j*TAU/8
  oval(glass,.176*Math.sin(t),.176*Math.cos(t),.001,.012,.012,.012,metal,8)
 }
 pack(glass)
 const gift=topping(token,o.type)
 const lamp=glow(token,0,.021,-.085,.721,0xffdb79,.399)
 const hook=group(g,o.x,0,-.372)
 cyl(hook,0,1.267,0,.009,2.532,metal,8)
 rod(hook,[0,0,0],[0,0,.37],.011,metal,8)
 const prize=topping(g,o.type)
 prize.visible=false
 return {token,gift,hook,lamp,small,o,i,prize}
}
function sparkles(g){
 const colors=[0xf9bd3f,0x68ebbf,0xe63c55,0xd18ddd,0xec6d25,0xffb7ba,0xffedcd]
 return Array.from({length:71},(_,i)=>{
  const glint=box(g,0,0,0,.012,.031,.003,flat(colors[i%colors.length]))
  glint.visible=false
  return glint
 })
}
const yawFor=i=>i===0?-.29:i===1?.26:.02
export class CakeSet{
 constructor(v){
  this.v=v;this.oven=backdrop(v.scene)
  const {scene}=v
  this.shadow=ao(scene,0,.023,0,1.898,.789,.5)
  this.strings=v.bodies.map((p,i)=>{
   const rope=mat(p.tone,.54,.27)
   const lines=[0,1].map(()=>cyl(scene,0,0,0,.01,1,rope,8))
   const cuff=oval(scene,0,0,0,.019,.016,.028,rope,12)
   return {lines,rope,cuff}
  })
  this.sprinkles=sparkles(scene)
  this.reset()
 }
 reset(){
  const {v}=this,{layout}=v
  if(this.room)dispose(this.room)
  const room=this.room=group(v.scene)
  this.cake=dessert(room,layout.order)
  this.stations=layout.points.map((o,i)=>orderMarker(room,o,i))
  this.posts=layout.obstacles.map(o=>o.kind==='pot'?{o,pot:kettle(room,o)}:o.kind==='pin'?{o,...press(room,o)}:{o,...pump(room,o)})
  this.tray=placeSetting(room,layout.end,layout)
  this.burst=false
 }
 update(now,dt){
  const {v}=this,{q,m,g,bodies,layout}=v,{casework,plate,wicks}=this.cake
  const d=m.a.data,passed=v.next,age=Math.max(0,now-d.start),braced=v.braced>now,final=!!d.clearAt
  const t=g.t
  this.oven(v.cam.position.x)
  casework.position.set(q.x,q.y,0)
  casework.rotation.z=q.roll
  plate.position.x=q.slide
  plate.rotation.z=-clamp(q.slip*.197,-.148,.148)
  for(const [i,wick]of wicks.entries()){
   wick.visible=final
   if(final){
    wick.scale.y=1+.171*Math.sin(t*21.13+i*5)
    wick.rotation.z=.127*Math.sin(t*9.347+i*4)
   }
  }
  casework.updateMatrixWorld(true)
  this.shadow.position.x=q.x
  this.shadow.material.opacity=.551-q.y*.258
  for(const [i,p]of bodies.entries()){
   const {lines,cuff,rope}=this.strings[i]
   const display=p.body.visible&&!final,solo=v.count===1
   const b=p.body.position,y=b.y+p.height*.165,z=b.z
   cuff.visible=display
   if(display)cuff.position.set(b.x,y,z)
   rope.emissive.setHex(braced?0x479f8f:0x100b06)
   for(let j=0;j<lines.length;j++){
    const cord=lines[j]
    cord.visible=display&&(j===0||solo)
    if(!cord.visible)continue
    const location=solo?(j?.897:-.897):p.slot
    const x0=location*.62,z0=solo?.052:p.body.position.z*.76
    const u=q.x+x0*Math.cos(q.roll),h=q.y+x0*Math.sin(q.roll)
    lineBetween(cord,u,h,z0,b.x,y,z)
   }
  }
  for(const post of this.posts){
   const {o}=post
   const root=post.pot||post.anchor||post.base
   root.visible=Math.abs(o.x-q.x)<6.13
   if(!root.visible)continue
   if(post.anchor){
    post.anchor.position.y=cakeLimit(o,age)
    post.log.rotation.z=-t*1.63
   }else if(post.vapor){
    const gust=cakeWind(o,age)
    for(const [i,s]of post.vapor.entries()){
     const u=(i*.373+t*.793)%1,dx=(i-4.5)*.045
     s.position.set(dx+.037*Math.sin(t*4.29+i),.012+u*(.594+.536*gust),Math.sin(i*2.39)*.136)
     s.scale.y=.35+(.5+.51*gust)*Math.sin(u*PI)
     s.material.opacity=(.28+.317*gust)*Math.sin(u*PI)
    }
    post.spout.material.opacity=.264+.422*gust
   }
  }
  for(const piece of this.stations){
   if(!piece)continue
   const {o,i,prize,gift,hook,token,small,lamp}=piece
   const done=i<passed
   token.visible=hook.visible=!done&&i===passed&&Math.abs(q.x-o.x)<5.61
   prize.visible=done
   if(done){
    const offset=V((i-1)*.101,.438+.008*(i%2),.083)
    if(layout.points.length===3)offset.x+=.051
    if(!piece.pivot){
     piece.pivot=V(o.x,cakePoint(o,age)+cakeIcing,.263)
     piece.doneAt=now
    }
    offset.applyMatrix4(plate.matrixWorld)
    const frac=clamp((now-piece.doneAt)/470)
    prize.position.copy(piece.pivot).lerp(offset,frac)
    prize.position.y+=Math.sin(frac*PI)*.172
    prize.scale.setScalar(1-.494*frac)
    prize.rotation.z=q.roll+yawFor(i)
    prize.rotation.y=1.13*Math.sin(frac*PI)
    continue
   }
   if(!token.visible)continue
   const y=cakePoint(o,age)+cakeIcing
   hook.position.y=y+.187
   token.position.set(o.x,y,.252)
   gift.rotation.z=.131*Math.sin(t*2.62)
   gift.rotation.y=.332*Math.sin(t*2.71)
   const on=cakeAim(q,o,age)
   small.color.setHex(on?0x65efb5:0xffdd85)
   lamp.material.color.copy(small.color)
   lamp.material.opacity=.452+Math.sin(t*4.2)*.164
   token.scale.setScalar(1-.196*clamp(q.rest/cakeHold(o)))
  }
  for(const [i,s]of this.sprinkles.entries()){
   const n=(now-this.burstAt)*.001*.91
   s.visible=!!(this.burst&&n>=0&&n<1.416)
   if(!s.visible)continue
   const x=i*.79,r=(i%7)*.192+(this.big?1.69:.297),k=(i%13)*.062
   s.position.set(this.origin.x+Math.sin(x)*n*r,this.origin.y+.431+(3.87+r)*n*(.68+k*.53)-4.193*n*n,.25+.476*Math.sin(i*2.512)*n)
   s.rotation.set(n*8+i,n*5+i,x+n*10)
  }
 }
 spray(big,now){
  this.burst=true;this.burstAt=now;this.big=big
  this.origin={x:this.v.q.x,y:this.v.q.y}
 }
}
