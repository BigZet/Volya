const test=require('node:test'),assert=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{resolveDir:__dirname,contents:
 "export * from '../src/museumPlan';export * from '../src/prismRules';export * from '../src/clockRules';export {initial} from '../src/shared';export {default as curator} from '../src/museumHost.cjs';export {default as watch} from '../src/rubyHost.cjs'"},
 platform:'node',bundle:true,write:false})
let m={}
Function('module','exports',build.outputFiles[0].text)(m,{})
const {initial,curator,watch,worldAt,hallAt,district,left,curtains,lightAmount,gaze,slot,jewels,homeCup,lineBetween,shine,displays,cell,settings,angles,tuned,ratchet,goal,nearPlate,stations,resonate,tickLength,chordTime}=m.exports
function setup(){
 const s=initial();s.zone=1
 const people=['Ася','Гриша','Ариша'].map((name,k)=>({id:'member-'+k,name,p:worldAt(settings[2].point),ws:{},hat:0}))
 const r={s,list:new Map(people.map(q=>[q.id,q]))}
 const rewards=[],messages=[],hats=[]
 const api={send:(_,msg)=>messages.push(msg),all:(_,msg)=>messages.push(msg),act(){},say(){},note(){},update(){},
 grantHat:(q,id)=>hats.push([q.id,id]),progress:{give:(q,xp,title,coins,id)=>{rewards.push([q.id,id]);return true}}}
 const game=curator(api),rubies=watch(api)
 const press=(p,op,i,round,rest={})=>{p.instrumentAt=0;game.packet(r,p,{t:'museum',op,i,round,...rest})}
 const stone=(p,op='peck')=>{p.rubyAt=0;rubies.packet(r,p,{t:'ruby',op})}
 return {game,rubies,r,press,stone,s:s.museum,rewards,messages,hats,people}
}
test('Both museum wings are walkable. Curtains stop passing through velvet until lifted',()=>{
 for(let i=0;i<3;i++){
  const p=jewels[i],c=curtains[i]
  assert.equal(district(hallAt(worldAt(p))),0)
  assert.equal(slot(p),i)
  const xx=left+c.x
  const talk=(x,y,n=0)=>lineBetween([x,y,c.z-.37],[x,y,c.z+.37],n)
  assert.equal(talk(xx,c.y),true)
  assert.equal(talk(xx-2,c.y),false)
  assert.equal(talk(xx,c.y+2),false)
  assert.equal(talk(xx+4,c.y,1<<i),true)
  const move=gaze(i,79100)
  assert.ok(lightAmount(i,move,79100)>.97)
 }
 assert.equal(district(hallAt(worldAt([0,5,12.41]))),-1)
})
test('Every optics cabinet has exactly one solution including splitters, leaks and linked axles',()=>{
 for(let [i,b]of displays.entries()){
  const wins=[]
  for(let n=0;n<1<<b.tiles.length;n++){
   const diagram=shine(b,n)
   if(diagram.wins)wins.push(n)
   assert.ok(diagram.segments.length<72)
  }
  assert.deepEqual(wins,[[23],[187],[3831]][i])
 }
})
test('Cabinet roles, proximity checks and round ids prevent stale switches and invisible operators',()=>{
 const {game,r,press,people:[a,b,c],s}=setup()
 press(a,'open');press(b,'open')
 assert.equal(r.lensTeam.length,2)
 press(a,'turn',1,0);press(c,'turn',0,0);press(b,'turn',1,1)
 assert.equal(s.lenses,0)
 press(a,'turn',0,0);press(b,'turn',1,0)
 assert.equal(s.lenses,3)
 c.p=worldAt(cell(displays[0],2));press(c,'peck',2,0)
 assert.equal(s.lenses,7)
 b.p=worldAt(homeCup)
 game.tick(r,Date.now())
 assert.deepEqual(r.lensTeam,[a.id])
 press(a,'turn',4,0)
 assert.equal(s.beam,1)
 press(a,'turn',4,0)
 assert.equal(s.lenses,0)
 for(let [k,u] of [[1,187],[2,3831]]){
  for(let j=0;j<12;j++)if(u&1<<j)press(a,'turn',j,k)
 }
 assert.equal(s.beam,3);assert.equal(s.finishMask,3831)
 assert.deepEqual(r.lensTeam,[])
})
test('A hand-off requires a nearby second player and an unobstructed line. Both are rewarded',()=>{
 const {r,rubies,people:[a,b],rewards,s,stone}=setup()
 a.p=worldAt(jewels[0]);b.p=worldAt([left+1,1,1.56])
 for(let i=0;i<3;i++)stone(a)
 assert.equal(r.gallery.riders[0],a.id)
 stone(a);assert.equal(r.gallery.riders[0],b.id)
 b.p=worldAt(homeCup);stone(b)
 assert.equal(s.stones,1)
 assert.equal(r.gallery.riders[0],'')
 assert.equal(rewards.filter(([id,x])=>x==='museum:ruby-pass').length,2)
 a.p=worldAt(jewels[1]);for(let i=0;i<3;i++)stone(a)
 rubies.leave(r,a)
 assert.equal(r.gallery.riders[1],'')
})
test('Leaving a spotlight with the stone takes less than a second. Lingering returns it to its original socket.',()=>{
 const {r,rubies,people:[a],stone}=setup()
 a.p=worldAt(jewels[1]);for(let i=0;i<3;i++)stone(a)
 const begin=Date.now()
 for(let n=0;n<17;n++){
  a.p=worldAt(gaze(1,begin+50*n))
  rubies.tick(r,begin+50*n)
  if(n===10)assert.equal(r.gallery.riders[1],a.id)
 }
 assert.equal(r.gallery.riders[1],'')
})
test('Clock hands are reversible independently at each crank and the final pattern is unique',()=>{
 let count=0
 for(let code=0;code<12**3;code++){
  for(let i=0;i<3;i++)assert.equal(ratchet(ratchet(code,i,1),i,-1),code)
  if(tuned(code)){count++;assert.deepEqual(angles(code),goal)}
 }
 assert.equal(count,1)
})
test('The cuckoo needs the full museum, three separate levers and three in-time voices',()=>{
 const {r,people:[a,b],press,game,s,hats}=setup()
 a.p=worldAt(stations[0])
 press(a,'ratchet',0);assert.equal(s.teeth,0)
 s.stones=7;s.beam=3
 press(a,'ratchet',1);assert.equal(s.teeth,0)
 for(let [i,k]of [3,-4,4].entries()){
  a.p=worldAt(stations[i])
  for(let j=0;j<Math.abs(k);j++)press(a,'ratchet',i,null,{dir:Math.sign(k)})
 }
 assert.equal(tuned(s.teeth),true)
 assert.equal(nearPlate(hallAt(a.p)),2)
 const orig=Date.now
 try{
  let now=240*tickLength
  Date.now=()=>now
  press(a,'sing',2)
  b.p=worldAt(stations[0]);press(b,'sing',0)
  assert.ok(!s.complete)
  now+=tickLength
  a.p=worldAt(stations[1]);press(a,'sing',1)
  assert.equal(s.complete,true)
  assert.equal(hats.filter(q=>q[1]===21).length,3)
 }finally{Date.now=orig}
})
test('Short melodic phrase works solo and rewards a real duet. Voices expire if too late.',()=>{
 let t=tickLength*871
 assert.equal(resonate(null,0,'a',t+590),null)
 const first=resonate(null,0,'a',t),second=resonate(first.choir,1,'b',t+56)
 assert.equal(resonate(second.choir,2,'a',t+2*tickLength).pair,true)
 let trace=null
 for(let i=0;i<3;i++)trace=resonate(trace?.choir,i,'a',t+i*3*tickLength)
 assert.ok(trace.complete&&!trace.pair)
 trace=resonate(trace.choir,1,'a',t+tickLength*(1+Math.ceil(chordTime/tickLength)))
 assert.ok(!trace.complete)
})
