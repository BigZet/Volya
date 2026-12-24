import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {circ,cloth,curved,disk,ease,grain,metal,nest,particles,profile,saturate,smooth,tile} from './details'

// One wing texture per species. The arched leading edge and scalloped hind
// lobes are cut from the texture rather than painted onto a single flat quad.
function morphoWing(){
 return tile('morpho',(c,w,h)=>{
  const next=rng(144)
  let p=c.createImageData(w,h)
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){
   let u=x/w,v=y/h
   let q=v-.43-.061*u
   let value=.732+.133*Math.sin(v*63+u*5.1)+.089*Math.sin(297*(u+v))+.29*next()
   let core=1-smooth((.17-u)*9)
   let wing=1-smooth((u-.721)*4)
   let f=(.321+.679*wing)*value*core
   let stripe=1-.476*Math.pow(.5+.5*Math.sin(521*v-62*u),4)
   p.data[k++]=139*f*stripe;p.data[k++]=249*f;p.data[k++]=252*value*core;p.data[k++]=255
  }
  c.putImageData(p,0,0)
  c.save()
  let outside=new Path2D()
  outside.moveTo(.057*w,.424*h)
  outside.bezierCurveTo(.191*w,.251*h,.534*w,.048*h,.937*w,.035*h)
  outside.bezierCurveTo(.986*w,.089*h,.941*w,.241*h,.887*w,.324*h)
  outside.bezierCurveTo(.847*w,.419*h,.733*w,.47*h,.672*w,.521*h)
  outside.bezierCurveTo(.844*w,.576*h,.818*w,.694*h,.712*w,.81*h)
  outside.bezierCurveTo(.645*w,.947*h,.471*w,.978*h,.417*w,.961*h)
  outside.bezierCurveTo(.317*w,.968*h,.109*w,.812*h,.064*w,.57*h)
  outside.closePath()
  c.lineWidth=.069*w
  c.strokeStyle='#162133'
  c.stroke(outside)
  c.strokeStyle='#142836c9';c.lineWidth=1.974
  for(let i=0;i<18;i++){
   let u=(i+.1)/17
   let theta=-.613+1.76*u
   let x=Math.cos(theta),y=Math.sin(theta)
   c.beginPath();c.moveTo(.085*w,.476*h)
   c.bezierCurveTo(w*(.161+.071*x),h*(.431+.041*y),w*(.437+.158*x),h*(.454+.38*y),w*(.131+x),h*(.461+y*1.078))
   c.stroke()
  }
  for(let [x,y,r] of [[.897,.139,.017],[.839,.226,.013],[.843,.279,.018],[.781,.362,.013],[.731,.662,.023],[.68,.766,.017],[.593,.844,.023],[.511,.903,.015]]){
   c.fillStyle='#fff2d3'
   c.beginPath();c.ellipse(x*w,y*h,r*w,r*.73*h,0,0,TAU);c.fill()
  }
  c.globalCompositeOperation='destination-in'
  c.fillStyle='#fff'
  c.fill(outside)
  c.restore()
 },384,512)
}
function flutter(w){
 const wing=grid(6,4,(u,v)=>{
  let h=.008*Math.sin(PI*u)-.004*v*v
  return {p:[.078*u,h,(v-.439)*.111],uv:[u,1-v]}
 },true)
 const m=mat(0xffffff,.437,.058,{map:morphoWing(),alphaTest:.317,side:T.DoubleSide,emissive:0x0a456f,emissiveIntensity:.371})
 m.userData.skipCanopy=true
 const next=rng(671)
 let routes=[]
 for(let [x,y,z,r,n] of [[5.12,3.22,4.4,1.27,7],[-5.02,1.22,5.94,2.133,4],[-7.04,3.39,-1.8,1.213,3],
  [-1.386,6.769,-9.55,2.621,4],[3.17,2.89,-4.713,2.013,3],[-7.295,1.559,-16.998,2.417,5],[6.665,5.873,-6.177,1.719,3]]){
  for(let i=0;i<n;i++){
   routes.push({x:x+(next()-.5)*r,y:y+next()*.531,z:z+(next()-.5)*r,r:r*(.487+next()*.672),scale:.813+next()*.774,
    phase:next()*TAU,pace:.736+next()*.822,pitch:next()*TAU})
  }
 }
 const wings=new T.InstancedMesh(wing,m,routes.length*2)
 const bodies=new T.InstancedMesh(new T.SphereGeometry(1,8,5),mat(0x171e26,.622,.098),routes.length)
 wings.frustumCulled=bodies.frustumCulled=false
 wings.receiveShadow=true
 w.live.add(wings,bodies)
 const locations=new T.Object3D(),flap=new T.Object3D(),matrix=new T.Matrix4()
 const colors=[0x32afff,0xffca68,0x42c4ff,0x339cf9,0x38d6ff,0xe9f7ff,0xf4d279]
 for(let i=0;i<routes.length;i++)for(let j=0;j<2;j++){
  let c=C(colors[i%colors.length]).multiplyScalar(1.731)
  wings.setColorAt(i*2+j,c)
 }
 w.tick((t,dt,s,pos)=>{
  let count=0
  for(let i=0;i<routes.length;i++){
   const p=routes[i]
   if((p.x-pos.x)**2+(p.y-pos.y)**2+(p.z-pos.z)**2>28*28)continue
   const a=t*p.pace+p.phase
   let drift=.541+.437*Math.sin(.544*a)
   let theta=2.153*a
   let x=p.x+p.r*drift*Math.cos(a),z=p.z+p.r*Math.sin(a*.761)
   let y=p.y+.182*Math.sin(theta)+.153*Math.sin(5.143*a+p.pitch)+.318*Math.cos(a*.87)
   let spin=Math.atan2(Math.sin(a),-.768*Math.cos(a*.761))
   let slope=.193*Math.cos(theta)
   locations.position.set(x,y,z)
   locations.rotation.set(slope,spin,.376*Math.sin(a),'YXZ')
   locations.scale.setScalar(p.scale)
   locations.updateMatrix()
   flap.rotation.set(0,0,0);flap.scale.set(.0047,.0046,.0361);flap.updateMatrix()
   bodies.setMatrixAt(count,matrix.multiplyMatrices(locations.matrix,flap.matrix))
   const beat=.153+.941*Math.sin(t*(28.167+4.175*p.pace)+p.phase)
   for(let j=0;j<2;j++){
    let side=j===0?1:-1
    flap.rotation.set(0,j*PI,beat,'ZYX')
    flap.rotation.z=side*beat
    flap.scale.setScalar(1)
    flap.updateMatrix()
    wings.setMatrixAt(count*2+j,matrix.multiplyMatrices(locations.matrix,flap.matrix))
   }
   count++
  }
  wings.count=count*2
  bodies.count=count
  wings.instanceMatrix.needsUpdate=true;bodies.instanceMatrix.needsUpdate=true
 })
 w.cleanup.push(()=>{wings.dispose();bodies.dispose()})
}
function drift(w){
 const next=rng(843)
 let petals=[]
 let place=(x,y,z,r,n)=>{
  for(let j=0;j<n;j++)petals.push({
   x:x+r*(next()-.5),y,z:z+r*(next()-.5),r:.018+next()*.041,v:.036+next()*.051,phase:next()*TAU,a:next()
  })
 }
 place(-1.38,11.78,-8.911,17.782,43)
 place(.717,8.378,6.834,19.493,49)
 const blade=grid(4,5,(u,v)=>{
  let f=(u-.5)*Math.pow(Math.sin(v*PI),.677)
  return [f,.243*f*f+v*.392,(v-.5)*1.713]
 },true)
 const material=mat(0xffffff,.776,.076,{side:T.DoubleSide})
 const flying=new T.InstancedMesh(blade,material,petals.length)
 const matrix=new T.Object3D()
 flying.frustumCulled=false
 w.live.add(flying)
 petals.forEach((p,i)=>flying.setColorAt(i,C(i%3===0?0xdd9358:i%3===1?0xeab45c:0xb3ba49)))
 w.tick(t=>{
  for(let i=0;i<petals.length;i++){
   let p=petals[i],v=(t*p.v+p.a)%1
   let weight=Math.sin(v*PI)**.347*p.r
   let x=p.x+.977*Math.cos(t*1.871+p.phase)+.71*Math.sin(v*8+p.phase)
   let z=p.z+.55*Math.sin(t*.877+p.phase)+.48*v
   let y=mix(p.y,Math.max(w.terrain(x,z),w.waterLevel),v)
   matrix.position.set(x,y,z);matrix.scale.setScalar(weight)
   matrix.rotation.set(p.phase+.471*Math.sin(3.912*t),t*1.812+p.a,.67*Math.cos(t*1.331+p.phase))
   matrix.updateMatrix();flying.setMatrixAt(i,matrix.matrix)
  }
  flying.instanceMatrix.needsUpdate=true
 })
 w.cleanup.push(()=>flying.dispose())
}
function celebration(w){
 let start=-10,previous=null
 const next=rng(6148),count=198
 const ps=[],metas=[],colors=[]
 for(let i=0;i<count;i++){
  let theta=TAU*next(),v=.377+next()*3.667
  let c=C([0xffd256,0xff9439,0xffdaa6,0xd3ffb8,0xffdf6c][i%5])
  ps.push(0,0,0);colors.push(c.r,c.g,c.b)
  metas.push({dx:v*Math.sin(theta),dz:v*Math.cos(theta),rise:2.743+next()*3.469,delay:next()*.726})
 }
 let map=tile('pollen',(c,w,h)=>{
  let g=c.createRadialGradient(32,32,0,32,32,32)
  for(let [v,color] of [[0,'#ffffff'],[.241,'#ffffffe4'],[.441,'#ffffff63'],[1,'#ffffff00']])g.addColorStop(v,color)
  c.fillStyle=g;c.fillRect(0,0,w,h)
 },64)
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(ps,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const m=new T.PointsMaterial({map,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.791,size:.177})
 let points=new T.Points(geom,m)
 points.frustumCulled=false
 w.live.add(points)
 w.tick((t,dt,s)=>{
  if(s.finished&&previous===false)start=t
  previous=!!s.finished
  const age=t-start
  points.visible=age<3.851&&age>=0
  if(!points.visible)return
  m.opacity=.871*(1-smooth((age-2.226)*.616))
  for(let i=0;i<count;i++){
   let p=metas[i],u=age-p.delay
   let d=.242+.427*u+.27*Math.sin(u*1.539)
   let h=6.463+p.rise*u-1.933*u*u
   geom.attributes.position.setXYZ(i,p.dx*d,u>0?h:-50,-10+p.dz*d)
  }
  geom.attributes.position.needsUpdate=true
 })
}
export function forestLife(w){
 flutter(w)
 drift(w)
 celebration(w)
}

