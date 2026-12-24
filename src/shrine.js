import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,ease,grain,metal,nest,particles,profile,saturate,smooth,tile} from './details'
import {epiphyte,hangingVine,liana} from './jungleWood'
import {spray} from './canopy'
import {stones} from './basin'

export function masonry(){
 const green=textured('mossy_rock',0xd1c8a4,.879,.741)
 const rock=textured('cliff_side',0xf4dfb9,.863,.609)
 const pale=textured('concrete_floor_02',0xdfc987,.837,.581)
 const ink=textured('concrete_floor_02',0x4c6955,.887,.733)
 const moss=textured('leafy_grass',0xb1af67,.919,.457)
 const bronze=metal(0xcf9e52,.427,.652)
 const gold=mat(0xffc862,.406,.321,{emissive:0xff8c28,emissiveIntensity:.641})
 const jade=mat(0x25715f,.336,.193,{emissive:0x22dfce,emissiveIntensity:.534})
 return {green,rock,pale,ink,moss,bronze,gold,jade}
}
export function column(g,m,x,y,z,r,h,next=rng(821)){
 let q=group(g,x,y,z)
 const body=h-1.224*r
 let base=.553*r
 const pieces=Math.max(2,Math.round(body/(1.71*r)))
 for(let i=0;i<pieces;i++){
  let size=body/pieces,at=base+(i+.5)*size
  let p=group(q,(next()-.5)*r*.033,at,(next()-.5)*r*.041)
  p.rotation.y=(next()-.5)*.078
  block(p,0,0,0,r*1.767,size*.984,r*1.768,i%3===0?m.green:m.rock,.924,r*.118)
 }
 for(let a of [0,h-.553*r]){
  block(q,0,a+.273*r,0,r*2.383,r*.546,r*2.384,m.rock,.97,r*.093)
  block(q,0,a+.394*r,0,r*2.523,r*.126,r*2.51,m.pale,.921,r*.037)
 }
 for(let a of [-1,1]){
  box(q,a*r*.763,h*.501,r*.885,.073*r,h*.806,.039*r,m.bronze)
  box(q,a*r*.763,h*.501,-r*.885,.073*r,h*.806,.039*r,m.bronze)
 }
 for(let i=0;i<3;i++){
  let y=h*.501+(i-1)*r*.913
  box(q,0,y,r*.882,r*.507,r*.514,r*.099,m.bronze).rotation.z=PI*.25
  box(q,0,y,r*.954,r*.379,r*.376,r*.084,i===1?m.jade:m.ink).rotation.z=PI*.25
 }
 return q
}
export function sunFace(g,m,x,y,z,r,steps=16){
 const plate=group(g,x,y,z)
 disk(plate,0,0,0,r,.086*r,m.rock,37)
 disk(plate,0,0,.061*r,r*.874,.078*r,m.ink,36)
 ring(plate,0,0,.087*r,r*.886,.037*r,m.bronze,38)
 ring(plate,0,0,.101*r,r*.672,.017*r,m.jade,36)
 for(let j=0;j<steps;j++){
  let q=group(plate)
  q.rotation.z=j*TAU/steps
  box(q,0,r*.773,r*.123,r*.071,r*.142,r*.067,j%4?m.bronze:m.gold)
 }
 // Stepped geometric beak and crown, carved as a shallow bas-relief.
 for(let s of [-1,1]){
  let a=group(plate,s*.24*r,.147*r,r*.142)
  disk(a,0,0,0,.227*r,.121*r,m.pale,7)
  disk(a,0,0,.082*r,.126*r,.067*r,m.ink,9)
  disk(a,0,0,.138*r,.059*r,.061*r,m.jade,13)
  box(a,s*.057*r,r*.194,r*.083,r*.559,r*.071,.151*r,m.bronze).rotation.z=s*.263
  for(let k=0;k<3;k++){
   let q=group(plate,s*(.343-.051*k)*r,(-.176-.1*k)*r,.151*r)
   q.rotation.z=-s*.118
   box(q,0,0,0,r*(.228-.017*k),r*.055,r*.107,m.pale)
  }
 }
 let bill=group(plate,0,-.176*r,.187*r)
 cyl(bill,0,0,0,.037*r,.528*r,m.bronze,4,.187*r)
 cyl(bill,0,r*.248,0,.179*r,.167*r,m.gold,4,.08*r)
 return plate
}
export function hiddenShrine(w,b,f){
 const m=masonry(),next=rng(1322),g=w.chunk()
 const x=-7,z=-23,y=3
 const p=group(g,x,y,z)
 // The carved platform and the gap in the terrain are kept separate,
 // allowing a bird to pass through the waterfall and under the stone roof.
 const bed=[
  [-7.1,8.811,-24.627,3.653,2.686,1.813],[-8.912,10.161,-24.797,2.217,2.741,1.777],
  [-6.113,10.327,-25.439,3.141,2.644,1.981],[-6.694,13.242,-26.277,2.224,1.421,1.661],
  [-10.273,5.74,-23.671,1.113,2.746,2.142],[-3.662,5.62,-23.427,1.121,2.763,1.891],
  [-10.671,3.137,-21.663,1.071,2.714,1.813],[-3.467,3.971,-22.074,.916,1.489,1.367],
  [-7.48,4.876,-25.544,2.17,2.197,.478],[-7.379,8.41,-25.719,2.667,2.741,1.991]
 ]
 stones(w,f,bed.map(p=>[...p,false]),{seed:997})
 block(p,0,3.341,-.051,5.626,.681,4.392,m.green,1.371,.117)
 w.hit(x,8.22,z-.439,6.16,4.712,4.448)
 w.hit(x-2.77,4.5,z-.208,1.558,4.676,3.197)
 w.hit(x+2.79,4.5,z-.286,1.272,4.839,3.306)
 w.hit(x,4.611,z-2.56,5.37,4.682,.931)
 for(let j=0;j<4;j++){
  let s=5.341-.273*j
  block(p,0,-1.381+.322*j,0,s,.33,s-.228,j%2?m.green:m.rock,1.343,.046)
 }
 block(p,0,-.197,0,4.371,.318,4.253,m.green,1.629,.027)
 for(let i=0;i<9;i++)for(let j=0;j<9;j++){
  let r=Math.hypot(i-4,j-4)
  let dx=(i-4)*.476,dz=(j-4)*.468
  let surface=r<3.37?m.rock:r<3.856?m.ink:m.green
  block(p,dx,-.039,dz,.471,.078,.462,surface,.817,.011)
 }
 w.hit(x,2.194,z,4.295,1.612,4.231)
 w.hit(x,1.647,z,5.211,.718,4.997)
 for(let r of [1.497,1.639])circ(p,0,.006,0,r,.016,m.bronze,49)
 for(let j=0;j<24;j++){
  let a=TAU*j/24
  let q=group(p,1.561*Math.sin(a),.014,1.561*Math.cos(a))
  q.rotation.y=a+PI*.25
  box(q,0,0,0,.077,.018,.077,j%3===0?m.jade:m.bronze)
 }
 for(let left of [-1,1]){
  column(p,m,left*1.781,-.043,-1.548,.241,2.996,next)
  column(p,m,left*1.938,-.044,1.611,.216,2.739,next)
  w.hit(x+left*1.781,4.443,z-1.548,.414,2.947,.416)
  w.hit(x+left*1.938,4.333,z+1.611,.407,2.706,.411)
  let orbs=group(p,1.856*left,.481,-.374)
  block(orbs,0,-.12,0,.422,.731,.462,m.rock,.617,.032)
  cyl(orbs,0,.251,0,.294,.118,m.bronze,8,.328)
  oval(orbs,0,.396,0,.151,.151,.151,m.gold,15)
  glow(w.live,x+1.841*left,y+.886,z-.32,1.812,0xffa641,.773)
  liana(p,f,[left*1.943,2.814,1.633],[left*1.823,2.772,-1.566],.511,319+left*23,11,true)
  hangingVine(p,f,[left*1.913,2.89,.618],1.616,471+left*31)
  epiphyte(p,b,[left*1.927,.114,1.876],.754,next,0x669040,14,0)
 }
 for(let i=0;i<3;i++)block(p,0,2.837+.127*i,1.612,4.183+.166*i,.174,.667+.247*i,m.green,1.144,.036)
 for(let j=0;j<4;j++){
  let w=.79+next()*.404,h=.673+next()*.071
  block(p,0,j*.674+.326,-2.041,3.319,h,.286,j%2===0?m.ink:m.rock,.936,.041)
 }
 sunFace(p,m,0,1.433,-1.846,1.033,24)
 for(let a of [-1,1]){
  for(let j=0;j<3;j++){
   let x=1.363*a,y=1.383+.54*(j-1)
   box(p,x,y,-1.812,.234,.244,.094,m.bronze).rotation.z=PI*.25
   box(p,x,y,-1.756,.177,.184,.047,m.ink).rotation.z=PI*.25
   box(p,x,y,-1.728,.101,.101,.047,m.jade).rotation.z=PI*.25
  }
 }
 // Slender roots frame the entrance without closing the central flight line.
 for(let i=0;i<18;i++){
  let side=i%2?1:-1,a=side*(.261+next()*2.331)
  let depth=.291+(Math.abs(a)>1.43?1.566:.493)*next()
  hangingVine(p,f,[a,3.291,1.923+next()*.314],depth,327+i,1.09)
 }
 for(let i=0;i<11;i++){
  let x=-1.55+next()*3.16
  let len=.217+next()*.398
  spray(p,f.fern,[x,2.897,1.929],next()*TAU,len,len*.287,.811,1.71,0xd2ef9a,2,1)
 }
 particles(w,{count:58,origin:[x,4.114,z],size:[3.744,2.548,3.633],radius:.035,color:0xaaf8dd,alpha:.761,speed:.089,movement:.36,glimmer:true,seed:691})
 pack(g)
}
