const assert=require('node:assert/strict')
const test=require('node:test')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{resolveDir:__dirname,contents:`
 export {Group,Vector3} from 'three'
 export {unpackMotion,acceptMotion} from '../src/motionWire'
 export {remember,samplePath} from '../src/remote'
 export {Flight} from '../src/flight'
 export {initial} from '../src/shared'
 export {pose} from '../src/posture'
 export {stroke} from '../src/stroke'
`},bundle:true,platform:'node',write:false}).outputFiles[0].text
const box={}
Function('module','exports',js)(box,{})
const {initial,Flight,Group,pose,stroke,Vector3,unpackMotion,acceptMotion,remember,samplePath}=box.exports
function sequence(b,continuous=false,hz=144){
 const s=initial();s.open=true;s.zone=1
 const f=new Flight({terrain:()=>0,limits:[-500,0,-500,500,200,500],boxes:[],perches:[]},
    s,[0,52,0],b,[0,0],()=>{})
 f.v.z=-12;f.thermals=[]
 const obj=new Group(),root=new Group()
 obj.add(root)
 const a={b,obj,root,actions:{},glance:[0,0,0],target:[0,0,0],next:1e6,clock:0,open:0,phase:.514,air:0}
 const frames=[]
 for(let i=-Math.floor(hz*.65);i<Math.round(hz*1.14);i++){
   const t=i/hz
   f.stepPhysics(1/hz,{forward:1,assist:continuous?0:2,up:t>=0&&t<.67},s)
   const d=f.drive
   const p=pose(a,t+3,1/hz,true,false,false,0,f.lean,f.glide,f.land,d)
   const w=p.m.wings[1]
   const c=stroke({},a.clock,w.open,p.air,a.glide,p.flare,p.bank,1,w)
   if(i>=0)frames.push({n:f.strokes,cycle:a.clock/(Math.PI*2),phase:d.phase/(Math.PI*2),
    rise:f.flapRise,vel:f.v.y,glide:a.glide,elbow:c.upper,wrist:c.ulna,hand:c.hand,force:d.strokeForce,
    shift:p.r.bodyShift,recoil:d.recoil})
 }
 return frames
}
const low=(arr,k)=>arr.reduce((a,b)=>a[k]<b[k]?a:b)
const peak=(arr,k)=>arr.reduce((a,b)=>a[k]>b[k]?a:b)
test('A single catch from a steady glide raises the carpus and primaries before the downstroke at any cadence',()=>{
 for(let b=0;b<6;b++)for(const hz of [96,120,240]){
   const frames=sequence(b,false,hz)
   const upper=frames.filter(x=>x.phase<.27),crest=peak(upper,'wrist'),hand=peak(upper,'hand')
   const work=peak(frames,'rise')
   assert.ok(crest.wrist>.74&&hand.hand>.61,`species ${b} at ${hz}: ${crest.wrist}, ${hand.hand}`)
   assert.ok(crest.phase<work.phase&&hand.phase<work.phase)
   assert.ok(peak(frames,'force').cycle<peak(frames,'shift').cycle)
   assert.ok(peak(frames,'shift').cycle<=peak(frames,'vel').cycle)
   // Pressure is still weak at wrist reversal. It must build with
   // the actual downsweep rather than continuing to lift the arm.
   assert.ok(crest.force<.132&&peak(upper.filter(x=>x.phase<=crest.phase),'force').force<.132)
   assert.equal(frames.at(-1).n,1)
 }
})
test('The end of an isolated catch levels into the airstream without a phantom second high upstroke',()=>{
 for(let b=0;b<6;b++){
   const frames=sequence(b)
   const recovery=frames.filter(x=>x.phase>.73)
   assert.ok(peak(recovery,'wrist').wrist<.54)
   assert.ok(peak(recovery,'elbow').elbow<.51)
   assert.ok(recovery.every(x=>x.rise===0))
   assert.ok(recovery.find(x=>x.phase>=.9999).glide>.98)
 }
})
test('The pectoral girdle counterbalances the wing mass and unloads when the hands level out',()=>{
 for(let b=0;b<6;b++){
   const frames=sequence(b)
   const crown=peak(frames.filter(x=>x.phase<.27),'elbow')
   const lowArm=low(frames,'elbow')
   const level=frames.find(x=>x.phase>=.9999)
   assert.ok(crown.recoil<-.19&&crown.shift<0)
   assert.ok(lowArm.recoil>.31&&lowArm.shift>.005)
   assert.ok(Math.abs(level.recoil)<.2&&Math.abs(level.shift)<.0076,'late body snap '+b+' '+level.recoil)
 }
})
test('When another wingbeat is actually due, the elbow leads the wrist into the next power stroke',()=>{
 for(let b=0;b<6;b++){
   const frames=sequence(b,true)
   const ready=frames.filter(x=>x.n===1&&x.cycle>.8)
   assert.ok(peak(ready,'wrist').wrist>.821)
   assert.ok(ready.at(-1).hand<ready.at(-1).wrist-.55)
   assert.ok(ready.every(x=>x.glide<.08))
   assert.ok(frames.at(-1).n>=2)
   // Crossing a frame boundary part-way through a cycle must not
   // introduce a one-frame pause followed by double speed.
   const edge=frames.findIndex(x=>x.n===2)
   const arc=frames.slice(edge-4,edge+3).map((x,i,pts)=>i?((x.cycle-pts[i-1].cycle+1)%1):0).slice(1)
   assert.ok(Math.max(...arc)<1.17*Math.min(...arc),JSON.stringify({b,arc}))
 }
})
// Feed real compressed, time-stamped poses through the cooperative route.
// The first complete gesture fits in just four 20 Hz packets on a lovebird.
function compareNetwork(b,offset,chain){
 const hz=240,interval=12
 const mate={goal:new Vector3(),turn:0,tilt:0,flags:1},out=new Vector3()
 const s=initial();s.open=true;s.zone=1
 const f=new Flight({terrain:()=>0,limits:[-500,0,-500,500,200,500],boxes:[],perches:[]},
    s,[0,58,0],b,[0,0],()=>{})
 f.v.z=-12;f.thermals=[]
 const rows=[],maximum=[0,0,0,0]
 for(let i=-156;i<=192;i++){
   const t=i/hz
   f.stepPhysics(1/hz,{forward:1,up:t>=0&&t<(chain?.43:.19),assist:chain?0:2},s)
   if(i<-36)continue
   const frame=(i+offset)%interval===0
   if(frame){
    const packet=f.packet(),stamp=3000+t*1000
    mate.goal.copy(f.p);mate.flags=f.flags
    mate.motion=unpackMotion(mate.motion,acceptMotion(packet.motion))
    remember(mate,stamp,stamp,stamp,1)
    if(mate.path.points.length>1){
      for(const row of rows.slice(-interval)){
        assert.ok(samplePath(out,mate,3000+row.t*1000+mate.path.held))
        const d=mate.onScreen
        const angular=Math.abs(d.phase-row.phase)/(Math.PI*2)
        const errors=[Math.min(angular,1-angular),Math.abs(row.glide-d.gliding),
          Math.abs(row.force-d.strokeForce),Math.abs(row.recoil-d.recoil)]
        errors.forEach((v,j)=>maximum[j]=Math.max(v,maximum[j]))
      }
    }
   }
   rows.push({t,phase:f.drive.phase,glide:f.glide,force:f.drive.strokeForce,recoil:f.drive.recoil})
 }
 return maximum
}
test('A remote 20 Hz spectator sees the same isolated catch and application of force between packets',()=>{
 for(const b of [0,1,2,3,4,5])for(const offset of [0,3,7,10]){
   const errors=compareNetwork(b,offset,false)
   const [phase,glide,force,recoil]=errors
   assert.ok(phase<.009&&glide<.055&&force<.152&&recoil<.205,JSON.stringify({b,offset,errors}))
 }
})
test('A networked series continues through the intermediate reversals',()=>{
 for(const b of [0,1,2])for(const offset of [0,4,9]){
   const errors=compareNetwork(b,offset,true)
   const [phase,glide,force,recoil]=errors
   assert.ok(phase<.018&&glide<.086&&force<.2&&recoil<.24,JSON.stringify({b,offset,errors}))
 }
})
