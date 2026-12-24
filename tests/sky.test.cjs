const assert=require('node:assert/strict'),test=require('node:test')
const {predict,steer,assigned,smoothTurn,windState,windCounts,vaneStart}=require('../src/windRules.js')
const {lamp,inspect,align,mirrorPath,granted,compile,edge}=require('../src/fresnelRules.js')
const {lanterns}=require('../src/glassworks.js')
test('Each hand-crafted source assignment has exactly one state with all receivers lit',()=>{
 for(let plans of lanterns) for(let {n,cells,ports,sol} of plans){
   const trace=compile(n,cells)
   let found=[]
   for(let mask=0;mask<1<<cells.length;mask++)if(ports.every(([a,b])=>trace(a,mask)===b))found.push(mask)
   assert.deepEqual(found,[sol])
   for(let [u,v] of ports)assert.equal(trace(v,sol),u)
 }
})
test('All transformations preserve the location of all lamps and solve from arbitrary moves',()=>{
 for(let seed=0;seed<823;seed++)for(let k=0;k<3;k++){
   const q=lamp(seed*87,k)
   assert.ok(!align(q,q.start))
   const d={crew:['x','y','z']}
   let mask=q.start
   for(let i=0;i<k*3;i++)mask^=q.weights[(i*75+seed)%q.cells.length]
   for(let p of mirrorPath(q,mask)){
     assert.equal(d.crew.filter(id=>granted(d,q,id,p)).length,1)
     mask^=q.weights[p]
   }
   assert.ok(inspect(q,mask).every(v=>v.ok))
 }
})
test('Crew sizes divide steering, braking and pulse controls without losing a key',()=>{
  for(let n=1;n<=3;n++){
    for(let s of ['pilot','clamp','peck']){
      let voters=Array.from({length:n},(_,i)=>i).filter(j=>assigned(n,j,s))
      assert.equal(voters.length,1)
    }
  }
})
test('All moving angles can be locked from all four compass points at server tick rate',()=>{
 for(let puzzle=0;puzzle<4;puzzle++)for(let i=0;i<3;i++)for(let sample=0;sample<8;sample++){
    let s={direction:[puzzle,puzzle,puzzle],weather:windState()},start=3000+124500*sample,now=start
    const d=vaneStart(i,s,start)
    let longest=0,since=start
    while(now<start+90000&&d.k<windCounts[i]){
      let m=predict(d,s,now)
      if(m.hit){d.changed=d.until=now+496;d.k++;longest=Math.max(longest,now-since);since=now}
      const rel=Math.abs(m.gap),brake=rel<.3||Math.abs(m.gap-d.v*.16)<.267
      const dir=rel<.061||d.v*m.gap>0&&Math.abs(d.v)*.088>rel?0:m.gap<0?-1:1
      steer(d,now,dir,brake)
      now+=50
    }
    assert.equal(d.k,windCounts[i]);assert.ok(longest<11781)
 }
})
