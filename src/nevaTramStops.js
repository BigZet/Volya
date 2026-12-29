import {PI,TAU,mix,mat,canvasTex} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {platformWalker} from './avenue'
import {tramRail,tramX,tramWire,tramStops,tramDue,stopClock,tramAt,firstJoint,jointSpacing} from './nevaTramRoute'
import {tramPlatform,tramSaloon} from './nevaFootboard'

const iron=0x374947,green=0x34615c,rim=0x91a19a,dark=0x293535,gold=0xd4a15b,brown=0xad6841
const X=tramX,Y=3.201,top=tramWire

function track(q,d,m){
 const z0=-145.12,z1=145.471,len=z1-z0,cz=(z0+z1)/2
 q.floor(X,3.069,cz,2.4,len,m.granite,0xb6aca1)
 for(const s of [-1,1]){
  const x=X+s*.762
  q.box(x,3.072,cz,.161,.014,len,m.cast,dark,14)
  q.box(x+s*.033,tramRail-.006,cz,.079,.012,len,m.cast,0xb6b8bb)
  q.box(x-s*.052,3.076,cz,.018,.009,len,m.cast,0x848382)
  q.floor(X+s*1.202,3.079,cz,.048,len,m.trim,0x656359)
  for(let z=firstJoint;z<z1;z+=jointSpacing){
   d.box(x,3.084,z,.129,.013,.047,m.cast,dark)
   for(let j of [-1,1])d.box(x-s*.118,3.079,z+j*.124,.121,.023,.079,m.cast,iron)
  }
 }
 for(const a of tramStops){
  const u=X+a.side*2.503
  for(const s of [-1,1]){
   const z=a.z+s*3.384
   for(let i=0;i<5;i++)d.floor(u-.826+.407*i,3.081,z,.189,1.497,m.paint,0xddceb0)
   q.floor(X+a.side*3.191,3.077,z,.087,2.071,m.paint,0xffdb73)
  }
 }
}
function catenary(w,q,d,m){
 const stops=[-144.864,-137.248,-117.866,-103.946,-85.112,-68.557,-56.799,-43.129,-28.644,-18.441,-5.572,7.196,20.701,34.528,48.624,60.994,71.698,85.497,102.713,116.179,128.176,142.617]
 for(let i=0;i<stops.length;i++){
  const z=stops[i],s=i%2===0?1:-1
  const x=X+s*3.776
  q.pole([x,3.156,z],[x,top+1.191,z],.086,m.cast,iron,8,.052,true)
  q.pole([x,3.153,z],[x,4.316,z],.142,m.cast,green,8,.12,true)
  for(let y of [3.36,4.222,top-.187,top+.474,top+1.132])d.pole([x,y,z],[x,y+.062,z],.131,m.cast,gold,7,.124,true)
  q.pole([x,top+.617,z],[X-s*.597,top+.614,z],.043,m.cast,iron,5)
  q.pole([x,top-.341,z],[X+s*.311,top+.614,z],.037,m.cast,iron,5)
  q.pole([x,top+1.107,z],[X-s*.597,top+.614,z],.019,m.cast,iron,5)
  q.pole([X+s*.837,top+.61,z],[X+s*.081,top+.028,z],.023,m.cast,iron,5)
  d.pole([X,top+.023,z],[X,top+.62,z],.012,m.cast,iron,5)
  for(let j of [0,1,2,3]){
   const a=mix(x,X,.211+.029*j)
   d.pole([a-.047,top+.615,z],[a+.047,top+.615,z],.082,m.trim,0xe8dbc4,7)
  }
  w.hit(x,6.542,z,.155,6.769,.155)
  w.perch([x-.207*s,top+.681,z],[X-s*.581,top+.681,z],'Консоль трамвайной линии')
  if(i===0)continue
  const prev=stops[i-1]
  q.pole([X,top,prev],[X,top,z],.016,m.cast,dark,5)
  const lift=u=>top+.608-1.071*u*(1-u)
  for(let j=0;j<4;j++){
   const u=j/4,v=(j+1)/4
   const a=[X,lift(u),mix(prev,z,u)],b=[X,lift(v),mix(prev,z,v)]
   q.pole(a,b,.014,m.cast,dark,4)
   if(j)d.pole(a,[X,top,a[2]],.012,m.cast,iron,4)
  }
 }
}
function plates(){
 const map=tile('tram/shelters',(c,W,H)=>{
  c.fillStyle='#153835';c.fillRect(0,0,W,H)
  for(let [i,s] of tramStops.entries()){
   const y=i*128
   c.fillStyle='#ebc991';c.fillRect(0,y+1,W,5);c.fillRect(0,y+122,W,4)
   c.fillStyle='#c64b37';c.fillRect(15,y+8,137,112)
   c.fillStyle='#fff0c7';c.font='bold 105px Georgia';c.textAlign='center';c.textBaseline='middle'
   c.fillText('6',83,y+67)
   c.font='bold 72px Georgia';c.fillText(s.name.toUpperCase(),581,y+66,W-204)
  }
  c.save();c.translate(0,768)
  c.fillStyle='#f0daa5';c.fillRect(0,0,W,256)
  c.fillStyle='#28413d';c.font='bold 34px Georgia';c.fillText('ЛИНИЯ № 6    •    ИСТОРИЧЕСКИЙ МАРШРУТ',W*.5,36)
  c.fillStyle='#bd4534';c.fillRect(85,116,W-169,10)
  c.font='bold 19px Arial'
  for(let [i,s] of tramStops.entries()){
   const x=86+i*170
   c.beginPath();c.arc(x,121,22,0,TAU);c.fillStyle='#b14836';c.fill()
   c.fillStyle='#f3e5b7';c.beginPath();c.arc(x,121,12,0,TAU);c.fill()
   c.fillStyle='#293e33';c.fillText(s.name,x,168,158)
  }
  c.font='28px Georgia';c.fillText('На Дворцовой открыт Музей механики',W*.5,219)
  c.restore()
 },1024)
 return mat(0xffffff,.526,.171,{map,emissiveMap:map,emissive:0xffe6af,emissiveIntensity:.276,vertexColors:true})
}
function schedule(){
 const map=canvasTex(512,512,()=>{})
 const c=map.image.getContext('2d')
 const board=mat(0xffffff,.539,.082,{map,emissiveMap:map,emissive:0xffcb76,emissiveIntensity:.818,vertexColors:true})
 board.userData.shadow=false
 const times=[]
 function draw(i,now){
  const {here,seconds,dir}=tramDue(i,now)
  const duration=Math.ceil(seconds),minutes=Math.floor(duration/60)
  const text=(minutes?minutes+' мин ':'')+String(duration%60).padStart(2,'0')+' с'
  const msg=here?'Посадка':dir<0?'Дворцовая':'За Обводным'
  if(times[i]===msg+text)return
  times[i]=msg+text
  c.save();c.translate(0,i*84)
  c.fillStyle='#101c1b';c.fillRect(0,0,512,84)
  c.textBaseline='middle';c.textAlign='left';c.fillStyle=here?'#90efc3':'#f0d892'
  c.font='bold 38px Georgia';c.fillText(msg,9,44,274)
  c.font='bold 38px Consolas, monospace';c.textAlign='right';c.fillText(text,497,44,204)
  c.restore();map.needsUpdate=true
 }
 return {board,draw}
}

function shelter(w,q,d,m,sign,screen,i){
 const {side:s,z}=tramStops[i],a=-s*PI*.5,x=X+s*4.603
 const p=q.cloneAt(x,z,a),r=d.cloneAt(x,z,a)
 const h=Y+2.467,span=4.571
 p.box(0,h,.031,span,.139,1.336,m.cast,green)
 p.box(0,h+.089,.031,span+.139,.04,1.428,m.cast,gold)
 p.box(0,h+.14,.033,span-.056,.079,1.319,m.sheet,green)
 p.box(0,h+.097,.724,span-.217,.535,.126,m.cast,iron)
 p.plane(0,h+.105,.794,span-.281,.479,sign,0xffffff,coords(.001,1-(i+1)*.125+.001,.998,.122))
 r.box(0,h-.963,-.377,3.876,.791,.076,m.wood,brown)
 r.plane(0,h-.961,-.328,3.82,.762,sign,0xffffff,coords(.001,.003,.998,.246))
 p.box(0,h-.279,.534,2.104,.384,.16,m.cast,iron)
 p.plane(0,h-.278,.622,2.056,.335,screen,0xffffff,coords(.003,1-((i+1)*84-1)/512,.994,82/512))
 for(const e of [-1,1]){
  const u=e*2.091
  p.pole([u,Y,-.37],[u,h,-.37],.067,m.cast,iron,8)
  p.pole([u,Y,.472],[u,h,.472],.052,m.cast,iron,8)
  p.pole([u,h-.524,.472],[u-e*.56,h,.472],.044,m.cast,green,5)
  for(const z of [-.37,.472]){
   r.pole([u,Y,z],[u,Y+.339,z],.086,m.cast,green,8,.079,true)
   r.pole([u,h-.191,z],[u,h-.118,z],.097,m.cast,gold,7,.096,true)
  }
  for(const y of [.377,.753,1.039])r.pole([u,Y+y,-.373],[u,Y+y,.487],.031,m.cast,green)
  p.box(e*1.259,Y+.213,-.056,.112,.461,.446,m.cast,iron)
 }
 for(let j=0;j<4;j++){
  const y=Y+.521+j*.113
  r.box(0,y,-.274-j*.018,3.553,.094,.049,m.wood,brown)
  r.box(0,Y+.451,-.191+j*.113,3.597,.076,.111,m.wood,brown)
 }
 for(let k=0;k<8;k++){
  const u=-1.928+k*.554
  r.box(u,h+.194,0,.026,.067,1.285,m.cast,iron)
 }
 w.hit(x,Y+.241,z,.556,.484,3.612)
 w.hit(x+s*.343,Y+.988,z,.173,1.984,4.27)
 w.hit(x,Y+2.451,z,1.364,.468,span)
 w.perch(p.point(-2.01,h+.391,.673),p.point(2.01,h+.391,.673),'Остановка «'+tramStops[i].name+'»')
 for(const e of [-1,1])w.hit(x,Y+1.092,z+2.097*e,.987,2.183,.154)
}
export function tramAvenue(w,m){
 const q=new Panorama(),d=new Panorama()
 track(q,d,m);catenary(w,q,d,m)
 const names=plates(),screen=schedule()
 const walkers=Array.from({length:tramStops.length+1},(_,i)=>platformWalker(w,i))
 const poses=new Array(walkers.length)
 for(let i=0;i<tramStops.length;i++){
  shelter(w,q,d,m,names,screen.board,i)
 }
 q.flush(w.scene,{name:'Маршрут № 6 · контактная сеть и остановки',distance:125})
 d.flush(w.scene,{name:'Маршрут № 6 · скамьи и арматура',distance:49,cast:false})
 let next=0
 w.tick((t,dt,s,p,now)=>{
  poses.fill(null)
  for(let i=0;i<tramStops.length;i++){
   const stop=tramStops[i],near=Math.abs(p.x-X)<57&&Math.abs(p.z-stop.z)<57
   if(!near)continue
   if(t>=next)screen.draw(i,now)
   const {elapsed,walker}=stopClock(i,now)
   poses[walker]=tramPlatform(i,elapsed)
  }
  if(Math.abs(p.x-X)<57){
   const tram=tramAt(now)
   if(Math.abs(p.z-tram.z)<58)poses[tram.passenger]=tramSaloon(tram)
  }
  for(let j=0;j<walkers.length;j++)walkers[j](t,poses[j],p)
  if(t>=next)next=t+.167
 })
}
