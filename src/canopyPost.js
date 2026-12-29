// Tree-ring observation post. The floor, window sills, suspension bridge
// and lookout are walkable. Each cable is also a continuous perch.
import {meshFace} from './climbing'
import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,mat,mesh,mix,oval,pack,PI,plane,ring,rng,rod,TAU,textured,tint,V} from './geo'
import {bolt,books,china,circ,cloth,curved,disk,finishes,grain,metal,profile,smooth,tile} from './details'
import {branchlet,canopy,spray} from './canopy'
import {epiphyte,hangingVine,limb,liana,rootFan,solidLimb} from './jungleWood'
import {Panorama,coords} from './nevaMesh'
import {centred,enamel,scuff} from './nevaSigns'
import {routeMap} from './keeperStation'
import {blueFeather} from './bruno'
import {scenery} from './worldProps'

const ivory=0xfff1ce,ink=0x1e302d,rust=0xb65228,blue=0x2e7274,olive=0x705d39
const dark=0x443126,teak=0x976242,oak=0xe3af73,mahogany=0x864e33
const hp=15,top=16.317
export function postMaterials(){
 const m=finishes()
 function maps(mat,metres=1){
  mat.vertexColors=true
  mat.userData.metres=metres
  return mat
 }
 m.timber=maps(textured('roof_planks',0xfff7ee,.797,.637),1.837)
 m.floor=maps(textured('oak_veneer_01',0xefedd6,.661,.655),1.796)
 m.plywood=maps(textured('oak_veneer_01',0xfff7f1,.54,.511),1.521)
 m.oxidized=maps(textured('rusty_metal_sheet',0xffffff,.581,.613),2.492)
 m.paint=maps(mat(0xffffff,.577,.069,{map:grain('speckle'),normalMap:imageTex('textures/oak_veneer_01N.webp',true),normalScale:new T.Vector2(.221,.221)}),1.112)
 m.rope=maps(mat(0xffffff,.853,.066,{map:grain('silk')}),.427)
 m.steel=maps(mat(0xffffff,.441,.563,{map:grain('brass')}),1)
 m.lit=maps(mat(0xffd393,.297,.083,{emissive:0xffa45e,emissiveIntensity:2.681,vertexColors:true}),1)
 return m
}
function fix(w,q,x,y,z,width,h,d){
 const a=Math.abs(q.dx),b=Math.abs(q.dz)
 return w.hit(...q.point(x,y,z),width*a+d*b,h,d*a+width*b)
}
function solid(w,q,x,y,z,width,h,d,m,c){
 q.box(x,y,z,width,h,d,m,c)
 fix(w,q,x,y,z,width,h,d)
}
function cable(w,q,m,a,b,sag=.167,th=.024,c=0xc39757,n=8,label='Трос',perching=true){
 let prev=a
 for(let i=1;i<=n;i++){
  const t=i/n
  const p=[mix(a[0],b[0],t),mix(a[1],b[1],t)-4*t*(1-t)*sag,mix(a[2],b[2],t)]
  q.pole(prev,p,th,m.rope,c,7)
  if(perching)w.perch(q.point(prev[0],prev[1]+th,prev[2]),q.point(p[0],p[1]+th,p[2]),label)
  prev=p
 }
}
export function porch(w,q,m,x0,x1,z0,z1,y,rows,seed=92){
 const next=rng(seed)
 const x=(x0+x1)*.5,z=(z0+z1)*.5,span=x1-x0,d=z1-z0,step=d/rows
 let posts=span>7?5:4
 // Dark shadows in the reveals, broken joints and individual fixing pins.
 q.box(x,y-.083,z,span-.061,.024,d-.057,m.timber,0x3c261b)
 for(let j=0;j<rows;j++){
  const zz=z0+(j+.5)*step
  const k=j%4
  const cuts=[x0]
  if(span>6){
   let v=(j+1)%3+1
   cuts.push(x0+.182+(span-.364)*v/(posts-1))
   if(k===1)cuts.push(x0+.182+(span-.364)*(v===2?1:2)/(posts-1))
  }
  cuts.push(x1)
  cuts.sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i]
   let tone=tint(0xddba8b,0xfdf3d1,next()).multiplyScalar(.797+next()*.489)
   q.box((a+b)*.5,y-.033,zz,b-a-.007,.066,step-.013,m.floor,tone)
   q.box((a+b)*.5,y-.009,zz+.5*step-.007,b-a-.012,.014,.003,m.plywood,tone)
  }
  for(let i=0;i<posts;i++){
   let pos=x0+.182+(span-.364)*i/(posts-1)
   for(let sign of [-1,1]){
    let p=zz+sign*.049
    q.pole([pos,y,p],[pos,y+.002,p],.0087,m.steel,0x392827,6,.008,true)
   }
  }
 }
 for(let i=0;i<posts;i++){
  let xx=x0+.182+(span-.364)*i/(posts-1)
  q.box(xx,y-.184,z,.146,.214,d+.103,m.plywood,0xd3a173)
 }
 for(let zz of [z0+.127,z,z1-.127]){
  q.box(x,y-.385,zz,span+.247,.264,.214,m.plywood,0x987046)
  for(let xx of [x0+.167,x1-.167]){
   q.box(xx,y-.277,zz,.254,.449,.279,m.steel,0x534b3c)
  }
 }
 w.hit(x,y-.146,z,span,.292,d)
}
function railing(w,q,m,x0,x1,z,y,n=3,spacing=false){
 const next=rng(8941)
 for(let i=0;i<=n;i++){
  let x=mix(x0,x1,i/n)
  let h=1.056+.026*next()
  solid(w,q,x,y+.437,z,.132,1.233,.139,m.plywood,0xcd9566)
  q.box(x,y+1.066,z,.167,.039,.176,m.steel,0x816047)
  q.box(x,y+.257,z,.151,.181,.153,m.steel,0x4c483e)
  for(let j=0;j<5;j++)q.pole([x,y+.891+.024*j,z],[x,y+.913+.024*j,z],.109,m.rope,0xbb9556,10,.109,true)
  if(!i)continue
  const u=mix(x0,x1,(i-1)/n)
  if(spacing&&i===2)continue
  const width=x-u
  solid(w,q,(u+x)*.5,y+.977,z,width,.089,.074,m.plywood,0xe0b57d)
  w.perch(q.point(u+.101,y+1.0215,z),q.point(x-.101,y+1.0215,z),'Перила веранды')
  cable(w,q,m,[u,y+.603,z],[x,y+.603,z],.093,.022,0xd8b468,7,'Канат',false)
  cable(w,q,m,[u,y+.326,z],[x,y+.326,z],.043,.017,0xad8b4d,6,'Канат',false)
 }
}
function bridge(w,q,m,next){
 const x0=33.58,x1=45.2,n=49,step=(x1-x0)/n,z=28
 const path=t=>mix(hp,top,t)-1.186*4*t*(1-t)
 for(let i=0;i<n;i++){
  const t=(i+.5)/n
  const x=x0+step*(i+.5)
  const floor=path(t)
  const dk=i%5===2?.72:1
  let col=tint(0x8c6441,0xe4c29a,next()*.79).multiplyScalar(dk)
  let d=1.429+next()*.104
  q.box(x,floor-.048,z,step-.019,.096,d,m.plywood,col)
  w.hit(x,floor-.061,z,step+.002,.122,d-.043)
  for(let sign of [-1,1]){
   let p=z+sign*.647
   q.pole([x,floor+.002,p],[x,floor+.012,p],.015,m.steel,0x564438,6,.012,true)
   if(i%4===0){
    q.pole([x,floor-.143,p],[x,floor+1.11,p],.027,m.rope,0xe8bb82,7)
    q.pole([x,floor-.101,p],[x,floor+.016,p],.048,m.rope,0xb68755,8)
   }
   if(i===0||i===n-1){
    solid(w,q,x,floor+.563,p,.134,1.796,.127,m.plywood,0xdaae8b)
    q.pole([x,floor+1.366,p],[x,floor+1.477,p],.11,m.steel,0xb69361,9,.068,true)
   }
  }
 }
 for(let sign of [-1,1]){
  let p=z+sign*.647
  for(let h of [-.113,.551,1.103]){
   for(let i=0;i<12;i++){
    let a=i/12,b=(i+1)/12
    const xa=mix(x0+.091,x1-.091,a),xb=mix(x0+.091,x1-.091,b)
    cable(w,q,m,[xa,path(a)+h,p],[xb,path(b)+h,p],.011,h>.8?.036:.028,0xb78956,2,'Канат над чащей',h>.8)
   }
  }
 }
 // The vine slackens naturally below the walkway.
 for(let j=0;j<2;j++){
  let a=[x0,14.756,z-.614+j*1.173],b=[x1,top-.279,z-.614+j*1.173]
  cable(w,q,m,a,b,1.921+j*.181,.041,0x88643c,18,'Страховочный канат')
 }
}
function scaffolding(w,q,m){
 porch(w,q,m,24.64,33.58,25.126,35.142,hp,46)
 porch(w,q,m,45.2,49.633,25.784,30.237,top,21)
 railing(w,q,m,24.811,33.397,25.29,hp,4,true)
 railing(w,q,m,24.811,33.397,34.978,hp,4)
 railing(w,q.cloneAt(24.791,34.934,PI*.5),m,0,9.667,0,hp,4)
 railing(w,q.cloneAt(33.413,34.942,PI*.5),m,0,5.872,0,hp,3)
 railing(w,q.cloneAt(33.413,26.937,PI*.5),m,0,1.597,0,hp,1)
 railing(w,q,m,45.326,49.544,25.921,top,2)
 railing(w,q,m,45.326,49.544,30.092,top,2)
 railing(w,q.cloneAt(49.503,30.142,PI*.5),m,0,4.217,0,top,2)
}


function wall(w,q,m,width,openings,next){
 const mid=hp+1.192,h=2.384
 const left=-width*.5,right=width*.5
 const gaps=openings.slice().sort((a,b)=>a[0]-b[0])
 // Clapboard courses stop at every opening, with deep reveals inside.
 function panel(x0,x1,y0,y1){
  const x=(x0+x1)*.5,span=x1-x0
  if(span<.004||y1-y0<.004)return
  const height=y1-y0
  solid(w,q,x,(y0+y1)*.5,-.024,span,height,.112,m.timber,0xb4c8c9)
  for(let j=0;j<17;j++){
   const a=Math.max(hp+j*h/17,y0),b=Math.min(hp+(j+1)*h/17,y1)
   if(b-a<.007)continue
   let col=tint(0xa0764e,0xf2ca91,next()*.871)
   q.box(x,(a+b)*.5,.038,span-.001,b-a-.003,.044,m.plywood,col)
   q.box(x,a+.009,.064,span-.001,.012,.019,m.plywood,C(col).multiplyScalar(.763))
  }
 }
 let prior=left
 for(let [x,span,bottom,high,shade=false] of gaps){
  const a=x-span*.5,b=x+span*.5
  panel(prior,a,hp,hp+h)
  panel(a,b,hp,bottom)
  panel(a,b,high,hp+h)
  prior=b
  for(let i of [-1,1]){
   const xx=x+i*(span*.5+.043)
   q.box(xx,(bottom+high)*.5,.046,.094,high-bottom+.167,.227,m.paint,0xcdca9b)
   q.box(xx,(bottom+high)*.5,.164,.021,high-bottom+.161,.012,m.paint,0x447675)
   q.box(xx,(bottom+high)*.5,-.097,.078,high-bottom+.142,.059,m.plywood,0xe3bd8e)
  }
  q.box(x,high+.052,.047,span+.211,.118,.231,m.paint,0xe1cfab)
  q.box(x,high+.108,.076,span+.271,.051,.264,m.paint,0x4c8576)
  if(bottom>hp+.01){
   solid(w,q,x,bottom-.041,.076,span+.231,.081,.422,m.plywood,0xe7c99c)
   w.perch(q.point(a+.041,bottom,.217),q.point(b-.041,bottom,.217),'Подоконник домика')
   q.box(x,bottom-.131,.078,span+.164,.098,.174,m.paint,0x47645a)
   if(shade){
    for(let side of [-1,1]){
     if(!Array.isArray(shade)||!shade.includes(side))continue
     const frame=q.cloneAt(x+side*(span*.5+.096),.181,-side*(.043+next()*.187))
     let h=high-bottom-.041,w=span*.497
     const cx=w*.5*side,cy=(bottom+high)*.5
     frame.box(cx,cy,.0,w,h,.052,m.paint,0x294743)
     for(let j=0;j<12;j++){
      const y=bottom+.086+(j+.5)*(h-.117)/12
      frame.box(cx,y,.037,w-.093,(h-.14)/12-.008,.037,m.paint,tint(0x246557,0x619985,next()))
     }
     for(let a of [-1,1]){
      frame.box(cx+a*(w*.5-.028),cy,.014,.06,h+.017,.089,m.paint,0x407863)
      frame.box(cx,cy+a*(h*.5-.031),.029,w,.066,.099,m.paint,0x3c7161)
      frame.box(side*.034,cy+a*(h*.5-.131),.076,.193,.037,.028,m.steel,0x394235)
     }
     frame.pole([2*cx-side*.079,cy,.037],[2*cx-side*.079,cy,.119],.021,m.steel,0xcc9960,10,.025,true)
    }
   }
  }
 }
 panel(prior,right,hp,hp+h)
 for(let xx of [left+.026,right-.026])q.box(xx,mid,.003,.137,h+.024,.193,m.plywood,0xa27242)
 q.box(0,hp+h-.058,-.027,width+.119,.147,.225,m.plywood,0xf0c18d)
 q.box(0,hp+.057,-.061,width+.071,.114,.099,m.plywood,0x84623e)
}
function gable(q,m){
 const half=2.554,y=17.379
 const z=.017
 q.shape(-half,half,2,[-.082,.088],x=>y+.013+1.521*(1-Math.abs(x)/half),()=>y,m.timber,0xf5d29f)
 for(let i=-11;i<=11;i++){
  const x=i*.213
  const h=1.514*(1-Math.abs(x)/half)
  q.box(x,y+h*.5,.094,.189,h,.059,m.plywood,i%2?0xca9567:0xdfb988)
 }
 for(let sign of [-1,1]){
  q.pole([0,18.74,.174],[sign*2.228,17.368,.174],.073,m.plywood,0x8d6641,5)
 }
 q.box(0,17.389,.111,5.297,.172,.184,m.plywood,0xd8a373)
 const size=.283
 q.pole([0,18.083,.122],[0,18.083,.203],size,m.paint,0x3c6259,28,size,true)
 q.pole([0,18.083,.194],[0,18.083,.222],size-.04,m.steel,0x212622,28,size-.04,true)
 for(let j=-3;j<=3;j++){
  const dy=j*.063,w=Math.sqrt(.232*.232-dy*dy)*2
  q.box(0,18.083+dy,.227,w,.029,.027,m.paint,0x997955)
 }
}
function corrugated(w,q,m){
 const cy=18.998,half=3.082,fall=1.826,z0=29.582,z1=34.893
 const span=z1-z0,center=.5*(z0+z1)
 for(let sign of [-1,1]){
  const edge=sign*half
  const rail=q.cloneAt(29.024,0)
  function node(u,v,h=0){return rail.point(edge*u,cy-u*fall+h,mix(z0,z1,v))}
  // Long folded zinc sheets, staggered seams and isolated patches of oxide.
  const strips=49
  for(let j=0;j<strips;j++){
   const a=j/strips,b=(j+1)/strips
   const t=.5*(a+b)
   const color=j%12===1?0x84624f:0x657976
   for(let [v0,v1,h0,h1] of [[a,t,.009,.034],[t,b,.034,.009]]){
    const l=sign<0?v0:v1,r=sign<0?v1:v0,lh=sign<0?h0:h1,rh=sign<0?h1:h0
    rail.quad(m.oxidized,color,node(0,l,lh),node(1,l,lh),node(1,r,rh),node(0,r,rh),[0,l*2.018,1.333,l*2.018,1.333,r*2.018,0,r*2.018])
    rail.quad(m.oxidized,0x91735f,node(1,l,lh),node(1,l,-.079),node(1,r,-.079),node(1,r,rh))
   }
  }
  // Interior boards with exposed supporting joists.
  for(let k=0;k<13;k++){
   let u=k/13,v=(k+1)/13-.0017
   const a=sign<0?1:0,b=1-a
   rail.quad(m.timber,0xb88952,node(u,a,-.069),node(v,a,-.069),node(v,b,-.069),node(u,b,-.069))
   let h=(u+v)*.5
   w.hit(29.024+edge*h,cy-fall*h-.017,center,half/13+.009,.166,span)
  }
  for(let k=0;k<=7;k++){
   const z=mix(z0,z1,k/7)
   rail.pole([0,cy-.151,z],[edge,cy-fall-.153,z],.083,m.plywood,0xdab27f,6)
  }
  rail.box(edge*.997,cy-fall-.061,center,.095,.213,span+.069,m.plywood,0xcd9763)
  w.perch(rail.point(edge,cy-fall+.031,z0+.127),rail.point(edge,cy-fall+.031,z1-.127),'Край жестяной крыши')
  for(let z of [z0-.034,z1+.034]){
   rail.pole([0,cy-.076,z],[edge,cy-fall-.091,z],.132,m.paint,0x48746b,5,.122,true)
   rail.pole([0,cy+.021,z],[edge,cy-fall+.017,z],.038,m.paint,0xe6dbac,6,.038,true)
  }
 }
 q.pole([29.024,cy,z0-.173],[29.024,cy,z1+.173],.123,m.oxidized,0x725745,12,.123,true)
 w.perch([29.024,cy+.123,z0+.062],[29.024,cy+.123,z1-.073],'Конёк домика')
 w.hit(29.024,cy+.021,center,.199,.204,span+.127)
}
function cabin(w,q,m,next){
 const front=q.cloneAt(29.024,30.312,PI),back=q.cloneAt(29.024,34.284,0)
 wall(w,front,m,5.111,[[-1.684,1.123,15.798,16.959,[1]],[.028,1.217,15,17.092],[1.787,1.082,15.798,16.959,[-1]]],next)
 wall(w,back,m,5.111,[[.229,1.859,15.896,16.941,[-1,1]]],next)
 wall(w,q.cloneAt(26.469,32.298,-PI*.5),m,3.983,[[-.317,1.639,15.738,16.961,[-1,1]]],next)
 wall(w,q.cloneAt(31.579,32.298,PI*.5),m,3.983,[[.361,1.317,15.884,16.967,[-1,1]]],next)
 gable(front,m);gable(back,m)
 corrugated(w,q,m)
}


function trees(w,q,m,b,f,next){
 const g=w.g
 const sprays=[]
 for(let [x,z,wide,last] of [[32.919,34.119,1.291,14.593],[25.489,31.052,.663,13.728],[48.431,28.879,.913,15.579]]){
  const y=w.terrain(x,z)-.576
  let reach=last-y,i=x>40?1:0
  let dx=next()*.791,dz=.531-next()*.337
  const p=[[x+.819*wide,y,z+.492],[x-.183,y+reach*.31,z+.216],[x+.266,y+reach*.684,z-.153],[x,last,z]]
  const trunk=limb(g,f.bark,p,wide,wide*.694,{n:29,sides:17,ridges:.217,seed:97421+i*12,rep:1.04,root:.364})
  solidLimb(w,trunk,6,.714)
  rootFan(w,g,f,x+.731*wide,y,z+.476,wide*2.673,5841+i*137,8,4.372,true)
  for(let j=0;j<3;j++){
   let a=TAU*j/3+.381
   let point=[x+1.392*Math.cos(a)*wide,last+.111,z+1.697*wide*Math.sin(a)]
   const branch=limb(g,f.bark2,[trunk.path.getPointAt(.511+.13*next()),[x+.916*wide*Math.cos(a),last-1.461,z+1.018*wide*Math.sin(a)],point],.424*wide,.171*wide,{n:11,sides:10,rep:1.084})
   solidLimb(w,branch,2)
  }
  if(x<26)continue
  const y1=x>40?16.311:15.043
  const upper=limb(g,f.bark,[[x,last-.763,z],[x,y1+.412,z],[x+.184*dx,y1+2.196,z+.391*dz],[x+dx,y1+4.718,z+1.669*dz],[x+dx+.587,y1+7.866,z+dz+.237],[x+.321,y1+10.81,z-.551]],wide*.787,wide*.257,{n:23,sides:14,ridges:.177,seed:i*71+118,rep:1.133})
  solidLimb(w,upper,6)
  for(let k=0;k<11;k++){
   const a=2.4*k+.471,length=3.944+next()*4.661
   const start=upper.path.getPointAt(.478+next()*.457)
   const t=V(Math.cos(a)*length,.937+next()*2.583,Math.sin(a)*length)
   const mid=start.clone().addScaledVector(t,.481)
   mid.y-=.451
   const end=start.clone().add(t)
   const stop=end.clone().add(V(.671*next(),1.394+next()*.816,-.461*next()))
   const palm=limb(g,f.bark2,[start,mid,end,stop],wide*.294,.067,{n:14,sides:8,seed:1983+k})
   solidLimb(w,palm,4,.707)
   if(k%3===0)hangingVine(g,f,mid.toArray(),1.879+next()*3.771,k*451+21,.713)
   for(let m=0;m<3;m++){
    let s=1.173+next()*1.157
    sprays.push({x:stop.x+.939*Math.cos(2.399*m),y:stop.y+.637*next(),z:stop.z+.932*Math.sin(2.399*m),sx:s,sy:s*(.727+next()*.391),sz:s*.917,ry:TAU*next(),color:tint(0x3c6e3c,0x97c05d,next())})
   }
   if(k%3===1)epiphyte(g,b,mid.toArray(),.483+next()*.542,next,0x79b438,9)
  }
 }
 canopy(w,f,sprays,2,false,92)
 for(let [a,b] of [
  [[25.672,9.748,31.147],[24.91,14.682,25.318]],[[25.719,10.291,31.041],[28.911,14.548,25.311]],
  [[25.473,9.633,31.039],[24.814,14.705,34.91]],[[32.841,9.228,34.061],[33.316,14.637,25.312]],
  [[32.785,11.181,34.123],[28.911,14.564,25.311]],[[48.441,11.548,28.876],[45.277,15.941,25.926]],
  [[48.471,11.61,28.873],[45.317,15.98,30.051]],[[48.463,12.974,28.968],[49.434,15.979,25.966]]
 ]){
  q.pole(a,b,.166,m.plywood,0xbd8751,7,.133,true)
  for(let [x,y,z] of [a,b])q.pole([x,y-.098,z],[x,y+.099,z],.202,m.steel,0x75563c,9,.194,true)
 }
 for(let [x,y,z,r] of [[32.919,16.219,34.119,.927],[48.431,17.023,28.881,.611],[25.487,11.386,31.044,.484]]){
  for(let j=0;j<5;j++)circ(g,x,y+.038*j,z,r,.024,0x8d6841,24)
 }
 scenery(w,'Vine',[[25.044,14.963,25.141,.391,1.407],[33.596,14.979,29.37,1.73,.947],[29.816,14.983,35.138,.731,1.11],[45.118,16.305,26.097,2.131,1.27],[49.63,16.287,28.628,1.571,.917]],{wind:.084,distance:49})
 scenery(w,'Monstera',[[25.346,14.997,34.121,1.35,.894],[32.647,14.992,33.397,.334,.797],[49.012,16.309,29.467,1.388,.571]],{wind:.051,distance:46})
}
function stringLights(w,q,m){
 let wires=[
  [[24.816,17.496,25.291],[33.418,17.38,25.289],.721,16],
  [[33.418,17.381,25.294],[45.269,18.428,25.921],1.332,21],
  [[45.269,18.431,25.921],[49.493,18.426,25.921],.492,8],
  [[24.817,17.492,25.296],[24.831,17.931,34.927],.913,14]
 ]
 let seen=new Set()
 for(let [a,b,sag,count] of wires){
  cable(w,q,m,a,b,sag,.014,0x38251c,count,'Гирлянда')
  for(let p of [a,b]){
   if(seen.has(p[0].toFixed(1)+','+p[2].toFixed(1)))continue
   seen.add(p[0].toFixed(1)+','+p[2].toFixed(1))
   const low=p[0]>40?top:hp
   q.pole([p[0],low,p[2]],p,.055,m.plywood,0xc48a53,10,.041,true)
   w.hit(p[0],(p[1]+low)*.5,p[2],.082,p[1]-low,.082)
  }
  for(let i=1;i<count;i++){
   const t=i/count
   const x=mix(a[0],b[0],t),y=mix(a[1],b[1],t)-4*t*(1-t)*sag,z=mix(a[2],b[2],t)
   q.pole([x,y,z],[x,y-.092,z],.026,m.steel,0x382d1c,7,.039,true)
   q.pole([x,y-.093,z],[x,y-.154,z],.031,m.lit,0xffebbb,8,.049,true)
   q.pole([x,y-.154,z],[x,y-.191,z],.049,m.lit,0xffe6ae,8,.017,true)
   if(i%4===0)glow(w.g,x,y-.133,z,.419,0xffb44f,.393)
  }
 }
}
function ladder(w,q,m){
 const x=24.673,z=27.311
 const y=w.terrain(x,z)-.221
 const ladder=meshFace(x-.422,z,-1,0,.554,y+.255,15.137,'Верёвочная лестница','rope')
 ladder.slope=-.387/(14.964-y)
 ;(w.climbFaces??=[]).push(ladder)
 for(const edge of [-1,1])q.pole([x-.38,y,z+edge*.18],[x,15.08,z+edge*.18],.016,m.plywood,0xb78755,6,.016,true)
 for(let s of [-1,1])q.pole([x-.381,y,z+s*.283],[x,15.274,z+s*.283],.063,m.plywood,0x976742,7,.051,true)
 const n=Math.ceil((15-y)/.349)
 for(let j=1;j<n;j++){
  let t=j/n,y1=mix(y,14.964,t),x1=x-.387*(1-t)
  q.pole([x1,y1,z-.281],[x1,y1,z+.281],.037,m.plywood,0xe4b577,7)
  if(j%2===0)w.perch([x1,y1+.037,z-.241],[x1,y1+.037,z+.241],'Верёвочная лестница')
 }
 for(let side of [-1,1]){
  let x0=46.463+side*.96
  q.pole([x0,16.3,29.949],[x0,19.101,29.949],.077,m.plywood,0xc99762,8,.069,true)
  w.hit(x0,17.649,29.949,.127,2.801,.133)
 }
 q.pole([45.226,18.866,29.949],[47.654,18.866,29.949],.056,m.plywood,0xcb9b6e,10,.056,true)
 w.perch([45.627,18.922,29.949],[47.297,18.922,29.949],'Смотровой шест')
}
export function post(w,b,f){
 const q=new Panorama(),m=postMaterials(),next=rng(5458)
 scaffolding(w,q,m)
 cabin(w,q,m,next)
 bridge(w,q,m,next)
 trees(w,q,m,b,f,next)
 stringLights(w,q,m)
 ladder(w,q,m)
 furniture(w,q,m,next)
 q.flush(w.g,{name:'Пост на дереве'})
}

function desk(w,q,m,x,y,z,width,depth){
 const h=.783
 solid(w,q,x,y+h-.039,z,width,.078,depth,m.plywood,0xe6bb89)
 for(let s of [-1,1]){
  q.box(x,y+h-.122,z+s*(depth*.5-.071),width-.113,.147,.051,m.plywood,0xb48053)
  q.box(x+s*(width*.5-.079),y+.204,z,.048,.057,depth-.109,m.plywood,0xb27e59)
  for(let j of [-1,1]){
   let xx=x+s*(width*.5-.076),zz=z+j*(depth*.5-.067)
   solid(w,q,xx,y+.352,zz,.077,.709,.07,m.plywood,0xb78553)
   ao(w.g,xx,y+.003,zz,.318,.296,.493)
  }
 }
 ao(w.g,x,y+.002,z,width*1.326,depth*1.497,.389)
}
function board(w,q,m){
 const g=w.g
 const frame=group(g,31.399,16.341,33.42)
 frame.rotation.y=-PI*.5
 block(frame,0,0,0,1.281,.932,.059,m.oak,1.137,.016)
 box(frame,0,0,.026,1.243,.9,.023,m.iron)
 plane(frame,0,0,.041,1.211,.856,mat(0xf7f0cf,.844,.036,{map:routeMap()}))
 for(let x of [-.526,.526])for(let y of [-.386,.386]){
  disk(frame,x,y,.047,.014,.011,m.brass,11)
  disk(frame,x,y,.052,.011,.011,y<0?0x732811:0x174439,11)
 }
 w.hit(31.408,16.32,33.431,.144,.97,1.329)
}
function furniture(w,q,m,next){
 const g=w.g
 const prop=(id,sites,d=33)=>scenery(w,id,sites,{distance:d})
 desk(w,q,m,29.112,15,33.738,2.056,.793)
 desk(w,q,m,46.663,top,29.588,1.593,.632)
 board(w,q,m)
 prop('Bed',[[27.264,15,32.939,PI,.989]],39)
 w.hit(27.259,15.278,32.938,.996,.556,2.108)
 w.hit(27.271,15.694,33.963,.991,.427,.102)
 ao(g,27.266,15.003,32.916,1.843,3.241,.611)
 prop('Sleep',[[27.319,15.585,32.812,.284,.911],[25.884,15,31.078,.714,1.05]])
 prop('Chair',[[28.78,15,33.114,2.921],[46.061,top,28.939,2.612]],37)
 w.hit(28.78,15.231,33.114,.429,.462,.45)
 w.hit(28.787,15.659,32.921,.424,.419,.061)
 w.hit(46.061,top+.229,28.939,.383,.458,.393)
 for(let [x,y,z] of [[28.78,15,33.114],[46.061,top,28.939]])ao(g,x,y+.003,z,.917,.87,.509)
 prop('Open',[[28.878,15.784,33.633,2.938,1.182],[46.856,17.101,29.434,-2.967,1.038]])
 prop('Compass',[[29.161,15.786,33.674,-2.966,1.234],[47.19,17.102,29.722,-2.632,1.21]],24)
 prop('Coffee',[[28.317,15.785,33.914,-1.017,1.1]])
 prop('Bin',[[28.864,15.786,33.972,-1.417,1.17],[46.328,17.101,29.79,1.983,1.25]],27)
 prop('Tin',[[28.482,15.784,33.571,.683,1.281],[46.211,17.101,29.422,1.916,1.23]],27)
 prop('Flowers',[[30.871,15.746,33.659,1.974,.878]],26)
 prop('Lantern',[[29.949,15.784,33.966,2.801,1.291],[46.926,17.101,29.812,.936,.928],[27.388,15.462,30.864,2.391,1.331]],27)
 for(let [x,y,z] of [[29.957,15.931,33.963],[46.926,17.198,29.812],[27.389,15.626,30.864]]){
  glow(g,x,y,z,.467,0xffb657,.439)
  oval(g,x,y,z,.032,.057,.033,0xffb552,10)
  ao(g,x,y-(y>16?.095:y<15.7?.162:.144),z,.274,.234,.474)
 }
 prop('Bag',[[30.737,15,30.789,2.82,.987],[26.108,15,29.159,-1.637,.841]],38)
 w.hit(30.737,15.339,30.789,.462,.678,.294)
 w.hit(26.108,15.296,29.159,.273,.592,.361)
 prop('Rope',[[30.751,15,31.282,.717,1.17],[45.776,16.319,26.578,1.998,1.219],[25.371,15,28.912,-1.087,.949]],38)
 prop('Crates',[[25.236,15,29.481,.136,1.079],[25.383,15,30.142,-.079,1.001],[25.411,15.603,30.132,.311,.781],[30.865,15,33.644,-.043,1.236]],44)
 for(let [x,y,z,size] of [[25.236,15,29.481,.641],[25.383,15,30.142,.599],[25.411,15.603,30.132,.46],[30.86,15,33.644,.746]]){
  w.hit(x,y+size*.5,z,size,size,size);ao(g,x,y+.003,z,1.443*size,1.574*size,.399)
 }
 prop('Sacks',[[25.173,15,30.91,-.231,1.233],[25.78,15,30.592,.413,.871]],36)
 prop('Firewood',[[31.314,15,29.941,-2.97,.873],[30.756,15,29.956,PI,.837]],33)
 prop('Hatchet',[[25.176,15.652,29.428,2.19,.916]],26)
 prop('Books',[[27.749,15.461,30.718,.162,1.141],[30.837,16.116,34.079,PI,1.092],[30.539,16.489,34.075,PI,1.157],
  [30.876,16.488,34.042,3.103,1.116],[30.589,16.858,34.048,3.087,1.019],[30.903,16.858,34.027,3.124,1.033]],31)
 for(let x of [30.257,31.264])solid(w,q,x,16.517,34.053,.052,1.257,.28,m.plywood,0xe0c191)
 for(let j=0;j<4;j++)solid(w,q,30.759,16.094+j*.371,34.045,1.012,.042,.311,m.plywood,0xc59964)
 solid(w,q,27.641,15.421,30.793,.828,.079,.435,m.plywood,0xb79059)
 for(let s of [-1,1])solid(w,q,27.641+s*.343,15.231,30.795,.067,.418,.379,m.plywood,0x69411e)
 solid(w,q,27.688,15.423,30.846,.276,.028,.227,m.plywood,0xd2af75)
 for(let [x,z,a,b] of [[25.191,29.943,1.569,2.339],[25.911,29.218,.961,.991],[30.757,30.966,1.241,1.128],[31.067,29.981,1.721,1.216],[27.63,30.82,1.297,.941]]){
  ao(g,x,15.005,z,a,b,.478)
 }
 // Warm pool of light on the table and the top edges of the field books.
 const lamp=group(g,28.997,17.099,32.273)
 rod(lamp,[0,.416,0],[0,1.811,0],.012,m.iron,7)
 const shade=metal(0x38604e,.384,.472);shade.side=T.DoubleSide
 profile(lamp,0,0,0,[[.237,.081],[.281,.126],[.251,.172],[.213,.194],[.154,.232],[.101,.316],[.099,.372],[.049,.383]],shade,24)
 circ(lamp,0,.126,0,.281,.011,m.brass,28)
 oval(lamp,0,.077,0,.078,.093,.078,mat(0xfff0c4,.281,.06,{emissive:0xffbf62,emissiveIntensity:1.87}),15)
 glow(lamp,0,.051,0,.967,0xffb548,.579)
 glow(lamp,0,-.279,0,1.574,0xffb452,.126)
 enamel(g,m,'КРОНА','ПОСТ НАБЛЮДЕНИЯ',29.021,17.613,30.046,1.517,.456,'dark',PI,.084)
 for(let x of [28.438,29.625])q.pole([x,17.826,30.083],[x,18.037,30.078],.018,m.steel,0x675436,7)
 for(let s of [-1,1]){
  let x=29.024+s*3.072
  q.pole([x,17.035,29.618],[x,17.035,34.921],.087,m.oxidized,0x83938a,9,.079,true)
  q.pole([x,17.031,34.228],[x,16.719,34.233],.061,m.oxidized,0xb08a59,9)
  q.pole([x,16.719,34.233],[x-s*.394,16.409,34.222],.061,m.oxidized,0xba915e,9)
  q.pole([x-s*.394,16.409,34.222],[x-s*.384,15.22,34.225],.061,m.oxidized,0x9c8b70,9)
 }
 for(let [x,z,dx,dz] of [[28.324,33.913,.356,.371],[28.48,33.57,.197,.207],[28.866,33.972,.394,.268],[28.877,33.633,.623,.448],[29.165,33.678,.188,.331]]){
  ao(g,x,15.785,z,dx,dz,.621)
 }
 for(let [x,z,dx,dz] of [[46.856,29.434,.529,.394],[47.19,29.72,.213,.384],[46.321,29.791,.48,.297],[46.211,29.421,.213,.149]]){
  ao(g,x,17.103,z,dx,dz,.54)
 }
 ao(g,30.891,15.749,33.651,.391,.47,.617)
 ao(g,27.284,15.058,32.91,1.676,2.93,.414)
 blueFeather(g,29.212,15.79,33.926,.304,-.849)
}
