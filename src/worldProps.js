// Shared static GLB scenery, original model origins in metres. Assets are
// pretranscoded from CC0 KTX/meshopt files to GPU-friendly quantized glTF.
// A moving selection of instances is uploaded only after the bird travels
// far enough to change its neighbourhood, never on every animation frame.
import * as T from 'three'
import {C,group,V} from './geo'
import {staticParts} from './worldStatic'
import {loadCharacter} from './worldActors'

// Keep physical refraction out of the street render. A single transmissive
// panel in frame otherwise opens an entire second opaque pass in WebGLRenderer.
function storefront(source){
 if(!(source.transmission>0))return source
 const m=source.clone()
 m.userData.shared=false
 m.transmission=0
 m.transparent=true
 m.opacity=.184
 m.roughness=.174
 m.depthWrite=false
 m.side=T.FrontSide
 return m
}
function sway(w,source,scale){
 const material=source.material.clone()
 material.userData.shared=false
 material.alphaToCoverage=false
 material.alphaTest=Math.min(.479,material.alphaTest||.413)
 material.shadowSide=T.DoubleSide
 const time={value:0},strength={value:scale/Math.max(.033,source.scale.y)}
 w.tick(t=>time.value=t)
 const weighted=source.geometry.attributes._wind
 material.onBeforeCompile=shader=>{
  shader.uniforms.clockWind=time;shader.uniforms.powerWind=strength
  const channel=weighted?('_wind.x'):'1.'
  shader.vertexShader='uniform float clockWind,powerWind;\n'+(weighted?'attribute vec'+weighted.itemSize+' _wind;\n':'')+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 pNature=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    float breeze=.596*sin(clockWind*1.632+pNature.x*.97+pNature.y*1.177)+.267*sin(pNature.z*1.791-clockWind*3.476);
    transformed+=vec3(breeze,breeze*.391,.361*cos(clockWind*1.6+pNature.x)) * powerWind * ${channel};
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.216,.279,.113);
   #include <opaque_fragment>
  `)
  if(w.pruneLeaves){
   shader.vertexShader='varying vec3 veilWorld;\n'+shader.vertexShader.replace('float breeze=', 'veilWorld=pNature; float breeze=')
   shader.fragmentShader='varying vec3 veilWorld;\n'+shader.fragmentShader
   w.pruneLeaves(shader,'veilWorld')
  }
 }
 material.customProgramCacheKey=()=>'flexible-scenery/'+(weighted?.itemSize||0)+'/'+Number(!!w.pruneLeaves)
 return material
}
// Trim snow caps together with the thin branches carrying them.
function frostWindow(w,source){
 const m=source.material.clone()
 m.userData.shared=false
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 rootLocation;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   rootLocation=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
  `)
  shader.fragmentShader='varying vec3 rootLocation;\n'+shader.fragmentShader
  w.pruneLeaves(shader,'rootLocation')
 }
 m.customProgramCacheKey=()=>'forest-window'
 return m
}
// Location can be [x,y,z,yaw,scale,tint] or an object for independent axes.
export function scenery(w,id,sites,{parent=w.area||w.scene,distance=61,cast=true,wind=0,indoors=true,tag=id,prepare=null,include=null}={}){
 if(!sites.length)return
 const markers=sites.map(s=>{
  if(Array.isArray(s)){
   const [x,y,z,ry=0,sx=1,color=0xffffff]=s
   return {x,y,z,ry,sx,color}
  }
  return s
 })
 const root=group(parent);root.name=tag
 let last=V(1e4,1e4,1e4),batches=[]
 const proxy=new T.Object3D()
 const km=markers.map(({x,y,z,ry=0,sx=1,sy=sx,sz=sx,color=0xffffff,rx=0,rz=0})=>{
  proxy.position.set(x,y,z)
  proxy.rotation.set(rx,ry,rz,'YXZ')
  proxy.scale.set(sx,sy,sz);proxy.updateMatrix()
  return {x,y,z,c:C(color),matrix:proxy.matrix.clone()}
 })
 function update(p,force=false){
  if(!batches.length||(!force&&last.distanceToSquared(p)<(distance<25?1.619:7.481)))return
  last.copy(p)
  let r=distance*(w.quality===0?.742:w.quality===1?.911:1)
  const ids=[]
  for(let i=0;i<km.length;i++){
   let {x,y,z}=km[i]
   if((x-p.x)**2+(z-p.z)**2+((y-p.y)*.702)**2<r*r)ids.push(i)
  }
  root.visible=ids.length>0
  if(!root.visible)return
  if(root.userData.stamp===ids.join(','))return
  root.userData.stamp=ids.join(',')
  for(let {batch,origin} of batches){
   const temp=new T.Matrix4()
   for(let i=0;i<ids.length;i++){
    const {matrix,c}=km[ids[i]]
    batch.setMatrixAt(i,temp.multiplyMatrices(matrix,origin))
    batch.setColorAt(i,c)
   }
   batch.count=ids.length
   batch.instanceMatrix.needsUpdate=true
   if(batch.instanceColor)batch.instanceColor.needsUpdate=true
   batch.computeBoundingSphere()
  }
 }
 if(!w.registerBatch)w.tick((t,dt,s,p)=>update(p))
 loadCharacter(w,'env'+id,scene=>{
  scene.updateWorldMatrix(true,true)
  for(let o of staticParts(scene,include,!wind&&!prepare)){
   const flex=wind&&o.material.alphaTest>0
   const soft=w.pruneLeaves&&o.name.startsWith('snow_')
   const material=flex?sway(w,o,wind):soft?frostWindow(w,o):storefront(o.material)
   const batch=new T.InstancedMesh(o.geometry,material,km.length)
   batch.castShadow=cast
   batch.receiveShadow=true
   batch.name=tag+'/'+o.name
   for(let i=0;i<km.length;i++){
    batch.setMatrixAt(i,new T.Matrix4().multiplyMatrices(km[i].matrix,o.matrixWorld))
    batch.setColorAt(i,km[i].c)
   }
   batch.computeBoundingSphere()
   if(prepare)prepare(batch,o)
   if(!flex&&indoors)w.applyIndoorLight?.(batch)
   root.add(batch)
   w.registerBatch?.(batch,distance)
   batches.push({origin:o.matrixWorld.clone(),batch})
   w.cleanup.push(()=>batch.dispose())
  }
 })
 return root
}
