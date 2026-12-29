import * as T from 'three'
import {PI,TAU,V,C,group,mesh,mat,grid,stitch,canvasTex,tex,rng,pack} from './geo'
import {Panorama,coords} from './nevaMesh'
import {artist} from './avenue'
import {cafe,tray,glazes,rests,clip} from './nevaGullRules'

const {sin,cos,atan2,max,min,abs}=Math
const center=cafe[0],floor=cafe[1],front=-74.195,back=-68.021
const rust=0x9f4335,brick=0xb75435,mint=0xa9d6c7,white=0xffecd0,brass=0xb37d43,black=0x251d1a
const dark=0x15353a,green=0x27635b,fir=0x6a4833,boards=0xc49b67
const berry=[0xffbb33,0xea5865,0xa9a8ff]
function stoneware(){
 const map=tex('gull-bakery',()=>canvasTex(1536,768,(c,W,H)=>{
  const random=rng(1827)
  const cream='#ffecc5',teal='#164346',red='#aa3c27'
  c.fillStyle=teal;c.fillRect(0,0,W,H)
  const round=(x,y,r,ink)=>{
   c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  c.strokeStyle=cream;c.lineWidth=5;c.strokeRect(9,8,1518,244)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=cream;c.font='italic 900 190px Georgia, serif';c.fillText('Пышечная',769,113,1027)
  c.font='700 36px Arial';c.fillText('Н А    В О Д Е',763,224)
  for(const x of [148,1388]){
   round(x,128,98,red);round(x,128,84,cream);round(x,128,36,red)
   for(let j=0;j<68;j++){
    const a=TAU*random(),r=42+36*random()
    round(x+cos(a)*r,128+sin(a)*r,.7+random()*3.43,random()>.5?'#baa04e':'#f9f7e7')
   }
  }
  for(let i=0;i<3;i++){
   const x=i*512
   c.fillStyle=teal;c.fillRect(x,256,512,256)
   c.strokeStyle=glazes[i][1];c.lineWidth=8;c.strokeRect(x+12,268,488,232)
   round(x+108,387,74,glazes[i][1])
   c.fillStyle=teal;c.font='bold 92px Georgia';c.fillText(i+1,x+108,381)
   c.fillStyle=cream;c.font='bold 60px Georgia';c.fillText(glazes[i][0],x+342,352,281)
   c.font='700 41px Arial';c.fillText('ПЫШКА',x+339,434)
  }
  c.fillStyle='#ffedcd';c.fillRect(0,512,1536,256)
  for(let i=0;i<12;i++){
   c.fillStyle=i%2?red:teal
   c.fillRect(i*128,512,55,14);c.fillRect(i*128,751,55,14)
  }
  c.fillStyle=teal;c.font='bold 68px Georgia';c.fillText('Заказы в воздухе',768,586,1340)
  c.fillStyle=red;c.font='bold 51px Arial';c.fillText('1 · 2 · 3    ГЛАЗУРЬ         E    БРОСОК         F    СВИСТ',768,689,1428)
  for(let j=0;j<10687;j++){
   c.fillStyle=j%3?'#74452f20':'#f6dcb637'
   c.fillRect(random()*W,random()*H,1+random()*5,1+random()*2)
  }
 }))
 return mat(0xfff0cc,.587,.136,{map,emissive:0xffe6c6,emissiveMap:map,emissiveIntensity:.224})
}
function dough(kind){
 const dessert=group(null),random=rng(3935+kind)
 const hue=C(glazes[kind][2])
 const crust=[C(0xe8a04f),C(0x9e4e1f)]
 const finish=mat(0xffffff,.547,.045,{vertexColors:true})
 const n=39,k=22
 const sample=(u,v)=>{
  const a=u*TAU,b=v*TAU,fat=1+sin(a*8+.843)*.078+sin(a*13)*.022
  const spread=fat*(.0267+.0026*sin(a*7+b*2))
  const radius=.0446+.0013*cos(a*8)+cos(b)*spread
  const y=sin(b)*spread+.0036*sin(a*5)
  const h=clip((y+.0031+.002*sin(a*12)+.008*cos(a*4))/.005)
  const crustColor=crust[0].clone().lerp(crust[1],clip(.179+sin(b*5)*.167+.33*abs(sin(b))))
  const tint=crustColor.lerp(hue,h).multiplyScalar(.937+.216*random())
  return {p:[cos(a)*radius,y,sin(a)*radius],c:tint}
 }
 const geom=grid(n,k,sample,true)
 stitch(geom,n,k)
 mesh(dessert,geom,finish)
 const p=new Panorama()
 for(let j=0;j<33;j++){
  const a=random(),v=.132+random()*.204
  const [x,y,z]=sample(a,v).p
  const r=random()*TAU
  p.pole([x-.003*cos(r),y+.00071,z-.003*sin(r)],[x+.003*cos(r),y+.001,z+.003*sin(r)],.00106,finish,[white,mint,0xffcf46,0xffedd7][j%4],5)
 }
 p.flush(dessert,{cast:false})
 dessert.traverse(o=>{if(o.isMesh)o.userData.dynamic=false})
 pack(dessert)
 const primary=()=>{let obj;dessert.traverse(o=>{if(o.isMesh)obj=o});return obj}
 return primary()
}
function counter(m,q,plates){
 for(let side of [-1,1]){
  const p=q.cloneAt(center+side*2.661,-70.649,PI)
  p.box(0,3.669,0,1.403,.921,.802,m.wood,green)
  p.box(0,4.117,0,1.527,.103,.872,m.stone,0xd3c0ac)
  for(let i=-1;i<=1;i++)p.box(.416*i,3.682,.393,.029,.776,.064,m.cast,brass)
 }
 q.box(center,3.674,-70.68,4.391,.919,.712,m.wood,rust)
 q.box(center,4.132,-70.68,4.544,.073,.789,m.wood,boards)
 q.box(center,4.181,-70.68,4.533,.026,.754,m.cast,brass)
 q.box(center,3.28,-70.681,4.437,.121,.759,m.cast,dark)
 const f=q.cloneAt(center,-71.047,PI)
 f.plane(0,3.739,.027,3.616,.592,plates,0xffffff,coords(0,0,1,1/3))
 const z=-70.732
 for(const x of [-2.814,-2.262]){
  const d=center+x
  q.pole([d,4.152,z],[d,4.716,z],.163,m.cast,0xc0ad8e,14,.195,true)
  q.pole([d,4.717,z],[d,4.83,z],.207,m.cast,dark,14,.071,true)
  q.pole([d,4.819,z],[d,4.891,z],.033,m.cast,brass,9,.044,true)
  q.box(d,4.462,z-.18,.192,.189,.044,m.trim,green)
  q.box(d,4.209,z-.199,.113,.053,.092,m.cast,black)
  q.pole([d,4.211,z-.24],[d,4.177,z-.268],.021,m.cast,brass,8)
 }
 for(let sign=0;sign<6;sign++){
  const x=center+2.227+(sign%3)*.286
  const z=-70.616-Math.floor(sign/3)*.222
  const n=3+sign%4
  for(let i=0;i<n;i++){
   const y=4.172+.049*i
   q.pole([x,y,z],[x,y+.089,z],.066,m.trim,i%2?white:mint,12,.088,true)
   q.pole([x,y+.088,z],[x,y+.1,z],.09,m.cast,brass,12,.091,true)
  }
 }
 const vat=q.cloneAt(center+.251,-70.694,PI)
 vat.box(0,4.217,0,.795,.065,.647,m.cast,black)
 vat.box(0,4.249,0,.757,.013,.606,m.cast,0x85482a)
 for(let sign of [-1,1]){
  vat.box(sign*.389,4.256,0,.022,.069,.661,m.cast,brass)
  vat.box(0,4.256,sign*.314,.77,.069,.023,m.cast,brass)
 }
 for(let j=0;j<4;j++)for(let k=0;k<2;k++){
  const x=(j-1.5)*.177,z=(k-.5)*.283
  const cu=a=>[x+cos(a)*.047,4.256+sin(2*a)*.003,z+sin(a)*.048]
  for(let i=0;i<11;i++){
   const a=(i/11)*TAU
   vat.pole(cu(a),cu(a+TAU/11),.023,m.trim,(j+k)%3?0xe4984e:0xf4bd62,6)
   vat.box(x+cos(a*3)*.074,4.26,z+sin(a*3)*.074,.009,.006,.007,m.trim,white)
  }
 }
 for(const s of [-1,1])for(let n=0;n<3;n++){
  const x=center+s*(.827+n*.291)
  q.pole([x,4.193,z],[x,4.47,z],.088,m.cast,brass,12,.091,true)
  q.pole([x,4.273,z],[x,4.406,z],.092,m.trim,glazes[n][2],12)
  q.pole([x,4.468,z],[x,4.556,z],.1,m.cast,white,12,.029,true)
 }
}
function bakery(w,q,m,font,lamp){
 const y=5.978,z=-69.453
 q.box(center,4.561,-68.243,6.998,2.822,.151,m.wood,green)
 const wall=q.cloneAt(center,-68.339,PI)
 wall.box(0,4.676,0,6.699,1.991,.112,m.wood,boards)
 wall.box(0,4.677,.063,6.244,1.784,.046,m.cast,black)
 for(let j=-5;j<=5;j++){
  const x=j*.546
  wall.box(x,4.671,.095,.517,1.718,.043,m.cast,j%3?0x395657:0x26494f)
  wall.pole([x,4.659,.163],[x+.103,4.782,.149],.016,m.cast,brass,6)
 }
 for(let h of [4.144,4.634,5.132]){
  wall.box(0,h,.251,5.977,.067,.384,m.wood,dark)
  for(let j=-10;j<=10;j++){
   const x=j*.244
   wall.pole([x,h+.044,.266],[x,h+.269,.266],.079,m.trim,j%3?0xb6854d:0x934626,9,.073,true)
   wall.pole([x,h+.091,.266],[x,h+.222,.266],.081,m.trim,white,9)
   const paint=[0xc27f39,0x923137,0x5e538f][(j+21+Math.floor(h*2))%3]
   wall.box(x,h+.153,.346,.042,.053,.027,m.trim,paint)
   wall.box(x,h+.098,.346,.071,.006,.013,m.trim,paint)
   wall.pole([x,h+.266,.266],[x,h+.313,.266],.084,m.cast,green,9,.086,true)
  }
 }
 for(const k of [-1,1]){
  const x=center+3.46*k
  q.box(x,4.493,z,.14,2.656,2.412,m.wood,brick)
  q.box(x,5.891,z,.182,.164,2.512,m.cast,dark)
  q.box(x,3.257,z,.187,.184,2.517,m.cast,dark)
  q.box(x,4.528,-70.631,.181,2.63,.18,m.wood,white)
  for(let i=0;i<12;i++)q.box(x,3.349+i*.204,-70.641,.192,.092,.183,m.trim,rust)
  w.hit(x,4.558,z,.194,2.793,2.586)
 }
 q.box(center,5.966,z-.178,7.318,.193,3.228,m.wood,green)
 q.box(center,6.07,z-.178,7.416,.032,3.324,m.cast,brass)
 w.hit(center,6.001,z-.178,7.319,.206,3.194)
 const sign=q.cloneAt(center,-69.464,PI)
 sign.box(0,6.509,0,5.468,.962,.186,m.cast,dark)
 for(const x of [-2.73,2.73])sign.box(x,6.519,.023,.087,1.017,.242,m.cast,brass)
 for(const a of [-1,1]){
  const p=sign.cloneAt(0,a*.109,a===1?0:PI)
  p.plane(0,6.497,0,5.387,.876,font,0xffffff,coords(0,2/3,1,1/3))
 }
 w.hit(center,6.504,-69.464,5.468,.96,.214)
 for(const k of [-1,1])w.perch([center+k*.52,6.998,-69.464],[center+k*2.627,6.998,-69.464],'Вывеска пышечной')
 const roof=q.cloneAt(center,-71.147,PI)
 for(let j=0;j<25;j++){
  const dx=(j-12)*.297,a=roof.point(dx-.149,5.964,-.211),b=roof.point(dx+.149,5.964,-.211)
  const c=roof.point(dx+.149,5.646,.733),d=roof.point(dx-.149,5.646,.733)
  const color=j%2?white:rust
  roof.quad(m.trim,color,a,d,c,b);roof.quad(m.trim,color,a,b,c,d)
  roof.box(dx,5.605,.736,.296,.092,.057,m.trim,color)
  const foot=x=>5.568-.108*Math.sqrt(max(0,1-((x-dx)/.149)**2))
  roof.shape(dx-.148,dx+.148,6,[.724,.764],()=>5.575,foot,m.trim,color)
 }
 w.hit(center,4.571,-69.665,6.914,2.783,2.638)
 counter(m,q,font)
 for(let k=-2;k<=2;k++){
  const x=center+k*1.479
  q.pole([x,5.917,-70.663],[x,5.476,-70.663],.017,m.cast,black,5)
  q.pole([x,5.51,-70.663],[x,5.369,-70.663],.06,m.cast,dark,12,.173,true)
  q.pole([x,5.367,-70.663],[x,5.273,-70.663],.082,lamp,white,9,.043,true)
 }
}
function pier(w,p,m,font){
 const width=12.547,z=(front+back)*.5
 const depth=back-front
 const q=p.cloneAt(center,z)
 q.box(0,2.784,0,width-.415,.627,depth-.272,m.wood,fir)
 q.box(0,3.013,0,width,.19,depth,m.wood,green)
 for(let n=0;n<53;n++){
  const x=(n-26)*width/53
  q.box(x,floor-.042,0,width/53-.007,.084,depth-.027,m.wood,[0xb48353,0xa76b41,0xa76f4a,0xc39364][n%4])
 }
 w.hit(center,2.846,z,width,.626,depth)
 const sign=p.cloneAt(center,front,PI)
 sign.box(0,2.057,0,width,.786,.179,m.wood,green)
 sign.plane(0,2.043,.099,4.417,.719,font,0xffffff,coords(0,2/3,1,1/3))
 for(let a of [-1,1]){
  const end=p.cloneAt(center+a*(width/2-.117),z,a*PI/2)
  end.pole([-depth/2,4.044,0],[depth/2,4.044,0],.024,m.cast,brass,6)
  end.pole([-depth/2,3.671,0],[depth/2,3.671,0],.016,m.cast,brass,6)
  for(let j=0;j<8;j++){
   const x=(j/7-.5)*depth
   end.pole([x,3.096,0],[x,4.063,0],.037,m.cast,dark,8)
   end.pole([x,3.973,0],[x,4.108,0],.049,m.cast,brass,8,.029,true)
  }
  w.perch(end.point(-depth*.497,4.065,0),end.point(depth*.497,4.065,0),'Перила пышечной')
 }
 for(let x of [-5.16,-3.11,-.77,1.21,3.266,5.243]){
  for(let d of [front+.171,back-.506]){
   p.pole([center+x,.03,d],[center+x,2.848,d],.153,m.wood,fir,9,.166,true)
   for(const h of [.448,1.811,2.44])p.pole([center+x,h,d],[center+x,h+.123,d],.177,m.cast,dark,9)
   w.hit(center+x,1.477,d,.327,2.661,.327)
  }
  p.pole([center+x,.498,front+.191],[center+x+1.266,2.667,front+.191],.054,m.wood,fir,6)
 }
 for(const [x,y,z]of rests.slice(0,2)){
  p.pole([x,.062,z],[x,y-.146,z],.138,m.wood,boards,12,.121,true)
  for(let j=0;j<8;j++)p.pole([x,3.553+j*.052,z],[x,3.603+j*.052,z],.151,m.trim,j%2?boards:0x956338,12)
  p.pole([x,y-.15,z],[x,y,z],.133,m.cast,dark,12,.178,true)
  w.hit(x,(y+floor)*.5,z,.256,y-floor,.256)
 }
}
function unit(w,p,m,font,kind,dessert){
 const [x,y,z]=tray(kind)
 const q=p.cloneAt(x,z)
 q.box(0,y-.041,0,1.242,.077,.614,m.cast,black)
 q.box(0,y-.01,0,1.216,.018,.583,m.cast,brass)
 q.box(0,y+.004,0,1.151,.011,.551,m.trim,berry[kind])
 q.floor(.266,y+.013,0,.555,.284,font,0xffffff,coords(kind/3,1/3,1/3,1/3))
 for(let j=0;j<2;j++)q.box(0,y+.019,(j-.5)*.507,1.143,.016,.024,m.cast,brass)
 const rack=new T.InstancedMesh(dessert.geometry,dessert.material,9)
 const transform=new T.Object3D()
 for(let j=0;j<9;j++){
  transform.position.set(x-.434+(j%3)*.162,y+.04,z+(Math.floor(j/3)-1)*.144)
  transform.rotation.y=j*.993+kind
  transform.updateMatrix()
  rack.setMatrixAt(j,transform.matrix)
 }
 rack.castShadow=rack.receiveShadow=true
 w.live.add(rack)
 w.hit(x,y-.038,z,1.242,.078,.602)
 return rack
}
function baker(w,m){
 const place=[center,3.169,-70.071],root=group(w.live)
 const person=artist(w,'cook',place,PI)
 const arm=new Panorama()
 arm.pole([0,.007,0],[0,.013,.359],.011,m.cast,brass,8)
 arm.pole([0,.004,-.091],[0,.005,.089],.021,m.wood,0x743c26,8,.018,true)
 const point=j=>[cos(j*TAU/18)*.137,.003,.484+sin(j*TAU/18)*.145]
 for(let j=0;j<18;j++)arm.pole(point(j),point(j+1),.01,m.cast,brass,6)
 for(let i=-3;i<=3;i++)for(let k of [-1,1]){
  const a=i*.037,v=Math.sqrt(max(0,.134**2-a*a))
  if(k===1)arm.pole([a,0,.484-v],[a,0,.484+v],.0023,m.cast,dark,4)
  else arm.pole([-v,0,.484+a],[v,0,.484+a],.0023,m.cast,dark,4)
 }
 const ladle=arm.flush(root,{cast:false})
 ladle.rotation.y=PI
 const wrist=V(),grip=V(-.014,-.007,-.048)
 function hands(left,right){
  root.worldToLocal(right.getWorldPosition(wrist))
  ladle.position.copy(wrist).add(grip)
 }
 function chef(t,p,d){
  if(d>45){root.visible=false;person.hide();return}
  root.visible=d<18
  const watch=clip((9-d)/5),peek=atan2(place[0]-p.x,max(.009,place[2]-p.z))
  const dip=.548+.404*sin(t*2.691),sweep=sin(t*1.741+.492)
  const hand=[-.216+sweep*.14,1.259+.088*dip,.427+.094*dip,.913]
  ladle.position.set(place[0]-hand[0],place[1]+hand[1],place[2]-hand[2])
  ladle.rotation.x=-.096-.248*dip
  ladle.rotation.y=PI+.198*sweep
  ladle.rotation.z=.094*sin(3.117*t)
  person(t,p,{yaw:clip(peek,-.774,.774)*watch+.171*sin(t*.891),pitch:-.299+.098*dip,knee:.073,
    lean:.167,turn:.189*sweep,left:[.264,1.048,.431,.757],right:hand,hands})
 }
 return chef
}
export function cafePier(w,m){
 const q=new Panorama()
 const lamp=mat(0xffe6b1,.421,.041,{emissive:0xffab59,emissiveIntensity:.357})
 const font=stoneware()
 pier(w,q,m,font);bakery(w,q,m,font,lamp)
 const pastries=glazes.map((_,i)=>dough(i))
 const trays=pastries.map((p,i)=>unit(w,q,m,font,i,p))
 q.flush(w.live,{name:'Пышечная на воде',w,distance:126})
 const actor=baker(w,m)
 const point=V(...cafe)
 w.tick((t,dt,s,p,now)=>{
  const d=point.distanceTo(p)
  for(const tray of trays)tray.visible=d<23
  lamp.emissiveIntensity=.348+1.634*(w.night||0)
  actor(t,p,d)
 })
 return pastries
}
