import * as T from 'three'
import {V,PI,TAU,group,dispose} from './geo'
import {Bird} from './birds'
import {wear} from './attire'
import {paintBird} from './pigment'
import {clamp} from './shared'
import {trackLine,courses,aim,olives,launchX,maxY,potX} from './escapePlatterRules.js'
import {kitchenTable,shade} from './escapePlatterArt'
const {sin,cos}=Math,{damp}=T.MathUtils
export function platterView(ctx){
 const {g}=ctx
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,2.5,-2.5,.04,100)
 scene.environment=g.world.scene.environment;scene.environmentIntensity=.92
 scene.background=new T.Color(0x1e1112)
 const dome=new T.HemisphereLight(0xffebcc,0x527080,.86)
 const sun=new T.DirectionalLight(0xffe6c5,2.58)
 sun.position.set(-2.25,-3.06,8.66);sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.000115;sun.shadow.normalBias=.0028
 Object.assign(sun.shadow.camera,{left:-5.3,right:5.3,bottom:-3.2,top:3.2,near:1,far:17})
 sun.shadow.camera.updateProjectionMatrix()
 const fill=new T.DirectionalLight(0xb8d9ff,1.33);fill.position.set(.41,.87,.25)
 const fire=new T.PointLight(0xff994c,1.24,3.62,1.6)
 fire.position.set(3.36,0,1.16)
 scene.add(cam,dome,sun,fill,fire)
 const table=kitchenTable(scene),actors=[group(scene,-4.14,0,.276),group(scene,4.18,0,.262)]
 const wings=actors.map((parent,k)=>{
  shade(parent,0,0,-.21,.796,.782,.6)
  const base=group(parent)
  base.rotation.x=PI*.5
  return {base,actor:null,sig:'',seat:k}
 })
 const board=new T.Plane(V(0,0,1),-.34)
 const ray=new T.Raycaster(),hit=V()
 function pointer(clientX,clientY){
  ray.setFromCamera(new T.Vector2(clientX/innerWidth*2-1,1-clientY/innerHeight*2),cam)
  ray.ray.intersectPlane(board,hit)
  return clamp(hit.y,-maxY,maxY)
 }
 function resize(){
  const h=innerHeight,w=innerWidth,ratio=w/h
  const margin=Math.min(h*.25,h<640?83:92)
  const hh=Math.max(4.76/ratio,2.346/(1-margin*2/h)),hw=hh*ratio
  cam.left=-hw;cam.right=hw;cam.top=hh;cam.bottom=-hh
  cam.position.set(0,-4.22,13.67);cam.lookAt(0,0,.075)
  cam.updateProjectionMatrix()
 }
 function loadPlayers(roles){
  for(const right of wings){
   const k=right.seat,id=roles[k],p=g.players.get(id)
   if(!p)continue
   const b=p.bird??p.b??0,key=id+'.'+b+'.'+p.skin+'.'+p.hat
   if(key===right.sig)continue
   right.actor?.dispose()
   const bird=new Bird(right.base,b,p.skin||0)
   wear(bird,p.hat||0);paintBird(bird,p.art)
   bird.obj.scale.setScalar(b===2?3.45:b===1?3.34:b===5?2.48:2.72)
   bird.obj.rotation.y=k===0?-PI*.5:PI*.5
   right.sig=key;right.actor=bird
  }
 }
 let previous=0,x=0,y=0,lastId=-1,lastFood=-1,pot=0,shake=0,sign=0
 let latest=0,lit=0,px=0,py=0,lift=.28
 function event(ev,t){
  if(ev==='toss')wings[0].actor?.move('peck',t)
  if(['caught','wrong','miss'].includes(ev)){
   wings[1].actor?.move(ev==='caught'?'call':'shake',t)
   shake=t;sign=ev==='caught'?1:-1
  }
 }
 function update(ctx,m,t,dt){
  const {x:s,g}=ctx,d=s.platter,level=d.level
  const now=g.t
  resize();loadPlayers(d.roles)
  const lag=clamp(t-m.elapsed,0,.105)
  const spot=m.y+lag*m.v
  pot=damp(pot,clamp(spot,-maxY,maxY),29,dt)
  const jiggle=shake?sign*clamp(1-(now-shake)*2,0,1):0
  actors[1].position.y=pot
  table.root.position.y=pot
  table.root.rotation.z=.143*jiggle*sin((now-shake)*22)
  table.root.position.z=.075+Math.max(0,jiggle)*.103
  fire.position.y=pot
  table.heat(now)
  for(let i=0;i<table.bits.length;i++){
   const pile=table.bits[i]
   pile.visible=i<Math.min(6,m.done)
   if(pile.visible)for(let j=0;j<3;j++)pile.children[j].visible=j===(m.bowl?.[i]??i%3)
  }
  for(let i=0;i<2;i++){
   const actor=wings[i].actor
   if(!actor)continue
   actor.update(now,dt,false,false,false,(i?.092:-.076)+.05*sin(now*2.5+i),.03*sin(now*1.5),0,0)
  }
  table.vinyl.rotation.z=-now*3.491
  table.needle.rotation.z=aim(level,t)
  const food=m.food
  const bumpers=olives(level,t)
  for(let i=0;i<table.posts.length;i++){
   const q=table.posts[i],pos=bumpers[i]
   q.visible=!!pos
   if(!q.visible)continue
   const gone=food&&food.mask&(1<<i)
   q.position.set(pos.x,pos.y,damp(q.position.z,gone?-.54:0,23,dt))
   q.scale.setScalar(pos.r/.33)
   q.rotation.z=now*(i%2?1.15:-1.09)
  }
  const path=!food&&d.roles[0]===g.id?trackLine(level,t,courses[level].preview):[]
  for(let i=0;i<table.dots.length;i++){
   const q=table.dots[i],k=Math.floor(i*Math.max(1,path.length/table.dots.length))
   q.visible=k<path.length
   if(q.visible)q.position.set(path[k].x,path[k].y,.144)
  }
  if(food){
   const tx=food.x+food.vx*lag,ty=clamp(food.y+food.vy*lag,-1.82,1.82)
   if(food.id!==lastId){lastId=food.id;x=food.x;y=food.y;lift=.36}
   x=damp(x,tx,39,dt);y=damp(y,ty,39,dt)
   lastFood=food.k;latest=now
   lift=.258+sin(Math.min(1,(food.age||0)*.8)*PI)*.27
  }
  const active=!!food||now-latest<.17
  table.shadow.visible=active
  table.shadow.position.x=x;table.shadow.position.y=y
  table.shadow.material.opacity=food?.78-lift*.74:.23
  for(let i=0;i<table.fruit.length;i++){
   const obj=table.fruit[i]
   obj.visible=lastFood===i&&active
   if(obj.visible){
    const tail=food?0:clamp((now-latest)/.17,0,1)
    obj.position.set(x+tail*.171,y,lift+tail*.14)
    obj.scale.setScalar(1-tail)
    obj.rotation.z=now*3.8
    obj.rotation.x=.164*sin(now*4.1)
   }
  }
 }
 return {scene,cam,event,update,pointer,dispose(){
  for(const part of wings)part.actor?.dispose()
  scene.environment=null;sun.shadow.dispose()
  dispose(scene)
 }}
}
