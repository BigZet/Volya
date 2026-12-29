import * as T from 'three'
import {group,mesh,grid,plane,cyl,pipe,rod,ring,box,mat,flat,oval,ao,glow,pack,tex,canvasTex,rng,V,PI,TAU} from './geo'
import {metal,cloth,china,grain,profile,circ,disk,bolt,edging} from './details'
import {raidDock,bells,routes,bound,lead,ease,flatGap,trolleyLength,axleAt} from './raidRules.js'
import {groundMarks,floorAt} from './raidRoad.js'
import {papers} from './raidPress.js'
const {cos,sin}=Math
export function palette(){
 return {
  ivory:china(0xf4e7ca),smoke:mat(0x243133,.463,.34),
  shell:mat(0x145755,.269,.221,{map:grain('matte')}),red:mat(0xa73427,.35,.15),
  brass:metal(0xe4b267,.286,.647),nickel:metal(0xcfd4d0,.293,.631),iron:metal(0x453e37,.392,.496),
  copper:metal(0xcb7042,.349,.517),tyre:mat(0x242628,.84,.025),glass:mat(0x10232b,.154,.247),
  trim:mat(0x152824,.524,.071),timber:mat(0x7d4227,.673,.013,{map:grain('speckle')}),
  rope:cloth(0xb27940,.326),hide:cloth(0x774131,.474),
  yellow:flat(0xffcf78),lamp:flat(0x94ffe0),hot:flat(0xff6a44),white:flat(0xfff9d1),paper:mat(0xffe6bc,.929,.01)
 }
}
export function decal(g,key,painter,x,y,z,w,h,flatTex=false){
 const ratio=Math.max(.15,h/w),height=Math.round(512*ratio)
 const map=tex('raid-'+key,()=>canvasTex(512,height,painter))
 const side=T.FrontSide
 const m=flatTex?flat(0xffffff,{map,side}):mat(0xfffdf3,.521,.063,{map,side})
 const p=plane(g,x,y,z,w,h,m);p.castShadow=false
 return p
}
const textCenter=(ctx,value,x,y,px,color='#332718',font='Georgia')=>{
 ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='bold '+px+'px '+font;ctx.fillText(value,x,y)
}
export function fishprint(ctx,x,y,s,gold='#efcf87',bg='#163936'){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s)
 ctx.fillStyle=gold
 ctx.beginPath();ctx.moveTo(-124,1)
 ctx.bezierCurveTo(-74,-57,10,-49,86,-6)
 ctx.lineTo(133,-28);ctx.lineTo(122,0);ctx.lineTo(133,29)
 ctx.lineTo(86,7);ctx.bezierCurveTo(10,48,-73,49,-124,1);ctx.fill()
 ctx.strokeStyle=bg;ctx.lineWidth=4
 ctx.beginPath();ctx.moveTo(-66,-36);ctx.quadraticCurveTo(-42,0,-66,36);ctx.stroke()
 ctx.beginPath();ctx.moveTo(-51,4);ctx.quadraticCurveTo(20,11,91,0);ctx.stroke()
 ctx.beginPath();ctx.arc(-87,-7,7,0,TAU);ctx.fillStyle=bg;ctx.fill()
 ctx.lineWidth=2
 for(let k=0;k<8;k++){
  const m=-48+k*14
  ctx.beginPath();ctx.moveTo(m,-26+k*1.7);ctx.quadraticCurveTo(m+8,-14,m,-4);ctx.stroke()
 }
 ctx.restore()
}
export function labelText(key,bg='#113c3a',fg='#ffdb91',line='',px=64){
 return (ctx,w,h)=>{
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(9,8,w-18,h-16)
  textCenter(ctx,key,w/2,line?h*.397:h*.528,px,fg,'Arial')
  if(line)textCenter(ctx,line,w/2,h*.768,px*.527,fg,'Arial')
 }
}
const signPrint=(c,w,h)=>{
 c.fillStyle='#153e3b';c.fillRect(0,0,w,h)
 c.strokeStyle='#efcf87';c.lineWidth=5;c.strokeRect(9,9,w-18,h-18)
 c.lineWidth=1.5;c.strokeRect(17,17,w-34,h-34)
 fishprint(c,256,51,.571)
 textCenter(c,'ШПРОТНЫЙ',w/2,120,59,'#f4d791')
 textCenter(c,'Э К С П Р Е С С',w/2,184,43,'#f4d791')
 for(let x of [49,463]){c.beginPath();c.arc(x,44,5,0,TAU);c.fill()}
}
export function locomotive(g,m){
 const root=group(g),body=group(root),hull=group(body)
 const {tyre,glass,nickel,brass,ivory,shell,red,trim,iron,copper,lamp,yellow}=m
 cyl(hull,0,.044,0,.249,.057,tyre,52,.264)
 profile(hull,0,0,0,[[.237,.049],[.272,.052],[.278,.062],[.278,.103],[.273,.114],[.255,.122],[.177,.128],[.001,.129]],ivory,64)
 cyl(hull,0,.127,0,.258,.011,trim,56,.248)
 cyl(hull,0,.137,0,.237,.013,shell,56,.229)
 circ(hull,0,.144,0,.214,.0032,brass,56)
 circ(hull,0,.142,0,.232,.0037,nickel,56)
 circ(hull,0,.122,0,.263,.0046,brass,56)
 circ(hull,0,.059,0,.274,.0041,tyre,56)
 for(let j=0;j<20;j++){
  const t=TAU*j/20,x=.261*sin(t),z=.261*cos(t),o=group(hull,x,.089,z)
  o.rotation.y=t
  box(o,0,0,.017,.068,.036,.009,j%2?trim:glass,.004,1)
  if(j%5===0)disk(o,0,0,.024,.012,.008,brass,13)
  if(j===9||j===11){
   disk(o,0,.002,.024,.016,.011,nickel,15)
   disk(o,0,.002,.031,.011,.004,yellow,14)
  }
  if(j>15||j<5)box(o,0,-.013,.023,.049,.004,.002,copper)
 }
 for(let sign of [-1,1]){
  const foot=group(hull,.121*sign,.151,-.035)
  box(foot,0,0,0,.165,.016,.182,tyre,.008,2)
  box(foot,0,.009,0,.158,.004,.172,brass,.002,1)
  for(let k=-4;k<=4;k++)box(foot,0,.012,.018*k,.143,.005,.009,trim,.002,1)
  for(let k of [-1,1])bolt(foot,.069*k,.008,.089,.0062,nickel)
 }
 const dashboard=group(hull,0,.139,-.143)
 cyl(dashboard,0,.017,0,.073,.028,ivory,32,.067)
 cyl(dashboard,0,.036,0,.066,.013,brass,32,.065)
 cyl(dashboard,0,.048,0,.056,.018,glass,32)
 const radar=group(body,0,.196,-.143)
 cyl(radar,0,.008,0,.064,.017,shell,32,.062)
 circ(radar,0,.016,0,.055,.0037,copper)
 box(radar,0,.02,0,.099,.007,.015,brass,.003)
 box(radar,.036,.024,0,.031,.002,.008,lamp)
 pack(radar)
 const plate=group(hull,0,.155,.132)
 plate.rotation.x=-PI*.5
 box(plate,0,0,0,.165,.078,.017,brass,.007)
 decal(plate,'engine-nr',labelText('№  0 3','#164743','#fff0ad','ДЕПО • НЕВА',95),0,0,.0094,.156,.069)
 for(let a of [-1,1])bolt(plate,a*.071,0,.011,.0043,brass)
 for(let i=0;i<11;i++)box(hull,.014*(i-5),.148,.183,.007,.01,.021,tyre,.002,1)
 const levers=[]
 for(let j of [-1,1]){
  const lever=group(body,.205*j,.156,-.052)
  rod(lever,[0,0,0],[.005*j,.064,-.037],.0042,nickel)
  oval(lever,.005*j,.064,-.037,.012,.012,.012,j<0?red:ivory,11)
  levers.push(lever)
  const rim=group(hull,.225*j,.035,.01)
  cyl(rim,0,0,0,.038,.038,tyre,24).rotation.z=PI*.5
  const headlamp=glow(body,.076*j,.091,-.271,.21,0xffdb94,.28)
  headlamp.renderOrder=1
 }
 const brushes=[]
 for(let side of [-1,1]){
  const axle=group(root,.197*side,.019,-.168)
  cyl(axle,0,0,0,.032,.022,trim,16)
  for(let i=0;i<3;i++){
   const brush=group(axle)
   brush.rotation.y=TAU*i/3
   box(brush,0,-.005,.047,.021,.011,.068,side===1?red:ivory,.005,1)
   for(let j=-3;j<=3;j++)rod(brush,[j*.0025,-.009,.069],[j*.006,-.013,.142+cos(j*1.6)*.006],.0024,j%2?tyre:trim,5,.0013)
  }
  pack(axle);brushes.push(axle)
 }
 const shades=[ao(root,0,.001,0,.927,.852,.824),ao(root,0,.001,0,.71,.698,.779)]
 const drawbar=group(root,0,.074,0)
 const tow=box(drawbar,0,0,.259,.043,.027,.313,iron,.007)
 box(drawbar,0,.004,.318,.055,.021,.062,copper,.007)
 cyl(drawbar,0,.017,.302,.011,.009,brass,14)
 const trailer=group(root,0,.014,trolleyLength),wheelMarks=[]
 box(trailer,0,.079,0,.364,.044,.267,trim,.017)
 box(trailer,0,.104,0,.345,.015,.254,m.timber,.005)
 for(let i=0;i<4;i++){
  const side=i%2?1:-1,z=i<2?-.119:.119
  cyl(trailer,.166*side,.155,z,.009,.118,brass,10)
  oval(trailer,.166*side,.217,z,.011,.01,.011,brass,9)
 }
 for(let sign of [-1,1]){
  const axle=group(trailer,.164*sign,.033,0)
  cyl(axle,0,0,0,.047,.032,tyre,24).rotation.z=PI*.5
  cyl(axle,.018*sign,0,0,.022,.008,nickel,14).rotation.z=PI*.5
  const spoke=group(axle,.023*sign,0,0)
  box(spoke,0,0,0,.005,.009,.071,brass,.003,1)
  box(spoke,0,0,0,.005,.071,.009,brass,.003,1)
  cyl(spoke,.003*sign,0,0,.008,.006,trim,12).rotation.z=PI*.5
  wheelMarks.push(spoke)
  for(let y of [.128,.168,.203]){
   rod(trailer,[-.162,y,.119*sign],[.162,y,.119*sign],.0063,y>.19?brass:m.rope,8)
   rod(trailer,[.166*sign,y,-.119],[.166*sign,y,.119],.0063,y>.19?brass:m.rope,8)
  }
 }
 box(trailer,0,.148,.127,.168,.067,.009,red,.004)
 decal(trailer,'cargo-tag',labelText('ШПРОТЫ','#9d3e2e','#fff4d8','',72),0,.149,.132,.157,.052)
 const loadShade=ao(trailer,0,-.012,0,.612,.531,.57)
 const leds=[]
 for(let i=0;i<3;i++){
  const o=group(hull,(i-1)*.025,.147,-.026)
  cyl(o,0,0,0,.009,.011,brass,13)
  leds.push(cyl(body,(i-1)*.025,.153,-.026,.007,.002,m.hot,12))
 }
 pack(hull)
 for(const w of wheelMarks)w.removeFromParent()
 pack(trailer)
 wheelMarks.forEach((w,i)=>{w.position.set((i?1:-1)*.187,.033,0);pack(w);trailer.add(w)})
 function pose(ride,time,dt,loaded=0,active=true){
  const k=Math.min(1,Math.abs(ride.v)),bump=bound(1-(time-ride.bump)/534)
  const hop=ride.jump>time?Math.sin(bound(1-(ride.jump-time)/426)*PI):0
  root.position.fromArray(ride.q);root.rotation.y=ride.yaw
  body.rotation.x=.014*sin(time*.052)*k+.064*bump*sin(time*.046)-.116*hop
  body.rotation.z=.029*ride.w*k
  const hinge=ride.hitch||0,dy=(ride.axle??ride.q[1])-ride.q[1]
  trailer.position.set(trolleyLength*sin(hinge),.014+dy,trolleyLength*cos(hinge))
  trailer.rotation.y=hinge
  trailer.rotation.x=.012*sin(time*.027+.6)*k
  trailer.rotation.order='YXZ'
  drawbar.rotation.set(-Math.atan2(dy,trolleyLength),hinge,0,'YXZ')
  const point=axleAt(ride)
  loadShade.position.y=floorAt(point[0],point[2])-point[1]-.012
  wheelMarks.forEach(w=>w.rotation.x=ride.roll||0)
  trailer.visible=drawbar.visible=active
  shades.forEach((v,i)=>{v.position.y=.001-hop*.14;v.material.opacity=(i?.779:.824)-.386*hop})
  brushes.forEach((v,i)=>v.rotation.y+=(i?-1:1)*dt*(active?6+22*k:.31))
  radar.rotation.y+=dt*(active?3.29:.625)
  levers.forEach((v,i)=>v.rotation.x=ease(v.rotation.x,-.14*(ride.v+(i?1:-1)*ride.w),9,dt))
  leds.forEach((led,i)=>led.material=i<loaded?m.lamp:active?m.hot:m.yellow)
 }
 return {root,body,trailer,pose}
}

export function dock(g,m){
 const root=group(g,raidDock[0],0,raidDock[2])
 const {tyre,glass,nickel,brass,ivory,shell,red,trim,iron,copper,lamp,yellow}=m
 const foot=group(root)
 box(foot,0,.009,-.488,.647,.017,.552,tyre,.008,2)
 box(foot,0,.096,-.68,.608,.185,.126,ivory,.043)
 box(foot,0,.09,-.617,.516,.127,.013,trim,.006)
 for(let k=0;k<12;k++)box(foot,(k-5.5)*.021,.096,-.608,.01,.093,.003,iron)
 for(let a of [-1,1]){
  box(foot,.189*a,.086,-.596,.058,.068,.022,nickel,.009)
  box(foot,.189*a,.102,-.581,.044,.036,.009,brass,.004)
  box(foot,.251*a,.021,-.45,.039,.017,.403,trim,.007)
  for(let k=0;k<7;k++)box(foot,.251*a,.032,-.357-k*.03,.034,.006,.003,brass,.001)
 }
 pipe(foot,[[-.298,.07,-.699],[-.42,.013,-.696],[-.602,.015,-.877],[-.757,.017,-.929],[-.819,.117,-.979]],.008,trim,21)
 const standard=group(foot,.447,0,-.466)
 box(standard,0,.029,0,.216,.043,.19,shell,.014)
 for(let z of [-1,1])box(standard,0,.01,z*.064,.196,.019,.035,tyre,.007)
 for(let x of [-1,1])bolt(standard,x*.088,.033,.098,.006,brass)
 cyl(standard,0,.073,0,.048,.077,brass,22,.031)
 cyl(standard,0,.174,0,.023,.163,iron,18)
 for(let y of [.105,.186,.244])cyl(standard,0,y,0,.026,.008,brass,17)
 const mark=group(standard,0,.354,0)
 mark.rotation.y=-.146
 box(mark,0,0,0,.52,.245,.044,brass,.014)
 box(mark,0,0,.022,.503,.228,.011,shell,.005)
 decal(mark,'depot',signPrint,0,0,.028,.48,.209)
 for(let x of [-1,1])for(let y of [-1,1])bolt(mark,.238*x,.103*y,.029,.006,brass,x*.281)
 const lampBox=group(mark,0,.134,0)
 cyl(lampBox,0,0,0,.037,.036,brass,26,.032)
 cyl(lampBox,0,.037,0,.026,.056,red,22)
 cyl(lampBox,0,.051,0,.025,.02,yellow,22)
 cyl(lampBox,0,.067,0,.033,.014,iron,22,.027)
 oval(lampBox,0,.073,0,.029,.011,.029,brass,16)
 const light=glow(mark,0,.188,.021,.163,0xffb042,.33)
 // Folded ticket strip and a mechanical ticket punch.
 const tickets=group(foot,.411,.061,.036)
 tickets.rotation.y=-.24
 box(tickets,0,0,0,.174,.116,.122,red,.017)
 box(tickets,0,.013,.056,.159,.079,.014,shell,.006)
 box(tickets,0,.018,.064,.125,.014,.006,glass,.002)
 const slip=group(tickets,.004,.012,.103)
 slip.rotation.x=-1.259;slip.rotation.z=.021
 box(slip,0,0,0,.098,.077,.001,m.paper)
 decal(slip,'ticket',labelText('БИЛЕТ','#efd7ae','#653b28','003  /  17',113),0,0,.0013,.096,.073)
 rod(tickets,[.084,.011,0],[.114,.07,.017],.006,nickel)
 oval(tickets,.115,.072,.018,.017,.017,.017,ivory,12)
 for(let x of [-1,1]){
  bolt(tickets,x*.072,-.021,.062,.005,brass)
  cyl(tickets,x*.049,.061,-.012,.013,.005,brass,14)
 }
 ao(foot,0,.001,-.609,.943,.498,.484)
 ao(foot,.427,.001,-.457,.473,.398,.523)
 ao(foot,.399,.001,.043,.356,.249,.613)
 pack(foot)
 return {root,update(t){light.material.opacity=.221+.209*(.5+.5*cos(t*3.1))}}
}
function news(c,w,h){
 c.fillStyle='#dbcaab';c.fillRect(0,0,w,h)
 c.strokeStyle='#594d3d';c.lineWidth=2;c.strokeRect(16,16,w-32,h-32)
 textCenter(c,'РЫБНЫЙ ВЕСТНИК',w/2,58,43,'#473c32')
 c.fillStyle='#4b4032';c.fillRect(21,86,w-42,4)
 textCenter(c,'КОТ ПРОСИТ ТИШИНЫ',w*.5,118,36,'#654838','Arial')
 c.fillStyle='#614e40';c.fillRect(28,154,w*.48,116)
 fishprint(c,148,207,.821,'#d7cdb5','#493d2d')
 const rand=rng(6184)
 for(let i=0;i<4;i++)for(let y=155;y<h-30;y+=12){
  if(i<2&&y<278)continue
  c.fillStyle='#796957';c.fillRect(31+i*115,y,84+rand()*19,5)
 }
}
export function newspaper(g,m){
 const root=group(g)
 const col=96,row=6
 const nodes=papers.map((p,i)=>{
  const o=group(root,p.x,p.y,p.z)
  o.rotation.y=p.angle
  const map=tex('raid-edition-'+i,()=>canvasTex(1024,556,(c,w,h)=>{
   c.fillStyle='#ddcfae';c.fillRect(0,0,w,h)
   c.save();news(c,512,h);c.restore()
   c.save();c.translate(512,0)
   c.strokeStyle='#594d3d';c.lineWidth=2;c.strokeRect(16,16,480,h-32)
   textCenter(c,['ДОСКА ОБЪЯВЛЕНИЙ','НОВОСТИ ПОРТА','СПОРТИВНЫЙ УГОЛОК'][i],256,52,35,'#513d30')
   c.fillStyle='#48392b';c.fillRect(23,83,468,6)
   const ads=[
    ['Сдам верхнюю полку','Лифта нет. Только птицам.','Пропал хвост','Кто найдёт, не трогать.'],
    ['Селёдку укачало','Просит сухой паёк.','Вилки в залоге','Без ложек не выдаём.'],
    ['Броски клубка','Палыч принимает вызов!','Сборная по крошкам','Вернулась без хлеба.']
   ][i]
   const next=rng(4137+i)
   for(let j=0;j<2;j++){
    const top=117+j*218
    textCenter(c,ads[2*j],256,top,34,'#47382b')
    textCenter(c,ads[2*j+1],256,top+36,23,'#644b34','Arial')
    for(let n=0;n<3;n++)for(let y=0;y<8;y++){
     c.fillStyle=y%2?'#958565':'#6d634e'
     c.fillRect(34+n*151,top+65+y*14,81+next()*55,6)
    }
   }
   c.restore()
   for(const side of [-1,1]){
    c.save();c.translate(side<0?14:w-14,h*.516);c.scale(-side,1)
    c.fillStyle='#ab4029';c.fillRect(-12,-79,38,158)
    for(let j=-1;j<=1;j++){
     c.beginPath();c.moveTo(-2,43*j-12);c.lineTo(15,43*j);c.lineTo(-2,43*j+12)
     c.lineWidth=6;c.strokeStyle='#fff0bb';c.stroke()
    }
    c.restore()
   }
   const creases=c.createLinearGradient(472,0,544,0)
   creases.addColorStop(0,'#fffae600');creases.addColorStop(.412,'#fff6dd56')
   creases.addColorStop(.534,'#5e433550');creases.addColorStop(1,'#21191400')
   c.fillStyle=creases;c.fillRect(472,0,72,h)
  }))
  const geo=grid(col,row,(u,v)=>[p.w*(u-.5),0,p.h*(.5-v)])
  const paper=mesh(o,geo,mat(0xfffef7,.87,0,{map,side:T.DoubleSide}))
  paper.frustumCulled=false
  const bands=[-1,1].map(side=>{const el=group(o,0,.049,p.h*side*.31)
   cyl(el,0,0,0,.059,.036,m.brass,20).rotation.x=PI*.5
   cyl(el,0,0,0,.06,.03,m.red,22).rotation.x=PI*.5;pack(el);el.visible=false;return el})
  const shadow=ao(o,0,-.003,0,p.w*1.25,p.h*1.42,.51)
  const point=geo.attributes.position
  let a=-1,b=-1,left=0,right=0
  function curl(l,r){
   const ex=l*p.w,hx=p.w-r*p.w
   for(let k=0;k<=col;k++){
    const t=k/col,u=t*p.w
    const edge=u<ex?ex:u>hx?hx:u,dist=u-edge
    const radius=.051-.009*Math.abs(dist)/p.w
    const theta=dist/radius
    const x=edge+radius*sin(theta)-p.w*.5
    const height=radius*(1-cos(theta))
    for(let j=0;j<=row;j++){
     const v=j/row,z=p.h*(.5-v)
     const ground=floorAt(p.x+p.c*x+p.s*z,p.z-p.s*x+p.c*z)-p.y+.0038
     const ripples=.0013*sin(t*24.6+j*2.7+i)+.001*cos(v*16+t*9)
     const corner=.012*Math.pow(Math.abs(2*v-1),3)*Math.pow(Math.abs(2*t-1),7)
     point.setXYZ(k+j*(col+1),x,ground+height+ripples+corner,z)
    }
   }
   point.needsUpdate=true;geo.computeVertexNormals()
   shadow.position.x=p.w*(l-r)*.5
   shadow.scale.x=p.w*Math.max(.182,1.26*(1-l-r))
  }
  curl(0,0)
  return (v,dt)=>{
   left=ease(left,v.amount[0],14,dt);right=ease(right,v.amount[1],14,dt)
   if(Math.abs(left-a)+Math.abs(right-b)>.00087){a=left;b=right;curl(a,b)}
   for(const band of bands){
    band.visible=!!(v.done&&left+right>.967)
    if(band.visible)band.position.x=p.w*(left-.5)
   }
  }
 })
 return {root,update(d,dt){nodes.forEach((state,i)=>state(d.presses[i],dt))}}
}
export function markers(g,m){
 const root=group(g)
 const marks=bells.map(({pos},i)=>{
  const o=group(root,pos[0],.007,pos[2]),mast=group(o),halo=group(o)
  const color=i===4?m.lamp:m.yellow
  const screen=flat(i===4?0x6ff3be:0xffc258,{transparent:true,opacity:.114,depthWrite:false,side:T.DoubleSide})
  const spot=mesh(o,new T.CircleGeometry(.492,52),screen)
  spot.rotation.x=-PI*.5
  for(let k=0;k<9;k++){
   let mark=ring(halo,0,.004,0,.479,.007,color,10,.467)
   mark.rotation.x=PI*.5;mark.rotation.z=k*TAU/9
  }
  for(let direction of [-1,1]){
   const cone=group(mast,.562*direction,.001,0)
   box(cone,0,.012,0,.107,.019,.098,m.tyre,.006)
   cyl(cone,0,.079,0,.045,.134,m.red,14,.014)
   cyl(cone,0,.081,0,.036,.031,m.ivory,14,.03)
   cyl(cone,0,.129,0,.021,.014,color,14,.018)
   ao(cone,0,.002,0,.186,.178,.43)
  }
  pack(mast);pack(halo)
  return {o,halo,screen}
 })
 return {root,update(d,t){
  marks.forEach(({o,halo,screen},i)=>{
   o.visible=d.bell===i&&['road','getaway','crane'].includes(d.phase)
   halo.rotation.y=t*.562
   screen.opacity=d.locked?.356:.119+.025*sin(t*4.77)
  })
 }}
}
