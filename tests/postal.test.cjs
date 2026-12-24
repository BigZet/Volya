const test=require('node:test'),assert=require('node:assert/strict')
const {dispatches}=require('../src/postmaster.js')
const {postLayout,clueOK,postScore,board,letterArc,arcAt,roofPosts,boxAt,dispatch,firstFree,progressOf}=require('../src/postalRules.js')
const host=require('../src/postalHost.cjs')
test('All canonical timetables have exactly one assignment',()=>{
 const perm=[]
 function rec(a,b){
  if(!b.length){perm.push(a);return}
  for(let v of b)rec([...a,v],b.filter(x=>x!==v))
 }
 rec([],board().slice(0,6))
 for(let clues of dispatches){
   let count=0
   for(let left of perm)for(let right of perm){
     let ok=true
     for(let c of clues){
      const a=c[0],b=c[1]
      if(!clueOK(c,a<6?left[a]:right[a-6],b<6?left[b]:right[b-6])){ok=false;break}
     }
     count+=ok
   }
   assert.equal(count,1)
 }
})
test('Mirrored instructions flip parity, arithmetic and orientation consistently',()=>{
 for(let i=0;i<10000;i++){
  const x=postLayout((i*76887373)&0x7fffffff)
  assert.equal(x.key.length,12);assert.equal(new Set(x.start).size,12)
  assert.equal(postScore(x.key,x.clues).every(Boolean),true)
  assert.equal(postScore(x.start,x.clues).every(Boolean),false)
 }
})
test('Every basket can be reached under changing wind, the preview and server agree',()=>{
 for(let i=0;i<6;i++){
  const t=boxAt(i),p=[t[0],t[1]+4,t[2]+9]
  for(let now=1249;now<=17412;now+=1313){
    let win=false
    for(let j=0;j<=55;j++){
     for(let k=-9;k<=9;k++){
       const a=letterArc(i,p,k*.042,-j*.026,now)
       if(!a.hit)continue
       const hit=arcAt(a,a.duration)
       assert.ok(a.miss<.966);assert.ok(Math.abs(hit[1]-t[1])<.001)
       win=true
     }
    }
    assert.equal(win,true)
    assert.equal(letterArc(i,t,0,0,now).hit,false)
  }
 }
})
function fixture(seed=411){
 const r={list:new Map(),s:{zone:1,postal:dispatch(seed)}}
 const service={busy:()=>false},events=[]
 const api={valid:(n,a=0,b=5)=>Number.isInteger(n)&&n>=a&&n<=b,progress:{flag(){},give(){}},note(){},say(){},all:(r,m)=>events.push(m),closeTo:()=>true,update(){},send:(ws,m)=>events.push(m),party:service,rides:service,alley:service,quay:service}
 const mod=host(api)
 let a={id:'x',p:[0,0,0],ws:{},stats:{bag:{}}},b={...a,id:'y',ws:{},stats:{bag:{}}}
 r.list.set(a.id,a);r.list.set(b.id,b)
 const send=(p,k,m)=>{p.nextPostal=0;mod.packet(r,p,{t:'postal',a:k,...m})}
 return {r,mod,a,b,events,send,d:r.s.postal}
}
test('Concurrent swaps require the same starting view, hints lock slots, all clues remain valid',()=>{
 for(let s=0;s<=236;s++){
   const {r,a,b,send,d,mod}=fixture(s)
   mod.interact(r,a,{id:'letterpress'});mod.interact(r,b,{id:'letterpress'})
   let swap={i:0,j:1,x:d.board[0],y:d.board[1]}
   send(a,'swap',swap);send(b,'swap',swap)
   assert.equal(d.board[0],swap.y)
   for(let k=0;k<5;k++)send(b,'ask')
   assert.equal(d.asks,4)
   let key=postLayout(d.seed).key
   for(let i=0;i<12;i++){
     const j=d.board.indexOf(key[i])
     if(i!==j)send(i%2?a:b,'swap',{i,j,x:d.board[i],y:d.board[j]})
   }
   send(a,'sort');assert.ok(d.sorted)
 }
})
test('A letter cannot be taken twice or lost if its carrier drops out',()=>{
 const {r,a,b,send,d,mod}=fixture()
 d.sorted=true
 send(a,'take',{i:0});send(a,'take',{i:2});send(b,'take',{i:0})
 assert.deepEqual(d.delivery,['x','','','','',''])
 send(a,'pass')
 assert.equal(d.delivery[0],b.id)
 assert.equal(d.handed[0],true)
 const disk={...r.s};mod.save(r,disk)
 assert.equal(disk.postal.delivery[0],'')
 assert.equal(d.delivery[0],b.id)
 mod.leave(r,b);assert.equal(d.delivery[0],'')
})

