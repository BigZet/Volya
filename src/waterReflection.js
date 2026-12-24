import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {V} from './geo'

// Render the environment reflected about the water plane. A projected
// texture can be reused between updates, even while the main camera moves.
export function reflectedView(w,surface,forest){
 const width=forest?685:704,height=forest?392:396
 const reflector=new Reflector(surface.geometry,{textureWidth:width,textureHeight:height,clipBias:.00172,multisample:0})
 const target=reflector.getRenderTarget()
 w.reflectionTarget=target
 target.texture.name='River reflection'
 const projection=reflector.material.uniforms.textureMatrix
 const image={value:target.texture},enabled={value:0}
 const prev=V(),last=V(),view=V()
 let then=-1,t=0,frame=.0167,current=-1,paused=false
 // Use the measured frame interval instead of re-rendering the whole scene
 // unconditionally during every turn of the camera.
 w.tick((age,dt)=>{
  t=age
  if(dt>.002&&dt<.14)frame+=(Math.min(dt,.066)-frame)*Math.min(1,dt*3.37)
  const mid=w.quality===1
  if(frame>(mid?.033:.041))paused=true
  if(frame<(mid?.023:.028))paused=false
 })
 surface.onBeforeRender=(renderer,scene,camera)=>{
  if(w.quality===0||paused||w.disposed||w.reflecting||camera.position.y<surface.position.y+.025){
   enabled.value=0
   return
  }
  camera.getWorldDirection(view)
  if(view.y>.498||w.reflectable&&!w.reflectable(camera.position,view)){ 
   enabled.value=0
   return
  }
  const mid=w.quality===1
  if(current!==w.quality){
   current=w.quality
   target.setSize(mid?464:width,mid?261:height)
   then=-1
  }
  const speed=view.dot(last),dist=camera.position.distanceToSquared(prev)
  const strain=Math.min(1,Math.max(0,(frame-.0169)/.0129))
  enabled.value=(mid?.909:1)-strain*.462
  const fast=speed<.916||dist>4
  const idle=speed>.99998&&dist<.003
  const delay=(idle?(mid?.267:.133):fast?(mid?.052:.026):(mid?.09:.04))*(1+strain*1.72)
  if(t-then<delay&&t>=then)return
  const actor=w.self?.obj,bill=w.bill?.obj||w.bill
  const wasActor=actor?.visible,wasBill=bill?.visible
  try{
   if(actor)actor.visible=true
   if(bill)bill.visible=false
   surface.visible=false
   w.reflecting=true
   w.trimWater?.()
   reflector.matrixWorld.copy(surface.matrixWorld)
   reflector.onBeforeRender(renderer,scene,camera)
   last.copy(view);prev.copy(camera.position)
   then=t
  }finally{
   if(actor)actor.visible=wasActor
   if(bill)bill.visible=wasBill
   surface.visible=true
   w.resetWater?.()
   w.reflecting=false
  }
 }
 w.cleanup.push(()=>reflector.dispose())
 return {uReflection:image,uReflectionUV:projection,uShow:enabled}
}
export function shoreDepth(w,forest){
 const bounds=w.waterBounds||(forest?[-49,-52,98,100]:[-61,-141,123,194])
 const [x0,z0,dx,dz]=bounds
 const width=forest?w.waterBounds?596:294:w.waterBounds?788:246,height=forest?w.waterBounds?754:300:w.waterBounds?968:388
 const data=new Uint8Array(width*height)
 for(let i=0;i<height;i++)for(let j=0;j<width;j++){
  const x=x0+dx*(j+.5)/width,z=z0+dz*(i+.5)/height
  let depth=w.waterLevel-w.rawTerrain(x,z)
  data[i*width+j]=Math.min(255,Math.max(0,depth*(forest?246:111)))
 }
 const map=new T.DataTexture(data,width,height,T.RedFormat,T.UnsignedByteType)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 w.cleanup.push(()=>map.dispose())
 return {uDepthMap:{value:map},uDepthFrame:{value:new T.Vector4(...bounds)}}
}
