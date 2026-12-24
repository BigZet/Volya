import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {vanes,rings,vortex,relics} from './shared'
import {circ,cloth,curved,ease,grain,metal,particles,profile,saturate,smooth,tile} from './details'

function compass(){
 return tile('wind-rose',(c,w,h)=>{
  c.fillStyle='#1c4b50';c.fillRect(0,0,w,h)
  c.translate(w*.5,h*.5)
  const stroke=(r,t,col='#f1ce88')=>{
   c.strokeStyle=col;c.lineWidth=t
   c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
  }
  stroke(481,7);stroke(495,4);stroke(405,2);stroke(367,5);stroke(214,3)
  for(let i=0;i<96;i++){
   c.rotate(TAU/96)
   c.fillStyle='#f3d8a4';c.fillRect(-1.5,-479,3,i%6?22:55)
  }
  for(let i=0;i<8;i++){
   if(i%2===0){
    c.textAlign='center';c.textBaseline='middle';c.font='bold 78px Arial'
    c.fillStyle=i?'#ffe1a0':'#ff7952'
    c.fillText(['С','В','Ю','З'][i/2],0,-320)
   }
   for(let a of [-1,1]){
    c.fillStyle=i===0?a===1?'#ff7845':'#bd3925':a===1?'#ffc875':'#ffe7b5'
    c.beginPath();c.moveTo(0,i%2?-228:-270);c.lineTo(62*a,-62);c.lineTo(0,0);c.fill()
   }
   c.rotate(PI/4)
  }
  stroke(67,7)
 },1024)
}
function cut(g,points,th,m){
 let shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 let geom=new T.ExtrudeGeometry(shape,{depth:th,bevelEnabled:true,bevelSegments:2,bevelSize:.008,bevelThickness:.008,curveSegments:6})
 let blade=mesh(g,geom,m,th*.5);blade.rotation.y=-PI*.5
 return blade
}
function weathervane(w,m,i){
 const [x,y,z]=vanes[i],p=group(w.g,x,y,z)
 ao(p,0,.003,0,4.556,4.556,.42)
 cyl(p,0,.036,0,1.823,.069,m.antique,61,1.775)
 circ(p,0,.065,0,1.738,.021,m.brass,60)
 const rose=mesh(p,new T.CircleGeometry(1.719,63),mat(0xfff4d6,.47,.28,{map:compass()}),0,.075,0)
 rose.rotation.x=-PI*.5
 w.hit(x,y+.037,z,2.843,.075,2.841)
 profile(p,0,0,0,[[.415,.069],[.414,.134],[.348,.184],[.326,.192],[.29,.272],[.228,.297],[.185,.328],
 [.169,.463],[.121,.511],[.089,.62],[.052,.76],[.037,2.218],[.026,2.236]],m.dark,24)
 for(let [r,t] of [[.351,.173],[.308,.263],[.178,.439],[.099,.641],[.069,1.394],[.064,1.52],[.058,1.671],[.065,2.151]]){
  circ(p,0,t,0,r,.019,m.brass,19)
 }
 for(let j=0;j<4;j++){
  const r=group(p);r.rotation.y=j*PI*.5
  rod(r,[0,.784,0],[0,.165,.772],.018,m.antique,8)
  cyl(r,0,.114,.772,.059,.076,m.antique,8)
 }
 w.hit(x,y+.476,z,.389,.962,.396)
 w.hit(x,y+1.54,z,.089,1.278,.089)
 const vane=group(w.live,x,y+1.48,z)
 const sign=metal(0xfec061,.322,.677)
 rod(vane,[0,0,-1.197],[0,0,1.117],.032,m.antique,10)
 cut(vane,[[-1.45,0],[-.962,.142],[-1.088,0],[-.962,-.142]],.024,sign)
 cut(vane,[[.619,0],[.79,.136],[1.18,.164],[1.031,0],[1.18,-.164],[.791,-.136]],.02,m.copper)
 for(let j=0;j<4;j++)for(let a of [-1,1]){
  let z=.695+.091*j
  rod(vane,[a*.021,0,z],[a*.021,.118,z+.121],.013,sign,6)
  rod(vane,[a*.021,0,z],[a*.021,-.118,z+.121],.013,sign,6)
 }
 // Weathered brass bird on a bearing, with a cut-out flying silhouette.
 cut(vane,[[-.812,.114],[-.749,.278],[-.675,.326],[-.551,.339],[-.461,.269],[-.383,.21],
 [-.249,.246],[-.071,.443],[.336,.647],[.096,.43],[.341,.493],[.071,.321],[.312,.32],[.077,.204],
 [.191,.15],[.455,.138],[.604,.181],[.487,.083],[.597,.036],[.087,.029],[-.043,-.014],[-.369,.004],
 [-.477,.075],[-.584,.212],[-.665,.197],[-.702,.112],[-.744,.19]],.028,sign)
 for(let a of [-1,1]){
  oval(vane,.022*a,.274,-.639,.018,.019,.019,m.ink,11)
  pipe(vane,[[.031*a,.119,-.376],[.031*a,.15,-.146],[.031*a,.311,.088]],.016,m.copper,6,6)
 }
 cyl(vane,0,.028,0,.081,.162,m.dark,13)
 pack(vane)
 ;(w.compasses??=[])[i]=vane
 const flag=group(w.live,x,y+1.967,z)
 const shape=grid(19,5,(u,v)=>[0,(v-.5)*.479,.061+u*1.462])
 const points=shape.attributes.position,uv=shape.attributes.uv
 const fabric=cloth(0xff6526,.519);fabric.side=T.DoubleSide
 fabric.map=tile('vane-sock',(c,w,h)=>{
  c.fillStyle='#fc4a24';c.fillRect(0,0,w,h)
  c.fillStyle='#ffeaa9'
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(44+i*154,-7);c.lineTo(87+i*154,-7)
   c.lineTo(152+i*154,128);c.lineTo(87+i*154,263);c.lineTo(44+i*154,263);c.lineTo(109+i*154,128);c.fill()
  }
 },512,256)
 fabric.color.setHex(0xffffff)
 mesh(flag,shape,fabric)
 const beacon=mat(0xff843a,.29,.32,{emissive:0xff6131,emissiveIntensity:.87})
 oval(p,0,2.249,0,.111,.131,.111,beacon,16)
 const flare=glow(w.live,x,y+2.249,z,1.971,0xffb131,.83)
 const dark=new T.Color(0xfb7a26),green=new T.Color(0x61f9a1)
 let angle
 w.tick((t,dt,s)=>{
  const ready=!!s.vanes[i],target=s.direction[i],dir=s.headings[i]===-1?(target+1)%4:s.headings[i]
  const goal=-dir*PI*.5
  if(angle===undefined)angle=goal
  const error=goal-angle
  angle=ease(angle,angle+Math.atan2(Math.sin(error),Math.cos(error)),7.97,dt)
  vane.rotation.y=angle+Math.sin(3.132*t)*.0191
  flag.rotation.y=-target*PI*.5
  if(flag.userData.lastReady!==ready){
   flag.userData.lastReady=ready
   flare.material.color.copy(ready?green:dark)
   beacon.emissive.copy(ready?green:dark)
   beacon.color.copy(ready?green:dark)
   fabric.color.setHex(ready?0x9affbe:0xffffff)
  }
  flare.material.opacity=(ready?.42:.88)+.153*Math.sin(2*t)
  for(let j=0;j<points.count;j++){
   let u=uv.getX(j),v=uv.getY(j)
   let b=t*8.06-u*9.21+i*.611+v*.074
   let sway=u*(.098*Math.sin(b)+.054*Math.sin(b*1.721))
   let edge=.39-.072*u+.047*Math.cos(2.43*u)
   let tail=.149*(1-Math.abs(v-.5)*2)*u*u*u
   points.setXYZ(j,sway,(v-.5)*edge-u*.17+.057*u*Math.sin(b*.481),.055+u*1.514-tail)
  }
  points.needsUpdate=true;shape.computeVertexNormals()
 })
}
function thermals(w){
 const next=rng(41377)
 // Ribbon fragments mark the updraft without enclosing the player in a tube.
 const data=[],g=group(w.live)
 const material=flat(0xccffff,{side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.327,toneMapped:false,blending:T.AdditiveBlending})
 for(let [x,y,z] of vortex){
  const p=group(g,x,y,z)
  let strips=group(p)
  for(let j=0;j<13;j++){
   let a=next()*TAU,r=1.117+next()*1.373,h=next()*(13.51-Math.max(0,14-y))-6.9+Math.max(0,14-y)
   let length=.997+next()*1.147,th=.019+next()*.042
   const shape=grid(17,1,(u,v)=>{
    const ang=a+u*length
    return [Math.cos(ang)*r,h+u*1.574+(v-.5)*Math.sin(u*PI)*th,Math.sin(ang)*r]
   })
   mesh(strips,shape,material)
  }
  // Collapse the additive ribbons into a single rotating object per column.
  material.transparent=false;pack(strips);material.transparent=true
  strips.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false})
  for(let i=0;i<71;i++){
   data.push({x,y,z,phase:next(),a:next()*TAU,speed:.107+next()*.181,r:.631+next()*2.139,scale:.037+next()*.117})
  }
  w.tick(t=>{strips.rotation.y=t*1.32;strips.position.y=.591*Math.sin(2.14*t+x)})
 }
 const cloud=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),flat(0xffffff),data.length)
 cloud.frustumCulled=false;g.add(cloud)
 const d=new T.Object3D()
 data.forEach((a,i)=>cloud.setColorAt(i,C([0xb2f3ff,0xfff898,0x93eee5,0xffffff,0xffd673][i%5])))
 w.tick(t=>{
  for(let i=0;i<data.length;i++){
   const p=data[i]
   const f=(t*p.speed+p.phase)%1,a=p.a-t*1.6-TAU*f*.217,r=p.r*(.99+.219*Math.sin(a))
   const k=p.scale*Math.sin(f*PI)
   d.position.set(p.x+r*Math.cos(a),Math.max(p.y-8.103,6.91)+f*(p.y+8.757-Math.max(p.y-8.103,6.91)),p.z+r*Math.sin(a))
   d.scale.set(k*.367,k*.178,k*1.223)
   d.rotation.set(.7*Math.sin(a+t)-.934,-a,2.872*t+p.phase*TAU,'YXZ')
   d.updateMatrix();cloud.setMatrixAt(i,d.matrix)
  }
  cloud.instanceMatrix.needsUpdate=true
 })
 w.cleanup.push(()=>cloud.dispose())
}
function airGates(w){
 const gold=mat(0xff9b23,.239,.531,{emissive:0xf26d07,emissiveIntensity:1.514})
 const glowBand=flat(0xffed96,{toneMapped:false})
 const haloTex=tile('flightHalo',(c,width,h)=>{
  c.fillStyle='#00000000';c.fillRect(0,0,width,h)
  let r=width*.5,g=c.createRadialGradient(r,r,0,r,r,r)
  for(let [p,a] of [[0,0],[.598,0],[.67,.085],[.705,.42],[.717,.8],[.735,.3],[.799,.049],[1,0]])g.addColorStop(p,'rgba(255,180,46,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,width,h)
 },256)
 const halo=flat(0xffffff,{map:haloTex,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
 rings.forEach(([x,y,z],i)=>{
  let q=group(w.live,x,y,z),trail=group(q)
  if(i>0){
   const p=V(...rings[i-1])
   q.lookAt(p)
  }
  ring(q,0,0,0,4,.121,gold,64)
  ring(trail,0,0,0,4.207,.027,glowBand,70)
  for(let k=0;k<12;k++){
   const t=TAU*k/12
   let fin=group(trail,4.221*Math.cos(t),4.221*Math.sin(t),0);fin.rotation.z=t
   if(k%3===0){
    oval(fin,.041,0,0,.411,.143,.101,gold,10)
    oval(fin,.036,0,.052,.224,.077,.079,glowBand,9)
   }else oval(fin,.042,0,0,.143,.082,.052,gold,8)
  }
  pack(trail)
  const flare=plane(q,0,0,0,11.162,11.162,halo)
  flare.renderOrder=3
  let passed=-5
  w.tick((t,dt,s)=>{
   const index=s.rings,unlocked=!!s.beacon&&s.vanes.every(Boolean)
   if(index<=i)passed=-5
   if(index===i+1&&passed===-5)passed=t
   const age=t-passed
   q.visible=unlocked&&(index<=i||age<.307)
   if(!q.visible)return
   const pulse=age<.307?1+.347*smooth(age/.307):1
   trail.rotation.z=t*.211
   trail.scale.setScalar(.989+.021*Math.cos(t*2.782))
   trail.visible=flare.visible=index===i||age<.307
   q.scale.setScalar(pulse)
  })
 })
}
function treasure(w){
 let gold=metal(0xffd878,.29,.675)
 gold.emissive.setHex(0xeb8911);gold.emissiveIntensity=.656
 gold.side=T.DoubleSide
 const quill=metal(0xffecb2,.211,.311)
 quill.emissive.setHex(0xf3a743);quill.emissiveIntensity=.912
 relics.forEach(([x,y,z],i)=>{
  const g=group(w.live,x,y,z),p=group(g)
  p.rotation.z=-.529
  curved(p,[[-.12,-.773,0],[0,-.247,0],[.06,.259,0],[.057,.655,0]],v=>.0221*(1-.791*v),quill,21,7)
  for(let side of [-1,1]){
   let shape=grid(33,4,(u,v,j,k)=>{
    const width=side*.179*Math.pow(Math.sin(u*PI),.581)*(1.274-.493*u)
    const a=-.036+.188*u-.084*u*u
    const notch=([4,13,21].includes(j)?1-v*.412:1)
    const y=-.448+u*.996
    return [a+v*width*notch,y+v*.173-v*v*.052,-.092*v*v+.017*Math.sin(u*7.11)]
   },side>0)
   mesh(p,shape,gold)
   for(let j=1;j<=21;j++){
    const u=j/22,width=side*.133*Math.pow(Math.sin(u*PI),.581)*(1.217-.474*u)
    let x=-.036+.188*u-.084*u*u,y=-.448+u*.996
    rod(p,[x,y,.016],[x+width,y+.104,-.048],.0056,quill,4,.002)
   }
  }
  pack(p)
  glow(g,0,0,0,3.872,0xffb82b,.81)
  w.tick((t,dt,s)=>{
   g.visible=!s.plumes.includes('plume'+i)
   g.position.y=y+.145*Math.sin(2.53*t)
   g.rotation.y=t*1.455
  })
 })
}


function raptor(w){
 const bird=group(w.live)
 const body=group(bird)
 const feather=mat(0xffffff,.837,.031,{map:grain('silk'),vertexColors:true,side:T.DoubleSide})
 const umber=mat(0x593b2a,.867,.012,{map:grain('silk')})
 const buff=mat(0xe5ca9d,.811,.016)
 const black=mat(0x191a18,.27,.18)
 // Tapered mantle, barred fan, pale breast, recurved bill.
 let mantle=grid(22,29,(u,v)=>{
  let a=u*TAU,s=Math.pow(Math.sin(v*PI),.61)*(1.29-.756*v)
  let x=Math.sin(a)*s*.164,y=Math.cos(a)*s*.16
  let t=.5+.5*Math.cos(a)
  let bar=.5+.5*Math.cos(v*101-Math.abs(x*19))
  let c=t<.47?tint(0x914824,0xfde4b7,.618+.35*bar):tint(0x352518,0x876142,.379+.33*bar)
  return {p:[x,y-.027*v,-.424+v*.932],c}
 })
 mesh(body,mantle,feather)
 oval(body,0,.049,-.351,.139,.139,.185,umber,18)
 oval(body,0,-.023,-.383,.109,.107,.112,buff,14)
 curved(body,[[0,.042,-.479],[0,.039,-.553],[0,.019,-.587],[0,-.024,-.587]],u=>.056*(1-.927*u),black,12,9)
 oval(body,0,.045,-.505,.07,.039,.041,0xd8a544,13)
 for(let a of [-1,1]){
  oval(body,.105*a,.075,-.445,.032,.031,.033,0xffb342,12)
  oval(body,.12*a,.077,-.458,.023,.023,.023,black,10)
  rod(body,[.123*a,.109,-.411],[.091*a,.098,-.504],.023,umber,7,.009)
  oval(body,.062*a,-.106,.211,.056,.051,.122,umber,12)
  for(let j=0;j<3;j++)rod(body,[.064*a,-.139,.264],[(.036+j*.024)*a,-.139,.409],.013,0xffae37,5,.004)
 }
 for(let j=-5;j<=5;j++){
  let f=group(body,0,-.021,.248)
  f.rotation.y=j*.067
  mesh(f,grid(3,15,(u,v)=>{
   const t=Math.pow(Math.max(.001,Math.sin(.084+v*3.042)),.213)
   const c=v>.929?0xcca579:v>.727?0x422d21:v>.637?0xaa7951:0x864a28
   return {p:[(u-.5)*.116*t,-Math.abs(j)*.002-.083*v+.021*v*v+.009*Math.sin(PI*u),.584*v],c}
  }),feather)
 }
 pack(body)
 let wings=[]
 for(const a of [-1,1]){
  let wing=group(bird,.093*a,.047,-.131)
  let arm=group(wing,.648*a,.099,-.068)
  mesh(wing,grid(15,9,(u,v)=>{
   const dorsal=.096*Math.sin(v*PI)+.015*Math.cos(u*2*PI)
   const contour=.055-.082*u-.091*Math.sin(u*PI)
   const c=tint(0x392821,0x8d6440,.338+.306*Math.cos(v*11.9+Math.sin(PI*u*17)))
   return {p:[u*.672*a,.107*u+dorsal,contour-.119+.379*v],c}
  },a===1),feather)
  mesh(arm,grid(9,6,(u,v)=>{
   const c=tint(0x493526,0xa97853,.234+.233*Math.cos(14*v+Math.cos(u*37)))
   return {p:[u*.416*a,.033*Math.sin(PI*v)-.091*u,.016-.132*Math.cos(u*PI*.5)+(.355-.167*u)*v],c}
  },a===1),feather)
  for(let j=0;j<23;j++){
   let primary=j>=13,u=primary?(j-13)/9:j/12
   let blade=group(primary?arm:wing)
   blade.position.set(a*(primary?.229+.116*u:.615*u),primary?-.012-.056*u:.082*u,.054-(primary?.079*u:.097*u))
   blade.rotation.y=a*(primary?.824+1.113*u:.068+.462*u)
   let length=primary?.516+.173*Math.sin(u*PI)-.102*Math.pow(u,7):.293+.09*Math.sin(u*PI)
   let width=primary?.136-.028*u:.112
   mesh(blade,grid(4,10,(s,v)=>{
    let shape=Math.pow(.001+Math.sin(v*PI),.31)
    let dx=width*(s-.471)*shape
    let c=tint(0x28201d,0x86674d,.137+.119*Math.sin(19*v)+.434*smooth((.69-v)*3))
    let drop=primary?.053*v*v:.032*v*v
    return {p:[a*(dx-.055*v*v),drop-.022*v-.009*Math.abs(s-.5)+.006*Math.cos(PI*s),length*v],c}
   },a===1),feather)
  }
  // Pack the rotating parts in their own local spaces.
  arm.removeFromParent();pack(wing);pack(arm);wing.add(arm)
  wings.push({wing,arm,a})
 }
 let flightPoint=V(),heading=V()
 let away=0
 function path(t,p){
  const x=1.8+15.725*Math.sin(t)+2.13*Math.sin(t*2)
  const z=-31.57+32.644*Math.cos(t)
  let y=25.139-6.339*Math.cos(t)+1.582*Math.sin(t*3)
  y+=4.572*smooth((-z-32)*.057)*smooth((7-x)*.127)
  y+=4.639*smooth((z+13)*.12)*smooth((-x-2)*.137)
  y+=1.883*smooth((-z-9)*.134)*smooth((x-5)*.122)*smooth((z+36)*.13)
  return p.set(x,y,z)
 }
 w.tick((t,dt,s,pos,now)=>{
  const scared=s.hawk>now
  away=ease(away,scared?1:0,scared?1.743:.578,dt)
  const angle=(now*.000329)%TAU
  path(angle,flightPoint)
  heading.subVectors(path(angle+.015,heading),flightPoint).normalize()
  const wave=Math.cos(t*3.087)
  const flap=(scared?.88:.054+.546*Math.pow(.5+wave*.5,2))*Math.sin(17.61*t)
  flightPoint.y+=away*31+.157*Math.sin(t*2.711)-flap*.118
  w.hawk=scared||away>.28?null:flightPoint
  bird.position.copy(flightPoint)
  let bank=.224+.423*Math.pow(Math.cos(angle),6)
  bird.rotation.set(Math.asin(heading.y)+away*.091,Math.atan2(-heading.x,-heading.z),bank,'YXZ')
  for(const {wing,arm,a} of wings){
   wing.rotation.z=a*(flap+.047)
   arm.rotation.z=a*(-.086-.253*Math.cos(17.613*t)-flap*.211)
   wing.rotation.x=-.071-.069*flap
  }
 })
}
export function cityFlight(w,m){
 vanes.forEach((v,i)=>weathervane(w,m,i))
 thermals(w)
 airGates(w)
 treasure(w)
 raptor(w)
}
