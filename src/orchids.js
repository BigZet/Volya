import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,ease,grain,metal,nest,particles,profile,saturate,smooth,tile} from './details'
import {seeds} from './shared'
import {blade,frond,palm} from './botany'
import {branchlet,canopy,foliated,instances,leafMaterial,spray,woods} from './canopy'
import {limb,solidLimb,epiphyte,hangingVine} from './jungleWood'
import {stones} from './basin'

const hues=[0xe33983,0xf38eab,0xfa5d88,0xffc85a,0xe14c79]
export function orchidTemplate(b,shade,detail=1){
 const g=group()
 let map=tile('silk-orchid',(c,w,h)=>{
  const next=rng(789)
  let p=c.createImageData(w,h)
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
   let u=2*x/w-1,v=1-y/h
   let line=Math.sin(u*37+.41*Math.sin(v*4.133)+2.734*v*v)
   let f=.927+.034*Math.cos(v*71)+.065*line+.073*next()
   if(next()>.951&&v<.568)f*=.371+next()*.627
   p.data[i++]=255*f;p.data[i++]=246*f;p.data[i++]=247*f;p.data[i++]=255
  }
  c.putImageData(p,0,0)
 },192)
 const petal=mat(0xffffff,.513,.021,{map,vertexColors:true,side:T.DoubleSide,emissive:shade,emissiveIntensity:.086})
 const white=0xfff1e6
 for(let j=0;j<5;j++){
  let k=group(g)
  k.rotation.z=[0,2.41,-2.41,1.303,-1.303][j]
  let width=j<3?.661:1.157,length=j<3?1.023:1.076
  let shape=grid(detail?7:4,detail?9:6,(u,v)=>{
   let q=(u-.5)*2
   let s=Math.pow(Math.sin((.012+.979*v)*PI),.511)
   let x=q*width*.499*s*(.631+.678*v)
   let y=v*length-.076*q*q*s
   let z=(j<3?-.163:.073)*v+.171*Math.sin(v*PI)+Math.abs(q)*.136*s+.021*Math.cos(12*u+v*8)
   let c=tint(0x9d1257,shade,smooth(v*3.11))
   c.lerp(C(white),.164+.496*smooth((Math.abs(q)-.61)*2.43)+.231*v)
   return {p:[x,y,z],c}
  })
  mesh(k,shape,petal)
 }
 let throat=grid(detail?8:5,detail?9:5,(u,v)=>{
  const a=(u-.5)*4.823,t=.113+.147*v
  let r=t*(.848+.281*Math.cos(v*PI*2))
  let c=tint(0xffcf37,0xd61e5d,smooth((v-.441)*3))
  return {p:[Math.sin(a)*r,-.153-Math.cos(a)*r-v*v*.198,v*.489],c}
 })
 mesh(g,throat,petal)
 oval(g,0,-.027,.251,.084,.089,.241,0xffeed3,9)
 oval(g,0,-.042,.453,.059,.046,.061,0xffb51e,8)
 return g
}
function garden(w,b,f,g){
 const next=rng(121)
 const x=5,z=4,y=w.terrain(x,z)
 let clumps=[],anchors=[]
 let plants=[[x,z,1.117,.818],[x+.791,z-.654,.884,.617],[x+1.766,z+.991,.957,.874],
  [x-.981,z-.143,.647,.59],[x+1.977,z-1.18,.917,.713],[x-.811,z+.994,.573,.337]]
 for(let i=0;i<plants.length;i++){
  const [x,z,r,h]=plants[i]
  const ground=w.terrain(x,z)
  clumps.push([x,ground+.017,z,r,h,r*1.136])
  const y=ground+h*.784
  for(let j=0;j<3;j++){
   let X=x+(next()-.5)*r*.628,Z=z+(next()-.5)*r*.734
   let a=next()*TAU
   let H=.491+next()*.731,L=.423+next()*.554
   let point=[X,y,Z]
   let branch=limb(g,b.stem,[point,[X,y+H*.471,Z],[X+Math.sin(a)*L*.43,y+H,Z+Math.cos(a)*L*.43],
   [X+Math.sin(a)*L,y+H*.911,Z+Math.cos(a)*L]],.017,.008,{n:13,sides:6})
   for(let k=0;k<5;k++){
    let len=.337+next()*.314
    blade(g,b,point,a+k*2.339,len,len*.256,.69+next()*.68,2.04,0x497d39,0,next(),1)
   }
   let num=3+Math.floor(next()*3)
   for(let k=0;k<num;k++){
    let p=branch.path.getPointAt(.582+.401*k/num)
    let scale=(.121+next()*.096)*(1-.476*k/num)
    anchors.push({x:p.x,y:p.y,z:p.z,sx:scale,sy:scale,sz:scale,rx:-.591+next()*.276,ry:-.528+(k%2-.5)*1.377+next()*.518,rz:next()-.5,
     color:C(0xfff8e8).multiplyScalar(.956+next()*.259)})
   }
   let tip=branch.path.getPointAt(1)
   oval(g,tip.x,tip.y,tip.z,.029,.028,.051,0xe78ca2,8)
  }
 }
 stones(w,f,clumps,{seed:941})
 for(let j=0;j<3;j++)instances(w,orchidTemplate(b,hues[j],1),anchors.filter((a,i)=>i%3===j))
 for(let i=0;i<23;i++){
  let a=i*2.399
  let x=5.611+Math.cos(a)*(1.664+next()),z=4.076+Math.sin(a)*(1.216+next()*.651)
  let h=w.terrain(x,z)
  epiphyte(g,b,[x,h-.073,z],.427+next()*.826,next,i%2?0x68a43d:0x457834,7)
 }
 let glint=glow(w.live,5.081,3.116,3.98,2.918,0xff8d86,.337)
 w.tick(t=>{glint.material.opacity=.229+.093*Math.sin(t*2.317)})
}
function passionMap(){
 return tile('passion',(ctx,w,h)=>{
  let p=ctx.createImageData(w,h),next=rng(834)
  for(let y=0,k=0;y<h;y++){
   let v=y/h
   for(let x=0;x<w;x++){
    let u=x/w,r=.575+.394*Math.sin(PI*v)+.064*Math.cos(43.98*u+.51*Math.sin(v*7.51))+.061*next()
    let seed=next()>.982
    p.data[k++]=seed?255:242*r
    p.data[k++]=seed?224:(34+v*114)*r
    p.data[k++]=seed?126:(72-54*v)*r
    p.data[k++]=255
   }
  }
  ctx.putImageData(p,0,0)
 },256)
}
function fruits(w,b,f,g){
 const next=rng(731)
 const fruitMat=mat(0xffdf9b,.312,.031,{map:passionMap(),emissive:0xcc3917,emissiveIntensity:.171})
 const crowns=[]
 w.fruitTrunks=[]
 seeds.forEach(([x,y,z],i)=>{
  // A climbing passion vine hangs over a landing point on each side branch.
  let dir=i===0?-1:1,anchor=[x+.293*dir,y+1.086,z-.243]
  let base
  if(i<2){
   let dx=x+3.246*dir,dz=z-.726
   const floor=w.terrain(dx,dz)
   const trunk=limb(g,f.bark2,[[dx,floor-.381,dz],[dx+.291,floor+2.271,dz-.381],[dx-.547,5.391,dz],[dx-.039,8.427,dz+1.57],[dx+dir,11.842,dz+1.384]],.637,.117,{n:23,sides:13,root:.857,seed:i+71})
   solidLimb(w,trunk,5,.83)
   w.fruitTrunks.push(trunk.path)
   for(let j=0;j<7;j++){
    let a=j*2.399,pt=trunk.path.getPointAt(.417+.501*j/7)
    let mid=pt.clone().add(V(Math.sin(a)*1.98,.839,Math.cos(a)*1.61))
    let end=pt.clone().add(V(Math.sin(a)*3.672,2.992,Math.cos(a)*3.026))
    limb(g,f.bark2,[pt,mid,end],.29,.066,{n:9,sides:8,seed:j*37+i})
    let size=1.614+next()*1.666
    crowns.push({x:end.x,y:end.y,z:end.z,sx:size,sy:size*.74,sz:size*1.138,ry:a,color:tint(0x76b04a,0xb5b84b,next())})
    if(j%2===1)hangingVine(g,f,mid.toArray(),2.138+next()*2.437,779*i+j,1)
   }
   base=[dx,y-.271,dz]
   let perch=limb(g,f.bark2,[[dx,y-.451,dz],[x+dir*1.521,y-.547,z-.716],[x,y-.761,z],[x-dir*.82,y-.673,z+.227]],.327,.113,{n:16,sides:11,cap:true})
   solidLimb(w,perch,5,.795)
  }else base=[.221,7.694,-16.086]
  let shoulder=[x+dir*.992,y+1.141,z-.469]
  limb(g,f.bark2,[base,shoulder,anchor],i===2?.183:.24,.043,{n:14,sides:9})
  let vine=limb(g,b.stem,[anchor,[x+.217*dir,y+.854,z-.091],[x-.04,y+.433,z+.045],[x,y+.195,z]],.022,.013,{n:9,sides:6,rep:.31})
  for(let j=0;j<9;j++){
   let p=vine.path.getPointAt(j*.076)
   let len=.224+next()*.317
   blade(g,b,p.toArray(),j*2.399,len,len*.481,.416+next()*.692,1.417,0x639438,0,next(),1)
  }
  let stems=group(w.live,x,y+.247,z)
  oval(stems,0,-.216,0,.215,.259,.214,fruitMat,29)
  for(let j=0;j<6;j++)blade(stems,b,[0,0,0],j*1.044,.139,.04,-.197,1.079,0x619331,0,next(),1)
  const halo=glow(stems,0,-.173,0,1.492,0xffbf4e,.591)
  pack(stems)
  w.tick((t,dt,s)=>{
   stems.visible=!s.fruits.includes('fruit'+i)
   stems.rotation.x=.153*Math.sin(t*1.931+i)
   stems.rotation.z=.077*Math.sin(t*1.277+i)
   halo.material.opacity=.526+.211*Math.sin(t*2.17)
  })
 })
 canopy(w,f,crowns,3,true,917)
}
function pool(w,b,f,g){
 const next=rng(357)
 for(let j=0;j<11;j++){
  let x=-8.918+next()*4.77,z=6.47+(j%2===1?1:-1)*(.887+next()*.379)
  let h=w.terrain(x,z)
  for(let i=0;i<8;i++){
   let size=.163+next()*.511
   spray(g,f.fern,[x,h-.026,z],i*2.41,size,size*.261,.821+next()*.793,1.5+next()*.716,0xe7fad5,2,1)
  }
 }
 let water=flat(0xcbfaff,{transparent:true,opacity:.547,depthWrite:false})
 for(let j=0;j<3;j++){
  let circle=circ(w.live,-5.192,.224,6.013,.561,.009,water.clone(),32)
  w.tick(t=>{
   let v=((t*.478+j*.338)%1)
   circle.scale.setScalar(v*1.431)
   circle.material.opacity=Math.sin(v*PI)*.391
  })
 }
 particles(w,{count:43,origin:[-5,.779,6],size:[2.166,1.118,2.071],color:0xd4f4fe,alpha:.715,radius:.049,speed:.118,movement:.616,glimmer:true})
}
export function clearings(w,b,f){
 let g=w.chunk()
 garden(w,b,f,g)
 fruits(w,b,f,g)
 pool(w,b,f,g)
 pack(g)
}
