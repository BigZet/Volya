import * as T from 'three'
import {V,C,PI,TAU,grid,mesh,mat,flat,tex,textured,group,box,block,ring,rod,pipe,plane,cyl,oval,pack,glow,rng,ao} from './geo'
import {circ,disk,curved,profile,grain,tile} from './details'
import {pulleys,parcel,wreck,berth,drydock,clamp,curve,blend,wrap,glass,rank,dyes,heading,along,distance,wirePoint,runGates,cableGoal} from './diveRules'
import {sand} from './diveSound'
import {lineTarget,eyelet} from './diveTowing'
import {trimZone} from './divePhysics'
import {cleatRing,drum,sign,lacquer,plate,glazing} from './diveMaterials'
const {cos,sin,abs,pow,hypot}=Math

function vessel(parent,m,i){
 const g=group(parent),fixed=group(g)
 const paper=group(fixed,0,-.071,0)
 paper.rotation.z=.054
 cyl(paper,0,0,0,.123,.446,m.shell,25)
 cyl(paper,0,.218,0,.113,.035,m.nuts,21)
 ring(paper,0,.233,0,.092,.012,m.shell,17).rotation.x=.5*PI
 for(let k=0;k<2;k++)circ(paper,0,-.062+k*.037,0,.128,.016,m.red,19)
 for(let s of [-1,1]){
  const panel=group(paper,0,.059,s*.119)
  if(s<0)panel.rotation.y=PI
  sign(panel,0,0,0,.142,.099,rank(i),'#ffdca4','#503720')
 }
 const bottle=profile(g,0,0,0,[[.031,-.284],[.142,-.281],[.161,-.249],[.165,.124],[.156,.179],[.089,.236],[.062,.282],[.059,.426],[.073,.443],[.073,.476],[.056,.488]],glazing(0x54fcd3,1.71),27)
 bottle.renderOrder=5
 const copper=mat(0x478b73,.271,.42)
 for(let y of [-.243,.108])circ(fixed,0,y,0,.158,.013,copper,19)
 circ(fixed,0,.454,0,.077,.016,m.brass,16)
 cyl(fixed,0,.486,0,.052,.109,m.nuts,14,.061)
 cyl(fixed,0,.546,0,.064,.033,m.rim,13)
 ring(fixed,0,.617,0,.067,.014,m.shine,17)
 const band=group(fixed,0,-.238,0)
 cyl(band,0,-.02,0,.166,.077,m.gun,23,.173)
 circ(band,0,.017,0,.169,.012,m.brass,19)
 pack(fixed)
 const light=glow(g,0,.294,0,.82,0xffd66b,.544)
 return {g,update(d,b,t,now){
  g.visible=!!(d.phase==='bottles'&&b?.q&&b.on<=now&&!b.found)
  if(!g.visible)return
  const x=b.q[0],z=b.q[2]
  const offset=curve((now-b.on)/596)
  g.position.set(x,b.q[1]-.347*(1-offset)+b.work*.417,z)
  g.rotation.set(.133*sin(t*1.711+i),t*.46+i*.92,-.079+sin(t*2.319+i)*.132)
  light.material.opacity=.413+.286*sin(t*3.62+i)
 }}
}
function chest(parent,m){
 const root=group(parent),g=group(root),base=group(g)
 block(base,0,-.072,0,1.357,.752,1.027,m.nuts,1.881,.048)
 for(let j=0;j<4;j++)for(let s of [-1,1]){
  const x=.659*s,z=.524*s,y=-.349+j*.179
  block(base,0,y,z,1.312,.158,.044,m.oak,1.518,.012)
  block(base,x,y,0,.072,.149,1.002,m.oak,1.831,.011)
 }
 for(let s of [-1,1]){
  const z=s*.537,x=s*.434
  for(let y of [-.393,.248]){
   box(base,0,y,z,1.399,.082,.061,m.rim,.018,1)
   box(base,.691*s,y,0,.074,.091,1.092,m.rim,.013,1)
  }
  for(const a of [-1,1]){
   box(base,.429*a,-.069,z,.091,.707,.084,m.brass,.014,1)
   box(base,.669*a,-.081,z,.104,.736,.094,m.gun,.019,1)
   for(let h of [-.34,-.069,.21])disk(base,.429*a,h,z+s*.04,.021,.037,m.gun,6)
  }
  const front=group(base,0,-.018,.572*s)
  if(s<0)front.rotation.y=PI
  sign(front,0,-.072,0,.686,.279,'Д У Б О К','#162d35','#ffe6ab','К А М Б У З   •   0 1')
  disk(front,0,.189,.013,.067,.048,m.rim,12)
  ring(front,0,.113,.052,.057,.017,m.shine,13)
  pipe(base,[[x*1.59,.116,.153],[x*1.812,.11,.142],[x*1.813,.11,-.142],[x*1.59,.116,-.153]],.029,m.rim,11,7)
 }
 const lid=group(g,0,.298,-.513)
 block(lid,0,.063,.516,1.411,.189,1.129,m.nuts,1.37,.043)
 for(let s of [-1,1]){
  box(lid,s*.43,.147,.513,.091,.056,1.118,m.brass,.017,1)
  for(const z of [.138,.882])ring(lid,s*.391,.198,z,.077,.019,m.gun,13)
 }
 sign(lid,0,.159,.521,.559,.329,'ПОЧТА','#fbdfa9','#7c3c23','РЫБАМ ЛИЧНО').rotation.x=-PI*.5
 const inside=group(g,0,.298,0)
 box(inside,0,0,0,1.176,.062,.817,m.seam,.024)
 const random=rng(6133)
 for(let k=0;k<57;k++){
  const p=oval(inside,(random()-.5)*1.063,.017+random()*.093,(random()-.5)*.711,
   .077,.071,.061,[m.yellow,m.red,m.amber,m.shell][k%4],7)
 }
 pack(base);pack(lid);pack(inside)
 const shine=glow(g,0,.57,0,1.661,0xffd367,.42)
 const feet=ao(root,0,.031,0,2.77,2.28,.611)
 const flakes=new T.InstancedMesh(new T.IcosahedronGeometry(.044,0),m.shell,174)
 const o=new T.Object3D()
 const particles=Array.from({length:174},(_,i)=>{
  flakes.setColorAt(i,C([0xffab48,0xffedb2,0xd95623,0xac9048][i%4]))
  return [random()*TAU,.6+random()*3.547,.23+1.827*random(),.77+random()*1.27]
 })
 root.add(flakes);flakes.frustumCulled=false
 return {root,update(d,t,now){
  const c=d.cargo,fest=d.phase==='feast'||d.phase==='result'
  root.visible=!!c
  if(!c)return
  const elapsed=fest?d.phase==='result'?6:(now-d.at)*.001:0
  const grab=fest?curve(elapsed/1.53):0
  const target=along(c.q,drydock,grab)
  root.position.fromArray(target)
  g.rotation.set((c.tilt||0)*(1-grab),blend(c.yaw,0,grab),(c.bank||0)*(1-grab),'YXZ')
  const h=sand(target[0],target[2])-target[1]
  feet.position.y=h+.149;feet.material.opacity=.624*clamp(1.11+h*.181)
  shine.material.opacity=.31+.117*sin(t*3.11)+grab*.327
  lid.rotation.x=curve((elapsed-1.11)/.827)*1.847
  flakes.visible=elapsed>1.396
  if(flakes.visible){
   for(const [j,[a,r,lag,s]]of particles.entries()){
    const k=clamp((elapsed-1.296-lag)*.723)
    o.position.set(cos(a)*r*k,.36+2.641*sin(k*2.472)+.136*sin(t*4.137+a),sin(a)*r*k)
    o.scale.setScalar(k>0?s*clamp(1.67-k*1.31):.0001)
    o.updateMatrix();flakes.setMatrixAt(j,o.matrix)
   }
   flakes.instanceMatrix.needsUpdate=true
  }
 }}
}
function cable(parent,m,i){
 const n=19,k=6
 const geo=grid(k,n,(u,v)=>[cos(u*TAU),v,sin(u*TAU)])
 const pos=geo.attributes.position,norm=geo.attributes.normal
 const p=mesh(parent,geo,mat(dyes[i],.43,.331,{side:T.DoubleSide,emissive:dyes[i],emissiveIntensity:.144}))
 p.frustumCulled=false
 const hook=group(parent)
 ring(hook,0,0,0,.101,.027,m.chrome,13)
 disk(hook,0,-.097,0,.064,.044,m.brass,9)
 pack(hook)
 const origin=V(),tip=V(),tangent=V(),axis=V(),up=V()
 return (d,u,t)=>{
  hook.visible=p.visible=!!u?.line&&!u.offline
  if(!p.visible)return
  const base=wirePoint(u),to=lineTarget(d,u),line=u.sceneLine||u.line
  if(!base||!to){p.visible=hook.visible=false;return}
  origin.fromArray(base);tip.fromArray(to)
  if(line.type==='mail')tip.y+=.546+d.bottles[line.i].work*.416
  hook.position.copy(tip);hook.rotation.y=heading(base,to)
  const sag=line.type==='capstan'?.071:.076+clamp(((line.rest||0)-distance(base,to))*.766,0,1.147)
  const radius=line.type==='capstan'?.034:.024
  p.material.emissiveIntensity=.134+.97*(line.fray||0)
  for(let j=0;j<=n;j++){
   const h=j/n
   tangent.subVectors(tip,origin);tangent.y-=4*sag*(1-2*h);tangent.normalize()
   axis.set(0,1,0);if(abs(tangent.y)>.956)axis.set(1,0,0)
   axis.cross(tangent).normalize()
   up.crossVectors(tangent,axis).normalize()
   for(let q=0;q<=k;q++){
    const idx=j*(k+1)+q,a=q*TAU/k
    const x=axis.x*cos(a)+up.x*sin(a),y=axis.y*cos(a)+up.y*sin(a),z=axis.z*cos(a)+up.z*sin(a)
    pos.setXYZ(idx,blend(origin.x,tip.x,h)+x*radius,blend(origin.y,tip.y,h)+y*radius-4*h*(1-h)*sag,blend(origin.z,tip.z,h)+z*radius)
    norm.setXYZ(idx,x,y,z)
   }
  }
  pos.needsUpdate=true;norm.needsUpdate=true
 }
}
function gateSet(root,m){
 const gates=[]
 for(let i=0;i<6;i++){
  const g=group(root),metal=group(g)
  const mask=flat(0x8bf6d4,{transparent:true,opacity:.681,depthWrite:false,blending:T.AdditiveBlending})
  ring(g,0,0,0,1,.022,mask,47)
  for(let k=0;k<12;k++){
   const a=k*TAU/12
   const l=ring(metal,0,0,0,1,.034,k%3===0?m.brass:m.gun,6,.221)
   l.rotation.z=a-.109
   oval(metal,cos(a),sin(a),0,.044,.044,.044,m.cyan,6)
  }
  pack(metal)
  const pulse=ring(g,0,0,0,.944,.009,mask,38)
  gates.push({g,mask,pulse})
 }
 return (d,t)=>{
  const route=runGates(d.hard,d.tide)
  for(const [i,s]of gates.entries()){
   const gateway=route[i]
   s.g.visible=!!gateway&&d.phase==='raising'&&i===d.cargo?.gate
   if(!s.g.visible)continue
   const {q,axis,r}=gateway
   s.g.position.fromArray(q)
   s.g.rotation.set(axis===1?PI/2:0,axis===0?PI/2:0,0)
   s.g.scale.setScalar(r)
   s.mask.opacity=.656+.243*cos(t*4.35)
   s.pulse.scale.setScalar(.96+.076*cos(t*3.67))
  }
 }
}
function capstanMarks(root,m){
 const parts=pulleys.map(p=>{
  const g=group(root,...p.q)
  const line=flat(0xffcb69,{transparent:true,opacity:.38,depthWrite:false})
  const loops=[-1,1].map(s=>circ(g,0,s,0,2.318,.023,line,59))
  const arrows=group(g)
  for(let i=0;i<8;i++){
   const ray=group(arrows);ray.rotation.y=i*PI/4
   for(const s of [-1,1])rod(ray,[-.108,0,2.171+s*.119],[.089,0,2.171],.027,m.amber,6)
  }
  pack(arrows)
  return {g,line,loops,arrows}
 })
 return (d,t)=>{
  for(let i=0;i<2;i++){
   const v=parts[i],w=d.wheels[i]
   v.g.visible=d.phase==='turn'&&!w?.open
   if(!v.g.visible)continue
   v.line.color.setHex(w.who&&abs(w.drift)<trimZone(d.hard)?0x72ffd3:0xffcb69)
   v.line.opacity=w.who?.49:.19
   const sign=w.sign
   v.arrows.rotation.y=t*1.17*sign
   v.arrows.scale.x=sign
   v.loops[0].position.y=-trimZone(d.hard)
   v.loops[1].position.y=trimZone(d.hard)
  }
 }
}
function pulses(root){
 const waves=Array.from({length:8},()=>{
  const material=flat(0x71fff1,{transparent:true,opacity:.411,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  const band=ring(root,0,0,0,1,.006,material,63)
  band.visible=false;band.rotation.x=PI*.5
  return {band,material,at:-1}
 })
 let i=0
 function event(e){
  if(!e.q||!['ping','chime','gate','key','photo','recover','bump','glass'].includes(e.name))return
  const v=waves[i++%waves.length]
  v.at=e.at;v.band.position.fromArray(e.q)
  v.band.rotation.x=e.name==='glass'?0:PI*.5
  v.material.color.setHex(e.name==='ping'?0x74f4ff:e.name==='glass'?0xc1f7ff:0xffce73)
  v.radius=e.name==='ping'?21.631:e.name==='bump'?1.913:5.173
  v.ms=e.name==='ping'?1243:861
 }
 function update(now){
  for(const v of waves){
   if(v.at<0)continue
   const k=clamp((now-v.at)/v.ms)
   v.band.visible=k<1
   if(!v.band.visible){v.at=-1;continue}
   v.band.scale.setScalar(.317+v.radius*k)
   v.material.opacity=.447*(1-k)
  }
 }
 return {event,update}
}
export function instruments(root,m){
 const g=group(root),bottles=Array.from({length:4},(_,i)=>vessel(g,m,i))
 const ropes=Array.from({length:6},(_,i)=>cable(g,m,i))
 const treasure=chest(g,m),targets=gateSet(g,m),wheels=capstanMarks(g,m),waves=pulses(g)
 return {event:waves.event,
  update(d,t,now){
   for(let i=0;i<4;i++)bottles[i].update(d,d.bottles[i],t,now)
   for(let i=0;i<6;i++)ropes[i](d,d.crew.find(v=>v.slot===i),t)
   treasure.update(d,t,now);targets(d,t);wheels(d,t);waves.update(now)
  }}
}
