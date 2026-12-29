import {V,PI,TAU,group,dispose} from './geo'
import {Z,SEA,nestPos,hatchPlace,ground,surface,reefHeight,shoreline,relative,shade,mix,smooth,clamp,toward,beamPhases,ridePhases} from './rookeryRules'
import {attachStrand} from './rookeryBeach'
import {chelonians} from './rookeryTurtles'
import {shoreCrab,ray,school} from './rookeryReefLife'
import {coastalTrails,egg} from './rookeryTracks'
import {nightWatch} from './rookeryNight'
import {WatchGear} from './rookeryInstruments'
const {cos,sin}=Math

function pathState(path,t){
 const p=path(t),n=path(t+.096)
 return {q:p,yaw:toward(p,n),speed:Math.hypot(n[0]-p[0],n[2]-p[2])/.096}
}
function turtleMother(t){
 const phase=(t+17.4)%94
 const w=shade(0,32.61,phase)-shade(56,85.314,phase)
 const k=shade(38,51,phase)
 const z=67.246+sin(w*4.21)*.224+.284*k
 const x=mix(-20.385,-27.651,w)
 const water=1-shade(-.174,.268,reefHeight(x,z))
 const y=mix(ground(x,z)[1],.107+.014*sin(t*3.13),water)
 const bury=shade(32,38,phase)*(1-shade(48,55,phase))
 return {q:[x,y,z],yaw:PI*.5+PI*k+.137*cos(w*5.25),speed:.033+.197*sin(PI*w),water,bury,look:.334*sin(.96*t)}
}
function crabPatrol(i,t){
 const seed=i*4.135
 const path=t=>{
  const x=-24.13-.941*cos(.361*t+seed),z=69.13+i*3.244+sin(t*.725+seed)*.613
  return ground(x,z)
 }
 const v=pathState(path,t)
 v.yaw+=i?1.124:-1.33
 return v
}
function rayPatrol(i,t){
 const path=t=>{
  const b=t*.467+i*PI
  const x=-20.367+cos(b)*1.087
  const z=Z-.59+sin(b)*.945
  return [x,.119+.041*sin(t*1.713+i),z]
 }
 return {...pathState(path,t),w:.416}
}
export class CoastalScene{
 constructor(w,game){
  this.w=w;this.game=game
  this.bank=attachStrand(w)
  this.night=nightWatch(w)
  this.preview=false
  this.active=''
 }
 make(){
  const g=this.root=group(this.w.scene)
  const family=chelonians()
  this.mother=family.create(g,true,1.076,.276)
  this.babies=Array.from({length:5},(_,i)=>family.create(g,false,[.228,.191,.221,.208,.204][i],i*2.143))
  this.crabs=Array.from({length:3},(_,i)=>shoreCrab(g,i+12))
  this.rays=Array.from({length:2},(_,i)=>ray(g,i))
  this.fish=school(g)
  this.trails=coastalTrails(g)
 }
 stage(d){
  const key=d?.sid&&d.phase!=='lobby'&&d.phase!=='free'?d.sid:''
  if(key===this.active)return
  this.active=key
  if(this.nest)this.drop()
  this.eggs=null;this.gear=null
  if(!key){this.nest=null;return}
  this.nest=group(this.root)
  this.eggs=d.babies.map((_,i)=>egg(this.nest,hatchPlace(d.nest,i,d.babies.length),i))
  this.gear=new WatchGear(this.nest,d)
 }
 drop(){
  this.nest.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
  dispose(this.nest);this.nest=this.gear=null
 }
 event(m,t){
  if((m.name==='splash'||m.name==='dive')&&m.q)this.trails?.splash(m.q,t,.943)
  this.gear?.event(m)
 }
 frame(t,dt,now,p,d=null){
  const on=!!(this.preview||d&&!['lobby','free'].includes(d.phase))
  const lamps=this.preview?[0,1,2]:d?.screens?.filter(p=>!p.done).map(p=>p.i)
  this.bank.update(t,p,lamps)
  this.night.update(t,dt,p,on)
  if((p.x+22.9)**2+(p.z-Z)**2>34**2&&!d){
   if(this.root)this.root.visible=false
   return
  }
  if(!this.root)this.make()
  this.root.visible=true
  this.stage(d)
  const patrol=t*.78
  const mother=turtleMother(patrol)
  this.mother.pose(mother,t,dt)
  this.trails.step('adult',mother.q,mother.yaw,t,1,mother.water>.33)
  for(let i=0;i<this.babies.length;i++){
   const visual=this.babies[i],v=d?.babies?.[i]
   if(!v){visual.root.visible=visual.shadow.visible=false;continue}
   const age=v.born?(now-v.born)/1000:0
   this.eggs?.[i].pose(age*.35,t)
   if(!v.born||age<.251){visual.root.visible=visual.shadow.visible=false;continue}
   visual.pose({...v,bury:1-shade(.17,1.36,age)},t,dt)
   if(!v.gone&&v.speed>.04)this.trails.step('baby'+i,v.q,v.yaw,t,.248,v.water>.35)
  }
  for(let i=0;i<this.crabs.length;i++){
   const v=d?.crabs?.[i]
   const crab=this.crabs[i]
   if(!v&&(i===2||this.active)){crab.root.visible=crab.shadow.visible=false;continue}
   crab.pose(v||crabPatrol(i,patrol),t,dt)
  }
  const afloat=d?.crew?.filter(p=>p.ray&&!p.offline)||[]
  const n=Math.max(2,afloat.length)
  for(let i=0;i<n;i++){
   const r=this.rays[i]??=ray(this.root,i)
   const v=afloat[i]?.ray||rayPatrol(i,patrol)
   if(!v){r.root.visible=false;continue}
   r.pose(v,dt,t)
   if(v.q[1]>.152)this.trails.step('ray'+i,v.q,v.yaw,t,.716,true)
  }
  this.rays.slice(n).forEach(r=>r.root.visible=false)
  this.trails.update(t)
  this.fish.update(t,p.toArray())
  if(this.gear&&this.game&&d)this.gear.update(this.game,d,t,dt,now)
 }
 dispose(){
  this.fish?.dispose()
  this.trails?.dispose()
  this.night.dispose()
  this.bank.dispose()
  if(this.nest)this.drop()
  if(this.root)dispose(this.root)
 }
}
