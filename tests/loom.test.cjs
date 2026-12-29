const assert=require('node:assert/strict'),test=require('node:test')
const pkg=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/loomRules';export * from '../src/roostRules';export * from '../src/buttons';export {initial} from '../src/shared';export {default as house} from '../src/roostHost.cjs'"},
 platform:'node',bundle:true,write:false})
let m={}
Function('module','exports',pkg.outputFiles[0].text)(m,{})
const {initial,house,charts,loosePins,pin,selectPin,fits,stepsFor,review,frontDoor,placement,cellPoint,lookup,restPoint,den,spindle,teaStart,fitsTea,placeTea,teaReply}=m.exports
function solve(chart){
 const solutions=[],paths=loosePins(chart)
 function step(i){
  if(i===paths.length){if(review(chart,paths).success)solutions.push(paths.map(l=>l.slice()));return}
  const r=paths[i]
  if(r.length===chart.shape[i].length){
   if(stepsFor(chart,r)===chart.length[i])step(i+1)
   return
  }
  for(let n=0;n<chart.n;n++)if(fits(chart,paths,i,n)){
   r.push(n);step(i);r.pop()
  }
 }
 step(0)
 return solutions
}
function setup(){
 const s=initial();s.zone=1
 const people=[0,1,2].map(i=>({id:'c'+i,name:'Перо'+i,ws:{},p:frontDoor.slice()}))
 const r={s,list:new Map(people.map(p=>[p.id,p]))},rewards=[],messages=[]
 const api={valid:(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max,
  send:(ws,p)=>messages.push(p),all:(r,p)=>messages.push(p),act(){},say(){},note(){},
  progress:{give:(p,xp,t,i,id)=>{rewards.push(id);return true},eat(){}},
  update(){h.update(r)}}
 const h=house(api)
 const send=(i,op,rest)=>{people[i].loftAt=0;h.packet(r,people[i],{t:'roost',op,round:s.roost.round,...rest})}
 return {people,r,rewards,messages,h,s:s.roost,send}
}
test('Every airborne tapestry has exactly one solution, counting all intersecting chords and shorter arcs',()=>{
 assert.equal(charts.length,15)
 for(const c of charts){
  assert.deepEqual(c.start.map(i=>c.marks[i]),c.shape.map(s=>s[0]))
  assert.equal(solve(c).length,1,c.title)
 }
})
test('Loom catches a fast sweep, ignores wrong symbols, occupied pegs and low passes beneath tall ones',()=>{
 const c=charts[0],paths=loosePins(c),m={strand:0,tied:false}
 const pass=(i,y=0)=>{const [x,h,z]=pin(c,i);return selectPin(c,paths,m,[x-1.11,h+y,z],[x+1.11,h+y,z])}
 assert.equal(pass(1),-1);assert.equal(pass(0),0)
 m.tied=true
 assert.equal(pass(4),-1);assert.equal(pass(2),2)
 assert.equal(pass(2,-1.45),-1)
 paths[1].push(2)
 assert.equal(pass(2),-1)
})
test('Two actual weavers own independent strands. A tiny hop on each peg completes the first design',()=>{
 const {s,r,h,people,rewards,send}=setup()
 const c=charts[0],routes=solve(c)[0]
 function cross(j,i){
  const pt=pin(c,i),p=people[j]
  p.p=pt
  p.tailor={p:[pt[0],pt[1],pt[2]+.82],at:200}
  h.move(r,p,254)
 }
 for(let i=0;i<2;i++)people[i].p=spindle.slice()
 send(0,'pick',{i:0});send(1,'pick',{i:0});assert.equal(r.loft.crew.length,1)
 send(1,'pick',{i:1})
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)cross(j,routes[j][i])
 assert.equal(s.round,1);assert.equal(s.bank,32)
 assert.equal(r.loft.crew.length,0);assert.ok(rewards.includes('loft:woven'))
 assert.deepEqual(s.paths,loosePins(charts[1]))
})
test('Rotated double seats respect occupancy, boundaries and other furniture',()=>{
 const {s}=setup()
 const chair={id:0,t:7,x:9,z:5,c:3,r:0}
 assert.ok(placement(s,chair));chair.r=1;assert.equal(placement(s,chair),'')
 assert.ok(placement(s,chair,[cellPoint(9,6)]))
 chair.id=s.serial++;s.items.push(chair)
 assert.equal(lookup(s.items,9,6),chair)
 assert.ok(placement(s,{...chair,id:0,t:1,z:6}))
 assert.equal(placement(s,{...chair,x:4,z:0}),'')
 assert.notDeepEqual(restPoint(chair,0,0),restPoint(chair,0,1))
})
test('Concurrent home edits cannot double-charge, move a rider or refund a stale item',()=>{
 const {s,r,h,people,send}=setup()
 const a={kind:14,id:0,x:0,z:0,c:1,r:0}
 send(0,'set',a);send(1,'set',a);assert.equal(s.bank,18)
 people[0].p=cellPoint(0,0);people[1].p=cellPoint(1,0)
 send(0,'use',{id:1});send(1,'use',{id:1})
 assert.equal(r.loft.riders.length,2)
 send(2,'sell',{id:1,ver:0});assert.equal(s.items.length,1)
 h.leave(r,people[0]);send(1,'leave')
 send(2,'set',{...a,id:1,x:4,ver:0})
 send(1,'sell',{id:1,ver:0});assert.equal(s.bank,18)
 send(2,'sell',{id:1,ver:1});send(1,'sell',{id:1,ver:1});assert.equal(s.bank,24)
 r.s.secret=true;h.update(r);h.update(r);assert.equal(s.bank,28)
 people[0].p=[0,0,0];send(0,'set',a);assert.deepEqual(s.items,[])
})
test('Buttons uncover lower layers. Simultaneous lines give the other bird priority',()=>{
 const g=teaStart(0)
 g.cells[0]=[-1,2];g.cells[1]=[-1];g.cells[2]=[-3];g.cells[4]=[2];g.cells[5]=[1]
 assert.equal(fitsTea(g,0,2),false);assert.equal(fitsTea(g,1,3),false)
 assert.equal(fitsTea(g,0,3),true)
 const next=placeTea(g,0,3)
 assert.equal(next.win,1);assert.deepEqual(next.line,[0,1,2])
 assert.deepEqual(g.cells[0],[-1,2])
 assert.equal(placeTea(next,-1,7),null)
})
test('The tea opponent sees a winning row and the host rejects duplicate turns',()=>{
 const g=teaStart(1)
 g.cells[3]=[-1];g.cells[4]=[-1];g.cells[5]=[1]
 assert.equal(placeTea(g,...teaReply(g)).win,1)
 const {s,r,people,send,h}=setup()
 send(0,'set',{kind:3,id:0,x:0,z:0,c:0,r:0})
 people[0].p=cellPoint(0,1);people[1].p=cellPoint(1,1)
 send(0,'use',{id:1});send(1,'use',{id:1})
 send(0,'play',{from:-3,to:0,step:0,series:0})
 send(0,'play',{from:-3,to:1,step:1,series:0})
 assert.equal(r.loft.tea.game.step,1)
 send(1,'play',{from:-3,to:3,step:1,series:0})
 send(0,'play',{from:-2,to:1,step:2,series:0})
 send(1,'play',{from:-3,to:4,step:3,series:0})
 send(0,'play',{from:-2,to:2,step:4,series:0})
 assert.equal(r.loft.tea.game.win,0);assert.equal(s.tea,1)
 h.leave(r,people[0]);assert.deepEqual(r.loft.tea.players,[people[1].id])
 send(1,'stand');assert.equal(r.loft.tea,null)
})
