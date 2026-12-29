import * as T from 'three'
import {V} from './geo'
import {sfx} from './sound'
import {toast} from './ui'

export const plateBase=[39.686,3.206,-65.774]
export const plateAxis=Math.atan2(.961,-1.488)
export const portraitLabel='Портрет у моста'
export const railY=4.708
export const railZ=Math.hypot(.961,1.488)
export const slide=.512
const S=Math.sin(plateAxis),C=Math.cos(plateAxis)
export function platePoint(x,y,z){
 return [plateBase[0]+C*x+S*z,plateBase[1]+y,plateBase[2]-S*x+C*z]
}
const stand=V(...platePoint(0,railY-plateBase[1],railZ))
const lens=V(...platePoint(slide,1.211,0))
function sitters(g){
 const list=[]
 for(const [id,p] of g.players){
  const me=id===g.id
  if(!p.actor||(!me&&!p.actor.obj.visible))continue
  const pt=me?g.flight.p:p.actor.obj.position
  const x=pt.x-stand.x,z=pt.z-stand.z,along=C*x-S*z
  if(Math.abs(pt.y-stand.y)>.092||Math.abs(x*S+z*C)>.147||Math.abs(along)>.895)continue
  if(me?g.flight.fly:((p.onScreen?.flags??p.flags)&1))continue
  list.push({id,me,name:p.name,pt,along,obj:p.actor.obj})
 }
 return list.sort((a,b)=>a.along-b.along)
}
// Expose a single frame before the regular scene draw. This reuses the
// game's existing colour pipeline and antialiasing. No mirror target,
// new shader variants or second scene are kept between pictures.
const outputWidth=1440,outputHeight=1008
export function postcard(g,w,models,who){
 const cv=document.createElement('canvas')
 const W=cv.width=outputWidth,H=cv.height=outputHeight
 const c=cv.getContext('2d',{alpha:false})
 const {renderer:r,canvas}=g,frameW=W-66,frameH=H-153,aspect=frameW/frameH
 const view=canvas.width/canvas.height,half=Math.min(canvas.width/aspect,canvas.height)*.5
 const a=who[0].along,b=who[who.length-1].along
 const center=(a+b)*.5
 const camera=new T.PerspectiveCamera(1,view,.055,Math.max(341,g.cam.far))
 camera.position.copy(lens)
 const target=stand.clone().add(V(C*center,.156,-S*center))
 camera.lookAt(target)
 const field=Math.max(.913,(b-a+.717)/aspect)
 camera.fov=Math.atan(.5*field/lens.distanceTo(target)*Math.max(1,aspect/view))*360/Math.PI
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const saved=who.map(p=>p.obj.visible),bill=g.bill?.visible,old=models.visible
 const auto=r.shadowMap.autoUpdate,needs=r.shadowMap.needsUpdate
 const renderTarget=r.getRenderTarget()
 c.fillStyle='#ffefd5';c.fillRect(0,0,W,H)
 c.imageSmoothingQuality='high'
 try{
  for(const p of who)p.obj.visible=true
  if(g.bill)g.bill.visible=false
  models.visible=false
  r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false
  g.optic.draw(w.scene,camera)
  c.drawImage(canvas,canvas.width*.5-half*aspect,canvas.height*.5-half,2*half*aspect,2*half,33,31,frameW,frameH)
 }finally{
  r.setRenderTarget(renderTarget)
  r.shadowMap.autoUpdate=auto;r.shadowMap.needsUpdate=needs
  models.visible=old
  for(let i=0;i<who.length;i++)who[i].obj.visible=saved[i]
  if(g.bill)g.bill.visible=bill
 }
 const glaze=c.createRadialGradient(W/2,H*.437,145,W/2,H*.437,884)
 glaze.addColorStop(0,'rgba(255,235,203,.016)')
 glaze.addColorStop(.59,'rgba(166,99,68,.027)')
 glaze.addColorStop(1,'rgba(42,19,10,.39)')
 c.fillStyle=glaze;c.fillRect(33,31,frameW,frameH)
 c.strokeStyle='#94764d';c.lineWidth=2;c.strokeRect(29,27,frameW+8,frameH+8)
 c.strokeStyle='#c2a171';c.lineWidth=1;c.strokeRect(19,17,W-38,H-34)
 c.fillStyle='#2c463d';c.textAlign='left';c.textBaseline='middle'
 c.font='italic 53px Georgia';c.fillText('Санкт-Петербургъ',47,H-62)
 c.font='28px Georgia';c.textAlign='right'
 c.fillText(new Date().toLocaleDateString('ru-RU'),W-54,H-58)
 c.textAlign='center';c.font='italic 31px Georgia';c.fillStyle='#8b3626'
 const names=who.map(p=>p.name).reverse().filter(Boolean).join('   ·   ')
 c.fillText(names||'На волю!',W*.593,H-64,675)
 return cv
}

export function sittings(w,model){
 let game=null,begin=-100,clear=-100,hint=false,end=0
 let focus=0,mode='',previous=-1,notice=-10,called=false
 const trigger=m=>{
  const g=game
  if(!g||g.world!==w||!g.active||g.party?.busy?.()||g.t<clear)return
  const people=sitters(g)
  if(!people.some(p=>p.id===m.id))return
  begin=g.t;clear=begin+6.78;end=begin+3.33
  called=true;previous=-1
 }
 w.on('call',trigger)
 function expose(g,group){
  called=false
  const own=group.some(p=>p.me)
  let shot
  try{
   shot=postcard(g,w,model.camera,group)
   model.print(shot)
  }catch{
   if(own)toast('Не удалось проявить портрет. Свистните ещё раз.','camera',2400)
   return
  }
  sfx('shutter',0,own?.625:.312)
  if(!own)return
  const label=group.length===1?'Портрет у Алых парусов':group.length===2?'На двоих у Алых парусов':'Вся стая у Алых парусов'
  shot.toBlob(async image=>{
   if(g.dead||w.disposed)return
   const ok=await g.darkroom.saveParty(image,label)
   if(ok&&!g.dead)toast('Открытка готова  ·  Альбом на N','camera',2370)
  },'image/jpeg',.962)
 }
 function frame(g,dt){
  game=g
  const t=g.t,pos=g.flight.p,d=stand.distanceTo(pos)
  model.visible(d)
  if(d>56)return
  const people=d<18?sitters(g):[]
  const me=people.find(p=>p.me)
  if(me&&!hint&&!g.dialog&&t>notice+2.09){
   g.overlay.label('Повернитесь к объективу и свистните F. На позу будет три секунды.',4.6)
   hint=true;notice=t
  }
  if(!me)hint=false
  const f=people.length?(people[0].along+people[people.length-1].along)*.5:0
  focus+=(f-focus)*(1-Math.exp(-dt*8.81))
  if(called&&!people.length){called=false;begin=-100;clear=t+.42}
  const clock=t-begin
  if(called&&t>=end){
   if(clock<5.68&&people.length&&!g.party?.busy?.())expose(g,people)
   else called=false
  }
  const draw=called?Math.max(1,Math.min(3,Math.ceil(end-t))):0
  if(called&&draw!==previous){
   if(me)sfx('switchboard',0,.213)
   previous=draw
  }
  mode=called?'Кадр через '+draw:clock>3.32&&clock<6.78?'Снимок готов':people.length?'Свистните F':'Садитесь на жёрдочку'
  model.pose(t,dt,pos,{aim:Math.atan2(focus-slide,railZ),approach:people.length>0,clock,draw,display:mode})
 }
 function scan(g,o,sense){
  if(g.dialog||g.story||g.party?.busy?.())return
  const d=stand.distanceTo(g.flight.p)
  if(d>16&&!sense||d>52||g.darkroom?.active?.())return
  if(hint){
   const msg=called?mode:clear>g.t?'N   ·   Посмотреть открытку':'F   ·   Общий портрет'
   o.pin('nevaPhotoHint',platePoint(0,1.723,-.218),'camera',msg,'tag')
  }else if(d>2.31)o.pin('nevaPhoto',stand.toArray(),'camera','Фотоателье у моста','tag')
 }
 return {scan,frame}
}
