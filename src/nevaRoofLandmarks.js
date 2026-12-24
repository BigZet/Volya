// The three roofs are recognisable even without quest markers. The metal
// framework is solid where birds actually perch. Tables, maintenance steps
// and the glazing are scaled to the human city.
import * as T from 'three'
import {PI,TAU,mat,flat,box,cyl,ring,group,pack} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {centred,scuff,mounted} from './nevaSigns'
import {roofRails} from './nevaRoofGear'

const graphite=0x344144,tin=0x81928e,bronze=0xb98959
function hatchRail(w,m,q,kit,x,y,z,a=0){
 const p=q.cloneAt(x,z,a)
 kit.asset('Hatch',x,y,z,a,1,0xc9c8b4)
 for(let s of [-1,1]){
  const side=s*.698
  for(let k of [-1,1]){
   p.pole([side,y+.017,k*.573],[side,y+1.141,k*.573],.022,m.cast,graphite,7)
   p.box(side,y+.079,k*.573,.117,.158,.121,m.cast,tin)
  }
  for(let h of [.712,1.141]){
   p.pole([side,y+h,-.573],[side,y+h,.573],.026,m.cast,h>.8?0xba6331:graphite,8)
   if(h>.8)w.perch(p.point(side,y+h+.027,-.491),p.point(side,y+h+.027,.491),'Ограждение люка')
  }
 }
}
function postLetters(){
 const map=tile('neva/post/letters',(c,W,H)=>{
  c.clearRect(0,0,W,H)
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 251px Arial'
  const t='ПОЧТАМТ'
  for(let i=0;i<t.length;i++){
   const x=(i+.5)*W/t.length,y=H*.519
   c.lineJoin='round';c.strokeStyle='#542c27';c.lineWidth=13
   c.strokeText(t[i],x,y,W/t.length*.896)
   c.fillStyle='#ad4535';c.fillText(t[i],x,y,W/t.length*.896)
   c.lineWidth=2.7;c.strokeStyle='#ffcf92'
   c.strokeText(t[i],x,y,W/t.length*.81)
  }
 },2048,289)
 const letters=mat(0xffffff,.501,.181,{map,alphaTest:.518,vertexColors:true,emissiveMap:map,emissive:0xff9d59,emissiveIntensity:.167,side:T.DoubleSide})
 letters.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', 'if(!gl_FrontFacing)outgoingLight=vec3(.039,.044,.046);\n#include <opaque_fragment>')
 }
 return letters
}
function sorting(w,m,q,kit){
 const x=-25.627,y=16,z=3.876
 const p=q.cloneAt(x,z)
 const base=17.883,width=10.341
 const letters=postLetters()
 p.plane(0,base+.537,.022,width,1.457,letters,0xffffff,coords())
 for(let k=0;k<2;k++)p.box(0,base+.133+k*.744,-.079,width-.487,.044,.062,m.cast,graphite)
 for(let k=-3;k<=3;k++){
  const u=k*1.463
  p.box(u,y+.106,-.611,.258,.212,1.507,m.fresh,0xa39283)
  p.box(u,y+1.586,-.127,.052,2.784,.061,m.cast,graphite)
  p.pole([u,y+.211,-1.172],[u,y+2.749,-.117],.033,m.cast,graphite,5)
  p.box(u,y+.233,-1.196,.117,.116,.162,m.cast,graphite)
  p.box(u,y+.233,-.128,.117,.116,.162,m.cast,graphite)
 }
 w.hit(x,base+.551,z,width-.389,1.013,.081)
 w.perch(p.point(-4.819,base+.904,-.098),p.point(4.819,base+.904,-.098),'Вывеска почтамта')
 kit.shadow(x,y,z-.587,11.379,2.033)
 kit.shadow(x,y,-3.68,16.984,19.411)
 kit.shadow(x,y,-3.68,13.319,18.628)
 hatchRail(w,m,q,kit,-31.943,16,-7.329)
 kit.asset('Vent',-31.879,y,-3.311,PI*.5,1.249,0xb3b7b9)
 kit.asset('Satellite',-31.917,y,-.471,.537,.926)
 kit.asset('Exhaust',-20.269,y,-10.983,.217,.971)
 kit.asset('Exhaust',-22.266,y,-10.983,-.15,.971)
 kit.asset('Tubes',-17.581,y,-10.789,0,1.013)
 for(let s of [-1,1])q.box(-17.581+s*1.387,y+.25,-10.623,.242,.516,.487,m.stone,0x878076)
 roofRails(w,m,q,-33.56,y,-3.178,PI*.5,14.797)
 roofRails(w,m,q,-24.013,y,-12.116,0,18.252)
}
function veranda(w,m,q,kit){
 const y=20
 for(let i=0;i<4;i++){
  const x=10.168+i*2.181
  kit.asset('Condenser',x,y,-29.671,0,[.713,.911,1.041],0xc8cece)
  q.pole([x+.658,y+.193,-29.623],[x+.658,y+.197,-28.733],.054,m.cast,graphite,7)
 }
 q.pole([9.243,y+.194,-28.829],[17.759,y+.194,-28.829],.138,m.sheet,tin,12)
 for(let i=0;i<6;i++){
  const x=9.302+i*1.678
  q.pole([x,y+.194,-28.829],[x+.077,y+.194,-28.829],.147,m.sheet,graphite,8)
  q.box(x,y+.057,-28.829,.272,.114,.467,m.fresh,0xb0a894)
 }
 w.hit(13.54,y+.171,-28.829,8.621,.341,.298)
 kit.shadow(13.54,y,-28.829,11.671,1.354)
 kit.asset('Lift',23.42,y,-29.361,0,.967,0xf4ecd1)
 kit.asset('Satellite',19.478,y,-30.173,.728,.863,0xe7d6bc)
 kit.asset('Vent',25.142,y,-24.851,PI*.5,.872)
 kit.shadow(22.294,y,-18.512,8.214,8.214)
 const z=-17.893,x=13.218,surface=y+.083
 // Planked terrace, a slight step above roof level for better drainage.
 q.box(x,y+.041,z,8.517,.082,6.797,m.wood,0xb59274)
 w.hit(x,y+.041,z,8.517,.082,6.797)
 for(let i=0;i<=12;i++){
  const u=x-4.24+i*.7067
  q.box(u,surface,z,.005,.001,6.791,m.cast,0x453d31)
 }
 roofRails(w,m,q,x,surface,-14.528,0,8.361)
 roofRails(w,m,q,8.996,surface,z,PI*.5,6.687)
 const tea=w.chunk()
 for(let [X,Z,a] of [[11.197,-16.348,.251],[14.914,-16.671,.731],[11.592,-19.67,-.506],[15.312,-19.861,-.273]]){
  const p=q.cloneAt(X,Z,a)
  kit.asset('Marble',X,surface,Z,a,1,0xf4e8d4)
  for(let s of [-1,1]){
   const [x,,z]=p.point(.702*s,0,-.06*s)
   kit.asset('CafeChair',x,surface,z,a-PI*.51*s,1,0xe8c69b)
  }
  const tray=group(tea,X,surface+.753,Z)
  tray.rotation.y=a
  for(let s of [-1,1]){
   const china=m.porcelain
   const u=.119*s,v=.033*s
   cyl(tray,u,.008,v,.091,.014,china,16,.102)
   cyl(tray,u,.062,v,.034,.096,china,17,.049)
   cyl(tray,u,.111,v,.043,.003,m.nut,17)
   ring(tray,u+s*.05,.066,v,.023,.006,china,12)
  }
 }
 pack(tea)
 for(let [i,X] of [11.108,14.989].entries()){
  const Z=-17.998
  kit.asset('Sunshade',X,surface,Z,i*.743,1.261,0xf4e6d8)
  q.pole([X,surface,Z],[X,surface+.116,Z],.219,m.cast,graphite,12,.161,true)
  kit.shadow(X,surface,Z,1.194,.681)
  w.perch([X-.121,surface+2.727,Z],[X+.121,surface+2.727,Z],'Зонтик')
 }
 for(let [X,Z,a] of [[17.221,-16.849,PI*.5],[17.221,-20.166,PI*.5],[10.718,-21.154,PI]]){
  kit.asset('Alley',X,surface,Z,a,.761)
 }
 kit.asset('Concrete',19.926,y,-23.554,0,.722,0xc2b9ae)
 kit.asset('Aspidistra',19.394,y+.367,-23.541,.192,1.612,0xffffff,false,false)
 kit.asset('Aspidistra',20.217,y+.321,-23.541,.879,1.789,0xffffff,false,false)
}


function starTable(w,m,q,kit,x,y,z){
 const map=tile('neva/obs/skymap',(c,W,H)=>{
  c.fillStyle='#122635';c.fillRect(0,0,W,H)
  c.translate(W/2,H/2);c.lineWidth=1.6;c.strokeStyle='#59748a'
  for(let i=1;i<=8;i++){c.beginPath();c.arc(0,0,54*i,0,TAU);c.stroke()}
  c.textAlign='center';c.textBaseline='middle';c.font='bold 19px Arial';c.fillStyle='#f6e6bd'
  for(let j=0;j<24;j++){
   c.rotate(TAU/24)
   c.beginPath();c.moveTo(0,0);c.lineTo(0,-432);c.stroke()
   c.fillText((j+1)+'ч',0,-452)
   for(let i=0;i<6;i++){
    let a=TAU*i/144
    c.beginPath();c.moveTo(424*Math.sin(a),-424*Math.cos(a));c.lineTo(437*Math.sin(a),-437*Math.cos(a));c.stroke()
   }
  }
  for(let i=0;i<401;i++){
   let a=i*3.716,r=417*Math.sqrt((Math.sin(i*159.911)*12003.2181%1+1)%1)
   c.fillStyle=i%5?'#b7ceee':'#f5ffed'
   c.beginPath();c.arc(Math.sin(a)*r,Math.cos(a)*r,i%11?1.5:3.43,0,TAU);c.fill()
  }
  for(let [name,X,Y,pts] of [
   ['Большая Медведица',63,-102,[[9,-179],[105,-178],[192,-196],[195,-291],[341,-243],[272,-138],[193,-195]]],
   ['Кассиопея',-278,188,[[-348,67],[-309,122],[-234,81],[-226,157],[-177,101]]],
   ['Малая Медведица',106,71,[[0,0],[33,-26],[108,-23],[136,29],[209,20],[186,-49],[113,-21]]]
  ]){
   c.lineWidth=4;c.strokeStyle='#d1b577';c.fillStyle='#f9dfb1'
   c.beginPath();for(let [u,v] of pts)c.lineTo(u,v);c.stroke()
   for(let [u,v] of pts){c.beginPath();c.arc(u,v,6,0,TAU);c.fill()}
   c.fillText(name,X,Y)
  }
 },1024)
 const material=mat(0xf6efd9,.518,.131,{map,vertexColors:true})
 const top=y+.993
 q.pole([x,y,z],[x,y+.131,z],.446,m.fresh,0xc3b69d,18,.373,true)
 q.pole([x,y+.1,z],[x,y+.862,z],.169,m.cast,graphite,13,.093)
 q.pole([x,y+.832,z],[x,y+.991,z],.611,m.cast,bronze,39,.619,true)
 const t=(a,r)=>[x+Math.cos(a)*r,top,z+Math.sin(a)*r]
 const uv=a=>[.5+Math.cos(a)*.471,.5-Math.sin(a)*.471]
 for(let i=0;i<48;i++){
  const a=i*TAU/48,b=(i+1)*TAU/48
  q.quad(material,0xffffff,[x,top,z],t(b,.593),t(a,.593),null,[.5,.5,...uv(b),...uv(a)])
 }
 w.hit(x,y+.499,z,1.031,.998,1.033)
 w.perch([x-.456,top,z],[x+.456,top,z],'Звёздная карта')
 kit.shadow(x,y,z,2.782,2.691)
}
function gallery(w,m,q,kit){
 const x=-13.671,z=-53.368,y=25
 const frame=q.cloneAt(x,z)
 const floor=y+1.649
 kit.shadow(x,y,z,13.035,12.716)
 kit.shadow(x,y,z,10.111,10.112)
 const n=40,inside=3.557,outer=4.291,step=TAU/n
 function pt(i,r,h){return [r*Math.sin(i*step),h,r*Math.cos(i*step)]}
 const point=(i,r,h)=>frame.point(...pt(i,r,h))
 for(let i=0;i<n;i++){
  const a=point(i,outer,floor),b=point(i+1,outer,floor),c=point(i+1,inside,floor),d=point(i,inside,floor)
  q.quad(m.sheet,0x869790,a,b,c,d)
  q.quad(m.cast,graphite,point(i,outer,floor-.119),point(i+1,outer,floor-.119),b,a)
  q.quad(m.cast,graphite,point(i,inside,floor-.108),point(i+1,inside,floor-.108),point(i+1,outer,floor-.108),point(i,outer,floor-.108))
  const [X,,Z]=point(i+.5,3.909,floor)
  w.hit(X,floor-.07,Z,.622,.135,.619)
  if(i%2===0){
   frame.pole(pt(i,3.581,y+.797),pt(i,4.216,floor-.097),.032,m.cast,graphite,6)
   frame.pole(pt(i,4.229,floor-.148),pt(i,4.229,floor+.854),.026,m.cast,graphite,7)
   frame.pole(pt(i,4.229,floor+.717),pt(i,4.229,floor+.887),.041,m.cast,bronze,6)
  }
  if(i===4||i===5)continue
  for(let h of [.246,.493,.866])frame.pole(pt(i,4.229,floor+h),pt(i+1,4.229,floor+h),h>.7?.029:.016,m.cast,h>.7?bronze:graphite,7)
  if(i%2===0)w.perch(point(i,4.229,floor+.895),point(i+2,4.229,floor+.895),'Кольцевая галерея')
 }
 for(let j=0;j<11;j++)w.hit(-10.311,25.172+j*.14,-49.226-j*.197,1.061,.151,.231)
 for(let s of [-1,1]){
  let xx=-10.311+s*.513
  for(let j=0;j<4;j++){
   let Y=25.231+j*.459,Z=-49.187-j*.693
   q.pole([xx,Y,Z],[xx,Y+.836,Z],.026,m.cast,graphite,7)
  }
  q.pole([xx,26.064,-49.163],[xx,27.506,-51.327],.035,m.cast,bronze,7)
 }
 roofRails(w,m,q,-8.164,y,-41.379,0,20.288)
 roofRails(w,m,q,2.133,y,-49.977,PI*.5,16.773)
 kit.asset('Condenser',-.336,y,-56.829,0,.719,0xb7c7cf)
 kit.asset('Satellite',-5.437,y,-56.423,-.541,1.644,0xbdc7cd)
 kit.asset('Satellite',-2.473,y,-56.861,-.911,1.284,0xbdc7cd)
 hatchRail(w,m,q,kit,-.532,y,-52.631)
 starTable(w,m,q,kit,-12.118,y,-44.242)
 kit.asset('Bench',-15.238,y,-42.593,PI,.98,0xd3ba9c)
 kit.asset('Bench',-2.673,y,-42.592,PI,.98,0xd3ba9c)
 kit.asset('GreatPot',-.873,y,-42.562,.43,1.312)
 kit.asset('GreatPot',-17.118,y,-42.461,.73,1.713)
}
function lowerRoof(w,m,q,kit){
 const y=11.74
 kit.asset('Vent',-2.973,y,16.33,PI*.5,.811,0xe6cbb7)
 kit.asset('Hatch',2.993,y,16.873)
 kit.asset('Satellite',6.671,y,25.911,-1.197,1.231)
 kit.asset('Lift',10.30,y,24.616,-PI*.5,.891,0xdcc9ae)
 kit.asset('Tubes',9.997,y,21.993,.129,1.337)
 for(let s of [-1,1])q.box(9.997+s*1.701,y+.291,22.21-.223*s,.189,.582,.431,m.stone,0xbcb2a3)
 kit.asset('Concrete',6.129,y,16.884,PI*.5,.923,0x9e9b89)
 kit.asset('Tomato',6.191,y+.592,16.842,PI*.741,.918,0xffffff,false,false)
 kit.asset('Tomato',6.193,y+.592,16.286,.942,.811,0xffffff,false,false)
 kit.asset('Sprout',8.083,y,16.99,.341,.878,0xf5f2ce)
 kit.asset('Sprout',10.067,y,16.267,.341,.877,0xffedd0)
 roofRails(w,m,q,7.716,y,14.722,0,8.519)
 kit.shadow(-.07,y,23.386,13.15,13.028)
}
export function roofLandmarks(w,m,kit){
 const q=new Panorama()
 sorting(w,m,q,kit)
 veranda(w,m,q,kit)
 gallery(w,m,q,kit)
 lowerRoof(w,m,q,kit)
 q.flush(w.scene,{name:'Петербургские крыши'})
}
