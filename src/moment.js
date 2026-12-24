import * as T from 'three'
import {PI,V,mix,group,mat,rod,oval,dispose,pack} from './geo'
import {clamp,pairWin} from './shared'
import {wrap} from './flight'
import {I,K,safe} from './ui'
import {sfx} from './sound'

const ramp=(a,b,n)=>{let t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t)}
const track=(v,dx,dy,dz)=>V(v[0]+dx,v[1]+dy,v[2]+dz)
const blocks=[
 {p:[.461,1.48,-3.853],offset:[.503,0,0],yaw:s=>s*.251,icon:'wind',len:3.7,
  cam:[1.062,2.002,-1.667],end:[.122,2.29,-1.949],look:[.441,1.966,-3.818],fov:43},
 {p:[-2.516,2.114,3.936],offset:[.305,0,0],yaw:s=>s*1.263,icon:'birdhouse',len:5.63,
  cam:[-2.792,2.722,2.748],end:[-2.322,2.534,2.979],look:[-2.516,2.25,3.961],fov:36},
 {p:[-2.047,1.1195,-3.967],offset:[.094,0,0],yaw:s=>s*1.913,icon:'heart',len:5.73,
  cam:[-1.824,1.443,-2.881],end:[-2.155,1.343,-3.168],look:[-2.047,1.335,-3.987],fov:36.25},
 {p:[-4.859,.7705,-1.318],offset:[0,0,.218],yaw:s=>-PI/2+s*.586,icon:'music',len:5.51,
  cam:[-3.831,1.365,-1.523],end:[-3.906,1.219,-1.054],look:[-4.876,.913,-1.325],fov:37},
 {p:[4.851,1.005,-.788],offset:[0,0,.25],yaw:s=>-PI/2+s*.904,icon:'drum',len:4.73,
  cam:[3.731,1.557,-.393],end:[3.705,1.464,-1.039],look:[4.928,1.169,-.739],fov:36},
 {p:[-4.883,.924,2.637],offset:[0,0,.22],yaw:s=>-PI/2+s*1.391,icon:'wrench',len:4.1,
  cam:[-3.775,1.364,2.422],end:[-3.896,1.294,2.854],look:[-4.878,1.08,2.637],fov:37}
]
const actions=[
 [[.33,'flap',0],[1.82,'call',-1],[2.22,'call',1]],
 [[1,'peck',-1],[1.54,'peck',1],[2.33,'peck',-1],[2.9,'peck',1],[3.546,'peck',-1],[4.05,'call',1],[4.65,'heart',0]],
 [[1.37,'call',1],[2.54,'heart',0],[3.84,'call',-1],[4.73,'heart',0]],
 [[.83,'dance',0],[1.02,'call',-1],[2.15,'call',1],[3.42,'call',-1],[4.77,'call',1]],
 [[.97,'peck',-1],[1.32,'peck',1],[1.722,'peck',-1],[1.953,'peck',1],[2.29,'peck',-1],[2.71,'peck',1],[3.12,'peck',-1],[3.43,'peck',1],[3.77,'peck',0],[4,'call',0]],
 [[.89,'peck',-1],[1.57,'peck',1],[2.4,'dance',0],[3.12,'call',1]]
]
function sprig(scene){
 let g=group(scene)
 const m=mat(0x794124,.87),l=mat(0x85ac42,.74)
 rod(g,[-.082,0,0],[.063,.005,.006],.0027,m,8,.0015)
 rod(g,[.034,.004,.006],[.055,.023,.016],.0014,m,8,.0006)
 let leaf=oval(g,.059,.025,.016,.016,.004,.007,l,10)
 leaf.rotation.z=.53
 pack(g)
 return g
}
// All clients play the same gestures. The two participants fly onto the
// actual perch, so observers and reconnecting players keep the right pose.
export class Moment{
 constructor(g,m){
  this.g=g
  this.players=[g.players.get(m.id),g.players.get(m.data)]
  this.b=this.players[0]?.bird
  const cfg=this.cfg=blocks[this.b]
  if(!cfg||g.s.zone||this.players.some(p=>!p?.actor||p.bird!==this.b)){this.ended=true;return}
  this.start=m.sync||g.now();this.cue=0;this.time=0
  this.slot=m.id===g.id?-1:m.data===g.id?1:0
  this.locals=this.slot!==0&&!g.dialog&&!g.story
  if(this.b===1)this.sticks=this.players.map(()=>sprig(g.world.scene))
  if(this.locals){
   const f=g.flight
   this.from=f.p.clone();this.initialYaw=f.yaw
   this.lastLens=g.cam.fov;this.position=f.p.clone()
   this.local=g.players.get(g.id)
   this.mark=V(...cfg.p).addScaledVector(V(...cfg.offset),this.slot)
   g.keys.clear();g.sense=false;g.drag=0;g.swipe=null;g.touchF=g.touchX=0
   g.story=this
   const el=document.createElement('div')
   el.className='momentFrame'
   el.innerHTML='<div class="duet-title"><span>'+I(cfg.icon,15)+this.players.map(p=>safe(p.name)).join(' &amp; ')+'</span><b>'+pairWin[this.b]+'</b></div><button class="skip" data-do="skip">'+K('E')+' Продолжить</button>'
   g.overlay.root.append(el);g.overlay.root.classList.add('duet')
   this.frame=el
  }
 }
 pose(){
  let {g,b,players,slot,cfg}=this
  const age=this.time=clamp((g.now()-this.start)/1000,0,cfg.len)
  if(g.s.zone||players.some(p=>!g.players.has(p.id)||!p.actor||p.bird!==b)){this.end();return}
  if(this.locals){
   const f=g.flight
   let x=ramp(0,.863,age)
   this.position.lerpVectors(this.from,this.mark,x)
   this.position.y+=.236*Math.sin(PI*x)
   let yaw=cfg.yaw(slot)
   if(b===0){
    this.position.y+=.534*ramp(.5,1.62,age)-.301*ramp(2.2,3.64,age)
    this.position.z+=.18*Math.sin(Math.PI*age/cfg.len)
    yaw+=slot*.53*Math.sin(PI*age/cfg.len)
   }else if(b===2){
    let snuggle=ramp(1.84,2.76,age)-ramp(4.1,4.99,age)
    this.position.x-=slot*snuggle*.016
    yaw-=slot*.382*snuggle
   }
   f.p.copy(this.position);f.v.set(0,0,0)
   f.yaw=f.heading=this.initialYaw+wrap(yaw-this.initialYaw)*ramp(0,.77,age)
   f.pitch=0;f.lean=0;f.walk=false;f.fast=false;f.fly=x<1||b===0;f.glide=0;f.dash=f.rise=0
   f.land=b===0?0:ramp(.26,.78,age)*(1-ramp(.81,1.18,age));f.ground=f.below()
  }
  for(let [i,p] of players.entries()){
   let a=p.actor
   if(!a.target)continue
   let side=i?1:-1,toFriend=Math.sin(5.256*age+side*.742)
   a.next=g.t+.207
   if(b===2){
    let lean=ramp(1.71,2.57,age)-ramp(4.06,5.01,age)
    a.target=[-.118+.085*toFriend+.176*lean,side*(-.029-.21*lean+.062*toFriend),-.21*side*lean+.1*toFriend]
   }else if(b===1)a.target=[-.229+.155*ramp(3.5,4.25,age),.15*side,.08*toFriend]
   else if(b===4)a.target=[-.14,.114*side,.129*toFriend]
   else a.target=[.093*toFriend,side*.324*toFriend,.067*Math.sin(5*age)]
  }
  while(this.cue<actions[b].length&&age>=actions[b][this.cue][0]){
   const [at,key,d]=actions[b][this.cue++]
   if(age-at>.33)continue
   for(let [i,p] of players.entries())if(!d||d===(i?1:-1)){
    p.actor.move(key,g.t)
    let dist=p.actor.obj.position.distanceTo(g.flight.p)
    if(key==='peck'&&dist<4)sfx(b===4?'bell':'peck',(this.cue+i)%3,b===4?.75:.55)
    if(key==='call'&&dist<5)sfx('call',b,b===3?.78:.42)
    if(key==='heart'||key==='call'&&b===3)g.effects.burst(p.actor.obj.position,b===3?'note':'heart',b,b===2?3:4,b===2?.48:.704)
   }
  }
  if(age>=cfg.len)this.end()
 }
 camera(){
  const {g,cfg,time}=this,{cam,flight}=g
  let v=time/cfg.len
  const delta=.24*v+.76*ramp(0,1,v)
  flight.subject=true
  g.bill.visible=false
  cam.position.lerpVectors(V(...cfg.cam),V(...cfg.end),delta)
  cam.lookAt(track(cfg.look,0,this.b===0?-.142+.172*Math.sin(PI*v):-.032*delta,0))
  cam.fov=cfg.fov+(1-ramp(.03,.98,v))*1.74+clamp(1.26-cam.aspect,0,.94)*42
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 after(){
  if(this.ended||!this.sticks)return
  const {g,time}=this
  const board=g.world.nest
  if(board){
   let s=.08+.92*ramp(1.08,3.98,time)
   board.scale.set(Math.sqrt(s),s,Math.sqrt(s));board.visible=true
   g.world.nestTwigs?.forEach((o,i)=>o.visible=time<1.86+i*.62)
  }
  for(let [i,stick] of this.sticks.entries()){
   let at=1.137+i*.538,place=ramp(at,at+.47,time)
   let a=this.players[i].actor
   if(!a?.jaw)continue
   const tip=a.jaw.localToWorld(V(0,-31,-52))
   stick.position.lerpVectors(tip,V(-2.511,2.256,3.977+(i?.13:-.146)),place)
   stick.position.y+=.057*Math.sin(PI*place)
   stick.rotation.set(.32-place*.3,(i?1:-1)*(1.23-1.04*place),.16)
   stick.visible=time<3.9
  }
 }
 end(){
  if(this.ended)return
  this.ended=true
  const {g}=this
  if(this.sticks){
   this.sticks.forEach(x=>dispose(x))
   if(g.world?.nest)g.world.nest.scale.setScalar(1)
  }
  if(this.locals){
    this.frame?.remove()
    if(g.story===this)g.story=null
    g.overlay.root.classList.remove('duet')
    g.cam.fov=this.lastLens;g.cam.updateProjectionMatrix()
    if(g.flight){g.flight.land=0;g.flight.lean=0;g.flight.arm=.63;g.network()}
  }
 }
}

