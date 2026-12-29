import {paintBird} from './pigment'
import {outfitList,printOutfit} from './outfits'
import {palette,eyewear,customPaint} from './paintUI'
import * as T from 'three'
import {Bird} from './birds'
import {hats,starterHats} from './collection'
import {wear} from './attire'
import {branch,studioLight} from './aviary'
import {V,dispose,group,imageTex} from './geo'
import {I,square,sub,btn,K,face,$} from './ui'
import {birds,clamp} from './shared'

export function clothes(g){
 const picked=g.pick,hat=g.hatPick,b=birds[picked],s=g.s
 const owned=g.hats||[0,1,2,3],ok=g.prize||s.secret||picked!==5
 const can=ok&&owned.includes(hat)
 const item=([name],i)=>{
  const active=i===hat,free=owned.includes(i)
  const sprite=i>=18?'<i style="background:url(art/shelf-more.webp) '+(i%6*20)+'% '+(i>=24?100:0)+'% / 600% 200%"></i>':'<i style="background-position:'+(i%6*20)+'% '+(Math.floor(i/6)*50)+'%"></i>'
  return '<button class="hat'+(active?' selected':'')+(free?'':' locked')+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+active+'" data-do="hat'+i+'">'+(i?sprite:I('circle-slash',24))+(free?'':'<em>'+I('lock-keyhole',12)+'</em>')+'</button>'
 }
 const pick=(bird,i)=>{
  const active=i===picked,locked=i===5&&!(s.secret||g.prize)
  return '<button class="bird'+(active?' selected':'')+(locked?' locked':'')+'" aria-pressed="'+active+'" data-do="bird'+i+'">'+face(i,'',active&&g.skinPick)+(locked?'<i>'+I('lock-keyhole')+'</i>':'')+'<strong>'+(locked?'Секрет':bird.name)+'</strong></button>'
 }
 const feature=ok?sub(b.icon,b.title)+'<p>'+b.skill+'</p>':sub('wrench','Секретный вид')+'<p>На верстаке остался чертёж удивительной птицы. Найдите и соберите три детали.</p>'
 const poses=[['wave','hand','Помахать'],['flap','wind','Расправить крылья'],['preen','feather','Почистить перья'],['dance','music','Танцевать']].map(([key,icon,text])=>square('pose-'+key,icon,text)).join('')
 const view='<section class="spinBird" aria-label="Удерживайте мышь, чтобы вращать птицу">'+
 '<h1>'+(ok?b.name:'Неизвестная птица')+'<i>'+(ok?picked===0&&g.skinPick?'Ara ararauna':b.latin:'В мастерской')+'</i></h1>'+
 '<div class="poseTools"><div>'+poses+'<i></i>'+square('zoomStyle','plus','Приблизить')+square('farStyle','minus','Отдалить')+'<i></i><button class="printBird" data-do="portrait" title="Скачать портрет" '+(!ok?'disabled':'')+'>'+I('camera',19)+'<span>Портрет</span></button></div><small>'+I('rotate-3d',16)+' Потяните, чтобы повернуть</small></div></section>'
 const skins=picked===0||picked===5&&ok?'<div class="skins">'+[0,1].map(n=>'<button data-do="skin'+n+'" class="'+(n===g.skinPick?'active':'')+'">'+(picked===0?n?'Сине-жёлтый':'Красный':n?'Синий с рыжей грудкой':'Потёртый красный')+'</button>').join('')+'</div>':''
 return view+'<section class="dresser"><div class="wearTitle">'+sub('feather','Моя птица')+K('B')+'</div>'+
 '<div class="closetTabs"><button data-do="garb" class="'+(!g.styleTab?'picked':'')+'">'+I('shirt',17)+' Наряд</button><button data-do="dye" class="'+(g.styleTab===1?'picked':'')+'">'+I('palette',16)+' Окрас</button><button data-do="outfits" class="'+(g.styleTab===2?'picked':'')+'">'+I('images',16)+' Образы</button></div>'+
 (g.styleTab===2?outfitList(g):g.styleTab===1?palette(g):'<div class="birds">'+birds.map(pick).join('')+'</div>'+skins+
 '<div class="wearHelp" style="--tint:'+b.color+'">'+feature+'</div>'+
 '<div class="wearTitle"><b>Шляпы</b><span>'+(owned.length-1)+' / '+(hats.length-1)+'</span></div>'+
 '<div class="hats">'+hats.map(item).join('')+'</div>'+
 '<div class="wearName"><strong>'+hats[hat][0]+'</strong><p>'+(owned.includes(hat)?hat>=starterHats?I('circle-check',15)+' В вашей коллекции':hats[hat][1]:I('lock-keyhole',15)+hats[hat][1])+'</p></div>'+eyewear(g))+
 '<button data-do="change" class="btn gold solo" '+(can?'':'disabled')+'>'+I(can?'check':'lock-keyhole',21)+(can?'Применить':'Пока недоступно')+'</button></section>'
}

// Uses the game canvas in place of the scene while the wardrobe is open.
// The live game and the wardrobe never submit a second camera pass together.
export class Fitting{
 constructor(g){
  this.g=g;this.yaw=this.goal=2.35;this.zoom=this.lens=1;this.x=.1
  this.elevation=this.elev=.074
  const scene=this.scene=new T.Scene()
  this.light=studioLight(scene)
  this.light.shadow.mapSize.set(1024,1024)
  this.turn=group(scene)
  this.branch=branch(this.turn);this.branch.rotation.y=.137
  const bg=scene.background=imageTex('art/forest.webp')
  bg.mapping=T.EquirectangularReflectionMapping
  scene.backgroundIntensity=.537;scene.backgroundBlurriness=.068
  scene.backgroundRotation.set(.188,2.541,0)
  this.cam=new T.PerspectiveCamera(23,1,.013,74)
  this.shutter=0
 }
 hook(el){
  this.slot=el
  el.addEventListener('pointerdown',e=>{
   if(e.target.closest('button'))return
   this.drag=[e.clientX,e.clientY,this.goal,this.elev];el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove',e=>{
   if(!this.drag)return
   const [x,y,start,ey]=this.drag
   this.goal=start+(e.clientX-x)*.009
   this.elev=clamp(ey+(e.clientY-y)*.006,-.62,.984)
  })
  el.addEventListener('lostpointercapture',()=>{this.drag=null})
  el.addEventListener('wheel',e=>{e.preventDefault();this.magnify(-Math.sign(e.deltaY))},{passive:false})
 }
 magnify(dir){this.zoom=clamp(this.zoom*1.16**dir,.734,2.48)}
 render(dt){
  const g=this.g,which=g.pick===5&&!g.prize&&!g.s.secret?g.b:g.pick
  const slot=$('.spinBird')
  if(!slot)return
  if(this.slot!==slot)this.hook(slot)
  if(this.species!==which||this.skin!==g.skinPick){
   this.actor?.dispose()
   this.actor=new Bird(this.turn,which,g.skinPick)
   this.actor.next=g.t+1.9;this.actor.phase=.483
   this.skin=g.skinPick;this.species=which
   this.zoom=1
  }
  wear(this.actor,g.hatPick)
  paintBird(this.actor,g.artPick)
  if(g.styleTab===1)customPaint(g)
  const r=slot.getBoundingClientRect()
  if(r.width<2||r.height<2)return
  const smooth=(x,y,k)=>T.MathUtils.damp(x,y,k,dt)
  this.yaw=smooth(this.yaw,this.goal,22)
  this.turn.rotation.y=this.yaw
  this.elevation=smooth(this.elevation,this.elev,19)
  const e=this.elevation
  this.lens=smooth(this.lens,this.zoom,16)
  const lens=this.lens
  const h=[.328,.254,.201,.284,.304,.196][which],span=[.568,.456,.319,.44,.465,.44][which]
  const size=Math.max(span*1.12/r.height,span*(which===5?1.42:1.09)/r.width)
  const height=h*(.541+.438*clamp((lens-1)/.956,0,1))+(which===0?-.026:which===5?-.072:0)
  const d=size*innerHeight/(lens*2*Math.tan(23*Math.PI/360))
  const cam=this.cam,yy=Math.cos(e),zz=Math.sin(e)
  const target=this.actor.head.getWorldPosition(V()).multiplyScalar(.13+.83*clamp((lens-1)/1.22,0,1))
  cam.setViewOffset(innerWidth,innerHeight,innerWidth/2-r.left-r.width/2,innerHeight/2-r.top-r.height*.501,innerWidth,innerHeight)
  cam.position.set(target.x,height+d*zz,target.z+d*yy)
  cam.lookAt(target.x,height,target.z)
  this.actor.update(g.t,dt,false,false,false,.016)
  this.actor.hat?.userData.tick?.(dt,false,true)
  const renderer=g.renderer,exposure=renderer.toneMappingExposure
  renderer.toneMappingExposure=1.061
  if(this.print)printOutfit(this)
  renderer.render(this.scene,this.cam)
  renderer.toneMappingExposure=exposure
 }
 dispose(){
  this.actor?.dispose();dispose(this.turn)
  this.light.shadow.dispose()
  this.g=null
 }
}
