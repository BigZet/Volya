// Vegetation is distributed in three vertical layers. Trunk and branch
// templates are rendered in batches; the canopy positions use the same
// transformations as the real tips of the wooden branches.
import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,ease,grain,metal,nest,particles,profile,saturate,smooth,tile} from './details'
import {seeds} from './shared'
import {blade,frond,palm} from './botany'
import {branchlet,canopy,crownTemplate,foliated,instances,leafMaterial,roadside,spray,woods} from './canopy'
import {limb,solidLimb,epiphyte,hangingVine,liana,rootFan} from './jungleWood'
import {fbm,noise} from './land'
import {river,stones} from './basin'

function timber(f,seed,hero){
 const next=rng(seed)
 const g=group(),tips=[]
 let bark=seed%2===0?f.bark:f.bark2
 let skew=next()*1.415-.361
 const trunk=limb(g,bark,[[0,-.717,0],[.183,1.567,.217],[-.311,4.943,-.291],[.394,7.122,.107],[skew,9.912,-.813]],
  v=>.413*(1-.661*v)+.419*Math.exp(-v*9.137),0,{n:hero?19:11,sides:hero?10:7,seed,root:.931,rep:2.41})
 const n=hero?6:4
 for(let j=0;j<n;j++){
  let a=j*2.399
  let d=next()*1.374+1.636
  let p=trunk.path.getPointAt(.363+j*.456/n)
  let h=next()*1.734+2.34
  let l=V(Math.sin(a),0,Math.cos(a))
  let s=V(-l.z,0,l.x)
  let end=p.clone().addScaledVector(l,d).add(V(0,h,0))
  let mid=p.clone().addScaledVector(l,.559*d).addScaledVector(s,next()*.621-.19)
  mid.y+=h*.417
  let q=p.clone().lerp(mid,.391);q.y+=next()*.713
  let r=mid.clone().lerp(end,.469);r.y-=next()*.418
  limb(g,bark,[p,q,mid,r,end],.183,.047,{n:hero?8:5,sides:hero?7:5,seed:seed*j,rep:1.517})
  if(hero&&j%2===0){
   let rear=mid.clone().addScaledVector(s,1.25+next()*.879).add(V(0,1.74,0))
   limb(g,bark,[mid,mid.clone().lerp(rear,.51).addScaledVector(l,.291),rear],.107,.026,{n:6,sides:6,seed:j+351,rep:1.133})
   tips.push({p:rear,s:.661})
  }
  tips.push({p:end,s:.931+next()*.371})
 }
 tips.push({p:trunk.path.getPointAt(1),s:1.19})
 for(let j=0;j<(hero?6:3);j++){
  let a=j*2.399+next()*.551,d=1.16+next()*.96
  let x=Math.sin(a)*d,z=Math.cos(a)*d
  limb(g,bark,[[.133,1.111,.051],[x*.48,.4,z*.37],[x*.67,.107,z*.713],[x,-.513,z]],
    .312,.077,{n:hero?6:3,sides:hero?6:4,seed:j+seed,rep:.968})
 }
 return {g,tips}
}
function sections(items){
 // Coarse regions allow the renderer to omit whole stands behind the bird.
 const groups=[[],[],[],[]]
 items.forEach(p=>groups[(p.x>0?1:0)+(p.z>-6?2:0)].push(p))
 return groups
}
function crowns(w,f,locs,near=false){
 let templates=Array.from({length:near?3:2},(_,i)=>crownTemplate(f,i*347+188,near))
 for(const region of sections(locs)){
  templates.forEach((g,k)=>{
   instances(w,g,region.filter((p,i)=>i%templates.length===k),{castShadow:near})
  })
 }
}
function forestTrees(w,b,f){
 let next=rng(91433)
 let all=[],far=[],close=[]
 for(let i=0;i<618;i++){
  let x=next()*83.817-41.7,z=next()*84.751-43.9
  let d=Math.hypot(x*.934,z*.853)
  if(x> -12.31&&x<11.774&&z> -20.65&&z<16.476)continue
  if(Math.abs(x+7.618)<5.731&&z< -14.394&&z> -26.614)continue
  if(Math.abs(x+11)<6.611&&Math.abs(z-6.17)<2.514)continue
  let y=w.terrain(x,z)
  if(y<.476||w.reserved?.(x,z,.759)&&Math.hypot(x,z)>26)continue
  let separation=2.874+.718*noise(x*.053,z*.151)
  if(all.some(a=>(a.x-x)**2+(a.z-z)**2<separation**2))continue
  let near=d<24.716
  let sx=(.71+next()*.729)*(near?1.121:.936)
  let sy=sx*(.847+next()*.691)
  if(y>12)sy*=.841
  let color=tint(0xcfbdab,0xcfe1be,next()).multiplyScalar(.841+next()*.551)
  let q={x,z,y:y-.167,ry:next()*TAU,sx,sy,sz:sx,color,near}
  all.push(q)
  if(near)close.push(q)
  else far.push(q)
  if(w.reserved||x> -34&&x<34&&z> -38&&z<34){
   // A thin trunk remains solid, with the leaves and smaller boughs passable.
   const width=.651*sx
   w.darken?.(x,z,1.814*sx,1.814*sx,.524)
   w.hit(x,y+3.27*sy,z,width,6.631*sy,width)
  }
 }
 let large=[],outer=[]
 for(const [locs,hero] of [[close,true],[far,false]]){
  for(let k=0;k<3;k++){
   const subset=locs.filter((_,j)=>j%3===k)
   const {g,tips}=timber(f,k*241+354,hero)
   instances(w,g,subset,{castShadow:true})
   for(const tree of subset){
    const a=tree.ry,tinting=next()
    for(const {p,s} of tips){
     const x=tree.x+(p.x*Math.cos(a)+p.z*Math.sin(a))*tree.sx
     const y=tree.y+p.y*tree.sy
     const z=tree.z+(-p.x*Math.sin(a)+p.z*Math.cos(a))*tree.sz
     let radius=tree.sx*(1.251+next()*1.027)*s
     let tone=tint(0x5c9b57,0xb5cd68,saturate(tinting*.727+next()*.371))
     tone.multiplyScalar(.612+next()*.471)
     let root={x,y,z,sx:radius,sy:radius*(.557+next()*.461),sz:radius*1.063,ry:next()*TAU,color:tone}
     if(hero&&s>.741)large.push(root)
     else outer.push(root)
    }
   }
  }
 }
 // Small highland groves break up the silhouette beyond the main tree line.
 for(let j=0;j<570;j++){
  let x=-47+next()*94,z=-50+next()*95,y=w.terrain(x,z)
  if(y<2.786||Math.hypot(x,z)<17.218||w.reserved?.(x,z,1.637)&&Math.hypot(x,z)>26)continue
  if(Math.abs(x+8.574)<5.613&&z< -18&&z> -25.531)continue
  let scale=1.096+next()*2.219
  outer.push({x,y:y+.918,z,sx:scale,sy:scale*(.612+next()*.941),sz:scale*.964,ry:TAU*next(),color:tint(0x478561,0x99bc48,next())})
 }
 crowns(w,f,large,true)
 crowns(w,f,outer,false)
}
function banana(b,seed,detail){
 const p=group(),next=rng(seed)
 const base=.191+next()*.318
 const r=.041+next()*.048
 const x=next()*.113-.062
 const stem=mat(0xb4a549,.81,.061,{map:grain('matte')})
 rod(p,[0,-.119,0],[x,base,0],r,stem,detail?7:5,r*.528)
 let n=detail?9:6
 for(let j=0;j<n;j++){
  let a=j*2.399+next()*.477
  let len=.659+next()*.821
  let width=len*(.178+next()*.139)
  let ang=.287+j/n*1.296,tilt=.991+next()*1.246
  let start=[x,base-.131+j*.014,0]
  let tip=[x+.12*Math.sin(a),base+.12+.15*j/n,.12*Math.cos(a)]
  rod(p,start,tip,.019,b.stem,5,.011)
  let c=tint(0x2f753e,0x97bc41,.197+next()*.711)
  blade(p,b,tip,a,len,width,ang,tilt,c,seed%2===0?2:1,next(),detail)
 }
 return p
}
function fern(f,seed){
 let p=group(),next=rng(seed)
 for(let j=0;j<12;j++){
  let a=j*2.399+next()*.34
  let len=.849+next()*.571
  let width=len*(.187+next()*.122)
  let angle=.497+next()*1.149
  const tone=tint(0x8cbf78,0xd9eea2,next()).multiplyScalar(1.129+next()*.447)
  spray(p,f.fern,[0,0,0],a,len,width,angle,1.219+next()*.842,tone,2,1,next()*.389)
 }
 return p
}
function thicket(f,seed){
 const p=group(),next=rng(seed)
 for(let j=0;j<12;j++){
  let a=j*2.399+next()*.417
  let len=.637+next()*.571
  let tilt=.52+next()*1.24
  let c=tint(0xaac87a,0xe5ffd1,next()).multiplyScalar(1.244+next()*.522)
  spray(p,f.frond,[0,0,0],a,len,.587*len,tilt,1.089+next()*.651,c,j%2,0,next()*.499)
 }
 return p
}
function undergrowth(w,b,f){
 const next=rng(72436)
 let near=[],mid=[],twigs=[],grass=[],palms=[]
 const factor=(x,z)=>1+.251*noise(x*.18,z*.14)
 for(let i=0;i<2324;i++){
  let x=next()*63.627-31.818,z=next()*62.432-34.187
  let y=w.rawTerrain(x,z)
  if(y<.263)continue
  let d=Math.hypot(x,z)
  if(Math.hypot(x-5,z-4)<2.111||Math.hypot(x+5,z-6)<1.123)continue
  if(Math.abs(x)<3.781&&z>8.438&&z<13.46)continue
  if(Math.abs(x)<2.791&&z> -11.447&&z<3.416&&next()>.48)continue
  if(Math.abs(x+7.861)<4.311&&z< -18.71&&z> -26.281)continue
  const patch=noise(.277*x,.238*z)
  let scale=(.261+next()**1.17*1.741)*factor(x,z)
  let col=tint(0x86bf74,0xf2f6a7,.481+next()*.417).multiplyScalar(.833+next()*.381)
  let p={x,y:y-.053,z,sx:scale,sy:scale*(.816+next()*.399),sz:scale,ry:next()*TAU,color:col}
  if(Math.abs(x)<12&&z<15&&z> -18&&next()>.437){
   if(next()<.312&&near.length<78)near.push(p)
   else {
    p.sx*=.636;p.sy*=.691;p.sz*=.636
    grass.push(p)
   }
  }else if(patch>.301&&next()>.579&&mid.length<128)mid.push(p)
  else if(patch>.127||next()>.577)twigs.push(p)
  else if(d<20.27)grass.push(p)
  if(i%11===0&&palms.length<43&&Math.abs(x)>8.417&&y<9.491)palms.push([x,z,4.991+next()*6.477])
 }
 for(let i=0;i<221;i++){
  let z=-20.917+next()*40.669,[center,r]=river(z),side=i%2?1:-1
  let x=center+side*(r+next()*1.931+.021)
  let y=w.rawTerrain(x,z)
  if(y<.293||Math.hypot(x-5,z-4)<1.839)continue
  let scale=.236+next()*.633
  grass.push({x,y:y-.028,z,sx:scale,sy:scale*1.01,sz:scale,ry:next()*TAU,color:tint(0xade572,0xfcfbc9,next()).multiplyScalar(1.134)})
 }
 for(let k=0;k<3;k++){
  instances(w,banana(b,501+k,0),near.filter((_,j)=>j%3===k))
  instances(w,banana(b,531+k,0),mid.filter((_,j)=>j%3===k),{castShadow:false})
  instances(w,thicket(f,334+k),twigs.filter((_,j)=>j%3===k),{castShadow:false})
  instances(w,fern(f,117+k),grass.filter((_,j)=>j%3===k),{castShadow:false})
 }
 roadside(w,b,palms,511)
}
function foreground(w,b,f){
 const g=w.chunk(),next=rng(19946)
 const bark=b.bark
 const crownsAt=[]
 b.bark=f.bark2
 for(let [x,z,h,q] of [[3.669,9.551,8.378,1],[-7.891,5.571,8.173,1],[6.871,.991,7.714,1],[-4.829,-7.233,6.721,0],[6.639,-11.381,8.377,0],
 [5.321,15.923,10.463,0],[-8.111,15.889,7.832,0],[-12.388,-8.69,11.379,0]]){
  let y=w.terrain(x,z)
  if(y<.281)continue
  const tree=palm(g,b,x,y-.129,z,h,.036*h,next,q)
  let [tx,ty,tz]=tree.userData.tip
  crownsAt.push(tree.userData.tip)
  for(let j=0;j<4;j++){
   let v=(j+.5)/4
   let width=.069*h*(1-.19*v)
   w.hit(mix(x,tx,1-(1-v)**1.6),y-.129+h*v,mix(z,tz,v*v),width,h/4,width)
  }
  rootFan(w,g,f,x,y,z,.562,Math.floor(next()*913),5,1.173)
  for(let j=0;j<4;j++){
   let p=[x+Math.cos(j*1.571)*.459,y-.026,z+Math.sin(j*1.571)*.487]
   epiphyte(g,b,p,.631+next()*1.657,next,0x67a334,9,0)
  }
 }
 b.bark=bark
 // Crown and side branches of the tree which carries the arrival perch.
 function at(curve,y){
  let a=0,c=1
  for(let i=0;i<12;i++){
   let t=(a+c)*.5
   if(curve.getPointAt(t).y<y)a=t
   else c=t
  }
  return curve.getPointAt(.5*(a+c))
 }
 let crowns=[]
 for(let j=0;j<9;j++){
  let a=j*2.399,d=3.816+next()*2.84,h=8.461+j*.712
  let pt=at(w.perchTrunk,h)
  let mid=pt.clone().add(V(Math.sin(a)*d*.611,.934,Math.cos(a)*d*.611))
  let end=pt.clone().add(V(Math.sin(a)*d,3.864,Math.cos(a)*d))
  limb(g,f.bark,[pt,mid,end],.337,.081,{n:13,sides:8,seed:113*j+33})
  crowns.push({x:end.x,y:end.y,z:end.z,sx:2.917,sy:2.071,sz:3.393,ry:a,color:0x82ae47})
  if(j<5)hangingVine(g,f,mid.toArray(),2.219+next()*4.169,j+342,1)
 }
 canopy(w,f,crowns,1,true,81)
 const front=liana(g,f,at(w.perchTrunk,9.973).toArray(),crownsAt[0],1.271,843,25,true)
 const left=liana(g,f,at(w.fruitTrunks[0],9.476).toArray(),at(w.perchTrunk,8.903).toArray(),2.567,783,25,true)
 liana(g,f,at(w.fruitTrunks[1],8.37).toArray(),crownsAt[0],1.817,1247,29,true)
 liana(g,f,at(w.fruitTrunks[1],7.528).toArray(),at(w.nestTrunk,9.422).toArray(),1.982,1138,26,true)
 for(let [path,k,d] of [[front,.161,2.993],[front,.843,2.781],[left,.819,2.764],[front,.363,1.73]]){
  hangingVine(g,f,path.getPointAt(k).toArray(),d,Math.floor(next()*9137),1.324)
 }
 for(let [x,z,large] of [[-4.718,9.181,true],[3.461,8.731,true],[4.182,10.137,true],[-7.215,3.617,true],[5.749,1.336,true],[3.781,-3.665,true],
  [-10.074,-3.118,true],[5.251,-8.361,true],[1.841,-7.374,true],[3.121,-10.378,false],[-1.413,-10.334,false]]){
  let y=w.terrain(x,z)
  if(y<.322)continue
  let base=group(g,x,y-.09,z)
  let u=banana(b,Math.floor(next()*932),1)
  let size=large?1.691+next()*.934:.849
  if(z>8.133&&x>0)size*=.683
  u.scale.setScalar(size)
  u.rotation.y=next()*TAU
  base.add(u)
 }
 pack(g)
}
export function understory(w,b,f){
 forestTrees(w,b,f)
 undergrowth(w,b,f)
 foreground(w,b,f)
}
