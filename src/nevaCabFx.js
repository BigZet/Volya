import * as T from 'three'
import {V,C,group,canvasTex,tex,rng,PI} from './geo'
import {chevrons} from './nevaCabNavigation'
import {padHeight} from './nevaCabSchool'

const {abs,sin,cos,hypot,min,max,exp,round}=Math
const clip=t=>min(1,max(0,t))
function tread(){
 return tex('cab-tyres',()=>canvasTex(96,176,(c,w,h)=>{
  const random=rng(395637)
  c.fillStyle='#191712';c.fillRect(0,0,w,h)
  for(let i=0;i<5;i++){
   c.clearRect(i*22.2,0,3.8,h)
   c.strokeStyle='#1f2218';c.lineWidth=1.87
   for(let j=0;j<10;j++){
    c.beginPath();c.moveTo(i*22,j*18);c.lineTo(i*22+20,j*18+15);c.stroke()
   }
  }
  for(let i=0;i<7914;i++){
   c.fillStyle=i%2?'#73695661':'#251e1887'
   const x=random()*w,y=random()*h
   c.fillRect(x,y,random()*2,1+random()*5)
   c.clearRect(x,y,.51,1.63)
  }
  const shade=c.createLinearGradient(0,0,w,0)
  shade.addColorStop(0,'#0000');shade.addColorStop(.14,'#000');shade.addColorStop(.82,'#000');shade.addColorStop(1,'#0000')
  c.globalCompositeOperation='destination-in';c.fillStyle=shade;c.fillRect(0,0,w,h)
 }))
}
function vapor(){
 return tex('cab-vapor',()=>canvasTex(144,144,(c,w,h)=>{
  const random=rng(826)
  for(let i=0;i<118;i++){
   const a=random()*PI*2,r=37*random(),x=72+cos(a)*r,y=72+sin(a)*r
   const mist=c.createRadialGradient(x,y,1,x,y,17+11*random())
   mist.addColorStop(0,'#ffffff27');mist.addColorStop(1,'#ffffff00')
   c.fillStyle=mist;c.fillRect(0,0,w,h)
  }
 }))
}
function flakes(parent,map,n,road){
 const geometry=new T.BufferGeometry(),indices=[]
 const pos=new T.Float32BufferAttribute(new Float32Array(n*12),3).setUsage(T.DynamicDrawUsage)
 const hue=new T.Float32BufferAttribute(new Float32Array(n*16),4).setUsage(T.DynamicDrawUsage)
 const uv=new T.Float32BufferAttribute(new Float32Array(n*8),2)
 for(let i=0;i<n;i++){
  const k=i*4
  uv.setXY(k,0,0);uv.setXY(k+1,1,0);uv.setXY(k+2,1,1);uv.setXY(k+3,0,1)
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 geometry.setIndex(indices);geometry.setAttribute('position',pos);geometry.setAttribute('color',hue);geometry.setAttribute('uv',uv)
 const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,
  polygonOffset:road,polygonOffsetFactor:-1,polygonOffsetUnits:-2,toneMapped:!road})
 material.forceSinglePass=true
 const mesh=new T.Mesh(geometry,material)
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=road?0:4
 parent.add(mesh)
 let frames=0
 function quad(a,b,c,d,alpha,shade=1){
  if(frames>=n)return
  const k=frames++*4
  pos.setXYZ(k,...a);pos.setXYZ(k+1,...b);pos.setXYZ(k+2,...c);pos.setXYZ(k+3,...d)
  for(let j=0;j<4;j++)hue.setXYZW(k+j,shade,shade,shade,alpha)
 }
 function done(){
  mesh.visible=frames>0
  if(!frames)return
  geometry.setDrawRange(0,frames*6)
  pos.needsUpdate=hue.needsUpdate=true
  frames=0
 }
 return {done,quad}
}
function tyres(parent){
 const rubber=flakes(parent,tread(),648,true),puffs=flakes(parent,vapor(),146,false)
 const rubberMarks=[],clouds=[]
 const byCar=new Map()
 const random=rng(726)
 const fresh=(x,z,yaw,ratio)=>[x+cos(yaw)*ratio,3.079+padHeight(x,z),z-sin(yaw)*ratio]
 function treadMark(old,rc,x,z,a,sd,now,load){
  const n=rc?1:-1
  const left=fresh(x,z,a,.798*n-.093)
  const right=fresh(x,z,a,.798*n+.093)
  const last=old[rc]
  old[rc]=[left,right]
  if(last){
   rubberMarks.push({a:last[0],b:last[1],c:right,d:left,t:now,load})
   if(rubberMarks.length>616)rubberMarks.shift()
  }
  if(now-old.smoke>57&&load>.138){
   const [u,,v]=fresh(x,z,a,.812*n)
   clouds.push({x:u,y:3.119+padHeight(u,v),z:v,dx:sd*.177+n*random()*.327,dz:.86*random()-.376,k:random()+.717,load,t:now})
   if(clouds.length>139)clouds.shift()
  }
 }
 function update(fleet,g,now){
  const p=g.flight.p
  for(const q of Object.values(fleet)){
   if(q.kind!=='car'||!q.owner)continue
   const a=q.yaw,x=q.x+sin(a)*1.466,z=q.z+cos(a)*1.466
   const speed=hypot(q.speed,q.slide||0)
   const slide=clip((max(q.skid||0,q.hand?.529:0)-.249)*1.362)
   if(slide<.053||speed<2.71||p.distanceToSquared(q)>47*47||abs(x-32.5)<4.03&&abs(z+85.89)<13.94){
    byCar.delete(q.id);continue
   }
   let old=byCar.get(q.id)
   const d=old?hypot(x-old.x,z-old.z):6
   if(d<.207)continue
   if(!old||d>2.42||now-old.t>165)byCar.set(q.id,old={smoke:0})
   const load=.235+.551*slide
   for(let side of [0,1])treadMark(old,side,x,z,a,q.slide||0,now,load)
   if(now-old.smoke>57)old.smoke=now
   old.t=now;old.x=x;old.z=z
  }
  while(rubberMarks.length&&now-rubberMarks[0].t>15385)rubberMarks.shift()
  while(clouds.length&&now-clouds[0].t>1529)clouds.shift()
  for(const q of rubberMarks){
   if(abs(q.a[0]-p.x)>51||abs(q.a[2]-p.z)>51)continue
   rubber.quad(q.a,q.b,q.c,q.d,q.load*clip((15385-(now-q.t))*.000227))
  }
  const basis=g.cam.matrixWorld.elements
  for(const q of clouds){
   const t=clip((now-q.t)/1529),size=.129+t*.863*q.k
   const x=q.x+q.dx*t,y=q.y+t*.642*q.k,z=q.z+q.dz*t
   const point=(u,v)=>[x+(u*basis[0]+v*basis[4])*size,y+(u*basis[1]+v*basis[5])*size,z+(u*basis[2]+v*basis[6])*size]
   puffs.quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1),q.load*.448*(1-t)**1.644,.746)
  }
  rubber.done();puffs.done()
 }
 return update
}
function directions(parent){
 const map=tex('ride-course',()=>canvasTex(192,96,c=>{
  c.lineCap=c.lineJoin='round'
  for(const [w,col] of [[29,'#152c3056'],[19,'#fff'],[7,'#fff9']]){
   c.lineWidth=w;c.strokeStyle=col
   c.beginPath();c.moveTo(28,68);c.lineTo(96,24);c.lineTo(164,68);c.stroke()
  }
 }))
 const geo=new T.PlaneGeometry(1.562,.981)
 geo.rotateX(-PI*.5)
 const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3})
 const arrows=new T.InstancedMesh(geo,material,30)
 arrows.frustumCulled=false;arrows.visible=false
 parent.add(arrows)
 const dummy=new T.Object3D(),color=C(0xffcc3b)
 return (q,navigation,t)=>{
  if(!navigation||!q){arrows.visible=false;return}
  const path=navigation.path
  if(path.length>1)path[0]=[q.x,q.z]
  arrows.visible=true
  const points=chevrons(path)
  let n=0
  for(const item of points){
   if(item.d<3.86||item.d>navigation.distance-1.947)continue
   const x=item.x,z=item.z
   if(abs(x-32.5)<4.04&&abs(z+85.89)<13.94)continue
   dummy.position.set(x,3.098+padHeight(x,z),z)
   dummy.rotation.y=item.yaw
   const pulse=sin((navigation.distance-item.d)*.669+t*5.264)
   dummy.scale.setScalar(.873+.133*pulse)
   dummy.updateMatrix()
   arrows.setMatrixAt(n,dummy.matrix)
   color.setHex(q.school?.[0]?q.school[1]?0xfe8274:0x56d4ff:item.d<7.651?0xffbe38:0xffdd66)
   color.multiplyScalar(.701+.293*pulse)
   arrows.setColorAt(n++,color)
  }
  arrows.count=n
  if(n){
   arrows.instanceColor.needsUpdate=true
   arrows.instanceMatrix.needsUpdate=true
  }
 }
}
export function cabFx(w){
 const root=group(w.live)
 root.name='Резина и дорожные указатели'
 const marks=tyres(root),guides=directions(root)
 let idle=0
 return function tick(fleet,g,now,q,navigation){
  guides(q,navigation,now*.001)
  if(q||Object.values(fleet).some(c=>c.kind==='car'&&c.owner))idle=now+15961
  root.visible=now<idle
  if(root.visible)marks(fleet,g,now)
 }
}
