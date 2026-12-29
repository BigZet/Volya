import * as T from 'three'
import {V,PI,TAU,group,oval,cyl,pipe,box,mat,flat,rod,ring,pack,grid,mesh,tex,canvasTex,lathe,rng,ao,plane,textured} from './geo'
import {grain,metal,cloth} from './details'
import {bin,binR,tinX,tinZ,lineX,tiles,missing} from './toysPlan'
const {cos,sin,abs}=Math
function printed(k){
 const map=tex('tin/pea'+k,()=>canvasTex(768,288,(c,w,h)=>{
  const palette=[['#13403c','#43775e','#d1ed70'],['#332e4a','#855667','#f0c856'],['#095577','#408491','#f8cb61']][k],rand=rng(k+91)
  c.fillStyle=palette[0];c.fillRect(0,0,w,h)
  for(let i=0;i<42;i++){
   c.fillStyle=palette[1]
   c.beginPath();c.moveTo(i*19-112,h);c.lineTo(i*19,h*.246);c.lineTo(i*19-3,h);c.fill()
  }
  c.fillStyle='#ffedb4'
  for(let i of [9,19,269,279])c.fillRect(0,i,w,2)
  c.fillStyle=palette[2];c.fillRect(0,13,w,4);c.fillRect(0,h-16,w,4)
  c.textAlign='center'
  for(let x of [193,577]){
   const pea=(u,v,r)=>{
    let grad=c.createRadialGradient(u-r*.33,v-r*.53,.218*r,u,v,r)
    grad.addColorStop(0,'#e1f972');grad.addColorStop(.59,'#85bf3f');grad.addColorStop(1,'#3d732b')
    c.fillStyle=grad;c.beginPath();c.ellipse(u,v,r,r*.973,rand()*3,0,TAU);c.fill()
    c.strokeStyle='#c1e457';c.lineWidth=2;c.stroke()
   }
   for(let j=0;j<21;j++)pea(x-92+rand()*185,164+rand()*70,9+rand()*20)
   c.fillStyle='#336e38';c.beginPath();c.ellipse(x,207,129,31,-.224,0,TAU);c.fill()
   for(let j=-2;j<=2;j++)pea(x+43*j,208-j*10,19)
   c.fillStyle='#f8eab9'
   c.font='700 18px Georgia';c.fillText('✦  Б А Л Т И К А  ✦',x,48)
   c.font='italic 22px Georgia';c.fillText(['Сахарный','Дачный','Нежный'][k],x,75)
   c.fillStyle=palette[2]
   c.font='900 57px Georgia';c.fillText('ГОРОШЕК',x,129)
   c.fillStyle='#fff4c9'
   c.font='700 13px Arial';c.fillText('З Е Л Ё Н Ы Й     •     400 г',x,149)
  }
  c.globalAlpha=.084
  for(let j=0;j<7612;j++){
   c.fillStyle=rand()>.42?'#0c1612':'#ffeba0'
   c.fillRect(rand()*w,rand()*h,rand()*3,rand()*1.97)
  }
 }))
 return mat(0xffefd7,.615,0,{map})
}
function can(g,i){
 const aluminium=metal(0xe4ddca,.303,.728),rim=metal(0xfde5ab,.335,.651)
 cyl(g,0,0,0,.077,.198,aluminium,28)
 cyl(g,0,0,0,.078,.164,printed(i),36,.078,true)
 for(let s of [-1,1]){
  const y=s*.099
  for(const [d,r] of [[.075,.0038],[.065,.0019],[.051,.001],[.043,.001],[.029,.001]]){
   ring(g,0,y,0,d,r,rim,28).rotation.x=.5*PI
  }
  for(const a of [.087,.093])ring(g,0,a*s,0,.077,.0016,aluminium,22).rotation.x=PI*.5
 }
 const tab=group(g,0,.101,.012)
 tab.rotation.y=.264
 ring(tab,0,0,.008,.012,.00276,rim,16).rotation.x=PI*.5
 box(tab,0,0,-.013,.018,.002,.024,rim,.001,1)
 cyl(tab,0,.002,-.018,.004,.002,aluminium,10)
}
const ballTint=[['#cd482a','#f7a640'],['#169d9f','#133f56'],['#426278','#ec7156']]
function ball(g,i){
 const map=tex('playball'+i,()=>canvasTex(512,256,(c,w,h)=>{
  const [a,b]=ballTint[i]
  c.fillStyle='#f8deb4';c.fillRect(0,0,w,h)
  for(let j=0;j<8;j++){
   const off=j*64;c.fillStyle=j%2?a:b;c.fillRect(off+2,0,60,h)
   c.fillStyle='#fff7da';c.beginPath()
   for(let n=0;n<10;n++){
    const v=n*PI/5-PI*.5,r=n%2?7.46:16.5
    c.lineTo(off+32+cos(v)*r*1.516,128+sin(v)*r)
   }
   c.fill()
  }
  const rand=rng(1826)
  c.globalAlpha=.142
  for(let j=0;j<9641;j++){
   c.fillStyle=rand()>.42?'#310804':'#fff4c5'
   c.fillRect(rand()*w,rand()*h,rand()*1.67,1)
  }
 }))
 const o=group(g);o.rotation.x=.446+i*.714
 oval(o,0,0,0,.096,.096,.096,mat(0xffffff,.547,0,{map,bumpMap:grain('speckle'),bumpScale:.0015}),27)
 for(const d of [-1,1]){
  cyl(o,0,.0948*d,0,.018,.003,0xecc890,15)
  cyl(o,0,.096*d,0,.009,.002,0xb44936,11)
 }
}
function tile(g,j){
 const first=j===0,last=j===tiles.length-1,red=first||last
 const base=red?0xd94736:[0x1b7261,0x195066,0x842f43][Math.floor(j/10)]
 const face=red?0xffde81:0xffe6bc
 const ink=red?0x52242c:base
 box(g,0,0,0,.13,.228,.031,base,.005,2)
 box(g,0,0,0,.126,.223,.032,face,.004,2)
 function spots(x,y,r,z){cyl(g,x,y,z,r,.0015,ink,9).rotation.x=PI*.5}
 for(const s of [-1,1]){
  const z=s*.016
  if(red)for(let k=0;k<8;k++){
   let a=k*PI/4
   box(g,.021*cos(a),.058+.021*sin(a),z,.042,.011,.002,base,.001).rotation.z=a
  }
  box(g,0,0,z,.091,.004,.00172,ink)
  for(const d of [-1,1]){
   const n=(j+(d<0?2:5))%7
   if((d===1&&red)||n===0)continue
   const y=d*.054
   if(n%2)spots(0,y,.009,z)
   for(const a of [-1,1]){
    if(n>=2)spots(a*.028,y+a*.028,.009,z)
    if(n>=4)spots(-a*.028,y+a*.028,.009,z)
    if(n===6)spots(a*.028,y,.009,z)
   }
  }
 }
 for(const s of [-1,1])box(g,0,s*.105,0,.125,.015,.033,base,.002)
}
function duck(g,i){
 const rubber=mat([0xffc33e,0xffdc5a,0xffb835][i],.365,.037)
 const flipper=mat(0xff972d,.409,.071),bill=mat(0xf0681d,.36,.073)
 const white=mat(0xfffcde,.358),eye=mat(0x1c1513,.231)
 oval(g,0,-.027,0,.079,.062,.105,rubber,28)
 oval(g,0,.039,-.049,.06,.062,.062,rubber,26)
 oval(g,0,.011,.077,.041,.039,.045,rubber,18).rotation.x=-.324
 oval(g,0,.008,.105,.032,.027,.039,rubber,16).rotation.x=-1.172
 oval(g,0,.027,-.105,.036,.014,.028,bill,16)
 oval(g,0,.019,-.108,.031,.009,.021,bill,15)
 for(const s of [-1,1]){
  oval(g,s*.069,-.021,.001,.012,.037,.053,flipper,18).rotation.x=-.281
  oval(g,s*.038,.051,-.091,.0115,.015,.0115,white,16)
  oval(g,s*.041,.053,-.097,.009,.011,.009,eye,14)
  oval(g,s*.043,.059,-.103,.003,.003,.003,white,9)
  oval(g,s*.047,.029,-.081,.011,.005,.006,0xfc8d53,12).rotation.y=-s*.653
  for(let j=0;j<3;j++)oval(g,s*.079,-.014-j*.009,.019+j*.009,.006,.004,.028,rubber,9).rotation.x=-.332
 }
 const band=mat([0x216d98,0xdc5047,0x269866][i],.621)
 cyl(g,0,.091,-.046,.043,.018,band,24,.036)
 cyl(g,0,.086,-.073,.051,.003,band,21,.038).scale.z*=.807
 oval(g,0,.102,-.043,.007,.006,.007,white,9)
}
function nut(g){
 const skin=mat(0xbd7f43,.79,.02,{map:grain('matte')})
 for(const s of [-1,1])oval(g,s*.012,0,0,.028,.041,.05,skin,18)
 for(let i=0;i<10;i++){
  const a=i/10*TAU
  pipe(g,Array.from({length:8},(_,j)=>{
   const t=j/7*PI,r=.04*sin(t)
   return [sin(a+.108*sin(j*.8))*r,cos(a)*r,-.048*cos(t)]
  }),i%5?.0018:.003,0x81542d,8,4)
 }
}
function paper(g){
 const map=tex('notebookToy',()=>canvasTex(256,256,(c,w,h)=>{
  c.fillStyle='#f3f0e2';c.fillRect(0,0,w,h)
  c.fillStyle='#91b3cfa3'
  for(let i=4;i<w;i+=14){c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
  c.fillStyle='#dc8772';c.fillRect(61,0,2,h)
  c.fillStyle='#214d7d';c.font='italic 30px Georgia';c.fillText('На волю!',76,183)
 }))
 for(const s of [-1,1]){
  const paper=mat(0xfffdf3,.897,0,{side:T.DoubleSide,map})
  const fold=(l,r)=>mesh(g,grid(1,1,(u,v)=>[s*(l[0]+(r[0]-l[0])*u)*v,-.013+(l[1]+(r[1]-l[1])*u)*v,-.157+v*(.272+(l[2]+(r[2]-l[2])*u))]),paper)
  fold([.001,-.017,.026],[.014,.026,.008]);fold([.014,.026,.008],[.129,.043,-.004])
  rod(g,[0,-.011,-.157],[s*.013,.013,.124],.0014,0xe4dec6,5)
  rod(g,[s*.101,.023,.084],[s*.118,.028,.113],.0035,0xd9513c,5)
 }
}
const build={tin:can,ball,duck,tile,walnut:nut,plane:paper}
export function toyMesh(w,p){
 const g=group(w.live,...p.p)
 g.rotation.y=p.a
 build[p.kind](g,p.style)
 pack(g)
 return g
}

export function toyProps(w){
 const board=group(w.sections?.main||w.live)
 const maple=textured('herringbone_parquet',0xa97749,.56,.27)
 const sea=mat(0x225b54,.683),ochre=mat(0xffc653,.775),ivory=mat(0xffecc8,.717)
 box(board,tinX,.005,tinZ,.542,.01,.867,maple,.004,1)
 for(const x of [tinX-.259,tinX+.259])box(board,x,.007,tinZ,.021,.011,.842,sea,.001)
 for(const z of [tinZ-.416,tinZ+.416])box(board,tinX,.007,z,.491,.011,.021,sea,.001)
 for(let j=0;j<3;j++){
  const z=tinZ+(j-1)*.191
  ring(board,tinX,.01,z,.079,.003,0xe8c890,21).rotation.x=.5*PI
 }
 box(board,lineX,.003,tinZ,.072,.002,1.296,ochre)
 for(let j=-5;j<=5;j++)box(board,lineX,.0043,tinZ+j*.11,.083,.0012,.038,sea).rotation.y=-.47
 const carpet=group(w.sections?.bed||w.live)
 const pads=tiles.map(t=>{
  const p=group(carpet,t.slot[0],.003,t.slot[2])
  p.rotation.y=t.face
  const gap=t.missing
  if(gap){
   const tip=flat(0xffca4e)
   for(let j=-2;j<3;j++)for(const r of [-1,1])box(p,.033*j,0,r*.028,.021,.003,.008,tip)
   for(const a of [-1,1])box(p,.08*a,0,0,.008,.003,.064,tip)
   box(p,0,-.001,0,.143,.003,.044,sea)
  }else box(p,0,0,0,.106,.002,.024,0x966546)
  return p
 })
 const bath=group(w.sections?.bath||w.live,bin[0],0,bin[2])
 const canvas=mat(0x43917a,.814,0,{map:grain('silk'),side:T.DoubleSide})
 const cream=mat(0xfaf0cc,.723,0,{map:grain('speckle')})
 const height=bin[1]
 cyl(bath,0,.019,0,.372,.03,sea,36)
 cyl(bath,0,.507*height,0,.366,height*.91,canvas,38,.382,true)
 for(let i=0;i<32;i++){
  const a=i/32*TAU
  if(i%4===0)rod(bath,[.366*sin(a),.041,.366*cos(a)],[.382*sin(a),height-.039,.382*cos(a)],.006,sea,6)
  if(i%2===0)for(let k=0;k<8;k++){
   const radius=.372+k*.0015
   box(bath,sin(a)*radius,.083+k*.054,cos(a)*radius,.003,.018,.006,cream).rotation.y=a
  }
 }
 for(const v of [.038,.061,height-.065,height-.028,height])ring(bath,0,v,0,v>.1?.383:.367,v===height?.024:.013,v===height?ochre:cream,36).rotation.x=.5*PI
 for(const s of [-1,1]){
  const p=group(bath,0,.335,s*.38)
  pipe(p,[[-.128,.014,0],[-.123,-.047,.048*s],[.004,-.091,.066*s],[.124,-.047,.048*s],[.128,.014,0]],.016,cream,19,7)
  for(const a of [-1,1])oval(p,.128*a,.014,0,.024,.024,.018,ochre,13)
 }
 const stamp=tex('basketLabel',()=>canvasTex(370,228,(c,w,h)=>{
  c.fillStyle='#ffedcd';c.fillRect(0,0,w,h)
  c.strokeStyle='#16483f';c.lineWidth=7;c.strokeRect(12,12,w-24,h-24)
  c.fillStyle='#18493d';c.font='bold 34px Georgia';c.textAlign='center'
  c.fillText('ПРАЧЕЧНАЯ',185,65);c.font='italic 49px Georgia';c.fillText('Три утёнка',185,126)
  c.font='bold 24px Georgia';c.fillText('1    •    2    •    3',185,184)
 }))
 mesh(bath,grid(23,1,(u,v)=>[.381*cos((.5-u)*1.17),.132+.262*v,.381*sin((.5-u)*1.17)]),mat(0xffffff,.72,0,{map:stamp,side:T.DoubleSide}))
 ao(bath,0,0,0,1.31,1.31,.74)
 const lights=[]
 for(let i=-1;i<2;i++){
  const p=group(bath,.393*cos(i*.28),.389,.393*sin(i*.28)),gem=mat(0x133d36,.252,.2)
  oval(p,0,0,0,.017,.024,.024,gem,15).userData.dynamic=true;lights.push(gem)
 }
 pack(board)
 const change=ducks=>lights.forEach((g,i)=>{g.emissive.setHex(ducks&(1<<i)?0x72ffd2:0);g.color.setHex(ducks&(1<<i)?0x76ffc8:0x133d36)})
 // We keep the three lights separate so the room can receive a new result.
 const bell=group(carpet,11.462,.003,-2.824)
 const gold=metal(0xe4b461,.266,.692)
 cyl(bell,0,.028,0,.126,.041,sea,26)
 lathe(bell,0,.046,0,[[.114,0],[.114,.012],[.107,.018],[.084,.059],[.062,.081],[.033,.092],[0,.098]],gold,24)
 cyl(bell,0,.161,0,.012,.057,gold,14)
 cyl(bell,0,.191,0,.041,.018,0xa5382e,20)
 ring(bell,0,.049,0,.112,.008,ivory,26).rotation.x=.5*PI
 pack(bell)
 pack(bath)
 // Missing positions stay visible until the corresponding marked tiles fit.
 return (state,list)=>{
  change(state.ducks)
  for(const i of missing)pads[i].visible=!list[tiles[i].i].placed
 }
}
