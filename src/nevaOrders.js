// Plasterwork for the buildings on the Neva. Projections and broken
// pediments have solid profiles. The relief on individual capitals and
// festoons shares one small atlas, including its sunken grooves.
import {C,PI,TAU,mat,rng} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'

const dim=(c,l)=>C(c).multiplyScalar(l)
const brass=0xd6a953
const segment=(a,b)=>a+(b-a)*.5
function reliefMap(){
 return tile('neva/carvings',(c,W,H)=>{
  const random=rng(7692)
  function cell(i,fn){
   c.save()
   c.translate((i%4)*256,Math.floor(i/4)*256)
   c.beginPath();c.rect(4,4,248,248);c.clip()
   fn()
   c.restore()
  }
  function strip(x,y,w,h,axis,stops){
   const g=c.createLinearGradient(x,y,x+(axis?w:0),y+(axis?0:h))
   for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i])
   c.fillStyle=g;c.fillRect(x,y,w,h)
  }
  const ridge=['#675f53','#aaa094','#fefcf0','#d3cabb','#968c7e','#534d46']
  const groove=['#a59984','#80766c','#b9ac9d','#ded4c2','#f7f0e2']
  const band=()=>strip(0,0,256,256,0,['#f5ebd7','#d8cbb2','#d8cdbb','#ad9b83'])
  const stroke=(color,line,f)=>{c.strokeStyle=color;c.lineWidth=line;c.beginPath();f();c.stroke()}
  const ring=(x,y,r,d=9)=>{
   for(let [k,dz,ink] of [[d+6,3,'#574d40'],[d,0,'#d1c4ad'],[d*.37,-2,'#fff8e4']])
    stroke(ink,k,()=>c.arc(x,y+dz,r,0,TAU))
  }
  const petal=(x,y,r,h,angle)=>{
   c.save();c.translate(x,y);c.rotate(angle)
   const g=c.createLinearGradient(-r,0,r,0)
   ;['#6a5a48','#efe8d8','#fffef6','#b9a98e','#665844'].forEach((col,i)=>g.addColorStop(i*.25,col))
   c.fillStyle=g;c.beginPath()
   c.moveTo(0,h);c.bezierCurveTo(-r*.24,h*.5,-r*1.873,-h*.19,0,-h);c.bezierCurveTo(r*1.873,-h*.19,r*.24,h*.5,0,h)
   c.fill()
   stroke('#834f3644',1.7,()=>{c.moveTo(0,-h*.862);c.lineTo(0,h*.812)})
   c.restore()
  }
  // Sunken flutes along the shaft, carved acanthus and volutes at its head.
  cell(0,()=>{
   strip(0,0,256,256,1,['#b1aa9c','#fffaed','#ede3cf','#d5c9b0','#b3a68e'])
   for(let k=0;k<6;k++)strip(29+34*k,-1,22,260,1,groove)
   strip(8,0,9,256,1,ridge);strip(239,0,9,256,1,ridge)
  })
  cell(1,()=>{
   band()
   for(let k=0;k<2;k++){
    const span=k===0?36:31
    for(let i=-3;i<=3;i++)petal(128+span*i,k?173:127,k?23:27,k?58:87,i*(k?.19:.25))
   }
   for(let side of [-1,1]){
    let x=128+side*83
    ring(x,61,35,13);ring(x,61,18,8);ring(x,61,6,5)
   }
   strip(0,5,256,17,0,ridge)
   strip(0,218,256,27,0,ridge)
  })
  // Radial rosette, gilded swags and a round fanlight.
  cell(2,()=>{
   ring(128,128,106,14);ring(128,128,90,8)
   for(let i=0;i<16;i++){
    const a=TAU*i/16
    petal(128+Math.sin(a)*57,128+Math.cos(a)*57,14,34,-a)
   }
   ring(128,128,21,14);ring(128,128,7,9)
  })
  cell(3,()=>{
   c.lineCap='round'
   for(let [col,width,y] of [['#645a4a',25,38],['#cab799',20,31],['#fffbed',8,26]]){
    stroke(col,width,()=>{c.moveTo(15,y);c.bezierCurveTo(32,y+198,224,y+198,241,y)})
   }
   for(let i=-7;i<=7;i++){
    const a=i/7,x=128+a*108,y=182-130*a*a
    petal(x,y+10,13,39,-a*.66)
    ring(x,y-16,9,7)
   }
   for(let x of [23,233])ring(x,37,17)
  })
  cell(4,()=>{
   c.fillStyle='#213038';c.fillRect(0,0,256,256)
   for(let i=-4;i<=4;i++){
    const a=PI*.5*i/4
    stroke('#d3b57c',6.5,()=>{c.moveTo(128,245);c.lineTo(128+Math.sin(a)*167,245-Math.cos(a)*253)})
   }
   for(let r of [43,96,173])stroke('#e3ce94',7,()=>c.arc(128,244,r,PI,TAU))
  })
  // Balusters. At a steep viewing angle the rail and its end piers are 3D.
  cell(5,()=>{
   for(let k=0;k<3;k++){
    const x=45+k*83
    strip(x-34,6,68,31,0,ridge);strip(x-23,36,46,22,0,ridge)
    strip(x-17,48,34,120,1,ridge)
    for(let y=87;y<194;y++){
     let radius=13+19*Math.sin(Math.PI*(y-87)/107)**2
     strip(x-radius,y,radius*2,1.3,1,ridge)
    }
    strip(x-27,188,54,22,0,ridge);strip(x-23,209,46,9,0,ridge)
    strip(x-34,217,68,34,0,ridge)
   }
  })
  cell(6,()=>{
   c.fillStyle='#173e44';c.beginPath();c.ellipse(128,128,119,108,0,0,TAU);c.fill()
   for(let f of [.86,.96])stroke('#e4bd70',5,()=>c.ellipse(128,128,119*f,108*f,0,0,TAU))
   c.fillStyle='#f0cb74'
   c.textAlign='center';c.font='bold 59px Georgia'
   c.fillText('1898',128,148)
   for(let side of [-1,1])for(let i=-2;i<=2;i++)
    petal(128+i*21,128+side*(42+Math.abs(i)*3),8,22,i*.31)
  })
  cell(7,()=>{
   ring(128,128,112,11)
   c.fillStyle='#203f43';c.beginPath();c.arc(128,128,99,0,TAU);c.fill()
   for(let i=0;i<16;i++){
    const a=i*TAU/16,rad=i%2===0?90:58
    const points=[[Math.sin(a-.69)*12,-Math.cos(a-.69)*12],[Math.sin(a)*rad,-Math.cos(a)*rad],[Math.sin(a+.69)*12,-Math.cos(a+.69)*12]]
    c.fillStyle=i%2===0?'#edc576':'#c7ae83';c.beginPath()
    for(let [x,y] of points)c.lineTo(x+128,y+128)
    c.fill()
   }
   ring(128,128,12,10)
  })
  const image=c.getImageData(0,0,W,H),a=image.data
  for(let i=0;i<a.length;i+=4)if(a[i+3]){
   const f=.919+.119*random()
   a[i]*=f;a[i+1]*=f;a[i+2]*=f
  }
  c.putImageData(image,0,0)
 },1024,512)
}
export function carvedPanels(w){
 const p=new Panorama()
 const m=mat(0xffffff,.754,.046,{vertexColors:true,side:2,map:reliefMap(),alphaTest:.463,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 m.userData.shadow=false
 const stamp=(q,i,x,y,z,width,height,col=0xffffff)=>{
  const a=coords((i%4+.029)*.25,(1-Math.floor(i/4)+.029)*.5,.2355,.471)
  const l=x-width*.5,r=x+width*.5,b=y-height*.5,t=y+height*.5
  p.quad(m,col,q.point(l,b,z),q.point(r,b,z),q.point(r,t,z),q.point(l,t,z),a)
 }
 return {stamp,finish(){p.flush(w.scene,{cast:false,name:'Капители, лепнина и балюстрады'})}}
}
function pillar(q,p,m,stamp,x,y,h,b,wash){
 const w=b*.5
 const shade=dim(wash,.756)
 q.box(x,y+h*.5,.087,b,h,.201,m.trim,wash,7)
 p.box(x,y+h*.5,.189,b+.041,h,.028,m.trim,shade,7)
 stamp(q,0,x,y+h*.493,.213,b,.82*h,0xfffcf3)
 const shaftH=Math.min(.718,h*.13)
 stamp(q,1,x,y+h-shaftH*.705,.232,b*1.332,shaftH*.941)
 q.box(x,y+h-shaftH*.672,.102,b*1.244,shaftH*.817,.24,m.trim,shade,31)
 for(let [where,span,thick,depth,dark] of [
  [.089,.230,.189,.322,1],[.258,.123,.149,.298,.88],[.387,.091,.109,.254,.92],
  [h-shaftH*1.22,.128,.088,.292,.8],[h-.101,.353,.206,.363,1]
 ]){
  p.box(x,y+where,depth*.5,b+span,thick,depth,m.trim,dim(wash,dark),31)
 }
}
function vase(q,m,x,y,r){
 const tint=0xdcccb4
 q.box(x,y+.195,0,r*1.37,.39,r*1.319,m.trim,tint,47)
 for(let [a,b,u,v] of [[.377,.559,.73,.612],[.559,.858,.332,.286],[.854,1.071,.341,.843],[1.067,1.327,.843,.997],[1.325,1.477,.997,.683],[1.477,1.583,1.11,1.129],[1.583,1.817,.882,.042]]){
  q.pole([x,y+a,0],[x,y+b,0],u*r,m.trim,tint,7,v*r)
 }
}
function barrier(w,q,x,y,z,length,h,side,label){
 const [a,,b]=q.point(x,y,z)
 w.hit(a,y+h*.5,b,side%2?.377:length,h,side%2?length:.377)
 if(label)w.perch(q.point(x-length*.48,y+h,z),q.point(x+length*.48,y+h,z),label)
}
function parapet(w,q,m,stamp,h,side,x0,x1,y){
 const length=x1-x0,mid=segment(x0,x1),height=.948
 if(length<.996)return
 q.box(mid,y+.782,-.013,length,.177,.341,m.trim,h.s.trim,63)
 q.box(mid,y+.899,-.01,length,.063,.389,m.trim,0xb7af9d,63)
 const n=Math.max(Math.round(length/2.836),1)
 for(let i=0;i<=n;i++){
  const x=x0+length*i/n
  q.box(x,y+.507,-.03,.453,.86,.432,m.trim,0xb6ab99,47)
  q.box(x,y+.903,-.03,.533,.144,.51,m.trim,h.s.trim,63)
  if(i===n||i===0)continue
  if(i%2===1){
   vase(q,m,x,y+.976,.333)
   barrier(w,q,x,y+.957,-.031,.528,1.789,side)
  }
 }
 for(let i=0;i<n;i++){
  for(let j=0;j<3;j++){
   const x=x0+length*(i+(j+.5)/3)/n
   stamp(q,5,x,y+.519,-.013,length/n/3,.417,h.s.trim)
  }
 }
 barrier(w,q,mid,y,-.031,length,height,side,'Дворцовая ограда')
}
function gable(w,q,m,stamp,h,side,x,y,span,type){
 const stone=h.s.trim
 const rise=type===1?1.269:1.602
 const peak=u=>type===1
   ?y+.368+rise*Math.pow(.5+.5*Math.cos((u-x)/span*PI),1.2)
   :y+.368+rise*Math.max(0,1-Math.abs(u-x)/span)
 const steps=type===1?12:2
 q.shape(x-span,x+span,steps,[-.214,.172],peak,()=>y-.086,m.trim,0xded1b9)
 q.shape(x-span,x+span,steps,[.173,.187],u=>peak(u)-.174,()=>y+.031,m.trim,dim(h.s.wall,.868))
 q.shape(x-span,x+span,steps,[-.247,.328],u=>peak(u)+.117,u=>peak(u)-.04,m.trim,stone)
 q.shape(x-span,x+span,steps,[-.264,.348],u=>peak(u)+.159,u=>peak(u)+.12,m.sheet,h.s.tin)
 q.box(x,y+.071,.137,2*span+.261,.155,.516,m.trim,stone)
 stamp(q,type===1?6:7,x,y+rise*.57+.063,.203,type===1?1.349:1.01,1.021)
 for(let sign of [-1,1]){
  const off=x+sign*span
  q.box(off,y+.313,.008,.496,.627,.547,m.trim,stone)
  q.box(off,y+.621,.004,.603,.15,.661,m.trim,stone)
  q.pole([off,y+.693,.003],[off,y+1.068,.003],.211,m.cast,brass,9,.068,true)
  stamp(q,3,x+sign*span*.44,y+.405,.215,span*.41,.488)
  barrier(w,q,off,y,.019,.54,1.036,side)
 }
 for(let i=0;i<5;i++){
  let u=x+(i-2)*.4*span
  barrier(w,q,u,y,.03,.403*span,peak(u)-y+.136,side)
 }
 if(type===1)w.perch(q.point(x-.418,peak(x)+.159,.022),q.point(x+.418,peak(x)+.159,.022),'Аттик гостиницы')
}
// The order spans several storeys. Bypass party walls and the narrow
// courtyards, leaving the exposed brick and fire escapes visible.
export function civicFront(w,q,near,m,panels,h,len,bays,side,story,full){
 if(!panels||!bays||len<7.8||!full)return
 const {kind,s}=h
 const palace=kind==='palace',hotel=kind==='hotel',observatory=kind==='observatory'
 const parade=(palace||hotel||observatory)&&side===2
 const secondary=(palace&&side===0)||(hotel&&side===1)||(observatory&&side===0)
 const post=kind==='post'&&side===2
 const school=kind==='school'&&(side===2||side===0)
 const dwelling=kind==='homes'&&(h.theme===2||h.theme===1||h.theme===8)&&(side===2||side===3)
 if(!parade&&!secondary&&!post&&!school&&!dwelling)return
 const stamp=panels.stamp,step=(len-.752)/bays
 const y=s.first+.117,high=h.h-.364
 const lo=dwelling?y+story*.037:y
 const top=school||dwelling?high:high-.341
 const width=parade?.594:secondary?.488:dwelling?.279:.431
 const c=s.trim
 for(let j=1;j<bays;j++){
  const x=(j-bays*.5)*step
  if(dwelling&&j!==1&&j!==bays-1)continue
  if(post&&j>1&&j<bays-1)continue
  if(school&&j%2)continue
  pillar(q,near,m,stamp,x,lo,top-lo,width,c)
 }
 if(parade||secondary||post){
  q.box(0,high-.238,.1,len,.276,.23,m.trim,dim(c,.869),31)
  q.box(0,high-.397,.148,len+.078,.083,.32,m.trim,c,31)
  q.box(0,high-.486,.068,len,.055,.149,m.trim,0x897864,31)
  for(let i=0;i<bays;i++)stamp(q,3,(i+.5-bays*.5)*step,high-.232,.233,step*.563,.267)
 }
 if(parade){
  if(palace)parapet(w,q,m,stamp,h,side,-len*.5+.246,len*.5-.246,h.h)
  if(hotel||observatory)gable(w,q,m,stamp,h,side,hotel?-.412:0,h.h,hotel?3.791:4.686,hotel?1:2)
 }
}
