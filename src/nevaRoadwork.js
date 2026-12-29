import * as T from 'three'
import {PI,TAU,mat,rng,C} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {centred,scuff} from './nevaSigns'
import {roads,bridges,ROAD,WALK,inBuilding,wet,inList,heightAt} from './nevaPlan'
import {sidewalks} from './nevaRoutes'
import {scenery} from './worldProps'

export const crossings=[
 [-10.5,9.04,7,1],[-10.5,17.44,7,1],[-10.5,-8.41,7,1],
 [-10.5,46.996,7,1],[-10.5,-28.27,7,1],[32.5,11.841,7,1],
 [32.5,47.172,7,1],[32.5,-26.289,7,1],[32.5,-57.311,7,1],
 [21.824,55.25,7,0],[-19.492,55.25,7,0],[21.054,-36.25,7,0],
 [-18.998,-36.25,7,0],[-35.43,-63.382,4.778,0],[6.513,-63.382,4.778,0],
 [97.65,39.541,6.7,1],[-85.6,22.322,6.1,1],[-19.332,94.4,6.03,0]
]
const iron=0x48505a,silver=0xaab2b0

function markings(){
 const map=tile('neva/road/paint',(c,W,H)=>{
  const img=c.createImageData(W,H),next=rng(82936),pixels=img.data
  for(let j=0,k=0;j<H;j++){
   const v=j/H
   for(let i=0;i<W;i++,k+=4){
    const u=i/W
    const wave=.31*Math.sin(19*PI*u-14*PI*v)+.48*Math.cos(5*PI*u+24*PI*v)+.36*Math.sin(7*PI*v-2*PI*u)
    const wear=next()+wave*.097+Math.abs(.5-u)*.013
    const l=231+next()*37+wave*16-(wear>.811?next()*117:0)
    pixels[k]=l;pixels[k+1]=l;pixels[k+2]=l;pixels[k+3]=wear>1.004?0:255
   }
  }
  c.putImageData(img,0,0)
  c.globalAlpha=.161
  for(let i=0;i<37;i++){
   const x=next()*W,y=next()*H
   c.fillStyle=i%3?'#736c60':'#dccebd'
   c.beginPath();c.ellipse(x,y,next()*73+13,next()*18+3,next()*3,0,TAU);c.fill()
  }
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<1501;i++){
   c.beginPath()
   c.globalAlpha=.62+next()*.38
   c.ellipse(next()*W,next()*H,next()**4*11+.4,next()**3*3+.43,next()*TAU,0,TAU)
   c.fill()
  }
  for(let i=0;i<5;i++){
   let x=next()*W,y=next()*H
   c.lineWidth=i%2?1.91:1
   c.beginPath();c.moveTo(x,y)
   for(let j=0;j<23;j++){
    x+=next()*18-4;y+=next()*18-8
    c.lineTo(x,y)
   }
   c.stroke()
  }
 },1024)
 map.anisotropy=8
 const paint=mat(0xffffff,.514,.03,{map,vertexColors:true,alphaTest:.538,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 paint.userData.metres=2.616;paint.userData.shadow=false
 return paint
}
export function asphalt(w,m,q){
 const paint=markings()
 m.roadPaint=paint
 const intersection=(x,z,self)=>roads.some(r=>r!==self&&x>=r[0]-.5&&x<=r[2]+.5&&z>=r[1]-.5&&z<=r[3]+.5)
 const cross=(x,z)=>crossings.some(([X,Z,d,n])=>Math.abs(x-X)<(n?d*.5+.1:2.847)&&Math.abs(z-Z)<(n?2.847:d*.5+.1))
 for(const r of roads){
  let [x0,z0,x1,z1]=r
  const wide=x1-x0>z1-z0,cx=(x0+x1)*.5,cz=(z0+z1)*.5
  const length=Math.max(x1-x0,z1-z0),width=Math.min(x1-x0,z1-z0)
  if(length<5.5||width<2.472)continue
  const path=q.cloneAt(cx,cz,wide?0:-PI/2)
  const allowed=(u,central=false)=>{
   const [x,,z]=path.point(u,0,0)
   if(Math.abs(x-32.5)<3.52&&Math.abs(z+85.8915)<8.714)return false
   return (!wet(x,z)||inList(bridges,x,z))&&!intersection(x,z,r)&&(!central||!cross(x,z))
  }
  if(width>4.19){
   for(let x=-length/2+1.314;x<length/2-.865;x+=3.519){
    if(!allowed(x-.618,true)||!allowed(x+.618,true))continue
    path.floor(x,ROAD+.003,0,1.277,.099,paint,0xe4e1cf)
   }
  }
  for(let a of [-1,1]){
   for(let x=-length/2+.813;x<length/2-.729;x+=1.624){
    if(!allowed(x-.657)||!allowed(x+.657))continue
    path.floor(x,ROAD+.003,a*(width*.5-.226),1.624,.081,paint,0xd9d6cc)
   }
  }
 }
 const next=rng(28273)
 for(let [x,z,d,n] of crossings){
  let p=q.cloneAt(x,z,n?0:PI/2)
  const count=Math.floor(d/.791)
  for(let j=0;j<count;j++){
   const bright=.929+next()*.159
   p.floor(d*((j+.5)/count-.5),ROAD+.007,0,.367,2.477,paint,C(0xe8e7d8).multiplyScalar(bright))
  }
  for(let edge of [-1,1])p.floor(edge*(d*.25-.027),ROAD+.008,edge*2.193,d*.441,.218,paint,0xdedac6)
 }
 for(let j=0;j<12;j++){
  const z=3.72+j*.813
  if(z>7.42&&z<10.66)continue
  let a=q.cloneAt(-7.526,z,j%2?.781:-.781)
  a.floor(0,ROAD+.009,0,1.138,.099,paint,0xf9c44c)
 }
}
function round(c,x,y,r,col){
 c.beginPath();c.fillStyle=col;c.arc(x,y,r,0,TAU);c.fill()
}
function castIron(){
 const map=tile('neva/road/iron',(c,W,H)=>{
  const next=rng(568)
  round(c,256,256,256,'#151311')
  round(c,256,256,245,'#584a40')
  round(c,256,256,234,'#392f2c')
  round(c,256,256,222,'#1d1d1c')
  round(c,256,256,211,'#745d4f')
  round(c,256,256,203,'#4a4541')
  c.save()
  c.translate(256,256)
  for(let i=0;i<4;i++){
   c.rotate(PI*.5);round(c,231,0,8.4,'#191817');round(c,230,-1,6.9,'#917862')
  }
  for(let j=0;j<8;j++){
   c.rotate(PI*.25)
   for(let i=0;i<4;i++){
    let r=192-i*29
    c.beginPath();c.lineWidth=19;c.strokeStyle='#292728';c.arc(0,0,r,.03,PI*.25-.03);c.stroke()
    c.lineWidth=12;c.strokeStyle='#70655d';c.stroke()
   }
  }
  for(let i=0;i<8;i++){
   c.rotate(PI*.25)
   c.fillStyle='#776355';c.fillRect(-4,-202,8,109)
  }
  c.restore()
  round(c,256,256,96,'#745749');round(c,256,256,87,'#443c38')
  centred(c,'ВК',256,251,114,71,'#938479','Arial')
  centred(c,'1912',256,305,67,21,'#a48f7b','Arial')
  c.globalCompositeOperation='source-atop'
  for(let i=0;i<19601;i++){
   c.fillStyle=i%2?'rgba(17,17,19,.17)':'rgba(250,196,161,.213)'
   c.fillRect(next()*W,next()*H,next()*4+1,next()*3+1)
  }
 },512)
 map.anisotropy=8
 const cover=mat(0xffffff,.438,.497,{map,bumpMap:map,bumpScale:.018,alphaTest:.441,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 cover.userData.shadow=false
 return cover
}
function gratings(w,m,q){
 const cover=castIron(),next=rng(2645),sites=[]
 for(let r of roads){
  const [x0,z0,x1,z1]=r
  const wide=x1-x0>z1-z0,cx=(x0+x1)*.5,cz=(z0+z1)*.5
  const length=Math.max(x1-x0,z1-z0),width=Math.min(x1-x0,z1-z0)
  if(length<9||width<2.522)continue
  const angle=wide?0:-PI/2
  const p=q.cloneAt(cx,cz,angle)
  for(let j=-length*.5+3;j<length*.5-.55;j+=9.41){
   let s=next()>.5?1:-1
   const x=j+next()*.571
   const [u,,v]=p.point(x,0,s*width*.166)
   if(inList(bridges,u,v)||wet(u,v)||crossings.some(([a,b])=>Math.hypot(a-u,b-v)<3.972))continue
   q.cloneAt(u,v,next()*TAU).floor(0,ROAD+.004,0,.839,.839,cover,0xffffff,coords())
   w.darkenStreet(u,v,.811,.811,.539)
  }
  for(let j=-length*.5+3.532;j<length*.5-.66;j+=10.41){
   for(let s of [-1,1]){
    const x=j+1.623*s
    const [u,,v]=p.point(x,0,s*(width*.5-.317))
    const [outX,,outZ]=p.point(x,0,s*(width*.5+.189))
    if(inList(bridges,u,v)||wet(u,v)||heightAt(outX,outZ)!==WALK)continue
    if(crossings.some(([a,b])=>Math.hypot(a-u,b-v)<4.597))continue
    sites.push([u,ROAD+.011,v,angle,.856,0xbdb7ad])
    q.cloneAt(u,v,angle).floor(0,ROAD+.009,0,.534,.429,m.plain,0x161618)
    w.darkenStreet(u,v,.771,.776,.633)
   }
  }
 }
 scenery(w,'Grate',sites,{distance:26,cast:false,tag:'Ливневая канализация'})
}


function pedestrian(){
 const map=tile('neva/road/5.19',(c,W,H)=>{
  c.fillStyle='#c7e735';c.beginPath();c.roundRect(0,0,W,H,28);c.fill()
  c.fillStyle='#f5f5ef';c.beginPath();c.roundRect(73,73,W-146,H-146,19);c.fill()
  c.fillStyle='#135596';c.beginPath();c.roundRect(80,80,W-160,H-160,13);c.fill()
  c.lineJoin='round';c.lineCap='round';c.fillStyle=c.strokeStyle='#fafbf9';c.lineWidth=22
  c.beginPath();c.moveTo(256,116);c.lineTo(102,384);c.lineTo(410,384);c.closePath();c.stroke();c.fill()
  c.fillStyle=c.strokeStyle='#202630'
  for(let k=0;k<6;k++){
   let x=147+43*k
   c.beginPath();c.moveTo(x-12,378);c.lineTo(x+14,378);c.lineTo(x+23,363);c.lineTo(x-3,363);c.closePath();c.fill()
  }
  round(c,243,211,16,'#202630')
  c.lineWidth=19
  c.beginPath();c.moveTo(205,353);c.lineTo(244,298);c.lineTo(263,242);c.stroke()
  c.lineWidth=17;c.beginPath();c.moveTo(248,299);c.lineTo(268,336);c.lineTo(302,350);c.stroke()
  c.lineWidth=14;c.beginPath();c.moveTo(195,285);c.lineTo(227,268);c.lineTo(257,239);c.lineTo(289,266);c.lineTo(292,299);c.stroke()
 },512)
 map.anisotropy=8
 const material=mat(0xffffff,.476,.123,{map,alphaTest:.51,vertexColors:true,emissiveMap:map,emissive:0xffefe1,emissiveIntensity:.164})
 return material
}
function gap(a,b,x,z){
 const u=b[0]-a[0],v=b[1]-a[1]
 const t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v+.000001)))
 return Math.hypot(x-a[0]-t*u,z-a[1]-t*v)
}
export function freePavement(w,x,z,r){
 if(heightAt(x,z)!==WALK||inBuilding(x,z,r+.063))return false
 for(let line of sidewalks)for(let j=1;j<line.length;j++)if(gap(line[j-1],line[j],x,z)<r+.357)return false
 return !w.boxes.some(([a,b,c,d,e,f])=>b<WALK+2.531&&e>WALK+.047&&a<x+r&&d>x-r&&c<z+r&&f>z-r)
}
function signs(w,m,q){
 const sign=pedestrian()
 for(let [i,[cx,cz,width,n]] of crossings.entries()){
  const angle=n?0:PI/2
  const cross=q.cloneAt(cx,cz,angle)
  for(let s of [-1,1]){
   const a=s===1?angle:angle+PI
   const y=5.864
   let p
   for(let h of [.464,.72,1.231]){
    for(let k of [1.477,1.796,.937,2.387]){
     const [x,,z]=cross.point((width*.5+h)*s,0,s*k)
     if(!freePavement(w,x,z,.169))continue
     if(x>-7&&x<-3&&z>4.8&&z<12.131)continue
     p=q.cloneAt(x,z,a);break
    }
    if(p)break
   }
   if(!p)continue
   p.pole([0,WALK,0],[0,y+.282,0],.043,m.sheet,0x858b8e,8,.033,true)
   p.pole([0,WALK+.002,0],[0,WALK+.11,0],.101,m.fresh,0xaca499,8,.079,true)
   p.pole([0,WALK+.087,0],[0,3.787,0],.05,m.cast,iron,7,.048,true)
   p.pole([0,3.721,0],[0,3.793,0],.051,m.sheet,silver,7)
   p.pole([0,4.028,0],[0,4.098,0],.043,m.sheet,0xeeeeea,7)
   p.box(0,y,.048,.94,.94,.036,m.sheet,0xb8bbbd,62)
   for(let k of [-1,1]){
    p.box(0,y+k*.214,.013,.816,.047,.038,m.cast,iron)
    p.box(0,y+k*.214,-.021,.129,.046,.092,m.sheet,silver)
   }
   p.plane(0,y,.068,.948,.948,sign,0xffffff,coords())
   w.hit(p.x,(WALK+y)*.5,p.z,.074,y-WALK,.074)
   w.hit(p.x,y,p.z,n?.944:.113,.94,n?.113:.944)
   w.perch(p.point(-.407,y+.475,.062),p.point(.407,y+.475,.062),'Дорожный знак')
  }
 }
}
function posts(w,m){
 const sites=[]
 for(let [x0,z0,x1,z1,n] of [
  [-15.121,7.17,-15.121,11.14,4],[-14.937,17.481,-14.937,24.062,4],[-14.923,29.12,-14.923,41.72,8],
  [28.527,1.941,28.527,8.721,5],[28.535,15.269,28.535,25.661,7],[28.534,30.232,28.534,43.778,8],
  [-80.718,-16.849,-80.718,-2.322,7],[59.11,14.823,59.11,25.893,7],[59.067,38.192,59.067,45.79,5],
  [-19.737,-31.001,-36.91,-31.001,9],[-75.739,54.729,-93.954,54.729,8]
 ]){
  for(let j=0;j<n;j++){
   let t=j/(n-1),x=x0+(x1-x0)*t,z=z0+(z1-z0)*t
   if(!freePavement(w,x,z,.178))continue
   sites.push([x,WALK,z,0,.956,0x999494]);w.hit(x,WALK+.263,z,.29,.526,.289)
  }
 }
 scenery(w,'Bollard',sites,{distance:48,tag:'Чугунные столбики'})
}
export function roadworks(w,m){
 const q=new Panorama()
 gratings(w,m,q)
 signs(w,m,q)
 posts(w,m)
 q.flush(w.scene,{name:'Уличные люки и знаки'})
}
