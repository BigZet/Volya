const test=require('node:test')
const assert=require('node:assert/strict')
const {testPlaces}=require('../src/testPlaces.js')
const {findPlace,parseCommand,normalizeCommand}=require('../src/commandNames.js')
const {sites,dist,home,rings,vortex}=require('../src/shared.js')
const {CITY_BOUNDS,heightAt,wet,ROAD}=require('../src/nevaPlan.js')

const index=new Map(testPlaces.map(p=>[p.id,p]))

test('Every test destination resolves unambiguously in Russian and English',()=>{
 const names=new Map()
 for(const p of testPlaces){
  assert.match(p.id,/^[а-яё]+$/u)
  assert.ok(p.title.trim()&&p.aliases.some(a=>/^[a-z]+$/.test(a)),p.id)
  for(const a of [p.id,...p.aliases]){
   assert.match(a,/^[a-zа-яё0-9]+$/u)
   const k=normalizeCommand(a)
   assert.ok(!names.has(k),a+' conflicts with '+names.get(k))
   names.set(k,p.id)
   const {name,arg}=parseCommand('/tp   '+a.toUpperCase()+'  ')
   assert.equal(name,'tp')
   assert.equal(findPlace(arg),p,a)
  }
 }
 for(const [english,id] of Object.entries({
  cage:'клетка',home:'квартира',city:'город',post:'почта',captain:'капитан',
  lighthouse:'маяк',ship:'корабль',forest:'лес',chick:'птенец',finale:'финал'
 }))assert.equal(names.get(english),id)
 for(const zone of [0,1,2])assert.ok(testPlaces.filter(d=>d.zone===zone).length>=10)
})

test('Birds have headroom, stay above water and roads, and start outside updrafts',()=>{
 const limits=[[-11.8,0,-6.2,16.5,3.45,4.5],CITY_BOUNDS,[-86,.23,-147,86,55,106]]
 for(const {id,zone,pos,rot} of testPlaces){
  assert.ok([0,1,2].includes(zone),id)
  assert.equal(pos.length,3);assert.equal(rot.length,2)
  assert.ok(pos.concat(rot).every(Number.isFinite),id)
  assert.ok(Math.abs(rot[0])<=Math.PI&&Math.abs(rot[1])<=1.47,id)
  const [x,y,z]=pos,[a,b,c,d,e,f]=limits[zone]
  assert.ok(x>a+.062&&x<d-.062&&z>c+.062&&z<f-.062&&y>=b&&y+.318<=e,id)
  if(zone===0){
   const inCage=Math.abs(x)<1.03&&y>.8&&y<2.62&&z>2.275&&z<4.015
   assert.equal(inCage,id==='клетка'||id==='замок',id)
  }
  if(zone!==1)continue
  assert.ok(y>=heightAt(x,z),id)
  if(wet(x,z))assert.equal(y,({пирс:2.26,корабль:3.65,бриг:3.66,чайки:3.8,тюлень:1.48,невод:30.1,балет:24.031})[id],id)
  else assert.ok(y>ROAD,id)
  for(const [u,v,w,r=3.26,h=9.55] of vortex){
   assert.ok(Math.hypot(x-u,z-w)>=r||Math.abs(y-v)>h+.45,id)
  }
 }
 assert.deepEqual(index.get('клетка').pos,home)
})

test('The initial camera points at the task and the bird can interact from its landing',()=>{
 const targets={
  клетка:'lock', замок:'latch', кухня:'handle', телефон:'phone',
  окно:'window', щиток:'panel', курьер:'bag', шахта:'vent',
  мастерская:'bench', стирка:'escapeWash', компьютер:'escapePC', телескоп:'escapeScope',
  часы:'escapeClock', театр:'escapeFilm', газета:'news', гнездо:'nest',
  город:'chart', почта:'letterpress', магазин:'seller', скейт:'boardPark',
  машинка:'miniCar', качели:'doubleSwing', автобус:'busPier', чердак:'loftBox',
  рынок:'monger', пирс:'fishRod', капитан:'onShoulder', маяк:'optics',
  корабль:'underSail', мафия:'boss', мяч:'fetch', флюгер:'vane0',
  отель:'vane1', обсерватория:'vane2', водопад:'rune', домик:'field0',
  дневник:'tideBook', лагуна:'field1', венец:'field2', храм:'shrineC',
  янтарь:'shrineL', бирюза:'shrineR', сундук:'tideArch', станция:'northLog',
  птенец:'highNest', финал:'tree'
 }
 for(const [id,name] of Object.entries(targets)){
  const p=index.get(id),s=sites[name]
  assert.equal(p.zone,s.zone,id)
  // Z is used to reach a moving bus or a captain's shoulder from nearby.
  const max=['busPier','onShoulder'].includes(name)?7.5:s.reach+.216
  assert.ok(dist(p.pos,s.pos)<max,id)
 }
 const aim=Object.fromEntries(Object.entries(targets).map(([id,name])=>[id,sites[name].pos]))
 aim.кольца=rings[0]
 for(const [id,target] of Object.entries(aim)){
  const {pos,rot:[yaw,pitch]}=index.get(id)
  const gaze=[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]
  for(const eye of [.204*.846,.318*.846]){
   const delta=target.map((n,i)=>n-pos[i]-(i===1?eye:0))
   const cosine=delta.reduce((v,n,i)=>v+n*gaze[i],0)/Math.hypot(...delta)
   assert.ok(cosine>.96,id+' points away from target')
  }
 }
})
