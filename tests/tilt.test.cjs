const test=require('node:test'),assert=require('node:assert/strict')
const {layouts}=require('../src/lockworks.js')
const {level,tiltDefault,control,roll,pathFor,seated}=require('../src/tiltRules.js')
const host=require('../src/lockHost.cjs')
test('Every maze and rotation is solvable with the exact advertised par',()=>{
 for(let k=0;k<3;k++)for(let j=0;j<layouts[k].length;j++){
  let plan
  for(let r=0;r<8;r++){
   const l=level((j<<3*k)+(r<<10+3*k),k)
   if(!r){plan=pathFor(l);assert.equal(plan.length,l.turns)}
   let seq=plan.map(d=>d===4?d:((r&4?4-d:d)+(r&3))%4)
   let {active,lever}=seq.reduce((q,k)=>roll(l,q.active,q.lever,k),{active:l.start,lever:0})
   assert.ok(seated(l,active));assert.ok(lever===1||lever===0)
   assert.ok(!active.some(v=>l.wall.includes(v)||l.pins[lever].includes(v)))
  }
 }
})
test('Every moving part can be controlled with 1 through 6 participants',()=>{
 let d=tiltDefault(10)
 for(d.chapter=0;d.chapter<3;d.chapter++){
  for(let q=1;q<=6;q++){
   d.crew=Array.from({length:q},(_,i)=>''+i)
   for(let k=0;k<(d.chapter?5:4);k++)assert.ok(d.crew.some(id=>control(d,id,k)))
  }
 }
})
test('Players must be present. Joined players control different axes, on disconnect the axes return to their partner.',()=>{
 const events=[],mod=host({valid:(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h,note(){},send:(ws,m)=>events.push(m),say(){},update(){},progress:{flag(){}},closeTo:()=>true,party:{busy:()=>false},rides:{busy:()=>false}})
 let a={id:'0',ws:{}},b={id:'1',ws:{}},d=tiltDefault(13),r={list:new Map([[a.id,a],[b.id,b]]),s:{zone:1,postal:{delivery:[]},alley:{},attic:d}}
 const hit=p=>mod.interact(r,p,{id:'loftBox'})
 hit(a);assert.equal(events.at(-1).id,'checkKey')
 r.s.postal.delivery=Array(6).fill('+')
 r.s.alley.loftKey=true;hit(a);hit(b)
 assert.equal(events.at(-1).id,'lockwork')
 let k=pathFor(level(13,0))[0],p=k%2?a:b
 mod.packet(r,p,{t:'tilt',a:'roll',k,n:0});assert.equal(d.n,0)
 p.tiltAt=0;mod.leave(r,k%2?b:a)
 mod.packet(r,p,{t:'tilt',a:'roll',k,n:0});assert.equal(d.n,1)
 p.tiltAt=0;d.until=0;mod.packet(r,p,{t:'tilt',a:'undo'})
 assert.deepEqual(d.active,level(13,0).start)
})
test('A gate cannot rise through a player marble',()=>{
 const l=level(1,1)
 assert.equal(roll(l,[l.pins[1][0],l.start[0]],0,4),undefined)
})
