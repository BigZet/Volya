import * as T from 'three'
import {Bird} from './birds'
import {prepareBirds} from './rig'
import {V,grid,stitch,mesh,group,ao,mat,mix,rng,TAU,imageTex,textured,dispose,pipe,oval,pack,flat} from './geo'
import {birds,clamp} from './shared'
import {$,I,btn,square,face,toast,sub,prefs} from './ui'
import {sfx} from './sound'
import {FlightLab,requestedLab} from './flightLab'
import {pilotKeys} from './flightLabMotion'

export function branch(g){
 const root=group(g),bark=textured('bark_brown_02',0xcfa27d,.88,.79)
 const cut=mat(0x705132,.89),K=V(1,0,0),N=V(0,1,0)
 function wood(points,r0,r1,fork=false){
  const path=new T.CatmullRomCurve3(points.map(a=>V(...a)))
  const len=path.getLength()
  const n=fork?24:56,seg=fork?36:160
  const skeleton=path.computeFrenetFrames(seg,false)
  let geo=grid(n,seg,(u,v,i,j)=>{
    let p=path.getPointAt(v),a=u*TAU+v*.94
    let r=mix(r0,r1,v)*(1+.044*Math.sin(v*28)+.029*Math.cos(a*8+v*9)+.013*Math.cos(a*18-v*4)+.008*Math.cos(a*27+v*24))
    p.addScaledVector(skeleton.normals[j],r*Math.sin(a)).addScaledVector(skeleton.binormals[j],r*Math.cos(a))
    return {p,uv:[u*.78,v*len/.242]}
  },true)
  mesh(root,stitch(geo,n,seg),bark)
  for(let v of [0,1]){
    let tip=path.getPoint(v),r=v?r1:r0
    let disk=oval(root,...tip.toArray(),r,.001,r,cut)
    disk.quaternion.setFromUnitVectors(N,path.getTangent(v))
  }
 }
 wood([[-1.28,-.23,-.074],[-.73,-.11,-.02],[-.39,-.062,-.025],[-.21,-.033,.016],[-.076,-.019,.002],[.003,-.019,0],[.086,-.021,-.002],[.22,-.026,-.003],[.35,-.012,-.023],[.43,-.021,-.024]],.035,.012)
 wood([[-.25,-.044,.008],[-.296,-.028,.014],[-.314,.007,.045],[-.341,.026,.059]],.016,.006,true)
 wood([[.31,-.014,-.021],[.328,.006,-.037],[.343,.014,-.045]],.011,.005,true)
 wood([[-.43,-.057,-.025],[-.53,-.155,.016],[-.685,-.18,.073],[-.81,-.204,.213]],.023,.011,true)
 pack(root)
 return root
}
export function studioLight(scene){
 const sky=imageTex('art/forest.webp')
 sky.mapping=T.EquirectangularReflectionMapping
 scene.environment=sky;scene.environmentIntensity=.28
 const light=(c,str,x,y,z)=>{
  const o=new T.DirectionalLight(c,str);o.position.set(x,y,z);scene.add(o);return o
 }
 const main=light(0xffefd7,2.02,-1.25,1.7,1.2)
 main.castShadow=true;main.shadow.mapSize.set(2048,2048)
 Object.assign(main.shadow.camera,{left:-.61,right:.61,top:.64,bottom:-.62,near:.15,far:4.9})
 main.shadow.normalBias=.00054;main.shadow.bias=-.00015
 light(0xffdda1,3.6,1.6,1.8,-1.9)
 light(0xffc579,.61,-.3,.67,-1.12)
 scene.add(new T.HemisphereLight(0xd8f0ff,0xd1bb9f,1.29))
 return main
}
const field=[.657,.563,.357,.51,.535,.556]
const center=[.082,.073,.088,.119,.134,.076]
const startAngle=[2.02,2.19,2.25,2.18,2.23,1.79]
const motions=[['peck','wheat','Клюнуть'],['call','audio-lines','Подать голос'],['preen','feather','Почистить перья'],['dance','music-2','Потанцевать']]
const modeNames=['На ветке','Полёт','Планирование']
export class Aviary{
 constructor(root,i,skin,unlocked,close){
  this.i=unlocked||i<5?i:0;this.skin=skin
  this.close=close;this.unlocked=unlocked;this.t=0;this.mode=0;this.air=0
  this.root=root;this.last=performance.now()
  if(requestedLab()&&new URLSearchParams(location.search).has('room')){
   this.roomHeld=new Set()
   this.earlyInput=new AbortController()
   window.addEventListener('keyup',e=>this.roomHeld.delete(e.code),{signal:this.earlyInput.signal})
   window.addEventListener('blur',()=>this.roomHeld.clear(),{signal:this.earlyInput.signal})
  }
  root.innerHTML='<section id="exhibit"><canvas id="bird3d"></canvas><div class="veil"></div><div class="field-top"><button data-do="hideBirds">'+I('arrow-left',22)+'В меню</button><span class="over">'+I('feather',18)+'Птицы</span></div><article class="field-notes"></article><div class="field-tools"></div><div class="field-footer"></div><div class="field-help">'+I('rotate-3d',19)+'Вращайте мышью <i></i> Колесо приближает</div><div class="viewtools">'+square('origin','rotate-ccw','Начальный ракурс')+square('near','plus','Приблизить')+square('far','minimize','Отдалить')+square('bare','eye-off','Скрыть интерфейс')+'</div><aside class="preBird">'+I('loader-circle',27)+'</aside></section>'
  this.canvas=$('#bird3d')
  const launch=document.createElement('button')
  launch.id='flightLabLaunch';launch.dataset.do='movement'
  launch.title='Разбор движения · L'
  launch.innerHTML=I('clapperboard',18)+'<span>Разбор движения</span>'
  $('.field-top').append(launch)
  const render=this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  render.shadowMap.enabled=prefs.quality>0;render.shadowMap.type=T.PCFSoftShadowMap
  render.setPixelRatio(Math.min(2,Math.max(1,devicePixelRatio,prefs.quality===0?1:1.5),2176/innerWidth))
  render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.095
  this.scene=new T.Scene()
  this.sun=studioLight(this.scene)
  this.orbit=group(this.scene);this.perch=branch(this.orbit);this.perch.rotation.y=.075;this.perch.position.z=-.003
  for(let side of [-1,1])ao(this.perch,.034*side,.0025,0,.075,.05,.68)
  this.cam=new T.PerspectiveCamera(27,1,.008,14)
  this.bird=group(this.orbit);this.zoom=1;this.yaw=this.wanted=startAngle[this.i];this.elev=this.incline=.077
  this.resize=()=>{this.w=innerWidth;this.h=innerHeight;render.setSize(innerWidth,innerHeight,false)}
  this.resize();window.addEventListener('resize',this.resize)
  this.canvas.onpointerdown=e=>{
   this.down=[e.clientX,e.clientY]
   this.canvas.setPointerCapture(e.pointerId)
  }
  this.canvas.onpointermove=e=>{
   if(!this.down)return
   let [x,y]=this.down
   this.wanted+=(e.clientX-x)*.008
   this.incline=clamp(this.incline+(e.clientY-y)*.007,-1.39,1.53)
   this.down=[e.clientX,e.clientY]
  }
  this.canvas.onlostpointercapture=this.canvas.onpointerup=()=>this.down=null
  this.canvas.onwheel=e=>{e.preventDefault();this.zoom=clamp(this.zoom*Math.exp(-.0013*e.deltaY),.6,3.15)}
  this.canvas.ondblclick=()=>this.reset()
  this.canvas.oncontextmenu=e=>e.preventDefault()
  this.updateUI()
  prepareBirds().then(()=>{
   if(!this.scene)return
   this.ready=true
   if(requestedLab()||this.openingLab)this.startLab(requestedLab())
   else this.load(this.i)
   $('.preBird').hidden=true
   this.draw()
  }).catch(err=>{if(this.scene){console.error(err);close();toast('Не удалось открыть просмотр птиц')}})
 }
 reset(){this.wanted=startAngle[this.i];this.incline=.077;this.zoom=1}
 startLab(direct=false){
  if(this.lab)return
  if(!this.ready){this.openingLab=true;return}
  if(this.bare)this.click('bare')
  this.actor?.dispose();this.actor=null
  this.lab=new FlightLab(this,studioLight,direct)
  if(this.roomHeld){
   this.earlyInput.abort()
   for(const key of this.roomHeld)this.lab.engage(key,true)
   this.roomHeld=null
  }
 }
 leaveLab(){
  const {b,skin}=this.lab
  this.lab.destroy();this.lab=null
  if(b!==5||this.unlocked){this.i=b;this.skin=skin}
  if(requestedLab())history.replaceState({},'','?birds='+this.i)
  this.last=performance.now();this.load(this.i)
 }
 updateUI(){
  let id=this.i,b=birds[id]
  $('.field-notes').innerHTML='<span class="latin">'+(id===0&&this.skin?'Ara ararauna':b.latin)+'</span><h2>'+(id===0&&this.skin?'Сине-жёлтый ара':b.name)+'</h2><div class="entry">'+I(b.icon,22)+'<b>'+b.title+'</b></div><p>'+b.skill+'</p><p class="relation">'+I('users-round',17)+b.pair+'</p>'+btn('acceptBird','check','Выбрать','gold')+(id===0||id===5?'<button class="altSkin" data-do="appearance">'+I('palette')+(id===0?this.skin?'Красный ара':'Сине-жёлтый ара':this.skin?'Потёртый красный':'Синий с рыжей грудкой')+'</button>':'')
  $('.field-footer').innerHTML=birds.map((b,i)=>'<button class="specimen '+(i===id?'active':'')+'" data-do="preview'+i+'" title="'+(i===5&&!this.unlocked?'Секретный вид':b.name)+'">'+(i===5&&!this.unlocked?I('lock-keyhole',21):face(i,'',id===i&&this.skin))+'</button>').join('')
  $('.field-tools').innerHTML='<div class="modes">'+modeNames.map((txt,i)=>'<button class="'+(i===this.mode?'chosen':'')+'" data-do="motion'+i+'">'+txt+'</button>').join('')+'</div><div class="moves">'+motions.map(([key,icon,txt])=>square(key,icon,txt)).join('')+'</div>'
 }
 load(i){
  if(i===5&&!this.unlocked){toast('Для этого вида соберите три детали ключа в квартире.','lock-keyhole');return}
  if(this.i!==i)this.skin=0
  this.i=i
  this.actor?.dispose()
  if(this.ready)this.actor=new Bird(this.bird,i,this.skin)
  if(this.actor){this.actor.next=this.t+1.95;this.actor.target=[.024,-.083,.024]}
  this.updateUI();this.reset()
 }
 key(e){
  if(this.lab){this.lab.key(e);return}
  if(this.roomHeld&&pilotKeys.includes(e.code)){
   e.preventDefault();this.roomHeld.add(e.code);return
  }
  if(e.code==='KeyL'&&!e.repeat){this.startLab();return}
  if(e.code==='Escape'){if(this.bare)this.click('bare');else this.close();return}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   const count=this.unlocked?6:5
   this.load((this.i+count+(e.code==='ArrowLeft'?-1:1))%count)
  }else if(e.code==='Space'){e.preventDefault();this.click('motion'+((this.mode+1)%3))}
  else if(e.code==='KeyH')this.click('bare')
 }
 click(id){
  if(this.lab){this.lab.click(id);return}
  if(id==='movement'){this.startLab();return}
  if(id==='hideBirds'){this.close();return}
  if(id==='acceptBird'){this.close(this.i,this.skin);return}
  if(id==='bare'){
   this.bare=!this.bare
   $('#exhibit').classList.toggle('bare',this.bare)
   $('[data-do="bare"]').innerHTML=I(this.bare?'eye':'eye-off',21)
   return
  }
  if(id==='near'||id==='far'){this.zoom=clamp(this.zoom*(id==='near'?1.21:.83),.6,3.15);return}
  if(id==='origin'){this.reset();return}
  if(id==='appearance'){this.skin=1-this.skin;this.load(this.i);return}
  if(id.startsWith('preview')){this.load(+id.at(-1));return}
  if(id.startsWith('motion')){
   this.mode=+id.at(-1);this.zoom=1
   if(this.mode){sfx('jump');this.wanted=.53;this.incline=.52}
   else{this.reset();sfx('land')}
   this.updateUI();return
  }
  if(this.actor&&motions.some(a=>a[0]===id)){
   this.actor.move(id,this.t)
   if(id==='call')sfx('call',this.i)
   if(id==='peck')sfx('peck')
  }
 }
 draw=()=>{
  if(!this.scene)return
  this.loop=requestAnimationFrame(this.draw)
  if(this.lab){this.lab.draw(performance.now());return}
  if(document.hidden)return
  let now=performance.now(),dt=(now-this.last)*.001
  if(dt<1/74)return
  this.last=now;dt=Math.min(.042,dt);this.t+=dt
  const t=this.t,fly=!!this.mode
  const tween=(f,v,k=8)=>this[f]=T.MathUtils.damp(this[f]??v,v,k,dt)
  this.actor.update(t,dt,fly,false,false,0,fly?.07*Math.sin(t*1.26):0,this.mode===2?1:0)
  const w=this.w,h=this.h,b=this.i
  const wide=w/h>1.17
  const air=tween('air',fly?1:0,7),yaw=tween('yaw',this.wanted,17)
  this.orbit.rotation.y=yaw
  this.perch.visible=air<.965;this.perch.position.y=.002-.688*air
  const z=tween('lens',this.zoom,12)
  const scale=tween('size',mix(field[b],field[b]*(b===5?1.4:1.67),air))
  const fit=wide?Math.max(1,1.44*h/w):Math.max(1.34,1.15*h/w)
  const offset=tween('offset',this.bare?0:wide?.144:0)
  const height=tween('baseline',this.bare?0:wide?-.022:-.028)
  const e=tween('elev',this.incline,16)
  let y=mix(center[b]+Math.max(0,Math.log(z))*(b===2?.06:.112),b===2?.082:.134,air)
  const radius=scale*fit/(z*2*Math.tan(.5*27*Math.PI/180))
  this.cam.aspect=w/h;this.cam.setViewOffset(w,h,-offset*w,height*h,w,h)
  this.cam.position.set(0,y+radius*Math.sin(e),radius*Math.cos(e))
  this.cam.lookAt(0,y,0)
  this.renderer.render(this.scene,this.cam)
 }
 destroy(){
  if(!this.scene)return
  this.earlyInput?.abort()
  window.removeEventListener('resize',this.resize);cancelAnimationFrame(this.loop)
  this.lab?.destroy();this.lab=null
  this.actor?.dispose();this.sun.shadow.dispose()
  dispose(this.scene);this.scene=null;this.renderer.dispose();this.renderer.forceContextLoss()
 }
}
