import * as T from 'three'
import {PI,mat,group,ao} from './geo'
import {Panorama,coords} from './nevaMesh'
import {tile,grain,smooth} from './details'
import {passenger} from './avenue'
import {sfx} from './sound'
import {tramRail,tramRoof,tramWire,tramStops,tramEnd,railIndex,truck,axle} from './nevaTramRoute'

const red=0xb72821,deep=0x8e201b,cream=0xffe6bc,tan=0xe6c692,black=0x242829,steel=0x636b69
const rim=0xc9bd9c,gold=0xd39b47,wood=0x894627,brown=0x593120,glass=0xaacbcc,rubber=0x12171b
const outer=1.204,sill=1.664,lintel=2.902,front=5.451
const doorCenter=3.384
function transfers(){
 const map=tile('tram/route-6',(c,W,H)=>{
  function field(row,bg,ink,title,size,italic=false){
   const y=row*128
   c.fillStyle=bg;c.fillRect(0,y,W,128)
   c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(13,y+8,W-26,112)
   c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
   c.font=(italic?'italic ':'')+'bold '+size+'px '+(italic?'Georgia':'Arial')
   c.fillText(title,W/2,y+68,W-84)
  }
  field(0,'#262923','#ffe8b0',tramStops[0].name.toUpperCase(),102)
  field(1,'#262923','#ffe8b0',tramStops[tramEnd].name.toUpperCase(),102)
  field(2,'#b52f24','#edcf96','ГОРОДСКІЯ ЖЕЛѢЗНЫЯ ДОРОГИ',59)
  field(3,'#ead3b0','#432a1f','6   ДВОРЦОВАЯ   —   ЗА ОБВОДНЫМ',51)
  field(4,'#941916','#ffefc3','Трамвайный паркъ',78,true)
  field(5,'#2c413d','#e3c177','М А С Л О    •    В Ы К Л.',51)
  field(6,'#29322e','#fff0c1','№ 627',89)
  for(const [j,label] of ['6','627','ВХОД','ВЫХОД'].entries()){
   const x=j*W*.25
   c.fillStyle=j===1?'#af271e':j===0?'#372b27':'#e6c399';c.fillRect(x,896,W*.25,128)
   c.fillStyle=j>1?'#20231d':'#fff0c1';c.font='bold '+(j===0?122:j===1?104:62)+'px Georgia'
   c.textAlign='center';c.textBaseline='middle';c.fillText(label,x+W*.125,964,W*.226)
  }
 },1024)
 const card=mat(0xffffff,.445,.152,{map,emissiveMap:map,emissive:0xffe1ad,emissiveIntensity:.162,vertexColors:true})
 card.userData.shadow=false
 return card
}
function materials(){
 const opaque=(r,metal,props)=>mat(0xffffff,r,metal,{vertexColors:true,...props})
 const enamel=opaque(.372,.248,{map:grain('matte')})
 const iron=opaque(.513,.541,{map:grain()})
 const panes=opaque(.138,.398,{transparent:true,opacity:.349,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.482})
 panes.forceSinglePass=true
 const glow=opaque(.361,.112,{emissive:0xffcb73})
 const lamps=[0,1].map(()=>({
  main:opaque(.231,.217,{emissive:0xffe6a1}),
  tail:opaque(.284,.261,{emissive:0xff2109})
 }))
 const card=transfers()
 return {enamel,iron,panes,glow,lamps,card}
}
const cell=i=>i<7?coords(.005,1-(i+1)*.125+.001,.99,.123):coords((i-7)*.25+.006,.003,.238,.119)
function runningGear(q,d,m){
 const {iron}=m
 for(const x of [-.811,.811]){
  q.box(x,.541,0,.197,.154,5.584,iron,rubber)
  q.box(x,.431,0,.361,.443,1.103,iron,black)
  d.box(x,.489,0,.384,.056,1.167,iron,steel)
 }
 for(const s of [-1,1]){
  const z=s*truck
  q.box(0,.494,z,1.176,.342,2.444,iron,black)
  for(const k of [-1,1]){
   const u=z+k*axle
   q.pole([-.963,.344,u],[.963,.344,u],.122,iron,steel,9)
   for(const a of [-1,1]){
    const x=a*.762
    q.pole([x-.085,.347,u],[x+.085,.347,u],.349,iron,0x616664,22,.349,true)
    d.pole([x-.094,.347,u],[x+.094,.347,u],.331,iron,black,21,.331,true)
    d.pole([x-.249,.347,u],[x+.249,.347,u],.134,iron,steel,12,.134,true)
    d.pole([x-.258,.347,u],[x+.258,.347,u],.079,iron,black,10,.079,true)
   }
  }
  for(const a of [-1,1]){
   const x=a*1.013
   q.box(x,.538,z,.113,.171,2.493,iron,black)
   q.box(x,.285,z,.094,.084,2.221,iron,0x454947)
   for(let j=0;j<2;j++){
    const u=z+(j-.5)*.615
    for(let i=0;i<5;i++)d.pole([x,.32+i*.055,u],[x,.346+i*.055,u],.106,iron,i%2?black:steel,8,.106,true)
   }
  }
 }
}
function wheelFaces(parent,m){
 // The tyres, axles and springs keep their world height as the saloon
 // pitches. Only the four paired wheel faces roll with the distance.
 const disk=new Panorama(),{iron}=m
 for(const s of [-1,1]){
  const x=s*.86
  disk.pole([x,0,0],[x+s*.018,0,0],.309,iron,0x535550,19,.306,true)
  disk.pole([x,0,0],[x+s*.022,0,0],.268,iron,0x342f2b,19,.277,true)
  for(let i=0;i<8;i++){
   const a=PI*.25*i,y=.211*Math.cos(a),z=.211*Math.sin(a)
   disk.pole([x+s*.02,y,z],[x+s*.028,y,z],.05,iron,0x171b1b,7,.051,true)
   disk.pole([x+s*.02,y*.714,z*.714],[x+s*.043,y*.714,z*.714],.017,iron,steel,5,.018,true)
  }
  disk.box(x+s*.033,.282,0,.027,.039,.037,iron,tan)
 }
 const model=disk.flush(parent,{cast:false,name:'Колёсная пара'})
 const wheels=[-truck-axle,-truck+axle,truck-axle,truck+axle].map((z,i)=>{
  const pair=i?model.clone():model
  if(i)parent.add(pair)
  pair.position.set(0,.347,z)
  return pair
 })
 return (q,d)=>{
  for(const pair of wheels){
   pair.visible=d<29
   if(pair.visible)pair.rotation.x=q.z/.347
  }
 }
}
function windowBay(p,d,m,w,top=lintel,base=sill){
 const y=(base+top)/2,h=top-base,fx=m.enamel
 p.box(0,base+.061,0,w,.123,.082,fx,cream)
 p.box(0,top-.041,0,w,.085,.081,fx,cream)
 p.box(-w/2,y,0,.065,h,.093,fx,cream)
 p.box(w/2,y,0,.063,h,.093,fx,cream)
 d.box(0,top-.297,.02,w,.05,.077,fx,wood)
 d.box(0,top-.318,.048,w,.018,.024,m.iron,rim)
 d.box(0,base+.139,.017,w,.042,.098,fx,tan)
 for(const s of [-1,1]){
  d.box(s*(w*.5-.043),y,0,.022,h-.158,.093,fx,wood)
  d.box(s*(w*.5-.067),top-.277,.046,.017,.319,.035,m.iron,rim)
 }
 p.plane(0,y+.021,0,w-.068,h-.148,m.panes,glass,coords())
}
function saloon(q,d,m){
 const {enamel,iron}=m
 // Four recessed flights of steps on both platforms. Leave the openings
 // in the actual floor rather than walking riders through the planks.
 for(const [z,len,w] of [[0,5.61,2.343],[-3.384,1.161,1.024],[3.384,1.161,1.024],[-4.295,.668,2.281],[4.295,.668,2.281]]){
  q.box(0,.699,z,w-.122,.209,len,iron,black)
  q.box(0,.811,z,w,.089,len,enamel,brown)
  for(let i=-5;i<=5;i++){
   const x=i*.221
   if(Math.abs(x)<w*.5-.031)d.box(x,.855,z,.014,.003,len-.033,enamel,0x53311d)
  }
 }
 for(const s of [-1,1]){
  const p=q.cloneAt(outer*s,0,PI*s*.5),u=d.cloneAt(outer*s,0,PI*s*.5)
  p.box(0,1.233,0,5.599,.887,.075,enamel,red)
  p.box(0,.822,.04,5.611,.109,.063,iron,deep)
  p.box(0,.941,.044,5.61,.042,.052,enamel,cream)
  p.box(0,1.628,.041,5.619,.063,.078,enamel,cream)
  p.box(0,1.525,.046,5.612,.03,.046,enamel,tan)
  p.box(0,2.996,0,8.558,.255,.086,enamel,cream)
  p.box(0,3.051,.046,8.572,.048,.077,iron,gold)
  p.box(0,3.146,.041,8.574,.084,.144,iron,black)
  for(let i=0;i<5;i++){
   const x=(i-2)*1.111
   windowBay(p.cloneAt(x,0),u.cloneAt(x,0),m,1.111)
   u.box(x,1.263,.059,1.054,.418,.041,enamel,deep)
   u.box(x,1.263,.083,.987,.359,.025,enamel,red)
   for(let x1 of [-.489,.489])for(let y of [1.124,1.393])u.box(x+x1,y,.118,.023,.023,.042,iron,gold)
  }
  p.plane(0,1.269,.106,2.947,.319,m.card,0xffffff,cell(2))
  p.plane(0,2.909,.056,3.683,.186,m.card,0xffffff,cell(3))
  for(let x of [-2.528,2.528]){
   p.plane(x,1.303,.106,.428,.216,m.card,0xffffff,cell(8))
   u.pole([x,.838,.042],[x,1.12,.042],.027,iron,steel,5)
  }
  for(let a of [-1,1]){
   const x=a*doorCenter
   for(const k of [-1,1]){
    p.box(x+k*.581,1.776,0,.081,2.262,.131,enamel,cream)
    u.pole([x+k*.541,.887,.142],[x+k*.541,1.808,.142],.021,iron,gold,7)
   }
   for(let j=0;j<4;j++){
    const v=.628+.228*j-outer,h=.692-.163*j
    p.box(x,h-.039,v,1.155,.078,.231,iron,black)
    p.box(x,h-.011,v+.108,1.155,.027,.056,enamel,cream)
    p.box(x,h+.063,v-.099,1.155,.122,.028,enamel,brown)
    for(let k=0;k<4;k++)u.box(x,h+.002,v-.057+.035*k,1.133,.008,.013,iron,steel)
   }
   p.box(x+a*.762,1.259,0,.419,.868,.113,enamel,red)
   p.box(x+a*.762,2.29,0,.419,1.193,.114,enamel,cream)
   u.plane(x+a*.756,2.121,.064,.352,.176,m.card,0xffffff,cell(a*s<0?9:10))
  }
 }
}
function entrance(parent,m,side,half){
 const q=new Panorama()
 for(const sign of [-1,1]){
  const p=q.cloneAt(side*(outer+.085),sign*doorCenter+half*.281,side*PI*.5)
  p.box(0,.866,0,.557,1.253,.065,m.enamel,red)
  p.box(0,2.771,0,.557,.196,.073,m.enamel,cream)
  p.box(0,1.481,0,.557,.12,.071,m.enamel,cream)
  for(const s of [-1,1])p.box(s*.244,2.116,0,.077,1.217,.073,m.enamel,cream)
  p.plane(0,2.104,0,.425,1.185,m.panes,glass,coords())
  p.box(0,.862,.041,.403,.891,.041,m.enamel,deep)
  for(let j=-1;j<2;j++)p.box(j*.105,.863,.071,.061,.733,.019,m.enamel,red)
  p.box(half*side*.193,1.814,.042,.024,.423,.039,m.iron,gold)
 }
 const o=q.flush(parent,{name:'Двери трамвая',cast:false})
 return t=>o.position.set(side*.082*smooth(t*3.3),0,half*.577*smooth((t-.127)/.873))
}

const nose=[[-outer,4.28],[-1.171,4.754],[-.974,5.104],[-.49,5.412],[.49,5.412],[.974,5.104],[1.171,4.754],[outer,4.28]]
function cab(q,d,m,sign){
 const {enamel,iron}=m
 const p=q.cloneAt(0,0,sign>0?0:PI),u=d.cloneAt(0,0,sign>0?0:PI)
 for(let i=1;i<nose.length;i++){
  const [x0,z0]=nose[i-1],[x1,z1]=nose[i],a=Math.hypot(x1-x0,z1-z0),yaw=-Math.atan2(z1-z0,x1-x0)
  const b=p.cloneAt((x0+x1)/2,(z0+z1)/2,yaw)
  const c=u.cloneAt((x0+x1)/2,(z0+z1)/2,yaw)
  b.box(0,1.242,0,a+.015,.878,.081,enamel,red)
  b.box(0,1.619,.036,a+.018,.081,.099,enamel,cream)
  b.box(0,1.494,.052,a+.022,.028,.049,enamel,tan)
  b.box(0,.921,.046,a+.028,.043,.053,enamel,cream)
  b.box(0,.739,.03,a+.031,.158,.147,iron,black)
  b.box(0,.648,.061,a+.038,.049,.189,iron,steel)
  b.box(0,2.933,0,a+.028,.349,.089,enamel,cream)
  b.box(0,3.126,.024,a+.036,.085,.136,iron,black)
  windowBay(b,c,m,a,2.78)
  if(i===4){
   c.pole([-.355,1.836,.08],[.258,2.349,.084],.017,iron,rubber,5)
   c.pole([.109,2.096,.082],[.372,2.514,.089],.025,iron,black,5)
   c.box(-.33,1.828,.063,.071,.089,.061,iron,black)
  }
  if(i===2||i===6){
   c.plane(0,1.241,.045,a*.891,.246,m.card,0xffffff,cell(8))
   c.box(0,2.184,.182,.042,.057,.331,iron,black)
   c.box(0,2.181,.353,.176,.261,.052,iron,steel)
  }
  for(const [h,y,c] of [[.806,.794,brown],[3.151,3.183,steel]]){
   const pts=[p.point(x0,h,z0),p.point(x1,h,z1),p.point(0,y,4.19)]
   if(h<1)p.quad(iron,c,pts[1],pts[0],pts[2])
   else p.quad(iron,c,...pts)
  }
 }
 const b=p.cloneAt(0,front),f=u.cloneAt(0,front)
 b.box(0,2.95,.019,1.638,.369,.131,enamel,black)
 b.plane(0,2.95,.091,1.524,.299,m.card,0xffffff,cell(sign>0?1:0))
 b.box(0,3.3,-.069,.538,.52,.33,iron,black)
 b.plane(0,3.309,.103,.461,.447,m.card,0xffffff,cell(7))
 b.pole([0,1.23,.019],[0,1.23,.169],.213,iron,black,16,.224)
 b.pole([0,1.23,.157],[0,1.23,.197],.223,iron,rim,16,.204,true)
 const lamp=m.lamps[sign>0?1:0]
 b.pole([0,1.23,.199],[0,1.23,.221],.173,lamp.main,0xffefb4,16,.166,true)
 b.box(0,.447,.116,.371,.21,.587,iron,black)
 b.box(0,.469,.462,.312,.264,.14,iron,steel)
 f.box(0,.473,.538,.161,.13,.024,iron,rubber)
 for(let s of [-1,1]){
  f.box(s*.257,1.762,.081,.078,.058,.151,iron,black)
  b.pole([s*.369,1.227,.016],[s*.369,1.227,.142],.067,iron,black,9,.087)
  b.pole([s*.369,1.227,.139],[s*.369,1.227,.158],.076,lamp.tail,0xa51710,9,.071,true)
  b.pole([s*.892,.219,.169],[s*.892,.536,-.438],.037,iron,black,6)
 }
 b.box(0,.182,.158,1.883,.084,.093,iron,black)
 for(let i=-5;i<=5;i++){
  const x=i*.154
  f.pole([x,.189,.154],[x,.598,-.213],.025,iron,steel,4)
 }
 f.box(0,.297,.046,1.764,.046,.039,iron,black)
 // Controls on the cab sill, brake lever and a varnished half partition.
 u.box(0,1.369,5.051,1.289,.546,.433,enamel,brown)
 u.box(0,1.623,5.051,1.287,.082,.541,iron,black)
 for(let i=0;i<5;i++){
  const x=-.515+i*.201
  u.pole([x,1.651,4.974],[x,1.68,4.974],.071,iron,steel,10,.072,true)
  u.pole([x,1.678,4.974],[x,1.687,4.974],.051,iron,i%2?cream:black,10,.051,true)
 }
 u.pole([.32,1.65,5.118],[.307,1.938,5.232],.027,iron,steel,7)
 u.box(.31,1.958,5.229,.136,.047,.061,iron,black)
 u.box(-.429,1.316,4.021,1.448,1.136,.067,enamel,wood)
 u.box(-.429,1.884,4.021,1.471,.064,.08,enamel,brown)
}
function cabin(w,parent,q,m){
 const {enamel,iron}=m
 const riders=[]
 for(const s of [-1,1]){
  q.box(s*.547,2.885,0,.042,.147,7.873,iron,gold)
  for(const z of [-3.892,-2.729,2.729,3.892]){
   q.pole([s*.841,.79,z],[s*.841,3.069,z],.029,iron,gold,6)
   q.pole([s*.844,2.811,z],[s*.532,2.811,z],.038,iron,gold,7)
  }
  for(let j=0;j<4;j++){
   const x=s*.775,z=-1.85+1.261*j
   q.box(x,1.009,z,.37,.406,.19,iron,black)
   q.box(x,1.212,z,.67,.086,.491,enamel,wood)
   for(let h of [1.382,1.544,1.706]){
    q.box(x,h,z+.253*s,.682,.138,.059,enamel,wood)
   }
   for(let a of [-1,1])q.box(x+.298*a,1.549,z+.251*s,.037,.564,.078,iron,black)
   if((j+(s<0?1:0))%2===0){
    const g=group(parent,x,0,z)
    if(s<0)g.rotation.y=PI
    const ride=passenger(w,g,s>0?(j?10:7):(j===1?9:12),[0,1.385,0])
    riders.push((d,t,q)=>ride(d,t,q.rest,s*q.ax,q.bankAngle))
   }
  }
  for(let j=0;j<6;j++){
   const z=-2.17+.868*j
   q.box(s*.269,3.006,z,.21,.041,.508,m.glow,0xffecb2)
  }
 }
 for(const s of [-1,1]){
  // Distinct operators work the two cabs. At the terminus the former
  // driver looks to the saloon as the other one takes the controls.
  const g=group(parent,-s*.153,0,-s*4.536)
  if(s<0)g.rotation.y=PI
  const rider=passenger(w,g,s>0?8:13,[0,1.468,0],true,false,true)
  q.box(-s*.153,1.065,-s*4.536,.409,.436,.372,enamel,brown)
  q.box(-s*.153,1.29,-s*4.536,.504,.113,.424,enamel,black)
  riders.push((d,t,q)=>rider(d,t,q.rest,s*q.ax,q.bankAngle,q.dir!==-s))
 }
 return riders
}
function handloops(parent,m){
 const rail=new Panorama(),loop=new Panorama()
 for(let s of [-1,1]){
  rail.pole([s*.374,2.788,-2.729],[s*.374,2.788,2.729],.024,m.iron,gold,6)
  for(let z of [-2.729,0,2.729]){
   rail.pole([s*.374,2.788,z],[s*.547,2.885,z],.019,m.iron,rim)
  }
  for(let i=0;i<5;i++){
   const z=-2.059+1.045*i,x=s*.374
   for(let a of [-1,1]){
    loop.pole([x,.013,z+.022*a],[x,-.263,z+.031*a],.011,m.enamel,brown,5)
    loop.pole([x,-.263,z+.031*a],[x,-.354,z+.084*a],.014,m.enamel,tan,6)
   }
   loop.pole([x,-.354,z-.087],[x,-.354,z+.087],.019,m.enamel,tan,6)
   loop.pole([x,.004,z-.046],[x,.004,z+.046],.041,m.iron,gold,6)
  }
 }
 const rails=rail.flush(parent,{name:'Верхние поручни',cast:false})
 const handles=loop.flush(parent,{name:'Кожаные петли',cast:false})
 handles.position.y=2.788
 let prev=0,vel=0,alpha=0
 return (q,d,t)=>{
  handles.visible=rails.visible=d<25
  const dt=(t-prev)*.001;prev=t
  const target=q.ax*.102+.24*q.bob
  if(dt>.2||dt<=0){vel=0;alpha=target}
  else {
   let left=dt
   while(left>0){
    const h=Math.min(left,.02)
    vel+=(31.3*(target-alpha)-vel*1.93)*h
    alpha+=vel*h;left-=h
   }
  }
  handles.rotation.x=alpha
  handles.rotation.z=q.bankAngle*8.46
 }
}
function roof(w,q,d,m){
 const {iron,enamel}=m
 const y=3.249
 // Slightly cambered single-piece steel canopy with rolled edges.
 q.box(0,y-.074,0,2.062,.148,9.813,iron,0x69736e)
 for(const s of [-1,1]){
  q.box(0,y-.111,5.112*s,1.796,.118,.433,iron,steel)
  q.box(s*1.126,y-.124,0,.204,.129,8.85,iron,steel)
  q.box(s*.947,y-.008,0,.044,.019,9.804,iron,black)
  q.box(s*1.071,y-.042,0,.049,.066,9.195,iron,black)
  for(let j=0;j<16;j++){
   const z=-4.439+j*.597
   d.box(s*.991,y+.007,z,.103,.028,.033,iron,rim)
  }
 }
 // The central planked path carries feet and rolling fruit.
 q.floor(0,y+.004,0,1.859,9.333,iron,0x899085)
 for(let j=0;j<13;j++){
  const x=(j-6)*.142
  d.box(x,y+.005,0,.139,.01,9.318,iron,j%3===0?0x989d90:0x9ca395)
 }
 for(let z of [-3.914,-1.65,.537,2.684,4.338])d.box(0,y+.013,z,1.819,.011,.036,iron,0x727866)
 const end=-4.831
 q.box(0,y+.071,end,1.029,.13,.393,iron,black)
 for(let s of [-1,1]){
  for(let i=0;i<4;i++)d.pole([s*.313,y+.093+i*.047,end],[s*.313,y+.129+i*.047,end],.124,enamel,0xcab992,9,.098,true)
 }
 q.pole([-.448,y+.295,end],[.448,y+.295,end],.041,iron,black,8,.041,true)
}
function collector(parent,m){
 // Solve the elbow from two fixed link lengths. The contact shoe stays
 // on the wire when the carriage rocks, even as the roof moves below it.
 const top=tramWire-tramRail,shoeZ=-5.127,end=-4.831
 const a=Math.hypot(1.158,1.333),b=Math.hypot(1.08,1.037)
 const low=new Panorama(),high=new Panorama(),shoe=new Panorama()
 for(let s of [-1,1]){
  low.pole([s*.303,0,0],[s*.411,a,0],.046,m.iron,black)
  high.pole([s*.411,0,0],[s*.47,b,0],.038,m.iron,steel)
  low.pole([s*.261,.197,0],[s*.342,a-.191,0],.024,m.iron,steel)
  low.pole([s*.31,.31,.021],[-s*.397,a-.364,.021],.019,m.iron,black)
  high.pole([s*.411,.09,.019],[-s*.469,b-.173,.019],.021,m.iron,steel)
  for(let x of [s*.397,s*.461])low.pole([x,a,0],[x+s*.048,a,0],.094,m.iron,steel,8,.086,true)
  shoe.pole([s*.659,top-.063,shoeZ],[s*.921,top-.253,shoeZ],.023,m.iron,black)
 }
 low.pole([-.448,a,0],[.448,a,0],.057,m.iron,black,8,.057,true)
 shoe.pole([-.488,top-.114,shoeZ],[.488,top-.114,shoeZ],.038,m.iron,black,8,.038,true)
 shoe.box(0,top-.045,shoeZ,1.436,.073,.148,m.iron,black)
 shoe.box(0,top-.011,shoeZ,1.363,.017,.103,m.iron,0x92745f)
 const bottom=low.flush(parent,{name:'Токоприёмник'})
 const arm=high.flush(parent,{name:'Верхняя тяга',cast:false})
 shoe.flush(parent,{name:'Контактный полоз',cast:false})
 return q=>{
  const y=3.538+q.bob-q.tilt*end,z=end+.289*q.tilt
  const dy=top-.114-y,dz=shoeZ-z,d=Math.hypot(dy,dz)
  const angle=Math.atan2(dz,dy)-Math.acos((a*a+d*d-b*b)/(2*a*d))
  const ey=y+a*Math.cos(angle),ez=z+a*Math.sin(angle)
  bottom.position.set(0,y,z);bottom.rotation.x=angle
  arm.position.set(0,ey,ez);arm.rotation.x=Math.atan2(shoeZ-ez,top-.114-ey)
 }
}

export function redTram(w){
 const obj=group(w.live),body=group(obj),m=materials(),q=new Panorama(),d=new Panorama()
 obj.name='Городской трамвай № 6'
 runningGear(q,d,m)
 q.flush(obj,{name:'Ходовая часть'})
 const bogies=d.flush(obj,{cast:false,name:'Рессоры и подшипники'})
 const reels=wheelFaces(obj,m),wire=collector(obj,m),loops=handloops(body,m)
 saloon(q,d,m)
 cab(q,d,m,-1);cab(q,d,m,1)
 roof(w,q,d,m)
 const interior=new Panorama()
 const people=cabin(w,body,interior,m)
 const seats=interior.flush(body,{name:'Салон с дубовыми креслами',cast:false})
 q.flush(body,{name:'Трамвайный вагон'})
 const fittings=d.flush(body,{name:'Поручни и арматура',cast:false})
 const doors=[]
 for(const s of [-1,1])for(const a of [-1,1])doors.push({s,move:entrance(body,m,s,a)})
 ao(obj,0,-.013,0,3.98,15.7,.66)
 let last=-1,step=0,ring=false,knock=0,thump=0
 function update(q,d,now){
  const light=(w.night||0)+.726*(w.dusk||0)
  m.glow.emissiveIntensity=.274+1.577*light
  for(let i=0;i<2;i++){
   const front=q.dir===(i?1:-1)
   m.lamps[i].main.emissiveIntensity=front?.55+1.746*light:.021
   m.lamps[i].tail.emissiveIntensity=front?.06:.451+1.476*light
  }
  m.card.emissiveIntensity=.18+.585*light
  body.rotation.set(q.tilt,0,q.bankAngle)
  body.position.set((tramRoof-tramRail)*q.bankAngle,q.bob,-(tramRoof-tramRail)*q.tilt)
  reels(q,d);wire(q);loops(q,d,now)
  seats.visible=d<(w.quality?62:37)
  fittings.visible=d<(w.quality?71:50)
  bogies.visible=d<37
  for(const person of people)person(d,now,q)
  for(const {s,move} of doors)move(tramStops[q.stop].side===s?q.open:0)
  if(d<34){
   const volume=Math.min(.793,4.41/(1+d))
   if(last!==q.leg){
    if(q.elapsed<.27)sfx('busOpen',0,volume)
    last=q.leg;ring=false
   }
   if(q.rest>.04&&q.rest<1.14&&!ring){sfx('tramBell',0,volume);ring=true}
   if(Math.abs(q.speed)>1.2&&now>=step){
    sfx('bus',0,volume*.531)
    step=now+1997
   }
   const joint=railIndex(q.z+truck),other=railIndex(q.z-truck)
   if(Math.abs(q.speed)>1.37&&(knock!==joint||thump!==other))sfx('tramRail',0,volume*.421)
   knock=joint;thump=other
  }
 }
 return {obj,roof:body,step:update}
}
