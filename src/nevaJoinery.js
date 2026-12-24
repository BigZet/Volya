import * as T from 'three'
import {C,PI,TAU,mat,rng} from './geo'
import {tile} from './details'
import {instances} from './canopy'
import {Panorama,coords} from './nevaMesh'
import {scenery} from './worldProps'
import {centred,scuff} from './nevaSigns'
import {WALK} from './nevaPlan'

// The sash and door textures stay readable from a roof. At eye level the
// matching rails, latches, handles and moulding have their own depth.
const cool=0x665c50,brass=0xb28d4f,iron=0x313839
function panel(row,flavour,m){
 const q=new Panorama()
 const pigment=[0xd0b78b,0xe4dfd2,0x7a6c5c,0x445953][row]
 const timber=m.trim
 const tan=C(pigment).multiplyScalar(.593)
 function rail(x,y,a,b,depth=.034,lip=.004){
  const u=(x+a*.5)/256-.5,v=.5-(y+b*.5)/512
  const w=a/256,h=b/512
  q.box(u,v,depth*.5,w,h,depth,timber,tan,31)
  q.box(u,v,depth+lip*.5,w-.006,h-.004,lip,timber,pigment,31)
 }
 rail(2,3,249,17,.038)
 rail(2,488,250,16,.046)
 rail(2,7,16,477)
 rail(237,7,17,477)
 if(row===3||row===0&&flavour===4){
  rail(84,15,9,476,.031);rail(164,15,9,476,.031)
  for(let j=1;j<5;j++)rail(17,j*95,225,8,.029)
 }else{
  rail(116,16,19,474,.049)
  rail(18,row===1?134:157,222,14,.046)
  if(flavour===1)rail(130,254,110,11,.036)
  if(row===0&&flavour!==7)rail(16,328,222,8,.038)
  q.box(-.043,.016,.049,.021,.044,.027,m.cast,brass,31)
  q.box(-.041,.017,.079,.015,.028,.042,m.cast,0xb4a78b,31)
  q.box(-.041,-.002,.105,.022,.044,.017,m.cast,0xc6bca7,31)
 }
 for(let s of [-1,1]){
  for(let y of [-.318,.164]){
   q.box(s*.418,y,.044,.011,.031,.017,m.cast,cool,31)
  }
 }
 return q.flush(new T.Group(),{cast:false,name:'Оконный переплёт'})
}
function keypad(){
 const map=tile('neva/intercom',(c,W,H)=>{
  c.fillStyle='#bab6a8';c.fillRect(0,0,W,H)
  const next=rng(6722)
  for(let j=0;j<250;j++){
   c.fillStyle='rgba(31,24,10,'+next()*.116+')'
   c.fillRect(0,next()*H,512,next()*3)
  }
  c.fillStyle='#3c423d';c.fillRect(47,41,418,122)
  for(let y=55;y<161;y+=18)for(let x=59;x<463;x+=22){
   c.beginPath();c.arc(x+(y%2)*5,y,6,0,TAU);c.fillStyle='#151918';c.fill()
  }
  c.fillStyle='#172827';c.fillRect(76,205,360,109)
  centred(c,'17',W*.5,261,164,59,'#db4f3b','Consolas')
  centred(c,'НАБЕРИТЕ КВАРТИРУ',256,366,398,23,'#302a26','Arial','bold',true)
  for(let i=0;i<12;i++){
   let u=122+i%3*134,v=449+91*Math.floor(i/3)
   c.fillStyle='#37392f';c.fillRect(u-58,v-34,116,72)
   c.fillStyle='#8e8b7b';c.fillRect(u-54,v-34,108,62)
   centred(c,['1','2','3','4','5','6','7','8','9','С','0','В'][i],u,v-2,77,38,'#171a18','Arial')
  }
  c.beginPath();c.arc(256,886,76,0,TAU);c.fillStyle='#504e43';c.fill()
  c.beginPath();c.arc(256,886,49,0,TAU);c.fillStyle='#252b26';c.fill()
  scuff(c,W,H,127,.271)
 },512,1024)
 const m=mat(0xf5eacc,.491,.437,{map,vertexColors:true})
 return m
}
function doorway(id,m,intercom){
 const q=new Panorama()
 const timber=[0x6c392a,0x24494c,0x4e6252,0x49413c][id]
 const edge=C(timber).multiplyScalar(.557),rim=C(timber).multiplyScalar(1.221)
 // Physical width 1.968 m, scaled vertically together with its frame.
 for(let s of [-1,1]){
  const u=s*.442
  q.box(s*.924,1.466,.028,.087,2.932,.044,m.trim,timber,31)
  q.box(s*.031,1.449,.026,.042,2.886,.047,m.trim,rim,31)
  for(let [y,h] of [[.297,.215],[.912,.776],[2.132,1.298]]){
   const span=.652
   for(let a of [-1,1]){
    q.box(u+a*span*.5,y,.021,.036,h+.037,.043,m.trim,a>0?edge:rim,31)
    q.box(u,y+a*h*.5,.021,span,.038,.043,m.trim,a>0?rim:edge,31)
    q.box(u+a*(span*.5-.028),y,.037,.012,h-.043,.034,m.trim,rim,31)
   }
  }
  for(let y of [.457,1.413,2.561])q.pole([s*.856,y-.059,.023],[s*.856,y+.059,.023],.016,m.cast,brass,6,.016,true)
  q.box(s*.098,1.184,.039,.079,.409,.042,m.cast,brass,31)
  const a=s*.098
  for(let y of [1.049,1.333]){
   q.pole([a,y,.047],[a,y,.158],.022,m.cast,brass,7,.019)
  }
  q.pole([a,1.033,.152],[a,1.351,.152],.021,m.cast,0xd2a95e,10,.021,true)
  q.box(a,.934,.026,.052,.075,.037,m.cast,brass,31)
  q.pole([a,.934,.047],[a,.934,.056],.014,m.cast,0x262626,8,.014,true)
  q.box(u,.182,.031,.713,.069,.047,m.cast,0x916e44,31)
 }
 q.box(0,.069,.087,1.913,.078,.186,m.stone,0x87837b,15)
 q.box(0,2.914,.036,1.916,.074,.064,m.trim,edge,31)
 q.box(-.422,1.342,.029,.416,.088,.037,m.cast,brass,31)
 q.box(-.422,1.34,.056,.364,.021,.014,m.cast,0x282726,31)
 q.box(1.269,1.413,.271,.202,.367,.089,m.cast,0x423e38,31)
 q.plane(1.269,1.413,.319,.186,.349,intercom,0xffffff,coords())
 return q.flush(new T.Group(),{cast:false,name:'Парадная'})
}
function porch(m){
 const q=new Panorama()
 const l=1.244
 q.box(0,0,.526,l*2,.052,1.06,m.sheet,0x486261,63)
 q.box(0,-.042,1.027,l*2+.049,.091,.118,m.cast,0x344443,63)
 q.box(0,-.067,1.083,l*2+.101,.037,.041,m.cast,0x7c835a,31)
 for(let i=-6;i<=6;i++)q.box(i*.195,.028,.51,.019,.022,1.063,m.cast,0x5d7164)
 for(let x of [-1.127,1.127]){
  q.box(x,-.317,.028,.087,.631,.081,m.cast,iron)
  q.box(x,-.066,.526,.048,.087,1.048,m.cast,iron)
  q.pole([x,-.583,.051],[x,-.081,.976],.021,m.cast,iron,5)
  for(let n=0;n<2;n++){
   const r=n?.049:.14,d=n?.741:.229,y=n?-.162:-.208
   for(let i=0;i<13;i++){
    const p=t=>[x,y+r*Math.sin(t*TAU/13),d+r*Math.cos(t*TAU/13)]
    q.pole(p(i),p(i+1),n?.009:.013,m.cast,iron,4)
   }
  }
 }
 return q.flush(new T.Group(),{cast:true,name:'Навес парадной'})
}
export function joinery(w,m){
 const cases={},doors={},hoods=[],sillPots=[],atRail=[],greenery=[]
 const next=rng(7564)
 const plain=q=>Math.atan2(-q.dz,q.dx)
 w.detailOpening=(q,h,x,sill,top,width,recess,id,door,balcony,first,free,side,level,bay)=>{
  const [u,y,v]=q.point(x,sill,-recess),height=top-sill
  const ry=plain(q)
  if(door){
   const slot=h.theme%4
   ;(doors[slot]??=[]).push({x:u,y,z:v,ry,sx:width/1.968,sy:height/2.972,sz:1})
   if(h.s.red||!free||height<2.69||['post','hotel','grocer','bookshop','bakery','club','tailor','pier'].includes(h.kind))return
   const [a,b,d]=q.point(x,top-.356,.036)
   if((h.theme+side)%3===0){
    hoods.push({x:a,y:b,z:d,ry})
    const [u,,v]=q.point(x,b,.546)
    w.hit(u,b-.009,v,side%2?1.062:2.498,.121,side%2?2.498:1.062)
    w.perch(q.point(x-1.192,b+.053,.971),q.point(x+1.192,b+.053,.971),'Козырёк парадной')
   }
   return
  }
  const row=h.s.row
  let flavour=row===3?0:row===0&&id===4?4:row===0&&id===7?7:id%3===1?1:0
  const slot=row*10+flavour
  ;(cases[slot]??=[]).push({x:u,y:y+height*.5,z:v,ry,sx:width,sy:height,sz:1})
  if(h.s.red||!free)return
  const samples=[0xf7f0dd,0xffffff,0xf3ded1,0xe9eacf]
  const tint=samples[(h.theme+bay+side)%4]
  if(balcony){
   if(next()>.457)return
   let pad=(width+.919)*.5-.374
   for(let s of [-1,1]){
    const [a,b,c]=q.point(x+pad*s,sill-.046,.472)
    const size=.964+next()*.334
    atRail.push([a,b,c,ry+next(),size,tint])
   }
  }else if((first||level<3)&&next()<.155){
   const foot=(next()-.5)*width*.446
   const [a,b,c]=q.point(x+foot,sill+.011,.087)
   sillPots.push([a,b,c,ry+.086,.672,tint])
   if(next()<.481){
    const [u,v0,w0]=q.point(x+foot-Math.sign(foot)*.316,sill+.012,.064)
    sillPots.push([u,v0,w0,ry-.189,.563,tint])
   }
  }
 }
 w.finishJoinery=()=>{
  for(let [code,sites] of Object.entries(cases)){
   const model=panel(Math.floor(code/10),code%10,m)
   instances(w,model,sites,{castShadow:false,colors:false,distance:22})
  }
  const keypadMaterial=keypad()
  for(let [code,sites] of Object.entries(doors)){
   const model=doorway(+code,m,keypadMaterial)
   instances(w,model,sites,{castShadow:false,colors:false,distance:29})
  }
  instances(w,porch(m),hoods,{distance:62})
  scenery(w,'Geranium',sillPots.concat(atRail),{distance:37,wind:.007,tag:'Герань за окном'})
  delete w.detailOpening
  delete w.finishJoinery
 }
}
