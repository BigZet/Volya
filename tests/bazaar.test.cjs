const test=require('node:test'),assert=require('node:assert/strict'),esbuild=require('esbuild')
const build=esbuild.buildSync({stdin:{contents:"export * from '../src/bazaarRules';export {default as service} from '../src/bazaarHost.cjs'",resolveDir:__dirname},platform:'node',bundle:true,write:false})
const box={};Function('module','exports','require',build.outputFiles[0].text)(box,{},require)
const {catPlans,goods,dealOptions,checkPlate,contract,shelf,priceList,service}=box.exports
function scene(t){
 let now=999743
 t.mock.method(Date,'now',()=>now)
 const msgs=[]
 const P=id=>({id,name:id,ws:id,bird:2,p:[-64,3.2,9],collection:new Set(),stats:{bag:{nuts:1,bread:2,fish:3,bait:1,button:1},shells:32,skills:{},food:70,helped:0,best:{}}})
 const p=P('Клюв'),q=P('Хвост'),r={list:new Map([[p.id,p],[q.id,q]]),s:{zone:1}}
 const a={busy:()=>false}
 const svc=service({town:a,rides:a,party:a,grantHat(p,id){if(p.collection.has(id))return false;p.collection.add(id);return true},closeTo:(p,id)=>!p.far,all:(r,m)=>msgs.push(m),send:(id,m)=>msgs.push(m),say(){},note(){},progress:{flag(){},team(){},sync(){},give(){}},update(){}})
 const send=(who,a,d={},shop='boss')=>{now+=104;return svc.packet(r,who,{t:'till',a,shop,...d})}
 svc.join(r,p);svc.join(r,q)
 return {p,q,r,s:r.s.alley,send,svc,msgs}
}
test('Every contract has a solution and at least one fish is always required',()=>{
 for(let paper=0;paper<catPlans.length;paper++){
   const a={paper}
   assert.ok(checkPlate(a,catPlans[paper]));assert.ok(dealOptions(a).length)
   assert.ok(dealOptions(a).every(q=>q.includes('fish')&&q.length===5))
 }
})
test('Mock goods and server-side quantities prevent double spending, long-distance shopping and free outfits',t=>{
 const {p,q,r,s,svc,send}=scene(t)
 const initial=JSON.stringify(p.stats)
 for(let id of ['__proto__','constructor',undefined,0,42,[],{}])send(p,'add',{k:id})
 assert.equal(s.plan.length,0)
 for(let row of [-2,6.54,'1',{},33,undefined])send(p,'exchange',{row},'seller')
 send(p,'hat',{i:16},'seller')
 assert.equal(p.collection.size,0)
 p.far=true;send(p,'exchange',{row:0},'seller');p.far=false
 assert.equal(JSON.stringify(p.stats),initial)
 send(p,'hat',{i:14},'seller');assert.ok(p.collection.has(14));assert.equal(p.stats.shells,0)
 send(p,'exchange',{row:1},'monger');assert.equal(p.stats.shells,31);assert.equal(p.stats.bag.fish,0)
 send(p,'hat',{i:14},'seller');assert.equal(p.stats.shells,31)
 send(p,'exchange',{row:1},'monger');assert.equal(p.stats.shells,31)
 send(p,'exchange',{row:1},'seller');assert.equal(p.stats.bag.bait,4);assert.equal(p.stats.shells,26)
 send(p,'present',{k:'bait',to:q.id});assert.equal(q.stats.bag.bait,2);assert.equal(p.stats.bag.bait,3)
 q.p=[0,4,0];send(p,'present',{k:'bait',to:q.id});assert.equal(q.stats.bag.bait,2);assert.equal(p.stats.bag.bait,3)
})
test('A balanced offer is funded by two volunteers and a player can withdraw on disconnect',t=>{
 const {p,q,r,s,svc,send,msgs}=scene(t)
 s.paper=0
 let original=JSON.stringify(p.stats.bag)
 q.stats.bag={foil:1}
 for(let k of catPlans[0])send(k==='foil'?q:p,'add',{k})
 assert.equal(s.plan.length,5)
 assert.ok(checkPlate(s,s.plan))
 send(p,'put');assert.equal(s.coffer.length,4)
 send(q,'seal');assert.equal(s.truce,false)
 send(q,'withdraw');assert.equal(s.coffer.length,4)
 svc.leave(r,p);assert.equal(s.coffer.length,0);assert.equal(JSON.stringify(p.stats.bag),original)
 send(q,'put');assert.equal(q.stats.bag.foil,0)
 send(p,'put');assert.equal(s.coffer.length,5)
 send(p,'seal');assert.equal(s.truce,true);assert.equal(s.loftKey,true);assert.equal(s.coffer.length,0)
 assert.equal(msgs.filter(m=>m.id==='pooled').length,2)
 assert.equal(p.stats.bag.fish,1);assert.equal(q.stats.bag.foil,0)
 send(p,'seal');assert.equal(s.deals.length,1)
 p.stats.bag.foil=3;p.stats.bag.stamp=4
 send(p,'contract',{i:1});send(p,'contract',{i:1})
 assert.equal(p.stats.bag.foil,1);assert.equal(p.stats.bag.stamp,2)
})
test('A change in chapter refunds the entire coffer',t=>{
 const {p,q,r,s,svc,send}=scene(t)
 s.paper=1
 for(let k of catPlans[1])send(p,'add',{k})
 send(p,'put');send(q,'put')
 assert.equal(s.coffer.length,4)
 r.s.zone=2;svc.zone(r)
 assert.equal(s.coffer.length,0)
 assert.equal(p.stats.bag.fish,3);assert.equal(q.stats.bag.bait,1)
})
