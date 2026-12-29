import * as T from 'three'
import {imageTex,V,group,dispose,pack} from './geo'
import {shadowVolumes} from './indoorShadow'
import {indexWorld} from './worldCompact'
import {exposedPerches} from './worldLanding'
import {initial,startPositions} from './shared'
import {apartment} from './apartment'
import {city} from './neva'
import {aerostat} from './aerostat'
import {flyingWhale} from './blueWhale'
import {roostHouse} from './roostArt'
import {museumHall} from './museumHall'
import {rainforest} from './isles'

export class World {
 constructor(zone=0,s=initial()){
  this.zone=zone
  this.museumOpen=zone===1
  this.scene=new T.Scene()
  this.boxes=[]
  this.perches=[]
  this.limits=[[-11.8,0,-6.2,16.5,3.45,4.5],[-46,.3,-126,46,54,42],[-34,.23,-38,34,27,34]][zone].slice()
  this.hawk=null
  this.ticks=[]
  this.events={}
  this.cleanup=[]
  this.pending=[]
  this.disposed=false
  this.lights()
  this.g=group(this.scene)
  this.live=group(this.scene)
  ;[apartment,city,rainforest][zone](this,s)
  if(zone===1){aerostat(this);flyingWhale(this);museumHall(this);roostHouse(this)}
  pack(this.g)
  this.bake?.()
  indexWorld(this)
  if(!zone)shadowVolumes(this)
  if(zone)exposedPerches(this)
  this.ready=Promise.all(this.pending)
  this.update(0,0,s,V(...startPositions[zone]))
 }
 // With linear HDR, water and scenery reuse a single set of programs.
 // For a direct display pass also compile the reflection variants.
 prepare(renderer,camera,linearTarget=null,onProgress){
  if(this.disposed)return Promise.resolve()
  const waiting=this.compiling=new Set()
  const compile=()=>{
   for(let material of renderer.compile(this.scene,camera)||[]){
    const program=renderer.properties?.get(material)?.currentProgram
    if(program?.isReady)waiting.add(program)
   }
  }
  if(linearTarget){
   const previous=renderer.getRenderTarget()
   try{renderer.setRenderTarget(linearTarget);compile()}
   finally{renderer.setRenderTarget(previous)}
  }else if(this.quality!==0&&this.reflectionTarget){
   const previous=renderer.getRenderTarget()
   try{
    renderer.setRenderTarget(this.reflectionTarget)
    compile()
   }finally{
    renderer.setRenderTarget(previous)
   }
  }
  if(!linearTarget)compile()
  if(!waiting.size)return Promise.resolve(this.scene)
  // Don't release the last reference to a shader still queued in the
  // parallel compiler. During a quick reconnect the next scene can load
  // immediately, while the old one releases its handles once the fence passes.
  const expected=waiting.size
  let last=-1
  const ready=this.compileFence=new Promise(resolve=>{
   const check=()=>{
    if(renderer.getContext().isContextLost())waiting.clear()
    for(let program of waiting)if(!program.program||program.isReady())waiting.delete(program)
    if(last!==waiting.size){last=waiting.size;onProgress?.(1-last/expected)}
    if(waiting.size)setTimeout(check,11)
    else resolve(this.disposed?undefined:this.scene)
   }
   setTimeout(check,11)
  })
  return ready
 }
 // Locations use meters. Each box is min x,y,z followed by max x,y,z.
 hit(x,y,z,w,h,d){
  const box=[x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2]
  this.boxes.push(box)
  return box
 }
 // Optional assisted landings. Segment endpoints are foot positions in metres.
 perch(a,b,label='Ветка'){
  const u=a.isVector3?a.toArray():a.slice(),v=b.isVector3?b.toArray():b.slice()
  if(!u.every(Number.isFinite)||!v.every(Number.isFinite))return
  this.perches.push([u,v,label])
 }
 // Build static sub-scenes separately to keep culling effective.
 chunk(x=0,y=0,z=0){return group(this.area||this.scene,x,y,z)}
 tick(fn){this.ticks.push(fn)}
 on(name,fn){(this.events[name]??=[]).push(fn)}
 act(m){for(const fn of this.events[m.a]||[])fn(m)}
 update(t,dt,s,pos,now=Date.now()){
  for(const fn of this.ticks)fn(t,dt,s,pos,now)
 }
 dispose(){
  if(this.disposed)return
  this.disposed=true
  const release=()=>{
   for(const fn of this.cleanup)fn()
   this.scene.traverse(o=>{if(o.isLight)o.dispose?.()})
   dispose(this.scene)
  }
  if(this.compiling?.size&&this.compileFence)this.compileFence.then(release)
  else release()
  this.ticks.length=0
  this.events={}
 }
 lights(){
  let {scene,zone}=this
  const env=imageTex(zone===2?'art/forest.webp':'art/kloppenheim_06_puresky.webp')
  env.mapping=T.EquirectangularReflectionMapping
  scene.background=scene.environment=env
  scene.backgroundIntensity=[1.13,1.03,1.02][zone]
  scene.environmentIntensity=[.636,.86,.795][zone]
  scene.backgroundRotation.y=scene.environmentRotation.y=zone===2?4.83:-.193
  scene.backgroundBlurriness=0
  if(zone)scene.fog=new T.FogExp2(zone===1?0xc6dce4:0x9cbdb2,zone===1?.0071:.0221)
  const hemi=new T.HemisphereLight(zone===2?0xc0e2f6:0xcddeff,[0xffcba4,0xffdec9,0x859538][zone],[.861,1.29,1.37][zone])
  scene.add(hemi)
  const fill=new T.DirectionalLight(zone?0xfff6e4:0xffe0c3,zone?.47:.77)
  fill.position.set(3,4,2)
  scene.add(fill)
  const sun=this.sun=new T.DirectionalLight([0xffd49b,0xffe2b2,0xffdf9c][zone],[6.29,3.48,5.63][zone])
  sun.castShadow=true
  if(zone===0)sun.position.set(-2.92,4.166,-14)
  if(zone===1)sun.position.set(-52,88,-68)
  if(zone===2)sun.position.set(-35,56,-45)
  const target=[[2.35,1.715,0],[0,8,-20],[0,4,0]][zone]
  sun.target.position.set(...target)
  scene.add(sun,sun.target)
  const span=[15.83,57,31][zone]
  const vertical=[3.74,55,33][zone]
  const sh=sun.shadow
  sh.mapSize.set(zone===0?4096:3072,zone===0?1280:3072)
  Object.assign(sh.camera,{left:-span,right:span,top:vertical,bottom:-vertical,near:.25,far:[32,220,160][zone]})
  sh.camera.updateProjectionMatrix()
  sh.bias=zone?-.00015:-.00011
  sh.normalBias=zone?.018:.0038
  sh.radius=2.5
  if(!zone){
   const sky=new T.DirectionalLight(0xdff2ff,.83)
   sky.position.set(0,3,-7)
   scene.add(sky)
   const bay=new T.PointLight(0xdef1ff,10.8,10.22,1.586)
   bay.position.set(-.728,1.932,-3.634)
   const reading=new T.PointLight(0xffbe73,1.32,2.05,1.72)
   reading.position.set(-4.917,1.348,2.43)
   const kitchen=new T.PointLight(0xffd6a7,.91,1.866,1.74)
   kitchen.position.set(5.057,1.732,-2.702)
   scene.add(bay,reading,kitchen)
  }
 }
}
