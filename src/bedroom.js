import * as T from 'three'
import {ao,block,box,C,canvasTex,cyl,flat,glow,grid,group,imageTex,label,lathe,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,stitch,TAU,tex,textured,tint,V} from './geo'
import {bolt,books,capsule,china,circ,cloth,curved,disk,ease,edging,finishes,grain,metal,particles,profile,saturate,smooth,tapered,tile} from './details'
import {blade,broadPlant,ficus,flowers,palm,pot,trailing} from './botany'
import {contact} from './wingShell'
import {caneFabric,canePanel,dyedCloth,carpet,folio,lampshade,plantPress} from './wingProps'
import {cushions,duvetAO} from './homeTextiles'
import {nightDetails} from './homeTouch'
import {scenery} from './worldProps'
import {puff} from './lounge'
import {frame} from './workshop'
import {voile} from './architecture'

// Two curved hems and unequal hanging folds keep the blanket clear of the timber apron.
function cover(g,m,x,z,half,l,top,base,toss=false){
 const weave=dyedCloth(base,toss?.88:.6,toss?'wave':'plain')
 weave.side=T.DoubleSide
 weave.vertexColors=true
 const W=half+(toss?.398:.298),H=l+(toss?.43:.29),spiral=toss?19:14
 function arc(d,r=.083){
  let u=Math.max(0,d),f=Math.min(u/r,PI*.5)
  return {dx:d<0?d:Math.sin(f)*r,fall:r*(1-Math.cos(f))+Math.max(0,u-r*PI*.5)}
 }
 function clothPoint(u,v){
  let dx=(u-.5)*2*W,pz=v*H+.058*Math.sin(u*6.1+1.2)+.02*Math.cos(u*14.11)
  let ew=Math.abs(dx)-half,ef=pz-l
  let a=arc(ew),b=arc(ef),side=Math.sign(dx)
  let edge=Math.max(0,ew,ef),drop=Math.max(a.fall,b.fall)+Math.min(a.fall,b.fall)*.322
  let wind=.022*Math.sin(dx*spiral+pz*.31)+.008*Math.cos(dx*43+pz*.417)
  let hang=smooth(edge*5.1)
  let waves=Math.sin(pz*14.63+dx*2.08)+.582*Math.cos(dx*17.9+pz*2.21)
  let ripple=toss?.022*Math.sin(v*52+u*1.69)+.011*Math.cos(v*26+u*11.17):.008*Math.cos(dx*16-pz*14)
  let fold=.017*waves*(.844-hang*.52)+ripple
  let quilt=toss?0:Math.exp(-31*Math.pow(Math.sin(dx*6.42),2))+.771*Math.exp(-35*Math.pow(Math.sin(pz*7.4),2))
  let ridge=toss?0:Math.exp(-Math.pow((v-.045)*23,2))*.073
  let px=x+side*(half+a.dx+smooth(ew*5)*(.019+.025*Math.sin(pz*21+u*.93)))+hang*Math.cos(6*v+4*u)*.013
  let py=top+fold+ridge-drop-.011*quilt+wind*hang*.022
  let zz=z+l+b.dx+smooth(ef*5.8)*(wind+.031)
  const shade=toss?0:duvetAO(px,zz)
  py-=.014*shade
  const support=(toss?.708:.628)-drop
  if(!toss&&pz>.924)py=Math.min(.674,py)
  const rise=py-support
  py=support+.5*(rise+Math.sqrt(rise*rise+.00012))
  const c=C(tint(0x968b82,0xfffefb,saturate(.862-.133*quilt+.102*waves+.078*Math.sin(v*31.42))))
  return {p:[px,py,zz],uv:[2.51*u,1.82*v],c:c.multiplyScalar(1-.923*shade)}
 }
 mesh(g,grid(82,toss?49:68,clothPoint,true),weave)
 for(let side of [0,1]){
  const p=Array.from({length:41},(_,i)=>clothPoint(side,i/40).p)
  pipe(g,p,toss?.008:.006,toss?0xb8744f:0xede5cf,47,5)
 }
 if(!toss){
  const p=Array.from({length:62},(_,i)=>clothPoint(i/61,.018).p)
  pipe(g,p,.009,0xe5dec5,72,5)
 }else{
  const rnd=rng(1723)
  for(let i=0;i<118;i++){
   let u=(i+.5)/118
   const p=clothPoint(u,1).p
   let q=[p[0]+rnd()*.023-.011,p[1]-.064-.019*rnd(),p[2]+.012*rnd()]
   rod(g,p,q,.0055,i%4?0xd98c54:0xead3af,5,.0081)
  }
 }
}
function bed(w,g,m,x,z){
 const frame=group(g,x,0,z)
 for(let a of [-1,1])for(let b of [-1,1]){
  const px=a*.944,pz=b*1.104
  tapered(frame,px,.14,pz,.096,.246,.094,.071,.072,m.oak,.018)
  box(frame,px,.039,pz,.074,.045,.077,m.antique,.008,1)
  w.hit(x+px,.14,z+pz,.09,.259,.092)
  contact(g,x+px,.016,z+pz,.224,.241,.724)
 }
 block(frame,0,.273,0,2.078,.137,2.42,m.oak,1.53,.034)
 for(let a of [-1,1]){
  block(frame,a*1.019,.361,0,.069,.137,2.354,m.nut,1.57,.019)
  block(frame,0,.362,a*1.177,2.108,.139,.088,m.nut,1.67,.017)
 }
 const bedding=dyedCloth(0xe8d9c4,.884,'stripe')
 puff(frame,0,.473,0,2.026,.298,2.367,bedding,.121,0xc7beaf)
 w.hit(x,.417,z,2.09,.412,2.405)
 contact(g,x,.015,z,3.046,3.127,.524)
 const head=group(frame,0,0,-1.186)
 for(let a of [-1,1]){
  block(head,1.055*a,.789,0,.104,1.159,.109,m.nut,1.36,.018)
  circ(head,a*1.055,1.327,0,.067,.007,m.antique,15)
  oval(head,a*1.055,1.398,0,.052,.067,.052,m.oak,17)
 }
 block(head,0,.908,-.027,2.11,.836,.087,m.nut,1.73,.03)
 const rattan=caneFabric()
 for(let a of [-1,1])canePanel(head,m,.498*a,.975,.029,.958,.651,rattan)
 block(head,0,1.33,.016,2.098,.079,.119,m.oak,1.67,.018)
 w.hit(x,.908,z-1.186,2.163,.936,.121)
 cushions(w,'bed')
 for(let sign of [-1,1])w.hit(x+sign*.483,.762,z-.811,.837,.306,.617)
 const pillow=group(frame,.029,.785,-.259)
 pillow.rotation.set(.994,-.1,-.087)
 puff(pillow,0,0,0,.728,.241,.359,dyedCloth(0xb16a45,.83,'stripe'),.54,0xe2c481,.734)
 w.hit(x,.819,z-.331,.621,.282,.327)
 cover(g,m,x,z-.467,.976,1.661,.654,0xf8f3dc)
 cover(g,m,x,z+.559,1.059,.735,.728,0xc57c4a,true)
 w.hit(x,.647,z+.385,2.065,.047,1.632)
 w.hit(x,.685,z+.901,2.102,.038,.596)
 // Low bench beyond the footboard.
 const bench=group(frame,0,0,1.776)
 for(let a of [-1,1])for(let b of [-1,1]){
  tapered(bench,.725*a,.188,.186*b,.066,.347,.058,.052,.053,m.nut,.01)
  box(bench,.725*a,.051,.186*b,.057,.063,.054,m.antique,.006,1)
  w.hit(x+.725*a,.178,z+1.776+.186*b,.064,.333,.067)
 }
 block(bench,0,.348,0,1.645,.082,.521,m.nut,1.36,.026)
 puff(bench,0,.435,0,1.604,.147,.492,dyedCloth(0x78967d,.7),.298,0x527467)
 w.hit(x,.409,z+1.776,1.636,.195,.503)
 folio(bench,m,-.485,.51,-.012,.79,.181,2)
}
function cabinet(w,g,m,x,z,width,d,h){
 const p=group(g,x,0,z),body=mat(0x2e5551,.51,.11,{map:grain('matte')})
 for(let a of [-1,1])for(let b of [-1,1]){
  let u=a*(width*.5-.096),v=b*(d*.5-.097)
  tapered(p,u,.108,v,.069,.194,.071,.046,.046,m.nut,.008)
  cyl(p,u,.03,v,.029,.037,m.antique,13)
  contact(g,x+u,.002,z+v,.19,.201,.524)
 }
 block(p,0,.154,0,width-.046,.059,d-.036,m.nut,1.13,.013)
 box(p,0,.434,-.01,width-.039,.498,d-.073,body,.027,1)
 for(let i=0;i<2;i++){
  let drawer=group(p,0,.306+i*.259,d*.5-.026)
  box(drawer,0,0,0,width-.067,.242,.036,m.jade,.015,1)
  edging(drawer,0,0,.019,width-.136,.181,.014,.013,m.deepwood)
  for(let sign of [-1,1]){
   disk(drawer,.061*sign,0,.038,.022,.039,m.antique,18)
  }
  rod(drawer,[-.097,0,.056],[.097,0,.056],.012,m.brass,13)
 }
 block(p,0,h-.028,0,width,.056,d,m.cane,1.17,.018)
 w.hit(x,(h+.118)*.5,z,width,h-.118,d)
 contact(g,x,.001,z,width*1.47,d*1.46,.514)
 return p
}
function clockPlate(){
 return tile('bedTime',(c,w,h)=>{
  const next=rng(27)
  c.fillStyle='#f4e7c5';c.fillRect(0,0,w,h)
  c.translate(w*.5,h*.5)
  c.strokeStyle='#825b34';c.lineWidth=3
  c.beginPath();c.arc(0,0,253,0,TAU);c.stroke()
  for(let i=0;i<60;i++){
   c.rotate(TAU/60)
   c.fillStyle='#2b2722'
   c.fillRect(i%5?-1.5:-4,-246,i%5?3:8,i%5?14:25)
  }
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#302e26';c.font='bold 63px Georgia'
  for(let j=1;j<=12;j++){
   let a=TAU*j/12
   c.fillText(String(j),181*Math.sin(a),-181*Math.cos(a))
  }
  c.fillStyle='#754625';c.font='italic 35px Georgia';c.fillText('Sol',0,-74)
  c.font='bold 14px Arial';c.fillText('M E C Â N I C O',0,82)
  c.fillStyle='#96653a';c.fillRect(-32,101,64,1.7)
  let p=c.getImageData(0,0,w,h)
  for(let i=0;i<p.data.length;i+=4){
   let n=(next()-.5)*21;p.data[i]+=n;p.data[i+1]+=n;p.data[i+2]+=n
  }
  c.putImageData(p,0,0)
 },538)
}
function alarm(w,g,m){
 const p=w.alarm=group(w.live,11.6,.85,-3.58)
 p.rotation.y=-.279
 let body=group(p),lacquer=mat(0xad3b27,.26,.21,{map:grain('silk')})
 disk(body,0,0,0,.089,.074,lacquer,52)
 for(let a of [-1,1]){
  ring(body,0,0,a*.034,.088,.0057,m.brass,46)
  disk(body,0,0,a*.038,.084,.009,m.gun,47)
  ring(body,0,0,a*.044,.08,.0036,m.brass,48)
  ring(body,0,0,a*.012,.089,.0013,m.antique,43)
  rod(body,[a*.043,-.069,0],[a*.068,-.107,0],.006,m.antique,11)
  oval(body,a*.068,-.105,0,.011,.005,.011,m.gun,11)
  let cap=group(body,a*.065,.087,0)
  cap.rotation.z=-a*.49
  cyl(cap,0,-.002,0,.006,.079,m.iron,13)
  profile(cap,0,0,0,[[.042,-.008],[.044,-.003],[.042,.012],[.037,.022],[.024,.031],[.013,.037],[.007,.041],[0,.041]],lacquer,31)
  circ(cap,0,-.005,0,.044,.0029,m.brass,26)
  cyl(cap,0,.041,0,.009,.013,m.antique,10)
  disk(body,.023*a,.016,-.048,.011,.015,m.antique,14)
  box(body,.023*a,.016,-.061,.041,.012,.011,m.gun,.004,1)
 }
 pipe(body,[[-.041,.073,0],[-.031,.128,0],[0,.144,0],[.031,.128,0],[.041,.073,0]],.0038,m.brass,16,8)
 let hammer=group(p,0,.068,0)
 cyl(hammer,0,.018,0,.0028,.064,m.brass,11)
 rod(hammer,[-.012,.047,0],[.012,.047,0],.009,m.gun,12)
 const dial=mat(0xfff7e1,.57,.036,{map:clockPlate()})
 let o=mesh(body,new T.CircleGeometry(.077,52),dial,0,0,.043)
 o.castShadow=false
 let hands=[]
 for(let [h,d,color] of [[.043,.007,m.iron],[.06,.005,m.iron],[.071,.0023,lacquer]]){
  let l=group(p,0,0,.044+hands.length*.0016)
  box(l,0,h*.389,0,d,h*1.186,.001,color,.00041,1)
  if(hands.length<2)disk(l,0,h*.682,0,d*.743,.0014,m.gun,12)
  hands.push(l)
 }
 disk(body,0,0,.05,.006,.007,m.brass,19)
 disk(body,0,0,.053,.003,.003,m.gun,13)
 mesh(body,new T.CircleGeometry(.079,44),m.screen,0,0,.054)
 contact(g,11.6,.74,-3.58,.317,.183,.681)
 w.hit(11.6,.848,-3.58,.165,.182,.107)
 pack(body);pack(hammer)
 w.alarmHands=hands
 let ringTime=0
 w.on('alarm',()=>{ringTime=4})
 w.tick((t,dt,s,pos,now)=>{
  let d=new Date(now),sec=d.getSeconds(),min=d.getMinutes()+sec/60
  hands[2].rotation.z=-sec*TAU/60
  hands[1].rotation.z=-min*TAU/60
  hands[0].rotation.z=-(d.getHours()+min/60)*TAU/12
  ringTime=Math.max(0,ringTime-dt)
  const f=Math.min(1,ringTime*4)
  hammer.rotation.z=f*.372*Math.sin(t*67)
  p.rotation.z=f*.036*Math.cos(t*71)
  p.position.y=.85+Math.abs(.004*f*Math.sin(56*t))
 })
}
function wardrobe(w,g,m){
 const x=11.865,z=-.489,wid=2.604,h=2.686,d=.635
 let p=group(g,x,0,z);p.rotation.y=PI
 const caning=caneFabric(0xe5d0a7)
 block(p,0,h*.5,0,wid-.041,h-.106,d-.036,m.oak,1.67,.016)
 block(p,0,.142,0,wid,.107,d,m.nut,1.81,.013)
 block(p,0,h-.048,0,wid+.052,.101,d+.066,m.nut,1.42,.021)
 for(let i=0;i<4;i++){
  const W=(wid-.08)/4,px=(i-1.5)*W
  let slab=group(p,px,1.408,d*.5-.01)
  block(slab,0,0,0,W-.012,2.405,.055,m.cane,1.25,.013)
  canePanel(slab,m,0,.319,.033,W-.123,1.55,caning,.159)
  edging(slab,0,-.842,.036,W-.119,.521,.013,.02,m.nut)
  let s=i%2===0?1:-1
  for(let sign of [-1,1])disk(slab,s*(W*.5-.093),-.128+.1*sign,.058,.015,.066,m.brass,14)
  rod(slab,[s*(W*.5-.093),-.27,.09],[s*(W*.5-.093),.013,.09],.014,m.antique,14)
 }
 w.hit(x,h*.5,z,wid,h,d+.077)
 contact(g,x,.001,z,wid*1.239,d*1.74,.417)
 // A pair of leather cases.
 for(let [xx,y,l,turn,color] of [[-.51,2.82,.871,.069,0x865438],[-.47,3.036,.77,.018,0x506451],[.54,2.823,.951,-.054,0x875e39]]){
  let item=group(p,xx,y,0);item.rotation.y=turn
  let skin=mat(color,.58,.13,{map:grain('speckle')})
  box(item,0,0,0,l,.213,.491,skin,.044,2)
  box(item,0,.03,0,l+.013,.024,.501,m.nut,.008,1)
  for(let side of [-1,1]){
   box(item,side*.29*l,0,0,.047,.222,.5,m.nut,.014,1)
   box(item,side*.296*l,.024,.252,.052,.059,.014,m.antique,.008,1)
  }
  pipe(item,[[-.12,.02,.239],[-.094,.02,.296],[.094,.02,.296],[.12,.02,.239]],.016,m.nut,8,6)
 }
 w.hit(x+.485,2.922,z,.9,.462,.51)
 w.hit(x-.54,2.809,z,.958,.248,.535)
}
export function bedroom(w,m,b){
 const g=w.chunk()
 carpet(w,g,m,9.834,-2.076,3.421,3.291,1)
 bed(w,g,m,9.78,-3.053)
 cabinet(w,g,m,11.394,-3.765,.941,.869,.74)
 cabinet(w,g,m,8.273,-3.815,.748,.762,.74)
 alarm(w,g,m)
 folio(g,m,11.647,.741,-4.006,.829,-.146,3)
 lampshade(w,g,m,8.252,.74,-3.901,.157,.39,m.jade)
 folio(g,m,8.131,.741,-3.601,.571,.17,2)
 flowers(g,b,11.097,.741,-4.007,.291,rng(418),0xf0b879,0x477966)
 plantPress(g,m,9.956,2.189,-4.469,.891,1.172,0,1)
 const gauze=dyedCloth(0xffefd8,.241)
 for(let [x,width] of [[8.374,.87],[11.598,1.15],[13.126,.71]]){
  voile(g,x,width,1.006,-4.298,2.106,gauze,11)
 }
 for(let [a,b] of [[7.88,9.06],[10.987,13.62]]){
  rod(g,[a,3.118,-4.296],[b,3.118,-4.296],.019,m.brass,14)
  for(let end of [a,b]){
   rod(g,[end,3.118,-4.422],[end,3.118,-4.296],.013,m.antique,12)
   oval(g,end,3.118,-4.296,.042,.03,.03,m.oak,12)
  }
 }
 wardrobe(w,g,m)
 nightDetails(w,g,m)
 scenery(w,'GreatPot',[{x:12.926,y:.001,z:-3.753,ry:.172,sx:.962,sy:1.239,sz:.901}],{distance:28,tag:'Алоказия'})
 w.hit(12.926,.177,-3.753,.47,.355,.47)
 contact(g,12.926,.001,-3.753,.771,.735,.635)
 // A pair of soft house shoes at the bedside.
 for(let sign of [-1,1]){
  const x=11.384+.106*sign,z=-2.642+.023*sign
  let p=group(g,x,.015,z)
  p.rotation.y=.228*sign+.093
  oval(p,0,.019,0,.068,.026,.146,m.nut,17)
  oval(p,0,.03,.021,.064,.018,.119,0xcf9762,17)
  const felt=dyedCloth(0xeddfc2,.87)
  felt.side=T.DoubleSide
  mesh(p,grid(15,9,(u,v)=>{
   const a=PI*u
   return [.069*Math.cos(a)*(1-v*v*.437),.032+.064*Math.sin(a)*(1-v*v)*.946,.017-.151*v]
  },true),felt)
  contact(g,x,.015,z,.239,.412,.57)
 }
 pack(g)
}
