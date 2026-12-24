import * as T from 'three'
import {ao,block,box,C,cyl,flat,glow,grid,group,label,mat,mesh,mix,oval,pack,PI,pipe,plane,ring,rng,rod,TAU,tint,textured,V} from './geo'
import {circ,cloth,disk,grain,metal,profile,tile} from './details'
import {botany,flowers,ficus,broadPlant} from './botany'
import {Panorama,coords} from './nevaMesh'
import {WALK} from './nevaPlan'
import {windowUV} from './nevaTextures'
import {centred,dialMap,enamel,mounted,scuff} from './nevaSigns'
import {manifest,wallStory} from './nevaArchive'
import {loftDetails,woodOfTheLoft} from './nevaLoft'
import {displayHat} from './nevaMillinery'
import {goods} from './nevaShelf'
import {blueFeather} from './bruno'

const parchment=0xf2ddb3,brass=0xc9a158,green=0x1f4a43,deep=0x113330
function wallpaper(){
 const map=tile('neva/damask',(c,W,H)=>{
  c.fillStyle='#f0e6c9';c.fillRect(0,0,W,H)
  c.lineWidth=2
  for(let i=-1;i<6;i++)for(let j=-1;j<5;j++){
   c.save();c.translate((i+.5*(j%2))*128,j*128)
   c.strokeStyle='#8a9f7472'
   c.beginPath();c.moveTo(-63,0);c.quadraticCurveTo(0,-16,0,-63);c.quadraticCurveTo(0,-16,63,0)
   c.quadraticCurveTo(0,16,0,63);c.quadraticCurveTo(0,16,-63,0);c.stroke()
   c.fillStyle='#76927933'
   for(let k=0;k<6;k++){
    c.rotate(PI/3)
    c.beginPath();c.ellipse(0,-12,7,12,0,0,TAU);c.fill()
   }
   c.restore()
  }
  scuff(c,W,H,81,.051)
 },512)
 const material=mat(0xffffff,.732,.062,{map,vertexColors:true});material.userData.metres=1.327
 return material
}
function room(w,p,m){
 const wood=textured('herringbone_parquet',0xffdec3,.517,.598)
 wood.vertexColors=true;wood.userData.metres=3.187
 wood.polygonOffset=true;wood.polygonOffsetFactor=-1;wood.polygonOffsetUnits=-2
 const wall=wallpaper()
 p.floor(5.5,3.206,19.827,11.06,10.43,wood)
 p.box(5.5,6.985,19.773,11.044,.306,10.551,m.masonry,0xf6e7d7)
 p.box(5.5,6.479,14.631,11.021,.847,.254,m.trim,parchment)
 for(let [x,z,rot,width] of [[0,19.81,PI/2,10.41],[11,19.81,-PI/2,10.41],[5.5,25,PI,11.011]]){
  const q=p.cloneAt(x,z,rot)
  q.box(0,5.016,-.091,width,3.677,.182,wall,0xebdbb5)
  q.box(0,3.641,.011,width,.881,.061,m.trim,green,31)
  q.box(0,3.29,.037,width,.169,.083,m.wood,0xb97f4a,31)
  q.box(0,4.067,.047,width,.077,.103,m.sheet,brass,31)
  q.box(0,6.656,.047,width,.217,.121,m.wood,0xd9aa75,31)
  q.box(0,6.772,.081,width,.094,.169,m.trim,parchment,31)
  let k=Math.floor(width/.627)
  for(let j=0;j<k;j++)q.box((j+.5)*width/k-width*.5,3.657,.046,.031,.704,.031,m.wood,0xad784d,31)
 }
 for(let x of [1,4,7,10])p.box(x,6.773,19.817,.133,.127,10.312,m.wood,0xd3a874)
 for(let z of [15.728,18.631,21.577,24.396])p.box(5.5,6.738,z,10.961,.18,.151,m.wood,0xd3ae7d)
 const counter=p.cloneAt(6,22,PI)
 counter.box(0,3.624,0,4.091,.841,.823,m.trim,green)
 counter.box(0,3.269,0,4.183,.131,.881,m.wood,0xdcb884)
 counter.box(0,3.986,0,4.173,.094,.866,m.wood,0xedc683)
 counter.box(0,4.077,0,4.2,.086,.91,m.wood,0xcd9e69)
 for(let j=-2;j<=2;j++){
  let x=j*.803
  counter.box(x,3.631,.419,.742,.492,.043,m.trim,deep,31)
  counter.box(x,3.631,.443,.681,.437,.019,m.trim,brass,31)
  counter.box(x,3.631,.459,.657,.413,.014,m.trim,green,31)
 }
 mounted(counter,m,'КАССА','',0,3.654,.502,.773,.237,'cream')
 mounted(p.cloneAt(6,24.902,PI),m,'ПТИЧЬЯ ЛАВКА','СНАСТИ    •    УГОЩЕНИЯ    •    ШЛЯПЫ',0,5.536,.237,2.959,.941,'dark',.151)
 w.hit(6,3.66,22,4.2,.92,.91)
 w.perch([4.799,4.12,21.626],[7.194,4.12,21.626],'Прилавок')
 const board=p.cloneAt(1.397,20.416,0)
 const mat=0x853a2e
 p.floor(6,3.214,15.633,2.368,1.446,m.paint,mat)
 for(let a of [-1,1]){
  p.floor(6+a*1.067,3.216,15.633,.027,1.231,m.paint,parchment)
  p.floor(6,3.216,15.633+a*.579,2.18,.027,m.paint,parchment)
 }
}
function counterDetails(w,g,m){
 const a=group(g,4.567,4.121,22.013);a.rotation.y=PI-.238
 const jade=m.jade
 box(a,0,.054,0,.594,.108,.512,jade,.024,1)
 box(a,0,.138,-.025,.529,.087,.394,m.iron,.019,1)
 box(a,0,.232,-.081,.509,.196,.276,jade,.042,2)
 box(a,0,.342,-.116,.518,.149,.181,m.antique,.036,2)
 box(a,0,.356,-.023,.412,.081,.019,m.ink,.008,1)
 let nums=label(a,'0 0 1 7',0,.352,-.012,.366,.069,'#102422','#f8e7c3','bold',192)
 nums.material.toneMapped=false
 for(let side of [-1,1]){
  disk(a,side*.229,.286,.082,.042,.037,m.brass,15)
  side===1&&pipe(a,[[.277,.17,-.006],[.331,.172,.006],[.331,.074,.131],[.39,.078,.134]],.019,m.brass,9,7)
 }
 const keys=group(a,0,.177,.119)
 keys.rotation.x=.499
 box(keys,0,0,0,.536,.06,.227,jade,.008,1)
 for(let i=-3;i<=3;i++)for(let j=0;j<3;j++){
  const x=i*.068,z=(j-1)*.065
  cyl(keys,x,.048,z,.019,.034,m.brass,7)
  cyl(keys,x,.068,z,.026,.01,j===1&&i===2?m.copper:m.porcelain,10)
 }
 box(a,0,.067,.26,.568,.079,.011,m.antique)
 box(a,0,.067,.277,.284,.033,.041,m.gun)
 w.hit(4.567,4.302,22.013,.607,.362,.491)
 const scales=group(g,7.575,4.12,22.079);scales.rotation.y=PI+.12
 box(scales,0,.056,0,.482,.113,.347,m.ink,.027,1)
 box(scales,0,.151,-.026,.302,.206,.189,m.jade,.043,1)
 disk(scales,0,.261,.043,.181,.119,m.jade,27)
 disk(scales,0,.263,.106,.149,.011,m.porcelain,26)
 ring(scales,0,.263,.115,.157,.009,m.brass,24)
 for(let j=-8;j<=8;j++){
  let p=group(scales,0,.263,.124)
  p.rotation.z=j*.196
  box(p,0,.129,0,.006,.026,.004,m.ink)
 }
 let needle=group(scales,0,.263,.131);needle.rotation.z=.532
 box(needle,0,.069,0,.009,.131,.007,0x9c2924)
 profile(scales,0,.382,0,[[.015,.004],[.051,.069],[.194,.077],[.241,.134],[.247,.157],[.236,.162],[.223,.144],[.189,.104],[.008,.084]],m.brass,23)
 w.hit(7.575,4.397,22.079,.438,.554,.388)
 for(let [x,z] of [[4.567,22.013],[7.575,22.079]])ao(g,x,4.121,z,.889,.667,.733)
 ao(g,6,3.207,22,6.289,2.226,.747)
}
function windows(w,p,g,m){
 const front=p.cloneAt(6,14.543,PI)
 mounted(front,m,'П Т И Ч Ь Я   Л А В К А','ОТКРЫТО ЕЖЕДНЕВНО',.436,6.584,.229,8.921,.839,'dark',.188)
 for(let [cx,width] of [[2.4,4.037],[9.086,3.064]]){
  const u=6-cx
  const glass=mat(0xb6ced4,.139,.26,{transparent:true,opacity:.231,depthWrite:false,side:T.DoubleSide})
  plane(g,cx,4.902,14.702,width,2.181,glass)
  for(let j of [-1,-.299,.299,1]){
   front.box(u+j*width*.5,4.923,-.148,.069,2.223,.111,m.trim,green)
  }
  front.box(u,5.682,-.148,width,.069,.111,m.trim,green)
  front.box(u,6.011,-.148,width+.044,.079,.117,m.trim,green)
  const awning=front.cloneAt(u,0)
  const parts=width>3.5?11:9
  const a=(width+.432)/parts
  for(let j=0;j<parts;j++){
   const x=(j-parts*.5)*a
   const c=j%2?parchment:0x844138
   awning.quad(m.trim,c,awning.point(x,5.686,.776),awning.point(x+a,5.686,.776),awning.point(x+a,6.149,.037),awning.point(x,6.149,.037))
   awning.quad(m.trim,c,awning.point(x+a,5.673,.776),awning.point(x,5.673,.776),awning.point(x,6.141,.037),awning.point(x+a,6.141,.037))
   awning.shape(x,x+a,6,[.764,.793],()=>5.697,u=>5.497-.091*Math.sin((u-x)/a*PI),m.trim,c)
  }
  const display=group(g,cx,3.822,15.202)
  box(display,0,-.2235,0,width,.447,.893,m.nut,.023,1)
  for(let j=-1;j<2;j++){
   const x=j*width*.299
   profile(display,x,0,0,[[0,0],[.143,0],[.166,.039],[.113,.067],[.033,.093],[.027,.311],[.069,.378],[.014,.424]],m.antique,15)
   displayHat(display,x,(cx>5?0:3)+j+1)
  }
  w.hit(cx,3.794,15.173,width,1.189,1.081)
 }
 mounted(front,m,'ОТКРЫТО','09:00 — 20:00',1.614,4.896,.173,.867,.436,'cream')
 front.box(0,5.996,.026,2.587,.108,.194,m.wood,0xc18b5b)
 for(let a of [-1,1]){
  front.box(1.226*a,4.573,.041,.087,2.737,.152,m.cast,brass)
  front.box(1.253*a,3.356,.074,.174,.337,.182,m.trim,green)
 }
 // Pocket door leaves are slid sideward, leaving the full width open.
 for(let sign of [-1,1]){
  front.box(sign*1.291,4.588,-.232,.119,2.791,.28,m.trim,green)
  front.box(sign*1.276,4.263,-.097,.043,.619,.119,m.cast,brass)
 }
}
function ceilingLamps(g,m){
 const iron=mat(0x285451,.416,.331)
 const glass=mat(0xffe0a7,.233,.011,{emissive:0xffd29b,emissiveIntensity:2.366})
 for(let x of [2.934,5.931,8.977])for(let z of [17.421,21.903]){
  const p=group(g,x,6.809,z)
  cyl(p,0,-.071,0,.131,.116,m.antique,16,.161)
  cyl(p,0,-.419,0,.019,.733,m.iron,8)
  profile(p,0,-.947,0,[[.323,0],[.341,.027],[.318,.06],[.198,.091],[.166,.159],[.061,.231],[.007,.248]],iron,19)
  circ(p,0,-.933,0,.337,.023,m.brass,19)
  oval(p,0,-.941,0,.246,.114,.246,glass,13)
  glow(p,0,-.997,0,1.191,0xffd280,.237)
 }
}
export function shop(w,m){
 const q=new Panorama(),close=new Panorama()
 const g=w.chunk()
 room(w,q,m)
 windows(w,q,g,m)
 goods(w,m,q,close)
 counterDetails(w,g,m)
 ceilingLamps(g,m)
 const b=botany()
 flowers(g,b,7.727,3.203,13.664,.964,rng(682),0xb52f42,0x8b462f)
 w.hit(7.816,3.449,13.856,.389,.498,.401)
 pack(g)
 q.flush(w.scene,{name:'Птичья лавка'})
 const merchandise=close.flush(w.scene,{name:'Ряды товара',cast:false})
 w.tick((t,dt,s,pos)=>{
  const nearby=pos.y<14&&pos.x> -15&&pos.x<28&&pos.z> -11&&pos.z<30
  merchandise.visible=nearby
  g.visible=pos.y<28&&pos.x> -22&&pos.x<41&&pos.z> -34&&pos.z<38
 })
}


export function loft(w,m){
 const g=w.chunk(),p=new Panorama(),q=new Panorama()
 loftDetails(w,m)
 const timber=woodOfTheLoft(),mark=manifest()
 wallStory(q,m)
 const x=19.556,z=20.767,floor=17.2
 const frame=p.cloneAt(x,z)
 p.box(x,17.112,z,13.417,.176,13.224,m.wood,0xb7aba0)
 p.box(x,22.027,z,13.474,.228,13.317,timber,0x8f7966)
 // A row of lapped timber beams, pegged braces and old hoist rings.
 for(let j=-2;j<=2;j++){
  const here=frame.cloneAt(0,j*2.855)
  here.box(0,21.329,0,13.01,.277,.227,timber,0x9a826a)
  here.box(0,21.591,0,.331,.513,.304,timber,0x998165)
  for(let a of [-1,1]){
   here.box(5.239*a,19.498,0,.316,4.596,.279,timber,0x957963)
   here.pole([a*5.237,19.532,0],[a*3.644,21.311,0],.173,timber,0xac8c65,4)
   here.box(5.239*a,17.319,0,.402,.227,.361,m.cast,0x393830)
   here.box(5.239*a,20.946,0,.374,.121,.333,m.cast,0x595348)
   w.hit(x+a*5.239,19.498,z+j*2.855,.316,4.596,.279)
   for(let y of [17.683,19.378,20.892]){
    let f=group(g,x+a*5.239,y,z+j*2.855-.155)
    disk(f,0,0,0,.062,.039,m.iron,7)
   }
  }
  w.hit(x,21.329,z+j*2.855,12.99,.271,.227)
  w.perch(here.point(-4.792,21.469),here.point(-.294,21.469),'Чердачная балка')
  w.perch(here.point(.294,21.469),here.point(4.792,21.469),'Чердачная балка')
 }
 const hatch=p.cloneAt(18.4,14.072,PI)
 for(let a of [-1,1]){
  hatch.box(1.904*a,18.681,.056,.202,3.194,.224,timber,0xe2ca98)
  const leaf=hatch.cloneAt(2.901*a,.196,a*-.081)
  leaf.box(0,18.681,0,1.681,2.962,.117,m.trim,0x56726b)
  for(let j=-4;j<=4;j++)leaf.box(.179*j,18.682,.063,.17,2.891,.016,timber,0x747e67)
  for(let y of [17.588,19.756]){
   leaf.box(0,y,.106,1.661,.191,.071,m.trim,0x5a6759)
   leaf.box(-.513*a,y,.174,.784,.092,.056,m.cast,0x242e30)
  }
  leaf.pole([-.61,17.702,.101],[.629,19.682,.101],.091,m.trim,0x58665c,4)
 }
 hatch.box(0,20.19,.037,4.046,.153,.219,timber,0xccaf84)
 hatch.box(0,20.281,.137,4.211,.077,.412,m.sheet,0x626e70)
 // Crates of family effects, an old steamer trunk and a dovecote.
 const next=rng(8361)
 for(let [cx,cz,columns] of [[15.938,19.581,3],[22.147,25.159,3],[23.921,16.954,2],[15.683,24.543,2]]){
  for(let j=0;j<columns;j++){
   let h=1+Math.floor(next()*3.19)
   let u=cx+j*1.08
   w.hit(u,floor+h*.368,cz,1.039,h*.736,.942)
   for(let i=0;i<h;i++){
    const r=q.cloneAt(u,cz,(next()-.5)*.162),y=floor+i*.736+.362
    const c=next()<.5?0xd8b996:0x88785e
    r.box(0,y,0,1.032,.724,.912,timber,c)
    mark(r,y,j,i)
    for(let s of [-1,1]){
     r.box(0,y-.325,.456*s,.941,.076,.058,timber,0xe2d0ad)
     r.box(0,y+.318,.456*s,.937,.069,.056,timber,0xe7c98d)
     r.box(.508*s,y+.309,0,.022,.079,.89,timber,0xedc69f)
     r.box(.508*s,y-.317,0,.022,.075,.888,timber,0xd8bd96)
     r.box(s*.437,y,-.484,.094,.726,.066,timber,0xf0d5a1)
     r.box(s*.435,y+.382,0,.092,.046,1.016,timber,0xe8bd86)
     r.box(s*.431,y,.486,.087,.734,.079,timber,0xe1b77c)
    }
    r.pole([-.362,y-.302,-.471],[.358,y+.302,-.471],.039,timber,0xe1c18e,4)
    r.box(.521,y+.076,0,.026,.072,.25,m.cast,0x614636)
    if(i===0&&j===0)mounted(r.cloneAt(0,-.462,PI),m,'АРХИВ','1973',0,y,.061,.368,.211,'cream')
   }
  }
 }
 const trunk=group(g,17.579,17.201,23.821)
 trunk.rotation.y=.119
 box(trunk,0,.231,0,1.34,.462,.71,m.nut,.031,2)
 box(trunk,0,.552,0,1.367,.207,.759,m.ink,.069,2)
 for(let s of [-1,1]){
  box(trunk,s*.466,.336,0,.061,.692,.772,m.gun,.014)
  box(trunk,s*.469,.451,-.422,.111,.123,.042,m.antique,.009)
 }
 w.hit(17.579,17.528,23.821,1.357,.656,.744)
 const cage=group(g,17.675,17.858,23.816)
 cyl(cage,0,.059,0,.267,.111,m.iron,19)
 cyl(cage,0,.123,0,.249,.026,m.nut,19)
 for(let j=0;j<21;j++){
  const f=group(cage)
  f.rotation.y=j*TAU/21
  pipe(f,[[0,.107,.244],[0,.497,.245],[0,.68,.171],[0,.747,.076],[0,.762,.016]],.006,m.antique,9,4)
 }
 for(let y of [.188,.387,.478])circ(cage,0,y,0,.248,.009,m.antique,22)
 ring(cage,0,.807,0,.051,.009,m.brass,15)
 rod(cage,[-.244,.241,0],[.244,.241,0],.012,m.cane,8)
 blueFeather(cage,-.261,.009,-.197,.338,-.817)
 w.hit(17.675,18.247,23.816,.426,.778,.435)
 const rear=q.cloneAt(20.181,26.582,PI)
 rear.box(0,18.231,0,4.919,2.071,.758,timber,0x9f8465)
 for(let i=-4;i<=4;i++)for(let j=0;j<3;j++){
  let x=.521*i,y=17.586+.682*j
  rear.box(x,y,.389,.473,.57,.049,m.trim,0x302924)
  rear.box(x,y-.289,.447,.482,.056,.268,timber,0xd98566)
 }
 rear.box(0,19.311,0,5.099,.156,1.021,timber,0xb38762)
 w.hit(20.181,18.294,26.554,4.979,2.188,.944)
 mounted(rear,m,'ГОЛУБЯТНЯ','',0,19.768,.503,2.771,.511,'cream')
 const amber=mat(0xffda78,.26,.044,{emissive:0xffcc6c,emissiveIntensity:2.059})
 for(let [cx,cz] of [[18.457,17.912],[21.726,23.622]]){
  const p=group(g,cx,21.294,cz)
  cyl(p,0,-.373,0,.013,.737,m.iron,7)
  cyl(p,0,-.709,0,.116,.15,m.iron,9,.038)
  cyl(p,0,-.798,0,.248,.117,m.copper,13,.106)
  oval(p,0,-.887,0,.097,.124,.097,amber,11)
  glow(p,0,-.932,0,1.712,0xffb150,.716)
 }
 pack(g)
 const old=p.flush(w.scene,{name:'Старый чердак'})
 const details=q.flush(w.scene,{name:'Сундуки и голубятня'})
 w.tick((t,dt,s,pos)=>{
  const near=pos.y<35&&pos.x> -6&&pos.x<39&&pos.z<36&&pos.z> -23
  g.visible=details.visible=near
 })
}
