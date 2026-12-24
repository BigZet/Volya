import * as T from 'three'
import {V,PI,group,ao,dispose,glow,tex,canvasTex} from './geo'
import {Bird,firstPerson} from './birds'
import {wear} from './attire'
import {paintBird} from './pigment'
import {clamp} from './shared'
import {prefs} from './ui'
import {sfx} from './sound'
import {random32,mod} from './escapeRules.js'
import {ductOf,blades,gateOf} from './escapeShaftRules.js'
import {createTiles,size,center} from './escapeDuctArt'

const yaw0=face=>-PI*.5*face
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const diff=(a,b)=>angle(a-b)
function floating(g,seed){
 const rng=random32(seed+901)
 const dots=new T.BufferGeometry()
 const xyz=new Float32Array(580*3)
 for(let i=0;i<xyz.length;i+=3){
  xyz[i]=(rng()-.5)*7;xyz[i+1]=rng()*1.89;xyz[i+2]=(rng()-.5)*7
 }
 dots.setAttribute('position',new T.BufferAttribute(xyz,3))
 const fleck=tex('v17Dust',()=>canvasTex(32,32,c=>{
  const mat=c.createRadialGradient(16,16,0,16,16,15)
  mat.addColorStop(0,'#fff');mat.addColorStop(.3,'#ffffffa8');mat.addColorStop(1,'#ffffff00')
  c.fillStyle=mat;c.fillRect(0,0,32,32)
 }))
 const dot=new T.PointsMaterial({map:fleck,color:0xffdfaa,opacity:.47,transparent:true,size:.016,depthWrite:false,blending:T.AdditiveBlending})
 const dust=new T.Points(dots,dot)
 g.add(dust)
 return dust
}
function light(scene,color,power,range){
 const lamp=new T.PointLight(color,power,range,1.38)
 scene.add(lamp)
 return lamp
}
export function tunnel(ctx){
 const {x,g}=ctx,d=x.duct,maze=ductOf(x.seed)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(71,1,.018,42)
 scene.background=new T.Color(0x10181b)
 scene.fog=new T.FogExp2(0x132022,.139)
 scene.add(cam)
 // The shaft replaces the normal world for this client in the same
 // WebGLRenderer render call. No additional canvas or reflection pass.
 const tiles=createTiles(scene,maze,x.seed)
 const skylight=new T.HemisphereLight(0xc7e6ff,0x8e705d,.83)
 scene.add(skylight)
 const lamp=light(scene,0xffce90,3.82,4.9)
 const cold=light(scene,0x8cdaff,4.4,6.73)
 const far=light(scene,0xff9656,3.89,7.18)
 const torch=new T.SpotLight(0xffecd1,3.15,5.2,1.06,.95,1.66)
 torch.castShadow=false
 scene.add(torch,torch.target)
 const dust=floating(scene,x.seed)
 let bill=null,actor=null,shadow=null,bird=-1,skin=-1,hat=-1
 let steps=d.step,cell=d.cell,last=cell,yaw=yaw0(d.face)
 let base=center(cell),target=base.clone(),pos=base.clone(),heading=yaw,aim=yaw,turnFrom=yaw
 yaw=0
 let start=g.t-.9,motion=.39,baffle=-1,latest=-1,going=false,previous=-1
 let third=!!ctx.local.third,once=false,lastTime=g.t,slide=0
 tiles.crop(cell)
 function dress(){
  if(bird!==g.b||skin!==g.skin||hat!==g.hat){
   actor?.dispose();if(bill)dispose(bill)
   actor=null;bill=null;bird=g.b;skin=g.skin;hat=g.hat
  }
  if(!third&&!bill)bill=firstPerson(cam,bird,skin)
  if(third&&!actor){
   actor=new Bird(scene,bird,skin)
   wear(actor,g.hat||0);paintBird(actor,g.art)
   shadow??=ao(scene,0,.006,0,.48,.36,.77)
  }
  if(bill)bill.visible=!third
  if(actor){actor.obj.visible=third;shadow.visible=third}
 }
 function sync(d){
  if(steps===d.step&&cell===d.cell&&Math.abs(diff(aim,yaw0(d.face)))<.002)return
  last=cell;cell=d.cell
  steps=d.step
  going=last!==cell
  baffle=going?gateOf(maze,last,cell):-1
  base.copy(pos);target.copy(center(cell))
  turnFrom=heading;aim=yaw0(d.face);yaw=diff(aim,turnFrom)
  motion=going?.423:.293
  start=g.t
  if(going)tiles.crop(cell,last)
  sfx(going?'step':'tick',bird,going?.73:.24)
 }
 function update(ctx,dt){
  const {x,g,local:l}=ctx,d=x.duct,t=g.t,now=g.now()
  sync(d)
  third=!!l.third
  dress()
  dt=clamp(t-lastTime,0,.08);lastTime=t
  const turn=clamp((t-start)/motion,0,1),u=turn*turn*(3-2*turn)
  const moving=going&&turn<1
  const stomp=moving?Math.sin(turn*PI*3)**2:0
  const bob=prefs.sway?.033*stomp+.0055*Math.sin(t*3.13):0
  const sweep=prefs.sway?Math.sin(turn*PI):0
  const wind=prefs.sway?Math.max(0,(l.gust??0)-t)*Math.sin(t*49)*.126:0
  pos.lerpVectors(base,target,u)
  heading=turnFrom+yaw*u
  const front=V(-Math.sin(heading),0,-Math.cos(heading)),right=V(Math.cos(heading),0,-Math.sin(heading))
  if(actor&&third){
   actor.obj.position.copy(pos);actor.obj.position.y=.035+(moving?.127*Math.sin(PI*turn):0)
   const k=bird===2?1.26:bird===1?1.2:bird===0?1.02:1.11
   actor.obj.scale.setScalar(k)
   actor.obj.rotation.y=heading
   const steering=-Math.sin(2*PI*turn)*.063
   actor.update(t,dt,false,moving,false,moving?.14*Math.cos(PI*turn):0,steering,0,0)
   shadow.position.copy(pos);shadow.position.y=.037
  }
  const elapsed=latest<0?999:t-latest
  if(bill&&!third)bill.userData.animate?.({drive:{phase:0},glide:0,land:0,fly:0,pitch:0,lean:0},t,elapsed,prefs.sway)
  if(bill&&!third&&bird!==5)bill.position.y=.011
  if(cam.aspect!==g.cam.aspect){cam.aspect=g.cam.aspect;cam.updateProjectionMatrix()}
  cam.position.copy(pos).addScaledVector(front,third?-.964:-.077)
  cam.position.y=(third?.797:.866)+bob+wind
  if(!third&&moving)cam.position.addScaledVector(right,.025*Math.sin(turn*PI*3))
  cam.rotation.set((third?-.327:-.013)+wind,heading,wind*.5+sweep*(going?.009:yaw*.028),'YXZ')
  if(previous!==d.done){tiles.toggle(d.done);previous=d.done}
  for(let i=0;i<maze.gates.length;i++){
   const phase=blades(x.seed,i,now,d.boost)
   const passing=i===baffle&&(t-start)<.85
   tiles.rotate(i,phase.angle,phase.go||passing,once?dt:.5)
  }
  lamp.position.copy(pos).addScaledVector(front,-.54).addScaledVector(right,.219)
  lamp.position.y=1.24+.13*Math.sin(.88*t)
  cold.position.copy(pos).addScaledVector(front,1.763).addScaledVector(right,-.773);cold.position.y=1.562
  far.position.copy(pos).addScaledVector(front,5.02).addScaledVector(right,.31);far.position.y=.653
  torch.position.copy(cam.position).addScaledVector(right,-.22)
  torch.target.position.copy(pos).addScaledVector(front,1.982)
  torch.target.position.y=.95+.093*Math.sin(t*1.26)
  dust.position.copy(pos).addScaledVector(right,.14*Math.sin(t*.69));dust.position.y=.085*Math.sin(t*.91)
  dust.rotation.y=t*.052
  tiles.mouse(t)
  once=true
 }
 return {scene,cam,update,poke(){latest=g.t},destroy(){actor?.dispose();dispose(scene)}}
}
