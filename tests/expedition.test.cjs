const {test}=require('node:test')
const assert=require('node:assert/strict')
const {route,tasks,travel,perchAt,airFrame,legMs,seats,segment}=require('../src/homingRules.js')
const {dialNext,dialDiff,dialTip,dialOwn,carrier,basket,fallTime,cords}=require('../src/rescueRules.js')
const {reserveStart,distance}=require('../src/reserveRules.js')
test('Lost wing has a continuous take-off, passage and touchdown for both birds',()=>{
 for(let i=0;i<seats;i++)for(let isAdult of [true,false]){
   let o={departed:500,stops:i}
   const start=500+(isAdult?143:0)
   let prev=travel(o,start,isAdult).p
   assert.deepEqual(perchAt(i,isAdult),prev)
   for(let ms=10;ms<legMs(i);ms+=10){
     let q=travel(o,start+ms,isAdult)
     assert(q.fly)
     assert(distance(prev,q.p)<.16)
     assert(q.p[1]<54&&q.p[1]>1)
     assert(q.p.every(Number.isFinite)&&Number.isFinite(q.yaw))
     prev=q.p
   }
   let a=travel(o,start+legMs(i),isAdult)
   assert(!a.fly);assert.deepEqual(a.p,perchAt(i+1,isAdult))
   assert(distance(a.p,prev)<.16)
   assert.equal(airFrame(o,500+legMs(i)*.38).phase,0)
   assert.equal(airFrame(o,500+legMs(i)*.85).phase,1)
 }
})
test('Signal control for every crew size, cycle count and phase, including the last role',()=>{
 for(let seed=0;seed<85;seed++)for(let j=0;j<3;j++){
   const q=carrier(seed,j)
   const frequency=q.lock.filter((_,i)=>i%3===0)
   assert(new Set(frequency).size===q.channels)
   for(let n=1;n<=6;n++){
      const ids=q.lock.map((_,i)=>dialOwn(i,n,q.channels))
      assert(ids.every(k=>k>=0&&k<n))
      assert.equal(new Set(ids).size,Math.min(n,q.channels*3))
   }
   let turns=0,knobs=q.start
   assert(!dialDiff(q,knobs).done)
   for(;;){
      const step=dialTip(q,knobs)
      if(!step)break
      knobs=dialNext(knobs,step.index,step.dir)
      assert(++turns<=42)
   }
   assert(dialDiff(q,knobs).done)
   assert.equal(dialDiff(q,knobs).score,100)
   assert.deepEqual(knobs,q.lock)
 }
})
test('The slung parcel always falls into the water and stays reachable',()=>{
 let t=319
 assert.deepEqual(basket(t,t),basket(0,0))
 assert(distance(basket(t,t+fallTime-1),basket(t,t+fallTime+1))<.02)
 for(let i=0;i<900;i++){
   let v=basket(t,t+fallTime+11177*i)
   assert(v[1]>.24&&v[1]<.7)
 }
})
test('Every first-flight lesson has enough time and stable ordering for late joiners',()=>{
 for(let i=0;i<20;i++){
   let o=reserveStart(i);o.startCall=7171
   for(let j=0;j<3;j++){
      o.lesson=j
      const plan=tasks(i,j),{step,count}=segment(o,o.startCall)
      assert.equal(count,plan.length)
      for(let k=0;k<count;k++)assert.equal(segment(o,o.startCall+k*step+230).act,plan[k])
      assert.equal(segment(o,o.startCall+step*count).demo,false)
   }
 }
})
