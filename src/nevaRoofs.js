import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,label,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,textured,V} from './geo'
import {circ,cloth,disk,metal,profile,tile} from './details'
import {botany,flowers,ficus,broadPlant} from './botany'
import {Panorama,coords} from './nevaMesh'
import {housePorch,roofFurniture} from './nevaPorch'
import {rail} from './nevaGround'
import {windowUV} from './nevaTextures'
import {dialMap,enamel,mounted} from './nevaSigns'

const linen=0xe7ddc6,lightTin=0x5c8174,blueTin=0x406768,steel=0x374345
const gold=0xb2925c,brick=0xb9432f

function blocks(w,q,m,x,y,z,width,height,depth,cladding,color){
 q.box(x,y,z,width,height,depth,cladding,color)
 w.hit(x,y,z,width,height,depth)
}
function skySeat(w,q,m,x,y,z){
 roofFurniture(w,m,x,y,z)
 w.hit(x,y+.209,z,1.618,.418,.54)
 w.hit(x,y+.686,z+.244,1.612,.519,.079)
}
function landing(w,m,q){
 const b=botany(),next=rng(9271)
 const p=w.chunk()
 const sill=13
 // The apartment staircase and the upper terrace share the same timber floor.
 blocks(w,q,m,-.07,12.344,23.386,7.416,1.208,7.227,m.limestone,0xd4d4c9)
 w.hit(-.07,12.972,23.386,7.487,.056,7.302)
 housePorch(w,m)
 for(const side of [-1,1]){
  const x=-.07+side*3.719
  const frame=q.cloneAt(x,22.584,PI*.5)
  rail(w,frame,m,0,sill,.003,5.446,1.038,'Ограда террасы',true)
 }
 rail(w,q,m,-2.517,sill,19.834,2.432,.976,'Ограда террасы',true)
 rail(w,q,m,2.393,sill,19.834,2.434,.976,'Ограда террасы',true)
 for(let i=0;i<7;i++){
  let z=19.596-i*.363,h=(7-i)*.1793
  blocks(w,q,m,-.062,11.74+h*.5,z,2.342,h,.363,m.stone,0xddd8cf)
 }
 for(let s of [-1,1]){
  const x=-.06+1.14*s
  q.pole([x,12.718,17.36],[x,13.917,19.862],.034,m.cast,steel,8)
  for(let j=0;j<3;j++){
   let a=j*.5
   q.pole([x,11.8+a*1.14,17.46+a*2.22],[x,12.78+a*1.089,17.46+a*2.22],.026,m.cast,steel,6)
  }
 }
 const hut=q.cloneAt(0,25.074,PI)
 blocks(w,q,m,0,14.592,26.374,7.355,3.184,2.626,m.masonry,0xd8b772)
 q.box(0,16.22,26.374,7.611,.142,3.138,m.trim,linen)
 q.box(0,16.348,26.374,7.791,.141,3.276,m.sheet,0x3d5354)
 w.hit(0,16.302,26.374,7.771,.248,3.221)
 for(let s of [-1,1]){
  let panel=hut.cloneAt(1.983*s)
  panel.plane(0,14.39,.032,2.762,2.374,m.glass,0xede5d6,windowUV(1,s>0?5:7))
  for(let n of [-1,1]){
   panel.box(n*1.412,14.39,.1,.092,2.542,.16,m.trim,linen,31)
   panel.box(0,14.39+n*1.217,.11,2.871,.093,.2,m.trim,linen,31)
  }
  panel.box(0,14.39,.094,.053,2.424,.14,m.trim,linen,31)
  panel.box(0,14.912,.092,2.776,.047,.138,m.trim,linen,31)
 }
 hut.box(0,14.288,.059,1.156,2.571,.109,m.trim,linen,31)
 hut.plane(0,14.589,.123,.968,1.691,m.glass,0xf4e7cd,windowUV(1,2))
 hut.box(-.447,14.174,.186,.138,.037,.083,m.cast,steel)
 hut.box(0,13.397,.121,.888,.449,.036,m.trim,0xcebda3)
 for(let s of [-1,1])hut.box(s*.571,14.244,.103,.085,2.476,.143,m.trim,0xf4ece2)
 mounted(hut,m,'17','',0,15.861,.218,.401,.294,'navy')
 for(let [x,z,h,r] of [[-2.87,20.894,.977,.194],[-2.637,21.473,.941,.141],[2.944,24.421,.838,.187]]){
  flowers(p,b,x,sill,z,h,next,x<0?0xbd4153:0xefc076,x<0?0x467b74:0x96533a)
  ao(p,x,sill+.004,z,.852,.841,.652)
  w.hit(x,sill+.172,z,r*2,.344,r*2)
 }
 skySeat(w,q,m,-2.248,sill,24.232)
 w.hit(-2.186,sill+.315,23.426,.644,.63,.635)
 ao(p,-2.298,sill+.001,23.821,2.46,1.727,.473)
 pack(p)
}
function dial(w,q,m){
 const x=-12.749,y=12.884,z=-3
 const p=w.chunk(x,y,z)
 p.rotation.y=PI*.5
 const clock=mesh(p,new T.CircleGeometry(1.601,64),mat(0xffffff,.539,.126,{map:dialMap(),emissiveMap:dialMap(),emissive:0xffc378,emissiveIntensity:.207}),0,0,.055)
 disk(p,0,0,.013,1.756,.083,m.antique,48)
 ring(p,0,0,.081,1.638,.077,m.brass,48)
 ring(p,0,0,.032,1.776,.042,m.iron,52)
 oval(p,0,0,.219,.121,.121,.098,m.antique,14)
 for(let a of [-1,1])for(let b of [-1,1]){
  disk(p,1.392*a,1.396*b,.039,.189,.109,m.antique,12)
  ring(p,1.392*a,1.396*b,.092,.142,.021,m.brass,14)
 }
 pack(p)
 const hands=[]
 for(let i=0;i<2;i++){
  const hand=group(w.live,x+.13+i*.041,y,z)
  const rot=group(hand)
  let len=i?1.192:.832
  box(rot,0,len*.31,0,i?.059:.077,len*.94,.037,m.iron)
  ring(rot,0,len*.822,0,i?.069:.095,.031,m.iron,13)
  rod(rot,[0,len*.892,0],[0,len,0],.051,m.iron,8,.007)
  pack(rot);hands.push(rot)
  hand.rotation.y=PI*.5
 }
 w.tick((t,dt,s,pos,now)=>{
  let hours=(now/36e5+3)%12
  hands[0].rotation.z=-hours*TAU/12
  hands[1].rotation.z=-hours%1*TAU
 })
}
function post(w,m,q){
 const p=q.cloneAt(-14.752,-3,PI*.5)
 // A projecting clock bay carries the weather vane clear of the façade.
 blocks(w,q,m,-13.804,12.704,-3,2.008,6.461,5.422,m.masonry,0xcd7351)
 for(let side of [-1,1]){
  const u=side*2.291
  p.box(u,12.697,2.096,.347,6.011,.298,m.trim,linen)
  p.box(u,15.233,2.168,.549,.289,.419,m.trim,linen)
  p.box(u,10.153,2.134,.539,.464,.46,m.trim,linen)
  p.pole([u,7.733,.021],[u,9.611,1.799],.347,m.trim,linen,5,.412)
  p.pole([u,15.917,1.971],[u,16.711,1.971],.071,m.cast,0x3b4c48,9,.029,true)
 }
 p.box(0,15.446,1.124,5.748,.298,2.39,m.trim,0xf3e1c4)
 p.box(0,15.691,1.124,5.826,.147,2.429,m.trim,linen)
 p.box(0,15.906,1.123,5.908,.188,2.541,m.sheet,0x965042)
 p.box(0,9.682,1.139,5.891,.254,2.414,m.trim,linen)
 p.box(0,9.47,1.139,5.37,.181,2.314,m.trim,0xc6a882)
 w.hit(-13.658,15.891,-3,2.532,.218,5.87)
 mounted(p,m,'ПОЧТАМТ','ПИСЬМА   •   БАНДЕРОЛИ',0,10.386,2.069,3.908,.896,'blue')
 dial(w,q,m)
 const south=q.cloneAt(-24.253,4.612)
 mounted(south,m,'ГОРОДСКАЯ ПОЧТА','НАБЕРЕЖНАЯ   НЕВЫ',-.16,6.993,.364,8.539,.891,'blue')
 // A low red standing-seam roof with a glazed ridge above the sorting room.
 const g=q.cloneAt(-25.627,-3.68),span=6.473,len=11.679,h=16.001,crest=17.597
 g.box(0,16.353,0,9.111,.706,len,m.red,0xa69a86)
 w.hit(-25.627,16.351,-3.68,9.111,.702,len)
 for(let s of [-1,1]){
  const f=g.cloneAt(s*2.687,0,s*PI/2)
  f.quad(m.sheet,0xb65a3d,f.point(-len*.5,16.711,2.11),f.point(len*.5,16.711,2.11),f.point(len*.5,crest,-.945),f.point(-len*.5,crest,-.945))
  for(let i=0;i<20;i++){
   let x=len*(i/19-.5)
   f.pole([x,16.719,2.121],[x,crest+.019,-.945],.018,m.sheet,0xd57852,5)
  }
  g.box(s*1.736,17.147,0,.114,.891,len,m.sheet,0x9c5237)
  const end=g.cloneAt(0,s*len*.5,s===1?0:PI)
  end.box(0,17.119,-.034,3.488,.883,.062,m.sheet,steel)
  end.plane(0,17.135,.008,3.376,.729,m.glass,0x6f8492,windowUV(6,2))
  for(let k=-2;k<=2;k++)end.box(k*.677,17.121,.017,.042,.844,.047,m.cast,steel)
  for(let t of [-1,1]){
   const a=t<0?-4.797:1.736,b=t<0?-1.736:4.797
   end.shape(a,b,1,[-.08,-.03],x=>crest-.29*(Math.abs(x)-1.736),()=>16.679,m.sheet,0xa14b37)
   end.pole([a,crest-.29*(Math.abs(a)-1.736),.01],[b,crest-.29*(Math.abs(b)-1.736),.01],.041,m.sheet,0x733932,5)
  }
  end.box(0,16.707,0,9.567,.102,.084,m.sheet,0x803c31)
  if(!w.vista){
   const prev=w.terrain
   w.terrain=(x,z)=>{
    const off=Math.abs(x+25.627)
    if(x*s>-25.627*s&&off>1.679&&off<4.523&&Math.abs(z+3.68)<len*.5-.021)return crest-.29*(off-1.736)+.012
    return prev(x,z)
   }
  }
 }
 g.box(0,17.604,0,3.458,.141,len,m.glass,0x97b8c7)
 for(let j=0;j<=12;j++)g.box(0,17.681,len*(j/12-.5),3.561,.087,.092,m.cast,steel)
 w.hit(-25.627,17.135,-3.68,3.584,1.136,len)
}
function hotel(w,m,q){
 const p=q.cloneAt(17.297,-13.998)
 mounted(p,m,'ГОСТИНИЦА','БЕЛЫЕ НОЧИ',-3.623,7.041,.45,7.91,.942,'dark')
 const x=22.294,z=-18.512
 const g=w.chunk(x,20,z)
 const copper=mat(0x497770,.434,.64)
 const marble=textured('white_plaster_02',0xf8e6c5,.673,.13)
 profile(g,0,0,0,[[.02,0],[2.579,0],[2.697,.226],[2.614,.331],[.001,.343]],marble,24)
 for(let j=0;j<8;j++){
  const x=2.157*Math.sin(j*PI/4),z=2.157*Math.cos(j*PI/4)
  cyl(g,x,1.973,z,.134,3.279,marble,11,.121)
  for(let h of [.37,.591,3.44,3.619])cyl(g,x,h,z,.191,.141,marble,11)
 }
 profile(g,0,0,0,[[.001,3.595],[2.373,3.595],[2.63,3.768],[2.691,3.893],[2.497,3.971],[2.284,4.14],[.01,4.14]],marble,26)
 profile(g,0,0,0,[[2.639,4.063],[2.531,4.257],[2.186,4.547],[1.906,4.956],[1.669,5.572],[1.557,6.238],[1.243,6.968],[.774,7.49],[.13,7.83],[.03,7.86]],copper,32)
 for(let j=0;j<12;j++){
  let p=group(g);p.rotation.y=j*PI/6
  pipe(p,[[2.64,4.09,0],[2.038,4.724,0],[1.711,5.523,0],[1.553,6.271,0],[1.206,7.043,0],[.717,7.566,0],[.127,7.887,0]],.036,m.antique,14,6)
 }
 cyl(g,0,8.234,0,.069,.773,m.brass,11,.038)
 oval(g,0,8.522,0,.237,.262,.237,m.brass,16)
 cyl(g,0,9.228,0,.092,1.393,m.antique,11,.007)
 pack(g)
 w.hit(x,20.171,z,4.669,.342,4.669)
 w.hit(x,23.921,z,4.942,.697,4.931)
 w.hit(x,25.179,z,3.714,2.617,3.714)
 w.hit(x,26.853,z,2.188,2.012,2.193)
 if(!w.vista)return
 // Silhouettes of the cooling units in the apartment vista.
 for(let i=0;i<4;i++){
  const xx=10.168+i*2.181
  blocks(w,q,m,xx,20.547,-29.971,1.891,1.097,1.811,m.trim,0xb4b6ac)
  q.box(xx,20.847,-29.042,1.662,.331,.044,m.cast,0x383a37)
  for(let j=0;j<8;j++)q.box(xx,20.694+.043*j,-29.006,1.69,.017,.076,m.sheet,0xc5c9bb)
 }
}
function starTower(w,m,q){
 const x=-13.671,z=-53.368,y=25
 const p=w.chunk(x,y,z)
 const silver=mat(0xb5bebf,.427,.582)
 const copper=mat(0x43736e,.469,.667)
 const r=3.649
 cyl(p,0,.836,0,r-.051,1.673,silver,42)
 circ(p,0,.067,0,r,.129,m.iron,48)
 circ(p,0,1.658,0,r+.041,.122,copper,48)
 for(let j=0;j<24;j++){
  let f=group(p);f.rotation.y=TAU*j/24
  box(f,0,.811,r,.052,1.527,.034,m.iron)
  if(j%3===0){
   box(f,0,.743,r+.033,.549,.71,.071,m.ink)
   for(let n=0;n<8;n++)box(f,0,.461+.078*n,r+.079,.571,.026,.061,copper)
  }
 }
 let cap=group(p,0,1.687,0)
 cap.rotation.y=.713
 const skin=grid(56,18,(u,v)=>{
  const a=.241+(TAU-.482)*u,b=PI*.5*v
  return [r*Math.sin(a)*Math.cos(b),r*Math.sin(b),r*Math.cos(a)*Math.cos(b)]
 })
 copper.side=T.DoubleSide
 mesh(cap,skin,copper)
 for(let j=0;j<20;j++){
  let p=group(cap);p.rotation.y=.241+(TAU-.482)*j/19
  let line=[]
  for(let k=0;k<8;k++)line.push([0,(r+.036)*Math.sin(k*PI/14),(r+.036)*Math.cos(k*PI/14)])
  pipe(p,line,.036,silver,11,5)
 }
 cyl(cap,0,.371,0,.239,2.112,m.iron,19)
 let scope=group(cap,0,1.09,0)
 scope.rotation.x=-.357
 disk(scope,0,0,1.61,.477,5.781,silver,28)
 for(let d of [-1.197,-.613,.31,2.92,4.18])disk(scope,0,0,d,.528,.179,m.iron,19)
 disk(scope,0,0,4.526,.579,.797,m.ink,23)
 disk(scope,0,0,4.918,.49,.047,mat(0x122e41,.081,.241),24)
 ring(scope,0,0,4.946,.537,.039,m.antique,24)
 oval(p,0,r+1.673,0,.441,.177,.441,silver,16)
 pack(p)
 w.hit(x,y+1.273,z,6.743,2.546,6.746)
 w.hit(x,y+3.365,z,5.639,2.032,5.647)
 w.hit(x,y+4.69,z,3.437,1.263,3.422)
 const sign=q.cloneAt(-8.19,-41.187)
 mounted(sign,m,'ОБСЕРВАТОРИЯ','АСТРОНОМИЧЕСКИЙ КРУЖОК',0,7.059,.453,8.793,.963,'blue')
 // Narrow centre stairs up to the maintenance catwalk.
 for(let j=0;j<11;j++)q.box(-10.311,25.188+j*.14,-49.226-j*.197,1.061,.119,.249,m.cast,steel)
 for(let s of [-1,1])q.pole([-10.311+s*.481,25.06,-49.145],[-10.311+s*.481,26.583,-51.313],.057,m.cast,steel,6)
}
export function roofs(w,m){
 const q=new Panorama()
 if(!w.vista)landing(w,m,q)
 post(w,m,q)
 hotel(w,m,q)
 starTower(w,m,q)
 q.flush(w.scene,{name:'Почтамт, отель и обсерватория'})
}
