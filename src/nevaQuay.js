import * as T from 'three'
import {group,pipe,mat,flat,mix,oval,pack,cyl,rng,textured,PI,TAU} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {centred,scuff,mounted} from './nevaSigns'

function lettering(){
 const map=tile('neva/dragging',(c,W,H)=>{
  centred(c,'З А Р Я',W*.5,87,W*.863,141,'#fcf0d9','Arial','bold',true)
  centred(c,'СПБ   •   МРС–17',W*.5,207,W*.751,63,'#eadfca','Arial','bold',true)
  c.globalCompositeOperation='destination-out'
  const next=rng(73181)
  for(let i=0;i<4132;i++){
   c.fillStyle='rgba(189,167,123,'+next()*.633+')';c.fillRect(W*next(),H*next(),1+next()*7,next()**.73*5)
  }
 },1024,256)
 return mat(0xffffff,.623,.109,{map,alphaTest:.386,vertexColors:true})
}
// Follow the flare of the bow; a flat placard would float at one end.
export function vesselLettering(boat,s){
 const material=lettering()
 const hi=[2.976,2.701,2.474,2.217,1.903]
 const lo=[2.973,2.685,2.458,2.169,1.802]
 const surface=(side,i)=>[
  boat.point(side*s*(lo[i]+.036),.287+4.084*s,(9.5+i)*s),
  boat.point(side*s*(hi[i]+.038),.287+5.127*s,(9.5+i)*s)
 ]
 for(let side of [-1,1]){
  for(let j=0;j<4;j++){
   const start=side>0?4-j:j,finish=start-side
   const [a,b]=surface(side,start),[c,d]=surface(side,finish)
   boat.quad(material,0xffffff,a,c,d,b,coords(j/4,0,.25,1))
  }
 }
}
export function portTimber(){
 const m=textured('oak_veneer_01',0xffffff,.652,.883)
 m.color.setRGB(.867,.983,1.117)
 m.userData.metres=1.769;m.vertexColors=true
 return m
}
function weathered(){
 const map=tile('neva/salt-marks',(c,W,H)=>{
  const next=rng(771197)
  const img=c.createImageData(W,H)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   let k=(j*W+i)*4
   const noise=next()*21,grain=Math.sin(j*.373+i*.05)*4+Math.cos(j*.091-i*.031)*7
   img.data[k]=144+noise+grain
   img.data[k+1]=139+noise+grain
   img.data[k+2]=134+noise+grain
   img.data[k+3]=255
  }
  c.putImageData(img,0,0)
  for(let i=0;i<396;i++){
   const x=next()*W,y=next()*H,r=3+next()**3*118
   c.save();c.translate(x,y);c.scale(1,.26+next()*.71)
   const a=c.createRadialGradient(0,0,0,0,0,r)
   const tone=next()>.5?'68,78,76':'223,217,206'
   a.addColorStop(0,'rgba('+tone+',.174)')
   a.addColorStop(1,'rgba('+tone+',0)')
   c.fillStyle=a;c.fillRect(-r,-r,2*r,2*r)
   c.restore()
  }
  for(let j=0;j<14;j++){
   let y=j*H/14,a=next()**3*.18
   c.fillStyle='rgba(89,54,35,'+a+')';c.fillRect(0,y,W,H/14)
   c.lineWidth=1+next()*3;c.strokeStyle='#3e392e'
   c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()
   c.lineWidth=1+next();c.strokeStyle='rgba(239,227,200,.525)'
   c.beginPath();c.moveTo(0,y+2);c.lineTo(W,y+2);c.stroke()
   let join=(j%3)*.333*W
   c.fillStyle='rgba(47,42,39,.813)';c.fillRect(join,y,2,H/14)
   for(let x=join;x<=join+W*.935;x+=W*.281){
    for(let sign of [-1,1]){
     c.fillStyle='#686052';c.beginPath();c.arc((x+W*.022)%W,y+H/28+sign*.018*H,3.3,0,TAU);c.fill()
     c.fillStyle='#c9c2ba';c.beginPath();c.arc((x+W*.022)%W,y+H/28+sign*.018*H,1.93,0,TAU);c.fill()
    }
   }
  }
 },1024,1024)
 const material=mat(0xd1c5af,.691,.078,{map,bumpMap:map,bumpScale:.002,vertexColors:true})
 material.userData.metres=3.162
 return material
}
function iceMaterial(){
 const map=tile('neva/ice',(c,W,H)=>{
  const next=rng(883)
  c.fillStyle='#93b2b6';c.fillRect(0,0,W,H)
  for(let j=0;j<2841;j++){
   c.save()
   const x=next()*W,y=next()*H
   c.translate(x,y);c.rotate(next()*TAU)
   const len=2+next()*19,wid=1+next()*11
   c.fillStyle='rgba(64,112,123,'+.33*next()+')';c.fillRect(-len*.59,-wid*.4,len*1.154,wid*1.314)
   c.fillStyle='rgba(232,243,244,'+(.33+next()*.577)+')';c.fillRect(-len*.5,-wid*.59,len,wid)
   c.fillStyle='rgba(253,251,245,.718)';c.fillRect(-len*.5,-wid*.57,len,1.7)
   c.restore()
  }
 },512,256)
 return mat(0xf2f4f2,.348,.199,{map,bumpMap:map,bumpScale:.0037,vertexColors:true})
}
export function packInIce(p,m){
 const ice=m.ice||(m.ice=iceMaterial())
 p.floor(0,5.353,0,1.825,.782,ice,0xdce1e8,coords())
 for(let a of [-1,1]){
  p.box(a*.912,5.363,0,.021,.053,.797,m.sheet,0x586d70)
  p.box(0,5.363,a*.389,1.831,.054,.025,m.sheet,0x688083)
  p.box(a*.618,5.164,.373,.066,.332,.062,m.wood,0xdfb88d)
 }
 p.box(0,5.046,.352,1.789,.417,.089,m.wood,0xd6ae81)
 p.box(0,5.26,.414,1.807,.041,.033,m.cast,0x908165)
 p.box(0,4.843,.409,1.811,.041,.027,m.cast,0x908165)
}
function rail(p,m,w,x,z,span,a=0){
 const q=p.cloneAt(x,z,a)
 const n=Math.ceil(span/1.671)
 const y=4.5
 const wood=0xe3c585,metal=0x34514c
 for(let i=0;i<=n;i++){
  const u=(i/n-.5)*span
  q.box(u,y+.41,0,.099,.863,.106,m.sheet,metal)
  q.box(u,y+.087,0,.154,.174,.159,m.cast,0x765335)
  q.box(u,y+.801,0,.136,.131,.137,m.cast,0x775e3d)
  if(i===n)continue
  for(let j=0;j<2;j++){
   const k=y+.317+.273*j,l=(i/n+.5/n-.5)*span
   q.pole([u,k,0],[l,k-.078,0],.021,m.wood,wood,5)
   q.pole([l,k-.078,0],[u+span/n,k,0],.021,m.wood,wood,5)
  }
 }
 q.box(0,y+.903,0,span+.147,.111,.142,m.wood,wood)
 w.perch(q.point(-span*.5,y+.96),q.point(span*.5,y+.96),'Перила на рынке')
}
function lights(w,m,p){
 const g=w.chunk(),a=4.5
 const bulb=mat(0xffd59d,.34,.083,{emissive:0xffb357,emissiveIntensity:1.716})
 const cable=(u,side)=>[mix(60.004,70.673,u),7.473-Math.sin(u*PI)*.533,side]
 for(let z of [20.057,30.336]){
  for(let x of [60.004,70.673]){
   p.pole([x,a,z],[x,7.541,z],.049,m.sheet,0x194641,6,.039,true)
   p.pole([x,a,z],[x,a+.243,z],.071,m.sheet,0x404141,6,.061,true)
  }
  let points=[]
  for(let i=0;i<=12;i++)points.push(cable(i/12,z))
  pipe(g,points,.011,m.iron,18,4)
  for(let i=0;i<15;i++){
   const [x,y]=cable((i+.5)/15,z)
   p.pole([x,y-.117,z],[x,y+.005,z],.022,m.cast,0x273334,6)
   oval(g,x,y-.151,z,.046,.065,.046,bulb,8)
  }
 }
 // A cord with miniature semaphore flags wraps around the west corner.
 const mark=[0xba3925,0xd8ad49,0x266994,0xefe0ba,0xd35432]
 for(let i=0;i<14;i++){
  const v=20.058+i*.734,x=60.003
  let y=7.423-Math.sin(i*PI/14)*.696
  let v2=v+.734,h=7.423-Math.sin((i+1)*PI/14)*.696
  p.pole([x,y,v],[x,h,v2],.011,m.cast,0x38322e,4)
  const r=mark[i%mark.length]
  const a=[x,y,v],b=[x,h,v2],c=[x+.183,(y+h)*.5-.374,v+.389]
  p.quad(m.trim,r,a,b,c);p.quad(m.trim,r,c,b,a)
 }
 pack(g)
 w.tick((t,dt,s,pos)=>{g.visible=Math.hypot(pos.x-65,pos.z-25)<87})
}
export function landingStage(w,m){
 const deck=new Panorama()
 const timber=weathered()
 deck.floor(65.353,4.502,25.199,11.633,11.231,timber,0xfff0d8)
 const pier=deck.cloneAt(54.674,33.37,PI*.5)
 pier.floor(0,2.264,0,2.994,6.943,timber,0xfef0d7,coords(.02,0,.941,2.36))
 for(let i=0;i<8;i++){
  const y=3.2+(i+1)*1.3/8,z=33.121-.307*i
  deck.floor(63.038,y+.003,z,4.271,.314,timber,0xf4e7ce,coords(.062,i/14+.003,1.276,.067))
  deck.box(63.038,y-.068,z+.161,4.251,.133,.026,m.sheet,0x606965)
  deck.box(63.038,y+.001,z+.164,4.251,.028,.036,m.sheet,0xa59779)
 }
 for(let k=0;k<6;k++){
  const x=56.364+.293*k,y=2.26+.94*(k+1)/6
  deck.floor(x,y+.003,33.37,.293,2.611,timber,0xf2e9cf,coords(.012,.012,.139,.711))
  deck.box(x-.149,y-.074,33.37,.026,.131,2.611,m.sheet,0x475451)
  deck.box(x-.147,y+.002,33.37,.031,.023,2.612,m.cast,0xb3a374)
 }
 deck.flush(w.scene,{name:'Старые доски пристани',cast:false})
 const extras=new Panorama()
 rail(extras,m,w,59.668,25.199,10.94,PI*.5)
 rail(extras,m,w,70.989,25.199,10.94,PI*.5)
 rail(extras,m,w,65.336,19.744,11.212)
 rail(extras,m,w,68.122,30.624,5.521)
 rail(extras,m,w,60.276,30.624,1.15)
 lights(w,m,extras)
 extras.flush(w.scene,{name:'Доски и гирлянды у пристани',distance:105,w,cast:false})
}
