'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const {skipTask,listTasks}=require('../src/testSkip.cjs')
const {initial,rings,current}=require('../src/shared.js')
const {chartOf,clockOf}=require('../src/escapeRules.js')
const {inspect}=require('../src/escapeWindowRules.js')
const {basket,here,morePairs}=require('../src/escapeShaftRules.js')
const {postmark,orderOf,sealCorrect,correctOrder}=require('../src/escapeOrderRules.js')
const {bagOf,packDone}=require('../src/escapePackRules.js')
const {postLayout,postScore}=require('../src/postalRules.js')
const {level,seated}=require('../src/tiltRules.js')
const {windCounts,vaneStart}=require('../src/windRules.js')
const {lamp,align}=require('../src/fresnelRules.js')
const {newRelief}=require('../src/templeRules.js')
const {carrier,dialDiff,equipped}=require('../src/rescueRules.js')
const {seats,travel,perchAt}=require('../src/homingRules.js')

// No listeners, room files, or user profiles. Where live resources have to
// be released, exercise their actual server hooks with local stand-ins.
function room(zone=0,bird=0){
 const s=initial(),events=[]
 s.zone=zone;s.reached=zone
 const player=id=>({id,bird,ws:{},stats:{bag:{nuts:1}},p:[0,0,0],flags:0})
 const p=player('A'),q=player('B')
 const r={s,list:new Map([[p.id,p],[q.id,q]])}
 const api={
   all:(r,m)=>events.push(m),send:(ws,m)=>events.push(m),note(){},say(){},act(){},update(){},
   progress:{flag(){},give(){},sync(){}},party:{busy:()=>false},quay:{busy:()=>false},
   closeTo:()=>true,valid:(n,a=0,b=5)=>Number.isInteger(n)&&n>=a&&n<=b
 }
 api.bazaar=require('../src/bazaarHost.cjs')(api)
 api.field=require('../src/fieldHost.cjs')(api)
 api.wx=require('../src/windHost.cjs')(api)
 api.homing=require('../src/homingHost.cjs')(api)
 const run=target=>skipTask(r,p,target,api)
 const go=target=>{
   const out=run(target)
   assert.equal(out.ok,true,String(target)+' · '+out.text)
   return out
 }
 return {s,r,p,q,run,go,api,events}
}
const rows=[
 ['cage','scope','chart','clock','exit','city'],
 ['post','letters','boss','attic','wind','beacon','rings','ship','forest'],
 ['nest','shrine','photos','temple','diary','bag','radio','lesson','escort','finish']
]

test('Step through all three chapters with a JSON reload after every step',()=>{
 const {r,go,run}=room()
 for(const [zone,ids] of rows.entries()){
   assert.deepEqual(listTasks(r).map(t=>t.id),ids)
   for(const [i,id] of ids.entries()){
     const menu=listTasks(r)
     assert.deepEqual(menu.map(t=>t.done),ids.map((_,j)=>j<i))
     assert.equal(menu.find(t=>!t.done).id,id)
     const out=go(i%2?'next':'')
     assert.ok(out.text.includes(menu[i].title))
     assert.equal(r.s.zone,zone)
     if(i===ids.length-1&&zone<2){
       assert.equal(out.zone,zone+1)
       // The command handler owns room travel.
       r.s.zone=out.zone;r.s.reached=out.zone
     }else{
       assert.equal(out.zone,undefined)
       assert.ok(listTasks(r)[i].done)
       const old=structuredClone(r.s)
       assert.equal(run(id).ok,false)
       assert.deepEqual(r.s,old)
     }
     r.s=JSON.parse(JSON.stringify(r.s))
   }
 }
 assert.ok(r.s.finished&&r.s.end>=r.s.start)
 assert.equal(run('').ok,false)
 for(const zone of [0,1,2]){
   r.s.zone=zone
   assert.ok(listTasks(r).every(t=>t.done))
   assert.equal(run('').ok,false)
 }
})

test('Only recognized targets in this chapter can change the room',()=>{
 const {r,run}=room()
 const before=structuredClone(r)
 const view=listTasks(r);view[0].done=true
 for(const name of ['forest','finish','99','-1','0','01','2.0','constructor','__proto__','a'.repeat(129),null,{},true,1]){
   assert.equal(run(name).ok,false,String(name))
 }
 assert.deepEqual(r,before)
 assert.equal(listTasks(r)[0].done,false)
})

test('A cage opened by two birds remains a real counterweight escape',()=>{
 const {s,r,go,run}=room()
 const x=s.escape
 s.open=true;s.by='A'
 Object.assign(x,{count:2,signals:[true,false,true],draft:{line:[1,2]},errors:2})
 go(' ПЕЛЕНГАТОР ')
 assert.equal(s.solved,false);assert.deepEqual(s.notes,[])
 assert.equal(x.count,3);assert.ok(x.signals.every(Boolean))
 assert.equal(x.decoded,true);assert.deepEqual(x.marks,chartOf(x.seed).marks)
 assert.equal(x.draft,undefined);assert.equal(x.errors,2)
 assert.equal(run('3').ok,false)
 assert.equal(listTasks(r)[3].done,false)
 x.wound=['escapePC'];x.wind=Date.now()+10000
 go('4')
 assert.ok(x.ready&&x.openedAt);assert.deepEqual(x.hands,clockOf(x.seed).target)
 assert.deepEqual(x.wound,[]);assert.equal(x.wind,0)
 assert.equal(s.window,false)
})

test('Opening the window preserves unrelated cargo and other routes',()=>{
 const {s,r,go}=room()
 s.freight={handle:{who:'A'},gearPart:{who:'B'}}
 r.esTv={owner:'A'};r.esLift={actors:['A','B']}
 go('окно')
 assert.ok(s.solved&&s.open&&s.escape.ready&&s.power&&s.handle&&s.window)
 assert.deepEqual(s.notes,s.seq)
 assert.ok(current(s.tiles).ok&&inspect(s.escape.bal.grid).ok)
 assert.equal(s.escape.bal.stages,3)
 assert.deepEqual(s.freight,{gearPart:{who:'B'}})
 assert.ok(!r.esTv&&!r.esLift&&!s.vent&&!s.delivery)
 assert.equal(go('').zone,1)
 assert.equal(s.zone,0)
 assert.deepEqual(s.ways,['Балкон'])
 const other=room()
 other.s.escape.bal.bolts=true
 other.go('exit')
 assert.ok(other.s.window&&!other.s.handle&&!other.s.power)
})

test('The shaft uses the same sock pairs and seeded valve positions as manual play',()=>{
 const {s,go}=room(0,4)
 const x=s.escape,d=x.duct
 d.gone=morePairs(x.seed,d)[0]
 d.mail={route:2}
 go('valve2')
 assert.equal(d.done,2);assert.equal(here(x).index,1)
 assert.ok(d.ties&&d.flying&&d.caught===2&&!s.vent)
 assert.equal(d.gone.length,10);assert.equal(new Set(d.gone).size,10)
 assert.ok(!d.gone.includes(basket(x.seed).odd))
 go('exit')
 assert.equal(d.flying,false);assert.ok(s.vent&&here(x).atExit&&!s.delivery&&!s.window)
 assert.deepEqual(d.mail,{route:2})
 assert.equal(go('city').zone,1)
 assert.equal(s.route,'Вентиляция')
})

test('Courier shortcuts provide valid orders and packings and honour an explicit route',()=>{
 for(const seed of [1,2,3,17,36,57,319,27766,16472530,2147483646]){
   const {r,s,go}=room(0,seed===1?3:0)
   const x=s.escape,o=x.shop
   x.seed=seed
   if(seed!==1)x.branch='courier'
   r.esTalk={owners:['A']};o.speaking=Date.now()
   go('exit')
   assert.ok(x.ready&&o.sealed&&o.packed&&s.delivery>0&&s.delivery<=Date.now())
   assert.ok(!s.window&&!s.vent&&!o.speaking&&!r.esTalk)
   assert.ok(sealCorrect(postmark(seed),o.ink))
   assert.ok(correctOrder(orderOf(seed),o.cart))
   assert.ok(packDone(bagOf(seed),o.tray))
   go('город')
   assert.equal(s.route,'Сумка курьера')
 }
})

test('Explicit cross-chapter targets also work after a test teleport and a return',()=>{
 const {r,s,go,run}=room()
 s.reached=2
 assert.ok(!listTasks(r).at(-1).done)
 assert.equal(go('city').zone,1)
 assert.ok(s.window&&s.escape.ready)
 assert.equal(run('').ok,false)
 assert.equal(go('city').zone,1)
 assert.deepEqual(s.ways,['Балкон'])
 s.zone=1
 assert.ok(!listTasks(r).at(-1).done)
 assert.equal(go('forest').zone,2)
 assert.ok(s.reachedPort&&s.beacon)
 s.reserve.nest=true
 assert.equal(run('').ok,false)
 assert.equal(go('forest').zone,2)
 assert.equal(s.zone,1)
})

test('Sorting clears the board, skipping a throw does not erase real scores',()=>{
 const {r,s,go}=room(1)
 const d=s.postal
 d.crew=['A','B'];d.wrong=2
 go('sort')
 assert.ok(d.sorted&&postScore(d.board,postLayout(d.seed).clues).every(Boolean))
 assert.deepEqual(d.crew,[])
 d.delivery=['+','A','B','','',''];d.stars=1;d.score=[.16]
 r.postFlights=[{id:'A',i:1},{id:'B',i:2}]
 go('letter2')
 assert.deepEqual(r.postFlights,[{id:'B',i:2}])
 assert.deepEqual(d.delivery,['+','+','B','','',''])
 go('letters')
 assert.deepEqual(r.postFlights,[]);assert.deepEqual(d.score,[.16])
 assert.equal(d.stars,1);assert.ok(d.delivery.every(x=>x==='+'))
 assert.ok(!s.alley.loftKey)
})

test('A shortcut through the trade returns every contribution exactly once',()=>{
 const {s,p,q,go,run}=room(1)
 const a=s.alley
 a.coffer=[{owner:'A',k:'nuts'},{owner:'A',k:'nuts'},{owner:'B',k:'bait'}]
 go('Маркиза')
 assert.deepEqual(p.stats.bag,{nuts:3});assert.deepEqual(q.stats.bag,{nuts:1,bait:1})
 assert.deepEqual(a.coffer,[]);assert.ok(a.truce&&a.loftKey)
 assert.ok(!s.postal.sorted)
 assert.equal(run('boss').ok,false)
 assert.equal(a.trust,1);assert.deepEqual(a.deals,['ringKey'])
 go('attic')
 assert.ok(s.postal.sorted&&s.postal.delivery.every(x=>x==='+')&&s.band)
 assert.equal(a.trust,1);assert.equal(p.stats.bag.nuts,3)
})

test('The attic, weather stations and lamp can resume part way through',()=>{
 const {r,s,p,q,go,events,api}=room(1)
 const b=s.attic,l=s.lamp
 b.win=Date.now()+1200;b.crew=[p.id];b.steps=9
 go('attic1')
 assert.equal(b.chapter,1);assert.equal(b.win,0)
 assert.deepEqual(b.active,level(b.seed,1).start);assert.deepEqual(b.best,[9])
 assert.deepEqual(b.crew,[p.id])
 go('attic')
 assert.ok(seated(level(b.seed,2),b.active));assert.deepEqual(b.crew,[])
 r.wx=[vaneStart(0,s,Date.now()),vaneStart(1,s,Date.now()),null]
 r.wx[0].crew=[p.id];r.wx[1].crew=[q.id];p.hand={dir:1};q.hand={dir:0}
 go('wind1')
 assert.ok(!api.wx.busy(r,p)&&api.wx.busy(r,q))
 assert.equal(events.at(-1).t,'wx')
 assert.ok(!s.vanes[1]&&!p.hand&&q.hand)
 l.crew=[q.id];l.win=Date.now()+1222
 go('lens2')
 assert.deepEqual(s.weather.beats,windCounts)
 assert.deepEqual(s.headings,s.direction)
 assert.ok(!api.wx.busy(r,q)&&!s.beacon)
 assert.equal(l.stage,2);assert.equal(l.mask,lamp(l.seed,2).start);assert.equal(l.win,0)
 go('маяк')
 assert.ok(s.beacon&&align(lamp(l.seed,2),l.mask))
 assert.deepEqual(l.crew,[])
 s.rings=2
 go('ship')
 assert.equal(s.rings,rings.length);assert.ok(s.reachedPort)
 assert.equal(s.reached,2);assert.equal(go('').zone,2)
})

test('A camera or a temple relief can be skipped independently and resumed',()=>{
 const {s,p,q,go}=room(2)
 const o=s.reserve,d=o.island
 p.cameraTripod={i:0};q.cameraTripod={i:1}
 go('photo2')
 assert.ok(o.nest&&o.shrine&&p.cameraTripod&&!q.cameraTripod)
 assert.deepEqual(o.observed,[0,3,0])
 go('photos')
 assert.ok(!p.cameraTripod)
 d.moves=9;d.hints=2;d.actors=['A'];d.crew=['A'];d.flash=Date.now()+1660
 go('temple2')
 assert.equal(d.stage,2);assert.deepEqual(d.paths,newRelief(o.seed,2))
 assert.equal(d.flash,0);assert.deepEqual(d.best[0],[9,2,1]);assert.deepEqual(d.crew,['A'])
 go('temple')
 assert.ok(s.temple&&!o.log)
 assert.deepEqual(d.crew,[]);assert.deepEqual(d.paths,[])
 assert.equal(d.best.reduce((v,k)=>v+k[0],0),9)
})

test('Radio and bag are independent, lessons clean up multiplayer holds',()=>{
 const {s,go}=room(2)
 const o=s.reserve
 go('radio2')
 assert.ok(o.log&&!o.straps&&!o.transmit)
 assert.deepEqual(o.receiver.knobs,carrier(o.seed,2).start)
 o.receiver.crew=['A','B'];o.receiver.lock=Date.now()+777
 go('radio')
 assert.ok(o.transmit&&!o.sling)
 assert.ok(dialDiff(carrier(o.seed,2),o.receiver.knobs).done)
 assert.deepEqual(o.receiver.crew,[]);assert.equal(o.receiver.lock,0)
 go('ropes')
 assert.ok(o.opened&&o.drop&&o.straps===7&&!o.sling)
 go('bag')
 assert.ok(equipped(o)&&o.opened<=o.drop&&o.drop<o.sling)
 Object.assign(o,{train:1,lesson:1,gesture:4,tutors:['A','B'],startCall:Date.now()})
 go('lesson')
 assert.equal(o.train,2);assert.equal(o.lesson,3)
 assert.ok(!o.startCall&&!o.gesture&&!o.departed&&!o.stops)
 assert.deepEqual(o.tutors,[])
 const other=room(2)
 other.go('сумка')
 assert.ok(other.s.reserve.sling&&!other.s.reserve.transmit)
})

test('A partial escort can be finished by real play with no duplicate arrival',()=>{
 const {s,r,p,go,api}=room(2)
 const o=s.reserve
 go('leg2')
 assert.ok(equipped(o)&&o.train===2&&o.stops===2)
 Object.assign(o,{departed:Date.now(),echoes:['A'],leader:'A'})
 go('escort')
 const now=Date.now()
 api.homing.tick(r,now+28000)
 assert.equal(o.stops,seats);assert.equal(o.bestCalls,1)
 assert.equal(o.progressCalls.length,seats);assert.equal(o.progressCalls[2],1)
 assert.ok(!o.departed&&!o.calm&&!s.finished)
 assert.deepEqual(travel(o,now).p,perchAt(seats))
 o.arrived=now-2000;p.p=perchAt(seats)
 api.homing.packet(r,p,{t:'action',a:'call'})
 assert.ok(s.finished&&s.end>=s.start)
 assert.ok(listTasks(r).every(t=>t.done))
})

test('A final skip is isolated from other rooms and shared seeded boards',()=>{
 const {s,r,go,run}=room(2)
 const other=room(2)
 other.s.reserve.seed=s.reserve.seed
 const saved=structuredClone(other.s)
 go('finish')
 const end=s.end
 assert.ok(s.finished&&s.reserve.homeCrew.length===1&&s.reserve.stops===seats)
 assert.equal(run('finish').ok,false);assert.equal(r.s.end,end)
 assert.deepEqual(other.s,saved)
 assert.doesNotThrow(()=>JSON.stringify(s))
})

test('Teleporting to an open balcony never bypasses the navigation story',()=>{
 for(const id of ['exit','city']){
   const {s,r,go}=room()
   s.open=s.window=true;s.escape.bal.stages=3
   s.reached=2;s.route='Балкон'
   const rows=listTasks(r)
   assert.ok(!rows.at(-2).done&&!rows.at(-1).done)
   const out=go(id)
   assert.equal(out.zone,id==='city'?1:undefined)
   assert.ok(s.escape.ready&&s.escape.decoded&&s.escape.count===3)
   assert.ok(!s.handle&&!s.power) // The alternate opening must survive.
 }
})

test('A team can solve the real coupled clock immediately after skipping the map',()=>{
 const {s,r,go,p,q,api}=room()
 const x=s.escape,escape=require('../src/escapeHost.cjs')(api)
 const {clockSteps}=require('../src/escapeRules.js')
 x.stations={A:'escapeClock',B:'escapePC'}
 go('комп')
 const play=(player,a,v)=>escape.packet(r,player,{t:'escape',id:x.stations[player.id],a,v})
 const turns=clockSteps(x.hands,clockOf(x.seed).target)
 for(let i=0;i<turns.length;i++){
   for(let j=0;j<Math.abs(turns[i]);j++)play(i?q:p,'turn',[i,Math.sign(turns[i])])
 }
 play(p,'wind')
 assert.ok(x.wind&&!x.ready)
 play(q,'wind')
 assert.ok(x.ready&&!x.wind&&!x.wound.length)
})

test('One roof or one ring can be targeted without finishing the entire set',()=>{
 const {s,go,run}=room(1)
 go('отель')
 assert.deepEqual(s.vanes,[false,true,false])
 assert.equal(run('vane1').ok,false)
 assert.equal(run('флюгер 2').ok,false)
 go('ring3')
 assert.equal(s.rings,3);assert.ok(s.beacon)
 assert.equal(run('кольцо1').ok,false)
 assert.equal(s.rings,3)
 go('')
 assert.equal(s.rings,rings.length);assert.ok(!s.reachedPort)
})

