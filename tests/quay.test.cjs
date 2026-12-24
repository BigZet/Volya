const test=require('node:test'),assert=require('node:assert/strict'),esbuild=require('esbuild')
const build=esbuild.buildSync({stdin:{contents:"export * from '../src/quayRules';export {default as service} from '../src/quayHost.cjs'",resolveDir:__dirname},platform:'node',bundle:true,write:false})
const box={};Function('module','exports','require',build.outputFiles[0].text)(box,{},require)
const {banks,rodPoint,range,aimPoint,powerAt,school,strike,quarry,fish,tug,reelStep,netCenter,okNet,service}=box.exports
function scene(t,z=1,n=1){
 let now=3e7
 t.mock.method(Date,'now',()=>now)
 const last=[],P=i=>({id:'p'+i,name:'Рыбак '+i,ws:i+1,bird:i,p:rodPoint(z,i),rot:[0,0],stats:{bag:{bait:2,bread:3,foil:2},best:{},catches:0}})
 const g=Array.from({length:n},(_,i)=>P(i))
 const r={list:new Map(g.map(p=>[p.id,p])),s:{zone:z}}
 const svc=service({all:(r,m)=>last.push(m.v),send(){},say(){},note(){},act(){},progress:{sync(){},give(){}},update(){}})
 const tick=(dt=50)=>{for(;dt>0;dt-=50){now+=Math.min(50,dt);svc.tick(r,now)}}
 const send=(i,a,v)=>svc.packet(r,g[i],{t:'angling',a,v})
 for(let p of g)svc.interact(r,p,{id:banks[z].id})
 const s=r.quay
 const until=(phase,limit=3000)=>{for(let k=0;k<limit&&s.phase!==phase;k++)tick();assert.equal(s.phase,phase)}
 const launch=(n=2)=>{
   let ms=1014
   for(let i=0;i<4;i++){
     const [x,y]=school(s.seed,s.zone,now+ms)[n]
     send(0,'axis',Math.atan2(y,x))
     ms=Math.round((Math.hypot(x,y)-range(0))/(range(1)-range(0))*1464)
   }
   send(0,'hit');tick(ms);send(0,'release')
   assert.equal(s.cast.shoal,n);assert.ok(s.cast.perfect)
   until('wait')
 }
 return {r,s,g,send,svc,tick,now:()=>now,until,launch,last}
}
test('The three schools can be hit on both shores all day',()=>{
 for(let z of [1,2])for(let i=0;i<1000;i++){
   let seen=school(i,z,i*84603)
   for(let j=0;j<seen.length;j++){
    let [x,y,r]=seen[j]
    const angle=Math.atan2(y,x),d=Math.hypot(x,y)
    assert.ok(Math.abs(angle)<.456);assert.ok(d>range(0)&&d<range(1))
    let hold=1464*(d-range(0))/(range(1)-range(0))
    assert.equal(strike({zone:z,aim:angle,seed:i,charge:i*84603-hold},i*84603).shoal,j)
    assert.ok(Math.abs(powerAt(2928-hold)-powerAt(hold))<1e-8)
   }
 }
})
test('Every species is available with the free lure',()=>{
 const found=new Set()
 for(let zone of [1,2])for(let shoal of [0,1,2])for(let i=0;i<1000;i++)found.add(quarry({lure:0,zone,cast:{shoal,perfect:true}},i*.001))
 assert.equal(found.size,fish.length)
})
test('A player can land all twelve fish with controls sampled every 150 ms',()=>{
 for(let j=0;j<fish.length;j++)for(let seed=0;seed<25;seed++){
   const s={set:0,seed,catch:j,aim:0,wind:true,risk:0,smooth:0,strain:.399,line:0,work:0}
   let finish
   for(let now=50;now<50000&&!finish;now+=50){
     if(now%150===0){
       const shift=tug(s,now).side-s.aim
       s.aim+=Math.min(.39,Math.max(-.39,shift))
       if(s.strain>.614)s.wind=false
       if(s.strain<.425)s.wind=true
     }
     finish=reelStep(s,now,.05)
   }
   assert.equal(finish,'net','species '+j+', seed '+seed)
 }
})
test('The bobber tells the truth. A premature strike spends the selected lure and ends that cast',t=>{
 let {g,send,s,launch,last}=scene(t)
 send(0,'lure');launch(0)
 assert.equal(g[0].stats.bag.bait,1)
 assert.equal(last.at(-1).catch,-1)
 assert.equal(last.at(-1).bite,undefined)
 send(0,'hit')
 assert.equal(s.result,'early')
})
for(let n of [1,2,3])test('Catch and shared rewards for '+n+' player(s)',t=>{
 let {g,send,s,launch,now,tick,until,r}=scene(t,n===2?1:2,n)
 send(0,'lure');send(0,'lure');launch()
 until('strike');tick(567);send(0,'hit')
 assert.equal(s.phase,'fight')
 if(n>1)send(1,'help')
 if(n>2){send(2,'help');assert.ok(s.help-now()>3000)}
 for(let j=0;j<700&&s.phase==='fight';j++){
    send(0,'axis',tug(s,now()).side)
    if(s.strain>.653)send(0,'release')
    if(s.strain<.412)send(0,'hit')
    tick()
 }
 assert.equal(s.phase,'net')
 const net=n===1?0:1
 if(n>1){send(0,'hit');assert.equal(s.phase,'net')}
 send(net,'axis',netCenter(s,now()))
 send(net,'hit')
 assert.equal(s.result,'caught')
 const weight=s.grams
 for(let p of g){
   assert.equal(p.stats.catches,1);assert.ok(p.stats.bag.fish>=1)
   assert.equal(p.stats.best['fish'+s.catch],weight)
 }
 assert.equal(r.s.alley.book[s.catch],weight)
 send(net,'hit');assert.equal(g[0].stats.catches,1)
 tick(1000)
 if(n>1){send(0,'give');assert.equal(s.ids[0],g[1].id)}
 else send(0,'hit')
 assert.equal(s.phase,'ready')
})
test('The line can snap or slip. Disconnecting makes the other player captain; walking away clears the pier',t=>{
 const {s,g,r,svc,launch,until,send,tick}=scene(t,1,2)
 launch()
 until('strike')
 send(0,'hit')
 until('result')
 assert.equal(s.result,'snap')
 tick(980);send(0,'hit')
 launch()
 until('strike')
 send(0,'hit')
 svc.leave(r,g[0])
 assert.equal(s.ids[0],g[1].id)
 until('result')
 assert.equal(s.result,'slack')
 g[1].p=[0,0,0]
 tick();assert.equal(r.quay,null)
})
