const test=require('node:test'),assert=require('node:assert/strict'),esbuild=require('esbuild')
const build=esbuild.buildSync({stdin:{contents:"export {Flight} from '../src/flight';export * from '../src/shared';export * from '../src/wingLine';export {offsetFor} from '../src/wingRules';export {default as net} from '../src/wingHost.cjs'",resolveDir:__dirname},platform:'node',bundle:true,write:false,nodePaths:[require('path').dirname(require('path').dirname(require('path').dirname(require.resolve('three'))))]})
const box={};Function('module','exports',build.outputFiles[0].text)(box,{})
const {Flight,initial,aimWing,readLeader,offsetFor,net}=box.exports
const {sin,cos,hypot}=Math
function run(zone,b,rate,slot){
 const s=initial();s.zone=zone
 const world={boxes:[],limits:[-130,.3,-178,130,94,147]}
 const R=zone===1?31:17,dt=1/rate
 const f=new Flight(world,s,[-R+.52,30,8.05],b,null,()=>{})
 f.v.z=-6.87
 let q,next=0,high=0,err=0,n=0
 for(let i=0;i<14*rate;i++){
   let t=i*dt,a=t*.37
   if(t+.000001>=next){
    const at=next*.37
    q=readLeader(q,-R*cos(at),30+3.22*sin(2*at),-R*sin(at),-at,next*1000,t)
    next+=.05
   }
   let input={assist:0}
   aimWing(q,f,slot,t,dt,input)
   for(let sub=0;sub<4;sub++)f.stepPhysics(dt*.25,input,s)
   assert.ok(f.fly)
   if(t<3.2)continue
   let [side,back]=offsetFor(slot),scale=zone===1?1:.84
   const d=hypot(f.p.x+R*cos(a)-(side*cos(a)-back*sin(a))*scale,f.p.z+R*sin(a)-(side*sin(a)+back*cos(a))*scale,f.p.y-30-3.22*sin(2*a))
   high=Math.max(high,d);err+=d;n++
 }
 return [err/n,high]
}
test('K follows a climbing, banking lead through real free-flight physics at three frame rates',()=>{
 let largest=0,mean=0
 for(let zone of [1,2])for(let b=0;b<6;b++)for(let hz of [30,60,120]){
   let [r,d]=run(zone,b,hz,[1,-2,3][hz===120?2:hz===60?1:0])
   largest=Math.max(largest,d);mean=Math.max(mean,r)
 }
 assert.ok(largest<1.56&&mean<.92,JSON.stringify({largest,mean}))
})
function cluster(){
 const earned=new Set(),idle={busy:()=>false}
 const host=net({say(){},all(){},send(){},progress:{give(p){earned.add(p.id)}},rides:idle,party:idle,town:idle})
 const members=Array.from({length:6},(_,i)=>({id:'p'+i,p:[i*.61,32,0],rot:[0,0],flags:1}))
 const r={list:new Map(members.map(p=>[p.id,p])),s:{zone:1}}
 const link=(i,j)=>host.packet(r,members[i],{t:'wing',pilot:'p'+j,side:1})
 return {members,host,r,link,earned}
}
test('One pilot and five unique places. No circular groups. Landing, leaving and changing areas break formation',()=>{
 let {r,members,host,link}=cluster()
 for(let j=1;j<6;j++)link(j,0)
 assert.equal(new Set(Object.values(r.wings).map(x=>x.slot)).size,5)
 link(0,2);assert.ok(!r.wings.p0)
 host.leave(r,members[3]);assert.ok(!r.wings.p3)
 members[1].flags=0;host.tick(r,Date.now())
 assert.equal(Object.keys(r.wings).length,3)
 host.leave(r,members[0]);assert.equal(Object.keys(r.wings).length,0)
 host.zone(r);assert.deepEqual(r.wings,{})
})
test('The formation medal requires two moving birds, grants both and cannot be earned sitting still',()=>{
 let {r,members,host,link,earned}=cluster()
 link(1,0)
 for(let i=0;i<80;i++)host.tick(r,50+i*200)
 assert.equal(earned.size,0)
 for(let i=0;i<64;i++){
   for(let p of members.slice(0,2))p.p[2]-=1.86
   host.tick(r,16100+i*200)
 }
 assert.equal(earned.size,2)
})
