import * as T from 'three'
import {C,grid,group,mat,mesh,oval,PI,pipe,rng,stitch,TAU,textured} from './geo'
import {smooth,tile} from './details'

// Longitudinal brushing on the bars, blackened near the old soldered ends.
export function agedMetal(color,rough,conductivity){
 const map=tile('cage/oxidation',(c,W,H)=>{
  const next=rng(123)
  const bg=c.createLinearGradient(0,0,0,H)
  for(const [s,t] of [[0,'#6e6352'],[.023,'#b29b74'],[.071,'#e3dcc3'],[.469,'#f8efd9'],[.888,'#e6ddcb'],[.952,'#c9b17b'],[1,'#6a5b44']])bg.addColorStop(s,t)
  c.fillStyle=bg;c.fillRect(0,0,W,H)
  for(let i=0;i<2*W;i++){
   c.fillStyle=next()<.52?'#fffce92e':'#76583033'
   c.fillRect(next()*W,0,.41+next()*.71,H)
  }
  for(let i=0;i<900;i++){
   c.fillStyle=next()>.44?'#4e351746':'#fffbd974'
   c.fillRect(next()*W,next()*H,.26+next()*1.4,.46+next()**4*8)
  }
  for(let i=0;i<510;i++){
   let f=next()**3*.098
   c.fillStyle=next()<.53?'#5741244b':'#5e886630'
   c.fillRect(next()*W,Math.round((i%2?f:1-f)*H),next()*3,next()*11)
  }
 },96,512)
 return mat(color,rough,conductivity,{map})
}

// Cut a handful of shallow beak marks into the grain. The crest keeps the
// original walkable height and both collars stay on the same socket axis.
export function driftwood(g,diam,length,center,rows,main){
 const bark=textured('oak_veneer_01',main?0xffe3c3:0xffebcf,.574,.776)
 bark.vertexColors=true
 const next=rng(main?28341:96713)
 const bites=Array.from({length:main?11:7},(_,i)=>{
  const x=(next()-.5)*.887,t=next()*TAU
  return [x,t,.009+.012*next(),.189+.471*next(),next()*.052+.017]
 })
 const geom=stitch(grid(26,rows,(u,v)=>{
  const a=TAU*u,x=v-.5
  const s=Math.sin(a),c=Math.cos(a)
  let peel=0,wear=0
  for(const [cx,ca,dx,da,depth] of bites){
   if(Math.abs(x-cx)>dx)continue
   const p=(x-cx)/dx,t=Math.atan2(Math.sin(a-ca),Math.cos(a-ca))/da
   let q=smooth(1-p*p-t*t)
   peel+=q*depth
   wear+=q
  }
  const grain=Math.sin(3*a+21*v)*.013+Math.cos(a*9+v*4)*.008
  const r=diam*.5*(1+grain-peel)
  const tint=C(0xffefdb).multiplyScalar(.726+.179*s+.199*Math.sin(v*18.25+a*.584)**2+.267*wear)
  const corner=1-smooth((Math.abs(x)-.429)*19)
  tint.multiplyScalar(.616+.384*corner)
  return {
   p:[center[0]+x*length,center[1]+r*s,center[2]+r*c+.067*diam*Math.sin(TAU*v*2)],
   c:tint,uv:[v*length*.962,u*diam*3.02]
  }
 },true),26,rows)
 const shape=mesh(g,geom,bark)
 shape.name='Жёрдочка со следами клюва'
}

function broadsheet(){
 const map=tile('cage/daily',(c,W,H)=>{
  const rand=rng(3331)
  const charcoal='#49463a',ink='#344b53',rust='#8a4231'
  c.fillStyle='#d7cbb2';c.fillRect(0,0,W,H)
  c.strokeStyle=charcoal;c.lineWidth=2
  c.beginPath();c.moveTo(38,54);c.lineTo(W-38,54);c.stroke()
  c.fillStyle=charcoal;c.font='bold 16px Georgia';c.fillText('ГОРОДСКАЯ ГАЗЕТА',44,43)
  c.fillText('№ 46    •   СУББОТА',704,43)
  c.textAlign='center'
  c.font='bold italic 97px Georgia'
  c.fillStyle=ink;c.fillText('Голос двора',W/2,153)
  c.fillStyle=charcoal
  c.fillRect(38,178,W-76,4);c.fillRect(38,187,W-76,1)
  c.font='bold 51px Georgia';c.fillText('Встречаем белые ночи',W/2,251)
  c.textAlign='left'
  const draw=(x,y,w,lines,font='23px Georgia',advance=29)=>{
   c.fillStyle=charcoal;c.font=font
   for(let i=0;i<lines.length;i++)c.fillText(lines[i],x,y+i*advance,w)
  }
  // A woodcut of the lighthouse at the mouth of the channel.
  c.save();c.translate(42,281)
  const bg=c.createLinearGradient(0,0,0,306)
  bg.addColorStop(0,'#778889');bg.addColorStop(.61,'#d7ceb7');bg.addColorStop(1,'#567174')
  c.fillStyle=bg;c.fillRect(0,0,535,306)
  c.fillStyle='#ece1bc';c.beginPath();c.arc(167,119,61,0,TAU);c.fill()
  c.fillStyle='#625e4f';c.fillRect(0,204,535,5)
  for(let j=0;j<19;j++){
   const x=j*29,y=176+rand()*24
   c.fillRect(x,y,24,204-y)
   c.beginPath();c.moveTo(x,y);c.lineTo(x+11,y-8);c.lineTo(x+24,y);c.fill()
  }
  c.beginPath();c.moveTo(276,246);c.lineTo(312,39);c.lineTo(346,39);c.lineTo(379,246);c.closePath()
  c.fillStyle='#cabd98';c.fill();c.strokeStyle=ink;c.lineWidth=4;c.stroke()
  c.save();c.clip()
  c.fillStyle=rust;c.fillRect(269,82,131,49);c.fillRect(262,178,146,43)
  c.fillStyle='#3e483c45';c.fillRect(333,42,86,216)
  for(let y of [68,127,182]){c.fillStyle=ink;c.fillRect(303,y,12,19)}
  c.restore()
  c.fillStyle=ink;c.fillRect(290,36,73,8);c.fillRect(310,7,38,30)
  c.fillStyle='#e1ce93';c.fillRect(315,10,17,23)
  c.fillStyle=ink
  c.beginPath();c.moveTo(171,301);c.lineTo(238,263);c.lineTo(286,236);c.lineTo(372,227);c.lineTo(418,199);c.lineTo(535,208);c.lineTo(535,306);c.fill()
  for(let i=0;i<97;i++){
   c.fillStyle=i%2?'#e8dfc38d':'#465c635e';c.fillRect(rand()*209,210+rand()*86,rand()*28+2,1.4)
  }
  for(let i=0;i<9;i++){
   let x=42+rand()*181,y=21+rand()*76,s=5+rand()*9
   c.strokeStyle=ink;c.lineWidth=2.53
   c.beginPath();c.moveTo(x-s,y-4);c.quadraticCurveTo(x-2,y-6,x,y);c.quadraticCurveTo(x+3,y-6,x+s,y-4);c.stroke()
  }
  for(let y=1;y<306;y+=3){c.fillStyle='#fff5dc2f';c.fillRect(0,y,535,1)}
  c.restore()
  draw(44,611,527,['Белая ночь у старого маяка. Линогравюра.'],'italic 20px Georgia')
  draw(601,301,289,['В субботу на набережной','начнутся летние гулянья.','В программе — почтовая','регата на канале, экскурсия','на маяк и ярмарка редких','вещей у причала. К закату','смотритель зажжёт огонь.','','Жители окрестных домов','просят гостей не шуметь','под окнами и не пугать','птиц на чердаках.'])
  c.fillStyle=charcoal;c.fillRect(40,637,W-80,3);c.fillRect(457,652,2,399)
  c.fillStyle=rust;c.font='bold 33px Georgia'
  c.fillText('ПОГОДА В ПОРТУ',43,692);c.fillText('ПОЧТА ЧИТАТЕЛЕЙ',483,692)
  draw(43,744,385,['Ночью туман, утром возможен','короткий дождь. С середины дня','облака рассеются, ветер стихнет.','На открытой воде сохранится','волнение до двух баллов.','','На закате ожидается прилив.','Рыбакам советуют держаться','подальше от высоких волн','у волнореза.'],'24px Georgia',31)
  draw(483,744,399,['«В старом доме у канала вновь','поселились стрижи. Мы нашли','под крышей целых три гнезда.','В тёплые вечера с балкона видно,','как они кружат над почтамтом.','Оставьте им побольше места,','когда будете чинить крышу!»','','Семья с пятого этажа.'],'24px Georgia',31)
  c.fillStyle=ink;c.fillRect(41,1066,W-82,4)
  c.font='italic 19px Georgia';c.fillText('Редакция на Невском канале',43,1101)
  c.fillText('Страница первая',743,1101)
  // Crease, rag fibres and ink texture, not an animated screen.
  for(const v of [.011,.225,.488,.822]){
   let y=H*v
   const crease=c.createLinearGradient(0,y-23,0,y+19)
   crease.addColorStop(0,'#ad8d5400');crease.addColorStop(.489,'#a6885a34');crease.addColorStop(.51,'#fff7df77');crease.addColorStop(1,'#ddc48800')
   c.fillStyle=crease;c.fillRect(0,y-23,W,42)
  }
  for(let i=0;i<14251;i++){
   c.fillStyle=i%3?'#47392b18':'#f7edd043';c.fillRect(rand()*W,rand()*H,rand()*4,1+rand())
  }
 },936,1128)
 return mat(0xf4ebd9,.923,0,{map,side:T.DoubleSide})
}
export function trayPaper(w,g){
 const pulp=tile('cage/pulp',(c,W,H)=>{
  const next=rng(7171)
  c.fillStyle='#e1d1b1';c.fillRect(0,0,W,H)
  for(let i=0;i<17416;i++){
   c.fillStyle=i%2?'#7e5d3026':'#fff2c957'
   let x=next()*W,y=next()*H
   c.fillRect(x,y,.32+next()*4,.42+next()**4*4.57)
  }
 })
 const matting=mat(0xe2ceaa,.959,0,{map:pulp})
 const liner=mesh(g,grid(1,1,(u,v)=>({p:[(u-.5)*1.924,.94013,3.148-(v-.5)*1.63],uv:[u*3.472,v*2.94]})),matting)
 liner.castShadow=false
 const page=group(g,.372,.9412,3.042)
 page.rotation.y=-.177
 let paper=grid(33,44,(u,v)=>{
  const fray=(u===0||u===1)?.0017*Math.sin(61*v)*Math.sin(23*v):0
  const curl=(v>.956?.013*((v-.956)/.044)**2:0)*u**4
  const ripple=.00039*Math.cos(51*u+v*9)*Math.sin(39*v)*Math.sin(8*u)
  return [(u-.5)*.571+fray,curl+ripple,(.5-v)*.687]
 })
 const broadsheetMesh=mesh(page,paper,broadsheet())
 broadsheetMesh.castShadow=false
 w.contact(.376,.94019,3.023,.858,1.01,.39,-.177)
 const next=rng(7953)
 for(let i=0;i<23;i++){
  let x=-.717+next()*.296,z=2.596+next()*.441
  if(i>15){x=.367+next()*.466;z=3.318+next()*.326}
  const seed=group(g,x,.9445,z)
  seed.rotation.y=TAU*next()
  const kernel=oval(seed,0,0,0,.0046,.0036,.0124,[0x493728,0x746253,0x362d24][i%3],7)
  kernel.rotation.x=-.071
  if(i%3!==2)pipe(seed,[[-.001,.0025,-.008],[0,.0034,0],[.001,.0021,.009]],.00062,0xd7c196,4,4)
  w.contact(x,.94036,z,.0178,.0365,.69,seed.rotation.y)
 }
 for(let x of [-.391,.392])w.contact(x,.94043,2.675,.142,.142,.772)
 w.contact(-.64,.94033,2.754,.691,.671,.297)
 w.contact(.717,.94035,2.832,.51,.586,.269)
}


// Fine barbs, separated vanes and an off-centre rachis. Using the same print
// across all three colours keeps the moult in a single material batch.
export function shedFeathers(w,g,next){
 const map=tile('aviary/barbs',(c,W,H)=>{
  const random=rng(901)
  c.fillStyle='#f7f5ea';c.fillRect(0,0,W,H)
  for(let i=0;i<542;i++){
   const y=H*random(),streak=.16+random()*.47
   c.fillStyle=random()<.42?'#928e81':'#fdfcfb'
   c.globalAlpha=streak
   c.fillRect(0,y,W,.36+random()*1.11)
  }
 },72,512)
 const vane=mat(0xffffff,.814,.012,{side:T.DoubleSide,map,vertexColors:true})
 for(let i=0;i<3;i++){
  const x=[-.28,.51,.79][i],z=[3.04,2.63,3.52][i],a=next()*PI
  const feather=group(g,x,.9434,z)
  feather.rotation.y=a
  const ink=C([0x177476,0xf39922,0x879248][i]),tip=C([0x1e453f,0xdd4815,0x31532a][i])
  const bend=v=>[.009*v*v,.0017+.004*Math.sin(v*PI),.15*v]
  for(let side of [-1,1]){
   const pieces=side>0?[[0,.193],[.193,.817],[.817,.921],[.921,1]]:[[0,.114],[.114,.19],[.19,.447],[.447,.796],[.796,1]]
   for(let [lo,hi] of pieces){
    const rows=Math.max(3,Math.ceil((hi-lo)*42))
    const o=mesh(feather,grid(5,rows,(u,v)=>{
     const t=lo+(hi-lo)*v,weight=Math.sin(Math.max(0,t)*PI)**.71,p=bend(t)
     const ragged=.0018*Math.sin(147*t+side)+.0008*Math.cos(381*t+side)
     const cut=(v===1?-.0035:v===0?.0031:0)*u*u
     const length=side<0?.022:.015
     const k=length*(1+.192*i)*weight+ragged*weight
     p[0]+=side*k*u+.0017*Math.sin(v*PI)*u
     p[1]+=.0033*u*weight*Math.sin(14*t+side)+.0011*u
     p[2]+=u*weight*.027+cut
     const c=ink.clone().lerp(tip,smooth((t-.37)*1.57)).lerp(C(0xf6dfa6),.844*(1-smooth(t*4.31)))
     c.multiplyScalar(.734+.241*u+.108*Math.sin(317*t+side*1.44))
     return {p,uv:[u,t],c}
    }),vane)
    o.castShadow=false
   }
  }
  const spine=[[-.0004,.0003,-.032],...Array.from({length:9},(_,j)=>bend(j/8))]
  pipe(feather,spine,.00116,0xe5d5b3,13,5)
  w.contact(x+.077*Math.sin(a),.94081,z+.077*Math.cos(a),.056,.191,.58,a)
 }
}

