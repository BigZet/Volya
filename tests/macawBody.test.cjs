const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const source=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {mandible} from '../src/mandible'
 export {cheekPlumes} from '../src/malar'
 export {neckPath,neckPose} from '../src/neck'
 export {Group,Vector3,BufferAttribute,InterleavedBuffer,InterleavedBufferAttribute,Mesh} from 'three'
 export {bindScan} from '../src/rig'
 export {detailLevel} from '../src/birdLod'
 export {mantle} from '../src/macawBody'
 export {follicles} from '../src/featherMotion'
`},write:false,bundle:true,platform:'node',format:'cjs'})
const env={}
Function('module','exports',source.outputFiles[0].text)(env,{})
const {mandible,cheekPlumes,follicles,neckPath,neckPose,Group,Vector3,bindScan,detailLevel,mantle,Mesh,BufferAttribute,InterleavedBuffer,InterleavedBufferAttribute}=env.exports

// Only read the interleaved geometry and LOD index buffers. Image loading
// requires a browser and is independent of the surface underneath the wing.
function load(name){
 const file=readFileSync(join(__dirname,'../public/plumage/'+name+'.glb'))
 const end=20+file.readUInt32LE(12),doc=JSON.parse(file.toString('utf8',20,end))
 function read(i){
   const a=doc.accessors[i],b=doc.bufferViews[a.bufferView]
   const from=file.byteOffset+end+8+(b.byteOffset||0)
   if(a.type==='SCALAR'){
     const type=a.componentType===5123?Uint16Array:Uint32Array
     return new BufferAttribute(new type(file.buffer,from+(a.byteOffset||0),a.count),1)
   }
   const array=new Float32Array(file.buffer,from,b.byteLength/4)
   return new InterleavedBufferAttribute(new InterleavedBuffer(array,b.byteStride/4),Number(a.type.at(-1)),(a.byteOffset||0)/4)
 }
 return {doc,read}
}
const scan=load('scarlet'),lod=load('macaw-lod')
const {indices,attributes:{POSITION,NORMAL,TEXCOORD_0}}=scan.doc.meshes[0].primitives[0]
const {levels,count,faces}=lod.doc.extras
const geo=bindScan({attributes:{position:scan.read(POSITION),normal:scan.read(NORMAL),uv:scan.read(TEXCOORD_0)},
 index:scan.read(indices)},0,{indices:levels.map(lod.read),count,faces})

test('Uncovered macaw flanks form a closed shoulder and a single tapered rump at every LOD',()=>{
 const {position:p,skinIndex,skinWeight,uv}=geo.attributes
 const obj=new Mesh(geo),actor={obj}
 // The two vertices on each UV seam refer to one point in space.
 const lookup=new Map(),weld=new Int32Array(p.count)
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=x+','+y+','+z
   if(!lookup.has(key))lookup.set(key,i)
   weld[i]=lookup.get(key)
   let mass=0
   for(let j=0;j<4;j++){
     const w=skinWeight.getComponent(i,j),joint=skinIndex.getComponent(i,j)
     mass+=w
     assert.ok(w>=0&&w<=1)
     assert.ok(!w||(joint!==6&&joint!==7),'A second folded wing can still move the flank')
   }
   assert.ok(Math.abs(mass-1)<1e-5)
 }
 let previous=Infinity
 for(let tier=0;tier<=3;tier++){
   detailLevel(actor,tier)
   const ix=obj.geometry.index.array
   assert.ok(ix.length>0&&ix.length<previous,'Unexpected LOD '+tier)
   previous=ix.length
   const edges=new Map()
   for(let i=0;i<ix.length;i++){
     assert.ok(ix[i]<p.count)
     const j=i+(i%3===2?-2:1)
     // A shortcut through a neighbouring UV island would paint a patch
     // of the removed blue remiges across the scarlet crown at a distance.
     assert.ok(Math.abs(uv.getX(ix[i])-uv.getX(ix[j]))<.075&&Math.abs(uv.getY(ix[i])-uv.getY(ix[j]))<.075)
     const a=weld[ix[i]],b=weld[ix[j]]
     if(a===b)continue
     const edge=Math.min(a,b)*p.count+Math.max(a,b)
     edges.set(edge,(edges.get(edge)||0)+1)
   }
   for(const count of edges.values())assert.ok(count>1,'Open edge at level '+tier)
   let left=0,right=0,rump=0
   for(const i of new Set(ix)){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     const s=.805*(z-.006)-.593*(y-.31)
     if(Math.abs(s)<.07&&y>.167){left=Math.min(left,x);right=Math.max(right,x)}
     if(z>.178)rump=Math.max(rump,Math.abs(x))
     assert.ok(z<.28,'Primary feather fused to the torso')
   }
   assert.ok(left<-.09&&right>.09&&rump>.04&&rump<.08,'Incomplete or doubled outline at level '+tier)
 }
})

test('The closed tomia overlap in profile without showing the tongue, and release at the hinge',()=>{
 const head=new Group(),jaw=new Group(),obj=new Group(),body=new Mesh(geo)
 head.position.set(0,.424,-.068)
 obj.add(head,body);head.add(jaw);jaw.userData.rest=new Vector3()
 const tongue=mandible(jaw)
 const lower=jaw.getObjectByName('Mandible'),actor={obj}
 function edge(mesh,d,upper=false){
   const {position:p}=mesh.geometry.attributes,ix=mesh.geometry.index.array
   const {elements:m}=mesh.matrixWorld
   const height=i=>m[5]*p.getY(i)+m[9]*p.getZ(i)+m[13]
   const depth=i=>m[6]*p.getY(i)+m[10]*p.getZ(i)+m[14]+d
   let y=upper?Infinity:-Infinity
   for(let i=0;i<ix.length;i++){
     const a=ix[i],b=ix[i+(i%3===2?-2:1)],u=depth(a),v=depth(b)
     if((u<0)===(v<0))continue
     const h=height(a)+(height(b)-height(a))*u/(u-v)
     if(h>.42)y=upper?Math.min(y,h):Math.max(y,h)
   }
   return y
 }
 for(let tier=0;tier<=3;tier++){
   detailLevel(actor,tier)
   jaw.rotation.x=0;obj.updateMatrixWorld(true)
   for(const d of [.174,.181,.186,.192]){
     const rim=edge(lower,d),palate=edge(body,d,true)
     assert.ok(rim>palate&&rim<palate+.011,'Unexpected bite line at LOD '+tier)
     assert.ok(rim>edge(tongue,d),'Exposed tongue with a closed bill')
   }
   jaw.rotation.x=-.62;obj.updateMatrixWorld(true)
   const gap=edge(body,.181,true)-edge(lower,.181)
   assert.ok(gap>.009&&gap<.052)
 }
})

test('The hook is centred and both cheek tracts stay outside the orbits at every detail level',()=>{
 const head=new Group(),body=new Mesh(geo),actor={obj:body}
 head.userData.rest=new Vector3(0,.424,-.068)
 head.position.copy(head.userData.rest)
 body.add(head)
 const marks=cheekPlumes(head,geo)
 let previous=Infinity
 for(let tier=0;tier<=3;tier++){
   detailLevel(actor,tier)
   const {position:p}=body.geometry.attributes
   let tip=-1
   for(const i of body.geometry.index.array){
     if(p.getZ(i)<-.191&&p.getY(i)>.414&&(tip<0||p.getY(i)<p.getY(tip)))tip=i
   }
   assert.ok(tip>=0&&Math.abs(p.getX(tip))<.00023,'The hook is drifting to one side')
   const {position:q}=marks.geometry.attributes,ix=marks.geometry.index.array
   assert.ok(ix.length>0&&ix.length<previous)
   previous=ix.length
   let left=0,right=0
   for(let j=0;j<ix.length;j++){
     const a=ix[j],b=ix[j+(j%3===2?-2:1)],x=q.getX(a),y=q.getY(a),z=q.getZ(a)
     if(x<0)left++
     else right++
     assert.ok(Math.abs(x)>.019&&Math.abs(x)<.06,'Missing cheek attachment')
     assert.ok(Math.hypot(y+.424-.538,z-.068+.15875)>.0093,'A filament reaches the cornea')
     assert.ok(Math.hypot(x-q.getX(b),y-q.getY(b),z-q.getZ(b))<.0106,'A barb crosses the cheek')
   }
   assert.ok(left&&right)
 }
})

test('The short shoulder and back coverts have one permanent joint binding per vane',()=>{
 const out={xyz:[],normal:[],colors:[],coords:[],layout:[],tri:[],bone:[],mass:[]}
 mantle(geo,out)
 assert.ok(out.layout.length>300)
 let start=0
 for(const n of out.layout){
   assert.equal(n,12)
   // Near the thigh two adjacent radial samples can touch opposite
   // sides of the crease. The vane must keep its own width there.
   for(let k=3;k<=6;k+=3){
     const a=3*(start+k),b=a+6
     const width=Math.hypot(out.xyz[a]-out.xyz[b],out.xyz[a+1]-out.xyz[b+1],out.xyz[a+2]-out.xyz[b+2])
     assert.ok(width<(out.xyz[start*3+4]<.17?.034:.044),'Vane stretched across a crease')
   }
   for(let i=start;i<start+n;i++){
     let sum=0
     for(let j=0;j<4;j++){
       const k=4*i+j
       assert.equal(out.mass[k],out.mass[4*start+j])
       assert.equal(out.bone[k],out.bone[4*start+j])
       sum+=out.mass[k]
     }
     assert.ok(Math.abs(sum-1)<1e-5)
     const a=3*i,b=3*start
     const len=Math.hypot(out.xyz[a]-out.xyz[b],out.xyz[a+1]-out.xyz[b+1],out.xyz[a+2]-out.xyz[b+2])
     assert.ok(len<.096,'Body covert accidentally spans the moving wing')
   }
   start+=n
 }
 assert.equal(start*3,out.xyz.length)
 assert.ok(out.tri.every(i=>i>=0&&i<start))
 // A distant breast still shows whole feathers, including both sides
 // of each wide middle row. Keeping only the tips creates thin wires.
 const cover=new Mesh(),g=cover.geometry
 g.setAttribute('position',new BufferAttribute(new Float32Array(out.xyz),3))
 g.setAttribute('normal',new BufferAttribute(new Float32Array(out.normal),3))
 g.setIndex(out.tri)
 follicles(g,.614,out.layout)
 detailLevel({obj:cover},2)
 const indices=cover.geometry.index.array
 assert.ok(indices.length>0&&indices.length<g.index.count)
 const retained=new Set(indices)
 for(const i of retained){
   const base=i-i%12
   assert.ok(retained.has(base+6)&&retained.has(base+8))
 }
})

test('The nape bridges skull and mantle in a glide and compresses locally for a turn',()=>{
 const trunk=new Group(),head=new Group(),rest=new Vector3(0,.424,-.068)
 head.position.copy(rest)
 const frames=neckPath(trunk,head)
 head.scale.setScalar(1.063)
 // A fully extended glide and a deep preening turn, sampled from the
 // actor. Transform the actual scan, including its welded UV seams.
 head.position.set(0,.432709,-.149438)
 head.quaternion.set(.290976,-.038765,-.004615,.955934).normalize()
 const position=head.position.clone(),q=head.quaternion.clone()
 neckPose(frames,head,.614,0,{streamline:1,attitude:0,tilt:-.868},true)
 const {position:p,skinIndex,skinWeight,normal}=geo.attributes
 const bones=[trunk,head,null,null,null,null,null,null,...frames]
 const v=new Vector3(),u=new Vector3(),n=new Vector3()
 const bins=Array(8).fill(-Infinity)
 const ca=Math.cos(.868),sa=Math.sin(.868)
 let bad=0,all=0
 for(let i=0;i<p.count;i++){
   const h=p.getY(i),z=p.getZ(i),x=p.getX(i)
   if(h>.567&&z>-.161&&z<-.06){
     const dot=n.set(x+.004,.345*(h-.48),.49*(z+.131)).normalize().dot(u.fromBufferAttribute(normal,i))
     bad+=Number(dot<.02);all++
   }
   if(h<.356||Math.abs(x)>.075)continue
   v.set(0,0,0)
   for(let j=0;j<4;j++){
    const bone=bones[skinIndex.getComponent(i,j)]
    u.fromBufferAttribute(p,i)
    if(bone&&bone!==trunk)u.sub(rest).multiply(bone.scale).applyQuaternion(bone.quaternion).add(bone.position)
    v.addScaledVector(u,skinWeight.getComponent(i,j))
   }
   const y=ca*v.y+sa*v.z,d=ca*v.z-sa*v.y
   const bin=Math.floor((d+.555)/.042)
   if(bin>=0&&bin<bins.length)bins[bin]=Math.max(bins[bin],Math.round(y*1000))
 }
 assert.ok(all>700&&bad<.007*all,'Inverted crown normals reintroduce dark speckles')
 assert.ok(Math.max(...bins)-Math.min(...bins)<30,'Sunken nape in a glide')
 assert.ok(head.position.equals(position)&&head.quaternion.equals(q))
 head.position.set(-.001061,.425982,-.050488)
 head.quaternion.set(-.049229,-.741873,-.407091,.530545).normalize()
 neckPose(frames,head,.614,0,{preen:1},true)
 const middle=frames[2].scale.z
 assert.ok(middle>.68&&middle<.88&&middle<frames[0].scale.z&&middle<frames[4].scale.z)
 const before=frames[2].quaternion.clone()
 neckPose(frames,head,.614,0,{preen:1},true)
 assert.ok(before.equals(frames[2].quaternion),'Layering the same turn must not accumulate roll')
 neckPose(frames,head)
 assert.ok(frames.every(b=>b.scale.z>=1),'Released collar should recover its rest thickness')
})
