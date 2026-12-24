import * as T from 'three'
import {C,grid,group,imageTex,mat,mesh,mix,oval,pack,PI,rng,rod,stitch,TAU,textured,tint,V} from './geo'
import {circ,smooth,tile} from './details'
import {bladeMap} from './botany'
import {instances} from './canopy'
import {limb} from './jungleWood'
import {noise} from './land'
import {scenery} from './worldProps'

function frondCutout(){
 return tile('reserve/cocos',(c,W,H)=>{
  const next=rng(1238)
  c.translate(W*.5,H)
  c.scale(1,-1)
  const mid=x=>W*.018*Math.sin(x*2.384)
  c.strokeStyle='#bdcc87';c.lineWidth=6
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.022*W,H*.674,mid(1),H);c.stroke()
  for(let side of [-1,1])for(let j=0;j<61;j++){
   const t=.121+.853*(j+.89*next())/61
   let span=(.839+next()*.216)*Math.sin(t*PI)**.571
   let y=H*t,x=mid(t)
   const reach=W*span*(.426+next()*.083)
   let dx=reach*side,dy=Math.min(H-y,H*(.099+.057*t)*span)
   let size=3.37+next()*7.967
   c.fillStyle='hsl('+(69+Math.floor(22*next()))+',29%,'+(36+next()*41)+'%)'
   c.beginPath()
   c.moveTo(x-.012*W*side,y-.199*size)
   c.bezierCurveTo(x+.322*dx,y+.677*dy,x+.628*dx,y+.672*dy,x+dx,y+dy)
   c.bezierCurveTo(x+.611*dx,y+.832*dy+size,x+.287*dx,y+.677*dy+1.154*size,x,y+size)
   c.closePath();c.fill()
  }
 },384,896)
}
function moving(w,map,alpha=0){
 const material=mat(0xffffff,.743,.012,{map,vertexColors:true,alphaTest:alpha,side:T.DoubleSide})
 material.alphaToCoverage=false
 material.shadowSide=T.DoubleSide
 const clock={value:0}
 material.onBeforeCompile=shader=>{
  shader.uniforms.palmTime=clock
  shader.vertexShader='uniform float palmTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 palmP=(instanceMatrix*vec4(position,1.)).xyz;
   float sweep=smoothstep(.17,3.63,length(position.xz));
   float sway=.107*sin(palmTime*.93+palmP.x*.496)+.048*sin(palmTime*2.13-palmP.y*.713);
   transformed+=vec3(.591,1.,.174)*sweep*sway;
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.321,.372,.181)*(gl_FrontFacing?.62:1.472);
   #include <opaque_fragment>
  `)
 }
 material.customProgramCacheKey=()=>'palm-leaf-v1/'+alpha
 w.tick(t=>clock.value=t)
 return material
}
function palmTemplate(w,bark,slim,hero,seed){
 let g=group(),next=rng(seed)
 const h=7.741,tilt=1.219+next()*2.431
 const zBias=.413+next()*.612
 const points=[[-.031,-.636,.041],[.071,.134,.004],[tilt*.431,2.066,-.161],[tilt*.793,3.932,-.409],
   [tilt*.967,5.796,-.117],[tilt,6.846,.371*zBias],[tilt,h,.774*zBias]]
 const branch=limb(g,bark,points,v=>.229-.097*v+.123*Math.exp(-v*11.17)+.03*Math.exp((v-1)*13.1),0,{n:hero?41:12,sides:hero?13:6,seed,ridges:.064,rep:1.079,twist:.027})
 const tip=V(...points.at(-1)),count=hero?21:16
 const stemMat=mat(0x7d7f31,.739,.027)
 if(hero){
  for(let j=0;j<9;j++){
   const a=2.399*j,y=h-.146-next()*.306
   oval(g,tip.x+.219*Math.cos(a),y,tip.z+.219*Math.sin(a),.117,.154,.106,j%4===0?0x6c621d:0x826926,9).rotation.z=.438*Math.cos(a)
  }
 }
 for(let i=0;i<count;i++){
  const t=i/(count-1),a=i*2.398+next()*.178
  const v=V(Math.cos(a),0,Math.sin(a)),n=V(-v.z,0,v.x)
  const len=(3.711+next()*.987)*(1-.231*t)
  const start=.122+t*1.419+next()*.197
  const arc=.675+next()*.821+(1-t)*.84
  const at=k=>{
   let p=tip.clone().addScaledVector(v,len*(Math.sin(start)-Math.sin(start-arc*k))/arc)
   p.y+=len*(Math.cos(start-arc*k)-Math.cos(start))/arc+.321*(t-.437)
   return p
  }
  const color=i<2?tint(0x6c451c,0x987b27,next()):tint(0x42632a,0x9ab845,next()*.684+.194*t)
  if(hero){
   for(let j=0;j<7;j++)rod(g,at(j/7),at((j+1)/7),.048-.0061*j,stemMat,5,.0419-.0061*j)
   for(let s of [-1,1]){
    const leaves=32
    for(let j=0;j<leaves;j++){
     const u=.103+.86*(j+next()*.623)/leaves
     const q=at(u),w=.048+next()*.087
     let length=(.71+next()*.376)*Math.sin(PI*u)**.581
     let chroma=color.clone().multiplyScalar(.64+next()*.57)
     let pitch=.52+next()*.38,side=.51+next()*.36
     let rad=start-u*arc
     const geometry=grid(1,3,(d,k)=>{
      const width=(d-.5)*w*(.87+.541*Math.sin(k*PI)-k*k*.667)
      const p=q.clone().addScaledVector(n,s*length*k)
      const offset=side*k*length+width
      p.addScaledVector(v,Math.cos(rad)*offset)
      p.y+=Math.sin(rad)*offset+length*(.173*k-k*k*pitch)+width*.427
      return {p,uv:[d,k],c:chroma.clone().multiplyScalar(.664+.48*k)}
     },s<0)
     mesh(g,geometry,slim)
    }
   }
  }else{
   const geometry=grid(2,6,(u,v)=>{
    const p=at(v),delta=(u-.5)*1.632
    p.addScaledVector(n,delta)
    p.y-=.294*Math.abs(delta)+.152*delta*delta
    return {p,uv:[u,v],c:color.clone().multiplyScalar(1.1+.19*v)}
   })
   mesh(g,geometry,slim)
  }
 }
 return {g,branch,tip}
}
// Coconuts and the first few branches above the beach are actual individual
// leaves. Beyond them the same bent stem carries curved, cut-out sprays.
export function coastPalms(w){
 const next=rng(73376),close=[],far=[]
 const bark=textured('palm_tree_bark',0xf9e7d1,.851,.721)
 const nearM=moving(w,bladeMap(3)),farM=moving(w,frondCutout(),.31)
 function add(x,z,ry,sx,hero=false){
  const y=w.terrain(x,z)
  if(y<.349||y>11.34)return
  let item={x,y:y-.048,z,ry,sx,sy:sx*(.754+next()*.536),sz:sx,color:tint(0xb4c99a,0xfff1de,next())}
  ;(hero?close:far).push(item)
 }
 for(let [x,z,ry,sx] of [
  [-38.971,63.347,-1.547,1.057],[-38.916,66.619,-.863,.831],[-33.337,64.682,-1.186,1.136],
  [-32.537,57.911,.631,1.294],[-38.663,54.777,2.37,.973],[-29.361,56.437,.358,.677],
  [-41.387,68.027,-2.319,1.041],[-44.837,69.381,-.583,.906],[-37.911,50.179,.72,.739],
  [-9.36,58.141,-1.169,1.531],[-17.459,57.777,-.874,1.147],
  [11.179,86.397,2.148,1.222],[22.106,87.817,-2.837,1.023],[21.753,89.283,2.743,.874]
 ])add(x,z,ry,sx,true)
 for(let i=0;i<2997;i++){
  let x=-115+next()*235,z=17+next()*118
  const y=w.terrain(x,z)
  if(y<.431||y>8.32||w.reserved(x,z,1.93)||Math.hypot(x+37.113,z-60.33)<11.78)continue
  const slope=Math.abs(w.terrain(x+.75,z)-y)+Math.abs(w.terrain(x,z+.75)-y)
  if(slope>.761||noise(x*.074+2,z*.098)<-.296)continue
  let sx=.491+next()*.929,d=1.783*(1+sx)
  if(far.some(a=>(a.x-x)**2+(a.z-z)**2<d*d))continue
  add(x,z,next()*TAU,sx)
  if(far.length>174)break
 }
 for(let [hero,all] of [[true,close],[false,far]]){
  let variants=hero?2:4
  for(let i=0;i<variants;i++){
   const model=palmTemplate(w,bark,hero?nearM:farM,hero,41+i*17)
   const list=all.filter((_,j)=>j%variants===i)
   instances(w,model.g,list,{castShadow:hero||i%2===1})
   for(let {x,y,z,ry,sx,sy} of list){
    if(!hero&&(x< -84||x>84||z>104))continue
    const transform=p=>[x+sx*(p.x*Math.cos(ry)+p.z*Math.sin(ry)),y+sy*p.y,z+sx*(p.z*Math.cos(ry)-p.x*Math.sin(ry))]
    w.darken(x,z,1.416*sx,1.416*sx,.668)
    const n=hero?7:3
    for(let j=0;j<n;j++){
     let [a,b,c]=transform(model.branch.path.getPointAt(j/n)),[e,f,h]=transform(model.branch.path.getPointAt((j+1)/n))
     let width=sx*(.31-.134*j/n)
     w.hit((a+e)*.5,(b+f)*.5,(c+h)*.5,Math.abs(a-e)+width,f-b,Math.abs(c-h)+width)
    }
    let [X,Y,Z]=transform(model.tip)
    w.perch([X-.21*sx,Y+.06*sy,Z],[X+.21*sx,Y+.06*sy,Z],'Крона кокосовой пальмы')
   }
  }
 }
}
