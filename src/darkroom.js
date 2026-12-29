import {V} from './geo'
import {cast} from './flight'
import {shots,fromCamera,categories} from './safari'
import {carried} from './courier'
import {clamp,birds,zoneNames} from './shared'
import {I,K,$,safe,btn,toast,prefs,get,set,title,square,sub} from './ui'
import {sfx} from './sound'
import {refresh} from './dialogs'
const makeDB=()=>new Promise((resolve,reject)=>{
 const req=indexedDB.open('volya-roll',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('shots',{keyPath:'id'})
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
})
async function spool(fn){
 let db=await makeDB()
 return new Promise((resolve,reject)=>{
   const trans=db.transaction('shots','readwrite')
   let req=fn(trans.objectStore('shots'))
   trans.oncomplete=()=>{db.close();resolve(req.result)}
   trans.onabort=()=>{db.close();reject(trans.error)}
 })
}
const fileStamp=when=>new Date(when).toLocaleString('ru-RU',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
const titleFor=key=>shots.find(q=>q[0]===key)?.[2]
const max=96
export function darkroom(g){
 let active=false,zoom=1,snap=0,deadline=0,flash=false,waiting=false,film=[],reading=false,last='',current='',selection=0,mode=0,panelTab=0,albumLoaded=false,confirm='',single='',self=false,subject=null,closed=false
 const viewport=document.createElement('div')
 viewport.id='lens';viewport.hidden=true;g.overlay.root.append(viewport)
 viewport.innerHTML='<aside><b>'+I('camera',22)+' <strong>1.0×</strong></b><span></span><time></time></aside><div class="focal"><i></i><i></i><i></i><i></i></div><em></em><footer>'+K('O')+' Снять '+K('Колесо')+' Зум '+K('V')+' Селфи '+K('Т')+' Таймер '+K('N')+' Альбом '+K('Esc')+' Выйти</footer>'
 const center=viewport.querySelector('.focal')
 const blinker=viewport.querySelector('em')
 const task=viewport.querySelector('aside span')
 const seconds=viewport.querySelector('aside time')
 const lens=viewport.querySelector('aside strong')
 let done=new Set(get('shoot',[]))
 const declare=()=>set('shoot',[...done])
 const toggle=(on)=>{
   const s=on===undefined?!active:!!on
   if(s&&(g.party?.busy?.()||g.pitch?.busy?.()||g.rides?.busy?.()||g.town?.busy?.()))return
   if(active===s)return
   active=s
   g.overlay.root.classList.toggle('photoMode',active)
   viewport.hidden=!active
   self=active&&prefs.cam===2;snap=0;deadline=0;zoom=1;last=''
   g.flight&&(g.flight.orbit=g.flight.orbitPitch=0)
   center.classList.remove('caught')
   g.portraitAt=null
   g.keys.clear()
   if(active)sfx('switchboard')
 }
 function canSee(point,range,near=.064){
   const dir=V().subVectors(point,g.cam.position),d=dir.length()
   if(d>range||d<near)return
   let v=point.clone().project(g.cam)
   if(Math.abs(v.x)>.69||Math.abs(v.y)>.714||v.z>1||v.z<0)return
   const ray=cast(g.flight.boxes,g.flight.limits,g.cam.position,dir.normalize(),d,.001)
   if(ray<d-.159-Math.min(.66,range*.106))return
   return {grade:Math.hypot(v.x,v.y)+d/range*.087,x:v.x,y:v.y}
 }
 function target(){
  let chosen=null,cost=Infinity
  function offer(key,pt,range,actor){
   let result=canSee(pt,range)
   if(!result)return
   let score=result.grade+(done.has(key)?.266:0)
   if(score>=cost)return
   cost=score;chosen={key,result,actor}
  }
  const f=g.flight,s=g.s
  for(let [key,n,,,,pos,reach]of shots){
   if(n===3){
    if(key==='portrait'){
      if(self&&g.hat)offer(key,f.p.clone().add(V(0,f.height*.84,0)),reach,g.id)
    }else for(let p of g.players.values()){
     if(!p.actor||p.id===g.id||!p.actor.obj.visible||!fromCamera(key,s,p,carried(s,p.id)))continue
     offer(key,p.actor.obj.position.clone().add(V(0,.163,0)),reach,p.id)
    }
   }else if(n===s.zone){
    if(key==='love'&&!s.pairs.includes(2))continue
    if(key==='bus')pos=g.rides?.busAt?.()
    if(key==='bruno')pos=g.forest?.brunoAt?.()
    if(pos)offer(key,V(...pos),reach)
   }
  }
  return chosen
 }
 function camera(){
  if(!active||g.dialog||g.story)return
  const cam=g.cam,f=g.flight
  if(self){
    const anchor=f.p.clone().add(V(0,f.height*.576,0))
    const d=V(-Math.sin(f.yaw)*Math.cos(f.pitch),-Math.sin(f.pitch),-Math.cos(f.yaw)*Math.cos(f.pitch))
    d.y=Math.max(-.34,d.y);d.normalize()
    let room=cast(f.boxes,f.limits,anchor,d,.895,.064)
    cam.position.copy(anchor).addScaledVector(d,Math.max(.221,room))
    cam.lookAt(anchor)
    f.subject=true
  }
  cam.fov=(self?46:prefs.fov)/zoom
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function frame(){
  if(!active)return
  if(g.dialog||g.story||g.party?.busy?.()||g.pitch?.busy?.()){toggle(false);return}
  g.bill.visible=false
  subject=target()
  const now=performance.now()
  let count=deadline>0?Math.ceil((deadline-now)/1000):0
  if(deadline&&deadline<=now){deadline=0;flash=true}
  const aim=subject?.key||'',code=[aim,zoom,count,self].join(':')
  if(code===last)return
  last=code
  lens.textContent=zoom.toFixed(1).replace('.',',')+'×'+(self?'  ·  Селфи':'')
  seconds.textContent=count>0?count:''
  task.textContent=aim?(titleFor(aim)+(done.has(aim)?'  ·  Есть в альбоме':'  ·  Новый сюжет')):'Наведите на объект'
  center.classList.toggle('caught',!!aim)
 }
 const fire=()=>{
   if(waiting||deadline)return
   flash=true
 }
 function after(){
  if(!flash||!active)return
  flash=false
  if(waiting)return
  waiting=true
  const when=Date.now()
  const position=g.flight.p.toArray().map(a=>Math.round(a*10)/10)
  const key=subject?.key||''
  const msg={id:when,zone:g.s.zone,code:g.code,key,position,bird:g.b,name:g.players.get(g.id)?.name}
  g.canvas.toBlob(async image=>{
   try{
    if(!image)throw Error('No webgl image')
    const n=await spool(store=>store.count())
    if(n>=max){toast('В альбоме уже 96 кадров. Освободите место на N.','book-image',4800);return}
    await spool(store=>store.put({...msg,image}))
    albumLoaded=false
    if(key){done.add(key);declare()}
    toast('Кадр сохранён  ·  Альбом на N','camera',1810)
    if(g.dialog==='cameraRoll')read()
   }catch(err){toast('Не удалось сохранить кадр в браузере. Проверьте свободное место.','triangle-alert',4900)}
   finally{waiting=false}
  },'image/jpeg',.935)
  blinker.animate([{opacity:.803},{opacity:0}],{duration:316,easing:'ease-out'})
  sfx('shutter',0,.62)
  if(key){g.network();g.send({t:'photo',id:key,subject:subject.actor})}
 }
 function captureKey(e,down){
  if(!down||g.dialog||g.story||!g.active||g.party?.busy?.()||g.pitch?.busy?.()||e.altKey||e.ctrlKey||e.metaKey)return
  const k=e.code
  if(k==='KeyN'){if(!e.repeat){toggle(false);g.show('cameraRoll')}return true}
  if(!active&&k!=='KeyO')return
  if(k==='KeyO'||k==='Escape'||k==='KeyV'||k==='KeyP'||k==='KeyT'||k==='Enter'||k==='NumpadAdd'||k==='NumpadSubtract'||k==='KeyE'){
   e.preventDefault()
   if(e.repeat)return true
   if(k==='Escape'){toggle(false);return true}
   if(!active)toggle(true)
   else if(k==='KeyV')self=!self
   else if(k==='KeyT'){deadline=deadline?0:performance.now()+3000}
   else if(k==='NumpadAdd'||k==='NumpadSubtract')wheel({deltaY:k==='NumpadAdd'?-1:1,preventDefault(){}})
   else fire()
   return true
  }
 }
 function wheel(e){
  if(!active)return
  e.preventDefault()
  zoom=clamp(Math.round(zoom*(e.deltaY>0?.868:1.169)*10)/10,1,6)
  return true
 }
 function purge(){
   for(let it of film)URL.revokeObjectURL(it.src)
   film=[];albumLoaded=false
 }
 async function read(){
  if(reading)return
  reading=true
  try{
   const list=await spool(store=>store.getAll())
   if(closed||g.dialog!=='cameraRoll')return
   purge()
   film=list.reverse().map(q=>({...q,src:URL.createObjectURL(q.image)}))
   if(single&&!film.some(i=>i.id===single))single=''
   albumLoaded=true
  }catch(e){toast('Не удалось открыть фотоплёнку в этом браузере.','triangle-alert');albumLoaded=true}
  finally{reading=false;if(g.dialog==='cameraRoll')refresh(g)}
 }
 function images(){
   if(!albumLoaded){read();return '<div class="caption">Проявляем кадры…</div>'}
   if(!film.length)return '<div class="noShots">'+I('image',48)+'<h3>Первый снимок будет здесь</h3><p>Нажмите O в игре, чтобы достать камеру. Ещё раз нажмите O, чтобы снять. Вкладка «Фотозадания» подскажет сюжеты.</p></div>'
   return '<div class="snapRoll">'+film.map(it=>'<button data-do="snapView'+it.id+'"><img loading="lazy" alt="" src="'+it.src+'"><div>'+safe(it.label||titleFor(it.key)||categories[it.zone])+'<small>'+fileStamp(it.id)+'</small></div></button>').join('')+'</div><p class="caption">В этом браузере хранится '+film.length+' из '+max+' снимков. Выберите кадр, чтобы открыть на весь экран или скачать.</p>'
 }
 function objectives(){
  return '<div class="assignments">'+categories.map((name,i)=>{
   const list=shots.filter(q=>q[1]===i),count=list.filter(q=>done.has(q[0])).length
   return '<div><h3>'+name+'<small>'+count+'/'+list.length+'</small></h3>'+list.map(([key,n,what,text,icon])=>'<p class="'+(done.has(key)?'done':'')+'">'+I(done.has(key)?'circle-check':icon,20)+'<span>'+what+'<small>'+text+'</small></span></p>').join('')+'</div>'
  }).join('')+'</div>'
 }
 function shotCard(it){
   const heading=safe(it.label||titleFor(it.key)||categories[it.zone])
   return '<div class="shotCard">'+sub('aperture',fileStamp(it.id))+'<h2>'+heading+'</h2><img src="'+it.src+'" alt="'+heading+'"><p>'+safe(it.name)+' • '+birds[it.bird].name+' • '+categories[it.zone]+' • '+safe(it.code)+'</p><div class="row">'+btn('snapList','arrow-left','Альбом')+btn('snapSave','download','Скачать','gold')+btn('snapDelete','trash-2',confirm?'Подтвердить':'Удалить')+'</div></div>'
 }
 function panel(id){
   if(id!=='cameraRoll')return
   const it=film.find(i=>i.id===single)
   if(single&&it)return [shotCard(it),'extraWide']
   const tabs=['Фотоплёнка','Фотозадания  ·  '+done.size+'/'+shots.length]
   return [title('camera','Альбом','Объектив стаи  ·  N')+'<div class="photoTabs">'+tabs.map((n,i)=>'<button data-do="snapTab'+i+'" class="'+(panelTab===i?'active':'')+'">'+n+'</button>').join('')+'</div>'+
    (panelTab?objectives():images())+'<div class="row">'+btn('takePhoto','aperture','Взять камеру · O','gold')+'</div>','wide']
 }
 function click(id){
   if(id==='cameraRoll'){toggle(false);g.show('cameraRoll');return true}
   if(id==='takePhoto'){g.dismiss();toggle(true);return true}
   if(g.dialog!=='cameraRoll')return
   if(id.startsWith('snapTab'))panelTab=Number(id.at(-1))
   else if(id.startsWith('snapView')){single=+id.slice(8);confirm=false;g.show('cameraRoll');return true}
   else if(id==='snapList'||id==='close'&&single){single='';confirm=false;g.show('cameraRoll');return true}
   else if(id==='snapSave'){
    const it=film.find(i=>i.id===single);if(!it)return true
    const a=document.createElement('a')
    a.href=it.src;a.download='На волю - '+(it.label||titleFor(it.key)||categories[it.zone])+' - '+it.id+'.jpg';a.click();return true
   }else if(id==='snapDelete'){
     if(confirm){
      const id=single
      spool(store=>store.delete(id)).then(()=>{single='';confirm=false;if(g.dialog==='cameraRoll'){panelTab=0;g.show('cameraRoll');read()}})
      return true
     }
     confirm=true
   }else return
   refresh(g)
   return true
 }
 function dismiss(id){if(id==='cameraRoll'){single='';confirm=false;purge()}}
 async function saveParty(image,label,position=null,subject=null){
   if(!image||image.type!=='image/jpeg'||image.size<20||image.size>10*1024*1024)return false
   const msg={id:Date.now(),zone:g.s.zone,code:g.code,key:'',position:position||g.flight.p.toArray(),bird:subject?.bird??g.b,name:subject?.name??g.players.get(g.id)?.name,label:String(label||'Фотоохота').slice(0,62),image}
   try{
    const n=await spool(store=>store.count())
    if(n>=max){toast('В альбоме уже 96 кадров. Освободите место на N.','book-image',4800);return false}
    await spool(store=>store.put(msg))
    albumLoaded=false
    return true
   }catch{return false}
 }
 return {saveParty,panel,click,key:captureKey,peck(){if(active){fire();return true}},wheel,frame,camera,after,dismiss,
  clear(){toggle(false);purge()},destroy(){closed=true;purge()},
  active:()=>active}
}
