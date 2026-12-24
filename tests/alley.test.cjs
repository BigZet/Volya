const test=require('node:test'),assert=require('node:assert/strict'),esbuild=require('esbuild')
const build=esbuild.buildSync({stdin:{contents:"export * from '../src/alleyRules'; export {default as service} from '../src/alleyHost.cjs'",resolveDir:__dirname},platform:'node',bundle:true,write:false})
const box={};Function('module','exports','require',build.outputFiles[0].text)(box,{},require)
const {district,treats,patios,crumbs,crumbNow,feeding,dist2,insideYard,ballStep,throwVelocity,service}=box.exports
function scene(t){
 t.mock.method(Date,'now',()=>now)
 let now=999700
 const msgs=[]
 const P=id=>({id,name:id,ws:id,bird:2,p:[0,4,0],rot:[0,0],stats:{bag:{},food:70},cool:0})
 const p=P('Вуди'),q=P('Рик'),r={list:new Map([[p.id,p],[q.id,q]]),s:{zone:1}}
 const svc=service({all:(r,m)=>{},send:(id,m)=>msgs.push([id,m]),say(){},note(){},act:(r,p,a,id)=>msgs.push([p.id,{a,id}]),progress:{skill:()=>0,sync(){},give(){},meal(){}},update(){}})
 const step=(dt=50)=>{
   for(;dt>0;dt-=50){now+=Math.min(50,dt);svc.tick(r,now)}
 }
 const pkt=(p,a,data={})=>svc.packet(r,p,{t:'street',a,...data})
 svc.join(r,p);svc.join(r,q)
 return {r,p,q,svc,step,msgs,pkt,time:()=>now}
}
test('The birds only leave one window per beat, each piece of bread is taken once',()=>{
 for(let seed=0;seed<6;seed++){
  let all=new Set()
  for(let score=0;score<6;score++){
    let a={seed,last:0,score};all.add(crumbNow(a))
    const f=feeding(a,0)
    assert.equal(feeding(a,f.beat*f.bait).ok,true)
    assert.equal(feeding(a,18).ok,false)
    assert.equal(feeding(a,f.beat-5).ok,false)
  }
  assert.equal(all.size,6)
 }
})
test('The lookout cannot take the bread, both players are rewarded for the quiet heist',t=>{
 let {p,q,r,pkt,step,time,msgs,svc}=scene(t)
 p.p=[2.5,3.2,3];q.p=[2.5,3.2,4.74]
 for(let who of [p,q])svc.interact(r,who,{id:'crumbs'})
 step(2500)
 let a=r.alley.crumbs
 for(let i=0;i<6;i++){
   p.p=crumbNow(a).slice()
   if(!(i%2)){step(6501);pkt(q,'call',{t:'action'});assert.equal(a.guide,q.id)}
   else{step(2100);let f=feeding(a,time());step(Math.ceil(f.left+150))}
   pkt(q,'bite');assert.equal(a.score,i)
   pkt(p,'bite');assert.equal(a.score,i+1)
   pkt(p,'bite');assert.equal(a.score,i+1)
 }
 assert.ok(a.won);assert.equal(a.team,3)
 assert.equal(new Set(a.taken).size,6)
 for(let who of [p,q]){
   assert.deepEqual(who.stats.bag,{bread:3,bait:2})
   assert.deepEqual(msgs.filter(([u,m])=>u===who.id&&m.t==='medal').map(v=>v[1].id),['doves','lookout','quiet'])
 }
 step(3800);assert.equal(r.alley.crumbs,null)
})
test('Bad timing, distance, leaving, joining and disconnecting are handled by the server',t=>{
 let {p,q,r,pkt,step,svc}=scene(t)
 p.p=[2.5,3.2,3];q.p=[2.5,3.2,4.74]
 svc.interact(r,p,{id:'crumbs'});step(2211)
 svc.interact(r,q,{id:'crumbs'})
 let a=r.alley.crumbs
 pkt(q,'bite');assert.equal(a.mistakes,0)
 pkt(p,'bite');assert.equal(a.mistakes,1)
 for(let j=0;j<9;j++)pkt(p,'bite')
 assert.equal(a.mistakes,1)
 svc.leave(r,q);p.p=[14,3.2,4];step(2877)
 assert.equal(r.alley.crumbs,null)
})
test('Throws from every side can reach all seven targets after realistic bounces',()=>{
 for(let i=0;i<7;i++){
   const p=treats[i],q=treats[(i+3)%7],yaw=Math.atan2(p[0]-q[0],p[2]-q[2])
   let ball={p:[p[0],3.382,p[2]],v:throwVelocity(yaw,.09,.724)}
   let hit=false
   for(let j=0;j<90;j++){
     ballStep(ball,.0125)
     assert.ok(insideYard(ball.p,.0001));assert.ok(ball.p[1]>=3.261)
     if(dist2(ball.p,q)<1.3&&ball.p[1]<5.2)hit=true
   }
   assert.ok(hit,'target '+i)
 }
})
test('Dog can be fooled by passing the ball and can also win by taking it back',t=>{
 let {p,q,r,pkt,step,svc}=scene(t)
 p.p=[9,3.2,41.2];q.p=[9,3.2,39.041]
 for(let who of [p,q])svc.interact(r,who,{id:'fetch'})
 step(3101)
 const a=r.alley.fetch
 assert.equal(a.held,p.id)
 pkt(q,'hurl',{hold:1.2});assert.equal(a.held,p.id)
 pkt(p,'hurl',{hold:.34,yaw:0,pitch:.07});step(350)
 assert.equal(a.held,q.id);assert.equal(a.team,1)
 step(19500)
 assert.ok(a.end);assert.equal(a.won,false);assert.equal(a.mistakes,3)
})
test('One accurate player can win a five-shot fetch game against a running dog',t=>{
 let {p,r,pkt,step,svc}=scene(t)
 p.p=[9,3.2,41.2]
 svc.interact(r,p,{id:'fetch'});step(3111)
 let a=r.alley.fetch,shots=0
 for(let j=0;j<1000&&!a.end;j++){
   let [x,y,z]=a.ball.p
   if(a.held){
    const [dx,,dz]=treats[a.goal]
    p.rot[0]=Math.atan2(p.p[0]-dx,p.p[2]-dz)
    step(150)
    pkt(p,'hurl',{hold:.787,yaw:p.rot[0],pitch:-.19})
    shots++
   }else{
    let d=dist2(p.p,a.ball.p)
    p.p[0]+=(x-p.p[0])*Math.min(1,.274/(d||1))
    p.p[2]+=(z-p.p[2])*Math.min(1,.274/(d||1))
    p.p[1]=Math.max(3.2,y-.2)
   }
   step()
 }
 assert.ok(a.won,JSON.stringify({shots,a}))
 assert.equal(p.stats.bag.button,1)
 assert.ok(r.s.alley.befriend)
})
test('A henchcrow can be distracted for an accomplice, but the same cache is not infinitely farmable',t=>{
 let {r,p,q,svc,pkt,step}=scene(t)
 p.p=[-17,3.218,-22];q.p=[-20.19,3.27,-22]
 step(1090);pkt(p,'call',{t:'action'})
 step(600)
 svc.interact(r,q,{id:'foilNest'})
 assert.equal(q.stats.bag.foil,2)
 svc.interact(r,q,{id:'foilNest'})
 assert.equal(q.stats.bag.foil,2)
})
test('The cat can pounce once, is scared away by a conure and backs off after a deal',t=>{
 let {r,p,q,svc,pkt,step}=scene(t)
 let d=district[1]
 p.p=[d.x+.5,d.y,d.z]
 step(4800)
 assert.equal(p.stats.food,63)
 q.p=p.p.slice();q.bird=1
 pkt(q,'scream',{t:'skill'})
 step(7400)
 assert.equal(q.stats.food,70)
 r.s.alley.truce=true
 step(27700);assert.equal(p.stats.food,63)
})
