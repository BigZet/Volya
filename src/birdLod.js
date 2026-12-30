import {BufferGeometry,BufferAttribute} from 'three'
const {sqrt,min,max,ceil,round,floor,imul}=Math
const levels=new WeakMap()

// All levels use the same positions, skin weights, UVs and plume hinges.
// Only the index buffer changes. A level can be shared by every bird of
// the same species regardless of costume, gesture or player paint.
export function tiered(geo,pattern,base=geo){
 geo.userData.shared=true
 levels.set(geo,{base,pattern,versions:[geo]})
 return geo
}

function gridIndex(geo,layout,step){
 const source=geo.index.array,out=[]
 let base=0,offset=0
 for(const [w,h,count=1,stop=99] of layout){
  const cols=max(1,min(w,2*ceil(w/(step*2)))),rows=max(1,ceil(h/step))
  for(let n=0;n<count;n++){
   const reverse=source[offset+1]===base+w+1
   const stride=w+1
   if(step<=stop)for(let y=0;y<rows;y++){
    const a=base+round(h*y/rows)*stride,b=base+round(h*(y+1)/rows)*stride
    for(let x=0;x<cols;x++){
     const l=round(w*x/cols),r=round(w*(x+1)/cols)
     if(reverse)out.push(a+l,b+l,a+r,b+l,b+r,a+r)
     else out.push(a+l,a+r,b+l,b+l,a+r,b+r)
    }
   }
   base+=stride*(h+1);offset+=w*h*6
  }
 }
 return out
}

// Contour feathers are not a connected surface. Preserve whole vanes,
// preferentially the longer ones. A deterministic subset avoids flicker
// and keeps the remaining feathers identical at every viewing distance.
function contours(geo,tier){
 const {shaftBase:p,barbST:uv}=geo.attributes
 const out=[]
 for(let i=0,n=0;i<p.count;n++){
   const broad=uv.getX(i+1)===0
   const sequence=imul(0x9e3779b1,n+1193)
   const random=(imul(0x7feb352d,sequence^(sequence>>>16))>>>0)/4294967296
   const probability=(tier===1?.654:.236)*(.447+.611*p.getW(i))
   if(random<probability){
    if(broad&&tier===1){
      for(let j=0;j<2;j++){
        const a=i+(j?6:0),b=i+(j?9:6)
        out.push(a,a+1,b,a+1,b+1,b,a+1,a+2,b+1,a+2,b+2,b+1)
      }
    }else if(broad){
      // Preserve the widest middle section for distant birds. Connecting
      // only the two narrow ends turned the breast feathers into wires.
      out.push(i+1,i+7,i+6,i+1,i+8,i+7,i+6,i+7,i+10,i+7,i+8,i+10)
    }else if(tier===1){
      out.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4,i+3,i+5,i+4)
    }else out.push(i,i+3,i+2,i+2,i+3,i+5)
   }
   i+=broad?12:6
 }
 return out
}

// A forged linkage has no regular rows to decimate. Choose the nearest
// original vertex to each cell centre, keeping hard edges and all the
// independently articulated steel parts separate.
function steelGaps(geo,tier){
 const {position,normal,skinIndex}=geo.attributes
 const pos=position.array,norm=normal.array,joint=skinIndex.array
 const ratio=1/(tier===2?.0051:.0091)
 const count=position.count,table=1<<ceil(Math.log2(count*1.52)),mask=table-1
 const buckets=new Int32Array(table)
 const cell=new Float64Array(table),score=new Float32Array(table)
 const links=new Uint32Array(count)
 for(let i=0;i<count;i++){
   const j=i*3
   const x=pos[j]*ratio,y=pos[j+1]*ratio,z=pos[j+2]*ratio
   const a=floor(x+.5),b=floor(y+.5),c=floor(z+.5)
   const part=joint[4*i]
   const key=a+4096*b+16777216*c+68719476736*part
   let hash=(imul(73856093,a)^imul(19349663,b)^imul(83492791,c)^imul(131071,part))&mask
   while(buckets[hash]){
     if(cell[hash]===key){
       const t=(buckets[hash]-1)*3
       const dot=norm[j]*norm[t]+norm[j+1]*norm[t+1]+norm[j+2]*norm[t+2]
       if(dot>.212)break
     }
     hash=(hash+1)&mask
   }
   links[i]=hash
   const dist=(x-a)**2+(y-b)**2+(z-c)**2
   if(!buckets[hash]||dist<score[hash]){
     buckets[hash]=i+1
     cell[hash]=key
     score[hash]=dist
   }
 }
 const out=[]
 for(let i=0;i<count;i+=3){
   const a=buckets[links[i]],b=buckets[links[i+1]],c=buckets[links[i+2]]
   if(a!==b&&a!==c&&b!==c)out.push(a-1,b-1,c-1)
 }
 return out
}

// The scan's UV islands and detailed bill need a topology-preserving
// reduction. Offline meshoptimizer passes use normal, UV, jaw, neck,
// shoulder, leg and tail weights. Store only their three index streams.
export async function scanLevels(loader){
 const {parser}=await loader.loadAsync('plumage/macaw-lod.glb?v=soar-2')
 const {levels,count,faces}=parser.json.extras
 const indices=await Promise.all(levels.map(i=>parser.getDependency('accessor',i)))
 return {indices,count,faces}
}
export function scanSurface(geo,data){
 geo.userData.shared=true
 if(geo.attributes.position.count===data?.count&&geo.index.count===3*data.faces){
   tiered(geo,{indices:data.indices})
 }
 return geo
}

function variation(meta,tier){
 const {versions,base,pattern}=meta
 if(versions[tier])return versions[tier]
 if(pattern==='steel'&&tier===1)return versions[0]
 if(pattern==='vanes'&&tier===3)return versions[0]
 const shape=new BufferGeometry()
 for(const key of Object.keys(base.attributes))shape.setAttribute(key,base.attributes[key])
 if(pattern.indices)shape.setIndex(pattern.indices[tier-1])
 else{
   const ix=pattern==='vanes'?contours(base,tier):
    pattern==='steel'?steelGaps(base,tier):gridIndex(base,pattern,[1,2,3,5][tier])
   const ArrayType=base.attributes.position.count>65535?Uint32Array:Uint16Array
   shape.setIndex(new BufferAttribute(new ArrayType(ix),1))
 }
 shape.userData.shared=true
 shape.boundingBox=base.boundingBox;shape.boundingSphere=base.boundingSphere
 versions[tier]=shape
 return shape
}

export function detailLevel(a,tier){
 if((a.detailTier??0)===tier)return
 if(!a.detailParts){
   const all=a.detailParts=[]
   a.obj.traverse(o=>{
     const tag=levels.get(o.geometry)
     if(o.isMesh&&tag)all.push({o,tag})
   })
 }
 for(const {o,tag} of a.detailParts){
   if(tag.pattern==='vanes')o.visible=tier<3
   o.geometry=variation(tag,tier)
 }
 a.detailTier=tier
}

const cutoffs=[0,214,99,44]
export function projectedDetail(g,p,height){
 const a=p.actor,cam=g.cam
 if(!cam?.projectionMatrix||!g.canvas?.height||g.story||g.darkroom?.active?.())return detailLevel(a,0)
 const self=p.id===g.id,source=self?g.flight.p:a.obj.position
 const quality=g.world?.quality??1
 const full=.5*g.canvas.height*cam.projectionMatrix.elements[5]
 const dx=cam.position.x-source.x,dy=cam.position.y-source.y-.52*height,dz=cam.position.z-source.z
 const pixels=height*full/max(.01,sqrt(dx*dx+dy*dy+dz*dz))
 const scale=[1.11,1,.913][quality]*(self?.61:1)
 let tier=a.detailTier??0
 // Hysteresis keeps all hands and feet stable at the threshold; a close
 // subject or a photographic camera always receives the full rig.
 const limit=self?1:3
 while(tier>0&&pixels>scale*cutoffs[tier]*1.116)tier--
 while(tier<limit&&pixels<scale*cutoffs[tier+1]*.924)tier++
 if(tier!==a.detailTier)detailLevel(a,tier)
}
