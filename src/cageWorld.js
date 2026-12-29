import {rafters} from './ceilingArt'
import {meshFace} from './climbing'
import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {band,brooch,enamelFace,foundry,pin,latchDetails,straps,frayed} from './bellCraft'
import {stillWater} from './aquatic'
import {agedMetal,driftwood,trayPaper,shedFeathers} from './birdRoom'
import {cage,beadColors,sites} from './shared'
import {bolt,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tile} from './details'

const colors=[0xff9c14,0x21adfa,0x7ecd33]
function rope(g,p,q,r,steps,strands=3,colors=[0xcd975a,0xe3b97c,0xc09160]){
 const start=V(...p),dif=V(...q).sub(start)
 const len=dif.length(),dir=dif.clone().normalize()
 const right=V(0,0,1).cross(dir).normalize()
 if(right.lengthSq()<.1)right.set(1,0,0)
 const back=dir.clone().cross(right)
 for(let i=0;i<strands;i++){
  let points=[]
  for(let j=0;j<=steps;j++){
   const f=j/steps,ang=f*len/(r*7)*TAU+i*TAU/strands
   let pt=start.clone().addScaledVector(dif,f).addScaledVector(right,r*.46*Math.cos(ang)).addScaledVector(back,r*.46*Math.sin(ang))
   points.push(pt)
  }
  pipe(g,points,r*.57,colors[i%colors.length],steps,5)
 }
}
// The same glyphs and colours are used on the clue and the corresponding bells.
function medallion(g,x,y,z,k,r,m,light=false){
 const p=group(g,x,y,z)
 if(!light)p.rotation.x=-.295
 const enamel=enamelFace(p,k,r,colors[k],light)
 disk(p,0,0,0,r,.006,m.brass,30)
 band(p,m,r)
 const ivory=mat(0xfff5d4,.284,.123,{emissive:0xfff2be,emissiveIntensity:.137})
 const shape=new T.Shape()
 if(k===0){
  disk(p,0,0,.00573,r*.309,.00151,ivory,27)
  oval(p,0,0,.00637,r*.301,r*.301,.00142,ivory,17)
  for(let j=0;j<8;j++){
   let a=j*PI/4,u=Math.cos(a)*r,v=Math.sin(a)*r
   rod(p,[u*.44,v*.44,.00547],[u*.664,v*.664,.00531],.045*r,ivory,8,.03*r)
  }
 }else{
  if(k===1){
   shape.moveTo(0,.7)
   shape.bezierCurveTo(-.08,.42,-.46,.14,-.46,-.15)
   shape.bezierCurveTo(-.46,-.72,.46,-.72,.46,-.15)
   shape.bezierCurveTo(.46,.14,.11,.42,0,.7)
  }else{
   shape.moveTo(.54,.61)
   shape.bezierCurveTo(.48,.39,-.69,.57,-.4,-.348)
   shape.bezierCurveTo(.11,-.68,.68,-.19,.54,.61)
  }
  const geo=new T.ExtrudeGeometry(shape,{depth:.026,bevelEnabled:true,bevelThickness:.014,bevelSize:.017,bevelSegments:2,curveSegments:8})
  let o=mesh(p,geo,ivory,0,0,.00517);o.scale.setScalar(r)
  const accent=mat(colors[k],.331,.116,{emissive:colors[k],emissiveIntensity:.216})
  if(k===1)pipe(p,[[.25*r,-.133*r,.00691],[.207*r,-.25*r,.00691],[.09*r,-.31*r,.00691]],r*.041,accent,6,5)
  if(k===2){
   pipe(p,[[-.57*r,-.6*r,.0051],[-.3*r,-.24*r,.0054],[0,0,.0054],[.24*r,.2*r,.0054]],r*.054,ivory,7,6)
   pipe(p,[[-.33*r,-.31*r,.00682],[-.16*r,-.146*r,.00693],[.21*r,.158*r,.00691]],r*.043,accent,7,5)
  }
 }
 return enamel
}
function toy(w,s,m){
 const [x,y,z]=sites.toy.pos
 const top=group(w.g,x,2.651,z),g=group(w.live,x,2.635,z)
 ring(top,0,0,0,.036,.006,m.brass,24)
 cyl(top,0,.004,0,.042,.011,m.gun)
 rope(g,[0,0,0],[0,-1.079,0],.008,90)
 for(let i=0;i<4;i++){
  let k=s.seq[i],h=y-2.635+.18-.157*i
  let r=.0605
  const enamel=mat(colors[k],.4,.02,{map:grain('silk')})
  oval(g,0,h,0,r,r*.97,r*.785,enamel,26)
  for(let a of [-1,1]){
   cyl(g,0,h+a*.056,0,r*.36,.014,m.brass,20)
   circ(g,0,h+a*.046,0,.032,.004,m.antique,18)
   circ(g,0,h+a*.039,0,r*.72,.0019,m.brass,20)
  }
  if(i!==3)oval(g,0,h-.078,0,r*.38,.018,r*.38,m.oak,18)
  medallion(g,0,h,.048,k,r*.78,m,true)
 }
 for(let [h,r] of [[-.235,.017],[-.352,.038],[-.434,.03],[-.478,.018]]){
  oval(g,0,h,0,r,r*.98,r,h<-.35?m.antique:m.oak,18)
 }
 ring(g,0,-1.097,0,.033,.008,m.brass)
 let next=rng(1294)
 for(let i=0;i<32;i++){
  const a=next()*TAU,dx=Math.cos(a),dz=Math.sin(a),l=.069+next()*.049
  pipe(g,[[dx*.005,-1.12,dz*.004],[dx*.016,-1.16,dz*.016],[dx*.031,-1.203,dz*.031],[dx*.049,-1.12-l,dz*.048]],.0045,[0xdb7236,0xc65227,0xefac59,0x8c2f0e][i%4],5,5)
 }
 cyl(g,0,-1.156,0,.022,.038,m.antique,24,.016)
 frayed(g,m)
 pack(g)
 w.tick((t)=>{
  g.rotation.y=.53+.09*Math.sin(t*.69)
  g.rotation.z=.014*Math.sin(t*1.89+.32)
  g.rotation.x=.014*Math.sin(t*1.43)
 })
}
function chimes(w,s,door,m){
 const g=group(door,.435,.655,.032)
 const fixed=group(g)
 capsule(fixed,0,.136,0,.615,.098,.055,.028,m.nut)
 capsule(fixed,0,.138,.028,.592,.075,.003,.024,m.antique)
 capsule(fixed,0,.138,.031,.574,.063,.004,.018,m.ink)
 for(const a of [-1,1]){
  pin(fixed,m,a*.259,.137,.034)
  cyl(fixed,.29*a,.136,0,.015,.121,m.antique,15)
  oval(fixed,.29*a,.197,0,.014,.008,.014,m.brass,12)
 }
 let jewels=[]
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.044
  ring(fixed,x,.145,.034,.01,.0019,m.brass,18)
  const gem=mat(0xb6c6b1,.18,.23,{emissive:0xffcc66,emissiveIntensity:.03})
  oval(fixed,x,.145,.034,.008,.008,.006,gem,12)
  jewels.push(gem)
 }
 for(let a of [-1,1]){
  for(let t of [-1,1]){
   pipe(fixed,[[a*.097,.145,.034],[a*.123,.145+t*.01,.034],[a*.143,.145+t*.008,.034],[a*.146,.145,.034]],.0017,m.brass,7,5)
  }
  disk(fixed,a*.104,.145,.034,.0034,.001,m.brass,12)
 }
 const brass=foundry()
 let bells=[],flash=[-9,-9,-9],clock=0
 for(let k=0;k<3;k++){
  const x=(k-1)*.181,r=[.087,.079,.073][k],l=r/.083
  let gk=group(g,x,.112,.062)
  let b=group(gk)
  rod(fixed,[x,.136,.026],[x,.136,.064],.011,m.antique)
  ring(fixed,x,.119,.064,.0195,.0056,m.brass,20).rotation.y=PI/2
  ring(b,0,-.02,0,.023,.0053,m.brass,18)
  cyl(b,0,-.042,0,.02,.017,m.gun,20)
  const base=-.044
  const body=[[0,.005],[.021,.005],[.04,-.003],[.05,-.016],[.054,-.034],[.057,-.063],[.061,-.081],[.071,-.092],[.082,-.102],[.084,-.106],[.082,-.111],[.074,-.111],[.065,-.101],[.057,-.091],[.051,-.074],[.049,-.041],[.043,-.023],[.029,-.015],[0,-.015]]
  profile(b,0,base,0,body.reverse(),brass,52).scale.set(l,1,l)
  circ(b,0,base-.105,0,r,.0028,m.antique,38)
  circ(b,0,base-.097,0,r*.936,.0016,m.gun,38)
  circ(b,0,base-.019,0,r*.63,.0026,m.antique,34)
  const mount=brooch(b,m,base-.058,r)
  const enamel=medallion(b,0,base-.058,mount,k,.043,m)
  let clapper=group(gk,0,-.072,0)
  rod(clapper,[0,0,0],[0,-.099,0],.0049,m.iron)
  oval(clapper,0,-.096,0,.019,.019,.019,m.gun,14)
  bells.push({b,gk,enamel,clapper})
  pack(b);pack(clapper)
 }
 pack(fixed)
 w.on('bell',(m)=>{if(m.data>=0&&m.data<3)flash[m.data]=clock})
 w.tick((t,dt,s)=>{
  clock=t
  for(let i=0;i<4;i++){
   const active=s.solved||s.notes?.length>i
   jewels[i].emissive.setHex(colors[s.notes?.[i]??0])
   jewels[i].emissiveIntensity=active?1.76:.03
   jewels[i].color.setHex(active?0xffeaca:0x53706c)
  }
  for(let k=0;k<3;k++){
   const {gk,enamel,clapper}=bells[k],u=t-flash[k]
   const moving=Math.exp(-u*3.3)
   gk.rotation.x=-.052-.57*moving*Math.sin(u*30)+Math.sin(t*2.7+k)*.018
   gk.rotation.z=.32*moving*Math.cos(u*23)+.023*Math.sin(2*t+2*k)
   clapper.rotation.z=-.87*gk.rotation.z
   clapper.rotation.x=-1.42*gk.rotation.x
   enamel.emissiveIntensity=.193+1.7*moving
  }
 })
}
function lockDoor(w,s,m,wire,rail){
 const {door,step,top,front}=cage
 const a=door*.5,h=top-step
 const hinge=group(w.live,-a,step,front)
 const frame=group(hinge)
 for(let j=0;j<=11;j++){
  let x=j*door/11
  rod(frame,[x,0,0],[x,h,0],j===0||j===11?.016:.0051,wire,12)
 }
 for(let y of [0,h])rod(frame,[0,y,0],[door,y,0],.016,rail,14)
 for(let y of [.056,h-.056])rod(frame,[0,y,0],[door,y,0],.0068,wire,10)
 for(let y of [.136,h-.136]){
  cyl(w.g,-a,y+step,front,.023,.141,m.brass,22)
  for(let i of [-1,1])circ(w.g,-a,y+step+i*.055,front,.023,.0032,m.gun,22)
 }
 const plate=group(frame,.745,.39,.023)
 capsule(plate,0,0,.006,.232,.116,.017,.023,m.antique)
 capsule(plate,0,0,.014,.209,.094,.005,.016,m.ink)
 for(let x of [-.091,.091])for(let y of [-.035,.035])bolt(plate,x,y,.019,.0071,m.brass,x*12+y*5)
 for(let x of [-.059,.059]){
  box(plate,x,0,.036,.029,.058,.045,m.brass,.008,2)
  rod(plate,[x-.016,0,.047],[x+.016,0,.047],.023,m.brass,14)
 }
 const latch=group(hinge,.745,.39,.068)
 rod(latch,[-.1,0,0],[.212,0,0],.015,m.brass,18)
 rod(latch,[0,0,0],[0,0,.049],.008,m.brass,14)
 oval(latch,0,0,.056,.027,.027,.024,m.nut,24)
 ring(latch,0,0,.063,.026,.003,m.brass)
 const enabled=mat(0xbd4228,.32,.24,{emissive:0xff3500,emissiveIntensity:.31})
 disk(latch,0,0,.079,.012,.003,enabled,21)
 latchDetails(plate,latch,m)
 let buckle=group(w.g,.483,1.50,front+.068)
 box(buckle,0,0,-.037,.057,.076,.053,m.antique,.008)
 rod(buckle,[-.03,0,0],[.03,0,0],.025,m.brass,16)
 pack(frame);pack(latch)
 chimes(w,s,hinge,m)
 let slide=s.open?1:0,angle=slide
 w.tick((t,dt,s,pos,now)=>{
  const active=s.open||s.solved||s.held>now
  enabled.color.setHex(active?0x65cf63:0xe34921)
  enabled.emissive.setHex(active?0x63ff42:0xff3500)
  slide=ease(slide,s.open?1:0,27,dt)
  angle=ease(angle,s.open&&slide>.72?1:0,5.6,dt)
  hinge.rotation.y=angle*1.823+.08*Math.sin(angle*PI*4)*angle
  latch.position.x=.745-.136*slide
  latch.rotation.x=-slide*.29
 })
}
function pulley(w,m){
 const g=w.g,[x,y,z]=sites.weight.pos,top=2.617
 const brass=m.brass
 box(g,x,2.65,z,.136,.036,.086,m.gun,.017,1)
 for(let a of [-1,1])box(g,x,top,z+.031*a,.032,.11,.012,brass,.004)
 disk(g,x,top-.04,z,.054,.046,m.gun,30)
 disk(g,x,top-.04,z+.03,.032,.019,m.antique,26)
 bolt(g,x,top-.04,z+.04,.011,brass)
 rod(g,[x-.051,top-.04,z],[x-.051,2.4,z],.007,0xb58a48)
 pipe(g,[[x-.051,2.405,z],[x-.043,2.328,z],[x-.008,2.271,z],[x+.091,2.24,z],[.925,2.24,3.6]],.006,0xaf8346,14,6)
 const lever=group(w.live,x,y,z)
 let k=group(lever)
 ring(k,0,0,0,.121,.011,m.antique,48)
 ring(k,0,0,0,.107,.005,0xd6a14c,42)
 let wool=cloth(0xd2672b)
 for(let j=0;j<22;j++){
  const a=-PI*.25-PI*.5*j/21
  let o=ring(k,.121*Math.cos(a),.121*Math.sin(a),0,.012,.0049,wool,10)
  o.rotation.set(PI/2,0,0);o.rotation.y=a-PI/2
 }
 for(let i of [-1,1]){
  disk(k,.116*i,0,0,.015,.016,m.brass,16)
  disk(k,.116*i,0,.009,.009,.003,m.gun,14)
 }
 cyl(k,0,.134,0,.021,.048,m.brass,15)
 circ(k,0,.151,0,.022,.004,m.gun,16)
 k.rotation.y=-.25
 let line=cyl(w.live,x,2.095,z,.007,.94,0xcc9b57,10)
 let hi=0
 pack(k)
 w.tick((t,dt,s,pos,now)=>{
  hi=ease(hi,s.held>now?1:0,8,dt)
  lever.position.y=y+hi*.38
  lever.rotation.z=.045*Math.sin(t*1.6)
  let gap=top-.05-lever.position.y-.14
  line.position.y=top-.05-gap*.5
  line.scale.y=gap
 })
}
function millet(g,x,y,z,scale,next){
 const color=[0xc59351,0x67482f,0xbe8544,0xf4d48a,0xd8aa59,0x71452d,0xffefb3][(next()*7)|0]
 let a=next()*TAU
 let o=oval(g,x,y,z,.004*scale,.0031*scale,(.0043+.006*next())*scale,color,7)
 o.rotation.set((next()-.5)*.87,a,(next()-.5)*.71)
 if(color===0x67482f||color===0x71452d){
  let q=oval(g,x,y+.0029*scale,z,.0007*scale,.00039*scale,.0051*scale,0xffe1a3,6)
  q.rotation.copy(o.rotation);q.rotation.x*=.66
 }
}
function dish(w,m,water){
 const [x,y,z]=sites[water?'water':'seed'].pos,g=group(w.g,x,y,z)
 const a=water?1:-1,tag=water?'water':'seed',next=rng(88234)
 const enamel=china(water?0x31878d:0xe4964d)
 const bracket=.95-Math.abs(x)
 box(g,(bracket-.04)*a,-.056,0,.076,.16,.203,m.gun,.015)
 straps(g,m,a,bracket)
 for(let j of [-1,1]){
  rod(g,[bracket*a,-.067,.073*j],[.053*a,-.096,.079*j],.013,m.antique,13)
  cyl(g,bracket*a,-.045,.078*j,.013,.2,m.antique,12)
 }
 circ(g,0,-.078,0,.125,.008,m.gun,32)
 const path=[[0,-.114],[.061,-.114],[.088,-.111],[.112,-.096],[.131,-.074],[.139,-.043],[.143,-.002],[.142,.008],[.137,.012],[.132,.008],[.13,-.004],[.127,-.034],[.121,-.056],[.105,-.079],[.084,-.09],[.03,-.096],[0,-.096]]
 profile(g,0,0,0,path,enamel,44)
 circ(g,0,.008,0,.139,.004,m.brass,48)
 circ(g,0,-.011,0,.143,.002,m.brass,44)
 circ(g,0,-.021,0,.142,.0019,m.shell,48)
 circ(g,0,-.062,0,.136,.0021,m.shell,48)
 for(let j=0;j<40;j++){
  const a=j*TAU/40
  let p=oval(g,Math.cos(a)*.139,-.041,Math.sin(a)*.139,.0025,.011,.0042,m.shell,8)
  p.rotation.y=-a
 }
 let age=999
 if(water){
  stillWater(w,x,y,z,()=>age)
 }else{
  oval(g,0,-.019,0,.129,.021,.129,0xa0834c,28)
  for(let j=0;j<339;j++){
   let r=Math.sqrt(next())*.124,a=next()*TAU
   millet(g,Math.sin(a)*r,.005-.014*(r/.125)**2+next()*.006,Math.cos(a)*r,.79+next()*.7,next)
  }
 }
 const crumbs=group(w.live,x,y,z)
 crumbs.visible=false
 const drops=[]
 for(let i=0;i<12;i++){
  let p=oval(crumbs,0,0,0,.006,.005,.008,water?0x8fdbdf:i%3?0xf3c262:0x91633a,7)
  drops.push([p,next()*TAU,.044+next()*.13,.05+next()*.13])
 }
 w.on('eat',message=>{if(message.target===tag)age=0})
 w.tick((t,dt)=>{
  age+=dt;crumbs.visible=age<.68
  if(crumbs.visible)for(let [p,a,d,h] of drops){
   let f=age/.68
   p.position.set(d*Math.sin(a)*f,h*Math.sin(f*PI)-.014,d*Math.cos(a)*f)
   p.rotation.x=f*14;p.scale.setScalar(.009*(1-f*.91))
  }
 })
}
function timber(g,m){
 driftwood(g,.062,1.9,[0,1.489,3.38],86,true)
 for(let i of [-1,1]){
  rod(g,[.873*i,1.49,3.38],[.963*i,1.49,3.38],.041,m.antique,24)
  for(let j of [.883,.917,.94])ring(g,j*i,1.49,3.38,.042,.004,m.gun,21).rotation.y=PI/2
  rod(g,[.96*i,1.49,3.38],[.98*i,1.49,3.38],.022,m.chrome,6)
 }
}
function landingPerch(w,m){
 const g=group(w.g,0,1.304,2.675)
 driftwood(g,.034,.912,[0,0,0],42,false)
 for(const sign of [-1,1]){
  const x=.392*sign
  cyl(g,x,-.357,0,.038,.014,m.antique,26,.034)
  cyl(g,x,-.346,0,.023,.013,m.brass,22,.019)
  circ(g,x,-.354,0,.0345,.0028,m.gun,26)
  cyl(g,x,-.19,0,.0095,.309,m.antique,16,.008)
  pipe(g,[[x,-.051,0],[x,-.033,0],[x,-.02,-.008],[x,-.006,-.02],[x,.01,-.018],[x,.016,-.009]],.0057,m.brass,16,8)
  ring(g,x,0,0,.0198,.0038,m.brass,22).rotation.y=PI/2
  cyl(g,x,-.04,0,.012,.024,m.brass,16)
  rod(g,[sign*.435,0,0],[sign*.456,0,0],.0188,m.antique,24)
  ring(g,sign*.445,0,0,.018,.0027,m.brass,22).rotation.y=PI/2
 }
 w.hit(0,1.304,2.675,.912,.034,.117)
}
function climb(w,m){
 ;(w.climbFaces??=[]).push(meshFace(-.361,3.87,0,-1,.326,1.293,2.50,'Лесенка','rope'))
 let g=group(w.g,-.361,2.665,3.883)
 for(let a of [-1,1]){
  rope(g,[a*.141,0,0],[a*.141,-1.393,0],.012,81)
  for(let i=0;i<6;i++)oval(g,a*.141,-.33-.199*i,0,.024,.027,.023,i%2?m.brass:m.oak,10)
  ring(g,a*.141,-.033,0,.029,.005,m.brass).rotation.y=PI/2
 }
 for(let i=0;i<6;i++)rod(g,[-.16,-.33-.199*i,0],[.16,-.33-.199*i,0],.0145,i%2?m.cane:m.oak,14)
 // A parrotlet cannot span the 20 cm gaps between the wooden rungs.
 // A 47 × 50 mm knotted cotton mesh gives both small claws a purchase.
 const warp=mat(0xc69b69,.94),weft=mat(0xe5c494,.923),binding=mat(0x456557,.87)
 const rowY=j=>-.33-.199*j/4
 for(let col=-2;col<=2;col++){
   const x=.047*col
   const strand=[]
   for(let j=-6;j<=20;j++){
     const y=rowY(j),over=(j+col)%2!==0
     const rung=j>=0&&j%4===0
     strand.push([x+.0018*Math.sin(1.429*j+col),y,rung?-.0177:-.0089+(over?-.0031:.0031)])
   }
   pipe(g,strand,.00323,warp,64,6)
   // Wrap the working ends over the upper and lower rails.
   for(const j of [0,20]){
    const y=rowY(j)
    for(let i=-1;i<=1;i++)ring(g,x+i*.0057,y,0,.017,.0029,binding,10).rotation.y=PI/2
   }
 }
 for(let j=-6;j<20;j++){
   if(j>=0&&j%4===0)continue
   const strand=[]
   for(let col=-3;col<=3;col++){
     const over=(j+col)%2!==0,end=Math.abs(col)===3
     const y=rowY(j)-.0028*(1-col*col/9)+.0009*Math.cos(j+col*1.72)
     strand.push([col*.047,y,end?-.007:-.0089+(over?.0031:-.0031)])
   }
   pipe(g,strand,j===-6?.0061:.00318,j===-6?binding:weft,17,6)
 }
}
function tray(w,m){
 let {z}=cage,g=w.g
 block(g,0,.847,z,2.063,.166,1.765,m.nut,1.71,.024)
 box(g,0,.933,z,1.926,.01,1.63,0xc5a677,.004)
 trayPaper(w,g)
 w.hit(0,.847,z,2.063,.186,1.765)
 const next=rng(91)
 for(let i of [-1,1]){
  block(g,0,.948,z+.839*i,2.024,.11,.043,m.nut,1.1,.009)
  block(g,.991*i,.948,z,.042,.11,1.644,m.nut,1.1,.009)
  box(g,0,1.002,z+.839*i,2.017,.0093,.029,m.brass,.004,1)
  box(g,.991*i,1.002,z,.027,.0093,1.645,m.brass,.003,1)
  box(g,0,.855,z+.882*i,2.00,.008,.004,m.brass)
  box(g,0,.822,z+.882*i,2.00,.004,.004,m.antique)
  box(g,1.032*i,.855,z,.004,.008,1.701,m.brass)
  box(g,1.032*i,.822,z,.004,.004,1.701,m.antique)
 }
 for(let i=0;i<187;i++){
  let a=next()*TAU,r=next()*.3,x=i<102?-.635+r*Math.sin(a):next()*1.8-.9
  const zz=i<102?2.73+r*Math.cos(a):2.43+1.47*next()
  millet(g,x,.942,zz,.75+next()*.76,next)
 }
 for(let i=0;i<26;i++){
  let a=next()*TAU,r=.19*next()
  oval(g,.68+r*Math.sin(a),.941,2.88+r*Math.cos(a),.004,.001,.004,0x958363,7)
 }
 shedFeathers(w,g,next)
 const a=group(g,0,.883,2.264);a.rotation.y=PI
 capsule(a,0,0,0,.436,.086,.009,.011,m.antique)
 for(let i of [-1,1])bolt(a,.191*i,0,.006,.008,m.gun)
 plane(a,0,0,.005,.33,.063,mat(0xffffff,.57,.25,{map:tile('mark',(c,w,h)=>{
  c.fillStyle='#30241d';c.fillRect(0,0,w,h)
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 51px Georgia,serif';c.fillStyle='#e2ba7a';c.fillText('V  O  L  Y  A',w*.5,h*.52)
 },448,85)}))
}
function canopy(w,m,wire,rail){
 const g=w.g,y=2.67
 for(let a of [-1,1]){
  rod(g,[-.95,y,3.15+a*.8],[.95,y,3.15+a*.8],.023,rail,16)
  rod(g,[a*.95,y,2.35],[a*.95,y,3.95],.023,rail,16)
  for(let b of [-1,1]){
   const x=.95*a,z=3.15+.8*b
   cyl(g,x,1.839,z,.024,1.684,rail,16)
   for(let t of [1.019,2.636]){
    cyl(g,x,t,z,.033,.113,m.antique,20)
    for(let k of [-1,1])circ(g,x,t+k*.036,z,.033,.004,m.gun,18)
   }
   oval(g,x,2.706,z,.037,.036,.037,rail,18)
   circ(g,x,2.694,z,.034,.004,m.brass,20)
  }
 }
 rafters(w,m,wire,rail)
}
export function aviary(w,s,m=finishes()){
 const old=w.g
 w.g=w.chunk()
 const g=w.g
 let wire=agedMetal(0x867969,.331,.721),rail=agedMetal(0x745f46,.307,.764)
 // The chase camera can travel past the wire behind the player. Drop
 // just that plane in the colour pass. Collision, climbing, shadows
 // and the view of a bird outside the cage still use the closed mesh.
 const cut=w.cageCutaway={value:0}
 for(const stock of [wire,rail]){
  stock.userData.aviaryCut=true
  stock.customProgramCacheKey=()=> 'aviary:inside:2'
  stock.onBeforeCompile=shader=>{
   shader.uniforms.cutAviary=cut
   shader.fragmentShader='uniform float cutAviary;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(cutAviary > 0.5){
     vec3 atBar = cameraPosition - vViewPosition * mat3(viewMatrix);
     if((cameraPosition.z>3.905 && atBar.z>3.926)
       || (abs(cameraPosition.x)>.905 && abs(atBar.x)>.926 && cameraPosition.x*atBar.x>0.0)) discard;
    }
   `)
  }
 }
 const {front,top,step,door}=cage
 tray(w,m)
 for(let a of [-1,1]){
  for(let i=1;i<20;i++){
   let z=front+.08*i
   rod(g,[a*.95,.986,z],[a*.95,2.666,z],.0052,wire,10)
  }
  for(let y of [1.105,2.441,2.571]){
   rod(g,[a*.95,y,front],[a*.95,y,3.95],.009,rail,12)
   if(a===1)for(let z of [front,3.95])rod(g,[-.95,y,z],[.95,y,z],.009,rail,12)
  }
  for(let i=1;i<7;i++){
   let x=a*(.435+.515*i/7)
   rod(g,[x,.986,front],[x,2.666,front],.0053,wire,10)
  }
  rod(g,[a*.462,.985,front],[a*.462,2.665,front],.012,rail,14)
 }
 for(let i=1;i<25;i++){
  const x=-.95+1.9*i/25
  rod(g,[x,.981,3.95],[x,2.67,3.95],.0052,wire,10)
  if(Math.abs(x)<.435){
   rod(g,[x,.984,front],[x,step,front],.0052,wire,10)
   rod(g,[x,top,front],[x,2.662,front],.0052,wire,10)
  }
 }
 rod(g,[-.46,top+.021,front],[.46,top+.021,front],.012,m.antique,18)
 canopy(w,m,wire,rail)
 timber(g,m)
 w.hit(0,1.489,3.38,1.9,.062,.17)
 landingPerch(w,m)
 climb(w,m)
 lockDoor(w,s,m,wire,rail)
 toy(w,s,m)
 pulley(w,m)
 dish(w,m,false)
 dish(w,m,true)
 pack(g)
 w.g=old
}
