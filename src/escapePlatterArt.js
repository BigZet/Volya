import * as T from 'three'
import {PI,TAU,V,mesh,mat,flat,box,plane,ring,group,rod,pipe,cyl,oval,tex,canvasTex,ao,pack,dispose,rng,lathe,glow,textured} from './geo'
import {launchX,potX,rails,mouth,foodSize,tint} from './escapePlatterRules.js'

const {sin,cos}=Math
const front=(o)=>{o.rotation.x=PI*.5;return o}
function disk(g,x,y,z,r,h,m,n=64,top=r){return front(cyl(g,x,y,z,r,h,m,n,top))}
function paper(g,x,y,z,r,map,rough=.54){
 return mesh(g,new T.CircleGeometry(r,84),mat(0xffffff,rough,.08,{map}),x,y,z)
}
export function shade(g,x,y,z,w,h,n=.54){
 const o=ao(g,x,y,z,w,h,n)
 o.position.y=y;o.rotation.set(0,0,0)
 return o
}
function noise(c,w,h){
 const rand=rng(1098)
 c.save()
 for(let i=0;i<48000;i++){
  c.globalAlpha=rand()*.15;c.fillStyle=rand()>.56?'#100d08':'#fcf1cf'
  c.fillRect(rand()*w,rand()*h,.5+rand()*3,rand()*1.9)
 }
 for(let i=0;i<333;i++){
  const x=rand()*w,y=rand()*h,len=rand()**3*74,angle=rand()*TAU
  c.globalAlpha=rand()*.6;c.strokeStyle=rand()>.68?'#feda9d':'#10151c'
  c.lineWidth=rand()*1.3+.32;c.beginPath();c.moveTo(x,y);c.lineTo(x+len*cos(angle),y+len*sin(angle));c.stroke()
 }
 c.restore()
}
function baize(){
 return tex('kit-baize',()=>canvasTex(1792,800,(c,w,h)=>{
  const bg=c.createLinearGradient(0,0,w*.23,h)
  bg.addColorStop(0,'#1d4150');bg.addColorStop(.43,'#1b4c5c');bg.addColorStop(1,'#122f43')
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.save();c.translate(248,h*.5)
  for(let i=0;i<35;i++){
   c.rotate(TAU/35);c.beginPath();c.moveTo(0,0);c.lineTo(1800,-64);c.lineTo(1800,62);c.closePath()
   c.fillStyle='#70d4bd10';c.fill()
  }
  c.restore()
  const ink='#d5bf88'
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(23,24,w-46,h-48)
  c.lineWidth=1.5;c.strokeRect(37,36,w-74,h-72)
  c.beginPath();c.arc(248,h*.5,192,0,TAU);c.stroke()
  c.lineWidth=9;c.beginPath();c.arc(248,h*.5,207,0,TAU);c.stroke()
  c.save();c.translate(w/2,h/2)
  c.globalAlpha=.31;c.beginPath();c.arc(0,0,227,0,TAU);c.stroke()
  c.lineWidth=2;c.beginPath();c.arc(0,0,244,0,TAU);c.stroke()
  c.rotate(-.12);c.fillStyle=ink;c.textAlign='center';c.font='bold italic 35px Arial';c.fillText('СЕГОДНЯ НА',0,-88)
  c.font='900 italic 135px Arial';c.fillText('ОБЕД',-4,40)
  c.lineWidth=8;c.beginPath();c.moveTo(-203,70);c.lineTo(191,70);c.stroke()
  c.font='bold 30px Consolas';c.fillText('№ 17   •   33⅓',0,134);c.restore()
  c.fillStyle=ink;c.globalAlpha=.58
  for(let side of [-1,1])for(let i=0;i<39;i++){
   let x=450+i*25.7,y=side<0?47:h-47
   c.fillRect(x,y,i%5===0?3.5:2.4,(i%5===0?19:10)*-side)
  }
  for(let row of [.23,.5,.77]){
   let y=h*row
   for(let x of [521,562,603,1235,1276,1317]){
    c.beginPath();c.moveTo(x-9,y-22);c.lineTo(x+12,y);c.lineTo(x-9,y+22);c.lineWidth=6;c.stroke()
   }
  }
  c.globalAlpha=1
  for(let i=0;i<18;i++){
   const x=w-168,y=i*42+45
   c.fillStyle=i%2===0?'#9bcabe':'#244f5a';c.fillRect(x,y,24,42)
   c.fillStyle=i%2!==0?'#9bcabe':'#244f5a';c.fillRect(x+24,y,24,42)
  }
  noise(c,w,h)
 }))
}
function label(){
 return tex('kit-label',()=>canvasTex(512,512,(c,w,h)=>{
  c.fillStyle='#ab3222';c.fillRect(0,0,w,h)
  c.strokeStyle=c.fillStyle='#ebd18c';c.lineWidth=4
  for(let r of [242,232,110,102]){c.beginPath();c.arc(256,256,r,0,TAU);c.stroke()}
  c.textAlign='center';c.font='bold 54px Georgia';c.fillText('КЛЮВ',256,133)
  c.font='bold 35px Arial';c.fillText('ЗАВТРАК № 17',256,408)
  c.font='36px Consolas';c.fillText('А',82,268);c.fillText('33',430,268)
  noise(c,w,h)
 }))
}
function surface(g,m){
 const base=group(g)
 box(base,0,0,-.37,18,12,.37,textured('wood_table_001',0xb39677,.75,.42),.11)
 box(base,0,0,-.105,9.45,4.58,.27,m.oak,.114)
 box(base,0,0,.024,9.08,4.15,.068,m.iron,.06)
 plane(base,0,0,.06,8.96,4,mat(0xffffff,.45,.13,{map:baize()}))
 for(let side of [-1,1]){
  box(base,0,2.079*side,.086,9.32,.196,.239,m.red,.078)
  box(base,0,2.079*side,.2,9.26,.049,.013,m.gold,.008)
  box(base,0,1.976*side,.109,8.95,.027,.053,m.chrome,.011)
  box(base,4.56*side,0,.084,.209,4.31,.237,m.red,.071)
  box(base,4.56*side,0,.2,.046,4.25,.013,m.gold,.007)
  for(let k=0;k<16;k++){
   const x=-4.305+k*.574
   disk(base,x,side*2.079,.208,.035,.021,m.dark,14)
   disk(base,x,side*2.079,.224,.025,.015,m.glass,18,.019)
  }
  for(let k=0;k<2;k++){
   const x=side*4.513,y=k?2.047:-2.047
   disk(base,x,y,.204,.115,.049,m.gold,19,.106)
   disk(base,x,y,.234,.036,.014,m.iron,6)
  }
 }
 rod(base,[3.82,-1.964,.156],[3.82,1.964,.156],.053,m.chrome,23)
 box(base,3.82,0,.079,.175,3.94,.032,m.dark,.011)
 for(let k=0;k<35;k++)box(base,3.999,-1.82+.106*k,.07,k%5===0?.149:.075,.013,.007,m.gold)
 for(let y of [-1.31,1.31]){
  box(base,-3.19,y,.104,1.35,.196,.064,m.dark,.031)
  for(let k=0;k<13;k++){
   box(base,-3.731+k*.091,y,.148,.065,.139,.046,k>10?m.red:k>8?m.gold:m.turquoise,.019)
  }
 }
 pack(base)
}
function phono(g,m){
 const root=group(g,launchX,0,0),vinyl=group(root),needle=group(root)
 shade(root,0,-.043,.063,2.47,2.27,.82)
 disk(root,0,0,.119,.901,.105,m.iron,88,.861)
 disk(root,0,0,.165,.861,.094,m.chrome,88,.849)
 disk(vinyl,0,0,.222,.833,.04,m.plastic,104)
 for(let k=0;k<32;k++)ring(vinyl,0,0,.242,.347+k*.014,.0026,k%5?m.dark:m.hard,84)
 paper(vinyl,0,0,.247,.321,label())
 disk(needle,0,0,.262,.052,.067,m.gold,24,.038)
 const support=group(needle,.42,0,.298)
 box(support,0,0,0,.884,.096,.047,m.iron,.012)
 box(support,0,0,.029,.813,.042,.016,m.chrome,.008)
 disk(support,-.42,0,.022,.084,.057,m.gold,36,.068)
 disk(support,-.42,0,.054,.044,.032,m.red,26)
 box(support,.294,0,.071,.192,.222,.104,m.gold,.04)
 box(support,.317,0,.119,.112,.119,.034,m.red,.009)
 for(let y of [-1,1])box(support,.385,y*.127,.049,.239,.036,.079,m.chrome,.012)
 pack(needle);pack(vinyl)
 return {needle,vinyl}
}
function kettle(g,m){
 const root=group(g,potX,0,.075),pot=group(root)
 shade(root,.015,-.057,0,1.49,1.32,.75)
 box(pot,.413,0,.066,.168,.31,.179,m.iron,.042)
 box(pot,.409,0,.074,.256,.187,.181,m.gold,.038)
 const profile=[[0,0],[.237,0],[.309,.021],[.363,.07],[.423,.164],[.453,.254],[.457,.344],[.451,.433],[.434,.443],[.411,.421],[.411,.281],[.384,.179],[.346,.119],[0,.116]]
 front(lathe(pot,0,0,.048,profile,m.copper,74))
 ring(pot,0,0,.478,.439,.024,m.gold,62)
 ring(pot,0,0,.149,.393,.015,m.iron,62)
 disk(pot,0,0,.274,.412,.023,m.soup,56)
 ring(pot,0,0,.288,.376,.013,m.copper,53)
 for(let side of [-1,1]){
  pipe(pot,[[side*.41,-.149,.36],[side*.554,-.148,.36],[side*.591,-.094,.36],[side*.591,.094,.36],[side*.554,.14,.36],[side*.41,.14,.36]],.027,m.chrome,27,8)
  box(pot,side*.595,0,.359,.076,.235,.091,m.hard,.024)
  for(let y of [-.128,.128])disk(pot,side*.387,y,.418,.026,.023,m.chrome,12)
 }
 pack(pot)
 return {root,pot}
}


function tomato(g,m){
 const red=mat(0xea2c1a,.29,.07),green=mat(0x668833,.61)
 const shell=oval(g,0,0,0,.16,.156,.122,red,24)
 for(let i=0;i<6;i++){
  const a=TAU*i/6
  oval(g,.066*cos(a),.066*sin(a),.003,.097,.091,.112,red,18)
  oval(g,.052*cos(a),.052*sin(a),.117,.056,.016,.016,green,11).rotation.z=a
 }
 rod(g,[0,0,.119],[.025,-.016,.16],.016,green,9,.011)
}
function cucumber(g,m){
 const flesh=mat(0xbbcf72,.43),green=mat(0x428037,.39)
 disk(g,0,0,0,.161,.083,green,32)
 disk(g,0,0,.043,.138,.009,flesh,38)
 for(let i=0;i<13;i++){
  const q=TAU*i/13
  rod(g,[.159*cos(q),.159*sin(q),-.033],[.159*cos(q),.159*sin(q),.033],.006,0x678e36,7)
 }
 for(let i=0;i<3;i++){
  const q=TAU*i/3
  oval(g,.062*cos(q),.062*sin(q),.048,.059,.047,.0065,0x98b649,12).rotation.z=q
  for(let k=-1;k<=1;k++){
   const u=q+k*.29
   oval(g,.079*cos(u),.079*sin(u),.053,.024,.01,.004,0xf7f2ad,9).rotation.z=u
  }
 }
}
function cheese(g,m){
 const wedge=new T.Shape()
 wedge.moveTo(-.149,-.116);wedge.lineTo(.169,-.081);wedge.absarc(0,-.1,.169,.12,1.79,false);wedge.closePath()
 const body=mesh(g,new T.ExtrudeGeometry(wedge,{depth:.105,bevelEnabled:true,bevelThickness:.013,bevelSize:.011,bevelSegments:2}),mat(0xffbd25,.43),0,.026,-.052)
 for(let [x,y,r]of [[-.072,-.042,.023],[.058,.012,.034],[.121,-.031,.013],[-.012,.061,.02]]){
  disk(g,x,y,.0665,r,.002,0xd78716,17)
  ring(g,x,y,.068,r,.0032,0xffec82,18)
 }
 g.rotation.z=.74
}
function ingredient(g,m,i){
 const root=group(g)
 ;[tomato,cucumber,cheese][i](root,m)
 pack(root)
 return root
}
function bumper(g,m){
 const obj=group(g),fruit=group(obj)
 disk(fruit,0,0,.078,.314,.105,m.hard,46)
 disk(fruit,0,0,.141,.33,.061,m.chrome,48,.307)
 ring(fruit,0,0,.189,.289,.034,m.gold,42)
 oval(fruit,0,0,.193,.28,.28,.231,mat(0x64741f,.28),23)
 ring(fruit,0,0,.392,.114,.021,0x58611b,26)
 disk(fruit,0,0,.413,.11,.021,m.red,28,.106)
 box(fruit,.011,-.009,.43,.13,.074,.026,mat(0xdc3a17,.29),.029)
 shade(obj,.022,-.03,.064,.968,.921,.78)
 pack(fruit)
 return obj
}
function sweets(){
 return {
  iron:mat(0x504944,.46,.81),
  plastic:mat(0x111119,.36,.22),hard:mat(0x22252a,.29,.36),dark:mat(0x080c17,.33,.15),
  red:mat(0xb52415,.37,.33),chrome:mat(0xcdd9d7,.24,.87),gold:mat(0xe4ba72,.34,.76),
  copper:mat(0xcb6632,.33,.77),soup:mat(0x71301c,.4,.16),oak:mat(0x602e14,.47),
  turquoise:mat(0x84bdbe,.33,.21),glass:flat(0xffdc91)
 }
}
function steam(g){
 const puffs=[]
 const t=tex('k-soup',()=>canvasTex(56,56,c=>{
  const a=c.createRadialGradient(27,28,0,26,28,26)
  a.addColorStop(0,'#fff9dfcc');a.addColorStop(.36,'#fff9df61');a.addColorStop(1,'#fff9df00')
  c.fillStyle=a;c.fillRect(0,0,56,56)
 }))
 for(let i=0;i<8;i++){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}))
  g.add(sprite);puffs.push(sprite)
 }
 return t=>{
  for(let i=0;i<puffs.length;i++){
   const a=(i/puffs.length+t*.71)%1,p=puffs[i]
   p.material.opacity=.42*(1-a)
   p.position.set(.221*sin(i*1.68+a*2.41),.1*cos(i*4.36)+a*.09,.36+a*.58)
   p.scale.setScalar(.18+.37*a)
  }
 }
}
export function kitchenTable(scene){
 const m=sweets()
 surface(scene,m)
 const ph=phono(scene,m),pot=kettle(scene,m)
 const heat=steam(pot.root)
 const posts=[0,1,2].map(()=>bumper(scene,m))
 const fruit=[0,1,2].map(i=>ingredient(scene,m,i))
 const shadow=shade(scene,0,0,.064,.58,.49,.79)
 const dots=Array.from({length:32},(_,i)=>oval(scene,0,0,.134,i%4?.026:.047,i%4?.026:.047,.018,m.glass,7))
 const bits=[]
 for(let i=0;i<6;i++){
  const holder=group(pot.pot)
  const q=TAU*i/6
  holder.position.set(.22*cos(q),.225*sin(q),.337+.021*(i%2))
  holder.scale.setScalar(.66)
  for(let card of fruit){
   const piece=card.clone()
   piece.rotation.z+=q
   holder.add(piece)
  }
  bits.push(holder)
 }
 return {...ph,...pot,posts,fruit,shadow,dots,heat,bits}
}
