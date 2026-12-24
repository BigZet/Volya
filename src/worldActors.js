import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {ao,block,box,C,cyl,flat,glow,grid,group,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,V} from './geo'
import {capsule,circ,cloth,curved,disk,ease,grain,metal,profile,saturate,smooth,tile} from './details'

const cache=new Map()
function load(w,name,callback){
 if(!cache.has(name))cache.set(name,new GLTFLoader().loadAsync('props/'+name+'.glb').then(asset=>{
  asset.scene.traverse(o=>{
   if(!o.isMesh)return
   o.geometry.userData.shared=true
   o.material.userData.shared=true
   for(let m of Object.values(o.material)){
    if(m?.isTexture){m.userData.shared=true;m.anisotropy=4}
   }
   o.castShadow=o.receiveShadow=true
  })
  return asset
 }))
 const task=cache.get(name).then(asset=>{
  if(!w.disposed)callback(asset.scene,asset.animations)
 }).catch(err=>{cache.delete(name);console.warn('Cannot load '+name,err)})
 w.pending.push(task)
}
export function guardCat(w,x,y,z){
 const body=w.cat=group(w.live,x,y,z)
 body.rotation.y=-.78
 const shade=ao(body,0,.0014,0,.53,.73,.27)
 const feet=[[.119,-.11],[.0062,-.1564],[-.0647,.0894],[-.1412,.0391]]
 for(let [x,z] of feet){
  ao(body,x,.0023,z,.115,.126,.53)
  ao(body,x,.0027,z,.069,.076,.64)
  ao(body,x+.01,.0019,z+.018,.166,.168,.18)
 }
 ao(body,.021,.0015,.029,.427,.484,.17)
 shade.rotation.z=-.65
 let tilt=0,startled=0,motion=0,rest=0
 w.on('cat',()=>{startled=1;rest=1.62})
 load(w,'tabby',source=>{
  let original
  source.traverse(o=>{if(o.isMesh)original=o})
  const geo=original.geometry.clone()
  geo.userData={shared:false}
  const p=geo.attributes.position,weights=[],indices=[]
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   const f=-.617*x+.787*z
   const fur=smooth((y-.237)/.092)*smooth((f-.061)/.094)
   const tail=smooth((y-.198)/.06)*smooth((-f-.138)/.054)
   const tip=tail*smooth((y-.33)/.117)
   const paw=(1-fur)*smooth((.188-y)/.091)*smooth((f-.031)/.073)*smooth((x*.796+z*.607+.027)/.044)
   const neck=fur*smooth((y-.238)/.087)
   if(tail>.0001){
    indices.push(0,3,4,0);weights.push(1-tail,tail-tip,tip,0)
   }else{
    indices.push(0,1,2,5);weights.push(1-fur-paw,fur-neck,neck,paw)
   }
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  const furMaterial=original.material.clone()
  furMaterial.userData.shared=false;furMaterial.roughness=.91;furMaterial.metalness=0
  const cat=new T.SkinnedMesh(geo,furMaterial)
  const bones=[]
  function bone(x,y,z,parent=cat){
   let b=new T.Bone()
   b.position.set(x,y,z)
   parent.add(b);bones.push(b)
   return b
  }
  const pelvis=bone(0,0,0)
  const neck=bone(-.073,.242,.092,pelvis)
  const head=bone(-.023,.054,.045,neck)
  const tail=bone(.118,.246,-.156,pelvis)
  const tip=bone(.036,.109,-.027,tail)
  const paw=bone(-.024,.173,.115,pelvis)
  const skeleton=new T.Skeleton(bones)
  cat.add(pelvis);cat.updateMatrixWorld(true);cat.bind(skeleton)
  w.cleanup.push(()=>skeleton.dispose())
  cat.castShadow=cat.receiveShadow=true
  cat.frustumCulled=false
  body.add(cat)
  w.catRig={cat,pelvis,neck,head,tail,tip,paw}
  // Sparse, tapered tactile whiskers are attached to the muzzle, not the face texture.
  const whiskers=group(head,-.005,.025,.058)
  const whisker=mat(0xffead1,.56,.01,{transparent:true,opacity:.69})
  const next=rng(8834)
  for(let a of [-1,1])for(let i=0;i<5;i++){
   let side=(.014+next()*.013)*a
   let endpoint=(.092+next()*.03)*a
   let yy=(next()-.45)*.021
   curved(whiskers,[[side,yy*.3,0],[side*2.89,yy,.009],[endpoint,yy*1.65-.008,.004]],v=>.00042-.00031*v,whisker,5,4)
  }
  const shadow=ao(body,-.069,.003,.112,.31,.206,.24)
  shadow.rotation.z=-.66
  const rear=ao(body,.117,.003,-.113,.33,.209,.22)
  rear.rotation.z=-.56
  let angle=0,raise=0,reach=0
  w.tick((t,dt,s,pos,now)=>{
   const watch=s.distracted>now
   motion=ease(motion,watch?1:0,3.4,dt)
   const distance=Math.hypot(x-pos.x,z-pos.z)
   const hover=Math.hypot(pos.x-2.688,pos.z+.233)<.429&&pos.y>y-.079&&pos.y<y+.637
   rest=Math.max(0,rest-dt)
   if(!watch&&hover&&rest<=0&&!s.handle){
    startled=1
    rest=1.794
   }
   startled=Math.max(0,startled-dt*1.442)
   const u=1-startled
   const alert=(1-motion)*smooth((u-.04)*6.73)*(1-smooth((u-.47)*2.14))
   const push=(1-motion)*smooth((u-.178)*6.57)*(1-smooth((u-.392)*2.23))
   const crouch=(1-motion)*Math.max(0,Math.sin(Math.min(1,u*3.55)*Math.PI))
   reach=ease(reach,push,26,dt)
   body.position.x=x-.073*reach+.012*crouch
   body.position.z=z+.021*reach
   const targetYaw=Math.atan2(pos.x-x,pos.z-z)+1.446
   const near=saturate(1.33-distance*.71)
   const gaze=(targetYaw+3*PI)%TAU-PI
   const yaw=near*Math.max(-.63,Math.min(.59,gaze))+(1-near)*(.083*Math.sin(t*1.72)-.084)
   const look=mix(yaw,-.21+.071*Math.cos(4.4*t),motion)
   angle=ease(angle,look,8.6,dt)
   body.rotation.y=-.78+.241*angle
   tilt=ease(tilt,mix(near*Math.max(-.51,Math.min(.51,Math.atan2(y+.143-pos.y,Math.max(.16,distance))))+(1-near)*(.065+.045*Math.cos(.93*t)),.015,motion),6,dt)
   neck.rotation.set(.17*tilt-.058*alert,.34*angle,-.021*Math.sin(t*1.9))
   head.rotation.set(.83*tilt-.126*alert,.68*angle,.032*Math.sin(1.62*t)+.032*motion)
   tail.rotation.x=.075*Math.cos(t*2.08)+.08*alert
   tail.rotation.z=.18*Math.sin(t*2.3)+.11*motion
   tip.rotation.x=.2*Math.cos(t*2.08+.9)
   tip.rotation.z=.37*Math.sin(t*2.3+.94)
   paw.rotation.x=-.617*alert-.221*reach
   paw.rotation.z=-.294*alert-.284*reach
   paw.position.z=.115+.024*reach
   paw.position.x=-.024-.019*reach
   cat.scale.y=1+.008*Math.sin(t*2.57)-.076*crouch-.021*reach
  })
 })
}
function customize(person,color){
 person.traverse(o=>{
  if(!o.isSkinnedMesh)return
  let geo=o.geometry=o.geometry.clone()
  geo.userData={shared:false}
  const p=geo.attributes.position,cs=[],dye=C(color).multiplyScalar(3.35)
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i)
   let tint=smooth((y-.885)/.04)*(1-smooth((y-1.45)/.075))
   if(x>.18)tint*=smooth((y-1.242-1.11*(.279-x))/.033)
   if(x>.345)tint=0
   cs.push(mix(1,dye.r,tint),mix(1,dye.g,tint),mix(1,dye.b,tint))
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cs,3))
  let m=o.material=o.material.clone()
  m.userData={shared:false};m.vertexColors=true
 })
}
export function courier(w,where){
 load(w,'walker',source=>{
  let actor=cloneRig(source);customize(actor,0xffac38)
  actor.updateMatrixWorld(true)
  let bones={}
  actor.traverse(o=>{
   if(o.isSkinnedMesh)w.cleanup.push(()=>o.skeleton.dispose())
   if(o.isBone)bones[o.name]=o
  })
  const cap=group(actor,0,1.716,-.006)
  let yellow=cloth(0xf1a328),blue=cloth(0x134044)
  const crown=profile(cap,0,-.007,0,[[.098,0],[.098,.026],[.09,.052],[.074,.069],[.04,.082],[0,.085]],yellow,24)
  crown.scale.set(.935,1,1.171)
  const band=circ(cap,0,-.004,0,.097,.008,blue,28);band.scale.set(.929,1.156,1)
  let brim=oval(cap,0,-.012,.116,.095,.007,.069,blue,22)
  brim.rotation.x=.116
  disk(cap,0,.029,.11,.024,.003,blue,24)
  disk(cap,0,.029,.112,.014,.003,yellow,16)
  pack(cap)
  if(bones.Head)bones.Head.attach(cap)
  function rotate(b,axis,amount){
   if(!b)return
   let p=b.parent.getWorldQuaternion(new T.Quaternion())
   let a=V(...axis).normalize().applyQuaternion(p.invert())
   b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(a,amount))
   b.updateMatrixWorld(true)
  }
  rotate(bones.LeftArm,[0,0,1],-.44)
  rotate(bones.RightArm,[0,0,1],.53)
  rotate(bones.LeftForeArm,[1,0,0],-.246)
  rotate(bones.RightForeArm,[1,0,0],-1.58)
  rotate(bones.RightForeArm,[0,1,0],.38)
  rotate(bones.Head,[1,0,0],.21)
  const right=bones.RightHand
  if(right){
   const mobile=group(actor)
   mobile.position.copy(right.getWorldPosition(V())).add(V(.043,.038,.044))
   mobile.rotation.set(.41,.22,-.13)
   box(mobile,0,0,0,.079,.145,.012,metal(0x233744,.34,.46),.005)
   box(mobile,0,0,.008,.035,.035,.004,0x111b1f,.0015,1)
   disk(mobile,-.007,.009,.011,.006,.002,0x17212a,14)
   right.attach(mobile)
  }
  where.add(actor)
  const base=bones.Head?.quaternion.clone(),arm=bones.RightForeArm?.quaternion.clone()
  w.tick((t,dt,s,pos,now)=>{
   if(!where.visible)return
   if(bones.Head){
    bones.Head.quaternion.copy(base)
    rotate(bones.Head,[0,1,0],Math.sin(t*1.29)*.11)
    rotate(bones.Head,[1,0,0],Math.cos(t*1.21)*.078)
   }
   if(bones.RightForeArm){
    bones.RightForeArm.quaternion.copy(arm)
    rotate(bones.RightForeArm,[1,0,0],Math.sin(t*2.23)*.032)
   }
  })
 })
}
export function walkers(w,paths){
 load(w,'walker',(source,clips)=>{
  const clip=clips.find(c=>c.name==='walk')
  for(let i=0;i<paths.length;i++){
   const [x,z,x2,z2,delay=0]=paths[i],distance=Math.hypot(x2-x,z2-z)
   let actor=cloneRig(source)
   w.live.add(actor)
   actor.traverse(o=>{
    if(o.isSkinnedMesh)w.cleanup.push(()=>o.skeleton.dispose())
   })
   let mixer=new T.AnimationMixer(actor)
   if(clip)mixer.clipAction(clip).play()
   const speed=1.2+.35*Math.sin(i*2.6)
   w.tick((t,dt,s,pos)=>{
    const q=(delay+t*speed/distance)%2,v=1-Math.abs(q-1)
    actor.position.set(mix(x,x2,v),w.terrain(mix(x,x2,v),mix(z,z2,v)),mix(z,z2,v))
    actor.visible=actor.position.distanceToSquared(pos)<28*28
    if(!actor.visible)return
    actor.rotation.y=Math.atan2(x2-x,z2-z)+(q<1?0:PI)
    mixer.setTime(t*speed*.82)
   })
  }
 })
}

export {load as loadCharacter,customize as recolorPerson}
