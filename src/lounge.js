import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {flatSpine} from './bookPress'
import {cushions,sofaAO} from './homeTextiles'
import {couchDetails,mainDetails} from './homeTouch'
import {scenery} from './worldProps'
import {sites} from './shared'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'

function arabesque(c,x,y,k,shade,alt){
 c.save();c.translate(x,y);c.scale(k,k)
 function motif(s,col){
  c.globalAlpha=.92;c.fillStyle=col
  c.beginPath();c.moveTo(0,-s);c.lineTo(.5*s,-.5*s);c.lineTo(.45*s,-.37*s);c.lineTo(.8*s,-.28*s);c.lineTo(s,0)
  c.lineTo(.8*s,.28*s);c.lineTo(.45*s,.37*s);c.lineTo(.5*s,.5*s);c.lineTo(0,s)
  c.lineTo(-.5*s,.5*s);c.lineTo(-.45*s,.37*s);c.lineTo(-.8*s,.28*s);c.lineTo(-s,0)
  c.lineTo(-.8*s,-.28*s);c.lineTo(-.45*s,-.37*s);c.lineTo(-.5*s,-.5*s);c.closePath();c.fill()
 }
 motif(1,shade);motif(.811,alt);motif(.706,shade);motif(.442,alt);motif(.23,shade)
 for(let i=0;i<4;i++){
  c.rotate(PI/2);c.fillStyle=alt;c.fillRect(-.042,.523,.084,.074)
 }
 c.restore()
}
function rugMap(){
 return tile('kilim',(c,w,h)=>{
  const next=rng(741)
  const deep='#2b4f4b', rust='#a45634',sand='#e8ce9f',ochre='#c47a36',linen='#efe0c6',muted='#927052'
  c.fillStyle=rust;c.fillRect(0,0,w,h)
  for(let [d,col] of [[7,sand],[11,deep],[17,linen],[23,deep],[67,sand],[74,rust],[79,linen],[89,muted],[95,linen],[104,sand],[111,linen]]){
   c.fillStyle=col;c.fillRect(d,d,w-d*2,h-d*2)
  }
  for(let x=45;x<w-35;x+=39)for(let y of [44,h-44])arabesque(c,x,y,14,sand,rust)
  for(let y=82;y<h-61;y+=39)for(let x of [44,w-44])arabesque(c,x,y,14,sand,ochre)
  c.save();c.beginPath();c.rect(104,104,w-208,h-208);c.clip()
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
   const x=w*.5+i*179+(j%2)*89.5,y=h*.5+106*j
   const shade=[rust,ochre,muted,deep][(i+3*j+48)%4]
   arabesque(c,x,y,66,shade,linen)
   for(let a of [-1,1])for(let b of [-1,1])arabesque(c,x+55*a,y+51*b,15,shade,linen)
  }
  c.restore()
  for(let y=0;y<h;y+=2){
   c.fillStyle=next()>.5?'#563314':'#faf5e4'
   c.globalAlpha=.071+next()*.131
   c.fillRect(0,y,w,1)
  }
  c.globalAlpha=1
  let p=c.getImageData(0,0,w,h)
  for(let i=0;i<p.data.length;i+=4){
   let f=(next()-.5)*24
   let x=(i/4)%w,y=Math.floor((i/4)/w)
   let u=.112+.095*Math.cos(y*.019)*Math.sin(x*.03)+.072*Math.sin((x+y)*.177)
   for(let k=0;k<3;k++)p.data[i+k]=mix(p.data[i+k],228,u)+f
  }
  c.putImageData(p,0,0)
 },1010,1218)
}
function rug(w){
 const g=w.g,cx=-2.594,cz=-.213,width=3.692,depth=4.39
 const mat=cloth(0xf6efdf,.63);mat.map=rugMap()
 box(g,cx,.008,cz,width,.014,depth,0x986748,.006,1)
 const r=plane(g,cx,.016,cz,width-.008,depth-.008,mat)
 r.rotation.x=-PI/2
 r.castShadow=false
 w.hit(cx,.008,cz,width,.016,depth)
 let next=rng(94)
 for(let s of [-1,1])for(let j=0;j<137;j++){
  const x=cx-width*.5+width*(j+.5)/137,z=cz+s*depth*.5
  let dx=(next()-.5)*.024,dz=.056+next()*.028
  rod(g,[x,.011,z-s*.004],[x+dx,.003,z+s*dz],.0055,j%3?0xe1cda1:0xc89d78,5,.0078)
 }
}
// Project evenly spaced directions onto a superellipse. Taking powers of
// the axes alone leaves large, nearly empty faces and pinched corner shading.
function squircle(t,e){
 const a=Math.cos(t),b=Math.sin(t),p=2/e
 const scale=(Math.abs(a)**p+Math.abs(b)**p)**(-e*.5)
 return [a*scale,b*scale]
}
export function puff(g,x,y,z,w,h,d,cloth,exp=.46,seamColor=null,seed=.51,pressure=null){
 const point=(u,v)=>{
  const a=TAU*u,b=PI*(v-.5)
  const [r,dr]=squircle(b,exp),[ax,az]=squircle(a,exp)
  let px=ax*r,py=dr,pz=az*r
  const dimples=Math.sin(a*8+seed*3.14)*Math.sin(a*4+v*.7+seed)
  const rim=Math.max(Math.abs(px),Math.abs(pz))
  const rumple=(.014+.042*Math.abs(dimples))*Math.abs(py)*Math.exp(-8*Math.abs(1-rim))
  px*=1-.27*rumple
  pz*=1-.48*rumple
  py*=1-rumple+.008*Math.sin(a*6)*r
  return [x+.5*w*px,y+.5*h*py,z+.5*d*pz]
 }
 // Project a continuous weave across the broad face of a cushion. Polar
 // coordinates would gather a plaid pattern into a pinwheel at the centre.
 const nu=pressure?52:44,nv=pressure?28:20
 let geo=stitch(grid(nu,nv,(u,v)=>{
  const p=point(u,v)
  let a=(p[0]-x)/w+.5,b=(p[1]-y)/h+.5,c=(p[2]-z)/d+.5
  let rgb
  if(pressure){
   const stain=pressure(p[0],p[2])*smooth((b-.5)*2)
   rgb=C(0xffffff).multiplyScalar(1-.901*stain)
   p[1]-=.027*stain
  }
  return {p,uv:h<=w&&h<=d?[a,1-c]:w<=d?[1-c,b]:[a,b],c:rgb}
 },true),nu,nv)
 for(let offset of [0,nv*(nu+1)]){
  const n=geo.attributes.normal,avg=V()
  for(let i=0;i<nu;i++)avg.add(V().fromBufferAttribute(n,offset+i))
  avg.normalize()
  for(let i=0;i<=nu;i++)n.setXYZ(offset+i,avg.x,avg.y,avg.z)
 }
 if(pressure){cloth=cloth.clone();cloth.vertexColors=true}
 mesh(g,geo,cloth)
 if(seamColor){
  const path=Array.from({length:64},(_,i)=>point(i/64,.51))
  pipe(g,path,.0047,seamColor,74,5,true)
 }
}
export function throwPillow(g,x,y,z,angle,tone,alt,k){
 const p=group(g,x,y,z);p.rotation.order='YXZ';p.rotation.z=angle;p.rotation.x=-1.25;p.rotation.y=.21
 let m=cloth(tone,.69)
 if(k===0)m.map=tile('pillowprint',(c,w,h)=>{
  c.fillStyle='#eed196';c.fillRect(0,0,w,h)
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
   let x=(i+.5)*w/6,y=(j+.5)*h/5
   arabesque(c,x,y,34,j%2?'#ba693c':'#406556','#fce7c1')
  }
 })
 puff(p,0,0,0,.503,.222,.527,m,.56,alt,k*.207)
}
function sofa(w,m){
 const g=w.g,x=-1.592,z=.218
 const p=group(g,x,0,z);p.rotation.y=-PI*.5
 const linen=cloth(0xe3c99a,.81),side=cloth(0xd2b889,.77),edge=0x977957
 const width=2.523
 for(let a of [-1,1])for(let j of [-1,1]){
  let x=a*1.099,z=j*.378
  tapered(p,x,.099,z,.081,.176,.083,.053,.055,m.nut,.007)
  ao(p,x,.017,z,.184,.164,.63)
 }
 box(p,0,.216,0,width,.165,1.011,side,.052,2)
 block(p,0,.169,.001,width+.016,.066,1.023,m.oak,1.36,.016)
 puff(p,0,.585,-.414,width-.036,.805,.248,side,.237)
 for(let a of [-1,1]){
  puff(p,a*1.145,.462,0,.244,.507,1.027,side,.302)
  puff(p,a*.512,.384,.102,1.008,.237,.836,linen,.275,edge,a*.2,sofaAO)
  const b=group(p,a*.512,.713,-.237)
  b.rotation.x=-1.315
  puff(b,0,0,0,1.027,.287,.636,linen,.38,edge,.73+a*.28)
 }
 w.hit(x,.314,z,1.014,.382,width)
 w.hit(x+.441,.7,z,.212,.533,width)
 for(let a of [-1,1])w.hit(x,.577,z+a*1.148,1.016,.265,.246)
 cushions(w,'sofa')
 const blanket=cloth(0x427972,.86);blanket.side=T.DoubleSide;blanket.vertexColors=true
 const path=new T.CatmullRomCurve3([V(0,.535,-.094),V(0,.535,.118),V(0,.535,.356),V(0,.517,.484),V(0,.415,.557),V(0,.224,.564),V(0,.075,.579)])
 const surface=(u,v)=>{
  const p=path.getPoint(v)
  const delta=.012*Math.sin(u*23+v*2.9)+.006*Math.cos(v*18+u*14)
  const f=smooth((v-.413)*4)
  p.x=.368+u*.51+.016*Math.sin(v*8)
  p.y+=delta*(1-f)-.008*f*u
  p.z+=delta*f+.011*u
  return p
 }
 mesh(p,grid(28,27,(u,v)=>{
  const p=surface(u,v),a=sofaAO(p.x,p.z)*smooth((.58-v)*4)
  p.y-=.016*a
  return {p,uv:[u,v*1.43],c:C(0xffffff).multiplyScalar(1-.922*a)}
 },true),blanket)
 for(let j=0;j<31;j++){
  let pt=surface(j/30,.994)
  rod(p,pt,[pt.x+.002,.016,pt.z+.011],.0041,j%3?0x507f67:0xe4be78,5)
 }
 for(let v of [.821,.844,.899,.927]){
  let ps=[]
  for(let j=0;j<19;j++){
   let pt=surface(j/18,v);pt.z+=.002
   ps.push(pt)
  }
  pipe(p,ps,.0034,0xe4b164,27,5)
 }
 ao(p,0,.018,.013,3.986,1.742,.57)
}
function mobile(w,m,g){
 const p=group(g,-3.236,.574,.073)
 p.rotation.y=.316
 ao(p,0,0,0,.518,.601,.57)
 ao(p,0,.159,0,.314,.248,.53)
 for(let i=0;i<3;i++){
  let book=group(p,0,.027+.052*i,0)
  book.rotation.y=[-.253,.162,.217][i]
  box(book,0,0,0,.255,.043,.376,0xf9dfb0,.004,1)
  for(let a of [-1,1])box(book,0,a*.023,0,.274,.006,.386,[0x224552,0x994329,0xa97738][i],.002,1)
  const edge=group(book,-.131,0,0)
  edge.rotation.y=-PI*.5
  flatSpine(edge,0,0,0,.386,.051,[4,16,27][i])
 }
 box(p,0,.171,0,.203,.019,.187,m.iron,.008)
 for(let x of [-.067,.067])box(p,x,.187,.065,.032,.017,.041,m.gun,.004,1)
 let phone=group(p,0,.284,.029);phone.rotation.x=-.364
 capsule(phone,0,0,0,.122,.226,.018,.017,m.gun)
 capsule(phone,0,0,.009,.115,.219,.004,.015,0x141819)
 const map=tile('call',(c,w,h)=>{
  let grad=c.createLinearGradient(0,0,w,h)
  grad.addColorStop(0,'#184349');grad.addColorStop(1,'#0c282e')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  c.fillStyle='#e4efe6';c.font='bold 53px Arial';c.textAlign='center';c.fillText('17:42',w/2,h*.232)
  c.fillStyle='#aac9bd';c.font='bold 17px Arial';c.fillText('ПЯТНИЦА',w/2,h*.306)
  c.fillStyle='#ffc555';c.beginPath();c.roundRect(w*.31,h*.47,w*.38,w*.38,22);c.fill()
  c.strokeStyle='#143836';c.lineWidth=7;c.beginPath()
  c.roundRect(w*.397,h*.541,w*.21,h*.093,7);c.stroke();c.beginPath()
  c.arc(w*.5,h*.54,w*.056,PI,TAU);c.stroke()
  c.fillStyle='#f3f2dd';c.font='bold 17px Arial';c.fillText('Доставка',w*.5,h*.731)
  c.fillRect(w*.3,h*.946,w*.4,h*.01)
 },256,490)
 plane(phone,0,0,.0116,.105,.201,flat(0xffffff,{map,toneMapped:false}))
 capsule(phone,0,.096,.012,.043,.007,.003,.003,0x091111)
 disk(phone,.014,.096,.013,.002,.002,0x263430,15)
 let stand=box(p,0,.224,-.032,.047,.104,.039,m.iron,.009)
 stand.rotation.x=.11
 pipe(p,[[0,.219,-.036],[0,.247,-.029],[0,.265,.003],[0,.269,.024]],.011,m.iron,12,8)
 let pad=box(p,0,.271,.017,.094,.071,.012,m.gun,.007,1)
 pad.rotation.x=-.364
 let fx=glow(p,0,.288,.082,.28,0x6bc6ba,.11)
 w.tick((t,dt,s)=>fx.material.opacity=s.addressKnown?.19+.105*Math.sin(t*4.4):.067)
}
function remote(w,m,g){
 let p=group(g,-2.736,.594,.486)
 let contact=ao(g,-2.736,.574,.486,.151,.387,.87);contact.rotation.z=.582
 let soft=ao(g,-2.718,.574,.494,.231,.492,.5);soft.rotation.z=.582
 p.rotation.order='YXZ';p.rotation.y=.582;p.rotation.x=-PI/2
 capsule(p,0,.012,0,.092,.279,.031,.026,m.iron)
 capsule(p,0,.012,.0156,.084,.268,.007,.023,0x282c2f)
 const power=mat(0xdd3321,.43,.06,{emissive:0xe6310b,emissiveIntensity:.38})
 disk(p,-.023,.115,.021,.012,.006,power,18)
 const circ=ring(p,-.023,.115,.0244,.006,.0012,m.shell,18,PI*1.62);circ.rotation.z=PI*.69
 box(p,-.023,.12,.0248,.002,.008,.002,m.shell)
 disk(p,0,.047,.022,.031,.004,0x68635a,24)
 disk(p,0,.047,.024,.019,.004,m.iron,22)
 disk(p,0,.047,.026,.015,.004,0x242d32,18)
 for(let j=0;j<4;j++)for(let i=0;i<3;i++){
  let x=.0236*(i-1),y=.002-.019*j
  box(p,x,y,.021,.018,.012,.006,0xa3a29c,.003,1)
 }
 for(let j=0;j<4;j++)box(p,(j-1.5)*.018,-.077,.021,.015,.008,.006,[0xcc4334,0x439560,0xe49b24,0x4378a8][j],.003,1)
 for(let i=0;i<2;i++)disk(p,(i-.5)*.036,-.1,.021,.008,.005,0x525754,12)
 let light=glow(p,-.022,.118,.038,.092,0xff371c,.31)
 w.tick((t,dt,s,pos,now)=>{
  let f=.23+.22*Math.sin(t*3.84)
  light.material.opacity=s.distracted>now?.03:f
  power.emissiveIntensity=s.distracted>now?.1:.2+f
 })
}
function table(w,m,b){
 const g=w.g,x=-3.101,z=.241
 const p=group(g,x,0,z)
 const top=block(p,0,.538,0,1.076,.069,1.568,m.nut,1.76,.032)
 block(p,0,.221,0,.957,.044,1.416,m.oak,1.88,.014)
 for(let a of [-1,1])for(let j of [-1,1]){
  const px=.434*a,pz=.655*j
  tapered(p,px,.269,pz,.069,.49,.069,.048,.048,m.oak,.008)
  box(p,px,.072,pz,.054,.102,.054,m.gun,.005,1)
  ao(p,px,.017,pz,.193,.193,.54)
  w.hit(x+px,.26,z+pz,.066,.486,.066)
 }
 w.hit(x,.538,z,1.076,.069,1.568)
 w.hit(x,.221,z,.96,.044,1.416)
 ao(p,0,.017,0,1.88,2.56,.51)
 let a=group(p,0,.573,0);a.rotation.y=-.496
 for(let j=0;j<4;j++){
  let q=group(p,.067,.252+.034*j,.304);q.rotation.y=-.172+.072*j
  box(q,0,0,0,.391,.03,.553,[0xd8b879,0xddbd94,0x8f3f27,0xccab6c][j],.005)
 }
 mobile(w,m,g)
 remote(w,m,g)
 let tray=group(p,-.173,.575,.469)
 ao(tray,0,0,0,.468,.419,.74)
 profile(tray,0,0,0,[[0,0],[.151,0],[.159,.024],[.153,.031],[.149,.012],[0,.012]],m.brass,22)
 couchDetails(w,g,m)
 scenery(w,'Geranium',[[-3.286,.5735,-.333,-.283,.553]],{distance:19,tag:'Герань'})
}

function aquarium(){
 const map=canvasTex(768,432,(c,w,h)=>{})
 map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const c=map.image.getContext('2d')
 const next=rng(773)
 const fish=Array.from({length:11},(_,i)=>({
  speed:24+next()*37,y:74+next()*243,scale:.45+next()*.44,phase:next()*800,dir:i%2?1:-1,
  color:['#ef8c29','#f3b642','#53c2af','#489ec3','#fa6745','#ffa625'][i%6]
 }))
 let last=-1
 function paint(t){
  if(t-last<.062)return
  last=t
  const grad=c.createLinearGradient(0,0,0,432)
  grad.addColorStop(0,'#66d2de');grad.addColorStop(.25,'#167387');grad.addColorStop(1,'#072d40')
  c.fillStyle=grad;c.fillRect(0,0,768,432)
  for(let i=0;i<8;i++){
   let x=i*116+Math.sin(t*.81+i*4.41)*17-93
   c.fillStyle='rgba(174,255,231,.076)'
   c.beginPath();c.moveTo(x,0);c.lineTo(x+38,0);c.lineTo(x-98,411);c.lineTo(x-229,411);c.closePath();c.fill()
  }
  c.lineWidth=2
  for(let i=0;i<24;i++){
   let x=(Math.sin(489*i)*.5+.5)*768
   c.strokeStyle='rgba(192,240,255,.57)'
   c.beginPath();c.arc(x+7*Math.sin(1.16*t+5*i),423-((t*37+71*i)%427),3+(i%4),0,TAU);c.stroke()
  }
  const water=(y,rgb,height)=>{
   c.fillStyle=rgb
   for(let j=0;j<76;j++){
    const x=j*11,k=height*(.65+.41*Math.sin(j*58.2))*(.7+.3*Math.sin(j*7))
    c.beginPath();c.moveTo(x-5,y)
    c.bezierCurveTo(x-17,y-.4*k,x-12,y-.72*k,x+Math.sin(.58*t+j*.28)*23,y-k)
    c.bezierCurveTo(x+7,y-.691*k,x-4,y-.51*k,x+8,y);c.fill()
   }
  }
  water(432,'#175a5c',168)
  for(let f of fish){
   const x=((t*f.speed+f.phase)%975)-103
   c.save()
   c.translate(f.dir===1?x:768-x,f.y+18*Math.sin(t*1.06+f.phase))
   c.scale(f.scale*f.dir,f.scale)
   c.fillStyle=f.color;c.strokeStyle='#142532';c.lineWidth=4
   c.beginPath();c.moveTo(-26,0);c.lineTo(-83+Math.cos(t*8)*13,-24)
   c.quadraticCurveTo(-72,0,-83+Math.cos(t*8)*13,24);c.closePath();c.fill();c.stroke()
   c.beginPath();c.ellipse(0,0,49,26,0,0,TAU);c.fill();c.stroke()
   c.strokeStyle='#f8eacf';c.lineWidth=9
   for(let a of [-16,12]){
    c.beginPath();c.moveTo(a,-22);c.quadraticCurveTo(a-10,4,a+3,22);c.stroke()
   }
   c.fillStyle='#102638';c.beginPath();c.arc(29,-6,5.2,0,TAU);c.fill()
   c.fillStyle='#f4ffe6';c.beginPath();c.arc(30,-8,1.93,0,TAU);c.fill()
   c.restore()
  }
  water(431,'#0a3438',98)
  c.fillStyle='#072831'
  for(let i=0;i<20;i++){c.beginPath();c.ellipse(i*43,430,35,17+11*Math.sin(i*4),0,0,TAU);c.fill()}
  map.needsUpdate=true
 }
 paint(.32)
 return {map,paint}
}
function tv(w,m){
 const g=group(w.g,-5.369,1.628,-.972)
 g.rotation.y=PI*.5
 block(g,0,0,-.034,1.331,.754,.104,m.iron,1,.009)
 box(g,0,0,0,2.024,1.176,.061,m.iron,.018)
 box(g,0,0,.032,1.987,1.119,.013,mat(0x09141c,.344,.37,{envMapIntensity:.32}),.004)
 box(g,0,-.579,.031,.39,.026,.023,m.gun,.007)
 const aquariumScene=aquarium()
 const screen=plane(w.live,-5.328,1.628,-.972,1.97,1.104,flat(0xffffff,{map:aquariumScene.map,toneMapped:false}))
 screen.rotation.y=PI/2
 w.tvDisplay=screen
 let led=oval(g,0,-.572,.047,.013,.004,.005,mat(0x7e3923,.34,.25,{emissive:0xefa15a,emissiveIntensity:.96}),10)
 let light=glow(g,0,0,.151,2.53,0x53dbff,.16)
 w.tick((t,dt,s,pos,now)=>{
  screen.visible=s.distracted>now
  light.visible=screen.visible;led.visible=!screen.visible
  if(screen.visible)aquariumScene.paint(t)
 })
 w.hit(-5.402,1.628,-.972,.152,1.179,2.025)
}
function turntable(w,m){
 let x=-4.983,z=-1.319
 const g=group(w.g,x,.582,z)
 g.rotation.y=PI/2
 for(let a of [-1,1])for(let j of [-1,1])cyl(g,.266*a,.031,.174*j,.034,.061,m.iron,12)
 block(g,0,.091,0,.651,.081,.454,m.nut,1.19,.011)
 box(g,0,.139,0,.624,.024,.437,m.iron,.006)
 box(g,0,.077,.227,.613,.033,.016,m.gun,.004)
 cyl(g,-.087,.159,0,.204,.027,m.chrome,36)
 let disc=group(w.live,x,.756,z+.087)
 cyl(disc,0,0,0,.197,.01,m.iron,44)
 for(let k=0;k<9;k++)circ(disc,0,.005,0,.073+.014*k,.001,0x41403c,32)
 cyl(disc,0,.005,0,.062,.006,0xc25427,26)
 cyl(disc,0,.014,0,.008,.016,m.chrome,15)
 box(disc,.029,.009,0,.033,.003,.011,0xf3d381)
 pack(disc)
 cyl(g,.196,.171,-.097,.049,.061,m.chrome,20)
 pipe(g,[[.196,.19,-.097],[.185,.222,-.041],[.141,.219,.018],[.096,.205,.103],[.046,.196,.118]],.009,m.chrome,12,9)
 box(g,.047,.192,.121,.042,.022,.023,m.iron,.005)
 for(let j=0;j<3;j++)cyl(g,.154+.052*j,.165,.147,.018,.026,m.chrome,18)
 let led=oval(g,.157,.18,.147,.009,.004,.009,mat(0x7e3514,.44,.06,{emissive:0xff7831,emissiveIntensity:1.66}),12)
 let gl=glow(g,.157,.19,.147,.11,0xff9851,.31)
 w.tick((t,dt,s)=>{
  if(s.music)disc.rotation.y-=dt*3.491
  gl.visible=led.visible=s.music
 })
}
function mediaWall(w,m,b){
 const g=w.g,x=-5.019,z=-1.136
 const p=group(g,x,0,z);p.rotation.y=PI/2
 for(let a of [-1,1])for(let j of [-1,1]){
  const x=1.474*a,z=.181*j
  tapered(p,x,.098,z,.084,.182,.077,.056,.072,m.nut,.006)
  ao(p,x,.003,z,.189,.172,.62)
 }
 block(p,0,.198,0,3.372,.056,.574,m.oak,1.87,.01)
 block(p,0,.556,0,3.411,.052,.598,m.cane,1.96,.013)
 block(p,0,.373,-.271,3.324,.316,.036,m.nut,1.764,.004)
 for(let i=0;i<5;i++){
  block(p,(i-2)*.831,.368,0,.045,.367,.545,m.oak,1.54,.006)
 }
 books(p,-.738,.229,.248,.588,.273,rng(339))
 books(p,.151,.229,.251,.454,.254,rng(82))
 for(let a of [-1,1]){
  let x=1.245*a
  box(p,x,.374,.251,.782,.289,.04,m.jade,.008)
  let slat=mat(0x38695e,.57,.196)
  for(let j=0;j<19;j++){
   box(p,x+(j-9)*.039,.374,.276,.013,.281,.015,slat,.004,1)
  }
  disk(p,x,.374,.287,.029,.041,m.brass,16)
 }
 for(let side of [-1,1]){
  let g=group(p,side*1.016,.581,0)
  block(g,0,.173,0,.236,.347,.288,m.nut,1,.011)
  box(g,0,.17,.146,.218,.319,.015,m.iron,.005)
  for(let [h,r] of [[.248,.046],[.112,.081]]){
   disk(g,0,h,.159,r,.011,0x342e2b,24)
   ring(g,0,h,.166,r,.006,m.chrome,23)
   disk(g,0,h,.166,r*.632,.009,m.iron,24)
   oval(g,0,h,.176,r*.314,r*.314,r*.141,m.gun,16)
  }
 }
 broadPlant(p,b,-1.455,.586,0,.659,.139,rng(9382),1,11,{quality:1,potColor:0xcc8554})
 for(let j=0;j<3;j++){
  let q=group(p,1.396,.617+.068*j,-.036)
  q.rotation.y=.187*j
  box(q,0,0,0,.287,.047,.436,0xf7dec1,.002)
  for(let side of [-1,1])box(q,0,side*.027,0,.306,.009,.453,[0xb36337,0xc2994d,0x275050][j],.002)
  box(q,0,0,.222,.297,.059,.011,[0xb36337,0xc2994d,0x275050][j],.002)
 }
 ao(p,0,.001,0,4.593,1.178,.54)
 w.hit(x,.37,z,.611,.426,3.412)
 w.hit(x,.684,-1.318,.475,.173,.648)
 tv(w,m)
 turntable(w,m)
}
function date(w,m,b){
 let g=w.g,x=-2.047,z=-3.967
 const p=group(g,x,0,z)
 block(p,0,.931,0,1.649,.073,.631,m.cane,1.294,.016)
 w.hit(x,.931,z,1.649,.073,.631)
 for(let a of [-1,1]){
  for(let j of [-1,1]){
   let tx=.655*a,tz=.203*j
   rod(p,[tx,.019,tz],[tx,.912,tz],.026,m.iron,10)
   cyl(p,tx,.062,tz,.033,.117,m.antique,15)
   ao(p,tx,.002,tz,.167,.166,.62)
  }
  rod(p,[.661*a,.156,-.217],[.661*a,.155,.214],.018,m.iron,10)
 }
 block(p,0,.17,0,1.416,.032,.451,m.oak,1.3,.005)
 books(p,-.518,.192,.163,.458,.273,rng(391))
 trailing(p,b,.451,.187,0,.142,rng(228),0x39665e,5)
 flowers(p,b,-.582,.968,-.089,.697,rng(329),0xee6e85,0x427475)
 flowers(p,b,.597,.968,-.084,.571,rng(837),0xffb396,0xba6842)
 const seat=group(p,0,1.093,0)
 rod(seat,[-.332,0,0],[.339,0,0],.026,m.oak,18)
 w.hit(x,1.093,z,.642,.053,.096)
 for(let a of [-1,1]){
  cyl(seat,a*.294,-.051,0,.018,.145,m.brass,14)
  pipe(seat,[[0,.204,-.123],[a*.207,.391,-.123],[a*.255,.509,-.123],[a*.181,.613,-.123],[0,.526,-.123]],.008,m.brass,16,7)
 }
 for(let a of [-1,1]){
  rod(seat,[a*.294,-.021,0],[a*.182,.341,-.123],.006,m.antique,8)
 }
 let love=group(w.live,x,1.093,z)
 for(let i=0;i<22;i++){
  const a=i*TAU/22
  const px=.198*Math.sin(a)**3
  const py=.473+.012*(13*Math.cos(a)-5*Math.cos(a*2)-2*Math.cos(a*3)-Math.cos(4*a))
  oval(love,px,py,-.088,.013,.012,.013,mat(0xfdd7ac,.29,.07,{emissive:0xff6d55,emissiveIntensity:1.2}),8)
 }
 pack(love)
 const halo=glow(love,0,.419,-.117,.742,0xfe6071,.36)
 w.tick((t,dt,s)=>{love.visible=s.pairs.includes(2);halo.material.opacity=.44+.13*Math.sin(t*3.7)})
}
function ball(w){
 const g=group(w.live,-1.25,.139,-1.25)
 const shell=cloth(0xc65829,.83)
 oval(g,0,0,0,.121,.121,.121,shell,24)
 let next=rng(639)
 for(let i=0;i<30;i++){
  let y=next()*.171-.085
  let r=Math.sqrt(.121**2-y**2)
  let base=group(g);base.rotation.set(next()*PI,next()*TAU,next()*3)
  ring(base,0,0,y,r+.001,.004,i%6?0xb7532e:0xf1b461,26)
 }
 pack(g)
 let shadow=ao(w.live,-1.25,.017,-1.25,.383,.383,.63)
 w.ball=g
 w.ballShadow=shadow
 w.tick((t,dt,s,pos,now)=>{
  if(w.ballPhysics)return
  const f=saturate((now-s.ball)*.000413),q=Math.sin(f*PI)
  let x=.716*q,z=-.621*q
  g.position.x=-1.25+x;g.position.z=-1.25+z
  shadow.position.x=g.position.x;shadow.position.z=g.position.z
  g.position.y=.142+.163*Math.abs(Math.sin(f*PI*4))*(1-f)**2
  g.rotation.x=z/.12;g.rotation.z=-x/.12
 })
}
export function lounge(w,m,b){
 const old=w.g
 w.g=w.chunk()
 rug(w)
 sofa(w,m)
 table(w,m,b)
 mediaWall(w,m,b)
 date(w,m,b)
 ball(w)
 ficus(w.g,b,-4.144,0,-3.688,2.236,.307,rng(537),1,0xba6733)
 w.hit(-4.144,.215,-3.688,.519,.431,.541)
 mainDetails(w,w.g,m)
 pack(w.g);w.g=old
}
