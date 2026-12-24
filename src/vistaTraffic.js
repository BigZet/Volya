import * as T from 'three'
import {ao,C,mat,PI} from './geo'
import {ROAD} from './nevaPlan'
import {loadCharacter} from './worldActors'

// Low-detail traffic viewed from four floors up. Collapse coincident samples
// of the same paint/shade, keeping the rubber, paint and glass boundaries apart.
// Wheels don't need their own animation or individual draws at this distance.
function vehicle(src){
 const nodes=Object.fromEntries(src.children.map(o=>[o.name,o]))
 const pos=[],normal=[],finish=[],paint=[],indices=[]
 const color=C(),n=new T.Vector3(),d=new T.Vector3()
 for(const [id,item] of Object.entries(nodes)){
  if(id==='indoor'||id.endsWith('_far'))continue
  const piece=nodes[id+'_far']||item,wheel=src.userData.wheel[id]
  const glass=id==='glass'
  const g=piece.geometry,{position:p,normal:q,color:c,_motor:k}=g.attributes
  const cells=new Map(),ids=new Uint32Array(p.count)
  const spacing=glass?.126:wheel?.101:.083
  const hits=new Map()
  for(let i=0;i<p.count;i++){
   d.fromBufferAttribute(p,i).multiply(piece.scale)
   if(wheel)d.fromArray(wheel).add(n.fromBufferAttribute(p,i).multiply(piece.scale))
   const tint=k?.getX(i)??0
   let key=(Math.round(d.x/spacing)+256)*262144+(Math.round(d.y/spacing)+256)*512+(Math.round(d.z/spacing)+256)
   if(tint>.5)key+=134217728
   if(!cells.has(key)){
    const next=paint.length
    cells.set(key,next)
    hits.set(next,0)
    pos.push(0,0,0);normal.push(0,0,0);finish.push(0,0,0);paint.push(tint)
   }
   const id=ids[i]=cells.get(key),v=id*3
   hits.set(id,hits.get(id)+1)
   pos[v]+=d.x;pos[v+1]+=d.y;pos[v+2]+=d.z
   n.fromBufferAttribute(q,i)
   normal[v]+=n.x;normal[v+1]+=n.y;normal[v+2]+=n.z
   if(glass)color.setHex(0x243442)
   else if(c){color.fromBufferAttribute(c,i);color.multiply(color)}
   else color.setHex(0xd2c7ba)
   finish[v]+=color.r;finish[v+1]+=color.g;finish[v+2]+=color.b
  }
  for(let [j,n] of hits)for(let i=3*j;i<3*j+3;i++){
   pos[i]/=n;finish[i]/=n
  }
  const index=g.index
  for(let i=0;i<(index?.count||p.count);i+=3){
   const a=ids[index?index.getX(i):i],b=ids[index?index.getX(i+1):i+1],c=ids[index?index.getX(i+2):i+2]
   if(a!==b&&a!==c&&b!==c)indices.push(a,b,c)
  }
 }
 for(let i=0;i<normal.length;i+=3){
  n.fromArray(normal,i)
  if(n.lengthSq()<.0001)n.set(0,1,0)
  n.normalize().toArray(normal,i)
 }
 const geometry=new T.BufferGeometry()
 geometry.setIndex(indices)
 for(let [id,data,k] of [['position',pos,3],['normal',normal,3],['color',finish,3],['paint',paint,1]]){
  geometry.setAttribute(id,new T.Float32BufferAttribute(data,k))
 }
 return geometry
}

export function vistaCars(w,base){
 const traffic=[]
 const paint=[0xabc9c9,0x784844,0xe4bf72,0xf4f1e8,0x29404d,0x4d5f81,0x527677,0x863826]
 const body=new T.Object3D()
 loadCharacter(w,'party-hatch',src=>{
  const geometry=vehicle(src)
  const surface=mat(0xffffff,.427,.21,{vertexColors:true})
  surface.userData.skipBake=true
  surface.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float paint;\n'+shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    #ifdef USE_INSTANCING_COLOR
     vColor.xyz=color.xyz*mix(vec3(1.),instanceColor,paint);
    #endif
   `)
  }
  surface.customProgramCacheKey=()=>'vista-coating'
  const shadow=ao(null,0,0,0,3.218,6.032,.83)
  const contact=shadow.geometry.clone()
  contact.userData.shared=false
  contact.scale(3.218,6.032,1)
  contact.rotateX(-PI*.5)
  contact.translate(0,.039,0)
  const rides=new T.InstancedMesh(geometry,surface,12)
  const shadows=new T.InstancedMesh(contact,shadow.material,12)
  for(let i=0;i<12;i++)rides.setColorAt(i,C(paint[i%paint.length]))
  for(let o of [rides,shadows]){
   o.name='Машины у подъезда'
   o.frustumCulled=false
   base.add(o)
   traffic.push(o)
   w.cleanup.push(()=>o.dispose())
  }
 })
 w.tick((t,dt,s,pos,now)=>{
  if(!traffic.length||!base.parent?.visible)return
  let n=0
  const count=w.quality===0?2:3
  for(let lane of [0,1])for(let dir of [-1,1]){
   const x=(lane?32.5:-10.5)+dir*1.71
   const span=lane?146:105
   for(let j=0;j<count;j++){
    const p=((now*.001*(5.67+lane*.413+.413*dir)+(j+.27*lane)*span/count)%span)
    const z=dir===1?span*.5-p:p-span*.5
    body.position.set(x,ROAD+.01,z+(lane?0:16))
    body.rotation.y=dir===1?0:PI
    body.updateMatrix()
    for(const o of traffic)o.setMatrixAt(n,body.matrix)
    n++
   }
  }
  for(const o of traffic){o.count=n;o.instanceMatrix.needsUpdate=true}
 })
}

