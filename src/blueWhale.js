// The flying theatre stays moored while pilots land on its gondola.
// Breathing leather, brass spars and the light fabric fins move separately.
import * as T from 'three'
import {PI,TAU,V,mesh,grid,stitch,group,mat,oval,cyl,pipe,box,rod,ring,pack,plane,glow,tex,canvasTex,rng} from './geo'
import {stage} from './balletRules'
const {cos,sin,abs,pow,sqrt,min,max}=Math
function skin(){
 return tex('neva/whale',()=>canvasTex(2048,1536,(c,w,h)=>{
  const random=rng(1827)
  const grad=c.createLinearGradient(0,0,0,h)
  for(const [a,s] of [[0,'#2d6a86'],[.139,'#0b435e'],[.192,'#164661'],[.29,'#237a83'],[.384,'#78a4a0'],[.5,'#fff0c1'],[.616,'#78a4a0'],[.71,'#237a83'],[.808,'#164661'],[.861,'#0b435e'],[1,'#2d6a86']])grad.addColorStop(a,s)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  // Raised woven seams and paired brass rivets on every panel.
  for(let j=0;j<20;j++){
   const y=h*j/20
   for(let i=0;i<13;i++){
    const x=i*w/13,b=w/13,s=h/20
    const light=c.createLinearGradient(x,y,x+b,y+s)
    light.addColorStop(0,'#00152345');light.addColorStop(.043,'#fff2e324')
    light.addColorStop(.496,i%2?'#02243715':'#f5fff708');light.addColorStop(.951,'#18342e30');light.addColorStop(1,'#0012236b')
    c.fillStyle=light;c.fillRect(x,y,b,s)
    c.fillStyle='#ffeca039';c.fillRect(x+2.7,y+1,b-4,2)
    for(let n=0;n<12;n++){
     c.fillStyle=n%4===0?'#ab9a5c':'#d5c28a7f'
     c.fillRect(x+7+n*12.61,y+3,2.4,2)
    }
   }
  }
  for(const k of [-1,1]){
   c.save();c.translate(w*.47,h*(.5+k*.25));c.scale(k,-1)
   c.strokeStyle='#ebba62';c.lineWidth=5
   for(let j=0;j<3;j++){
    c.beginPath()
    for(let t=0;t<=256;t++){
     const x=t/256
     c.lineTo((x-.5)*2304,-142-j*12+sin(x*21.35)*24+sin(x*4.77)*32)
    }
    c.stroke()
   }
   for(let i=0;i<142;i++){
    const x=(random()-.5)*2099,y=115+random()*219
    const r=1+9*random()**3
    c.fillStyle=random()>.36?'#fee0a0':'#b0e8d4'
    c.beginPath()
    for(let j=0;j<8;j++){
     const a=j*PI/4,p=(j%2?.243:1)*r
     c.lineTo(x+sin(a)*p,y+cos(a)*p)
    }
    c.fill()
   }
   for(let j=0;j<7;j++){
    c.strokeStyle=j%2?'#73402793':'#faeabb72';c.lineWidth=10
    c.beginPath();c.moveTo(98,j*13-223)
    c.bezierCurveTo(442,-294-13*j,765,-318-j*8,1043,-182)
    c.stroke()
   }
   c.scale(1,k)
   c.textAlign='center';c.textBaseline='middle'
   c.shadowColor='#492b0e';c.shadowBlur=6;c.shadowOffsetY=3
   c.fillStyle='#ffd68b';c.font='bold 112px Georgia, serif'
   c.fillText('К  И  Т  Ъ',0,-2)
   c.fillStyle='#fff4c4';c.font='bold 27px Georgia, serif'
   c.fillText('В О З Д У Ш Н Ы Й   Б А Л Е Т',0,-86)
   c.font='bold 33px Georgia, serif';c.fillText('✧   0 4   ✧',0,73)
   for(let s of [-1,1]){
    c.strokeStyle='#ffe2a6';c.lineWidth=4
    for(let j=0;j<3;j++){
     c.beginPath();c.moveTo(324*s,j*15);c.lineTo((513-37*j)*s,-39+j*22);c.stroke()
    }
   }
   c.restore()
  }
  for(let i=0;i<63680;i++){
   c.fillStyle=i&1?'#ffffff19':'#061c2418'
   c.fillRect(random()*w,random()*h,random()*6,.91)
  }
 }))
}
function deckMap(){
 return tex('neva/whaleTeak',()=>canvasTex(1024,512,(c,w,h)=>{
  const random=rng(677)
  c.fillStyle='#291c18';c.fillRect(0,0,w,h)
  for(let row=0;row<21;row++){
   const y=row*h/21,dy=h/21-1
   for(let n=-1;n<4;n++){
    let x=n*336+row*133%336
    c.fillStyle=['#a96336','#bf7f52','#93603e','#9f6842','#955331'][Math.floor(random()*5)]
    c.fillRect(x,y,334,dy)
    for(let i=0;i<173;i++){
     c.fillStyle=i%2?'#fbd99d20':'#50200920'
     c.fillRect(x+random()*270,y+random()*dy,random()*67,.44+random()*.71)
    }
    c.fillStyle='#422b1f'
    for(let i of [6,329])for(let q of [4,dy-4]){c.beginPath();c.arc(x+i,y+q,1.28,0,TAU);c.fill()}
   }
  }
  c.save();c.translate(w/2,h/2)
  c.fillStyle='#ead4a6';c.strokeStyle='#eee2b8';c.lineWidth=5.1
  for(let radius of [129,137,208]){
   c.beginPath();c.arc(0,0,radius,0,TAU);c.stroke()
  }
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 174px Georgia';c.fillText('4',0,0)
  c.font='bold 18px Georgia'
  for(let line of ['С А Н К Т - П Е Т Е Р Б У Р Г','В О З Д У Ш Н Ы Й   Б А Л Е Т']){
    c.rotate(PI)
    for(let j=0;j<line.length;j++){
     c.save();c.rotate((j-(line.length-1)*.5)*.084)
     c.fillText(line[j],0,-173);c.restore()
    }
  }
  c.restore()
 }))
}
function balloon(w,o,m){
 // Record the skin as rings about the longitudinal keel. Narrow lobes
 // around it give each canvas gore its own highlight.
 const curve=new T.CatmullRomCurve3([
  [-10,.69,.32],[-8.26,.27,.823],[-6.57,.018,1.734],[-4.524,0,2.512],[-1.88,0,3.319],[.5,.1,3.524],[3.75,.194,3.449],[6.399,.284,3.026],[7.811,.273,2.21],[8.49,.195,.941],[8.73,.19,.04]
 ].map(v=>V(...v)))
 const hull=(t,u,extra=0)=>{
  const a=u*TAU,[x,y,r]=curve.getPointAt(t).toArray()
  const b=r*(1-.0117*pow(cos(a*10),10))+extra
  return [x,8.36+y+b*cos(a),.969*b*sin(a)]
 }
 const fabric=mat(0xffffff,.676,.042,{map:skin()})
 const surface=grid(74,100,(u,v)=>({p:hull(u,v),uv:[u,v]}),true)
 mesh(o,surface,fabric)
 for(let i of [1,3,7,10,12]){
  const t=i/13
  pipe(o,Array.from({length:66},(_,j)=>hull(t,j/66,.018)),.041,m.dark,68,6,true)
  pipe(o,Array.from({length:61},(_,j)=>hull(t+.003,j/61,.024)),.022,m.gold,64,5,true)
 }
 for(let step=0;step<17;step++){
  let t=(step+.5)/17
  const p=curve.getPointAt(t),l=curve.getPointAt(step/17),r=curve.getPointAt((step+1)/17)
  const size=p.z
  for(const [a,b] of [[1.94,.946],[1.68,1.526],[1.27,1.846]]){
   w.hit(stage[0]+p.x,stage[1]+8.36+p.y,stage[2],r.x-l.x+.01,a*size,b*size*.97)
  }
 }
 for(const k of [-1,1]){
  const eye=group(o,6.32,8.154,k*2.992)
  eye.rotation.y=k*.376+(k<0?PI:0)
  oval(eye,0,0,0,.668,.694,.199,m.dark,32)
  ring(eye,0,0,.164,.557,.081,m.gold)
  oval(eye,0,0,.201,.435,.436,.152,m.glass,24)
  oval(eye,.093,.149,.346,.108,.073,.017,m.light,12)
  for(let i=0;i<10;i++)oval(eye,.558*sin(i*TAU/10),.558*cos(i*TAU/10),.243,.038,.038,.031,m.cream,7)
  const smile=[]
  for(let i=0;i<34;i++)smile.push(hull(.79+.21*i/33,.368*k,.068))
  pipe(o,smile,.063,m.gold,38,7)
  for(let i=0;i<3;i++){
   const len=2.86-i*.368
   pipe(o,[[-9.691,9.269,.278*k],[-10.875,9.471,.991*k],[-11.564,9.58,len*k]],.027,m.gold,13,6)
  }
  const fluke=(u,v)=>{
   const x=-9.24-u*3.263-.826*sin(PI*v)*(1-u)*.3
   const h=.29+u*3.24-pow(u,3)*.52
   return [x+.392*cos(v*PI),9.081+.47*u+.213*cos(v*PI),k*(h+(1-v)*(3.58*sin(PI*u)**.926-.175))]
  }
  mesh(o,grid(26,12,fluke),m.teal)
  for(const j of [0,1])pipe(o,Array.from({length:31},(_,i)=>fluke(i/30,j)),.064,m.gold,30,7)
 }
 // Breathing valves like a pair of fluted blowholes.
 for(const k of [-1,1]){
  cyl(o,3.072,12.121,k*.599,.447,.586,m.dark,24,.286)
  cyl(o,3.072,12.442,k*.599,.392,.141,m.gold,26)
  cyl(o,3.072,12.534,k*.599,.28,.181,m.dark,24,.304)
 }
 w.perch([-.712+stage[0],stage[1]+11.982,stage[2]],[3.11+stage[0],stage[1]+11.982,stage[2]],'Спина «Кита»')
}
function fins(w,m,live){
 const joints=[]
 for(let k of [-1,1]){
  const g=group(live,0,7.53,2.85*k),sail=(u,v)=>{
   const r=(.36+1.044*sin(PI*(.131+u*.863))**.81)*(1-u*.637)
   return [-.093-u*3.187+(v-.41)*2*r,-.53*u+.37*cos(PI*u)*sin(v*PI),k*(4.39*u+sin(u*PI)*.466)]
  }
  oval(g,0,0,0,1.114,.528,.83,m.dark)
  ring(g,0,0,k*.207,1.087,.083,m.gold).scale.y=.518
  mesh(g,grid(36,16,sail),m.teal)
  for(let j=0;j<=5;j++)pipe(g,Array.from({length:21},(_,i)=>sail(i/20,j/5)),j%5?.033:.064,j%5?m.dark:m.gold,22,6)
  pack(g);joints.push(g)
 }
 return joints
}
function gondola(w,o,m,live){
 const [x,y,z]=stage,rotors=[]
 const deck=mat(0xffffff,.793,.02,{map:deckMap()})
 const deckTop=plane(o,0,.003,0,7.6,3.804,deck)
 deckTop.rotation.x=-PI/2
 box(o,0,-.183,0,7.72,.354,3.91,m.dark,.089,2)
 w.hit(x,y-.182,z,7.68,.364,3.85)
 box(o,0,-.284,0,7.704,.076,3.916,m.gold,.017,1)
 oval(o,0,-.739,0,3.723,.633,1.904,m.teal,37)
 w.hit(x,y-.844,z,5.891,1.008,3.168)
 for(let k of [-1,1]){
  for(let i=-1;i<=1;i++){
   const t=i*2.781
   const y1=1.081+(i?0:.15)
   if(i){
    rod(o,[t,0,1.799*k],[t,y1,1.799*k],.061,m.dark,12)
    rod(o,[t,y1,1.799*k],[t-.591,5.722,2.253*k],.028,m.cord,6)
    rod(o,[t,y1,1.799*k],[t+.838,5.439,1.772*k],.024,m.cord,6)
    ring(o,t,y1,1.799*k,.115,.028,m.gold)
    cyl(o,t,.232,k*1.799,.114,.464,m.gold,13,.076)
    w.hit(x+t,y+.534,z+1.799*k,.163,1.068,.163)
    cyl(o,t,.93,1.799*k,.108,.246,m.dark,13,.083)
    oval(o,t,1.244,k*1.799,.086,.14,.086,m.light,12)
    glow(o,t,1.244,1.799*k,.814,0xffdb9c,.57)
   }
  }
  for(let i=-4;i<=4;i++)if(i!==0){
   const t=i*.687
   cyl(o,t,.316,1.791*k,.031,.629,m.gold,9)
   cyl(o,t,.096,1.791*k,.049,.204,m.dark,9,.042)
  }
  for(let i of [-1,1]){
   for(let j of [0,1])rod(o,[i*.664,.365+j*.284,k*1.791],[i*2.816,.365+j*.284,1.791*k],j?.042:.014,j?m.dark:m.gold,9)
   w.perch([x+.699*i,y+.69,z+1.791*k],[x+2.737*i,y+.69,z+1.791*k],'Поручень «Кита»')
  }
  for(let i=-4;i<=4;i++){
   const rx=i*.625
   const rz=sqrt(1-rx*rx/13.848)*1.902
   const lamp=group(o,rx,-.731,k*rz)
   lamp.rotation.y=-k*Math.atan2(-rx,4)
   oval(lamp,0,0,0,.138,.138,.072,m.light,12)
   ring(lamp,0,0,.066*k,.139,.032,m.gold,12)
  }
  const engine=group(o,-2.61,-.62,2.054*k)
  oval(engine,0,0,0,.833,.39,.39,m.dark,18)
  for(let i of [-1,0,1])ring(engine,i*.195,0,0,.412-abs(i)*.021,.038,m.gold,20).rotation.y=PI/2
  rod(engine,[-.677,0,0],[-.892,0,0],.118,m.gold)
  const rotor=group(live,-3.5,-.62,2.054*k)
  for(let j=0;j<4;j++){
   const fan=group(rotor);fan.rotation.x=j*PI/2
   oval(fan,0,.59,0,.039,.672,.125,m.gold,14).rotation.y=.34
  }
  oval(rotor,0,0,0,.191,.161,.157,m.dark,12)
  pack(rotor);rotors.push(rotor)
 }
 return rotors
}
export function flyingWhale(w){
 const o=w.chunk(...stage),live=group(w.live,...stage)
 const m={
  gold:mat(0xd19a48,.337,.621),teal:mat(0x0d4c61,.486,.141,{side:T.DoubleSide}),
  dark:mat(0x133039,.447,.377),cream:mat(0xffe6a4,.472,.291),cord:mat(0x4c3a2d,.917),
  glass:mat(0x103044,.127,.478),light:mat(0xffe2ad,.233,.07,{emissive:0xffac45,emissiveIntensity:1.02})
 }
 balloon(w,o,m)
 const finsA=fins(w,m,live),fans=gondola(w,o,m,live)
 pack(o)
 w.tick((t,dt,s,p,now)=>{
  const visible=live.visible=p.distanceToSquared(live.position)<158*158
  if(!visible)return
  const phase=now%60000*TAU/60000
  for(let i=0;i<2;i++){
   const k=i===0?-1:1
   finsA[i].rotation.x=k*(.24+.314*sin(phase*9+.028*k))
   finsA[i].rotation.y=k*(.119*sin(phase*9+1.511))
   fans[i].rotation.x=phase*98*k
  }
 })
}
