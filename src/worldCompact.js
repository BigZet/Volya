// Static city geometry and furniture uses the original authored UVs, accents and hard edges.
// Recover shared vertices after the generic scene packer has applied transforms.
// Equality is exact, including normals, so a bevel never bleeds into a hard edge.
import * as T from 'three'

function indexGeometry(g,buckets){
 const a=g.attributes,p=a.position.array,n=a.normal.array,uv=a.uv.array
 const color=a.color?.array
 let count=a.position.count,unique=0
 const indices=count>65535?new Uint32Array(count):new Uint16Array(count)
 const size=1<<Math.ceil(Math.log2(count*1.5)),mask=size-1
 buckets.fill(-1,0,size)
 for(let i=0;i<count;i++){
  const j=i*3,k=i*2
  const x=p[j],y=p[j+1],z=p[j+2],nx=n[j],ny=n[j+1],nz=n[j+2],u=uv[k],v=uv[k+1]
  const hash=Math.imul(x*65536|0,73856093)^Math.imul(y*65536|0,19349663)^Math.imul(z*65536|0,83492791)^Math.imul(nx*541|0,37633)^Math.imul(ny*317|0,9137)^Math.imul(nz*227|0,3151)
  let slot=hash&mask,found=false
  while(buckets[slot]!==-1){
   let t=buckets[slot],r=t*3,s=t*2
   if(p[r]===x&&p[r+1]===y&&p[r+2]===z&&n[r]===nx&&n[r+1]===ny&&n[r+2]===nz&&uv[s]===u&&uv[s+1]===v&&(!color||color[j]===color[r]&&color[j+1]===color[r+1]&&color[j+2]===color[r+2])){
    indices[i]=t;found=true;break
   }
   slot=(slot+1)&mask
  }
  if(found)continue
  const d=unique*3,b=unique*2
  indices[i]=buckets[slot]=unique++
  if(d===j)continue
  p[d]=x;p[d+1]=y;p[d+2]=z;n[d]=nx;n[d+1]=ny;n[d+2]=nz;uv[b]=u;uv[b+1]=v
  if(color){color[d]=color[j];color[d+1]=color[j+1];color[d+2]=color[j+2]}
 }
 for(const [name,src] of Object.entries(a)){
  const width=src.itemSize
  const dst=new T.BufferAttribute(src.array.slice(0,width*unique),width,src.normalized)
  g.setAttribute(name,dst)
 }
 g.setIndex(new T.BufferAttribute(count>65535&&unique<=65535?new Uint16Array(indices):indices,1))
}
export function indexWorld(w){
 const buckets=new Int32Array(1<<18)
 w.scene.traverse(o=>{
  const g=o.geometry
  if(!o.isMesh||!g||g.index||g.userData.shared||o.isSkinnedMesh||o.isInstancedMesh||o.userData.dynamic||g.morphAttributes.position)return
  const a=g.attributes
  if(a.position?.count<90||a.position?.count>174760||a.normal?.itemSize!==3||a.uv?.itemSize!==2||a.color&&a.color.itemSize!==3)return
  if(Object.entries(a).some(([name,v])=>!['position','normal','uv','color'].includes(name)||!(v.array instanceof Float32Array)||v.isInterleavedBufferAttribute))return
  indexGeometry(g,buckets)
 })
}
