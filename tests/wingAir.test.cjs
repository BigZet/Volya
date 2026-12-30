const test=require('node:test')
const assert=require('node:assert/strict')
const built=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:`
 export {TextureLoader,Texture,Group,Vector3} from 'three'
 export {sails} from '../src/wings'
 export {profiles} from '../src/profiles'
 export {eyeRig} from '../src/cockpit'
 export {remex} from '../src/flightSound'
`},platform:'node',bundle:true,write:false})
const m={}
Function('module','exports',built.outputFiles[0].text)(m,{})
const {TextureLoader,Texture,Group,Vector3,profiles,sails,remex}=m.exports
TextureLoader.prototype.load=()=>new Texture()
const range=a=>Math.max(...a)-Math.min(...a)
const delta=a=>a.slice(1).map((v,i)=>v-a[i])
const peak=a=>Math.max(...a.map(Math.abs))
function rig(b=0,k=1,actor){
 const obj=new Group()
 const w=sails(obj,b,k,b?profiles[b].wingScale*1.12:1,1,actor)
 const p={species:b,flow:{active:1,pressure:1,g:1,angle:0,omega:[59.7,73.4,81,66.2,62.3][b],speed:1,
           inertia:0,slip:0,power:0,hold:0,upflow:0,drift:0,headWind:0}}
 const tip=new Vector3()
 function frame(hz,t,{up=0,side=0,power=0,load=1,open=1,pressure=1}={}){
   const dt=hz?1/hz:0
   Object.assign(p.flow,{dt,pressure,upflow:up,drift:side,power,hold:power,g:load})
   p.stress=load
   w.update(power?t*20:0,open,1,0,0,0,1-power,.311,.006,0,p)
   obj.updateMatrixWorld(true)
   return w.rig.data.map(q=>{
     const end=q.finger||q.tip
     return tip.subVectors(q.end,q.pin||q.hinge).applyMatrix4(end.matrixWorld).y
   })
 }
 return {w,p,frame}
}

test('At a fixed glide angle airflow still travels along the web and the outer tips move independently',()=>{
 for(let b=0;b<5;b++){
  const {w,frame}=rig(b)
  const trace=[],covert=[]
  for(let i=0;i<237;i++){
   const tips=frame(120,i/120,{up:.183,side:-.217})
   if(i>36){trace.push(tips);covert.push(w.rig.coat[18].angle)}
  }
  const main=trace.map(k=>k[2]),outer=trace.map(k=>k[0]),inner=trace.map(k=>k[16])
  assert.ok(range(main)>.006,'Gliding hand froze '+[b,range(main)])
  assert.ok(range(main)<.058,'Unstable glide '+[b,range(main)])
  assert.ok(range(inner)<range(main)*.67,'Whole wing vibrates like one piece')
  assert.ok(range(trace.map((_,i)=>main[i]-outer[i]))>.0024,'One rigid card across the primaries')
  assert.ok(peak(delta(main))<.009,'Frame jitter')
  assert.ok(range(covert)>.004,'No response in the overlying coverts')
  w.dispose()
 }
})

test('Position along the hand and open slots redistribute the impulse across adjacent webs',()=>{
 const {w,frame}=rig()
 const first=w.rig.data[0],finger=w.rig.data[4],inner=w.rig.data[15]
 let open=0,closed=0
 for(let i=0;i<257;i++){
   const t=i/120
   frame(120,t,{power:1,load:1+.64*Math.sin(t*20-.87)})
   if(i<36)continue
   const c=finger.bridge
   assert.ok(Number.isFinite(c)&&c>=0,'Missing web coupling')
   assert.ok(Number.isFinite(inner.bridge)&&inner.bridge>=0)
   if(c>.38)closed++
   if(c<.21)open++
   assert.ok(first.omega!==finger.omega)
 }
 assert.ok(open>1&&closed>1,'Hand does not both open and interlock '+[open,closed])
 w.dispose()
})

test('Airborne remex sound follows the simulated bend, and both the sound and residual movement settle on stow',()=>{
 const {w,frame}=rig(2,-1)
 let loud=0
 for(let i=0;i<262;i++){
   frame(120,i/120,{power:i<135?1:0,open:Math.min(1,Math.max(0,1-(i-135)/37))})
   const a=remex(w)
   assert.ok(a>=0&&a<=1)
   loud=Math.max(loud,a)
 }
 assert.ok(loud>.18,'Motion never reached the sound bus')
 assert.equal(remex(w),0)
 w.dispose()
})

test('Flutter stays time-based across 30 to 144 Hz, and a parked pose does not accumulate a wake',()=>{
 const run=hz=>{
   const {w,frame}=rig(0,1),curve=[]
   for(let i=0;i<hz*3;i++){
     const x=frame(hz,i/hz,{up:.39,side:-.26})
     if(i>=hz&&(i+1)%(hz/6)===0)curve.push(x[2])
   }
   for(let i=0;i<37;i++)frame(0,0,{open:0})
   assert.equal(remex(w),0)
   w.dispose()
   return curve
 }
 const ref=run(120)
 for(const hz of [30,60,144]){
   const check=run(hz)
   const error=peak(ref.map((n,i)=>n-check[i]))
   assert.ok(error<.0055,'Rate-dependent flutter '+[hz,error])
 }
})

test('The leading row peels at the wrist first under a rising glide, together under a power stroke',()=>{
 function watch(b,power,hz=120){
   const {w,p,frame}=rig(b)
   const {lining}=w.rig
   assert.equal(lining?.length,15,'Missing articulated ventral row')
   const armpit=lining[2],wrist=lining[12]
   const shoulder=[],hand=[]
   for(let i=0;i<Math.round(.8*hz);i++){
     const t=i/hz
     const rise=(t>.198&&t<.53)?1:0
     p.flow.stall=rise;p.flow.angle=.602*rise
     frame(hz,t,{up:.08*rise,power:t<.587?power:0})
     hand.push(wrist.angle);shoulder.push(armpit.angle)
   }
   const first=a=>a.findIndex(v=>v>.071)/hz
   const gap=first(shoulder)-first(hand)
   assert.ok(peak(hand)>.092&&peak(hand)<.34)
   assert.ok(peak(shoulder)>.084)
   assert.ok(Math.abs(hand.at(-1))<.021,'Ventral tract stuck out under the bird')
   frame(hz,.817,{open:0})
   assert.equal(wrist.angle,0,'Stowed vane oscillates')
   w.dispose()
   return gap
 }
 const big=watch(0,0),small=watch(2,0),together=watch(0,1)
 assert.ok(big>.021&&big<.073&&small>0&&big>small,'No size-dependent wave '+[big,small])
 assert.ok(Math.abs(together)<.017,'Powered landing should be nearly simultaneous '+together)
 for(let hz of [30,60,144,240])assert.ok(Math.abs(watch(0,0,hz)-big)<1/hz+.013)
})

test('The thumb peels up before sweeping forward and returns flush under the carpus',()=>{
 const {w,p,frame}=rig()
 const {thumbSpring:thumb}=w.rig
 assert.ok(thumb,'Missing state of the two thumb axes')
 let lead=0,peak=0
 for(let i=0;i<125;i++){
   const t=i/120
   const v=Math.max(0,Math.min(1,(t-.09)*6.7,(.61-t)*8))
   p.flow.stall=v;p.flow.angle=.612*v
   frame(120,t)
   lead=Math.max(lead,thumb.peel.angle-thumb.reach.angle)
   peak=Math.max(peak,thumb.reach.angle)
 }
 assert.ok(lead>.081&&peak>.249,[lead,peak].join(' '))
 frame(120,1.05,{open:0})
 assert.equal(thumb.peel.angle,0)
 assert.equal(thumb.reach.angle,0)
 w.dispose()
})

test('The outer fan straightens in a cruise and flexes into the brake without forming a hook',()=>{
 for(let b=0;b<5;b++){
   const {w,p,frame}=rig(b)
   const spans=[],lift=[],bends=[]
   for(let k=0;k<3;k++){
     const x=[],y=[],r=[]
     p.speed=[1.11,.42,.8][k]
     p.flow.stall=[0,.92,0][k]
     p.flow.angle=[-.092,.451,.05][k]
     for(let i=0;i<124;i++){
       const t=i/120
       const tips=frame(120,t,{power:k===2?1:0,load:k===2?1+.51*Math.sin(t*20-.84):1})
       if(i<21)continue
       x.push(p.stroke.slots)
       y.push(tips[3]-tips[7])
       r.push(w.rig.data[3].curve)
     }
     spans.push(peak(x));lift.push(peak(y));bends.push(peak(r))
   }
   assert.ok(spans[0]<spans[1]*.70,'Fingers permanently spread '+[b,spans])
   assert.ok(lift[0]<.042,'Palm hooks under cruise pressure '+[b,lift])
   assert.ok(bends[2]>.349&&bends[2]<.728,'Soft bending stop on the shaft '+[b,bends])
   w.dispose()
 }
})

test('From the eye, looking to port shows more of the left hand and the same load that drives the torso reaches the view',()=>{
 const {eyeRig}=m.exports
 const camera=new Group()
 camera.fov=75;camera.aspect=1.77
 const eye=eyeRig(camera,0,g=>{const b=new Group();g.add(b);return b})
 const l=rig(0,-1),r=rig(0,1)
 const actor={wings:[l.w,r.w],pose:{m:{wings:[l.p,r.p]}}}
 const drive={phase:.83,span:1,look:0}
 const f={fly:true,land:0,lean:0,pitch:0,drive,glide:1}
 let t=0
 const tick=(dt=1/60,sway=true)=>{
   t+=dt
   eye.userData.animate(f,t,3,sway,actor)
   return eye.children.slice(-2).map(o=>{
     const mesh=o.children[0]
     const a=mesh.matrix.elements
     return [Math.abs(a[12])/camera.aspect,a[13]]
   })
 }
 for(let i=0;i<60;i++){
  l.frame(60,t);r.frame(60,t);tick()
 }
 const flat=tick()
 drive.look=.7
 for(let j=0;j<20;j++)tick()
 const left=tick()
 assert.ok(left[0][0]<flat[0][0]-.009&&left[1][0]>flat[1][0]+.009,'Looking at the wrong wing')
 drive.look=0
 for(let j=0;j<20;j++)tick()
 const neutral=tick()
 drive.recoil=.88;drive.strokeForce=1
 for(let j=0;j<4;j++)tick()
 const pull=tick()
 assert.ok(pull[0][1]>neutral[0][1]+.002,'Floating shoulder')
 assert.ok(Math.abs(pull[1][1]-pull[0][1])<.0005)
 const paused=tick(0)
 assert.deepEqual(tick(0),paused)
 for(let i=0;i<48;i++)tick(1/60,false)
 assert.ok(eye.children.slice(-2).every(o=>!o.visible))
 l.w.dispose();r.w.dispose()
})

test('Surface detail has one shared filtered linear grain map and uses the deformed feather direction',()=>{
 const l=rig(0,1),r=rig(4,-1)
 function draw(s){
   const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>\n#include <normal_fragment_maps>\n#include <lights_fragment_end>',uniforms:{}}
   s.w.surface.material.onBeforeCompile(shader)
   assert.ok(shader.fragmentShader.includes('filament'))
   return shader.uniforms.webGrain?.value
 }
 const a=draw(l)
 assert.ok(a?.isDataTexture)
 assert.equal(a,draw(r))
 assert.ok(a.generateMipmaps)
 assert.equal(a.colorSpace,'')
 const p=a.image,mid=new Array(4).fill(0)
 for(let i=0;i<p.data.length;i++)mid[i%4]+=p.data[i]/p.width/p.height
 assert.ok(mid[0]>116&&mid[0]<139&&mid[1]>114&&mid[1]<140,'Non-neutral mip '+mid)
 for(const s of [l,r])s.w.dispose()
})

test('Free web motion is local to one wing and the shadow, close view and replay share its flow',()=>{
 const l=rig(0,-1),r=rig(0,1),twin=rig(0,-1)
 const mat=l.w.surface.material,active=l.w.web
 assert.ok(active?.value?.isVector4)
 assert.notEqual(active,r.w.web)
 assert.equal(l.w.surface.geometry,twin.w.surface.geometry)
 function bind(m){
   const shader={vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:'#include <map_fragment>',uniforms:{}}
   m.onBeforeCompile(shader)
   assert.equal(shader.uniforms.freeWeb,active)
   assert.ok(shader.vertexShader.includes('pennon'))
 }
 bind(mat)
 bind(l.w.surface.customDepthMaterial)
 const peak=[],side=[]
 for(let i=0;i<80;i++){
   l.frame(120,i/120,{side:.52,up:i===48?.87:.42})
   r.frame(120,i/120,{side:.52,up:.42})
   peak.push(active.value.y)
   side.push(active.value.z-r.w.web.value.z)
 }
 assert.ok(Math.max(...peak)>.35&&Math.max(...peak)<2)
 assert.ok(Math.max(...side.map(Math.abs))>.07,'Crossflow must have a handedness')
 const last=active.value.clone()
 l.frame(0,79/120,{side:.52,up:.42})
 assert.equal(active.value.x,last.x,'Paused timeline moved')
 l.frame(120,.68,{open:0})
 assert.ok(active.value.y<.0001)
 for(const s of [l,r,twin])s.w.dispose()
})

test('Rain, spray and bathing all weigh down the free edges until they dry',()=>{
 const wet={weather:{wet:1},care:{wet:0}}
 const l=rig(0,1,{pose:wet}),r=rig(0,1),b=rig(0,1,{pose:{care:{wet:1}}})
 for(let i=0;i<60;i++)for(const p of [l,r,b])p.frame(120,i/120,{side:.36,up:.2})
 const amplitude=p=>p.w.web.value.y
 assert.ok(amplitude(r)>.3)
 assert.ok(amplitude(l)<.48*amplitude(r),'Rain had no effect')
 assert.ok(Math.abs(amplitude(l)-amplitude(b))<.00001)
 wet.weather.wet=0
 for(let i=60;i<120;i++)for(const p of [l,r])p.frame(120,i/120,{side:.36,up:.2})
 assert.ok(Math.abs(amplitude(l)-amplitude(r))<.0001)
 for(const p of [l,r,b])p.w.dispose()
})
