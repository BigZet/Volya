import * as T from 'three'
import {circ,profile,smooth} from './details'
import {mesh,group,ao,V} from './geo'
import {loadCharacter} from './worldActors'
import {grouped,staticParts} from './worldStatic'

// Each height comes from a millimetre-depth contact solve on the scanned
// surfaces. The second group rests on the chopping board by the window.
const poses=[
 ['RedApple',3.1009,0.9332,0.6748,0.043,1.79,1.79,1.79,0,0],
 ['RedApple',2.9612,0.9396,0.5222,-0.685,1.788,1.788,1.788,0,0],
 ['RedApple',3.2198,0.9316,0.5898,0.926,1.715,1.715,1.715,0,0],
 ['RedApple',3.0931,0.9031,0.54,2.452,1.683,1.683,1.683,0,0],
 ['Pear',3.1928,0.9505,0.4392,-0.145,1.836,1.531,1.744,-0.083,-0.326],
 ['Pear',2.9931,0.9589,0.6388,0.217,1.558,1.427,1.536,0.393,0.379],
 ['Lemon',3.0472,0.9273,0.4122,0.355,1.768,1.768,1.768,0,0],
 ['Lemon',3.094,1.0106,0.437,0.811,1.441,1.462,1.471,0.291,-0.174],
 ['Bananas',3.0046,1.0298,0.5396,1.226,1.472,1.812,1.715,-1.212,0.079],
 ['Bananas',3.0914,1.0324,0.6073,1.463,1.462,1.878,1.723,-1.321,0.193],
 ['Lemon',4.979,1.011,-2.181,.639,1.398],
 ['Lemon',5.098,1.011,-2.298,1.729,1.459],
 ['Orange',5.075,1.011,-2.498,.148,1.524]
]
const hulls={
 RedApple:[[0,.032,0,.036]],
 Pear:[[0,.032,0,.032],[0,.068,0,.019]],
 Lemon:[[.009,.031,0,.028],[-.013,.03,0,.026]],
 Orange:[[0,.016,0,.034]],
 Bananas:[[-.071,.017,.012,.014],[-.037,.017,.026,.016],[0,.018,.031,.017],[.039,.017,.026,.016],[.069,.017,.017,.014]]
}
const fruit=[],spheres=[]
for(let [id,x,y,z,yaw,sx,sy=sx,sz=sx,rx=0,rz=0] of poses){
 const model=new T.Object3D()
 model.rotation.set(rx,yaw,rz,'YXZ')
 model.scale.set(sx,sy,sz);model.position.set(x,y,z);model.updateMatrix()
 for(const [u,v,t,r] of hulls[id]){
  spheres.push({center:V(u,v,t).applyMatrix4(model.matrix),r:r*(sx+sy+sz)/3,source:fruit.length})
 }
 fruit.push({id,matrix:model.matrix})
}
// Approximate static inter-reflection of the skins, nearby fruit and ceramic
// with a cosine-weighted solid angle per vertex, independent of the camera.
const direction=V(),pos=V(),normal=V()
function ambient(p,n,index){
 let f=1
 for(let {center,r,source} of spheres){
  if(source===index)continue
  direction.copy(center).sub(p)
  let d=direction.length()
  if(d>r*5.5)continue
  let cos=direction.dot(n)/Math.max(d,.00001)
  if(cos<-.09)continue
  const coverage=r/Math.max(r,d)
  f*=1-Math.min(.908,coverage*coverage*.933*(cos+.11))
 }
 if(index>=0){
  let ground=p.z>0?.918:1.011
  let level=smooth((p.y-ground)/.061)
  f*=.276+level*.724
  f*=.534+.466*smooth(n.y+.91)
 }else if(p.y<1.016){
  f*=.632+.368*smooth((p.y-.942)/.066)
 }
 return .113+.887*f
}
function shade(geom,atIndex,translation=null){
 const {position:a,normal:b}=geom.attributes
 const color=new Float32Array(a.count*3)
 for(let i=0;i<a.count;i++){
  pos.fromBufferAttribute(a,i)
  if(translation)pos.add(translation)
  normal.fromBufferAttribute(b,i)
  let f=ambient(pos,normal,atIndex(i))
  color[i*3]=f;color[i*3+1]=f*(.941+.059*f)
  color[i*3+2]=f*(.863+.137*f)
 }
 geom.setAttribute('color',new T.BufferAttribute(color,3))
}
export function fruitPile(w,m){
 const g=group(w.g,3.099,.879,.543)
 const china=m.porcelain.clone();china.vertexColors=true
 const profile2=[[0,0],[.117,0],[.146,.019],[.219,.061],[.26,.121],[.257,.139],[.244,.139],[.233,.112],[.217,.092],[.176,.059],[.084,.025],[0,.025]]
 let curve=[]
 for(let i=0;i<profile2.length-1;i++){
  let [x,y]=profile2[i],[x1,y1]=profile2[i+1]
  const n=i>=6?Math.ceil((x-x1)/.013):1
  for(let j=0;j<n;j++)curve.push([x+(x1-x)*j/n,y+(y1-y)*j/n])
 }
 curve.push([0,.025])
 let dish=profile(g,0,0,0,curve,china,56)
 shade(dish.geometry,()=>-1,g.position)
 circ(g,0,.139,0,.255,.004,m.brass,56)
 circ(g,0,.102,0,.249,.0037,m.jade,56)
 ao(g,0,.002,0,.74,.714,.57)
 ao(g,0,.0024,0,.411,.422,.83)
 const root=group(w.area)
 root.name='Ваза с фруктами'
 const classes=new Set(fruit.map(item=>item.id))
 for(const id of classes){
  const indexes=[]
  for(let i=0;i<fruit.length;i++)if(fruit[i].id===id)indexes.push(i)
  loadCharacter(w,'env'+id,src=>{
   src.updateMatrixWorld(true)
   for(const o of staticParts(src,null,true)){
    const parts=indexes.map(i=>({
     name:o.name,geometry:o.geometry,material:o.material,
     matrixWorld:new T.Matrix4().multiplyMatrices(fruit[i].matrix,o.matrixWorld)
    }))
    const per=o.geometry.attributes.position.count
    const combined=grouped(parts).geometry
    const material=o.material.clone()
    material.userData.shared=false
    material.vertexColors=true
    shade(combined,i=>indexes[Math.floor(i/per)])
    const item=mesh(root,combined,material)
    item.name=id
    w.applyIndoorLight?.(item)
   }
  })
 }
 for(let [x,z] of [[4.979,-2.181],[5.098,-2.298],[5.075,-2.498]])w.contact(x,1.011,z,.219,.199,.69)
}

