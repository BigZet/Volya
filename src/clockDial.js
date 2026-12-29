import * as T from 'three'
import {PI,TAU,V,mesh,group,mat,oval,cyl,pipe,box,rod,ring,pack,plane,lathe,C,glow,ao,canvasTex,tex} from './geo'
import {gilded} from './museumDecor'
import {goal,handsNames,dials,stones} from './clockRules'
import {cog} from './automata'
const {cos,sin,abs,pow,min,max,round}=Math
function dialMap(){
 return tex('museum/starChart',()=>canvasTex(2048,2048,(c,w,h)=>{
  c.translate(w*.5,h*.5)
  let seed=127
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function radial(a,b){
   const grad=c.createLinearGradient(-502,-824,644,916)
   for(let [t,col]of [[0,a],[.226,b],[.268,'#fff2bf'],[.411,a],[.619,b],[.851,'#ffecb3'],[1,a]])grad.addColorStop(t,col)
   return grad
  }
  function roundel(r,bg,fg,line=1){
   c.beginPath();c.arc(0,0,r,0,TAU)
   if(bg){c.fillStyle=bg;c.fill()}
   if(fg){c.lineWidth=line;c.strokeStyle=fg;c.stroke()}
  }
  const gold=radial('#b56d32','#f3c874')
  const night=c.createRadialGradient(-100,-34,29,100,184,1003)
  for(const [t,col]of [[0,'#1a5856'],[.39,'#154749'],[.68,'#092433'],[1,'#0a1a1e']])night.addColorStop(t,col)
  roundel(1025,'#261e20')
  roundel(999,'#103a3e',gold,11)
  roundel(936,'#081622',gold,8)
  roundel(764,'#142d33',gold,13)
  roundel(752,null,gold,2)
  roundel(682,night,gold,5)
  for(let i=0;i<3200;i++){
   const r=665*Math.sqrt(.01+rnd()),u=rnd()*TAU
   const x=r*cos(u),y=r*sin(u)
   c.globalAlpha=rnd()*.649+.26
   c.fillStyle=rnd()>.16?'#ffdb98':'#bde6e7'
   const sz=.44+2.6*rnd()**5
   c.fillRect(x,y,sz,sz)
   if(i<64){
    c.fillRect(x-sz*2,y,sz*5,sz)
    c.fillRect(x,y-sz*2,sz,sz*5)
   }
  }
  c.globalAlpha=1
  c.save()
  c.lineWidth=1.6
  c.strokeStyle='#ecc88685'
  for(let i=0;i<72;i++){
   c.beginPath()
   c.ellipse(0,-317,174,320,0,0,TAU)
   c.stroke();c.rotate(PI/36)
  }
  c.restore()
  roundel(463,'#082337b4',gold,3)
  roundel(436,null,gold,5)
  roundel(422,null,gold,1)
  roundel(397,'#1b47546f')
  roundel(203,'#0a2335',gold,2)
  c.save()
  for(let j=0;j<24;j++){
   c.beginPath();c.moveTo(0,-143);c.quadraticCurveTo(-74,-247,0,j%2?-329:-414);c.lineTo(0,-143)
   c.fillStyle=gold;c.fill()
   c.beginPath();c.moveTo(0,-143);c.quadraticCurveTo(74,-247,0,j%2?-329:-414);c.lineTo(0,-143)
   c.fillStyle='#ab6927';c.fill()
   c.rotate(PI/12)
  }
  c.restore()
  for(let i=0;i<12;i++){
   c.save();c.rotate(TAU*i/12)
   for(let j=0;j<20;j++){
    c.fillStyle=gold
    c.fillRect(-2.2,-749,4.4,j%4?19:48)
    c.fillRect(-2.2,-990,4.4,j%5?7:13)
    c.rotate(PI/120)
   }
   c.restore()
   const u=PI*i/6
   c.save()
   c.rotate(u)
   c.beginPath()
   c.moveTo(0,-693);c.lineTo(15,-648);c.lineTo(0,-624);c.lineTo(-15,-648);c.closePath()
   const j=goal.indexOf(i)
   c.fillStyle=j>=0?['#ff6661','#77fafd','#ffd66a'][j]:gold;c.fill()
   c.translate(0,-849)
   c.rotate(-u)
   c.textAlign='center'
   c.textBaseline='middle'
   c.font='bold 119px Georgia, Times New Roman, serif'
   c.fillStyle='#512608';c.fillText(dials[i],0,6)
   c.fillStyle=j>=0?['#ff7b78','#94f9ff','#ffdb71'][j]:'#ffdf9b'
   c.fillText(dials[i],0,0)
   c.restore()
  }
  for(let i=0;i<27000;i++){
   c.fillStyle=i%2?'#ffdaa61c':'#2916073d'
   c.fillRect(rnd()*2038-1019,rnd()*2038-1019,1+2*rnd(),1.66)
  }
 }))
}
function star(g,x,y,z,r,m,p=8){
 const shape=new T.Shape()
 for(let n=0;n<2*p;n++){
  const t=PI*n/p,len=r*(n%2?.485:1)
  shape[n?'lineTo':'moveTo'](len*sin(t),len*cos(t))
 }
 shape.closePath()
 const geo=new T.ExtrudeGeometry(shape,{depth:r*.17,bevelEnabled:true,bevelThickness:r*.041,bevelSize:r*.036,bevelSegments:1})
 return mesh(g,geo,m,x,y,z)
}
function pointer(o,m,i,dye){
 const s=group(o,0,0,.528+i*.153),a=2.86-i*.261
 const u=group(s)
 // The three hands carry different counterweights and different finials.
 box(u,0,a*.394,0,.148-i*.016,a*1.168,.092,m.gilt,.029,1)
 box(u,0,a*.464,.052,.082-i*.01,a*.946,.028,dye,.014,1)
 ring(u,0,-.619,0,.189,.044,m.gilt,19)
 oval(u,0,-.619,0,.112,.112,.071,dye,10)
 for(let sign of [-1,1]){
  rod(u,[0,a+.181,.024],[.165*sign,a-.232,.024],.028,m.gilt,8,.074)
  rod(u,[0,a-.522,.024],[.165*sign,a-.232,.024],.019,dye,8,.038)
 }
 if(i===0){
  star(u,0,a-.376,.034,.337,m.gilt,10)
  oval(u,0,a-.376,.097,.192,.192,.096,dye,20)
 }else if(i===1){
  const k=group(u,0,a-.338,.034)
  oval(k,0,0,0,.298,.298,.107,m.gilt,20)
  oval(k,0,0,.065,.247,.247,.082,dye)
  oval(k,.082,.046,.128,.207,.207,.047,m.blue)
 }else{
  star(u,0,a-.296,.051,.365,m.brass,5)
  star(u,0,a-.296,.085,.261,dye,5)
 }
 pack(u);gilded(u)
 return s
}
export function zodiac(m){
 return stones.map(t=>mat(t,.226,.459,{emissive:t,emissiveIntensity:.88}))
}
export function astrolabe(o,set,m,tints){
 const image=dialMap()
 const ground=mat(0xfff2d4,.347,.204,{map:image,emissiveMap:image,emissive:0xffe6c6,emissiveIntensity:.473})
 cyl(set,0,0,-.307,4.12,1.129,m.teal,96).rotation.x=PI/2
 mesh(set,new T.CircleGeometry(3.903,112),ground,0,0,.329)
 for(const [r,a,z]of [[4.39,.053,-.247],[4.162,.092,-.44],[4.09,.135,.021],[3.937,.137,.233],[3.742,.028,.343],[2.67,.031,.351],[1.68,.016,.371]]){
  ring(set,0,0,z,r,a,m.gilt,99)
 }
 for(let i=0;i<48;i++){
  const k=group(set);k.rotation.z=TAU*i/48
  oval(k,0,3.988,.243,.059,.128,.155,i%4?m.brass:m.warm,10)
  const red=i%4===0
  if(red){
   rod(k,[0,3.93,-.169],[0,4.563,-.169],.077,m.gilt,8,.037)
   star(k,0,4.47,-.174,.218,m.gilt,4)
  }
 }
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){
   const t=.43+j*.68
   const x=4.123*s*Math.sin(t),y=4.12*Math.cos(t)
   oval(set,x,y,-.619,1.243,1.222,.16,m.darkMetal,23)
   ring(set,x,y,-.452,1.172,.092,m.gilt,39)
   ring(set,x,y,-.45,.84,.042,m.brass,28)
  }
 }
 oval(set,0,0,.962,.394,.394,.234,m.gilt)
 ring(set,0,0,1.041,.336,.039,m.warm,30)
 const gem=mesh(set,new T.IcosahedronGeometry(.256,1),m.teal,0,0,1.132)
 gem.rotation.x=.417
 const moving=[]
 const wheel=(x,y,z,r,n,speed,mat,style)=>{
  const o2=cog(o,x,y,z,r,n,mat,.108,style)
  o2.rotation.z=n*.715
  moving.push({o:o2,speed})
  rod(set,[x,y,z-.343],[x,y,z+.204],r*.111,m.brass,11)
  oval(set,x,y,z+.209,r*.183,r*.182,.117,m.gilt,9)
 }
 for(let s of [-1,1])for(let i=0;i<4;i++){
  const t=.43+i*.68
  const x=4.123*s*sin(t),y=4.12*cos(t)
  wheel(x,y,-.377,1.071,27,s*(i%2?.358:-.358),i%2?m.gilt:m.brass,i%2)
  const x2=4.46*s*sin(t+.326),y2=4.46*cos(t+.326)
  if(i<3)wheel(x2,y2,-.261,.471,14,s*(i%2?-.69:.69),m.brass,1)
 }
 const pointers=tints.map((t,i)=>pointer(o,m,i,t))
 return (dt,values,awake,ready)=>{
  for(let {o,speed}of moving)o.rotation.z+=dt*speed*(ready?1:awake?.327:.05)
  for(let [i,hand]of pointers.entries()){
   const delta=-PI/6*values[i]-hand.rotation.z
   if(Number.isFinite(hand.userData.previous))hand.rotation.z+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*12.23))
   else hand.rotation.z=-PI/6*values[i]
   hand.userData.previous=values[i]
  }
 }
}
