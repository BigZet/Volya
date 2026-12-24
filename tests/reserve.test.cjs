const {test}=require('node:test'),assert=require('node:assert/strict')
const {relief,formCount,answer,newRelief,owner,toggleBridge,sound,islandTip}=require('../src/templeRules.js')
const {network,solve,chains,validLinks,spanCount}=require('../src/causeways.js')
const {reserveStart,judge,sightBird,dart,sightLine}=require('../src/reserveRules.js')
test('Every island layout, including rotations and mirrors, has one connected solution',()=>{
 for(let stage=0;stage<3;stage++)for(let seed=0;seed<formCount(stage);seed++){
   const q=relief(seed,stage),v=answer(q)
   const r=solve(q)
   assert.equal(r.complete,true)
   assert.equal(r.results.length,1)
   assert.equal(sound(q,v),true)
   let values=newRelief(seed,stage)
   const sum=v.reduce((s,a)=>s+a,0)
   for(let k=0;k<sum;k++){
     const i=islandTip(q,values)
     assert.ok(i>=0&&v[i]>values[i])
     values=toggleBridge(q,values,i)
     assert.ok(values)
   }
   assert.deepEqual(values,v)
   for(let n=1;n<=6;n++){
     const m=q.edges.map((e,i)=>owner(q,i,n))
     assert.equal(new Set(m).size,n)
     assert.ok(m.every(j=>j>=0&&j<n))
   }
 }
})
test('Islands with extra or crossing bridges cannot pass',()=>{
 const q=network([[0,1,1],[1,0,1],[1,2,1],[2,1,1]])
 assert.deepEqual(spanCount(q,[1,1]),[1,1,1,1])
 assert.ok(!sound(q,[1,1]))
 assert.ok(!validLinks(q,[3,0]))
 assert.equal(toggleBridge(q,[1,0],1),null)
 assert.deepEqual(toggleBridge(q,[0,0],0,-1),[2,0])
 const disconnected=network([[1,1,1],[2,1,1],[1,2,1],[2,2,1]])
 assert.equal(chains(disconnected,[1,0,0,1]).sets,2)
 assert.ok(!sound(disconnected,[1,0,0,1]))
})
test('All nine photographs fit the lens. The call is required only on the last exposure.',()=>{
 let r=reserveStart(7),now=137000
 for(let i=0;i<3;i++)for(let k=0;k<3;k++){
   let q=sightLine(i,k),m={...q,zoom:q.mag,focus:q.r}
   assert.ok(m.zoom>=.889&&m.zoom<23.5&&m.focus>=1&&m.focus<21&&Math.abs(m.pitch)<1.48)
   assert.equal(judge(i,k,m,r,now).step,k===2?'call':'snap')
   if(k===2)r.call[i]=now-734
   assert.equal(judge(i,k,m,r,now).step,'snap')
   assert.equal(judge(i,k,{...m,focus:m.focus+2.8},r,now).step,'focus')
   assert.equal(judge(i,k,{...m,pitch:m.pitch+1},r,now).step,'frame')
   if(k===2)continue
   let start=sightBird(i,r,now).p
   r.observed[i]=k+1
   r.rest[i]=now+dart(i,k+1)
   assert.ok(Math.hypot(...sightBird(i,r,now).p.map((v,j)=>v-start[j]))<.0001)
   assert.equal(sightBird(i,r,now+100).fly,true)
   now+=2900
   assert.equal(sightBird(i,r,now).fly,false)
 }
})
