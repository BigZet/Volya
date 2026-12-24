import * as T from 'three'
import {V} from './geo'
import {streetsInView} from './nevaSight'

// A spread-out collection of trees can have a bounding sphere as large as
// the whole map. Select the visible individual instances, keeping adjacent
// casters outside the camera's image so that their shadows do not pop.
function register(batch,reach){
 const n=batch.count,g=batch.geometry
 if(!g.boundingSphere)g.computeBoundingSphere()
 const matrix=new T.Matrix4(),sphere=new T.Sphere()
 const bounds=new Float32Array(n*4),values=batch.instanceMatrix.array.slice(0)
 const color=batch.instanceColor?.array.slice(0)
 let avg=0
 for(let i=0;i<n;i++){
  batch.getMatrixAt(i,matrix)
  sphere.copy(g.boundingSphere).applyMatrix4(matrix)
  const k=4*i
  sphere.center.toArray(bounds,k)
  bounds[k+3]=sphere.radius+.188
  avg+=sphere.radius
 }
 if(!reach)reach=Math.min(116,33+avg*17/n)
 const shadow=batch.castShadow
 const ids=new Int32Array(n),prior=new Int32Array(n)
 prior.fill(-1)
 const set={batch,bounds,n,values,color,ids,prior,reach,shadow,casters:n,reflection:n,active:n}
 batch.onBeforeShadow=()=>{batch.count=set.casters}
 batch.onAfterShadow=()=>{batch.count=set.active}
 batch.onAfterRender=()=>{batch.count=set.active}
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 if(batch.instanceColor)batch.instanceColor.setUsage(T.DynamicDrawUsage)
 return set
}
function inside(planes,x,y,z,r){
 for(let i=0;i<6;i++){
  const p=planes[i],n=p.normal
  if(n.x*x+n.y*y+n.z*z+p.constant< -r)return false
 }
 return true
}
function choose(set,planes,p,mirror,q,rangeFactor,shadowRadius,quality,city,blockers){
 const {batch,bounds,n,ids,prior,values,color,shadow}=set
 const x0=p.x,y0=p.y,z0=p.z
 const sx=q.x,sz=q.z
 let cap=set.reach*(city&&set.reach>153?Math.max(.753,rangeFactor):rangeFactor)
 let count=0,ref=0,cast=0
 let right=n
 // Near instances (with contact shadows) go in front of the buffer.
 // Distant visible instances follow, without further shadow-map draws.
 for(let i=0,k=0;i<n;i++,k+=4){
  let x=bounds[k],y=bounds[k+1],z=bounds[k+2],r=bounds[k+3]
  let dx=x-x0,dz=z-z0,dy=(y-y0)*.84
  let d=dx*dx+dy*dy+dz*dz
  let limit=cap+r
  if(d>limit*limit)continue
  let lightR=Math.min(shadowRadius,cap)+r
  const castIt=shadow&&(x-sx)*(x-sx)+(z-sz)*(z-sz)<lightR*lightR
  let cushion=r+1.34+.031*(Math.abs(dx)+Math.abs(dy)+Math.abs(dz))
  let view=inside(planes,x,y,z,cushion)
  if(view&&blockers&&d>81&&blockers.behind(x,y,z,r+.452))view=false
  const reflected=mirror&&d<(city?13045:4096)&&inside(planes,x,(city?.532:.427)-y,z,cushion+2.21)
  if(castIt&&(view||reflected||d<(r+17)*(r+17))){
   ids[count++]=i
   continue
  }
  if(view||reflected)ids[--right]=i
 }
 cast=count
 // All visible branches within the calm-water reflection radius.
 for(let j=right;j<n;j++)ids[count++]=ids[j]
 const reflection=quality===0?0:count
 batch.count=count;batch.visible=!!count
 set.active=count;set.reflection=reflection
 batch.castShadow=cast>0
 set.casters=cast
 if(!count)return
 let dirty=false
 const target=batch.instanceMatrix.array,colors=batch.instanceColor?.array
 for(let j=0;j<count;j++){
  const i=ids[j]
  if(i===prior[j])continue
  prior[j]=i
  dirty=true
  let a=i*16,b=j*16
  for(let k=0;k<16;k++)target[b+k]=values[a+k]
  if(colors){
   for(let k=0;k<3;k++)colors[j*3+k]=color[i*3+k]
  }
 }
 if(dirty){
  batch.instanceMatrix.needsUpdate=true
  if(colors)batch.instanceColor.needsUpdate=true
 }
}
export function islandVisibility(w){
 const city=w.zone===1
 const all=[],fixed=[],removed=[]
 const blockers=city?streetsInView():null
 let lastMode=null
 if(city){
  w.scene.registerStreetMesh=(object,distance)=>{
   const {center,radius}=object.geometry.boundingSphere
   fixed.push({object,radius,center,distance,casts:object.castShadow})
  }
  // Omit visually insignificant detail from the water only. The main scene
  // keeps every matching mesh and the wet asphalt uses no second pass.
  w.trimWater=()=>{
   removed.length=0
   for(let {object,distance} of fixed){
    if(object.visible&&distance&&distance<65){object.visible=false;removed.push(object)}
   }
   for(let {batch,reach} of all){
    if(batch.visible&&reach<47){batch.visible=false;removed.push(batch)}
   }
  }
  w.resetWater=()=>{for(let o of removed)o.visible=true;removed.length=0}
 }
 const last=V(1000,1000,1000),dir=V(),prior=V(),eye=V()
 const vp=new T.Matrix4(),frustum=new T.Frustum()
 let fov=0,previous=w.scene.onBeforeRender,dirty=true,before=-1,time=0
 w.registerBatch=(batch,reach=0)=>{
  const set=register(batch,reach)
  all.push(set)
  dirty=true
 }
 w.tick(t=>time=t)
 w.scene.onBeforeRender=function(renderer,scene,camera,target){
  previous?.call(this,renderer,scene,camera,target)
  if(w.reflecting||!camera?.isPerspectiveCamera||w.disposed)return
  camera.getWorldPosition(eye)
  camera.getWorldDirection(dir)
  const mode=city&&!w.disableOcclusion
  if(!dirty&&lastMode===mode&&fov===camera.fov&&eye.distanceToSquared(last)<.11&&dir.dot(prior)>.99984&&time-before<.711)return
  before=time
  lastMode=mode
  dirty=false
  fov=camera.fov
  prior.copy(dir);last.copy(eye)
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(vp)
  const quality=w.quality??2
  const mirror=quality>0&&dir.y<.491&&(city?(!w.reflectable||w.reflectable(eye,dir)):eye.z> -87&&!(eye.y>25&&dir.y>-.285))
  const limit=quality===0?.569:quality===1?.816:1
  const shadow=city?(quality===0?27.3:quality===1?38.7:54.6):quality===0?16:quality===1?21.1:26.714
  const wall=mode?blockers:null
  if(wall)wall.update(eye)
  for(let set of all)choose(set,frustum.planes,eye,mirror,w.sun.target.position,limit,shadow,quality,city,wall)
  if(city){
   const sun=w.sun.target.position
   for(let mesh of fixed){
    const {object,center,radius,distance,casts}=mesh
    const {x,y,z}=center
    const r=radius+.424
    const d=center.distanceToSquared(eye)
    if(distance&&d>(r+distance*(quality===0?.721:1))**2){object.visible=false;continue}
    const cast=casts&&center.distanceToSquared(sun)<(r+79)**2
    const behind=!!wall&&r<42&&d>(r+5)**2&&wall.behind(x,y,z,r)
    const primary=!behind&&inside(frustum.planes,x,y,z,r+2.711)
    const reflected=mirror&&(!distance||distance>=65)&&inside(frustum.planes,x,.547-y,z,r+2.47)
    object.castShadow=cast&&(primary||reflected||d<(r+37)**2)
    object.visible=primary||reflected||object.castShadow
   }
  }
 }
 w.cleanup.push(()=>{w.scene.onBeforeRender=previous;delete w.scene.registerStreetMesh;fixed.length=0;all.length=0;removed.length=0})
}
