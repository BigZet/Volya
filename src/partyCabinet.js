import * as T from 'three'
import {Bird} from './birds'
import {paintBird} from './pigment'
import {wear} from './attire'
import {V,C,ao,group,dispose} from './geo'
import {gameColors,publicBird} from './partyRules.js'
import {safe,I} from './ui'
import {stamp} from './partyArenaView'
import {toward} from './flight'
import {clamp} from './partyTracks.js'

const directions={KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,KeyW:4,Space:4,ArrowUp:4,KeyS:8,ArrowDown:8,KeyX:8}
const block=['KeyV','KeyH','KeyO','KeyN','KeyZ','KeyP','KeyC','KeyR','Tab','KeyY','KeyU','KeyB']
const tmp=V()
export const lerpScalar=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
export const heldBits=keys=>{
 let b=0
 for(const code of keys)b|=directions[code]||0
 return b
}
export function lineBetween(o,x,y,z,X,Y,Z,r){
 tmp.set(X-x,Y-y,Z-z)
 o.position.set((x+X)*.5,(y+Y)*.5,(z+Z)*.5)
 o.scale.set(r||o.scale.x,tmp.length(),r||o.scale.z)
 if(tmp.lengthSq()>1e-10)o.quaternion.setFromUnitVectors(o.up,tmp.normalize())
}
// The small stage uses the existing renderer and the room's environment.
// No second WebGL context, additional shadow pass, or full-screen render target.
export class Cabinet{
 constructor(m){
  this.m=m;this.g=m.g
  this.bodies=[]
  this.keys=new Set()
  this.sent=-1;this.since=0
  this.signal=new AbortController()
 }
 open(className,opts={}){
  const {m,g}=this,h=m.hud
  const scene=this.scene=new T.Scene()
  scene.background=C(opts.background||0x233434)
  scene.environment=g.world.scene.environment
  scene.environmentIntensity=opts.env??.41
  this.cam=new T.PerspectiveCamera(opts.fov||29,1,.04,48)
  this.stage={cam:this.cam,scene}
  this.keyLight=new T.DirectionalLight(opts.key||0xffead0,opts.energy??2)
  this.keyLight.position.set(-2.08,3.8,2.4)
  const rim=new T.DirectionalLight(opts.rim||0xbcd9ff,opts.edge??1.4)
  rim.position.set(1.2,2,-2.61)
  const bounce=new T.HemisphereLight(opts.sky||0xfff0de,opts.ground||0xa66b4c,opts.bounce??1.24)
  scene.add(this.keyLight,rim,bounce)
  const signal=this.signal.signal
  g.canvas.addEventListener('pointerdown',e=>{
   if(!g.dialog&&e.button===0)this.primary?.()
   e.stopImmediatePropagation()
  },{capture:true,signal})
  window.addEventListener('blur',()=>this.idle(),{signal})
  document.addEventListener('visibilitychange',()=>this.idle(),{signal})
  if(g.locked)g.release()
  h.pDetail.className='pDetail pCabinet '+className
  stamp(h.pDetail,'<div class="pGlassFX"></div><div class="pStageActors"></div><div class="pStageNotes"></div>')
  this.fx=h.pDetail.firstElementChild
  this.cast=this.fx.nextElementSibling
  this.notes=this.cast.nextElementSibling
  this.frameBox(4.99,2.74,.77)
 }
 view(){return this.stage}
 before(){return true}
 frameBox(width,height,focusY,focusX=0,slope=.126,z=0){
  const {g,cam}=this,aspect=g.width/g.height
  const h=Math.max(height,width/aspect),dist=h*.5/Math.tan(cam.fov*Math.PI/360)
  if(cam.aspect!==aspect){cam.aspect=aspect;cam.updateProjectionMatrix()}
  cam.position.set(focusX,focusY+dist*slope,dist+z)
  cam.lookAt(focusX,focusY,z);cam.updateMatrixWorld()
 }
 point(x,y,z=0){
  tmp.set(x,y,z).project(this.cam)
  return [Math.round((1+tmp.x)*this.g.width*.5),Math.round((1-tmp.y)*this.g.height*.5)]
 }
 placeLabel(el,x,y,z=0){
  const [u,v]=this.point(x,y,z)
  el.style.transform='translate3d('+u+'px,'+v+'px,0) translate(-50%,-50%)'
 }
 note(classes,content=''){
  const el=document.createElement('div')
  el.className=classes;this.notes.appendChild(el)
  stamp(el,content);return el
 }
 makeBird(u,x,y,z=0,height=.272){
  const {m,g}=this,player=g.players.get(u.id)
  const body=group(this.scene,x,y,z)
  const bird=new Bird(body,u.bird,player?.skin||0)
  if(player){wear(bird,player.hat||0);paintBird(bird,player.art)}
  const tone=gameColors[u.place%6]
  body.scale.setScalar(height/publicBird.height[u.bird])
  body.traverse(o=>{if(o.isMesh)o.castShadow=false})
  const shade=ao(this.scene,x,.002,z,.42,.202,.49)
  const label=document.createElement('div')
  label.className='pFieldPilot'+(u.id===g.id?' isSelf':'')
  label.style.setProperty('--pilot',tone)
  const text=u.id===g.id?'Вы':safe(u.name)
  label.innerHTML='<i></i><b>'+text+'</b><span></span>'
  this.cast.appendChild(label)
  const p={id:u.id,bird,tone,body,shade,label,tag:label.lastElementChild,i:u.place,height,fly:false,foot:0}
  this.bodies.push(p)
  return p
 }
 placeBird(p,motion,dt){
  const {g}=this,u=this.m.a.members[p.i]
  const has=u&&!u.offline&&!u.left&&motion
  p.body.visible=!!has;p.label.hidden=!has;p.shade.visible=!!has
  if(!has)return
  const {x,y,z=0,fly,vx=0,vy=0,face=1,ground=0,tug=false,lay=false,corner=0,still=false}=motion
  p.body.position.set(x,y,z)
  const yaw=-face*(Math.PI*.61+corner)
  p.body.rotation.y=p.first?toward(p.body.rotation.y,yaw,19,dt):yaw
  p.first=true
  if(p.fly&&!fly)p.foot=.182
  p.fly=fly;p.foot=Math.max(0,p.foot-dt)
  const walking=!!(!fly&&!still&&Math.abs(vx)>.12)
  const lean=fly?clamp(-vx*vy*.046,-.2,.2):0
  const pitch=fly?clamp(.19*vy,-.43,.41):tug?-.213:lay?-.34:.076*Math.sin(g.t*3.1+p.i)
  p.bird.update(g.t,dt,!!fly,walking,Math.abs(vx)>1.18,pitch,lean,fly&&vy<-.51?.75:.04,p.foot*4.11)
  const level=clamp(1-(y-ground)*1.75)
  p.shade.visible=level>0
  if(level>0){
   p.shade.position.set(x,ground+.0026,z)
   p.shade.material.opacity=.52*level
   p.shade.scale.set(.55-.16*level,.34-.13*level,1)
  }
  p.labelAt=this.point(x,y+p.height+.093,z+.03)
 }
 layoutNames(){
  // Tinier flocks tend to converge under the exit sign. Place the local
  // name first, then stagger neighbours instead of drawing over each other.
  const used=[]
  const list=this.bodies.filter(b=>!b.label.hidden)
  list.sort((a,b)=>(a.id===this.g.id?-1:b.id===this.g.id?1:a.i-b.i))
  for(const p of list){
   let [x,y]=p.labelAt
   const half=p.id===this.g.id?25:Math.min(60,15+this.m.a.members[p.i].name.length*3.6)
   x=clamp(x,half+8,this.g.width-half-8)
   let pass=0
   while(pass++<7&&used.some(o=>Math.abs(x-o.x)<half+o.half+2&&Math.abs(y-o.y)<23))y-=23
   used.push({x,y,half})
   p.label.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
  }
 }
 startKeys(code,repeat){
  if(Object.hasOwn(directions,code)){
   if(!repeat){this.keys.add(code);this.transmit()}
   return true
  }
  return block.includes(code)
 }
 release(code){
  if(this.keys.delete(code))this.transmit()
 }
 idle(){
  this.keys.clear()
  if(this.sent)this.transmit()
 }
 transmit(){
  const {m,g}=this
  if(m.a?.phase!=='live'){this.sent=-1;return}
  const bits=heldBits(this.keys),now=g.now()
  if(bits!==this.sent||bits&&now-this.since>209){
   this.sent=bits;this.since=now
   m.input('drive',{bits,round:m.a.round})
  }
 }
 updateKeys(){
  if(this.g.locked)this.g.release()
  if(this.g.dialog||document.hidden)this.idle()
  else this.transmit()
 }
 destroy(){
  this.signal.abort()
  for(const p of this.bodies)p.bird.dispose()
  this.bodies=[]
  if(this.scene){this.scene.environment=null;dispose(this.scene)}
 }
}
