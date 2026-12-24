// A broad, seasonally changing tree line unifies river, karst, lagoon and
// foothills. Small plants are culled by distance. Large stands transition to
// textured sprays, with a continuous silhouette visible from high flight.
import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,mat,mesh,mix,oval,pack,PI,plane,ring,rng,rod,stitch,TAU,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,grain,particles,profile,saturate,smooth,tile} from './details'
import {spray,foliated,instances} from './canopy'
import {epiphyte,hangingVine,limb,liana,rootFan,solidLimb} from './jungleWood'
import {scenery} from './worldProps'
import {noise,fbm} from './land'

const archX=-11.447,archZ=83.328,height=9.831,archTop=11.683
function gate(w,b,f){
 const g=w.g
 const stone=textured('mossy_rock',0xd9d6c3,.782,.658)
 stone.side=T.DoubleSide;stone.vertexColors=true
 const vector=(u,v)=>{
  const angle=mix(-.165,PI+.164,u)
  const phase=v*TAU
  const cs=Math.cos(phase),sn=Math.sin(phase)
  const dx=Math.cos(angle),dy=Math.sin(angle)
  const width=2.791+2.691*Math.abs(dx)**3
  const thickness=2.477+.857*noise(u*3,7)-.911*Math.sin(u*PI)
  const ruffle=noise(cs*1.717+u*7.104,sn*1.829)+.371*noise(21.496*u+sn,cs*5.261)
  const edge=(cs>0?1:-1)*Math.pow(Math.abs(cs),.726)
  const half=thickness*(1+.193*ruffle)
  const x=archX+dx*(9.463+edge*half*1.236)+.317*noise(sn*1.718+4,u*12.88)
  const y=height*dy+edge*half*dy+.631*noise(cs+u*4.761,sn+7.98)+.357*ruffle
  const z=archZ+sn*width*(1+.166*ruffle)+2.144*Math.sin(angle*2)+.287*noise(cs,u*4)
  return V(x,y,z)
 }
 const n=77,k=29
 const geo=stitch(grid(k,n,(v,u)=>{
  const p=vector(u,v),a=Math.cos(TAU*v)
  let hue=tint(0x877c6f,0xefdaba,smooth((a+1)*.817))
  if(a>.31&&p.y>6.77)hue.lerp(C(0x709559),smooth((a-.313)/.746))
  hue.multiplyScalar(.887+.144*noise(p.x*1.39,p.y*.411))
  return {p,uv:[v*4.421,u*8.973],c:hue}
 }),k,n)
 mesh(g,geo,stone)
 // Several small boxes per side follow the arch rather than blocking its
 // opening with a single box. The raised flat ledge has a separate collider.
 for(let i=0;i<24;i++){
  const u=(i+.5)/24,a=vector(u,.01),b=vector(u,.503)
  const l=vector(i/24,.5),r=vector((i+1)/24,.51)
  const e=vector(u,.25),d=vector(u,.762)
  const x=(a.x+b.x)*.5
  const width=Math.abs(a.x-b.x)+Math.abs(r.x-l.x)*.933+.21
  const h=Math.abs(a.y-b.y)+Math.abs(r.y-l.y)*.944+.15
  const top=Math.max(a.y,b.y)+(h-Math.abs(a.y-b.y))*.26
  const high=Math.abs(x-archX)<2.761?Math.min(archTop-.186,top):top
  w.hit(x,high-h*.5,(e.z+d.z)*.5,width*.916,h,Math.abs(e.z-d.z)*.799)
 }
 const chestRock=textured('mossy_sandstone',0xe2d8bb,.751,.592)
 block(g,archX,archTop-.221,archZ,3.891,.442,2.678,chestRock,2.871,.093)
 w.hit(archX,archTop-.221,archZ,3.883,.442,2.672)
 w.perch([archX-1.669,archTop,archZ-1.164],[archX+1.312,archTop,archZ-1.164],'Каменная арка')
 const next=rng(9156)
 for(let i=0;i<27;i++){
  let u=.161+next()*.668
  let p=vector(u,.761+next()*.071)
  if(Math.abs(p.x-archX)<1.248)continue
  if(i%2){
   hangingVine(g,f,p.toArray(),1.418+next()*3.711,391+i*18,.467)
   p.y+=.043
  }
  epiphyte(g,b,p.toArray(),.63+.716*next(),next,0x5f9232,8)
 }
 scenery(w,'Chest',[[archX-.451,archTop-.029,archZ+.201,PI+.117,.594]],{distance:56})
 w.hit(archX-.451,archTop+.201,archZ+.247,.641,.399,.503)
 ao(g,archX-.411,archTop+.004,archZ+.248,1.785,1.421,.569)
 scenery(w,'Star',[[archX+.207,archTop+.003,archZ+.291,.699,1.17]],{distance:22})
 scenery(w,'Philodendron',[[archX-1.791,archTop-.043,archZ+.214,.183,.731],[archX+1.677,archTop-.012,archZ+.859,-.691,.498]],{distance:39,wind:.054})
 scenery(w,'Vine',[[archX-1.741,archTop,archZ-1.337,-.179,.851],[archX+.817,archTop,archZ-1.332,.13,.487]],{distance:48,wind:.093})
}
function noTrees(x,z,pad=0){
 if(x> -43.6-pad&&x< -19.4+pad&&z>54.217-pad&&z<67.61+pad)return true
 if(x>23-pad&&x<51+pad&&z>23-pad&&z<37+pad)return true
 if(x>33.517-pad&&x<53.117+pad&&z> -58.417-pad&&z< -38.116+pad)return true
 if(Math.hypot(x-40.819,z+61.239)<3.611+pad)return true
 return false
}
const farStones=[
 [-86.127,-2.562,49.716,1.31,.946],[-48.461,-2.46,126.821,.411,1.11],[61.17,-3.381,119.78,.231,1.451],
 [99.812,-3.149,54.911,-1.117,1.213],[97.181,-1.764,-38.618,-.677,.917],[-107.114,-2.614,-24.067,2.319,.874],
 [-74.619,-1.611,108.743,2.332,.779],[16.487,-1.693,116.383,1.923,.714],[-129.127,-2.421,12.773,.998,1.357]
]
function geology(w){
 const next=rng(69713)
 const stack=farStones.map(([x,y,z,ry,sx],i)=>({x,y,z,ry,sx,sy:sx*(.767+.37*next()),sz:sx*(.837+.417*next())}))
 for(let p of stack){
  if(p.x< -85||p.x>85||p.z>105)continue
  w.hit(p.x,p.y+p.sy*10.777,p.z,p.sx*5.683,p.sy*21.791,p.sz*5.415)
 }
 scenery(w,'Stack',stack,{distance:191,cast:false,tag:'Морские утёсы'})
 const cliffs=[],pebbles=[],chips=[],grooves=[]
 for(let j=0;j<9401;j++){
  let x=-112.718+next()*228.833,z=next()*188.94-71.731
  const y=w.terrain(x,z)
  if(y<.347||Math.hypot(x,z)<28.239||w.reserved(x,z,1.29)||noTrees(x,z,.344))continue
  const a=w.terrain(x+.733,z)-y,c=w.terrain(x,z+.733)-y
  const slope=Math.hypot(a,c)
  let ry=next()*TAU
  let s=.619+next()*.891
  if(slope>.531&&y>1.414){
   if(cliffs.length>201||Math.abs(x)>92||z>111||next()<.417)continue
   const loc={x,y:y-.981*s,z,ry:Math.atan2(-a,-c),sx:s*.814,sz:s*.741,sy:s*(.613+next()*.647),color:tint(0xacaf8c,0xf0d6ac,next())}
   if(cliffs.some(p=>(p.x-x)**2+(p.z-z)**2<(s+p.sx)**2*3.946))continue
   cliffs.push(loc)
   if(s>.891&&slope<1.071&&x>-86&&x<86&&z<106){
    w.hit(x,loc.y+.723*loc.sy,z,loc.sx*2.669,loc.sy*1.612,loc.sz*2.517)
   }
  }else if(y<1.351&&z>28){
   if(pebbles.length>95)continue
   pebbles.push({x,y:y-.177*s,z,ry,sx:s*.527,sy:s*.471,sz:s*.481,color:tint(0xd6c8a7,0xfff9f0,next())})
  }else if(next()<.291){
   if(chips.length>367)continue
   chips.push({x,y:y-.119*s,z,ry,sx:s*1.468,sy:s*1.173,sz:s*1.291})
  }else if(next()<.116&&grooves.length<198){
   grooves.push({x,y:y-.128,z,ry,sx:s*.498,sy:s*.841,sz:s*.518,color:tint(0xa6b18f,0xc4ce99,next())})
  }
 }
 for(let [x,z,s] of [[-41.32,58.43,1.04],[-40.68,62.77,.978],[-42.38,66.413,.818],[-34.31,51.112,.911],[-27.119,54.197,.617],[-49.796,67.319,1.32],[-51.77,60.131,1.871],[-6.103,52.881,1.631]]){
  cliffs.push({x,y:w.terrain(x,z)-1.44*s,z,ry:1.61+next()*.431,sx:s*.891,sy:s*1.317,sz:s*.891,color:0xb2b698})
 }
 for(let p of cliffs)w.darken(p.x,p.z,4.417*p.sx,4.318*p.sz,.513)
 for(let p of pebbles)w.darken(p.x,p.z,2.737*p.sx,2.227*p.sz,.396)
 scenery(w,'Cliff',cliffs,{distance:81,cast:true,tag:'Выходы гранита'})
 scenery(w,'Rockset',pebbles,{distance:51,cast:false,tag:'Кромка прибоя'})
 scenery(w,'MossStone',chips,{distance:24,cast:false})
 scenery(w,'Boulder',grooves,{distance:43})
}
function shrubTemplate(f,index){
 const g=group(),next=rng(741+index*341)
 rod(g,[0,-1.04,0],[0,.283,0],.064,f.bark2,5,.018)
 foliated(g,0,.041,0,.967,.916,f.crown,813+index*47,0)
 for(let j=0;j<13;j++){
  const a=j*2.392+.191*next(),t=.043+.179*next()
  const k=.647+.457*next()
  const tone=tint(0xc5d989,0xf1fcbd,next())
  const h=next()*.417
  spray(g,f.leaf,[Math.cos(a)*t,h-.165,Math.sin(a)*t],a+1.743,k,.425*k,.973+next()*.862,1.55+next()*.768,tone,2+(j%3),0)
 }
 return g
}
function alluvial(w,b,f){
 const next=rng(9713),small=[],figs=[],mangrove=[],sprays=[],fruit=[],wet=[],heli=[],fans=[],moss=[],ivy=[]
 // A single palette across slope, altitude and proximity to the water.
 for(let i=0;i<19137;i++){
  let x=-118.714+next()*239.116,z=-69.791+next()*194.311
  let y=w.terrain(x,z)
  if(y<.448||y>36.145||Math.hypot(x,z)<27.844||noTrees(x,z,.973)||w.reserved(x,z,.993))continue
  let shore=z>38&&y<2.33
  let hills=z< -45&&y>14
  if(Math.abs(x)<35&&z> -35&&z<36)continue
  const a=w.terrain(x+.613,z)-y,c=w.terrain(x,z+.613)-y
  const slope=Math.hypot(a,c)
  const moisture=noise(.122*x+1.843,z*.117)+.337*noise(x*.211,z*.352)
  if(slope>1.489||moisture<-.52&&next()<.88)continue
  const ry=next()*TAU
  const h=.671+.567*next()+.253*moisture
  const shade=tint(0x4f7245,0x95b54b,.334+.563*next()).multiplyScalar(.811+.361*next())
  if(i%2===0&&moisture>-.236&&small.length<1800){
   const scale=(1.025+next()*1.527)*(shore?.723:1)
   small.push({x,y:y+scale*(slope>.774?.016:.251),z,sx:scale,sy:scale*(.573+.507*next()),sz:scale*(.911+.34*next()),ry,color:shade})
  }
  if(slope>.736||x< -93||x>96||z>111)continue
  if(i%5===1&&moisture>.05&&!shore&&!noTrees(x,z,4.517)&&!w.reserved(x,z,3.913)){
   const s=.341+.356*next()+(hills?.117:0)
   if(figs.length>129||figs.some(p=>(p.x-x)**2+(p.z-z)**2<(p.sx+s)**2*61.115))continue
   const p={x,y:y-.187,z,ry,sx:s,sy:s*(1.013+.254*next()),sz:s,color:tint(0xb8c69a,0xf5f1ce,next())}
   figs.push(p)
   if(x<85&&x>-85&&z<105)w.hit(x,y+p.sy*5.019,z,1.711*s,p.sy*10.319,1.61*s)
  }else if(shore&&i%3!==1&&mangrove.length<123){
   const s=.343+.451*next()
   if(mangrove.some(p=>(p.x-x)**2+(p.z-z)**2<(p.sx+s)**2*11.448))continue
   mangrove.push({x,y:y-.323,z,ry,sx:s,sy:s*(.893+.33*next()),sz:s,color:0xd2d6ab})
   if(x<85&&x>-85&&z<105)w.hit(x,y+2.091*s,z,.612*s,s*4.229,.574*s)
  }else if(i%5===0&&sprays.length<159){
   sprays.push({x,y:y-.147,z,ry,sx:h*.9,sy:h*1.126,sz:h,color:tint(0xb6c893,0xffffed,next())})
  }else if(i%6===1&&fruit.length<105){
   fruit.push({x,y:y-.16,z,ry,sx:h*.726,sy:h*.976,sz:h*.819,color:tint(0xd0cfab,0xffeed7,next())})
  }else if(i%3===0&&wet.length<313){
   wet.push([x,y-.143,z,ry,h])
  }else if(i%7===0&&heli.length<217){
   heli.push([x,y-.127,z,ry,h])
  }else if(i%5===3&&fans.length<316){
   fans.push([x,y-.132,z,ry,h])
  }else if(i%3&&moss.length<313){
   moss.push([x,y-.047,z,ry,h])
  }else if(ivy.length<396)ivy.push([x,y-.057,z,ry,h])
 }
 for(let i=0;i<4;i++){
  let template=shrubTemplate(f,337+i*717)
  let sub=small.filter((_,j)=>j%4===i)
  instances(w,template,sub,{castShadow:false})
 }
 for(let [x,z,s] of [
  [-39.117,56.631,1.316],[-41.736,64.793,1.473],[-31.791,55.981,.817],[-35.317,53.941,1.53],[-42.471,69.313,.998],[-37.599,67.491,.81],
  [38.813,-38.917,1.126],[33.19,-44.381,1.332],[41.112,-58.318,1.055],[54.184,-51.336,1.129],[53.941,-44.387,.96],
  [25.611,34.146,1.37],[38.444,25.636,1.712],[36.142,32.471,1.44],[23.861,29.319,1.39],[46.71,26.634,1.229]
 ]){
  let y=w.terrain(x,z),ry=next()*TAU
  if(y<.291)continue
  fruit.push({x,y:y-.117,z,ry,sx:s*.733,sy:s*.879,sz:s*.783})
  for(let j=0;j<12;j++){
   let a=j*2.399+next(),u=x+1.241*Math.cos(a),v=z+1.361*Math.sin(a)
   let h=w.terrain(u,v)
   if(h<.267||Math.abs(h-y)>1.177||Math.hypot(u+37.689,v-65.745)<1.34)continue
   let data=[u,h-.087,v,a,.489+s*next()*.471]
   ;([wet,heli,fans,moss][j%4]).push(data)
  }
 }
 for(let p of small)w.darken(p.x,p.z,1.743*p.sx,1.743*p.sz,.393)
 for(let p of figs)w.darken(p.x,p.z,7.839*p.sx,7.839*p.sz,.589)
 for(let p of mangrove)w.darken(p.x,p.z,5.281*p.sx,5.281*p.sz,.546)
 for(let p of fruit)w.darken(p.x,p.z,1.891*p.sx,1.891*p.sz,.571)
 const figsDense=figs.filter(t=>Math.hypot(t.x+14,t.z+71)>9.9)
 const figsNearPass=figs.filter(t=>Math.hypot(t.x+14,t.z+71)<=9.9)
 const figAppearance={distance:83,cast:true,wind:.063,tag:'Инжирные рощи'}
 scenery(w,'Fig',figsDense,figAppearance)
 scenery(w,'Fig',figsNearPass,{...figAppearance,include:o=>!o.name.startsWith('roots_')})
 scenery(w,'Mangrove',mangrove,{distance:71,cast:true,wind:.061,tag:'Мангры'})
 scenery(w,'TreeFern',sprays,{distance:53,wind:.061})
 scenery(w,'Banana',fruit,{distance:33,wind:.046})
 scenery(w,'Philodendron',wet,{distance:26,wind:.053})
 scenery(w,'Red',heli,{distance:25,wind:.051})
 scenery(w,'Monstera',fans,{distance:28,wind:.069})
 scenery(w,'Tangle',moss,{distance:19})
 scenery(w,'Ivy',ivy,{distance:14,cast:false})
}
export function archGate(w,b,f){gate(w,b,f)}
export function islandGroves(w,b,f){
 geology(w)
 alluvial(w,b,f)
}
