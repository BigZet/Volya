const test=require('node:test')
const assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,Group,MeshStandardMaterial,Color} from 'three'
 export {plumeState,plumeStep} from '../src/quillFlow'
 export {crownVanes} from '../src/crownVanes'
 export {profiles} from '../src/profiles'
 export {follicles,furrow} from '../src/featherMotion'
 export {Take} from '../src/poseTape'
`},platform:'node',bundle:true,write:false})
const m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,Group,MeshStandardMaterial,Color,
       plumeState,plumeStep,crownVanes,profiles,follicles,furrow,Take}=m.exports
const near=(x,y,n=1e-6)=>assert.ok(Math.abs(x-y)<n,x+' differs from '+y)
const channels=['wind','eddy','movement','crest','breast','mantle']

function actor(b=0){
 const a={b,phase:1.75,profile:profiles[b],root:new Group(),head:new Group(),trunk:new Group(),
  pose:{
   air:0,spread:0,preen:0,call:0,love:0,squash:0,
   weather:{across:0,back:0,rise:0,ripple:0,wet:0,ruffle:0},
   m:{shiver:0,puff:0,nap:0,helloWing:0,wings:[{},{}]},
   r:{pressure:0,push:0,turn:0,braking:0,windup:0,vy:0,flow:{}}
  }}
 a.windFeathers=plumeState(a)
 a.obj=a.root
 return a
}
function run(a,n,hz=60){
 for(let i=0;i<n;i++)plumeStep(a,(a.windFeathers.time||0)+1/hz,1/hz)
 return a.windFeathers
}
function mesh(){
 const pos=[],ns=[],bone=[],mass=[],g=new BufferGeometry()
 // Mixed 2-by-3 filaments and 3-by-4 broad contour feathers. The third
 // one is attached to the bare cheek and the last one to a folded joint.
 for(const [x,y,z,cols,id] of [[.072,.572,-.057,2,1],[.041,.319,-.132,3,17],
    [.047,.538,-.161,2,1],[.149,.321,.023,3,6]]){
  for(let i=0;i<cols+1;i++)for(let j=0;j<cols;j++){
   pos.push(x+.002*(j-.5*(cols-1)),y-.006*i,z-.0007*i)
   ns.push(0,0,-1);bone.push(id,0,0,0);mass.push(1,0,0,0)
  }
 }
 g.setAttribute('position',new Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new Float32BufferAttribute(ns,3))
 g.setAttribute('skinIndex',new Uint16BufferAttribute(bone,4))
 g.setAttribute('skinWeight',new Float32BufferAttribute(mass,4))
 follicles(g,.614,[6,12,6,12])
 return g
}
function rig(g){
 const a=actor()
 a.fringe={geometry:g,material:new MeshStandardMaterial()}
 a.model={material:new MeshStandardMaterial()}
 a.wings=[]
 furrow(a)
 return a
}

test('Packed contour frames stay constant along both webs, pin cheeks and protect joints',()=>{
 const g=mesh(),a=rig(g),{shaftBed,shaftAir,barbST}=g.attributes
 assert.equal(shaftBed.array.byteLength+shaftAir.array.byteLength,8*g.attributes.position.count)
 for(const [first,n] of [[0,6],[6,12],[18,6],[24,12]]){
  for(const name of ['shaftBase','shaftAxis','shaftAir','shaftBed']){
   const attr=g.attributes[name]
   for(let i=1;i<n;i++)for(let k=0;k<4;k++)near(attr.getComponent(first+i,k),attr.getComponent(first,k))
  }
  near(barbST.getY(first),0);near(barbST.getY(first+n-1),1)
  near(shaftAir.getZ(first),-1)
 }
 assert.ok(shaftBed.getX(0)>.92)
 assert.ok(shaftBed.getY(6)>.92)
 assert.ok(shaftBed.getW(0)>.98&&shaftBed.getW(18)<.12)
 near(shaftBed.getW(24),0)
 const original=shaftBed.array.slice(),other=rig(g)
 a.pose.weather.across=1
 run(a,90);run(other,70)
 assert.ok(a.windFeathers.eddy.value.x>.96)
 near(other.windFeathers.eddy.value.x,0)
 assert.deepEqual(shaftBed.array,original)
 for(const v of Object.values(g.attributes))assert.equal(v.version,0)
})

test('An inverted scan tuft over the poll lights from above and keeps its root',()=>{
 const g=mesh(),{normal,position}=g.attributes
 const uv=new Float32Array(position.count*2)
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 for(let i=0;i<6;i++){
  const row=Math.floor(i*.5)
  position.setXYZ(i,.031+.001*(i%2),.595-.002*row,-.146+.004*row)
  normal.setXYZ(i,.55,-.71,.44)
 }
 const fixed=position.array.slice()
 follicles(g,.614,[6,12,6,12])
 assert.deepEqual(position.array,fixed)
 for(let i=0;i<6;i++){
   assert.ok(normal.getY(i)>.75)
   near(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i)),1)
   assert.ok(g.attributes.shaftAir.getY(i)>.75)
 }
})

test('Cranial contours wrap the skull above the cheek with reproducible complete vanes',()=>{
 for(const profile of profiles.slice(1,5)){
  const [ez,ey,er]=profile.eye,a=profile.body[0][0],h=profile.body.at(-1)[0]-a
  const chart=(u,v)=>{
   const y=a+v*h,w=(ey-y)/(ey-a),size=profile.foot*.136*Math.sqrt(Math.max(0,1-w*w))
   const theta=u*Math.PI*2
   return {p:[size*Math.sin(theta),-y,ez-size*Math.cos(theta)],uv:[u,v],
    fb:[Math.cos(theta)>0?.25:.75,v],blend:1,c:new Color()}
  }
  const batches=[[],[]]
  for(const set of batches)crownVanes(profile,set,chart)
  assert.deepEqual(batches[0],batches[1])
  assert.ok(batches[0].length>270&&batches[0].length<704)
  for(const blade of batches[0]){
   assert.equal(blade.length,12)
   for(const pt of blade){
    assert.ok(pt.p.every(Number.isFinite))
    assert.ok(Math.hypot(pt.p[2]-ez,pt.p[1]+ey)>1.77*er)
   }
   assert.equal(new Set(blade.map(v=>v.fb[0]>.5)).size,1)
  }
 }
})

test('A gust and its decay agree at 30, 60 and 120 Hz without snapping on release',()=>{
 const samples=[]
 for(const hz of [30,60,120]){
  const a=actor(),q=a.pose.weather
  plumeStep(a,0,0)
  q.across=1
  const value=()=>run(a,hz/10,hz).eddy.value.x
  const u=[value(),value()]
  q.across=0
  u.push(value(),value(),value())
  samples.push(u)
  assert.ok(u[0]>.72&&u[0]<.99&&u[1]>1)
  assert.ok(u[2]>.01&&u[2]<.29&&Math.abs(u[3])<.07)
  near(value(),0,.002)
 }
 for(let i=0;i<5;i++)for(const frame of samples)near(frame[i],samples[0][i],1e-8)
})

test('Downstream feathers see a delayed front on both arrival and release',()=>{
 const a=actor();run(a,10)
 a.pose.weather.across=1
 const s=run(a,3)
 assert.ok(s.eddy.value.x>s.movement.value.x&&s.movement.value.x>0)
 run(a,90)
 near(s.eddy.value.x,s.movement.value.x)
 a.pose.weather.across=0
 run(a,3)
 assert.ok(s.eddy.value.x<s.movement.value.x)
})

test('Head and chest can face opposite air streams and stabilize through a torso turn',()=>{
 const a=actor(),s=a.windFeathers
 a.pose.weather.across=.724;run(a,5)
 a.head.rotation.y=Math.PI/2
 run(a,3)
 assert.ok(s.breast.value.z>.42)
 run(a,60)
 near(s.eddy.value.x,.724)
 near(s.crest.value.z,.724)
 near(s.crest.value.x,0)
 near(s.mantle.value.w,0)
 // A compensating neck movement keeps the skull still.
 for(let i=0;i<12;i++){
  a.trunk.rotation.y=(i+1)*.067
  a.head.rotation.y=Math.PI/2-a.trunk.rotation.y
  run(a,1)
  near(s.breast.value.z,0)
  near(s.crest.value.z,.724)
 }
 const q=a.head.quaternion
 q.set(-q.x,-q.y,-q.z,-q.w)
 run(a,1)
 near(s.breast.value.z,0)
})

test('Local shoulder recovery, contact and wet shaking stay independent',()=>{
 const a=actor(2)
 run(a,10)
 a.pose.m.wings[0]={open:.95,recover:.89,press:.08}
 const s=run(a,10)
 assert.ok(s.mantle.value.x>.1)
 near(s.mantle.value.y,0)
 a.pose.m.shiver=-.88;a.pose.weather.wet=.45
 a.pose.r.pressure=.95
 run(a,6)
 assert.ok(s.mantle.value.w>.12&&s.movement.value.w<-.55)
 near(s.wind.value.w,.45)
 a.pose.m.shiver=0;a.pose.r.pressure=0;a.pose.m.wings[0].open=0
 run(a,60)
 near(s.movement.value.w,0);near(s.mantle.value.w,0);near(s.mantle.value.x,0)
})

test('Playback interpolates and restores every contour field including the moving airstream',()=>{
 const a=actor(),pilot={id:'a',actor:a,shade:new Group()}
 const g={id:'a',t:0,flight:{flags:1,heading:0,drive:{},zone:1},players:new Map([['a',pilot]]),now(){return 123000+g.t*1000}}
 const tape=new Take()
 const collect=()=>channels.flatMap(k=>a.windFeathers[k].value.toArray())
 run(a,20);const first=collect()
 tape.record(g)
 a.pose.weather.across=.49;a.head.rotation.y=.648
 a.pose.m.wings[1]={open:1,press:.72,recover:.17}
 run(a,6);g.t=.1;tape.record(g)
 const live=collect(),track=tape.actors.get('a')
 track.apply(tape.locate(.05))
 collect().forEach((v,i)=>near(v,.5*(first[i]+live[i]),1e-5))
 track.restore()
 assert.deepEqual(collect(),live)
})

test('Packed segment offsets recover the rest span in both mesh layouts',()=>{
 const g=mesh(),{position,shaftJoint:j,shaftAir,barbST}=g.attributes
 for(const [first,cols] of [[0,2],[6,3]]){
  const center=(row,k)=>(position.getComponent(first+row*cols,k)+position.getComponent(first+(row+1)*cols-1,k))*.5
  const i=first+cols*cols
  assert.equal(shaftAir.getW(i)<0,cols===2)
  for(let k=0;k<3;k++){
   near(j.getComponent(i,k)*.614/8,center(1,k)-center(0,k),.000002)
   const v=k<2?barbST.getComponent(i,k+2):j.getW(i)
   near(v*.614/8,cols===3?center(2,k)-center(1,k):0,.000002)
  }
 }
})

test('The orbital and gape mask removes whole patches without reordering neighbouring rows',()=>{
 const p=profiles[4],[z,y]=p.eye
 const patch=(x,y,z)=>Array.from({length:12},()=>({p:[x,-y,z]}))
 const safe=patch(83,p.chin+83,p.center),cheek=patch(130,y,z+74)
 const old=patch(108,y-39,z);old[10].p=[126,-y+2,z]
 const mouth=patch(5,p.beakPivot[1]+13,p.beakPivot[0]-27)
 const detail=[safe,old,cheek,mouth]
 crownVanes(p,detail,()=>({p:[0,-y,z]}))
 assert.equal(detail.length,2)
 assert.equal(detail[0],safe)
 assert.equal(detail[1],cheek)
})

test('Wet feathers lag behind a sudden movement and settle without numerical drift after a stall',()=>{
 const dry=actor(1),wet=actor(1)
 for(const a of [dry,wet]){
  a.pose.weather.wet=+(a===wet)
  run(a,6)
  a.pose.m.shiver=.812
  run(a,1)
 }
 assert.ok(dry.windFeathers.movement.value.w>wet.windFeathers.movement.value.w)
 for(let b=0;b<5;b++){
  const a=actor(b),s=a.windFeathers
  let t=0
  for(let i=0;i<322;i++){
   const dt=[0,1/144,1/60,1/30,.027,.063,.382][i%7]
   const w=Math.sin(.36*i)
   a.head.rotation.set(w*.91,w*1.12,-.241*w)
   a.trunk.rotation.x=-w*.78
   a.pose.weather.across=1.124*w;a.pose.weather.back=-.851*w
   a.pose.weather.rise=.72*w;a.pose.weather.wet=.5+.5*w
   a.pose.m.shiver=w;a.pose.air=a.pose.spread=Math.abs(w)
   plumeStep(a,t+=dt,dt)
   for(const k of channels)assert.ok(s[k].value.toArray().every(Number.isFinite))
   assert.ok(s.eddy.value.length()<5&&s.crest.value.length()<5)
  }
  a.pose.weather.across=a.pose.weather.back=a.pose.weather.rise=a.pose.air=a.pose.spread=0
  a.pose.m.shiver=0
  plumeStep(a,t+.71,.71)
  near(s.eddy.value.length(),0);near(s.crest.value.length(),0)
 }
})
