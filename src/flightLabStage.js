import * as T from 'three'
import {V,PI,TAU,grid,stitch,mesh,group,rod,block,mat,ao,pack,textured,dispose} from './geo'
import {PoseTape} from './flightLabTape'
import {RoomView} from './flightLabRoomView'
const {abs,min,max,sin,cos}=Math
const {lerp,smoothstep}=T.MathUtils
const up=V(0,1,0)
const right=V(),rise=V(),p1=V()
export const labAngles=[
 {title:'Профиль',yaw:-PI*.5,pitch:.044},
 {title:'Спереди',yaw:PI,pitch:.068},
 {title:'Со спины',yaw:0,pitch:.116},
 {title:'Три четверти',yaw:-PI*.734,pitch:.186}
]
export const labFocus=[['Целиком','bird'],['Голова','eye'],['Крылья','feather'],['Лапы','footprints']]

function studioFloor(g){
 const tone=textured('oak_veneer_01',0xd1bb93,.78,.314)
 const desk=block(g,-.125,-.025,-.562,1.66,.05,2.095,tone,.94,.007)
 desk.receiveShadow=true
 return desk
}
function rail(g,s){
 const obj=group(g,...s.p.toArray())
 obj.rotation.y=s.yaw
 const r=s.radius
 const branch=textured('bark_brown_02',0xe8c5a1,.833,.63)
 const n=96,j=64
 const shell=grid(n,j,(u,v)=>{
  const t=TAU*u,taper=.981+.016*cos(v*22)+.007*cos(v*39)
  const radius=taper*r*(1+.032*sin(t*8+v*13)+.014*cos(t*16+v*.913))
  return {p:[1.28*(v-.5),cos(t)*radius-r,sin(t)*radius],uv:[u*.38,v*1.94]}
 })
 const pole=mesh(obj,stitch(shell,n,j),branch)
 pole.castShadow=true;pole.receiveShadow=true
 const brass=mat(0xc59655,.42,.71),wood=mat(0x86583b,.714)
 for(const k of [-1,1]){
  rod(obj,[k*.611,-r,0],[k*.622,-r,0],r+.0013,brass,48)
  rod(obj,[k*.626,-r,0],[k*.638,-r,0],r+.0013,brass,48)
  rod(obj,[k*.638,-r,0],[k*.641,-r,0],r*.988,wood,48)
 }
 pack(obj)
 const materials=new Set()
 obj.traverse(v=>{if(v.material)materials.add(v.material)})
 return {obj,point:s.p,at:s.at,materials}
}
function soften(branch,a){
 branch.obj.visible=a>.008
 if(!branch.obj.visible)return
 for(const m of branch.materials){
  const transparent=a<.997
  if(m.transparent!==transparent){
   m.transparent=transparent;m.depthWrite=!transparent;m.needsUpdate=true
  }
  m.opacity=a
 }
}
function phase(f){
 const i=f.i
 const hop=smoothstep(i,119,145)*(1-smoothstep(i,174,208))
 const flight=smoothstep(i,253,284)*(1-smoothstep(i,808,843))
 return max(hop,flight)
}
function closeCentre(tape,f,k,into){
 const midfield=k===1?'eye':k===2?'thorax':'feet'
 let n=0
 into.set(0,0,0)
 const index=tape.live?tape.frames.length-1:f.i
 for(let i=max(0,index-10);i<=min(tape.frames.length-1,index+10);i+=2){
  const w=12-abs(i-index)
  into.addScaledVector(tape.frames[i].points[midfield],w)
  n+=w
 }
 return into.multiplyScalar(1/n)
}
function dimensions(section,rise,right,aspect){
 const {x,y,z}=section.getSize(p1)
 const extent=axis=>abs(axis.x)*x+abs(axis.y)*y+abs(axis.z)*z
 return max(extent(rise)*1.138,extent(right)*1.135/aspect)
}
function measure(stage,f,view,deck){
 const {tape}=stage,{focus,zoom,metric}=deck
 const {width:w,height:h}=view.rect
 const aspect=w/h
 const {yaw,pitch}=view
 right.set(cos(yaw),0,-sin(yaw))
 rise.set(-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch))
 const target=view.target
 const air=tape.reel.free?1:phase(f)
 const body=tape.reel.height
 const auto=focus===0
 let field
 if(auto){
  if(metric){
   field=max(1.145,1.52/aspect)
   target.set(0,.15,.104)
  }else if(tape.live){
   const span=tape.reel.span
   field=max(span*1.14,body*2.83,span*1.32/aspect)
   target.set(0,body*.578,body*.411)
  }else{
   field=max(body*.91,dimensions(f.shell,rise,right,aspect))
   f.shell.getCenter(target)
   target.y+=field*.006
  }
  if(deck.inertia){
   target.sub(f.bias)
   if(!metric&&!tape.live)field+=body*.095*air
  }
 }else{
  closeCentre(tape,f,focus,target)
  if(focus===1)field=max(body*.712,.136)*max(1,1.26/aspect)
  if(focus===2)field=max(body*.978,lerp(body*.971,tape.reel.span*.81,air))*max(1,1.39/aspect)
  if(focus===3)field=max(.085,body*.429)*max(1,1.36/aspect)
 }
 view.field=field/zoom
}
function camera(view){
 const {yaw,pitch,target,field,rect,cam}=view
 const height=field*.5,width=height*rect.width/rect.height
 Object.assign(cam,{left:-width,right:width,bottom:-height,top:height})
 cam.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(5).add(target)
 cam.lookAt(target)
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 return cam
}
const viewport=()=>({rect:null,index:0,yaw:0,pitch:0,field:1,target:V(),cam:new T.OrthographicCamera(-1,1,1,-1,.018,12)})
export class LabStage{
 constructor(renderer,studioLight){
  this.renderer=renderer;this.views=Array.from({length:4},viewport)
  this.scene=new T.Scene()
  this.light=studioLight(this.scene)
  this.light.shadow.mapSize.set(1280,1280)
  const back=new T.DirectionalLight(0xe5f4ff,1.123)
  back.position.set(-.94,.436,-2.61)
  this.scene.add(back)
  this.props=group(this.scene)
  this.floor=studioFloor(this.props)
  this.footShadows=[0,1].map(()=>ao(this.scene,0,0,0,.079,.084,.741))
  this.bodyShadow=ao(this.scene,0,0,0,.49,.42,.35)
  this.origin={
   shadowAuto:renderer.shadowMap.autoUpdate,auto:renderer.autoClear,
   tone:renderer.toneMappingExposure,alpha:renderer.getClearAlpha(),color:renderer.getClearColor(new T.Color())
  }
  renderer.autoClear=false;renderer.shadowMap.autoUpdate=false
  renderer.toneMappingExposure=1.02
  this.lastFrame=-1
  this.size=new T.Vector2()
  this.cut([])
 }
 cut(rects){
  this.renderer.getSize(this.size)
  for(const [k,v]of this.views.entries())v.rect=rects[k]||null
  this.clear()
 }
 clear(){
  const r=this.renderer
  r.setScissorTest(false)
  r.setClearColor(0,0)
  r.setViewport(0,0,this.size.x,this.size.y)
  r.clear(true,true,true)
 }
 load(b,skin,mode=0,weather=0,strength=100,room=0,other=false){
  this.roomView?.dispose();this.roomView=null
  this.tape?.dispose()
  if(this.rails)for(const rail of this.rails)dispose(rail.obj)
  const tape=this.tape=new PoseTape(this.scene,b,skin,mode,weather,strength,room,other)
  if(room)this.roomView=new RoomView(tape,skin)
  this.rails=tape.reel.supports.map(s=>rail(this.props,s))
  this.lastFrame=-1
  return tape
 }
 finishRoom(){
  if(!this.roomView)return
  this.roomView.dispose();this.roomView=null
  this.scene.add(this.tape.car)
  this.lastFrame=-1
 }
 subjects(i){
  if(this.lastFrame===this.tape.frames[i])return
  const f=this.tape.pose(i)
  this.lastFrame=f
  this.props.rotation.y=-f.heading
  this.props.position.copy(f.p).multiplyScalar(-1).applyAxisAngle(up,-f.heading)
  for(const rail of this.rails){
   const gap=f.p.distanceTo(rail.point)
   soften(rail,(1-smoothstep(gap,.803,1.359))*smoothstep(i,rail.at-28,rail.at-2))
  }
  const floorFade=1-(this.tape.reel.free?smoothstep(f.p.y,.026,.55):smoothstep(i,164,188))
  if(this.tape.reel.free&&floorFade>0)this.floor.position.set(f.p.x,-.025,f.p.z)
  this.floor.visible=floorFade>0
  if(this.floor.visible){
   this.floor.material.transparent=floorFade<1
   this.floor.material.opacity=floorFade
  }
  this.bodyShadow.visible=this.floor.visible&&f.p.y<.481
  if(this.bodyShadow.visible){
   this.bodyShadow.position.set(0,-f.p.y+.00062,.015)
   this.bodyShadow.material.opacity=.337*(1-smoothstep(f.p.y,.022,.481))
  }
  for(const [k,o]of this.footShadows.entries()){
   const p=k?f.points.rightFoot:f.points.leftFoot
   const gap=p.y+(f.seat?0:f.p.y)
   o.visible=gap<.041&&(f.seat||this.floor.visible)
   if(!o.visible)continue
   o.position.set(p.x,f.seat?.00088:-f.p.y+.00081,p.z)
   o.scale.set(.074,f.seat?.04:.087,1)
   o.material.opacity=.784*(1-smoothstep(gap,0,.043))
  }
 }
 draw(deck,indices){
  const r=this.renderer
  if(this.roomView&&deck.inside){this.roomView.render(r,this.tape,deck);return}
  this.clear()
  const tape=this.tape
  if(!tape?.ready||!this.views[0].rect)return
  const views=this.views.slice(0,indices.length)
  for(const [k,v]of views.entries()){
   const angle=deck.angles[deck.layout==='quad'?k:deck.angle]
   v.yaw=angle.yaw;v.pitch=angle.pitch;v.index=indices[k]
   measure(this,tape.frames[v.index],v,deck)
  }
  if(views.length===2){
   const [a,b]=views
   a.field=b.field=max(a.field,b.field)
   if(!deck.focus){a.target.lerp(b.target,.5);b.target.copy(a.target)}
  }
  let previous=-1
  r.setScissorTest(true)
  try{
   for(const v of views){
    const {x,y,width,height}=v.rect,bottom=this.size.y-y-height
    if(width<2||height<2)continue
    r.setViewport(x,bottom,width,height)
    r.setScissor(x,bottom,width,height)
    if(previous!==v.index){
     this.subjects(v.index)
     r.shadowMap.needsUpdate=true
     previous=v.index
    }
    r.render(this.scene,camera(v))
   }
  }finally{
   r.setScissorTest(false);r.setViewport(0,0,this.size.x,this.size.y)
  }
 }
 dispose(){
  const r=this.renderer
  r.autoClear=this.origin.auto;r.shadowMap.autoUpdate=this.origin.shadowAuto
  r.shadowMap.needsUpdate=true;r.toneMappingExposure=this.origin.tone
  this.clear()
  r.setClearColor(this.origin.color,this.origin.alpha)
  this.roomView?.dispose()
  this.tape?.dispose();this.tape=null
  this.light.shadow.dispose();dispose(this.scene)
 }
}
