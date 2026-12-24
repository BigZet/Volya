const test=require('node:test'),assert=require('node:assert/strict')
const {afternoon,skylight,dayPeriod}=require('../src/afternoon.js')
test('The city starts in daylight for the entire flock, independent of the apartment timer',()=>{
 const start=1841178000000,nevaStart=1913000
 const s={start,nevaStart}
 const land=start+nevaStart
 assert.equal(afternoon(s,land),0)
 assert.equal(afternoon(s,land-334),0)
 assert.equal(afternoon(s,land+2*dayPeriod),0)
 for(const t of [.1,.25,.333,.75,.95]){
   const elapsed=Math.round(t*dayPeriod)
   const sample=afternoon(s,land+elapsed)
   assert.equal(sample,afternoon(s,land+elapsed+dayPeriod))
   assert.equal(sample,afternoon({...s,start:start+90000},land+elapsed+90000))
 }
 assert.deepEqual(skylight(afternoon(s,land,1)),{night:0,honey:0,day:1})
 assert.equal(skylight(afternoon(s,land,2)).honey,1)
 assert.equal(skylight(afternoon(s,land,3)).night,1)
})
test('No light jumps at dawn, dusk or the cycle boundary',()=>{
 let last=skylight(0)
 for(let at=100;at<=dayPeriod;at+=100){
   let next=skylight(at/dayPeriod)
   assert.ok(Math.abs(next.day+next.honey+next.night-1)<1e-8)
   for(let key of Object.keys(next)){
     assert.ok(next[key]>=0&&next[key]<=1)
     assert.ok(Math.abs(next[key]-last[key])<.001)
   }
   last=next
 }
 assert.deepEqual(last,skylight(0))
})
