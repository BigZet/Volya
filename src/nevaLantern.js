// Steel observation gallery and the weathered Fresnel lantern on the harbour.
import * as T from 'three'
import {box,cyl,group,mat,mesh,pack,PI,pipe,ring,rng,rod,TAU} from './geo'
import {bolt,disk,tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {mounted} from './nevaSigns'
function steel(){
 const map=tile('neva/riffel',(c,W,H)=>{
  const next=rng(7061)
  c.fillStyle='#748383';c.fillRect(0,0,W,H)
  // Raised rhombi follow alternating directions in adjacent rows.
  for(let j=0;j<=18;j++)for(let i=0;i<=18;i++){
   c.save()
   c.translate(i*W/18,j*H/18)
   c.rotate(((i+j)&1?1:-1)*PI/4)
   for(let k=0;k<3;k++){
    c.fillStyle=['#344442','#9daca3','#b8c8c2'][k]
    c.beginPath();c.ellipse(1-k,2-k*2.37,21.441-1.15*k,5.11-1.49*k,0,0,TAU);c.fill()
   }
   c.restore()
  }
  for(let i=0;i<221;i++){
   const x=next()*W,y=next()*H,r=8+next()**3*76
   const gradient=c.createRadialGradient(x,y,0,x,y,r)
   const tint=next()>.75?'138,68,36':'39,49,58'
   gradient.addColorStop(0,'rgba('+tint+',.296)');gradient.addColorStop(1,'rgba('+tint+',0)')
   c.fillStyle=gradient;c.fillRect(x-r,y-r,r*2,r*2)
  }
  const image=c.getImageData(0,0,W,H)
  for(let i=0;i<image.data.length;i+=4){
   const n=(next()-.5)*28
   image.data[i]+=n;image.data[i+1]+=n;image.data[i+2]+=n
  }
  c.putImageData(image,0,0)
 },768,768)
 const face=mat(0xd2dcdd,.547,.441,{map,bumpMap:map,bumpScale:.00072,vertexColors:true})
 face.userData.metres=1.226
 return face
}
function ladder(w,g,p,m){
 const u=group(g,2.761,39.036,-.558)
 u.rotation.y=PI/2+.18
 for(let s of [-1,1]){
  cyl(u,s*.203,2.33,0,.029,4.65,m.iron,10)
  pipe(u,[[s*.203,4.576,0],[s*.203,4.69,-.029],[s*.203,4.754,-.14],[s*.203,4.751,-.303]],.028,m.iron,7,6)
  for(let j=0;j<4;j++){
   disk(u,s*.203,.237+1.151*j,-.269,.021,.526,m.iron,7)
   box(u,s*.203,.237+1.151*j,-.346,.11,.158,.057,m.iron)
  }
 }
 for(let j=0;j<14;j++){
  const y=.226+.309*j
  rod(u,[-.202,y,0],[.202,y,0],.021,m.iron,9)
  if(j%3===0){
   const a=PI/2+.18
   w.perch([86.761-.189*Math.cos(a),39.093+y,-40.669+.189*Math.sin(a)],[86.761+.189*Math.cos(a),39.093+y,-40.669-.189*Math.sin(a)],'Лестница фонаря')
  }
 }
}
function buoy(g,m){
 const b=group(g,3.359,39.661,4.927)
 b.rotation.y=-PI/2
 ring(b,0,0,0,.37,.101,0xcd3e18,35)
 for(let i=0;i<4;i++){
  const a=i*PI/2
  ring(b,0,0,0,.37,.104,m.porcelain,7,.419).rotation.z=a-.209
  const q=group(b);q.rotation.z=a
  pipe(q,[[.459,.018,0],[.477,.18,.056],[.362,.377,.094],[.179,.463,.037],[.013,.466,0]],.012,m.cane,12,5)
 }
 for(let s of [-1,1]){
  pipe(b,[[s*.146,.318,.037],[s*.146,.463,.033],[s*.146,.478,-.233],[s*.146,.283,-.237]],.018,m.iron,8,5)
 }
}
function junction(g,m){
 const b=group(g,-1.428,39.865,2.067)
 b.rotation.y=-.612
 box(b,0,0,0,.443,.596,.159,m.iron,.021,2)
 box(b,0,.019,.089,.399,.513,.088,m.antique,.017,2)
 box(b,.019,.081,.138,.262,.119,.011,m.iron)
 for(let x of [-.144,.144])for(let y of [-.191,.218])bolt(b,x,y,.14,.015,m.silver||m.iron)
 for(let x of [-.061,.057]){
  disk(b,x,-.091,.152,.039,.042,m.iron,9)
  disk(b,x,-.091,.177,.027,.021,x<0?0x9c3824:0x487a58,9)
  pipe(b,[[x,-.286,.009],[x,-.431,.035],[x*2,-.653,.037],[x*2,-.829,.011]],.019,m.iron,8,5)
  pipe(b,[[x,.281,.037],[x,.474,.049],[x,.712,.052],[x-.083,1.393,.029],[x-.089,1.471,-.134]],.017,m.iron,11,5)
 }
}
export function gallery(w,x,z,m){
 const deck=steel(),q=new Panorama(),p=q.cloneAt(x,z)
 const g=w.chunk(x,0,z)
 // Full-width rear deck and narrowing bow meet at a recessed expansion joint.
 for(let [a,b,half] of [[-2.938,4.489,4.236],[4.489,7.171,3.621]]){
  p.floor(0,39.0038,(a+b)*.5,half*2,b-a,deck,0xffffff)
  const n=a<0?6:2
  for(let k=0;k<n;k++){
   const v=a+(b-a)*k/n
   p.box(0,39.004,v,half*2,.011,.031,m.cast,0x272e36)
   for(let j=-4;j<=4;j++){
    let u=j*.771
    if(u*u+v*v<6.673)continue
    p.pole([u,39.005,v+.058],[u,39.019,v+.058],.024,m.cast,0xb4a58c,6,.021,true)
   }
  }
  for(let side of [-1,1]){
   p.floor(side*(half-.058),39.014,(a+b)*.5,.091,b-a,m.trim,0xc3a357)
   for(let k=1;k<3;k++)p.box(side*k*1.326,39.0045,(a+b)*.5,.026,.012,b-a,m.cast,0x292938)
  }
 }
 for(let j=-4;j<=4;j++)p.box(j*.234,39.013,6.917,.112,.006,.296,m.sheet,0xd89c42)
 p.box(0,39.01,6.917,2.212,.007,.312,m.sheet,0x171b21)
 const badge=p.cloneAt(1.693,1.978,.716)
 mounted(badge,m,'М А Я К','ВОСТОЧНЫЙ  •  17',0,40.496,.011,.893,.398,'blue',.09)
 q.flush(w.scene,{name:'Стальной настил',w,distance:58,cast:false})
 ladder(w,g,p,m)
 buoy(g,m)
 junction(g,m)
 pack(g)
}
export function fresnel(){
 const map=tile('neva/lens',(c,W,H)=>{
  const next=rng(888)
  for(let j=0;j<38;j++){
   const y=j*H/38,d=H/38
   const g=c.createLinearGradient(0,y,0,y+d)
   g.addColorStop(0,'#806d62');g.addColorStop(.101,'#f2d795');g.addColorStop(.27,'#fff3bd');g.addColorStop(1,'#7e755e')
   c.fillStyle=g;c.fillRect(0,y,W,d+1)
  }
  for(let k=0;k<19;k++){
   const u=next()*W
   c.fillStyle='rgba(254,244,202,'+(next()*.138)+')';c.fillRect(u,0,1+next()*7,H)
  }
 },256,512)
 return mat(0x708086,.153,.375,{emissive:0xffb337,emissiveIntensity:.053,emissiveMap:map,map})
}

