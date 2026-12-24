// Woven kapok nest. Long stems carry the structure. Short split fibres,
// fallen pinnae and the soft feather lining are rendered as separate layers.
import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,ease,grain,metal,particles,profile,saturate,smooth,tile} from './details'
import {branchlet,foliated,spray} from './canopy'
import {noise} from './land'

function stem(g,m,points,thickness,tone,seed,n=11){
 const path=new T.CatmullRomCurve3(points)
 const frames=path.computeFrenetFrames(n,false),centres=path.getSpacedPoints(n)
 const l=path.getLength(),next=rng(seed)
 let uneven=Array.from({length:n+1},()=>.86+next()*.291)
 const sides=thickness>.022?6:4
 const shape=stitch(grid(sides,n,(u,v,i,j)=>{
  const a=u*TAU+v*.834
  let c=centres[j].clone(),r=thickness*(1.126-.241*v)*uneven[j]
  c.addScaledVector(frames.normals[j],Math.sin(a)*r).addScaledVector(frames.binormals[j],Math.cos(a)*r)
  let shade=C(tone).multiplyScalar(.682+.317*Math.sin(v*PI)+.081*Math.cos(a*3.47))
  return {p:c,uv:[u*.61,v*l*2.317],c:shade}
 },true),sides,n)
 mesh(g,shape,m)
}
function downMap(){
 return tile('forest-down',(c,w,h)=>{
  c.clearRect(0,0,w,h)
  const next=rng(511)
  const x=v=>w*(.499+.037*Math.sin(v*3.721))
  const y=v=>h*(1-v)
  for(let j=0;j<599;j++){
   let v=j/611,t=Math.sin(v*PI)**.718
   let alpha=.236+next()*.723,l=.497*w*t*(.806+next()*.194)
   let hue=116+Math.floor(122*next())
   for(let side of [-1,1]){
    let wing=l*side,dy=(.208*h+.047*next())*t*(1-v*.537)
    c.strokeStyle='rgba('+hue+','+hue+','+(hue-11)+','+alpha+')'
    c.lineWidth=.667+next()*1.514
    c.beginPath()
    c.moveTo(x(v),y(v))
    c.bezierCurveTo(x(v)+wing*.27,y(v)-.316*dy,x(v)+wing*.681,y(v)-dy*.46,x(v)+wing,y(v)-dy)
    c.stroke()
   }
  }
  c.strokeStyle='#fff6d4';c.lineWidth=3.731;c.beginPath()
  for(let i=0;i<=50;i++)c.lineTo(x(i/50),y(i/50));c.stroke()
 },132,442)
}
export function nestLining(g,f,next){
 const down=mat(0xffffff,.929,.008,{map:downMap(),side:T.DoubleSide,alphaTest:.176,vertexColors:true})
 const straw=mat(0xffffff,.874,.016,{map:imageTex('textures/bark_brown_01D.webp'),vertexColors:true,side:T.DoubleSide})
 const palette=[0xcfb884,0x8f6c3a,0xf6daa1,0x9d7549,0xd0a26a,0x765130]
 const feathers=[0xfbf3d9,0xffedc4,0xd9b87c,0xedd4a1,0xe8c587,0xcda27d,0xb99460]
 for(let i=0;i<251;i++){
  let t=next()*TAU,r=.947*Math.sqrt(next())
  let a=t+next()*.993
  let x=r*Math.sin(t),z=r*Math.cos(t)
  let y=.397+.047*r*r+next()*.024
  let l=.067+next()*.247,dx=l*Math.sin(a),dz=l*Math.cos(a)
  stem(g,straw,[V(x-dz,y,z+dx),V(x,y+.013,z),V(x+dz,y-.015,z-dx)],.004+next()*.006,C(palette[i%palette.length]).multiplyScalar(1.7),i+185,4)
 }
 for(let i=0;i<147;i++){
  let t=next()*TAU,r=.074+Math.sqrt(next())*.896
  let a=t+PI*.5*(i%2?1:-1)+next()*.847-.447
  let x=r*Math.sin(t),z=r*Math.cos(t)
  let y=.435+.049*r*r+next()*.031
  let len=.169+next()*.342,width=len*(.168+next()*.151)
  if(r<.5)y-=.013
  const tone=C(feathers[i%feathers.length])
  if(i%33===0)tone.setHex([0x0b94a8,0xffc849,0x318146,0xd57928,0x75cbd8][i/33])
  let geo=grid(3,7,(u,v)=>{
   let dx=(u-.5)*width,q=v*len
   let rise=.011*Math.sin(PI*v)+.218*dx-.014*v+.023*Math.abs(u-.5)
   let c=tone.clone().multiplyScalar(.62+.551*v)
   return {p:[x+dx*Math.cos(a)+q*Math.sin(a),y+rise,z-dx*Math.sin(a)+q*Math.cos(a)],c}
  },true)
  mesh(g,geo,down)
 }
 if(!f)return
 for(let i=0;i<38;i++){
  let t=next()*TAU,r=.907+next()*.281
  let x=r*Math.sin(t),z=r*Math.cos(t)
  spray(g,f.leaf,[x,.459,z],t+PI*.73,.167+next()*.319,.134,.361,.498,0xe6c675,3+i%2,1)
 }
}
export function wildNest(w,g,f,seed=315){
 const next=rng(seed)
 let base=textured('bark_brown_01',0xc6a172,.927,.816)
 base.vertexColors=true;base.side=T.DoubleSide
 let rings=[[.003,-.07],[.54,-.037],[.776,.016],[1.123,.158],[1.246,.279],[1.269,.406],
  [1.173,.496],[1.086,.524],[.93,.446],[.787,.405],[.577,.397],[.301,.397],[.003,.392]]
 const core=stitch(grid(63,rings.length-1,(u,v,i,j)=>{
  let a=u*TAU,r=rings[j][0]
  let t1=noise(Math.cos(a)*4.51,Math.sin(a)*3.93)
  r+=.023*t1*r
  let h=rings[j][1]+.023*t1*r
  let color=tint(0x715537,0xd5a36a,.237+.393*v+.117*t1)
  return {p:[r*Math.sin(a),h,r*Math.cos(a)],uv:[u*6.681,v*1.684],c:color}
 }),63,rings.length-1)
 mesh(g,core,base)
 const wood=textured('bark_brown_02',0xffffff,.814,1.281)
 wood.vertexColors=true;wood.side=T.DoubleSide
 const grass=textured('bark_brown_01',0xffffff,.918,.663)
 grass.vertexColors=true;grass.side=T.DoubleSide
 const colors=[0xc59b6e,0xa1784d,0x7f4f30,0xd7b282,0xcba365,0x986337,0xc3945f,0x9b7e58]
 for(let i=0;i<261;i++){
  let a=next()*TAU,level=next()
  let h=.102+level*.446
  let length=.515+next()*1.873
  let r=.813+.407*Math.sqrt(Math.sin(PI*(.107+.718*level)))+next()*.109
  let tilt=(next()-.5)*.173
  let shade=C(colors[i%colors.length]).multiplyScalar(1.521+next()*.858)
  let points=[]
  for(let j=0;j<=7;j++){
   let t=j/7,ang=a+length*t
   let s=r+.039*Math.sin(23*t+i)+.038*next()+.23*(t-.5)**2
   let y=h+tilt*(t-.5)+.041*Math.cos(t*14+i)+.032*(next()-.5)
   points.push(V(Math.sin(ang)*s,y,Math.cos(ang)*s))
  }
  let r0=i<74?.027+next()*.023:.006+next()*.017
  stem(g,i%3?grass:wood,points,r0,shade,i*172+438,13)
  if(i%9===0){
   const [q,t]=points.slice(5,7)
   let end=t.clone().add(V(.144*Math.sin(a),.061,.145*Math.cos(a)))
   stem(g,wood,[q,t,end],r0*.587,shade,i*48,5)
  }
 }
 for(let i=0;i<17;i++){
  let t=i*2.399
  let at=[Math.sin(t)*1.281,.317+next()*.147,Math.cos(t)*1.281]
  let len=.141+next()*.262
  spray(g,f.leaf,at,t+.827,len,len*.454,.343,1.317,0xb3c26d,4,1)
 }
 nestLining(g,f,next)
 w.hit(0,6.169,-10,2.023,.587,2.027)
 for(let j=0;j<15;j++){
  const a=j*TAU/15
  w.hit(1.141*Math.cos(a),6.426,-10+1.141*Math.sin(a),.519,.251,.511)
 }
}
