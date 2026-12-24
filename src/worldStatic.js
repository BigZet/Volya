import * as T from 'three'

// Some scanned props keep a separate node for every drawer, hinge and spoke.
// Merge static siblings with an identical shader into one draw per material.
// Decode the integer vertex streams first, then transform the positions and
// normals into their shared model space. Preserve all UV sets and tangents.
export function grouped(parts){
 const head=parts[0]
 const attributes=Object.keys(head.geometry.attributes)
 const count=parts.reduce((n,p)=>n+p.geometry.attributes.position.count,0)
 const out=new T.BufferGeometry(),ids=[]
 const tmp=new T.Vector3(),normalMatrix=new T.Matrix3()
 for(let k of attributes){
  const width=head.geometry.attributes[k].itemSize
  out.setAttribute(k,new T.BufferAttribute(new Float32Array(width*count),width))
 }
 let base=0
 for(let {geometry, matrixWorld} of parts){
  normalMatrix.getNormalMatrix(matrixWorld)
  const flip=matrixWorld.determinant()<0
  const n=geometry.attributes.position.count,idx=geometry.index
  const vertex=i=>base+(idx?idx.getX(i):i)
  const len=idx?idx.count:n
  for(let i=0;i<len;i+=3)ids.push(vertex(i),vertex(i+(flip?2:1)),vertex(i+(flip?1:2)))
  for(let k of attributes){
   const src=geometry.attributes[k],dst=out.attributes[k]
   for(let i=0;i<n;i++){
    if(k==='position'){
     tmp.fromBufferAttribute(src,i).applyMatrix4(matrixWorld)
     dst.setXYZ(base+i,tmp.x,tmp.y,tmp.z)
    }else if(k==='normal'){
     tmp.fromBufferAttribute(src,i).applyNormalMatrix(normalMatrix)
     dst.setXYZ(base+i,tmp.x,tmp.y,tmp.z)
    }else if(k==='tangent'){
     tmp.fromBufferAttribute(src,i).transformDirection(matrixWorld)
     dst.setXYZW(base+i,tmp.x,tmp.y,tmp.z,src.getW(i)*(flip?-1:1))
    }else{
     for(let j=0;j<src.itemSize;j++)dst.setComponent(base+i,j,src.getComponent(i,j))
    }
   }
  }
  base+=n
 }
 out.setIndex(ids)
 out.computeBoundingBox()
 out.computeBoundingSphere()
 return {geometry:out,name:head.name,material:head.material,matrixWorld:new T.Matrix4()}
}
export function staticParts(scene,include,merge){
 const parts=[],byMaterial=new Map()
 scene.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||include&&!include(o))return
  if(!merge||o.material.transparent||o.morphTargetInfluences){parts.push(o);return}
  const format=Object.entries(o.geometry.attributes).map(([key,a])=>key+a.itemSize).sort().join('/')
  const id=o.material.uuid+'/'+format
  let group=byMaterial.get(id)
  if(!group)byMaterial.set(id,group=[])
  group.push(o)
 })
 for(let list of byMaterial.values())parts.push(list.length===1?list[0]:grouped(list))
 return parts
}
