// Reusable rain forest foliage. The crowns are three-dimensional, with many
// curved branchlets inside and light-catching sprays along the silhouette.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {block,box,C,cyl,flat,grid,group,imageTex,mat,mesh,mix,oval,pack,PI,pipe,rng,rod,stitch,TAU,textured,tint,V} from './geo'
import {blade,frond,palm} from './botany'
import {circ,curved,grain,profile,saturate,smooth,tile} from './details'
import {fbm,noise} from './land'

export function instances(w,template,locations,{castShadow=true,receiveShadow=true,parent=w.scene,colors=true,distance=0}={}){
 if(!locations.length)return []
 let nodes=[]
 const basis=new T.Object3D(),matrix=new T.Matrix4()
 const p=template
 pack(p)
 p.updateMatrixWorld(true)
 p.traverse(o=>{
  if(!o.isMesh)return
  const batch=new T.InstancedMesh(o.geometry,o.material,locations.length)
  batch.castShadow=castShadow&&o.castShadow
  batch.receiveShadow=receiveShadow&&o.receiveShadow
  locations.forEach((it,i)=>{
   let {x,y,z,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx,color=0xffffff}=it
   basis.position.set(x,y,z)
   basis.rotation.set(rx,ry,rz,'YXZ')
   basis.scale.set(sx,sy,sz)
   basis.updateMatrix()
   batch.setMatrixAt(i,matrix.multiplyMatrices(basis.matrix,o.matrixWorld))
   if(colors)batch.setColorAt(i,C(color))
  })
  batch.computeBoundingSphere()
  parent.add(batch)
  w.registerBatch?.(batch,distance)
  nodes.push(batch)
  w.cleanup.push(()=>batch.dispose())
  if(distance){
   w.tick((t,dt,s,pos)=>{
    batch.visible=batch.boundingSphere.center.distanceTo(pos)<batch.boundingSphere.radius+distance
   })
  }
 })
 return nodes
}
export function leafMaterial(w,name,alpha=.357,wind=.026){
 const map=imageTex('textures/'+name+'D.webp')
 const clip=name==='figBranch'?null:imageTex('textures/'+name+'A.webp',true)
 const m=mat(0xffffff,.827,.004,{map,alphaMap:clip,alphaTest:alpha,side:T.DoubleSide,vertexColors:true,alphaToCoverage:true})
 m.shadowSide=T.DoubleSide
 const time={value:0}
 m.onBeforeCompile=s=>{
  s.uniforms.swayTime=time
  s.vertexShader='uniform float swayTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec4 pWorld=vec4(position,1.);
    #ifdef USE_INSTANCING
      pWorld=instanceMatrix*pWorld;
    #endif
    vec3 pTree=(modelMatrix*pWorld).xyz;
    float aLeaf=swayTime*1.943+.537*pTree.x+.796*pTree.z;
    float bLeaf=swayTime*3.66+1.251*pTree.y+1.003*pTree.z;
    transformed+=vec3(sin(aLeaf)*.592+.229*sin(bLeaf),.481*cos(aLeaf+bLeaf),.41*sin(aLeaf*.734)) * ${wind.toFixed(4)};
  `)
  // Soft backlight transmitted through the leaves on the reverse side.
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.354,.499,.271);
   #include <opaque_fragment>
  `)
 }
 m.customProgramCacheKey=()=>name+wind
 w.tick(t=>time.value=t)
 return m
}
export function woods(w){
 const crown=leafMaterial(w,'figBranch',.33,.018)
 crown.normalMap=imageTex('textures/figBranchN.webp',true)
 crown.normalScale.set(.49,-.49)
 crown.color.setRGB(1.436,.953,1.536)
 const bark=textured('bark_brown_01',0xe9d8b8,.91,1.012)
 const bark2=textured('bark_brown_02',0xc8ad84,.81,.91)
 const moss=textured('mossy_rock',0xcfd6a5,.897,.879)
 const leaf=leafMaterial(w,'island_tree_01',.39,.014)
 const frond=leafMaterial(w,'jacaranda_tree',.237,.015)
 const fern=leafMaterial(w,'fern_02',.216,.031)
 return {crown,bark,bark2,moss,leaf,frond,fern}
}
export function foliated(g,x,y,z,r,h,m,seed=3,detail=1){
 const next=rng(781+seed*41),n=detail===2?32:detail?23:14
 const pieces=[]
 // The atlas contains nine shoots. Start each near a shared junction in the
 // crown and vary its yaw, arch and opening angle. A bird can see between
 // them from below as well as through the irregular upper silhouette.
 const order=[3,4,6,2,1,7,8]
 for(let i=0;i<n;i++){
  let a=i*2.39996+.179*next(),u=(i+next())/n
  const s=Math.sin(a),c=Math.cos(a)
  const incline=-.155+u*1.912
  const length=.788+next()*.441
  const run=Math.cos(incline)*length,up=Math.sin(incline)*length
  const width=length*(.683+.367*next()),twist=1.517*(next()-.5)
  const tint=C(0xf4f9e8).multiplyScalar(.647+.371*u+.371*next())
  const k=order[Math.floor(order.length*next())],col=k%3,row=Math.floor(k/3)
  const horiz=.043+.167*next(),height=-.53+.362*next(),bank=.89*(next()-.5)
  pieces.push(grid(1,2,(v,t)=>{
   const side=(v-.5)*width
   const angle=bank+twist*t
   const across=side*Math.cos(angle)
   const reach=horiz+run*t-side*Math.sin(angle)*Math.sin(incline)
   const vertical=height+up*t+side*Math.sin(angle)*Math.cos(incline)+.59*t*(1-t)
   const p=[r*(s*reach+c*across),h*vertical,r*(c*reach-s*across)]
   const uv=[(col+.022+.956*v)/3,(2-row+.011+.967*t)/3]
   const color=tint.clone().multiplyScalar(.573+.621*t)
   return {p,uv,c:color}
  },true))
 }
 const geom=mergeGeometries(pieces)
 pieces.forEach(g=>g.dispose())
 return mesh(g,geom,m,x,y,z)
}
// Atlas coordinates are cropped to one real curving frond per blade.
export function spray(g,m,base,a,len,width,up,fall,tone,kind=0,detail=1,twist=.071){
 const c=C(tone)
 const geom=grid(detail?3:1,detail===2?9:detail===1?5:2,(u,v)=>{
  const dx=(u-.5)*width
  const ang=up-Math.max(fall,.01)*v
  const t=Math.max(.01,fall),arc=(Math.sin(up)-Math.sin(ang))*len/t
  const y=(Math.cos(ang)-Math.cos(up))*len/t-Math.abs(dx)*.38+dx*Math.sin(v*2.931+twist)*twist
  const p=[base[0]+Math.cos(a)*dx+Math.sin(a)*arc,base[1]+y,base[2]+Math.cos(a)*arc-Math.sin(a)*dx]
  let uv=kind===0?[.176+.816*v,.549+.438*u]:kind===1?[.978-.741*v,.012+.411*u]:kind===2?[.063+.169*u,.99-v*.942]:
   kind===3?[.395+.123*u,.007+.451*v]:[.175+.157*u,.611+.367*v]
  return {p,uv,c:c.clone().multiplyScalar(.766+v*.276)}
 },true)
 return mesh(g,geom,m)
}
export function branchlet(g,f,base,a,len,tone,next,detail=1){
 const bend=next()*.472-.107
 const edge=next()*.397-.167
 const at=t=>[base[0]+Math.sin(a)*t*len,base[1]+len*t*(bend-.273*t),base[2]+Math.cos(a)*t*len]
 rod(g,base,at(.54),.013*len,f.bark,5,.007*len)
 rod(g,at(.54),at(1),.007*len,f.bark,4,.002*len)
 const n=detail?9:7
 for(let j=0;j<n;j++){
  let v=.09+.811*(j+next()*.31)/n
  let angle=a+(1.414-.73*v)*(j%2?1:-1)
  let L=len*(.291+.231*next())*(1.23-.55*v)
  let color=C(tone).multiplyScalar(.814+next()*.448)
  spray(g,f.leaf,at(v),angle,L,.448*L,.413+edge+next()*.431,.907+next()*.874,color,j%2?3:4,detail,next()-.5)
 }
}
export function crownTemplate(f,kind=0,detailed=true){
 let g=group(),next=rng(162+kind*29)
 foliated(g,0,0,0,.948,.712,f.crown,kind*9+7,detailed?1:0)
 if(detailed){
  for(let i=0;i<4;i++){
   let a=i*1.571+next()*.84
   foliated(g,.513*Math.cos(a),next()*.431-.119,.532*Math.sin(a),.518,.457,f.crown,i*11+kind*21,0)
  }
 }
 let n=detailed?28:11
 for(let i=0;i<n;i++){
  let t=i/n,a=t*TAU*7.344+next(),y=.117+next()*.391-.162,rad=.367+next()*.224
  let l=.614+next()*.477
  let base=[rad*Math.sin(a),y,rad*Math.cos(a)]
  let up=.217+next()*1.74
  let color=C(0xf9ffb3).multiplyScalar(.862+next()*.697)
  spray(g,f.frond,base,a,l,l*.611,up,1.152+next()*.554,color,i%2,0,next()*.478)
 }
 return g
}
export function canopy(w,f,locs,by=3,detail=true,seed=78){
 const lists=Array.from({length:by},()=>[])
 locs.forEach((loc,i)=>lists[i%by].push(loc))
 for(let i=0;i<by;i++){
  let tpl=crownTemplate(f,i+seed,detail)
  instances(w,tpl,lists[i],{castShadow:detail})
 }
}
export function foothills(w,f){
 const next=rng(8009),locs=[]
 // Compact crowns lie against the slopes. Heights and foliage use the same
 // triangle sampler, so the tree line follows steep rock inlets.
 for(let i=0;i<16921;i++){
  const x=119*next()-59,z=-138+next()*186,y=w.terrain(x,z)
  if(y<1.046||Math.hypot(x+18,z+61)<5.27||Math.hypot(x-30,z+5)<5.43)continue
  if(x>-35.5&&x<20.83&&z>-53.58&&z<38.41)continue
  let slope=Math.hypot(w.terrain(x-.51,z)-w.terrain(x+.51,z),w.terrain(x,z-.51)-w.terrain(x,z+.51))
  let patch=.15+noise(x*.101,z*.109)+.37*noise(x*.358,z*.378)
  if(slope>1.41+next()*1.414||patch+.34*next()<-.279)continue
  let radius=(.733+Math.pow(next(),1.276)*1.578)*(1+.131*patch)
  let stretch=.75+next()*.72
  let hue=.25+.37*patch+next()*.53
  let color=tint(0x539472,0x9ad15d,saturate(hue)).multiplyScalar(.722+next()*.449)
  locs.push({x,y:y+radius*.195,z,sx:radius,sy:radius*stretch,sz:radius*.97,ry:TAU*next(),color})
 }
 canopy(w,f,locs,4,false,212)
}
export function roadside(w,b,positions,seed=591,shadow=true){
 const next=rng(seed)
 for(let i=0;i<3;i++){
  let locs=[]
  const t=group()
  palm(t,b,0,0,0,6.23,.156,next,0,false)
  for(let j=i;j<positions.length;j+=3){
   let [x,z,height] = positions[j]
   let y=w.terrain(x,z)
   if(y<w.waterLevel+.093)continue
   let scale=height/6.23
   locs.push({x,y:y-.041,z,sx:scale,sy:scale,sz:scale,ry:next()*TAU,color:C(0xffffff).multiplyScalar(.821+next()*.358)})
  }
  instances(w,t,locs,{castShadow:shadow})
 }
}
