const assert=require('node:assert/strict'),test=require('node:test')
const src=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/toysPlan';export * from '../src/toysPhysics.cjs';export {default as mod} from '../src/toysHost.cjs'"},
 platform:'node',bundle:true,write:false})
let m={}
Function('module','exports','require',src.outputFiles[0].text)(m,{},require)
const {mod,tiles,cans,balls,ducks,tinZ,bin,missing,newPranks,pieces}=m.exports
function start(){
 let events=[]
 const host=mod({all:(r,m)=>events.push(m),send:(ws,m)=>events.push(m),act(){},update(){},note(){},say(){},progress:{give(){return true}}})
 let now=Date.now()
 const r={s:{pranks:newPranks(),zone:0,open:true},list:new Map()}
 const v=()=>{const p={id:'a'+r.list.size,bird:0,p:[3.745,0,tinZ],rot:[Math.PI/2,.087],flags:0};r.list.set(p.id,p);return p}
 const fire=(p,op,t,args={})=>{p.toyAction=0;host.packet(r,p,{t:'toys',op,i:t?.i,...args})}
 const tick=(ms)=>{
  now=Math.max(now,r.loose?.clock||0)
  for(let i=0;i<ms;i+=50){now+=50;host.tick(r,now)}
 }
 return {r,host,events,v,fire,tick}
}
test('Only birds in reach can take a prop. A late join gets the held state. Reset protects a partner’s beak.',()=>{
 const {r,host,events,v,fire}=start(),p=v(),q=v()
 fire(p,'grab',ducks[0])
 assert.ok(!r.loose.props.some(o=>o.by))
 fire(p,'grab',balls[0])
 assert.equal(r.loose.props[balls[0].i].by,p.id)
 fire(q,'grab',balls[0])
 fire(q,'reset',null,{game:0})
 assert.equal(r.loose.props[balls[0].i].by,p.id)
 fire(q,'sync')
 const packet=events.find(e=>e.full)
 assert.equal(packet.q.length,pieces.length)
 assert.deepEqual(packet.q.find(q=>q[0]===balls[0].i),[balls[0].i,p.id])
 host.leave(r,p)
 assert.equal(r.loose.props[balls[0].i].by,'')
})
test('Stack reacts to an actual ball across the line. Moving a can by hand is not a strike.',()=>{
 let {r,v,fire,tick}=start(),p=v()
 fire(p,'grab',balls[0]);fire(p,'cast',null,{power:.872})
 tick(1540)
 assert.ok(r.s.pranks.strike>=3)
 assert.ok(r.loose.props[balls[0].i].b.position.x<2.8)
 fire(p,'reset',null,{game:0})
 assert.equal(r.s.pranks.strike,0)
 p.p=[1.49,0,tinZ]
 fire(p,'tap',cans[1])
 tick(716)
 assert.equal(r.s.pranks.strike,0)
})
test('Two actual gaps stop the domino wave. Replacing both carries it around the U turn.',()=>{
 let {r,v,fire,tick}=start(),p=v()
 p.p=[10.94,0,-1.426]
 fire(p,'tap',tiles[0]);tick(1461)
 assert.equal(r.s.pranks.done,0)
 assert.ok(r.s.pranks.domino>=3&&r.s.pranks.domino<=5)
 ;({r,v,fire,tick}=start());p=v()
 for(const n of missing){
  const piece=tiles[n]
  p.p=[piece.p[0]-.21,piece.p[1]-.114,piece.p[2]]
  fire(p,'grab',piece)
  assert.equal(r.loose.props[piece.i].by,p.id)
  p.p=[piece.slot[0]-.164,.002,piece.slot[2]]
  p.rot[0]=-Math.PI/2
  fire(p,'put')
  assert.deepEqual(r.loose.props[piece.i].b.position.toArray(),piece.slot)
 }
 p.p=[10.94,0,-1.426]
 fire(p,'tap',tiles[0]);tick(3700)
 assert.ok(r.s.pranks.done&2)
 assert.equal(r.s.pranks.domino,tiles.length)
})
test('The laundry basket only collects a real descending toss from beyond the rim',()=>{
 const {r,v,fire,tick}=start(),p=v()
 p.p=[-7.55,0,bin[2]];p.rot[1]=.506
 fire(p,'grab',ducks[0]);fire(p,'cast',null,{power:.996})
 tick(1210)
 assert.equal(r.s.pranks.ducks,1)
 p.p=[-7.89,0,-1.77];fire(p,'grab',ducks[1])
 p.p=[bin[0]+.23,.774,bin[2]];fire(p,'put')
 tick(740)
 assert.equal(r.s.pranks.ducks,1)
})
test('Players pass the same ball three times without a bounce and unlock the team medal',()=>{
 const {r,v,fire,tick}=start(),p=v(),q=v()
 q.p=[1.811,0,tinZ+.154];q.rot[0]=-Math.PI/2
 fire(p,'grab',balls[0])
 for(let i=0;i<3;i++){
  const a=i%2?q:p,b=i%2?p:q
  fire(b,'catch')
  fire(a,'cast',null,{power:.822})
  tick(456)
  assert.equal(r.loose.props[balls[0].i].by,b.id)
 }
 assert.equal(r.s.pranks.passes,3)
 assert.ok(r.s.pranks.done&8)
})
