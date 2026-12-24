// node --test tests/party.test.cjs. This suite drives only src/partyHost.cjs.
// The simulation moves birds continuously in short steps with artificial time.
const test=require('node:test')
const assert=require('node:assert/strict')
const setup=require('../src/partyHost.cjs')
const {trackFor}=require('../src/partyRules.js')
const {delta,dist,lerp,sum,unit}=require('../src/partyTracks.js')
const run=(n,f,zone=0)=>{
 const saved=Date.now
 let time=23456789
 Date.now=()=>time
 const r={list:new Map(),away:new Map(),s:{zone,open:true,freight:{}}},messages=[]
 const api={
  send(ws,m){messages.push({to:ws.id,...JSON.parse(JSON.stringify(m))})},
  say(p,text){if(p.ws)api.send(p.ws,{t:'msg',text})},
  all(r,m){for(let q of r.list.values())api.send(q.ws,m)},
  act(r,p,a,target,data){api.all(r,{t:'act',id:p.id,a,target,data})},
  progress:{give(p,xp,title,shells){p.stats.xp+=xp}},
  update(){},info(){}
 }
 const game=setup(api),players=[]
 for(let i=0;i<n;i++){
  const id='player-'+i,p={id,ws:{id},p:[i,1,2],rot:[0,0],bird:i%5,zone,name:'Киви '+i,flags:0,stats:{best:{},xp:0,seen:[]}}
  r.list.set(id,p);game.join(r,p);players.push(p)
 }
 const advance=ms=>{
  const end=time+ms
  while(time<end){
   time=Math.min(end,time+50)
   game.tick(r,time)
  }
 }
 const action=(p,op,opt={})=>game.packet(r,p,{t:'party',op,sid:r.party?.a.sid,...opt})
 const input=(p,name,values)=>action(p,'input',{action:name,...values})
 function move(p,q,flags=1,rot){
  p.p=q.slice();p.flags=flags
  if(rot)p.rot=rot
  game.move(r,p,time)
 }
 function path(p,q,flags=1,speed=[2.66,12,7.5][zone]){
  const start=p.p.slice(),count=Math.max(2,Math.ceil(dist(start,q)/speed/.05))
  for(let j=1;j<=count;j++){advance(50);move(p,lerp(start,q,j/count),flags)}
 }
 function launch(mode,opt={}){
  action(players[0],'open',{mode,opt})
  assert.ok(r.party,'created a match')
  if(n>1){
   assert.equal(r.party.a.phase,'lobby')
   for(let p of players.slice(1))action(p,'in')
   action(players[0],'begin')
  }
  assert.equal(r.party.a.phase,'ready')
  for(let p of players)move(p,p.p,1)
  advance(r.party.a.end-time+100)
  assert.equal(r.party.a.phase,'live')
  return r.party.a
 }
 function out(p){
  p.ws=null;r.away.set(p.id,p);r.list.delete(p.id);game.leave(r,p)
 }
 function rejoin(p){
  p.ws={id:p.id};r.away.delete(p.id);r.list.set(p.id,p);game.join(r,p)
 }
 try{f({r,game,api,players,messages,advance,action,input,move,path,launch,out,rejoin,now:()=>time})}
 finally{Date.now=saved}
}
test('Match host validates mode, zone, owner, lobby membership and interrupted games',()=>{
 run(3,({r,game,api,players,messages,advance,action,move,out,rejoin})=>{
  const [a,b,c]=players
  action(a,'open',{mode:'toString'});assert.equal(r.party,undefined)
  action(a,'open',{mode:{}});assert.equal(r.party,undefined)
  r.s.open=false;action(a,'open',{mode:'race'});assert.equal(r.party,undefined)
  r.s.open=true;api.pitch={busy:()=>true}
  action(a,'open',{mode:'race'});assert.equal(r.party,undefined)
  delete api.pitch
  action(a,'open',{mode:'race',opt:{route:99,hard:1,reverse:true}})
  assert.deepEqual(r.party.a.opt,{route:0,reverse:0,hard:1})
  action(b,'in');action(b,'begin')
  assert.equal(r.party.a.phase,'lobby')
  action(a,'begin')
  assert.equal(game.busy(r,a),true);assert.equal(game.busy(r,c),false)
  assert.equal(game.packet(r,a,{t:'skill'}),true)
  assert.equal(game.packet(r,c,{t:'skill'}),undefined)
  const q=b.p.slice()
  out(b);advance(800);rejoin(b)
  assert.equal(game.busy(r,b),true);assert.deepEqual(b.p,q)
  action(b,'out');assert.equal(game.busy(r,b),false);assert.deepEqual(b.p,[1,1,2])
  action(a,'out');assert.equal(r.party,null);assert.deepEqual(a.p,[0,1,2])
 })
})
test('All 24 directions and 734 gates complete through ordinary movement reports',()=>{
 let count=0
 for(let z=0;z<3;z++)for(let route=0;route<4;route++)for(let reverse=0;reverse<=1;reverse++){
  run(1,({r,game,players,messages,advance,action,input,move,path,launch})=>{
   const [p]=players
   const a=launch('race',{route,reverse,hard:1}),c=trackFor(a),me=a.members[0]
   move(p,[45,22,-56]);assert.equal(me.score,0)
   advance(95);move(p,p.p)
   for(let i=0;i<c.gates.length;i++){
    path(p,sum(c.gates[i].q,[0,-c.h,0]))
    assert.equal(me.score,i+1,'z'+z+' '+route+' '+reverse+' #'+i)
    count++
   }
   advance(1750);assert.equal(a.phase,'results');assert.ok(me.time>0)
   assert.ok(p.stats.xp>0);assert.equal(Object.keys(p.stats.best).length,1)
   assert.equal(messages.filter(m=>m.t==='medal'&&m.id==='partyLap').length,1)
   assert.deepEqual(p.p,[0,1,2])
  },z)
 }
 assert.equal(count,734)
})
test('Relay gates require a real airborne handoff and award both pilots',()=>{
 run(2,({r,game,players,messages,advance,action,input,move,path,launch})=>{
  const [a,b]=players
  let match=launch('relay'),d=match.data,c=trackFor(match),lead=a,mate=b
  for(const [i,gate]of c.gates.entries()){
   const end=sum(gate.q,[0,-c.h,0])
   path(lead,end)
   assert.equal(d.gate,i+1)
   if(!d.handoff)continue
   path(mate,sum(end,[.26,0,.02]),0)
   input(lead,'pass');assert.ok(!d.transfer)
   advance(620);move(mate,mate.p,1);input(lead,'pass')
   assert.equal(d.transfer.id,mate.id)
   advance(800)
   assert.equal(d.holder,mate.id)
   ;[lead,mate]=[mate,lead]
  }
  advance(1950)
  assert.equal(match.phase,'results')
  assert.equal(d.passes,d.stops.length)
  assert.equal(messages.filter(m=>m.t==='medal'&&m.id==='partyRelay').length,2)
 })
})
test('A pilot can send the colour but only the dispatcher resolves a radar puzzle',()=>{
 run(2,({r,players,messages,advance,action,input,move,path,launch})=>{
  const [dispatcher,bird]=players
  let match=launch('radar'),d=match.data,c=trackFor(match)
  for(let i=0;i<c.gates.length;i++){
   const sig=d.signal
   const index=sig.picks.findIndex(([x,y])=>x===sig.symbol&&y===sig.hue)
   input(bird,'beacon',{index});assert.ok(!sig.locked)
   input(bird,'radio');assert.ok(sig.called)
   if(i===0){
    input(dispatcher,'beacon',{index:(index+1)%4});assert.equal(d.penalty,2000)
    advance(1770)
   }
   input(dispatcher,'beacon',{index});assert.ok(sig.locked)
   path(bird,sum(c.gates[i].q,[0,-c.h,0]))
   assert.equal(d.gate,i+1)
  }
  advance(1750)
  assert.equal(match.phase,'results')
  assert.equal(match.result.winners.length,2)
 })
})
module.exports={run}

test('Hiding has a blind phase, bounded temporary dyes, two-way search and line of sight',()=>{
 run(2,({r,game,players,messages,advance,action,input,move,path,now})=>{
   const [a,b]=players
   action(a,'open',{mode:'hide'});action(b,'in');action(a,'begin')
   const m=r.party.a
   assert.equal(m.phase,'ready');assert.equal(m.data.seeker,a.id)
   assert.equal(game.packet(r,a,{t:'style',bird:0}),true)
   assert.equal(game.packet(r,b,{t:'style',bird:1}),undefined)
   input(b,'ink',{ink:'not-a-colour'});assert.equal(m.members[1].ink,'')
   input(b,'ink',{ink:'658139'});assert.equal(m.members[1].ink,'658139')
   input(a,'tag',{id:b.id,dir:unit(delta(b.p,a.p))});assert.equal(m.data.found,0)
   input(b,'ready');advance(2150);assert.equal(m.phase,'live')
   input(a,'scan');assert.equal(messages.filter(v=>v.what==='pulse').length,1)
   input(a,'scan');assert.equal(messages.filter(v=>v.what==='pulse').length,1)
   input(b,'whistle',{q:[-1,1,.6]});assert.equal(m.members[1].echo,1)
   advance(680);input(b,'ink',{ink:'ad976e'});advance(800);input(b,'ink',{ink:'997acc'})
   advance(850);input(b,'ink',{ink:'001100'})
   assert.equal(m.members[1].ink,'997acc')
   path(a,[4.39,1,.2]);path(b,[5.51,1,.2])
   input(a,'tag',{id:b.id,dir:[1,0,0]})
   assert.equal(m.data.found,0,'refrigerator must block a sightline')
   path(b,[3.2,1,.2])
   input(a,'tag',{id:b.id,dir:[-1,-.07,0]})
   assert.equal(m.phase,'results')
   assert.equal(m.data.found,1)
   assert.deepEqual(m.result.winners,[a.id])
 })
})
test('An uncaught human hider unlocks the survival medal; bot-only play cannot grant it',()=>{
 run(2,({r,players,messages,advance,launch})=>{
  const a=launch('hide')
  advance(90100)
  assert.equal(a.phase,'results')
  assert.equal(a.result.winners[0],players[1].id)
  assert.equal(messages.filter(m=>m.t==='medal'&&m.id==='partyShadow').length,1)
 })
 run(1,({r,players,messages,advance,launch})=>{
  const a=launch('hide')
  assert.equal(a.members.filter(x=>x.bot).length,3)
  advance(90100)
  assert.equal(a.phase,'results');assert.equal(a.result.success,false)
  assert.equal(messages.filter(m=>m.t==='medal'&&m.id==='partyShadow').length,0)
 })
})


const {arenas,chest,targetRay,foodAt,balloonPos,magazine}=require('../src/partyArena.js')
const aimAt=(a,p,q)=>unit(delta(targetRay(arenas[a.zone],chest(p),chest(q),[0,0,0]),chest(p)))
test('A duel checks projectile travel, spread, shield, golden reload, knockout, respawn and trophy',()=>{
 for(let zone=0;zone<3;zone++)run(2,({r,players,launch,advance,input,messages,now,path})=>{
  const [p,q]=players,a=launch('battle',{hard:1}),[me,rival]=a.members
  const fire=(action='shot')=>input(p,action,{dir:aimAt(a,p,q)})
  assert.equal(a.members.length,2)
  input(p,'shot',{dir:[1,0,2]});input(p,'shot',{dir:[null,0,1]})
  input(p,'shot',{dir:'wat'});input(p,'shot',{dir:[0,0,0]})
  assert.equal(me.ammo,magazine)
  input(q,'guard')
  fire();fire();fire();advance(888)
  assert.equal(me.ammo,7);assert.equal(rival.hp,3)
  advance(480);fire()
  assert.equal(rival.hp,3)
  advance(976)
  assert.equal(rival.hp,2)
  input(p,'reload')
  advance(974)
  input(p,'reload')
  assert.ok(me.gold)
  fire();advance(910)
  assert.equal(rival.hp,0);assert.equal(me.score,6);assert.ok(rival.down>now())
  advance(2320);assert.equal(rival.hp,3)
  assert.ok(rival.bubble>now(),'spawn protection')
  advance(2040)
  fire('cluster');fire('cluster')
  assert.equal(me.ammo,4)
  const cluster=messages.find(m=>m.what==='shots'&&m.bullets.length===5)
  assert.ok(cluster);assert.ok(me.cluster>now())
  advance(8100)
  path(p,foodAt(arenas[zone],now()))
  advance(95)
  assert.equal(me.ammo,8)
  advance(91000)
  assert.equal(a.phase,'results')
  assert.ok(messages.some(m=>m.id==='partyAce'&&m.to===p.id))
 },zone)
})
test('A slow active reload cannot be repeatedly retried, and practice bots actually fly and fight',()=>{
 run(1,({r,players,launch,advance,input,messages,now})=>{
  const [p]=players,a=launch('battle'),[me,b,c]=a.members
  input(p,'shot',{dir:[1,0,0]});input(p,'reload');advance(372);input(p,'reload')
  assert.ok(me.jam)
  advance(575);input(p,'reload');assert.ok(!me.gold)
  advance(14100)
  assert.ok(b.shots>0&&c.shots>0,'both bots firing')
  assert.ok(b.score+c.score>0,'at least one bot hit')
  assert.ok(messages.filter(m=>m.op==='pose').length>30)
  advance(90000)
  assert.equal(a.phase,'results')
 })
})
test('A cat raid handles shared gust, shooting, four waves and defeat without visitors',()=>{
 run(1,({r,players,launch,advance,input,messages,now})=>{
  let a=launch('swarm'),d=a.data
  advance(124000)
  assert.equal(a.phase,'results');assert.equal(a.result.success,false);assert.equal(d.hp,0)
 })
 for(let zone=0;zone<3;zone++)run(2,({r,players,launch,advance,input,messages,now})=>{
  const [p,q]=players,a=launch('swarm'),d=a.data
  advance(1280)
  const before=d.balloons[0].since
  input(q,'guard');assert.ok(d.balloons[0].since>before)
  const first=d.balloons[0].since
  input(q,'guard');assert.equal(d.balloons[0].since,first)
  for(let n=0;n<3500&&a.phase==='live';n++){
   if(n%6===0){
    for(let [i,m] of a.members.entries()){
     let b=d.balloons[i%d.balloons.length]
     if(!b||m.reload)continue
     const src=chest(players[i])
     let t=now(),f=arenas[zone],q=balloonPos(f,b,t)
     for(let j=0;j<4;j++){
      let delay=dist(src,q)/f.speed
      q=balloonPos(f,b,t+delay*1000)
      q[1]+=f.gravity*delay*delay*.5
     }
     input(players[i],'shot',{dir:unit(delta(q,src))})
    }
   }
   advance(50)
  }
  assert.equal(a.phase,'results');assert.equal(a.result.success,true)
  assert.equal(a.round,4);assert.equal(a.result.winners.length,2)
  assert.ok(d.spared>=37);assert.ok(players.every(x=>x.stats.xp>0))
 },zone)
})


const {nutOrigin,nutReach}=require('../src/partyNut.js')
test('A hot walnut passes by contact, rewards a good lob, respects dodges and stops at one survivor',()=>{
 for(let zone=0;zone<3;zone++)run(3,({r,players,launch,advance,input,move,path,now})=>{
  const a=launch('nut'),d=a.data,f=arenas[zone],source=players.find(p=>p.id===d.holder),one=players.find(p=>p!==source),two=players.find(p=>p!==one&&p!==source)
  advance(1100)
  path(source,one.p)
  assert.equal(d.holder,one.id);assert.equal(a.members.find(m=>m.id===source.id).passes,1)
  advance(1040)
  input(source,'dash',{dir:[1,0,0]})
  
  // Place the receiver on a clear flight line before the next pass.
  const mSource=r.party.place(source.id),mTarget=r.party.place(two.id),pitcher=r.party.place(one.id)
  one.p=pitcher.p=f.center.slice()
  source.p=mSource.p=sum(f.center,[.6*f.scale,0,0])
  two.p=mTarget.p=sum(f.center,[2.54*f.scale,0,0])
  for(let u of [mSource,mTarget,pitcher])u.touchLast=u.p
  const target=chest(two)
  target[1]-=.2*f.scale
  input(one,'toss',{dir:unit(delta(target,nutOrigin(f,chest(one))))})
  assert.ok(d.lob)
  advance(510)
  assert.equal(d.holder,two.id)
  advance(94000)
  assert.equal(a.phase,'results');assert.equal(a.result.winners.length,1)
  assert.equal(a.members.filter(x=>x.lives).length,1)
 },zone)
})
test('The practice walnut cannot wait forever if the sole player does nothing',()=>{
 run(1,({r,players,launch,advance})=>{
  const a=launch('nut',{lives:1})
  advance(188000)
  assert.equal(a.phase,'results');assert.equal(a.result.winners.length,1)
  assert.equal(players[0].stats.xp,0)
 })
})

const {perches,slotPoint,onWire}=require('../src/partyRoost.js')
test('Antenna time requires a landing, stops in a tie, switches sites and allows a parry',()=>{
 for(let z=0;z<3;z++)run(2,({r,players,launch,path,advance,input,move,now})=>{
  const [p,q]=players,a=launch('peak'),[one,two]=a.members,site=perches[z][0],d=a.data
  path(p,slotPoint(site,0,2),1);advance(240)
  assert.equal(one.score,0,'hovering is not a capture')
  move(p,p.p,32);advance(910);assert.equal(d.owner,p.id);assert.ok(one.score>=8)
  path(q,slotPoint(site,1,2),32);advance(120)
  assert.equal(d.owner,'');assert.ok(d.crowded)
  const mark=one.score;advance(1150);assert.equal(one.score,mark)
  input(p,'charge');advance(425);input(q,'block');advance(180)
  input(p,'wave',{dir:[1,0,0]})
  assert.equal(two.caught,1);assert.equal(two.blasts,1);assert.ok(one.stun>now())
  advance(490);assert.equal(d.owner,q.id)
  input(p,'charge');assert.equal(one.windUp,0)
  advance(2790)
  input(p,'charge');advance(260);input(p,'wave',{dir:[1,0,0]});advance(340)
  assert.equal(d.owner,p.id);assert.equal(one.blasts,1)
  advance(18000)
  assert.equal(a.round,2);assert.equal(d.owner,'')
  path(q,slotPoint(perches[z][d.index],1,2),32);advance(610)
  assert.equal(d.owner,q.id)
  advance(85000)
  assert.equal(a.phase,'results');assert.equal(a.round,5)
  assert.equal(a.result.success,true)
 },z)
})
test('Each venue lets two practice bots perch, gust and finish before timeout',()=>{
 for(let z=0;z<3;z++)run(1,({players,launch,advance})=>{
  let a=launch('peak')
  advance(91300)
  assert.equal(a.phase,'results')
  assert.ok(a.members.filter(x=>x.bot).every(x=>x.score>0&&x.blasts>0))
 },z)
})


test('Six acts can be played while the door is shut, in both chorus and shared turn order',()=>{
 for(let n of [1,2,4,6])for(let hard of [0,1])for(let plan of [0,1])run(n,({r,players,launch,advance,input,now,messages})=>{
  r.s.open=false
  let a=launch('echo',{hard,plan}),d=a.data,views=[],stepped=false
  for(let i=0;i<3900&&a.phase==='live';i++){
   const member=players.find(v=>v.id===d.owner)
   if(d.stage==='watch'&&d.glyph>=0)views[d.index]=d.glyph
   else if(d.stage==='copy'){
    if(!stepped){
     const p=players[0]
     if(d.rolling){
      const wrong=players.find(v=>v!==member)
      input(wrong,'pose',{i:views[0]});assert.equal(d.index,0)
     }
     input(p,'pose',{i:-4});assert.equal(d.lives,d.max)
     input(p,'encore');stepped=true
    }else if(d.rolling){
     assert.ok(member);input(member,'pose',{i:views[d.index]})
    }else for(let p of players){
     let me=a.members.find(v=>v.id===p.id)
     if(me.done<d.count)input(p,'pose',{i:views[me.done]})
    }
   }else if(d.stage==='add')input(member,'pose',{i:a.round%6})
   advance(d.stage==='copy'?169:94)
  }
  assert.equal(a.phase,'results');assert.equal(d.solved,6)
  assert.equal(a.result.success,true)
  assert.equal(a.result.winners.length,n)
  assert.ok(players.every(p=>p.stats.xp>0))
 })
})
test('A dropped performer passes the next turn to the remaining flock, failures cost shared hearts',()=>{
 run(3,({r,players,launch,advance,input,now,out})=>{
  let a=launch('echo',{hard:1,plan:1}),d=a.data
  let seen=[]
  for(let k=0;k<120&&d.stage==='watch';k++){if(d.glyph>=0)seen[d.index]=d.glyph;advance(60)}
  assert.equal(d.stage,'copy');assert.equal(d.owner,players[0].id)
  out(players[0])
  assert.equal(d.owner,players[1].id)
  for(let k=0;k<3;k++){input(players[1],'pose',{i:(seen[0]+1)%6});advance(730)}
  assert.equal(a.phase,'results');assert.equal(a.result.success,false)
 })
})


const {wireCourse,wirePose,wireWindow}=require('../src/partyWires.js')
test('Both directions of each lava course require real takeoff, arrival and a cool wire',()=>{
 for(let z=0;z<3;z++)for(let reverse=0;reverse<2;reverse++)run(1,({r,players,launch,advance,move,path,input,now})=>{
  const [p]=players,a=launch('wires',{hard:1,reverse}),d=a.data,c=wireCourse(z,a.opt),me=a.members[0]
  const cmd=action=>input(p,action,{i:me.score,turn:me.turn})
  move(p,p.p,32);advance(200)
  for(let i=0;i<=c.bars[1].allow;i++){cmd('beat');advance(205)}
  assert.equal(me.resets,1)
  move(p,p.p,32);advance(830)
  for(let i=1;i<=c.total;i++){
   const q=wirePose(c,i,me,1).p
   cmd('beat')
   path(p,q,1)
   assert.equal(me.score,i-1,'requires seat')
   for(let n=0;n<55&&!wireWindow(c.bars[i],now(),d.liveAt,1).green;n++)advance(50)
   move(p,q,32);assert.equal(me.score,i)
   advance(290)
  }
  advance(1620);assert.ok(me.time>0);assert.equal(a.phase,'results')
  assert.equal(a.result.success,true)
 },z)
})
test('Synchronized runs require the entire flock on a blue wire and allow a teammate to send a wingbeat',()=>{
 run(2,({r,players,launch,advance,move,path,input,now})=>{
  const [p,q]=players,a=launch('wires',{sync:1}),d=a.data,c=wireCourse(0,a.opt)
  for(let who of [p,q])move(who,who.p,32)
  for(let i=1;i<=4;i++){
   const mine=a.members[0],friend=a.members[1]
   for(let [j,who]of players.entries()){
    const m=a.members[j],pt=wirePose(c,i,m,2).p
    input(who,'beat',{turn:m.turn,i:m.score})
    if(i===1&&j===0){
     input(q,'aid',{turn:friend.turn});assert.equal(mine.support,1)
    }
    path(who,pt,1)
    while(!wireWindow(c.bars[i],now(),d.liveAt,0).green)advance(80)
    move(who,pt,32);advance(240);assert.equal(m.score,i)
    if(i===4&&j===0)assert.ok(m.wait)
   }
  }
  assert.ok(a.members.every(x=>!x.wait&&x.support))
 })
})


const {sceneAt,photoMeter,idealZoom,crops}=require('../src/partyLens.js')
const {blocked}=require('../src/partyWalls.cjs')
test('Framing is evaluated from the actual lens, pose timing and sightline in every scene',()=>{
 for(let z=0;z<3;z++)for(let i=0;i<8;i++)for(let bird=0;bird<6;bird++){
  let f=sceneAt(z,i,bird),d={fmt:0,pose:3,action:3,at:10200},zoom=idealZoom(f,0)
  assert.ok(!blocked(z,f.eye,f.target))
  const aim=[f.pan,f.tilt,zoom,1.54]
  assert.equal(photoMeter(f,d,f.eye,aim,10980).pts,100)
  assert.equal(photoMeter(f,d,f.eye,aim,15300).pts,60)
  assert.equal(photoMeter(f,d,f.eye,[f.pan+Math.PI,f.tilt,zoom,1.78],10980).pts,0)
 }
})
test('Photographer and model alternate, exchange the requested gesture and expose real film',()=>{
 for(let z=0;z<3;z++)run(2,({r,players,messages,launch,advance,input,now})=>{
  const a=launch('lens'),d=a.data
  let seq=0
  for(let i=1;i<=6;i++){
   assert.equal(a.round,i)
   const model=players[(i-1)%2],p=players[i%2]
   const scene=sceneAt(z,d.site,d.bird)
   assert.equal(d.model,model.id)
   input(model,'snap',{round:i,aim:[0,0,0,0],seq:1})
   input(p,'snap',{round:i,aim:[null,0,0,0],seq:1})
   input(p,'gesture',{i:d.pose,round:i})
   assert.equal(d.action,-1)
   input(p,'hint',{round:i})
   assert.ok(d.tell>0)
   input(model,'gesture',{round:i,i:d.pose});advance(760)
   const [title,x,y,target]=crops[d.fmt],zoom=idealZoom(scene,d.fmt)
   const k=Math.tan(zoom*Math.PI/360)
   let yaw=scene.pan+Math.atan(1.64*x*k),tilt=scene.tilt-Math.atan(y*k)
   let aim=[yaw,tilt,zoom,1.64]
   input(p,'snap',{aim,seq:++seq,round:i,at:now()})
   assert.ok(a.members.find(m=>m.id===p.id).card>=88)
   advance(1560)
  }
  assert.equal(a.phase,'results')
  assert.equal(a.result.success,true)
  assert.equal(a.result.winners.length,2)
  assert.equal(d.saved,6)
  assert.ok(a.members.every(m=>m.shots===3&&m.helps===3))
  assert.equal(messages.filter(m=>m.what==='exposed').length,6)
 },z)
})

test('A personal ghost keeps its gate times, wraps yaw and wing phase, and vanishes during a reset',async()=>{
 const {RaceLine,Replay,validLine,loadLine,saveLine}=require('../src/partyTrace.js')
 const a={zone:1,mode:'race',opt:{route:3,reverse:1,hard:1}},c=trackFor(a)
 const recorder=new RaceLine(a,c,2)
 const mock={p:{x:0,y:14,z:6},heading:3.1,pitch:.14,lean:.05,flags:5,glide:.5,land:.1,drive:{phase:6.1,path:.3,look:.1,span:.8,cruise:1.01,brake:0,impact:0}}
 recorder.capture(0,mock)
 mock.p.x=-1;mock.heading=-3.12;mock.drive.phase=.1
 recorder.capture(100,mock)
 for(let i=0;i<c.gates.length;i++){
  const g=c.gates[i],t=g.pilot+3100
  recorder.gate(i+1,t)
  mock.p.x=g.q[0];mock.p.y=g.q[1]-c.h;mock.p.z=g.q[2]
  recorder.capture(t,mock)
 }
 recorder.capture(c.gold+4000,mock)
 const result=recorder.finish(mock,c.gold+3100)
 assert.ok(validLine(result,c))
 assert.ok(!validLine(result,trackFor({...a,opt:{route:3}})))
 assert.equal(result.line.length,(c.gates.length+2)*20)
 const replay=new Replay(result),pose=replay.at(50)
 assert.ok(Math.abs(Math.PI-pose[4])<.075)
 assert.ok(Math.abs(2*Math.PI-pose[10])<.12)
 assert.equal(pose[1],-.5)
 assert.ok(!replay.at(500))
 assert.equal(replay.at(result.time)[0],result.time)
 assert.equal(replay.at(1)[7],5)
 assert.equal(replay.at(-2),undefined)
 await saveLine(result)
 assert.equal((await loadLine(recorder.key,c)).time,result.time)
 assert.equal(await loadLine(recorder.key,trackFor({...a,opt:{route:3}})),undefined)
 assert.equal(JSON.stringify(result).includes('player'),false)
})

test('Timed relay selects a courier in order, counts early, grounded and late drops, then accepts a perfect catch',()=>{
 run(3,({r,players,advance,input,move,path,launch,now})=>{
  const a=launch('relay',{catch:1}),d=a.data,c=trackFor(a)
  assert.equal(d.manual,true)
  const {stops}=d
  let accept=0
  for(let i=0;i<c.gates.length;i++){
   let q=sum(c.gates[i].q,[0,-c.h,0])
   let from=players[accept%3],to=players[(accept+1)%3],third=players[(accept+2)%3]
   path(from,q)
   assert.equal(d.gate,i+1)
   if(!d.handoff)continue
   assert.equal(d.receiver,to.id)
   path(third,sum(q,[.028,0,0]),1)
   path(to,sum(q,[.12,0,.03]),1)
   input(from,'pass')
   assert.equal(d.transfer.id,to.id)
   if(!accept){
    input(third,'catch');assert.equal(d.dropped,0)
    input(to,'catch');assert.equal(d.dropped,1)
    advance(960);input(from,'pass');advance(2010)
    assert.equal(d.dropped,2)
    advance(950);input(from,'pass')
    advance(d.transfer.until-now()-150)
    move(to,to.p,0)
    input(to,'catch')
    assert.equal(d.dropped,3);assert.equal(d.penalty,6000)
    move(to,to.p,1)
    advance(875);input(from,'pass')
   }
   advance(d.transfer.until-now()-144)
   input(to,'catch')
   assert.ok(d.transfer.caught)
   advance(230)
   assert.equal(d.holder,to.id)
   assert.equal(d.exact,++accept)
  }
  advance(1500)
  assert.equal(a.phase,'results')
  assert.equal(d.exact,stops.length)
  assert.ok(a.members.every(x=>x.time&&x.sentMail&&x.caughtMail))
  assert.ok(players.every(p=>p.stats.best['party:relay:0:0.0.1']>0))
 })
 run(1,({launch})=>{
  const a=launch('relay',{catch:1})
  assert.equal(a.opt.catch,0)
  assert.ok(!a.data.manual)
 })
})
test('A full relay gives everyone a turn and reassigns the next recipient after departure',()=>{
 run(6,({players,launch,out,advance,path})=>{
  const a=launch('relay',{catch:1}),d=a.data,c=trackFor(a)
  assert.equal(d.stops.length,5)
  for(let i=0;i<=d.stops[0];i++)path(players[0],sum(c.gates[i].q,[0,-c.h,0]))
  assert.equal(d.handoff,true)
  assert.equal(d.receiver,players[1].id)
  out(players[1])
  advance(150)
  assert.equal(d.receiver,players[2].id)
  assert.equal(d.holder,players[0].id)
 })
})
test('Solo starts clear team controls without moving the other visitors',()=>{
 for(let [mode,key]of Object.entries({hide:'rounds',relay:'catch',echo:'plan',lens:'pvp',wires:'sync'})){
  run(2,({r,game,players,action,advance})=>{
   const [p,guest]=players
   action(p,'open',{mode,opt:{[key]:1},solo:true})
   assert.equal(r.party.a.opt[key],0,mode)
   assert.equal(game.busy(r,guest),false)
   assert.equal(game.busy(r,p),true)
   advance(4320)
   assert.deepEqual(guest.p,[1,1,2])
   action(p,'out')
   assert.equal(r.party,null)
   assert.deepEqual(p.p,[0,1,2])
  })
 }
})
