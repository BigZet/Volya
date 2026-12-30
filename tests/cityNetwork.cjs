// A full network run. The two clients share the same room, send only public
// controls, and can see the puzzle state that the game itself renders.
const assert=require('node:assert/strict')
const {bow,rings}=require('../src/shared.js')
const {wait,until}=require('./escapeNetwork.cjs')
const {postLayout,boxAt,letterArc}=require('../src/postalRules.js')
const {control,pathFor,level}=require('../src/tiltRules.js')
const {dealOptions,priceList}=require('../src/bazaarRules.js')
const {smoothTurn,predict}=require('../src/windRules.js')
const {lamp,granted,mirrorPath}=require('../src/fresnelRules.js')
const {shoulder}=require('../src/berth.js')

function aim(i,p,when,passed){
 const t=boxAt(i)
 let y=Math.atan2(p[0]-t[0],p[2]-t[2]),best=null
 for(let j=0;j<170;j++){
   const pitch=-1.468+j*.00924
   let arc=letterArc(i,p,y,pitch,when,passed)
   let x=t[0]-p[0]-.5*arc.wind[0]*arc.duration**2,z=t[2]-p[2]-.5*arc.wind[1]*arc.duration**2
   let yaw=Math.atan2(-x,-z)
   arc=letterArc(i,p,yaw,pitch,when,passed)
   if(arc.hit&&(!best||arc.miss<best.miss))best={yaw,pitch,miss:arc.miss}
 }
 assert.ok(best&&best.miss<.15)
 return best
}
async function mail(a,b){
 await a.use('letterpress');await b.use('letterpress')
 await until(()=>a.s.postal.crew.length===2)
 const answer=postLayout(a.s.postal.seed).key
 for(let i=0;i<12;i++){
   const board=a.s.postal.board,j=board.indexOf(answer[i])
   if(i===j)continue
   const p=i%2?a:b
   p.send({t:'postal',a:'swap',i,j,x:board[i],y:board[j]})
   await until(()=>a.s.postal.board[i]===answer[i]&&b.s.postal.board[i]===answer[i])
   await wait(78)
 }
 a.send({t:'postal',a:'sort'})
 await until(()=>b.s.postal.sorted)
 assert.ok(b.achieved('press'))
 await wait(370)
 a.send({t:'postal',a:'take',i:0})
 await until(()=>b.s.postal.delivery[0]===a.id);await wait(75)
 a.send({t:'postal',a:'pass'})
 await until(()=>b.s.postal.delivery[0]===b.id)
 for(let n=0;n<6;n++){
   const i=b.s.postal.delivery.indexOf(b.id)
   assert.notEqual(i,-1)
   const t=boxAt(i),ofs=[[0,6.644,6.8],[0,5.867,7.8],[2,6.95,6],[0,7,8],[.85,5.851,-8],[2,7,8]][i]
   const p=t.map((x,k)=>x+ofs[k]);b.go(p,1)
   await wait(80)
   const {yaw,pitch}=aim(i,p,Date.now(),b.s.postal.handed[i])
   b.send({t:'postal',a:'toss',yaw,pitch})
   await until(()=>a.s.postal.delivery[i]==='+'&&b.s.postal.delivery[i]==='+')
 }
 assert.ok(a.achieved('wingmail')&&b.achieved('postal'))
}
async function trade(a,b){
 await a.use('monger')
 await until(()=>b.s.alley.market)
 assert.ok(b.s.alley.market)
 const goods=dealOptions(a.s.alley)[0]
 const ticket=async(p,shop,m)=>{
    p.go(shop)
    p.send({t:'till',shop,...m});await wait(99)
 }
 for(const [i,k] of goods.entries()){
    await ticket(a,'boss',{a:'add',k})
    await until(()=>b.s.alley.plan.length===i+1)
 }
 assert.deepEqual(b.s.alley.plan,goods)
 await ticket(a,'boss',{a:'seal'})
 assert.ok(!a.s.alley.loftKey,'Empty escrow rejected')
 for(let j=0;j<5;j++){
    const k=goods[j],p=k==='fish'?b:a,shop=k==='fish'?'monger':'seller'
    let row=priceList[shop].findIndex(v=>v[0]===k&&v[1]>0)
    assert.ok(row>=0)
    await ticket(p,shop,{a:'exchange',row})
 }
 await ticket(a,'boss',{a:'put'})
 await ticket(b,'boss',{a:'put'})
 await until(()=>a.s.alley.coffer.length===5)
 assert.equal(a.s.alley.coffer.length,5)
 await ticket(b,'boss',{a:'seal'})
 await until(()=>b.s.alley.truce&&a.s.alley.loftKey)
 assert.ok(b.s.alley.truce&&a.s.alley.loftKey)
 assert.ok(a.achieved('pooled')&&b.achieved('syndicate'))
}
async function attic(a,b){
 await a.use('loftBox');await b.use('loftBox')
 await until(()=>a.s.attic.crew.length===2)
 for(let k=0;k<3;k++){
   const l=level(a.s.attic.seed,k),plan=pathFor(l)
   assert.equal(plan.length,l.turns)
   for(const dir of plan){
     await until(()=>Date.now()>a.s.attic.until+31)
     const d=a.s.attic,p=control(d,a.id,dir)?a:b
     p.send({t:'tilt',a:'roll',k:dir,n:d.n})
     await until(()=>a.s.attic.n>d.n&&b.s.attic.n>d.n)
   }
   await until(()=>a.s.attic.chapter===k+1)
 }
 assert.ok(a.s.band&&a.achieved('engineer')&&b.achieved('rollers'))
}
async function wheel(a,b,i){
 const crew=b?[a,b]:[a]
 for(const p of crew)await p.use('vane'+i)
 const current=()=>a.all.findLast(m=>m.t==='wx')
 await until(()=>current()?.d[i]?.[2].length===crew.length)
 let left=Date.now()+46000,next=0
 while(!a.s.vanes[i]&&Date.now()<left){
    let data=current(),q=data.d[i],now=Date.now()
    if(!q)break
    const [,k,,a0,v,changed,until]=q
    const m=predict({i,k,changed,a:smoothTurn(a0+v*Math.min(95,now-data.at)/1000),v,until},a.s,now)
    const gap=m.gap,rel=Math.abs(gap),brake=rel<.3||Math.abs(gap-v*.164)<.257
    const dir=rel<(brake?.067:.119)||v*gap>0&&Math.abs(v)*.088>rel?0:Math.sign(gap)
    a.send({t:'wx',a:'steer',dir,brake})
    if(m.hit&&now>next){
       const p=b||a
       p.send({t:'wx',a:'hit'})
       next=now+380
    }
    await wait(43)
 }
 await until(()=>a.s.vanes[i])
}
async function light(a,b){
 await a.use('optics');await b.use('optics')
 await until(()=>a.s.lamp.crew.length===2)
 for(let stage=0;stage<3;stage++){
   const {seed,mask}=a.s.lamp,q=lamp(seed,stage)
   for(let i of mirrorPath(q,mask)){
     const d=a.s.lamp,p=granted(d,q,a.id,i)?a:b
     p.send({t:'prism',a:'flip',i,stage,mask:d.mask})
     await until(()=>a.s.lamp.n!==d.n)
     await wait(85)
   }
   await until(()=>a.s.lamp.stage===stage+1)
 }
 assert.ok(a.s.beacon)
 assert.ok(b.achieved('light'))
 assert.ok(a.s.papers.includes(3))
}
async function travel(a,b,to){
 for(let p of [a,b]){
    p.send({t:'journey',to})
    await until(()=>a.s.ready[p.id]&&b.s.ready[p.id])
 }
 assert.equal(a.s.trip.to,to)
 assert.ok(a.s.trip.all)
 await until(()=>a.s.zone===to&&b.s.zone===to)
 assert.ok(!a.s.trip&&!b.s.depart)
}
async function city(a,b){
 assert.equal(a.s.zone,1)
 assert.equal(a.s.reached,1)
 b.send({t:'journey',to:2})
 a.go(rings[0],1);a.send({t:'ring',i:0})
 await b.use('loftBox')
 assert.equal(a.s.rings,0)
 assert.ok(!b.s.trip&&!a.s.attic.crew.length)
 await a.use('optics')
 assert.ok(!b.s.lamp.crew.length)
 b.go(shoulder,32)
 await until(()=>b.achieved('pirate'))
 await mail(a,b)
 await trade(a,b)
 await attic(a,b)
 await Promise.all([wheel(a,null,0),wheel(b,null,1)])
 await until(()=>a.s.vanes[1]&&b.s.vanes[0])
 await wheel(b,a,2)
 assert.ok(a.achieved('teamVane'))
 await light(a,b)
 for(let i=0;i<rings.length;i++){
    const p=i%2?a:b
    p.go(rings[i],1);p.send({t:'ring',i})
    await until(()=>a.s.rings===i+1&&b.s.rings===i+1)
 }
 assert.equal(a.s.zone,1)
 assert.equal(a.s.reached,1)
 a.go(bow,1);await wait(88);assert.ok(!b.s.reachedPort)
 a.go(bow);await wait(485);a.go(bow)
 await until(()=>b.s.reachedPort&&a.s.reachedPort)
 assert.equal(a.s.reached,2)
 b.send({t:'journey',to:2});await until(()=>!!a.s.trip)
 a.send({t:'stay'});await until(()=>!b.s.depart)
 await travel(a,b,0)
 assert.ok(a.s.open&&a.s.solved&&a.s.secret&&a.x.ready)
 await travel(a,b,2)
 assert.ok(a.s.alley.loftKey&&b.s.rings===5&&a.s.band)
}
module.exports={city,travel,mail,trade,attic,wheel,light}
