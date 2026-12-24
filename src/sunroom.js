import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'
import {contact} from './wingShell'
import {caneFabric,canePanel,dyedCloth,carpet,folio,lampshade,plantPress} from './wingProps'
import {puff,throwPillow} from './lounge'
import {frame} from './workshop'
import {blueFeather} from './bruno'

function brassScope(w,g,m){
 const x=15.71,z=-2.4
 const p=group(g,x,0,z)
 const dark=metal(0x9a6744,.41,.72)
 const lacquer=mat(0x2f4646,.241,.36,{map:grain('silk')})
 // Splayed wooden tripod. Each leg carries its own extension and locking collar.
 for(let i=0;i<3;i++){
  let q=group(p)
  let a=i*TAU/3+.457
  q.rotation.y=a
  const leg=group(q,0,1.191,.054)
  leg.rotation.x=-.39
  for(let side of [-1,1])block(leg,side*.023,-.395,0,.031,.802,.061,m.oak,1.24,.009)
  block(leg,0,-.958,0,.044,.604,.043,m.nut,1.19,.006)
  box(leg,0,-.742,0,.092,.067,.075,dark,.011,1)
  box(leg,0,-.066,0,.091,.101,.074,m.brass,.007,1)
  for(let h of [-.742,-.061])bolt(leg,0,h,.042,.013,m.brass)
  cyl(leg,0,-1.258,0,.021,.056,m.gun,13,.029)
  cyl(leg,0,-1.222,0,.031,.032,m.antique,13)
  rod(q,[0,.531,.306],[0,.453,.042],.012,dark,9)
  const r=.054+1.253*Math.sin(.39)
  contact(g,x+Math.sin(a)*r,.001,z+Math.cos(a)*r,.16,.17,.851)
 }
 contact(g,x,.001,z,.897,.869,.251)
 cyl(p,0,.461,0,.159,.024,dark,21)
 circ(p,0,.481,0,.151,.012,m.brass,22)
 cyl(p,0,1.191,0,.098,.076,m.antique,22,.082)
 cyl(p,0,1.244,0,.068,.074,lacquer,19,.053)
 circ(p,0,1.226,0,.076,.011,m.brass,24)
 const fork=w.scopeFork=group(w.live,x,1.42,z)
 fork.rotation.y=2.22
 for(let a of [-1,1]){
  pipe(fork,[[0,-.151,0],[a*.092,-.119,0],[a*.115,-.066,0],[a*.115,.021,0]],.022,m.antique,13,8)
  rod(fork,[a*.091,0,0],[a*.138,0,0],.038,m.brass,19)
  rod(fork,[a*.135,0,0],[a*.152,0,0],.026,m.gun,16)
  for(let j=0;j<9;j++){
   let turn=j*TAU/9,dy=.023*Math.sin(turn),dz=.023*Math.cos(turn)
   rod(fork,[a*.138,dy,dz],[a*.154,dy,dz],.004,dark,6)
  }
 }
 // The negative Z end is the eyepiece; the objective faces the high ground.
 const scope=w.scopeTube=group(fork,0,0,0)
 scope.rotation.x=-.167
 disk(scope,0,0,0,.084,.676,lacquer,43,.091)
 for(let [h,r,d,col] of [[-.319,.088,.044,m.antique],[-.257,.088,.014,m.brass],[-.096,.093,.023,m.brass],[0,.095,.121,dark],[.096,.096,.028,m.brass],[.251,.098,.022,m.antique],[.349,.112,.113,m.brass],[.408,.115,.027,dark],[.441,.11,.067,m.antique]]){
  disk(scope,0,0,h,r,d,col,39)
  ring(scope,0,0,h+d*.41,r,.0036,m.gun,31)
 }
 const lens=mat(0x17394d,.067,.64,{envMapIntensity:1.71})
 disk(scope,0,0,.474,.103,.007,m.iron,42)
 oval(scope,0,0,.473,.094,.094,.011,lens,26)
 ring(scope,0,0,.481,.096,.0049,dark,34)
 disk(scope,0,0,-.367,.044,.061,dark,24,.074)
 disk(scope,0,0,-.411,.041,.09,m.brass,24)
 disk(scope,0,0,-.491,.028,.112,m.gun,24)
 disk(scope,0,0,-.546,.035,.041,lacquer,29)
 ring(scope,0,0,-.558,.035,.006,m.iron,23)
 oval(scope,0,0,-.569,.026,.026,.006,lens,18)
 for(let h of [-.445,-.421,-.381])ring(scope,0,0,h,.041,.003,m.antique,20)
 for(let a of [-1,1]){
  rod(scope,[0,-.037,-.421],[a*.064,-.037,-.421],.012,m.brass,13)
  rod(scope,[a*.062,-.037,-.421],[a*.076,-.037,-.421],.022,dark,18)
  cyl(scope,0,.103,a*.101,.013,.044,m.brass,12)
 }
 disk(scope,0,.134,0,.019,.334,m.nut,18)
 for(let h of [-.134,-.079,.091,.171])disk(scope,0,.134,h,.023,.027,m.brass,19)
 rod(fork,[0,-.139,0],[0,-.331,-.327],.012,m.gun,13)
 rod(fork,[0,-.331,-.327],[0,-.41,-.459],.024,m.oak,16)
 cyl(p,0,1.063,0,.017,.198,m.brass,12)
 scope.removeFromParent();pack(scope);pack(fork);fork.add(scope)
 w.hit(x,.701,z,.183,1.176,.19)
 w.hit(x,1.422,z,.562,.192,.428)
 for(let i of [-1,1])w.hit(x+i*.348,1.42+i*.069,z-i*.267,.269,.17,.211)
}
function chartTable(w,g,m){
 const x=15.69,z=-1.26
 const p=group(g,x,0,z),r=.402
 profile(p,0,0,0,[[0,.004],[.204,.004],[.203,.019],[.186,.036],[.098,.061],[.061,.103],[.044,.146],[.037,.512],[.065,.559],[.072,.627],[.116,.682],[.143,.692],[0,.699]],m.nut,28)
 for(let [y,r] of [[.019,.196],[.127,.048],[.507,.042],[.672,.116]])circ(p,0,y,0,r,.006,m.antique,24)
 cyl(p,0,.72,0,r,.06,m.cane,47)
 circ(p,0,.719,0,r,.008,m.brass,48)
 circ(p,0,.74,0,r,.003,m.nut,44)
 const chart=tile('chartTable',(c,W,H)=>{
  const random=rng(584)
  c.fillStyle='#263e49';c.fillRect(0,0,W,H)
  c.translate(W*.5,H*.5)
  for(let i=0;i<480;i++){
   let a=random()*TAU,r=random()*286
   c.fillStyle='#f7e7c5';c.globalAlpha=.31+.66*random();c.fillRect(r*Math.sin(a),r*Math.cos(a),.8+random()*2,1+random()*2)
  }
  c.globalAlpha=1
  for(let i=1;i<9;i++){
   c.strokeStyle=i<7?'#6d8282':'#d2ad6f'
   c.lineWidth=i>7?2.61:.91
   c.beginPath();c.arc(0,0,i*32,0,TAU);c.stroke()
  }
  for(let i=0;i<120;i++){
   c.rotate(TAU/120);c.fillStyle='#dcb780'
   c.fillRect(-.81,-253,1.6,i%5?7:21)
   if(i%10===0){
    c.font='bold 15px Georgia';c.textAlign='center'
    c.fillText(i%30===0?['N','L','S','O'][(i/30)|0]:String(i*3),0,-214)
   }
  }
  for(let i=0;i<8;i++){
   c.rotate(PI/4);c.beginPath();c.moveTo(0,-201);c.lineTo(24,-34);c.lineTo(0,0);c.closePath()
   c.fillStyle='#d8b575';c.fill()
   c.beginPath();c.moveTo(0,-201);c.lineTo(-24,-34);c.lineTo(0,0);c.closePath()
   c.fillStyle='#987246';c.fill()
  }
 },536)
 let disk1=mesh(p,new T.CircleGeometry(r*.914,54),mat(0xfff9e5,.432,.287,{map:chart}),0,.751,0)
 disk1.rotation.x=-PI/2
 circ(p,0,.752,0,r*.924,.004,m.brass,49)
 w.hit(x,.72,z,.623,.06,.623)
 w.hit(x,.364,z,.126,.657,.12)
 contact(g,x,.001,z,.721,.701,.624)
}
function hangingChair(w,g,m,x,z){
 const p=group(g,x,0,z)
 p.rotation.y=-2.597
 const sling=group(p,0,1.294,0)
 ring(p,0,3.411,0,.053,.014,m.iron,19)
 cyl(p,0,3.429,0,.089,.031,m.antique,17)
 for(let a of [-1,1]){
  rod(p,[0,3.379,0],[a*.019,2.423,0],.017,m.nut,11)
 }
 for(let i=0;i<11;i++)circ(p,0,2.371+i*.017,0,.035,.007,m.rattan,12)
 // The basket has an open front and a woven, convex back.
 const point=(u,v)=>{
  const h=v*2-1
  const a=(u-.5)*(4.76+.694*h*h)
  let r=.688*Math.sqrt(Math.max(.013,1-h*h))*(1-.255*h)
  return [Math.sin(a)*r,h*.977-.034*Math.cos(a),-.851*r*Math.cos(a)-.004]
 }
 for(let i=0;i<=28;i++){
  let ps=Array.from({length:22},(_,j)=>point(i/28,j/21))
  pipe(sling,ps,i%7===0?.021:.009,m.rattan,31,6)
 }
 for(let j=0;j<29;j++){
  let v=.017+.966*j/28
  let ps=Array.from({length:32},(_,i)=>point(i/31,v))
  pipe(sling,ps,j%6===0?.017:.009,j%5===0?m.trim:m.rattan,33,5)
 }
 for(let side of [0,1]){
  let ps=Array.from({length:27},(_,i)=>point(side,i/26))
  pipe(sling,ps,.025,m.oak,32,8)
 }
 cyl(sling,0,1.041,0,.05,.217,m.antique,17)
 circ(sling,0,.966,0,.091,.021,m.rattan,21)
 circ(sling,0,-.953,0,.123,.023,m.rattan,21)
 let linen=dyedCloth(0xf6d69d,.692,'stripe')
 puff(sling,0,-.613,0,1.051,.262,.871,linen,.617,0xb47e4a)
 puff(sling,0,-.14,-.397,.937,.926,.216,dyedCloth(0xe7d5a1,.76),.746,0xcf9974)
 throwPillow(sling,.231,-.317,-.126,.21,0xc77a57,0xa36134,1)
 w.hit(x,.532,z,1.054,.541,.936)
 w.hit(x+.17,1.449,z+.414,.941,1.229,.142)
 w.hit(x,2.193,z,.335,.195,.309)
 contact(g,x,.001,z,1.638,1.526,.581)
}
function gardenRack(w,g,m,b,x,z){
 const next=rng(818),p=group(g,x,0,z)
 p.rotation.y=-PI*.5
 for(let a of [-1,1])for(let s of [-1,1]){
  box(p,a*.594,.768,.151*s,.024,1.484,.024,m.iron)
  cyl(p,a*.594,.027,.151*s,.024,.053,m.gun,9)
 }
 for(let y of [.175,.762,1.349]){
  block(p,0,y,0,1.283,.052,.368,m.oak,1.52,.011)
  box(p,0,y+.02,-.174,1.228,.099,.023,m.iron,.01,1)
  w.hit(x,y,z,.37,.052,1.283)
 }
 for(let j=0;j<3;j++){
  for(let i=0;i<3;i++){
   let u=.436*(i-1)+.027*next(),h=.202+.587*j,v=.029*next()
   if((i+j)%3===2)flowers(p,b,u,h,v,.261+.059*next(),next,[0xf4d168,0xf78479,0xf79169][i],0xd6b179)
   else broadPlant(p,b,u,h,v,.342+.094*next(),.085,next,(i+j)%2,7,{quality:0,potColor:[0xf1d69e,0x446a66,0xa45935][j]})
   contact(p,u,h,v,.321,.267,.517)
  }
 }
 contact(g,x,.001,z,.692,1.792,.619)
}
function balconyExtras(w,g,m,b){
 let next=rng(557)
 for(let [x,z,h,r] of [[14.576,-3.826,2.291,.274],[15.786,-3.937,.941,.179],[14.482,3.757,1.783,.211],[16.039,3.621,1.282,.191],[14.415,.013,.656,.107]]){
  if(h>2)ficus(g,b,x,0,z,h,r,next,1,0x8d502f)
  else if(h>1.5)ficus(g,b,x,0,z,h,r,next,1,0xb6633a)
  else broadPlant(g,b,x,0,z,h,r,next,1,13,{quality:1,potColor:0xd8894e})
  w.hit(x,r*.794,z,r*1.842,r*1.589,r*1.842)
  contact(g,x,.001,z,r*3.766,r*3.217,.657)
 }
 for(let [x,z,y,r] of [[15.922,-3.591,2.146,.177],[14.561,-3.549,2.707,.151],[15.943,2.971,2.436,.197],[14.377,3.621,2.663,.189],[16.013,.489,2.261,.137]]){
  let q=group(g,x,y,z)
  trailing(q,b,0,0,0,r,next,0xd18858,9)
  let h=3.45-y
  for(let i=0;i<3;i++){
   let a=i*TAU/3,px=Math.sin(a)*r,pz=Math.cos(a)*r
   pipe(q,[[0,h,0],[px*.14,h-.131,pz*.14],[px*.97,r*1.104,pz*.97],[px,0,pz],[0,-.027,0]],.005,m.rattan,11,5)
   oval(q,px*.46,h*.62,pz*.46,.014,.027,.014,m.nut,9)
  }
  cyl(q,0,h,0,.031,.039,m.brass,13)
  w.hit(x,y+r*.683,z,r*1.71,r*1.366,r*1.71)
 }
}
export function sunroom(w,m,b){
 const g=w.chunk()
 for(let sign of [-1,1]){
  const z=.111+sign*.846
  rod(g,[16.404,1.626,z],[16.09,1.761,z],.018,m.antique,11)
  rod(g,[16.421,1.761,z],[16.071,1.761,z],.013,m.brass,11)
 }
 rod(g,[16.077,1.79,-.802],[16.077,1.79,1.054],.026,m.oak,17)
 w.perch([16.077,1.816,-.802],[16.077,1.816,.739],'Жёрдочка лоджии')
 brassScope(w,g,m)
 chartTable(w,g,m)
 blueFeather(g,15.462,.754,-1.369,.223,.544)
 balconyExtras(w,g,m,b)
 hangingChair(w,g,m,15.012,2.529)
 gardenRack(w,g,m,b,16.116,1.038)
 pack(g)
}
