import * as T from 'three'
import {C,box,block,cyl,flat,group,mat,mesh,oval,plane,PI,pipe,ring,rod,rng,TAU,textured} from './geo'
import {bolt,china,circ,cloth,curved,disk,edging,grain,metal,profile,tile} from './details'
import {scenery} from './worldProps'

// A little potting corner of the family balcony. Keep the sash and the two
// perches free, including the landing flight through the open middle pane.
export function terrace(w,g,m){
 const next=rng(41041)
 const boards=[0xb2aa9a,0xb4af9d,0xb3a596,0xb0ab97].map(t=>textured('oak_veneer_01',t,.672,.674))
 for(let i=0;i<12;i++){
  let z=-6.223+.1389*i
  let a=-5.65
  for(let u=0;u<5;u++){
   let end=u>=4?5.65:Math.min(5.65,a+(u===0?.462+(i%3)*.994:3.13))
   if(end-a>.019){
    block(g,(a+end)*.5,-.0125,z,end-a-.004,.025,.135,boards[Math.floor(next()*4)],1.27)
    for(let x of [a+.035,end-.035])cyl(g,x,.0003,z,.0047,.001,m.antique,6)
   }
   if(end>=5.65)break
   a=end
  }
 }
 const white=china(0xffeed6)
 block(g,0,-.006,-4.547,11.31,.012,.179,m.oak,1.411)
 // A cast-iron grille with fluted collars and oval finials.
 for(let i=-8;i<=8;i++){
  let x=i*.67
  for(let [a,r,h,c] of [[.411,.036,.065,m.iron],[.448,.037,.018,m.antique],[.971,.031,.062,m.iron],[.924,.037,.026,m.iron]]){
   cyl(g,x,a,-6.35,r,h,c,8)
  }
  let node=group(g,x,.666,-6.35)
  for(let s of [-1,1]){
   pipe(node,[[0,-.159,.011],[.083*s,-.087,.012],[.098*s,.052,.011],[.056*s,.118,.011],[.009*s,.079,.011],[.062*s,.034,.011]],.0075,m.iron,10,5)
  }
  disk(node,0,.002,.035,.031,.024,m.brass,9)
  disk(node,0,.002,-.035,.031,.024,m.brass,9)
 }
 scenery(w,'GreatPot',[
  {x:-3.822,y:.001,z:-5.741,sx:1.14,sy:1.411,sz:1.219,ry:.731},
  {x:2.644,y:.001,z:-5.921,sx:.816,sy:1.062,sz:.829,ry:-.259}
 ],{cast:true})
 scenery(w,'Aspidistra',[
  [-2.531,.001,-5.973,-.595,1.031],[-.236,.001,-6.036,.351,.981],[5.214,.001,-5.754,.611,1.185]
 ])
 scenery(w,'GreenCan',[[4.35,.001,-5.869,-.625,1.143,0xcadfda]])
 for(let [x,z,r,h] of [[-3.822,-5.741,.193,.41],[2.644,-5.921,.164,.352],[-2.531,-5.973,.126,.211],[-.236,-6.036,.109,.203],[5.214,-5.754,.128,.254],[4.35,-5.869,.145,.372]]){
  w.contact(x,.001,z,r*4.9,r*4.681,.74)
  w.contact(x,.001,z,r*2.78,r*2.59,.784)
  w.hit(x,h*.5,z,r*1.88,h,r*1.89)
 }
 // Salt stains, drain holes and mixed pots on the rail.
 const glaze=tile('balcony/copper',(c,W,H)=>{
  const f=rng(254)
  const patina=c.createLinearGradient(0,0,0,H)
  patina.addColorStop(0,'#a99779');patina.addColorStop(.21,'#978469')
  patina.addColorStop(.72,'#76684b');patina.addColorStop(1,'#38584a')
  c.fillStyle=patina;c.fillRect(0,0,W,H)
  for(let i=0;i<12000;i++){
   c.fillStyle=f()<.5?'rgba(194,224,179,.14)':'rgba(87,53,38,.22)'
   c.fillRect(f()*W,f()*H,1+f()*7,1+f()**4*34)
  }
 },384,128)
 const shell=mat(0xdac5a2,.589,.386,{map:glaze})
 let blooms=[]
 for(let [i,x] of [-2.811,-.05,2.711].entries()){
  const pot=group(g,x,.934,-6.534)
  block(pot,0,.078,0,.735,.169,.262,shell,.737,.009)
  for(let y of [.029,.123,.156]){
   const rim=group(pot,0,y,0)
   rim.rotation.x=PI*.5
   edging(rim,0,0,0,.751,.282,.024,.013,m.antique)
  }
  for(let a of [-1,1]){
   pipe(pot,[[.216*a,.025,-.109],[.216*a,.236,-.083],[.216*a,.247,.261],[.216*a,.091,.272]],.011,m.iron,11,6)
   for(let sign of [-1,1])bolt(pot,.216*a,.061,sign*.132,.008,m.antique,a)
  }
  for(let j=-1;j<=1;j++)blooms.push([x+.239*j,1.026,-6.54,next()*TAU,.711+next()*.182,[0xffd6ca,0xfff3ef,0xffb69e][(j+i+1)%3]])
 }
 scenery(w,'Geranium',blooms,{cast:false})
 // Downpipes with copper straps and a place to put a sachet of seeds.
 for(let x of [-5.333,5.327]){
  rod(g,[x,-.26,-4.796],[x,3.544,-4.796],.053,m.gun,17)
  for(let y of [.169,1.651,3.115]){
   cyl(g,x,y,-4.796,.061,.049,m.antique,15)
   cyl(g,x,y+.046,-4.796,.059,.031,m.gun,15)
   rod(g,[x,y,-4.792],[x,y,-4.593],.016,m.gun,8)
  }
 }
 shelf(w,g,m,white)
}

function shelf(w,g,m,white){
 const p=group(g,-4.607,0,-4.886)
 for(let x of [-.381,.381])for(let z of [-.154,.154]){
  rod(p,[x,.004,z],[x,.823,z],.017,m.iron,8)
  cyl(p,x,.019,z,.022,.033,m.antique,10)
  w.contact(-4.607+x,0,-4.886+z,.142,.13,.73)
 }
 for(let h of [.144,.774])for(let j=-2;j<=2;j++)block(p,0,h,j*.083,.976,.037,.078,m.cane,1.011)
 for(let x of [-.381,.381]){
  rod(p,[x,.159,.159],[x,.694,-.148],.009,m.iron,8)
  rod(p,[x,.159,-.159],[x,.694,.148],.009,m.iron,8)
  for(let y of [.123,.756])block(p,x,y,0,.045,.043,.421,m.oak,1.667)
 }
 const terracotta=mat(0xbe6644,.829,.026,{map:grain('speckle')})
 for(let i=0;i<6;i++){
  const x=(i%3-1)*.287,y=i<3?.163:.251
  profile(p,x,y,0,[[0,0],[.065,0],[.094,.124],[.103,.125],[.104,.154],[.089,.155],[.057,.011],[0,.011]],terracotta,19)
  circ(p,x,y+.104,0,.088,.002,white,21)
  if(i<3)w.contact(-4.607+x,.163,-4.886,.261,.269,.77)
 }
 w.hit(-4.607,.773,-4.886,.973,.039,.417)
 w.hit(-4.607,.271,-4.886,.755,.261,.162)
 w.contact(-4.607,0,-4.886,1.47,.674,.569)
 scenery(w,'Geranium',[[-4.87,.793,-4.88,1.68,.936]])
 w.contact(-4.87,.794,-4.88,.32,.32,.64)
 w.perch([-4.631,.793,-5.036],[-4.201,.793,-5.036],'На балконе у цветов')
 const map=tile('balcony/seeds',(c,W,H)=>{
  c.fillStyle='#e1ca95';c.fillRect(0,0,W,H)
  c.fillStyle='#a53b2f';c.fillRect(0,13,W,68)
  c.fillStyle='#faf1da';c.font='bold 37px Georgia';c.textAlign='center';c.fillText('РАССАДА',W/2,60)
  for(let i=0;i<9;i++){
   const x=120+54*Math.sin(i*5.18),y=161+31*Math.cos(i*5.18),r=29
   c.fillStyle=i%2?'#c5311a':'#e45121';c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
   c.fillStyle='#263e19';c.beginPath();c.ellipse(x+7,y-23,18,6,-.4,0,TAU);c.fill()
  }
  c.fillStyle='#3b3a23';c.font='bold 18px Georgia'
  c.fillText('ТОМАТ «АЛЫЙ»',W/2,252)
  c.font='italic 21px Georgia';c.fillText('25 семян',W/2,286)
 },256,305)
 let packet=group(p,.269,.798,.011)
 packet.rotation.x=-PI*.5;packet.rotation.z=.201
 block(packet,0,0,0,.117,.154,.005,white,.096,.002)
 plane(packet,0,0,.003,.117,.154,mat(0xffffff,.79,0,{map}))
}
