import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,ease,grain,metal,nest,particles,profile,saturate,smooth,tile} from './details'
import {blade,frond,palm} from './botany'
import {branchlet,canopy,foliated,instances,leafMaterial,spray,woods} from './canopy'
import {fbm,noise} from './land'
import {wildNest} from './wildNest'

// Parallel transport around a curved centre line. Fluting and bark scales
// follow the length of the limb, including around the major forks.
export function limb(g,m,points,r0,r1,{n=16,sides=10,seed=13,ridges=.137,rep=1.654,cap=false,twist=.29,root=.0,bend=0}={}){
 const path=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)))
 const length=path.getLength(),frames=path.computeFrenetFrames(n,false)
 const centers=path.getSpacedPoints(n)
 let radius=v=>typeof r0==='function'?r0(v):mix(r0,r1,v)
 let base=radius(0)*TAU/rep
 let geo=stitch(grid(sides,n,(u,v,i,j)=>{
  let a=u*TAU+twist*Math.sin(v*3.533+seed)
  let scale=1+ridges*(.541*Math.sin(7*a+seed)+.341*Math.sin(13*a+seed+v*7)+.187*noise(i*.51+seed,v*7.18))
  let foot=ridges*Math.sin(6*a+.41)*root*Math.exp(-v*9.13)
  let r=radius(v)*(scale+foot)
  let q=centers[j].clone().addScaledVector(frames.normals[j],Math.cos(a)*r).addScaledVector(frames.binormals[j],Math.sin(a)*r)
  q.y+=bend*r*Math.sin(a)
  return {p:q,uv:[u*base,v*length/rep]}
 }),sides,n)
 const node=mesh(g,geo,m)
 if(cap){
  let center=centers[n]
  let points=[]
  for(let j=0;j<sides;j++){
   points.push(V().fromBufferAttribute(geo.attributes.position,(sides+1)*n+j))
  }
  let ring=tile('trunk-rings',(ctx,w,h)=>{
   const next=rng(3717)
   ctx.fillStyle='#c4874a';ctx.fillRect(0,0,w,h)
   ctx.translate(w*.5,h*.5)
   for(let t=0;t<112;t++){
    let r=t*w*.00541
    ctx.strokeStyle=t%3===0?'#5835226b':'#f9da994b'
    ctx.lineWidth=.41+next()*1.712
    ctx.beginPath()
    for(let a=0;a<=TAU+.051;a+=.048){
     let x=r*(.981+.036*Math.sin(a*2)+.008*next()),y=r*(1+.021*Math.sin(a*4))
     ctx.lineTo(x*Math.cos(a),y*Math.sin(a))
    }
    ctx.stroke()
   }
   for(let k=0;k<16;k++){
    let a=next()*TAU
    ctx.strokeStyle='#60341ccb';ctx.lineWidth=.78+next()*1.13
    ctx.beginPath();ctx.moveTo(.572*w*Math.cos(a),.572*h*Math.sin(a))
    let r=.071+next()*.368
    ctx.lineTo(w*r*Math.cos(a-.017),h*r*Math.sin(a+.017));ctx.stroke()
   }
  },512)
  const disc=grid(sides,1,(u,v,i)=>{
   const p=center.clone().lerp(points[i%sides],v)
   return {p,uv:[.5+.491*v*Math.cos(TAU*u),.5+.491*v*Math.sin(TAU*u)]}
  },true)
  mesh(g,disc,mat(0xf4dbb1,.923,.001,{map:ring,side:T.DoubleSide}))
 }
 return {path,node,radius}
}
// Conservative stepped colliders let a bird perch on long branches. Small
// twigs and leaves stay permeable, even in the dense canopy.
export function solidLimb(w,branch,count=5,rFactor=.81){
 let {path,radius}=branch
 for(let j=0;j<count;j++){
  let u=(j+.5)/count
  let a=path.getPointAt(j/count),b=path.getPointAt((j+1)/count)
  let p=a.clone().lerp(b,.5),r=radius(u)
  let x=Math.abs(a.x-b.x),y=Math.abs(a.y-b.y),z=Math.abs(a.z-b.z)
  let flat=rFactor*1.853*r
  w.hit(p.x,p.y,p.z,x+flat,y+flat,z+flat)
  if(Math.hypot(x,z)>.401&&y<.403*Math.hypot(x,z)&&p.y>2.5&&r<.53){
   const h=p.y+(y+flat)*.5
   w.perch([a.x,h,a.z],[b.x,h,b.z],'Ветка капока')
  }
 }
}
export function rootFan(w,g,f,x,y,z,h,seed=83,n=8,dist=3.671,collide=false){
 const next=rng(seed)
 for(let i=0;i<n;i++){
  let a=i*TAU/n+next()*.373,l=dist*(.651+next()*.549)
  const forward=V(Math.cos(a),0,Math.sin(a)),side=V(-Math.sin(a),0,Math.cos(a))
  let off=next()*.47-.234
  let b=V(x,0,z)
  const at=u=>{
   let p=b.clone().addScaledVector(forward,l*u).addScaledVector(side,off*l*u*u)
   p.y=w.rawTerrain(p.x,p.z)
   return p
  }
  const near=at(.15),mid=at(.45),outer=at(.77),end=at(1)
  near.y=Math.max(near.y+.39,y+h*(.723+next()*.286))
  mid.y+=h*(.226+next()*.239)
  outer.y+=.213;end.y-=.189
  let k=.207+next()*.112
  let root=limb(g,f.bark,[near,mid,outer,end],h*k,.071,{n:11,sides:8,seed:i+337,rep:1.371,root:.817})
  if(collide&&i%2===0)solidLimb(w,root,4,.711)
  if(h>1.74){
   // Thin lateral webs give the kapok its characteristic buttress roots.
   const profile=grid(14,6,(u,v)=>{
    const t=.082+.913*u,q=at(t)
    const floor=q.y-.218
    const raised=mix(floor+.012,y+h*1.041,Math.pow(1-u,1.674))+.064*Math.sin(TAU*u)
    q.y=mix(floor,raised,v)
    q.addScaledVector(side,.042*Math.sin(u*TAU+off)*v)
    return {p:q,uv:[u*l/1.114,v*h*.631]}
   })
   const wall=mesh(g,profile,f.bark)
   wall.castShadow=true
  }
 }
}
export function liana(g,f,base,end,bow,seed=41,n=21,leaves=true){
 const next=rng(seed)
 let a=V(...base),b=V(...end),v=b.clone().sub(a)
 let s=V(-v.z,0,v.x).normalize()
 let steps=Array.from({length:7},(_,i)=>{
  let u=i/6,p=a.clone().lerp(b,u)
  p.y-=4*bow*u*(1-u)
  p.addScaledVector(s,Math.sin(u*PI)*Math.sin(u*TAU)*.175)
  return p
 })
 const branch=limb(g,f.bark,steps,.034,.025,{n,sides:5,seed,rep:.53})
 if(leaves){
  let count=Math.min(31,Math.floor(branch.path.getLength()/.341))
  for(let i=1;i<count;i++){
   if(next()>.781)continue
   let q=branch.path.getPointAt(i/count)
   let len=.084+next()*.234
   spray(g,f.leaf,q.toArray(),i*2.399,len,len*.511,.47+next()*.337,1.126+next()*.376,0xd4f2ad,3+i%2,1)
  }
 }
 return branch.path
}
export function hangingVine(g,f,base,length,seed=88,dense=1){
 const next=rng(seed)
 const a=V(...base)
 let phase=next()*TAU
 const at=u=>{
  let v=u*length
  return a.clone().add(V(.137*Math.sin(v*2.13+phase),-v,.167*Math.cos(v*1.64)))
 }
 const n=Math.ceil(length*3)+4
 let path=Array.from({length:n},(_,i)=>at(i/(n-1)))
 const l=limb(g,f.bark2,path,.021,.008,{n,sides:5,rep:.397})
 let count=Math.floor(length*7*dense)
 for(let j=0;j<count;j++){
  let u=(j+next()*.62)/count,t=at(u)
  let size=.163+next()*.139+.087*Math.cos(u*PI)
  let hue=tint(0xa5cf81,0xe7f5a2,next()).multiplyScalar(.837+next()*.713)
  spray(g,f.leaf,t.toArray(),j*2.399+phase,size,size*.624,-.08+next()*.914,1.427,hue,3+j%2,1)
 }
}
export function epiphyte(g,b,point,size,next=rng(844),tone=0x72a53a,n=13,quality=0){
 for(let i=0;i<n;i++){
  let a=i*2.399+next()*.241,k=i/n
  let len=size*(.691+next()*.476)*(1-.297*k)
  let width=len*(.066+next()*.068)
  let color=tint(tone,k>.717?0xcad943:0x478629,next()*.328)
  blade(g,b,point,a,len,width,.351+1.149*k,.889+next()*.971,color,3,next(),quality)
 }
}
function perch(w,b,f,g){
 // The spawn perch is almost level across all four possible starting places.
 const bark=f.bark2
 const geo=stitch(grid(29,51,(u,v)=>{
  let x=-6.37+v*10.804
  let a=TAU*u
  let left=smooth((-x-1.79)*.206),right=smooth((x-1.93)*.381)
  let k=.673+left*.358-right*.171
  let rad=k*(1+.026*Math.sin(9*a+x*.293)+.028*noise(x*1.574,Math.sin(a)*1.471))
  let y=3.477+rad*Math.cos(a)-.547*left-.367*right
  if(Math.abs(x)<2.211&&Math.cos(a)>.819)y=mix(y,4.15,smooth((Math.cos(a)-.82)*6.731))
  let z=12+rad*Math.sin(a)+left*.784+right*.283
  return {p:[x,y,z],uv:[u*2.22,v*6.418]}
 }),29,51)
 mesh(g,geo,bark)
 w.hit(0,3.629,12,4.27,1.042,.746)
 w.perch([-2.06,4.15,12],[2.06,4.15,12],'Ветка над протокой')
 // Here the crown is flattened to a walking surface, 74 cm across.
 if(w.perches?.length)w.perches.at(-1).broadTop=true
 w.hit(-3.114,3.414,12.063,1.976,1.164,.928)
 w.hit(-4.845,3.177,12.241,1.799,1.192,1.119)
 w.hit(3.17,3.453,12.134,2.071,.941,.879)
 let cap=limb(g,bark,[[4.083,3.147,12.247],[4.434,3.113,12.282],[4.731,3.172,12.358]],.553,.489,{n:5,sides:19,cap:true,rep:1.37})
 let next=rng(5683)
 for(let side of [-1,1]){
  let root=side<0?[-2.42,3.751,11.983]:[2.613,3.623,12.122]
  let p=[root[0]+side*.841,4.608,12.491]
  limb(g,bark,[root,p,[p[0]+.393*side,5.11,12.548]],.258,.133,{n:8,sides:9,cap:true})
  for(let j=0;j<4;j++){
   let x=side*(1.863+next()*1.418)
   epiphyte(g,b,[x,3.956,11.734+next()*.374],.413+next()*.628,next,j%2===0?0x538635:0x799331,11,1)
  }
  for(let j=0;j<5;j++){
   let x=side*(2.13+next()*1.797)
   hangingVine(g,f,[x,3.757,11.716],.496+next()*2.684,797+j+(side<0?11:0))
  }
 }
 for(let j=0;j<8;j++){
  let x=-1.891+next()*3.817
  const v=[x,3.843,11.503]
  let len=.167+next()*.219
  spray(g,f.fern,v,TAU*next(),len,len*.24,.819,1.927,0xe1eab4,2,1,next()*.281)
 }
 const wood=limb(g,f.bark,[[-6.242,.262,12.941],[-6.411,3.218,12.931],[-6.141,6.683,12.741],[-5.328,10.634,11.934],[-6.12,15.726,10.246]],
 v=>1.13*(1-.797*v)+.361*Math.exp(-v*9),0,{n:35,sides:18,root:.941,seed:64})
 solidLimb(w,wood,5,.741)
 rootFan(w,g,f,-6.242,.75,12.941,2.416,1443,7,3.991)
 return wood.path
}
function nestTree(w,b,f,g,crowns){
 const next=rng(9917)
 const bark=f.bark
 const base=V(1.179,0,-13.393),floor=w.terrain(base.x,base.z)
 const trunk=limb(g,bark,[[1.179,floor-.716,-13.393],[1.344,3.568,-13.589],[.927,6.16,-13.48],[1.627,9.016,-13.811],
 [2.221,11.853,-14.263],[1.837,15.109,-15.594],[2.583,17.49,-15.087]],
 v=>1.27*(1-.728*v)+.914*Math.exp(-v*9)+.147*Math.sin(v*TAU*.633),0,{n:49,sides:28,root:1.327,twist:.268,seed:191,rep:2.116})
 solidLimb(w,trunk,8,.701)
 rootFan(w,g,f,base.x,floor,base.z,4.121,293,12,5.515,true)
 const support=limb(g,bark,[[1.114,4.312,-13.381],[.769,5.167,-12.184],[.114,5.476,-10.186],[-.697,5.769,-9.076],[-2.604,6.341,-8.414],[-3.171,7.11,-8.334]],.784,.123,{n:26,sides:17,rep:1.381,seed:24,cap:true})
 const fork=limb(g,bark,[[.317,5.219,-11.482],[.511,5.453,-10.371],[1.3,5.812,-9.271],[2.499,6.372,-8.637],[2.911,7.337,-8.652]],.518,.079,{n:22,sides:13,rep:1.293,cap:true})
 solidLimb(w,support,8,.642);solidLimb(w,fork,6,.63)
 const rear=limb(g,bark,[[1.177,6.268,-13.585],[.642,6.696,-15.288],[.212,7.691,-16.027],[1.13,8.62,-16.949],[3.193,8.833,-17.114]],.391,.127,{n:18,sides:11,seed:43})
 solidLimb(w,rear,5,.66)
 // Broad woven nest with a deep centre; the rim is a ring of short colliders,
 // leaving the interior open for multiple parrot species at the same time.
 const n=group(g,0,5.994,-10)
 wildNest(w,n,f)
 for(let side of [-1,1]){
  let stem=side===1?[2.497,6.372,-8.637]:[-2.604,6.341,-8.414]
  epiphyte(g,b,stem,.763,next,0x60893d,16,1)
  for(let j=0;j<4;j++){
   let at=[stem[0]+next()*.35-.14,stem[1]+next()*.416-.13,stem[2]+.019]
   branchlet(g,f,at,next()*TAU,.651+next()*.531,0xe6efc1,next,1)
  }
  hangingVine(g,f,[stem[0]*.88,6.141,stem[2]-.36],2.22+next()*1.112,side>0?16:12)
 }
 const lamp=glow(w.live,0,6.761,-10,5.11,0xffc656,.41)
 const motes=particles(w,{count:84,origin:[0,7.107,-10],size:[3.527,2.236,3.417],color:0xffdd74,alpha:.92,radius:.065,speed:.336,movement:.433,glimmer:true})
 w.tick((t,dt,s)=>{
  lamp.material.opacity=(s.finished?.086:.207)+.044*Math.sin(t*1.978)
  motes.material.size=s.finished?.08:.063
 })
 for(let i=0;i<11;i++){
  let a=i*2.399+.291,start=.388+i*.047
  let p=trunk.path.getPointAt(start),length=5.017+next()*4.176,dy=4.638+next()*4.713
  let forward=V(Math.cos(a),0,Math.sin(a)),right=V(-forward.z,0,forward.x)
  let mark=(t,k,off=0)=>p.clone().addScaledVector(forward,t*length).addScaledVector(right,off).add(V(0,dy*k,0))
  let q=mark(.421,.369,-.476),end=mark(1,.971,.996)
  const limb1=limb(g,bark,[p,mark(.179,.203,-.12),q,mark(.746,.453,.076),mark(.889,.754,.512),end],
   .598-.014*i,.086,{n:22,sides:11,seed:53+i,rep:1.551})
  solidLimb(w,limb1,4,.522)
  for(let j=0;j<3;j++){
   let side=(j%2?1:-1)
   let at=limb1.path.getPointAt(.34+j*.19)
   let to=at.clone().addScaledVector(right,side*(.971+next()*2.571)).addScaledVector(forward,1.037+next()*1.811)
   to.y+=1.336+next()*3.116
   let mid=at.clone().lerp(to,.51).add(V(.287,-.492,.137))
   limb(g,bark,[at,mid,to],.241,.063,{n:8,sides:7,seed:i+j*81,rep:1.119})
   let scale=1.774+next()*1.237
   crowns.push({x:to.x,y:to.y,z:to.z,ry:a+next(),sx:scale,sy:scale*.819,sz:scale*1.283,color:tint(0x82b853,0xb7cc68,next())})
   if(i<6){
    hangingVine(g,f,mid.toArray(),2.173+next()*4.692,i*19+j,1)
    if(j===0)epiphyte(g,b,mid.toArray(),.833,next,0x799e42,11,0)
   }
  }
  crowns.push({x:end.x,y:end.y,z:end.z,sx:3.221,sy:2.391,sz:3.613,ry:a,color:0xa2c173})
  if(i<7)liana(g,f,q.toArray(),end.toArray(),3.817+next()*1.311,622+i,22,true)
 }
 // Small climbing epiphytes spiral upwards over the original trunk.
 for(let i=0;i<24;i++){
  let a=i*2.399
  let pt=trunk.path.getPointAt(.109+.507*i/23)
  let r=trunk.radius(.109+.507*i/23)*.946
  pt.x+=Math.sin(a)*r;pt.z+=Math.cos(a)*r
  epiphyte(g,b,pt.toArray(),.386+next()*.629,next,i%3===1?0x6b942b:0x88a847,10,0)
 }
 return {trunk}
}
export function greatTrees(w,b,f){
 const g=w.chunk(),crowns=[]
 w.perchTrunk=perch(w,b,f,g)
 w.nestTrunk=nestTree(w,b,f,g,crowns).trunk.path
 canopy(w,f,crowns,4,true,45)
 pack(g)
}
