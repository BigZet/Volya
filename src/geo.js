import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const PI=Math.PI,TAU=PI*2,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=c=>new T.Color(c)
export const mix=(a,b,t)=>a+(b-a)*t
export const tint=(a,b,t)=>C(a).lerp(C(b),t)
export const vec=p=>p?.isVector3?p:V(...p)
export const rng=s=>()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)
export const mat=(color,roughness=.72,metalness=0,params={})=>new T.MeshStandardMaterial({color,roughness,metalness,...params})
export const flat=(color,params={})=>new T.MeshBasicMaterial({color,...params})
const models=new Map(),solids=new Map(),texMap=new Map()
function shared(o){o.userData.shared=true;return o}
function model(key,fn){if(!models.has(key))models.set(key,shared(fn()));return models.get(key)}
export function solid(c){if(c?.isMaterial)return c
 if(!solids.has(c))solids.set(c,shared(mat(c)));return solids.get(c)
}
export const group=(parent,x=0,y=0,z=0)=>{
 const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g
}
export function mesh(g,geo,m,x=0,y=0,z=0){
 const mat=solid(m),o=new T.Mesh(geo,mat);g?.add(o);o.position.set(x,y,z)
 o.castShadow=!mat.transparent&&!mat.isMeshBasicMaterial
 o.receiveShadow=!mat.isMeshBasicMaterial
 return o
}
export function box(g,x,y,z,w,h,d,m,r=0,segments=2){
 if(r>0){r=Math.min(r,w*.495,h*.495,d*.495);return mesh(g,model(['b',w,h,d,r,segments].join(),()=>new RoundedBoxGeometry(w,h,d,segments,r)),m,x,y,z)}
 let b=mesh(g,model('unit',()=>new T.BoxGeometry()),m,x,y,z);b.scale.set(w,h,d);return b
}
export function block(g,x,y,z,w,h,d,m,rep=1,r=0){
 let geo=r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d)
 let {normal:n,uv,position:p}=geo.attributes
 for(let i=0;i<p.count;i++){
  let u=Math.abs(n.getX(i))>.7?p.getZ(i):p.getX(i),v=Math.abs(n.getY(i))>.7?p.getZ(i):p.getY(i)
  uv.setXY(i,(u+x*.47+z*.19)/rep,(v+y*.43+z*.39)/rep)
 }
 return mesh(g,geo,m,x,y,z)
}
export function oval(g,x,y,z,w,h,d,m,res=20){
 let o=mesh(g,model('s'+res,()=>new T.SphereGeometry(1,res,Math.floor(res*.7))),m,x,y,z);o.scale.set(w,h,d);return o
}
export function cyl(g,x,y,z,r,h,m,n=24,top=r,open=false){
 let o=mesh(g,model(['c',n,top/r,open].join(),()=>new T.CylinderGeometry(top/r,1,1,n,1,open)),m,x,y,z);o.scale.set(r,h,r);return o
}
export function rod(g,a,b,r,m,n=12,t=r){
 a=vec(a);b=vec(b);let p=a.clone().lerp(b,.5),dir=b.clone().sub(a)
 let o=cyl(g,p.x,p.y,p.z,r,dir.length(),m,n,t)
 o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o
}
export function pipe(g,points,r,m,n=16,radial=8,closed=false){
 let path=new T.CatmullRomCurve3(points.map(vec),closed)
 return mesh(g,new T.TubeGeometry(path,n,r,radial,closed),m)
}
export function ring(g,x,y,z,r,th,m,n=32,arc=TAU){
 return mesh(g,model(['t',r,th,n,arc].join(),()=>new T.TorusGeometry(r,th,8,n,arc)),m,x,y,z)
}
export function plane(g,x,y,z,w,h,m){
 const o=mesh(g,model('plane',()=>new T.PlaneGeometry()),m,x,y,z);o.scale.set(w,h,1);return o
}
export function lathe(g,x,y,z,points,m,n=32){
 return mesh(g,new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),m,x,y,z)
}
export function grid(cols,rows,sample,flip=false){
 const pos=[],uv=[],ix=[],rgb=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows,vert=sample(u,v,i,j),p=vert.p||vert
  pos.push(...(p.isVector3?p.toArray():p));uv.push(...(vert.uv||[u,v]))
  if(vert.c!==undefined){let c=C(vert.c);rgb.push(c.r,c.g,c.b)}
  if(i<cols&&j<rows){
   let a=i+j*(cols+1),b=a+1,c=a+cols+1,d=c+1
   ix.push(...(flip?[a,c,b,c,d,b]:[a,b,c,c,b,d]))
  }
 }
 let geo=new T.BufferGeometry()
 for(let [name,data,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])if(data.length)geo.setAttribute(name,new T.Float32BufferAttribute(data,n))
 geo.setIndex(ix);geo.computeVertexNormals()
 return geo
}
export function stitch(geo,cols,rows){
 let normals=geo.attributes.normal
 for(let j=0;j<=rows;j++){let i=j*(cols+1),k=i+cols
  let n=V().fromBufferAttribute(normals,i).add(V().fromBufferAttribute(normals,k)).normalize()
  normals.setXYZ(i,...n.toArray());normals.setXYZ(k,...n.toArray())
 }
 return geo
}
export function canvasTex(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d',{willReadFrequently:true}),w,h)
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
export function tex(key,build){
 if(!texMap.has(key))texMap.set(key,shared(build()))
 return texMap.get(key)
}
const loader=new T.TextureLoader()
export function imageTex(url,linear=false){
 return tex(url,()=>{
  let t=loader.load(url);t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping
  if(!linear)t.colorSpace=T.SRGBColorSpace
  return t
 })
}
export function textured(name,color=0xffffff,rough=.72,strength=.5){
 let map=name==='fabric_pattern_07'?null:imageTex('textures/'+name+'D.webp')
 return mat(color,rough,0,{map,normalMap:imageTex('textures/'+name+'N.webp',true),normalScale:new T.Vector2(strength,strength)})
}
// Collapse static parts by material. Shared geometries remain available to subsequent rooms.
export function pack(g){
 const batches=new Map();g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert()
 g.traverse(o=>{
  if(!o.isMesh||o.material.transparent||o.morphTargetInfluences||o.userData.dynamic)return
  let m=o.material, key=(m.isMeshStandardMaterial&&!m.map&&!m.normalMap&&!m.emissive.getHex()&&!m.vertexColors&&!m.flatShading)?['solid',m.roughness,m.metalness,m.side].join():m.uuid
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push(o)
 })
 for(const [key,batch] of batches){
  if(batch.length<2)continue
  const paint=key.startsWith('solid'),gs=[]
  let mat=batch[0].material
  if(paint){mat=mat.clone();mat.userData.shared=false;mat.vertexColors=true;mat.color.setHex(0xffffff)}
  for(const o of batch){
   const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   const tm=inv.clone().multiply(o.matrixWorld)
   geom.applyMatrix4(tm)
   if(paint){
    let c=o.material.color,cs=new Float32Array(geom.attributes.position.count*3)
    for(let i=0;i<cs.length;i+=3){cs[i]=c.r;cs[i+1]=c.g;cs[i+2]=c.b}
    geom.setAttribute('color',new T.BufferAttribute(cs,3))
   }
   if(tm.determinant()<0)for(const a of Object.values(geom.attributes)){
    for(let i=0;i<a.array.length;i+=3*a.itemSize)for(let k=0;k<a.itemSize;k++){
     const x=i+k,y=x+a.itemSize,t=a.array[x];a.array[x]=a.array[y];a.array[y]=t
    }
   }
   gs.push(geom)
  }
  const geo=mergeGeometries(gs,false)
  if(!geo)continue
  const o=mesh(g,geo,mat);o.castShadow=batch.some(x=>x.castShadow);o.receiveShadow=batch.some(x=>x.receiveShadow)
  for(const c of batch)c.removeFromParent()
 }
 return g
}
export function dispose(root){
 const trash=new Set()
 root.traverse(o=>{
  if(o.geometry)trash.add(o.geometry)
  if(o.material&&!Array.isArray(o.material)){
   trash.add(o.material)
   for(let k of ['map','alphaMap','normalMap','roughnessMap'])if(o.material[k])trash.add(o.material[k])
  }
 })
 trash.forEach(o=>{if(!o.userData?.shared)o.dispose()});root.removeFromParent()
}
export function ao(g,x,y,z,w,d,opacity=.42){
 const t=tex('ao',()=>canvasTex(96,96,c=>{
  const grad=c.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'#100900');grad.addColorStop(.32,'#120800c8');grad.addColorStop(.69,'#1e140840');grad.addColorStop(1,'#00000000');c.fillStyle=grad;c.fillRect(0,0,96,96)
 }))
 let o=plane(g,x,y+.001,z,w,d,flat(0xffffff,{map:t,transparent:true,opacity,depthWrite:false}))
 o.rotation.x=-PI/2;o.renderOrder=1;return o
}
export function glow(g,x,y,z,size,color=0xffce73,opacity=.65){
 let t=tex('glow',()=>canvasTex(128,128,c=>{
  let r=c.createRadialGradient(64,64,0,64,64,64)
  for(let [s,v] of [[0,1],[.09,.62],[.21,.3],[.5,.08],[1,0]])r.addColorStop(s,'rgba(255,255,255,'+v+')')
  c.fillStyle=r;c.fillRect(0,0,128,128)
 }))
 let o=new T.Sprite(new T.SpriteMaterial({map:t,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
 o.position.set(x,y,z);o.scale.set(size,size,1);g.add(o);return o
}
export function label(g,text,x,y,z,w,h,bg='#112c32',fg='#fff6d4',font='bold',px=512){
 let ratio=h/w,hei=Math.max(Math.round(px*ratio),24)
 const t=canvasTex(px,hei,(c,w,h)=>{
  if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;c.font=font+' '+Math.min(h*.67,w/(text.length*.57))+'px Manrope,Arial';c.fillText(text,w/2,h/2,w*.94)
 })
 return plane(g,x,y,z,w,h,mat(0xffffff,.82,0,{map:t,transparent:!bg,side:T.DoubleSide,alphaTest:.1}))
}
