const test=require('node:test')
const assert=require('node:assert/strict')
const built=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {TextureLoader,Texture,Group,Vector3,SkinnedMesh} from 'three'
 export {wingRoom} from '../src/wingRoom'
 export {sails,airfoil} from '../src/wings'
 export {follow,marker} from '../src/wingFold'
 export {detailLevel} from '../src/birdLod'
 export {profiles} from '../src/profiles'
 export {headBrace} from '../src/thrust'
 export {transfer,attitudes} from '../src/airPose'
 export {chestRig,chestPose} from '../src/breast'
 export {neckPath,neckPose} from '../src/neck'
`},platform:'node',bundle:true,write:false})
const m={}
Function('module','exports',built.outputFiles[0].text)(m,{})
const {TextureLoader,Texture,Group,Vector3,profiles,sails,detailLevel}=m.exports
// Only substitute the DOM image request. Skinning, pose evaluation,
// geometry sharing, LOD and bone transforms all run in Three.
TextureLoader.prototype.load=()=>new Texture()
function rig(b,k){
 const obj=new Group()
 const span=b?profiles[b].wingScale*1.12:1
 const w=sails(obj,b,k,span,1)
 const p={species:b,restTilt:0}
 function set(open,phase=0,air=0,glide=0){
  w.update(phase,open,air,0,0,0,glide,.311,.006,0,p)
  obj.updateMatrixWorld(true)
 }
 return {obj,w,set,p}
}
function tips(surface){
 const g=surface.geometry,pp=g.attributes.pennon,points=[]
 for(let i=0;i<pp.count;i++){
   const j=pp.getW(i)
   if(j<0||j>21||pp.getZ(i)<.9999||Math.abs(pp.getY(i))>.0001)continue
   points[j]=surface.getVertexPosition(i,new Vector3()).applyMatrix4(surface.matrixWorld)
 }
 return points
}

test('A half-open bay still leaves enough of the long hand supporting the bird',()=>{
 for(let b=0;b<5;b++){
   const {w,set,p}=rig(b,1)
   let full=0
   function span(available){
     const surface=w.surface
     const g=surface.geometry,pp=g.attributes.pennon,chosen=[]
     const v=new Vector3()
     for(let i=0;i<pp.count;i++)if(pp.getW(i)>=0&&pp.getW(i)<10&&pp.getZ(i)>.99)chosen.push(i)
     const open=m.exports.wingRoom(p,available,b,1,1)
     let width=0
     for(let i=0;i<25;i++){
       set(open,i/25*Math.PI*2,1,0)
       for(let j of chosen)width=Math.max(width,surface.getVertexPosition(j,v).applyMatrix4(surface.matrixWorld).x)
     }
     return width
   }
   full=span(1)
   const passage=span(.69)/full,tight=span(.38)/full
   // Angle-to-reach mapping changes with the fold topology. The
   // centre of the breast is the reference for each half-span.
   assert.ok(passage>.58&&passage<.707&&tight<.41,`species ${b}, reach ${passage}/${tight}`)
 }
})

test('Both hands carry the same 22 vanes from a perch into flight and back without a visibility handoff',()=>{
 for(let b=0;b<5;b++)for(const k of [-1,1]){
  const {obj,w,set}=rig(b,k)
  const {geometry,skeleton}=w.surface
  for(const u of [0,.001,.038,.061,.064,.067,.11,.24,.45,.67,1,.6,.35,.069,.061,0]){
   set(u)
   assert.ok(w.pivot.visible&&w.surface.visible,'Lost the flying wing on the flank, species '+b+', span '+u)
   assert.equal(w.surface.skeleton,skeleton)
   assert.equal(w.surface.geometry,geometry)
   const visible=[]
   obj.traverseVisible(o=>{if(o.isSkinnedMesh)visible.push(o)})
   assert.equal(visible.length,1)
   const pts=tips(w.surface)
   assert.equal(pts.length,22)
   if(u===0){
    // Within a folded breast width. The long quills point down the
    // flank, outside the body, not into the chest or the opposite fan.
    for(const v of pts){
     assert.ok(k*v.x>.001&&k*v.x<.222,'Wrong side of ribs '+v.toArray())
     assert.ok(v.z>.024,'Shaft points forward '+v.toArray())
    }
    assert.ok(pts[2].z>.177)
   }
  }
  w.dispose()
 }
})

test('Moving quill roots remain embedded in the upper surface throughout the wrist roll',()=>{
 for(let b=0;b<5;b++){
   const {w,set,p}=rig(b,1)
   const {data,bed}=w.rig
   const frame=new Group(),norm=new Vector3()
   const anchors=data.map(q=>m.exports.marker(q.root))
   for(let j=0;j<=32;j++){
     set(j/32)
     const wrap=p.stroke.wrap
     if(wrap<.1||wrap>.82)continue
     data.forEach((q,i)=>{
       m.exports.follow(frame,anchors[i],bed)
       norm.set(0,1,0).applyQuaternion(frame.quaternion)
       const gap=q.base.position.clone().sub(frame.position).dot(norm)
       assert.ok(gap<.012,'Emerging calamus '+[b,i,gap,wrap])
     })
   }
   w.dispose()
 }
})

test('Closing the wrist never teleports a remex or breaks bilateral symmetry',()=>{
 for(let b=0;b<5;b++){
  const left=rig(b,-1),right=rig(b,1)
  let prev
  for(let n=0;n<=120;n++){
   const open=1-n/120
   left.set(open);right.set(open)
   const a=tips(left.w.surface),d=tips(right.w.surface)
   for(let i=0;i<22;i++){
    const v=a[i]
    assert.ok(Math.hypot(v.x+d[i].x,v.y-d[i].y,v.z-d[i].z)<.00001)
    if(prev)assert.ok(v.distanceTo(prev[i])<.044,
      'Jump on '+[b,i,n,v.distanceTo(prev[i])].join(' '))
   }
   prev=a
  }
  left.w.dispose();right.w.dispose()
 }
})

test('The head reaches forward and the nape fills in behind it at speed, then rises again when flaring',()=>{
 const {headBrace,neckPath,neckPose}=m.exports
 for(let b=0;b<=4;b++){
   const mount=new Group(),head=new Group(),profile=profiles[b],h=profile?.foot||.614
   head.position.set(0,h*(b?-.24:.69),h*(b?.36:-.11))
   const neck=neckPath(mount,head),neutral=head.position.clone()
   const tilt=-[.868,1.069,1.096,1.054,1.086][b]
   const axis=new Vector3(1,0,0)
   const r={bodyPitch:0,bodyShift:0,bodyLead:0}
   const pose={air:1,tilt,flare:0,m:{wings:[{speed:1},{speed:1}]},r}
   const bird={b,profile,pose,head}
   headBrace(bird)
   const offset=head.position.clone().sub(neutral).applyAxisAngle(axis,tilt).divideScalar(h)
   assert.ok(offset.y<-.048&&offset.y>-.196,'High crown on a fast pass '+b+' '+offset.y)
   assert.ok(offset.z<-.008,'Drawn-back chin '+b)
   neckPose(neck,head,h,0,pose)
   const mid=neck[2].position.clone().sub(neutral).applyAxisAngle(axis,tilt).divideScalar(h)
   assert.ok(mid.y>offset.y*.5+.019,'Sawtooth crease at the neck '+b)
   pose.flare=1
   head.position.copy(neutral)
   headBrace(bird)
   assert.ok(head.position.distanceTo(neutral)<1e-6,'No head clearance for landing')
 }
})

test('The front edge of a folded hand tucks into the flank instead of sticking out over the breast',()=>{
 for(let b=0;b<5;b++){
  const {w,set}=rig(b,1)
  set(0)
  const g=w.surface.geometry,mask=g.attributes.pennon
  const p=new Vector3(),a=[.633,.84,.93,.854,.801][b]
  let forward=1,maxX=0
  for(let i=0;i<mask.count;i++){
   if(mask.getW(i)>27)continue
   w.surface.getVertexPosition(i,p).multiplyScalar(w.surface.scale.x)
   maxX=Math.max(maxX,p.x)
   const s=p.z*Math.cos(a)-p.y*Math.sin(a)
   const d=-p.y*Math.cos(a)-p.z*Math.sin(a)
   if(d>[.117,.12,.12,.137,.157][b])forward=Math.min(forward,s)
  }
  assert.ok(forward>[-.059,-.014,-.018,-.054,-.032][b],'Hand projects in front of crop '+[b,forward])
  assert.ok(maxX<[.169,.179,.19,.175,.158][b],'Flank too broad '+[b,maxX])
  w.dispose()
 }
})

test('The mantle shares a draw and anchors on the spine while the hand swings and rolls',()=>{
 for(let b=0;b<5;b++){
  const {w,obj,set,p}=rig(b,1)
  const {geometry:g}=w.surface,pattern=g.attributes.pennon
  const bases=[]
  for(let i=0;i<pattern.count;i++)if(pattern.getW(i)>=28&&pattern.getZ(i)===0)bases.push(i)
  assert.ok(bases.length>=500,'Missing the small scapulars on '+b)
  let prev
  for(let i=0;i<67;i++){
    const u=i/66
    set(Math.min(1,u*2),u*Math.PI*4,Math.min(1,u*2))
    const tr=new Vector3()
    let med=10,peak=-10
    for(const j of bases){
     w.surface.getVertexPosition(j,tr).applyMatrix4(w.surface.matrixWorld)
     peak=Math.max(peak,tr.x);med=Math.min(med,Math.abs(tr.x))
    }
    assert.ok(peak>.048&&peak<.423&&med<.031,[b,i,peak,med].join(' '))
    if(i>0)assert.ok(Math.abs(peak-prev)<.097,'Scapular lift discontinuity')
    prev=peak
  }
  w.dispose()
 }
})

test('The pectoral contour streamlines with speed without narrowing the hinge spacing',()=>{
 const {chestRig,chestPose}=m.exports
 const sample=(b,trim)=>{
  const profile=profiles[b],h=profile?.foot||.614
  const p={m:{wings:[{open:1},{open:1}].map(w=>({...w,press:0,recover:0,socketY:0,socketZ:0,puff:0,brush:0})),puff:0,nap:0},
    load:{weight:0},r:{flow:{hold:0,rudder:0},windup:0},air:1,bank:0,call:0,tilt:-.89,attitude:0,streamline:trim}
  const a={b,profile,pose:p,walking:0}
  const joints=chestRig(a,new Group())
  chestPose(a,0,.01)
  return joints.map(j=>j.position.clone().applyAxisAngle(new Vector3(1,0,0),p.tilt).divideScalar(h))
 }
 for(let b=0;b<5;b++){
  const free=sample(b,0),trim=sample(b,1)
  for(let i=0;i<2;i++){
   const lift=trim[i].y-free[i].y
   assert.ok(lift>.021&&lift<.056,'The keel hangs low in a fast pass '+b+' '+lift)
   assert.ok(trim[i+2].distanceTo(free[i+2])<.001)
  }
 }
})

test('The web, ridge and both edges of a primary taper together to a fine apex',()=>{
 for(let b=0;b<5;b++){
  const {w,set}=rig(b,1)
  const {pennon}=w.surface.geometry.attributes,ends=Array.from({length:22},()=>[])
  for(let i=0;i<pennon.count;i++){
   const j=pennon.getW(i)
   if(j>=0&&j<22&&pennon.getZ(i)>.999)ends[j].push(i)
  }
  for(const u of [0,.49,1]){
   set(u)
   for(const [j,row] of ends.entries()){
    const points=row.map(i=>w.surface.getVertexPosition(i,new Vector3()))
    const chord=points[0].distanceTo(points.at(-1))
    assert.ok(chord<.0018,'Flat cutoff at tip '+[b,j,u,chord])
    const dx=Math.abs(points[6].clone().sub(points[0]).cross(points.at(-1).clone().sub(points[0])).length())
    assert.ok(dx<.000002,'Folded feather apex')
   }
  }
  w.dispose()
 }
})

test('Post-contact span falls through the entire gather, with the wrist leading the tips',()=>{
 const {transfer,attitudes}=m.exports,dt=1/120
 for(let b=0;b<5;b++){
   const {w,set,p}=rig(b,1)
   const a={b,open:1,inAir:true,landingAge:0},body={wings:[p]}
   p.settle=1
   const reach=[],height=[],elbows=[],angles=[]
   for(let i=0;i<=68;i++){
     a.landingAge=i*dt
     const r=transfer(a,{impact:.6,perch:true,pressure:1,phase:0},false,0,dt)
     a.inAir=false
     attitudes(body,r)
     p.settle=r.contact
     const u=a.open=a.open+(r.stowing-a.open)*(1-Math.exp(-49*dt))
     set(u)
     const tip=tips(w.surface)[2]
     const wrist=w.rig.arm[2].getWorldPosition(new Vector3())
     reach.push(tip.x)
     height.push(tip.y)
     elbows.push(wrist.x)
     angles.push(p.stroke.armYaw)
   }
   const progress=(a,x)=>a.findIndex(v=>v<=a.at(-1)+(Math.max(...a)-a.at(-1))*(1-x))
   const t=progress(reach,.5),wrist=progress(elbows,.5)
   const duration=progress(reach,.9)-progress(reach,.1)
   assert.ok(duration>=18,'The hand waited and snapped shut '+[b,duration])
   assert.ok(wrist<=t,'End of shaft passed the wrist '+[b,wrist,t])
   assert.ok(angles[t]>.67,'Arm not tucked '+[b,t,angles[t]])
   let rate=0
   for(let i=3;i<reach.length;i++)rate=Math.max(rate,Math.abs(reach[i]-reach[i-1]))
   assert.ok(rate<.089*Math.max(...reach),'Excessive span change in one frame '+[b,rate])
   w.dispose()
 }
})

test('The alula stays on the hand, facing along the first primary instead of dangling below it',()=>{
 for(let b=0;b<5;b++)for(const k of [-1,1]){
  const {w,set}=rig(b,k)
  const {pennon}=w.surface.geometry.attributes
  const indices=[]
  for(let i=0;i<pennon.count;i++)if(pennon.getW(i)===25)indices.push(i)
  for(let i=0;i<=24;i++){
   set(i/24)
   const spot=j=>w.surface.getVertexPosition(indices[j],new Vector3())
   const root=spot(3).lerp(spot(4),.5)
   const distal=spot(123).lerp(spot(124),.5)
   const primary=w.rig.data[0]
   const shaft=primary.tip.position.clone().sub(primary.base.position).normalize()
   const f=distal.clone().sub(root).normalize().dot(shaft)
   assert.ok(f>.843,'Thumb crosses flight feathers '+[b,k,i,f])
   const o=distal.sub(primary.base.position)
   const distance=o.addScaledVector(shaft,-o.dot(shaft)).length()
   assert.ok(distance<.112,'Thumb leaves the wrist '+[b,k,i,distance])
  }
  w.dispose()
 }
})

test('The low outer web clears the floor as the carpus rolls home after a banked landing',()=>{
 for(let b=0;b<5;b++)for(const k of [-1,1]){
  const {w,obj,p}=rig(b,k)
  const pose={...p,flow:{dt:1/120},touch:1,settle:.67,floorGap:0,sweep:.081,plane:1,near:1}
  for(let i=0;i<41;i++){
   const open=1-i/40
   w.update(1.46,open,.41,.214,-k*.303,0,.7,.251,.004,.698,pose)
   obj.updateMatrixWorld(true)
   for(const tip of tips(w.surface)){
     assert.ok(tip.y>=.001,'Wingtip under floor '+[b,k,i,tip.y])
   }
  }
  w.dispose()
 }
})

test('The visible ends of the median and greater coverts clear the patagium before adding lift',()=>{
 const {airfoil}=m.exports
 for(let b=0;b<5;b++){
   const {geo,quills}=airfoil(1,b)
   const {position:p,pennon:a}=geo.attributes
   let visible=0,samples=0
   for(const q of quills.coat){
     // The outboard set can project past the tip. Compare the
     // secondaries above the supporting tissue, near the rachis.
     if(q.x<.08||q.x>.83)continue
     for(let i=q.first;i<q.first+q.count;i++){
       if(Math.abs(a.getY(i))>.22||a.getZ(i)<.57)continue
       const gap=p.getY(i)-quills.dorsal(p.getX(i),p.getZ(i))
       if(gap>.001&&gap<.029)visible++
       samples++
     }
   }
   assert.ok(visible/samples>.93,'Coverts in the forearm on '+[b,visible,samples].join(' '))
 }
})
test('Primary tips taper gradually with a narrow leading vane and a wider trailing web',()=>{
 for(let b=0;b<5;b++){
   const {geo}=m.exports.airfoil(1,b)
   const {pennon:a,position:p}=geo.attributes
   const pts=Array.from({length:6},()=>[])
   for(let i=0;i<a.count;i++){
     const n=a.getW(i)
     if(n>=0&&n<6&&Math.abs(a.getZ(i)-27/28)<1e-4&&[0,-1,1].includes(a.getY(i)))pts[n].push(new Vector3().fromBufferAttribute(p,i))
   }
   for(const [inner,axis,outer] of pts){
     const web=inner.distanceTo(axis),lip=outer.distanceTo(axis)
     assert.ok(web>lip*1.05&&lip>.0058,'Narrow tip or reversed asymmetry on '+[b,web,lip].join(' '))
   }
 }
})

// Measure in the moving palm plane. A screen-space gap would vanish
// as soon as the bird banked or the camera moved behind it.
function openings(w,depth=false){
 const wing=w.surface,field=wing.geometry.attributes.pennon
 let first=0
 while(field.getW(first)<0)first++
 const at=(i,t,d=6)=>wing.getVertexPosition(first+i*377+t*13+d,new Vector3())
 const gaps=[]
 for(let i=0;i<7;i++){
   const axis=at(i,28).sub(at(i,7)).add(at(i+1,28)).sub(at(i+1,7)).normalize()
   const up=new Vector3(0,1,0).applyQuaternion(w.rig.data[i].tip.quaternion)
   const across=axis.clone().cross(up).normalize()
   if(depth)across.cross(axis).normalize()
   const origin=at(i,0).lerp(at(i+1,0),.5)
   const shorter=Math.min(at(i,28).sub(origin).dot(axis),at(i+1,28).sub(origin).dot(axis))
   const cut=(j,d,t)=>{
     const x=t*shorter
     let lo=at(j,0,d).sub(origin)
     for(let r=1;r<=28;r++){
       const hi=at(j,r,d).sub(origin)
       if(hi.dot(axis)>x){
         return lo.lerp(hi,(x-lo.dot(axis))/(hi.dot(axis)-lo.dot(axis))).dot(across)
       }
       lo=hi
     }
     return lo.dot(across)
   }
   gaps.push((depth?[.59,.70,.78]:[.62,.83,.92]).map(t=>cut(i+1,12,t)-cut(i,0,t)))
 }
 return gaps
}
test('Only the five outermost digits split into long slots under high lift, then close for the dive',()=>{
 const {w,set,p}=rig(0,1)
 p.speed=1.08
 p.flow={active:1,pressure:1,inertia:0,omega:60,speed:1,dt:1/120,g:2.4,angle:.26,power:0,hold:0,slip:0}
 for(let i=0;i<53;i++)set(1,.15,1,1)
 const lift=openings(w)
 for(const [i,[base,mid,tip]] of lift.entries()){
    assert.ok(base<0,'Unsealed base '+[i,base])
    if(i<4)assert.ok(mid>.001&&tip<.054,'Finger separation '+[i,mid,tip])
    else assert.ok(tip<.004,'Palm should stay closed '+[i,tip])
 }
 Object.assign(p.flow,{g:1,angle:0,dive:1})
 for(let i=0;i<53;i++)set(1,.15,1,1)
 const dive=openings(w)
 for(const [i,[base,mid,tip]] of dive.entries()){
   assert.ok(base<0&&mid<0,'Gaps in a dive '+[i,mid])
   if(i<4)assert.ok(tip<lift[i][2]-.01,'No tip deflection '+i)
 }
 w.dispose()
})

test('The three thumb feathers grow from narrow quills, with no rectangular cut edge when the wrist rolls',()=>{
 const {geo}=m.exports.airfoil(1,0)
 const {position:p,pennon:a}=geo.attributes
 for(const rank of [25,26,27]){
   const j=Array.from({length:p.count},(_,i)=>i).find(i=>a.getW(i)===rank)
   const width=row=>new Vector3().fromBufferAttribute(p,j+row*8).distanceTo(new Vector3().fromBufferAttribute(p,j+row*8+7))
   assert.ok(width(0)<width(6)*.118)
   assert.ok(width(1)<width(6)*.386)
   assert.ok(width(4)>width(6)*.86)
   assert.ok(width(15)<width(6)*.05)
 }
})

test('The closed thumb tucks behind the side of the carpus on all five feathered rigs',()=>{
 for(let b=0;b<5;b++){
   const {w,set}=rig(b,1)
   set(0)
   const {pennon:a}=w.surface.geometry.attributes
   const tip=new Vector3()
   const radius=[.139,.151,.160,.148,.127][b]
   let outer=-Infinity
   for(let j=0;j<a.count;j++){
     if(a.getW(j)<25||a.getW(j)>=28)continue
     w.surface.getVertexPosition(j,tip)
     outer=Math.max(outer,tip.x*w.surface.scale.x)
   }
   assert.ok(outer<radius-.002,'Thumb sticks through the greater coverts on '+[b,outer,radius])
   w.dispose()
 }
})

test('The loaded gliding wrist stays nearly level with the shoulder rather than arching over the nape',()=>{
 for(let b=0;b<5;b++){
   const {w,set,p}=rig(b,1)
   p.speed=1.04;p.flow={dt:1/120,active:1,power:0,hold:0,pressure:1,inertia:0,angle:-.081,g:1,slip:0}
   for(let j=0;j<20;j++)set(1,0,1,1)
   const {arm}=w.rig,shoulder=arm[0].position,elbow=arm[1].position,hand=arm[2].position
   const high=Math.max(elbow.y,hand.y)-shoulder.y
   assert.ok(high<.028&&high>-.012,'High elbow at cruise '+[b,high])
   set(1,1.12,1,0)
   assert.ok(arm[2].position.y-arm[0].position.y>.213,'Loss of stroke amplitude')
   w.dispose()
 }
})

test('The pressure stroke closes the overlap in depth; the feathers can rotate apart on recovery',()=>{
 let failures=[]
 for(let b=0;b<5;b++)for(const k of [-1,1]){
   const {w,set,p}=rig(b,k)
   p.speed=.62;p.brake=.92
   p.flow={active:1,pressure:.62,inertia:0,omega:66,speed:1,dt:1/120,g:1.75,angle:.28,power:.91,hold:1,slip:0}
   const levels=[[],[],[]],free=[]
   for(let n=0;n<64;n++){
     const phase=n%32/32
     set(1,phase*Math.PI*2,1,0)
     if(n<32||phase<.33)continue
     const z=openings(w,true)
     for(const row of z){
       if(phase<=.60)for(const [i,d]of row.entries())levels[i].push(d)
       if(phase>.74&&phase<.964)free.push(row[1])
     }
   }
   const mean=a=>a.reduce((s,n)=>s+Math.abs(n),0)/a.length
   const gap=mean(levels[1]),peak=Math.max(...levels[1].map(Math.abs)),loose=mean(free)
   if(!(gap<.0057&&peak<.015&&loose>gap*1.14))failures.push([b,k,...[gap,peak,loose].map(n=>Math.round(n*10000))])
   w.dispose()
 }
 assert.deepEqual(failures,[],'Species, side, mean and peak split, return stroke (1e-4 span units): '+JSON.stringify(failures))
})

test('The packed hand opens as a fan without individual shafts flashing their ventral surfaces',()=>{
 const bad=[]
 const up=new Vector3(0,1,0)
 for(let b=0;b<5;b++)for(const k of [-1,1]){
   const {w,set,p}=rig(b,k)
   p.speed=.14
   p.flow={active:0,pressure:0,inertia:0,dt:1/120,g:1,angle:0,power:0,slip:0}
   const previous=[]
   let peak=0,pair=0
   for(let j=0;j<=40;j++){
     const x=Math.min(j,40-j)/40
     p.windup=.226*x
     set(x,5.1+x*1.697,0,0)
     for(let i=0;i<13;i++){
       const q=w.rig.data[i]
       const n=up.clone().applyQuaternion(q.tip.quaternion)
       if(previous[i])peak=Math.max(peak,n.angleTo(previous[i]))
       if(i)pair=Math.max(pair,n.angleTo(previous[i-1]))
       previous[i]=n
     }
   }
   if(peak>.126||pair>.341)bad.push([b,k,...[peak,pair].map(x=>+(x*180/Math.PI).toFixed(2))])
   w.dispose()
 }
 assert.deepEqual(bad,[],'Species, side, largest turn per step and separation between neighbours (degrees)')
})

test('The macaw extends its nape along the flight path in a shallow descending glide',()=>{
 const {headBrace}=m.exports
 const at=(tilt,flare=0)=>{
   const head=new Group(),h=.614,axis=new Vector3(1,0,0)
   head.position.set(0,h*.69,-h*.11)
   const start=head.position.clone()
   const r={bodyPitch:0,bodyShift:0,bodyLead:0}
   const pose={air:1,tilt,flare,attitude:-.066,m:{wings:[{speed:1},{speed:1}]},r}
   headBrace({b:0,head,pose})
   return head.position.sub(start).applyAxisAngle(axis,tilt).divideScalar(h)
 }
 const flat=at(-.862),shallow=at(-.939)
 assert.ok(shallow.y-flat.y>.01&&shallow.y-flat.y<.024,'The crown dipped with the shoulders')
 assert.ok(shallow.z<-.048&&Math.abs(shallow.z-flat.z)<.003,'Shortened glide reach')
 assert.ok(at(-.938,1).length()<1e-6,'Airspeed extension remained on touchdown')
 assert.ok(Math.abs(at(-1.35).y-flat.y)<.003,'A vertical dive uses its own attitude')
})

test('The vanes overlapping the spine stay with the central tract as the shoulder lifts',()=>{
 for(let b=0;b<5;b++)for(const k of [-1,1]){
  const {geo}=m.exports.airfoil(k,b)
  const {pennon:a,position:p,skinWeight:s}=geo.attributes
  let crossed=0
  for(let i=0;i<a.count;i++){
   if(a.getW(i)<28||p.getX(i)*k>=-.0001)continue
   crossed++
   // The two spine anchors along the length of the body carry the
   // overhanging web. The lateral guides must not turn it back on itself.
   assert.ok(s.getY(i)+s.getW(i)<.00001,'Medial web mirrored back towards the wing '+[b,k,i])
  }
  assert.ok(crossed>6)
 }
})

test('The alular quills start inside the wrist and the vanes emerge on the dorsal side',()=>{
 const {marker,follow}=m.exports
 for(let b=0;b<5;b++)for(const k of [-1,1]){
  const {w,set}=rig(b,k)
  const {geo,quills}=m.exports.airfoil(k,b)
  const {pennon:a,position:p}=geo.attributes,spots=[]
  const v=()=>new Vector3(),tip=v(),n=v(),root={position:v(),quaternion:w.rig.arm[0].quaternion.clone()}
  for(let i=0;i<a.count;i++){
   if(a.getW(i)<25||a.getW(i)>=28||Math.abs(a.getY(i))>.82)continue
   const x=p.getX(i),z=p.getZ(i),h=quills.dorsal(k*x,z)
   const t=a.getZ(i)
   if(t===0)assert.ok(h-p.getY(i)<.022,'Thumb root punched through wrist '+[b,k,i,h-p.getY(i)])
   if(t>=.258)spots.push({i,m:marker(new Vector3(x,h,z))})
  }
  for(const phase of [.2,1.8,3.8,5.1]){
   set(1,phase,1,.98)
   for(const {i,m} of spots){
    follow(root,m,w.rig.bed)
    n.set(0,1,0).applyQuaternion(root.quaternion)
    const gap=w.surface.getVertexPosition(i,tip).sub(root.position).dot(n)
    assert.ok(gap>-.0036&&gap<.029,'Thumb cuts under or lifts clear of extended hand '+[b,k,i,phase,gap])
   }
  }
  w.dispose()
 }
})

test('Folded macaw primaries rest along the flank without crossing below the breast or over the thighs',()=>{
 const sa=Math.sin(.633),ca=Math.cos(.633)
 for(const k of [-1,1]){
  const {w,set}=rig(0,k)
  set(0)
  const {pennon:a}=w.surface.geometry.attributes,p=new Vector3()
  let wrist=-1,primary=-1,chest=-1
  for(let i=0;i<a.count;i++){
   const j=a.getW(i)
   if(j>=28)continue
   w.surface.getVertexPosition(i,p)
   const s=p.z*ca-p.y*sa,d=-p.z*sa-p.y*ca
   if(s<-.13||s>.206||k*p.x>.097)continue
   chest=Math.max(chest,d)
   if(j>=0&&j<9)primary=Math.max(primary,d)
   if(j<0)wrist=Math.max(wrist,d)
  }
  assert.ok(primary>.04&&primary<.12,'Flight feathers under the keel '+[k,primary])
  assert.ok(wrist<.13&&chest<.156,'Folded wrist over the thigh '+[k,wrist,chest])
  w.dispose()
 }
})

test('The leading edge sweeps into the breast, with no rectangular end in front of the shoulder',()=>{
 for(let b=0;b<5;b++)for(const k of [-1,1]){
  const {w,set,p}=rig(b,k)
  set(1,1,1,1)
  const {position:x,pennon:a}=w.surface.geometry.attributes
  let root=1
  for(let i=0;i<a.count;i++){
   if(a.getW(i)<0&&Math.abs(x.getX(i))<.041)root=Math.min(root,x.getZ(i))
  }
  assert.ok(root>-.042&&root<0,'The medial leading edge should end inside the crop '+[b,root])
  const socketZ=w.pivot.position.z-.614*p.socketZ
  assert.ok(socketZ>-.063,'The wrist projects in front of the sternum '+[b,socketZ])
  w.dispose()
 }
})

test('Short marginal coverts curl around the leading edge and stay in the shared skin',()=>{
 for(let b=0;b<5;b++)for(const k of [-1,1]){
   const {geo}=m.exports.airfoil(k,b)
   const {position:p,pennon:a,skinWeight:s}=geo.attributes
   let roots=0,tip=0,fold=0
   for(let i=0;i<a.count;i++){
     if(a.getW(i)<22.05||a.getW(i)>22.07)continue
     const v=a.getZ(i)
     if(Math.abs(a.getY(i))>.001)continue
     if(v===0)roots++
     if(v===1)tip++
     if(v>.2&&v<.35&&p.getZ(i)<p.getZ(i-5)&&p.getZ(i)<p.getZ(i+5))fold++
     assert.ok(Math.abs(s.getX(i)+s.getY(i)+s.getZ(i)+s.getW(i)-1)<1e-5)
   }
   assert.ok(roots>=30&&tip===roots&&fold>.88*roots,'Missing marginal row '+[b,k,roots,tip,fold])
 }
})
