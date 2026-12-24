import {streetPark} from './nevaArbors'
import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,textured,V} from './geo'
import {circ,cloth,disk,grain,metal,profile,tile} from './details'
import {Panorama,coords,district} from './nevaMesh'
import {WALK,ROAD,busLane,inBuilding,wet,heightAt} from './nevaPlan'
import {instances,leafMaterial,spray} from './canopy'

const leafPalette=[0x9eba7e,0xbbad61,0xb8a678,0xd4bb75,0x9aa469,0xd39e63,0xd67f4a]
const soil=0x665340
const chestnuts=[
 [1.319,8.729,7.762],[7.979,6.77,8.332],[10.297,-2.8,7.383],[1.421,-4.371,6.946],
 [26.32,4.187,8.11],[26.374,-3.857,8.48],[22.721,11.466,7.163],[12.467,10.746,6.52],
 [4.113,31.238,7.293],[16.946,31.426,7.637],[16.375,41.019,7.112],
 [-16.267,7.363,7.973],[-27.684,7.449,8.141],[-35.417,10.489,6.361],
 [-26.337,-16.521,6.994],[-25.41,-23.51,7.674],[-18.027,-15.213,8.592],
 [-60.849,1.184,8.554],[-69.827,16.267,8.148],[-68.238,2.432,6.931],
 [-54.269,-18.416,7.527],[-76.583,-18.845,9.862],
 [-70.739,-60.078,6.724],[-57.327,-60.337,7.117],
 [-36.419,47.255,6.937],[-22.118,47.697,7.061],[-42.432,47.614,7.71],
 [12.833,78.36,7.371],[8.721,86.12,8.83],
 [68.418,79.635,7.367],[74.813,85.342,7.724],[63.212,86.193,6.727],
 [16.442,-64.441,7.134],[-23.749,-65.975,7.44],
 [59.81,16.813,7.381],[71.982,16.931,8.993],[71.012,38.191,6.446],
 [61.471,45.635,8.753],[86.143,46.237,6.824],
 [108.893,41.872,7.613],[104.271,11.742,7.61],
 [-22.697,-138.429,8.71],[-41.437,-134.231,8.46],[37.703,-130.716,7.111]
]
const avenues=[
 // x, z, x2, z2, step on the avenue
 [39.07,-57.811,39.07,97.431,9.184],
 [-89.96,-58.5,-89.96,39.471,8.617],
 [-78.91,-106.2,91.487,-106.2,9.49],
 [-88.891,98.887,39.341,98.887,10.16],
 [62.491,98.781,124.314,98.781,9.841],
 [3.981,59.747,28.636,59.747,7.98],
 [82.12,59.941,120.46,59.941,8.172],
 [-109.341,117.591,135.111,117.591,10.049],
 [-66.298,148.341,135.1,148.341,8.717],
 [-100.433,-153.994,126.963,-153.994,11.621],
 [-84.447,88.066,-71.53,88.066,7.14],
 [-71.214,60.872,-31.724,60.872,8.227]
]
export function canopyTemplate(f,i,detail=true){
 let g=group(),next=rng(19223+133*i)
 // The leaves are cut out of photographed branch sprays. Crossed sprays
 // preserve the silhouette from overhead as well as at pavement level.
 const n=detail?29:14
 for(let j=0;j<n;j++){
  const a=j*2.39996+next()*.263
  const t=j/n
  const x=Math.cos(a)*.184,z=Math.sin(a)*.184
  const y=(next()-.5)*.372+(t-.44)*.609
  const len=.846+next()*.566
  const lift=.268+t*1.612+next()*.521
  let c=C(0xffffd5).multiplyScalar(.641+t*.498)
  spray(g,f,[x,y,z],a,len,len*(.71+next()*.297),lift,1.137+next()*.881,c,j%2,0,(next()-.5)*.723)
 }
 return g
}
function baseRing(p,m,h,x,z,r){
 const size=h>7.3?1.423:1.208
 const q=p.cloneAt(x,z)
 q.floor(0,WALK+.011,0,size,size,m.paint,soil)
 for(let side of [-1,1]){
  q.box(0,WALK+.029,size*.5*side,size+.072,.068,.064,m.stone,0xa8a398,11)
  q.box(side*size*.5,WALK+.03,0,.069,.068,size,m.stone,0xd3cebe,11)
 }
 if(h<7.67){
  for(let j=-5;j<=5;j++){
   let z=j*size/12
   if(Math.abs(z)>r+.082)q.box(0,WALK+.016,z,size,.021,.059,m.cast,0x303b39,11)
   else for(let side of [-1,1]){
    const span=size*.5-r-.082
    q.box(side*(size-span)*.5,WALK+.019,z,span,.033,.058,m.cast,0x36403e,11)
   }
  }
 }
}
export function avenueTree(w,p,m,details,locations,x,z,h,seed,next,remote=false){
 const q=p.cloneAt(x,z),base=heightAt(x,z)
 const bark=m.treeBark,thick=h*.026
 const bx=(next()-.5)*.29,bz=(next()-.5)*.38
 const hue=leafPalette[Math.floor(next()*leafPalette.length)]
 if(!remote){
  baseRing(p,m,h,x,z,thick)
  w.hit(x,WALK+h*.211,z,thick*1.81,h*.422,thick*1.81)
 }
 for(let k=0;k<3;k++){
  const a=TAU*k/3+.317
  q.pole([Math.cos(a)*thick*1.42,base+.041,Math.sin(a)*thick*1.42],[0,base+h*.095,0],thick*.539,bark,0xa79b8e,5,thick*.511)
 }
 q.pole([0,base,0],[bx,base+h*.319,bz],thick,bark,0xc1b6a2,8,thick*.771)
 q.pole([bx,base+h*.307,bz],[-bx,base+h*.698,-bz],thick*.822,bark,0xcdc0ae,7,thick*.416)
 q.pole([-bx,base+h*.687,-bz],[bx*.701,base+h*.949,bz*.449],thick*.452,bark,0xd3c6a7,6,thick*.104)
 const n=remote?7:10
 for(let i=0;i<n;i++){
  const a=i*2.39996+seed*.836+next()*.431,dx=Math.sin(a),dz=Math.cos(a)
  const ratio=i/n
  const y=base+h*(.298+ratio*.396)
  const sx=mix(bx,-bx,ratio),sz=mix(bz,-bz,ratio)
  let l=(.201+next()*.093)*h
  const signX=Math.sign(dx),signZ=Math.sign(dz)
  const spine=[sx,y,sz]
  const out=[sx*.5+dx*l*.61,y+h*(.061+next()*.133),sz*.5+dz*l*.61]
  const tip=[dx*l,out[1]+h*(.039+next()*.094),dz*l]
  const col=0xbeb19f
  q.pole(spine,out,thick*.619,bark,col,6,thick*.346)
  q.pole(out,tip,thick*.351,bark,col,5,thick*.172)
  if(!remote&&(i===0||i===2||i===3)){
   w.perch(q.point(out[0],out[1]+thick*.34,out[2]),q.point(tip[0],tip[1]+thick*.176,tip[2]),'Ветка')
  }
  const fork=[tip[0]+.39*dz,tip[1]+h*(.037+next()*.094),tip[2]-.39*dx]
  q.pole(out,fork,thick*.231,bark,col,5,thick*.083)
  const leaf=C(hue).multiplyScalar((.721+.491*ratio)*1.363)
  let r=(.121+next()*.071)*h
  const dense=!(i%3)
  const batch=dense?locations[0]:locations[1]
  batch.push({x:x+fork[0]*.878,y:fork[1]+r*.221,z:z+fork[2]*.878,sx:r,sy:r*(.891+next()*.442),sz:r*.912,ry:a,color:leaf})
  if(dense&&!remote){
   locations[1].push({x:x+out[0]*.949,y:out[1]+r*.392,z:z+out[2]*.948,
     sx:r*.89,sy:r*.883,sz:r*.891,ry:-a,color:leaf.clone().multiplyScalar(.853)})
  }
 }
 const r=h*.207
 locations[0].push({x:x+bx,y:base+h*.928,z:z+bz,sx:r,sy:r*.941,sz:r*.912,ry:seed*.756,color:C(hue).multiplyScalar(1.658)})
}
function leavesOnPath(p,m,x,z,next){
 const n=Math.floor(12+next()*24)
 for(let i=0;i<n;i++){
  let a=next()*TAU,d=.741+next()*2.953
  let u=x+Math.cos(a)*d,v=z+Math.sin(a)*d
  let y=heightAt(u,v)
  if(y<WALK-.56)continue
  let q=p.cloneAt(u,v,next()*TAU)
  let col=[0x9e6a3d,0xc98641,0xbc9c48,0xb09752,0x907a4f][i%5]
  const r=.043+next()*.063
  q.quad(m.paint,col,q.point(-r*.31,y+.009,0),q.point(0,y+.014,r),q.point(r*.48,y+next()*.034+.011,0),q.point(0,y+.009,-r))
 }
}
export function avenuesTrees(w,m){
 const next=rng(64394)
 const positions=chestnuts.slice()
 for(let [x,z,x1,z1,step] of avenues){
  let count=Math.max(1,Math.floor(Math.hypot(x1-x,z1-z)/step))
  for(let k=0;k<count;k++){
   let t=(k+.314)/count,a=mix(x,x1,t),b=mix(z,z1,t)
   if(Math.abs(a-39)<1&&[8.9,-36.164,55.517,77.311].some(z=>Math.abs(z-b)<4.271))continue
   positions.push([a,b,6.187+next()*3.664])
  }
 }
 streetPark(w,m,positions,baseRing,leavesOnPath)
}
