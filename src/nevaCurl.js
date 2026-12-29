import * as T from 'three'
import {V,PI,TAU,group,mat,mesh,oval,ao} from './geo'
import {grain,tile,smooth} from './details'
import {tramRail,tramRoof} from './nevaTramRoute'
import {curlGoal,curlCenter,ranges,powerAt,launchFruit,trajectory,sampleFruit} from './nevaCurlRules'
import {sfx} from './sound'
import {K} from './ui'

const deck=tramRoof-tramRail+.021
function field(parent){
 const map=tile('tram/curling-rings',(c,W,H)=>{
  c.clearRect(0,0,W,H)
  c.translate(W/2,H/2)
  c.strokeStyle='#ffefb8';c.lineWidth=7
  for(let i=0;i<3;i++){
   c.fillStyle=['#a73529','#e8d591','#346878'][i]
   c.beginPath();c.arc(0,0,284*ranges[2-i],0,TAU);c.fill();c.stroke()
  }
  c.strokeStyle='#1f2925';c.lineWidth=3
  c.beginPath();c.moveTo(-235,0);c.lineTo(235,0);c.moveTo(0,-235);c.lineTo(0,235);c.stroke()
  c.fillStyle='#ffebae';c.beginPath();c.arc(0,0,11,0,TAU);c.fill()
 },512)
 const paint=mat(0xfff9d9,.669,.07,{map,alphaTest:.531,emissiveMap:map,emissive:0xffeaaa,emissiveIntensity:.162,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const ring=new T.PlaneGeometry(1.803,1.803)
 for(const s of [-1,1]){
  const o=mesh(parent,ring,paint,0,deck,s*curlCenter)
  o.rotation.x=-PI*.5;o.castShadow=false
 }
}
function mandarin(parent){
 const root=group(parent),orange=group(root)
 const rind=mat(0xf99311,.621,.024,{map:grain('speckle'),emissive:0x752302,emissiveIntensity:.258})
 const leaf=mat(0x408035,.67)
 oval(orange,0,0,0,.108,.096,.112,rind,19)
 oval(orange,0,.093,0,.018,.011,.018,leaf,8)
 const sprout=oval(orange,.036,.103,.015,.045,.009,.021,leaf,10)
 sprout.rotation.set(.311,-.231,.266)
 const shadow=ao(root,0,-.099,0,.296,.278,.697)
 root.visible=false
 return {root,orange,shadow}
}
function guide(parent){
 const root=group(parent),geometry=new T.BufferGeometry()
 const positions=new T.Float32BufferAttribute(new Float32Array(75*3),3)
 positions.setUsage(T.DynamicDrawUsage);geometry.setAttribute('position',positions)
 const light=new T.PointsMaterial({color:0xffedb5,size:.069,depthTest:true,transparent:true,opacity:.938,depthWrite:false})
 const points=new T.Points(geometry,light);points.frustumCulled=false;root.add(points)
 const marker=mesh(root,new T.RingGeometry(.117,.162,28),new T.MeshBasicMaterial({color:0x6fffbe}))
 marker.rotation.x=-PI*.5;marker.castShadow=marker.receiveShadow=false
 root.visible=false
 return {root,trace(line){
  root.visible=true
  let prev=null,j=0
  for(let q of line.points){
   if(prev&&Math.hypot(q.x-prev.x,q.z-prev.z)<.147)continue
   positions.setXYZ(j++,q.x,deck+.057,q.z)
   prev=q
   if(j===75)break
  }
  positions.needsUpdate=true;geometry.setDrawRange(0,j)
  marker.position.set(line.x,deck+.036,line.z)
  const code=line.score?0x7affbb:0xffcf75
  marker.material.color.setHex(code);light.color.setHex(code)
 }}
}
const spin=new T.Quaternion(),axis=V()
export function curling(g,send,popup){
 let root=null,aim=null,items=[],shots=[],state=null
 let hold=null,preview=null,nextPreview=0,awaitUntil=0
 const active=()=>shots.find(b=>b.id===g.id)
 const face=()=>{const v=g.aimCam.getWorldDirection(axis);return Math.atan2(-v.x,-v.z)}
 function load(obj){
  root=group(obj)
  field(root);aim=guide(root)
  for(let i=0;i<6;i++)items.push(mandarin(root))
 }
 function clear(){
  root=aim=preview=state=hold=null;items=[];shots=[];nextPreview=awaitUntil=0
 }
 function traffic(data){
  state=data
  const queue=[]
  for(const [id,seed] of data?.balls||[]){
   const prev=shots.find(b=>b.id===id)
   if(prev?.path.seed.now===seed.now){queue.push(prev);continue}
   queue.push({id,path:trajectory(seed)})
  }
  shots=queue
 }
 function receive(m){
  if(g.mount?.id!=='tram')return
  if(m.stage==='finish'){sfx('catch');popup('Шесть очков! Трамвай угощает всю стаю.')}
  if(m.stage==='settle'){
   if(m.points>0){sfx('bell',m.points-1,.713);popup((m.points===3?'В яблочко! ':'В круге! ')+'+'+m.points)}
   else if(m.by===g.id)popup('За кругом. Меняйте силу или угол.')
  }
  if(m.stage==='flick')popup(m.by===g.id?'Поддули крылом!':'Товарищ изменил курс мандарина')
  if(m.stage==='far')popup('Ближе к мандарину. Каждая птица может поддуть один раз.')
 }
 function serve(ms){
  if(state?.finish||active()||awaitUntil>g.now())return
  send('serve',{yaw:face(),hold:Math.max(0,Math.min(20000,ms))})
  awaitUntil=g.now()+389
 }
 function key(e,down,mine){
  if(mine?.id!=='tram'||!mine.on||g.dialog||g.story||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='KeyE'){
   if(down&&!e.repeat&&!state?.finish&&!active())hold=g.now()
   else if(!down&&hold!=null){serve(g.now()-hold);hold=null}
  }else if(e.code==='KeyX'){
   if(down&&!e.repeat)send('flick',{yaw:face()})
  }else return
  e.preventDefault();return true
 }
 function update(now,mine){
  if(!root)return
  if(!mine||mine.id!=='tram'||g.dialog||g.story||state?.finish||hold!=null&&now-hold>19922)hold=null
  root.visible=!!(mine?.id==='tram'||shots.length||g.flight.p.distanceTo(g.rides.where('tram'))<55)
  if(!root.visible)return
  let j=0
  for(const shot of shots){
   if(j>=items.length)break
   const art=items[j++],line=shot.path,p=sampleFruit(line,now)
   const {root,orange,shadow}=art
   const rise=(now-line.seed.now)*.001,hop=Math.max(0,.141*Math.sin(PI*rise/.246)*(rise<.246?1:0))
   const scale=1-smooth((now-line.end-551)/356)
   root.visible=scale>.002
   if(art.shot===shot){
    const dx=p.x-root.position.x,dz=p.z-root.position.z,d=Math.hypot(dx,dz)
    if(d>.00001&&d<.743)orange.quaternion.premultiply(spin.setFromAxisAngle(axis.set(dz/d,0,-dx/d),d/.106))
   }else{art.shot=shot;orange.quaternion.identity()}
   root.position.set(p.x,deck+.103,p.z);orange.scale.setScalar(scale)
   orange.position.y=hop;shadow.visible=scale>.471
  }
  for(;j<items.length;j++)items[j].root.visible=false
  aim.root.visible=false
  if(hold!=null&&mine?.id==='tram'){
   if(now>=nextPreview||!preview){
    preview=trajectory(launchFruit(mine.x,mine.z,face(),now-hold,now))
    nextPreview=now+28
   }
   aim.trace(preview)
  }else preview=null
 }
 function ui(now){
  const done=state?.finish,score=state?.score||0
  let tip='Прицельтесь мышью в дальний круг. Удерживайте E для силы броска.'
  if(done)tip='Проезд оплачен мандаринами!'
  else if(active())tip='Поддуйте в сторону взгляда. Можно помочь напарнику.'
  else if(hold!=null)tip='Отпустите E · '+Math.round(100*powerAt(now-hold))+' % · '+(preview?.score?'В цель!':'Скорректируйте угол')
  let detail='<p style="color:#ffdc91">Мандариновый кёрлинг · '+Math.min(score,curlGoal)+'/'+curlGoal+'</p><p>'+tip+'</p>'
  const h=K('WASD')+' По крыше  '+K('E')+' Бросок  '+K('X')+' Поддуть  '+K('F')+' Звонок  '+K('Z')+' Взлететь'
  return {detail,h}
 }
 return {load,clear,traffic,update,ui,key,receive,tap:()=>serve(736),aiming:()=>hold!=null}
}
