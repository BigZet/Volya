// Materials, joinery, hardware and props shared by the three locations.
import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,PI,pipe,plane,ring,rng,rod,TAU,tex,textured,tint,V} from './geo'

export const ease=(v,target,rate,dt)=>mix(v,target,1-Math.exp(-rate*dt))
export const saturate=x=>Math.min(1,Math.max(0,x))
export const smooth=x=>{x=saturate(x);return x*x*(3-2*x)}
export function tile(key,make,n=512,h=n){
 return tex('set/'+key,()=>{
  const t=canvasTex(n,h,make)
  t.wrapT=t.wrapS=T.RepeatWrapping
  return t
 })
}
export function grain(key='brass'){
 return tile('grain/'+key,(c,w,h)=>{
  const next=rng(257)
  const pixels=c.createImageData(w,h)
  const brushed=key==='brass'||key==='nickel'
  const silk=key==='silk'
  const speckle=key==='speckle'
  const rows=Array.from({length:h},()=>next()-.5)
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
   let f=242+(next()-.5)*(brushed?26:19)+(brushed?rows[y]*20:0)
   if(silk)f-=8*(1+Math.cos((x+y)*PI/2)*Math.sin(y*PI/3))
   if(speckle&&next()>.98)f-=next()*97
   if(next()>.998)f-=45
   pixels.data[i++]=f
   pixels.data[i++]=f-1
   pixels.data[i++]=f-3
   pixels.data[i++]=255
  }
  c.putImageData(pixels,0,0)
  if(brushed){
   for(let i=0;i<175;i++){
    c.strokeStyle='rgba(39,25,17,'+(next()*.29)+')'
    c.lineWidth=.42+next()*.35
    let x=next()*w,y=next()*h,n=next()*24
    c.beginPath();c.moveTo(x,y);c.lineTo(x+n,y+(next()-.5)*n*.24);c.stroke()
   }
  }
  if(speckle)for(let i=0;i<190;i++){
   c.fillStyle='rgba(92,63,29,'+(next()*.31)+')'
   c.beginPath();c.arc(next()*w,next()*h,next()*1.55,0,TAU);c.fill()
  }
 },384)
}
export function metal(color=0xffc469,r=.31,m=.84){
 return mat(color,r,m,{map:grain('brass')})
}
export function china(color=0xe4efdc){
 return mat(color,.3,.05,{map:grain('speckle')})
}
export function cloth(color=0xfc9c42,strength=.63){
 const m=textured('fabric_pattern_07',color,.91,strength)
 m.map=grain('silk')
 return m
}
export function finishes(){
 let oak=textured('oak_veneer_01',0xe2c295,.48,.52)
 let cane=textured('oak_veneer_01',0xfff3cc,.54,.54)
 let nut=textured('wood_table_001',0xffedde,.43,.48)
 let brass=metal(), antique=metal(0xd9a052,.38,.78),copper=metal(0xd57947,.34,.77)
 let chrome=metal(0xe0e3e0,.24,.91), gun=metal(0x665445,.34,.78)
 let iron=mat(0x24282b,.43,.57,{map:grain()})
 let jade=mat(0x155c56,.42,.1,{map:grain('matte')})
 let shell=china(),porcelain=china(0xf6ecda), ink=mat(0x173638,.36,.42)
 return {oak,cane,nut,brass,antique,copper,chrome,gun,iron,jade,shell,porcelain,ink}
}
export function curved(g,points,r,m,n=10,sides=7){
 const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
 const geom=grid(sides,n,(u,v)=>{
  const ang=u*TAU
  let a=path.getTangent(v),b=V(0,0,1)
  if(Math.abs(a.z)>.987)b.set(0,1,0)
  b.cross(a).normalize()
  let pt=path.getPoint(v)
  let c=a.clone().cross(b)
  let size=typeof r==='number'?r:r(v)
  return pt.addScaledVector(b,size*Math.cos(ang)).addScaledVector(c,size*Math.sin(ang))
 })
 return mesh(g,geom,m)
}
export function profile(g,x,y,z,points,m,n=32){
 let o=lathe(g,x,y,z,points,m,n)
 // smooth the two edges at the lathe seam
 const normal=o.geometry.attributes.normal,len=points.length
 for(let i=0;i<len;i++){
  const a=i,b=i+n*len
  let v=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
  normal.setXYZ(a,...v.toArray())
  normal.setXYZ(b,...v.toArray())
 }
 return o
}
export function circ(g,x,y,z,r,t,m,n=32){
 let o=ring(g,x,y,z,r,t,m,n);o.rotation.x=PI/2;return o
}
export function disk(g,x,y,z,r,t,m,n=24,top=r){
 const o=cyl(g,x,y,z,r,t,m,n,top)
 o.rotation.x=PI/2;return o
}
export function bolt(g,x,y,z,r,m,a=.77){
 disk(g,x,y,z,r,r*.54,m,12,r*.91)
 let q=box(g,x,y,z+r*.29,r*1.27,r*.245,r*.1,0x493b2c)
 q.rotation.z=a
}
export function edging(g,x,y,z,w,h,d,r,m){
 for(let a of [-1,1])box(g,x+a*(w-r)/2,y,z,r,h,d,m,.003,1)
 for(let a of [-1,1])box(g,x,y+a*(h-r)/2,z,w-2*r,r,d,m,.003,1)
}
export function capsule(g,x,y,z,w,h,d,r,m,n=6){
 let path=new T.Shape()
 let a=w*.5,b=h*.5
 r=Math.min(a,b,r)
 path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.absarc(a-r,-b+r,r,-PI/2,0)
 path.lineTo(a,b-r);path.absarc(a-r,b-r,r,0,PI/2)
 path.lineTo(-a+r,b);path.absarc(-a+r,b-r,r,PI/2,PI)
 path.lineTo(-a,-b+r);path.absarc(-a+r,-b+r,r,PI,1.5*PI)
 let geom=new T.ExtrudeGeometry(path,{depth:d,curveSegments:n,bevelEnabled:false})
 geom.translate(0,0,-d*.5)
 return mesh(g,geom,m,x,y,z)
}
export function tapered(g,x,y,z,w,h,d,wx,dz,m,r=0){
 let b=block(g,x,y,z,w,h,d,m,1,r)
 const p=b.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  let v=p.getY(i)/h+.5
  p.setX(i,p.getX(i)*mix(wx/w,1,v))
  p.setZ(i,p.getZ(i)*mix(dz/d,1,v))
 }
 b.geometry.computeVertexNormals()
 return b
}
export {books} from './bookPress'
export function nest(g,x,y,z,r,next=rng(778),details=48,base=0x593322){
 let m=[base,0x866039,0x79512d,0xa47846,0xb27a45,0xbd9766]
 const core=mat(base,.95,0,{map:grain('speckle'),side:T.DoubleSide})
 profile(g,x,y,z,[[0,-.015*r],[r*.71,0],[r*.93,r*.21],[.91*r,.4*r],[.77*r,.47*r],[.64*r,.32*r],[.6*r,.2*r],[0,.13*r]],core,32)
 for(let i=0;i<details;i++){
  let t=next()*TAU,p=(.68+next()*.21)*r,q=(.12+next()*.36)*r
  let a=(next()-.5)*.19*r,arc=1+next()*2.4
  let ps=[]
  for(let j=0;j<=6;j++){
   let u=j/6,b=t+(u-.5)*arc,s=p*(1+.27*(u-.5)**2*4)+next()*.12*r
   ps.push([x+Math.cos(b)*s,y+q+(next()-.5)*.13*r+a*(u-.5),z+Math.sin(b)*s])
  }
  pipe(g,ps,r*(.012+next()*.025),m[i%m.length],11,5)
 }
 for(let i=0;i<18;i++){
  let t=next()*TAU,p=(.5+next()*.15)*r
  let o=oval(g,x+Math.cos(t)*p,y+r*.26,z+Math.sin(t)*p,r*.21,r*.05,r*.09,i%4?0xf2d6a2:0x8e674a,8)
  o.rotation.y=-t+PI*.5;o.rotation.x=next()-.4
 }
}
export function particles(w,{count=120,origin=[0,0,0],size=[10,3.45,9],color=0xffce91,alpha=.57,radius=.022,speed=.048,movement=.13,glimmer=false,seed=73}={}){
 let next=rng(seed),ps=[],cs=[]
 for(let i=0;i<count;i++){
  for(let k=0;k<3;k++)ps.push(origin[k]+(next()-.5)*size[k])
  let c=C(color).multiplyScalar(.32+next()*.68)
  cs.push(c.r,c.g,c.b)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(ps,3))
 geom.setAttribute('color',new T.Float32BufferAttribute(cs,3))
 const map=tex('dust',()=>canvasTex(32,32,c=>{
  const grad=c.createRadialGradient(16,16,0,16,16,16)
  grad.addColorStop(0,'#ffffff');grad.addColorStop(.19,'#ffffffcb');grad.addColorStop(.43,'#ffffff67');grad.addColorStop(1,'#ffffff00')
  c.fillStyle=grad;c.fillRect(0,0,32,32)
 }))
 const mat=new T.PointsMaterial({map,vertexColors:true,transparent:true,opacity:alpha,size:radius,sizeAttenuation:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const o=new T.Points(geom,mat)
 o.frustumCulled=false;w.live.add(o)
 w.tick((t)=>{
  let a=geom.attributes.position.array
  for(let i=0;i<a.length;i+=3){
   a[i]=ps[i]+Math.sin(i*6+t*.57)*movement
   a[i+1]=origin[1]-size[1]*.5+((ps[i+1]-origin[1]+size[1]*.5+t*speed*(.5+(i%7)/7))%size[1])
   a[i+2]=ps[i+2]+Math.cos(i+t*.6)*movement*.59
   if(glimmer){
    let f=.17+.83*Math.sin(t*1.6+i)**4
    geom.attributes.color.setXYZ(i/3,f*cs[i],f*cs[i+1],f*cs[i+2])
   }
  }
  geom.attributes.position.needsUpdate=true
  if(glimmer)geom.attributes.color.needsUpdate=true
 })
 return o
}
