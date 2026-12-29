import * as T from 'three'
import {PI,TAU,V,C,mat,flat,mesh,grid,stitch,canvasTex,tex,pack,plane,box,oval,cyl,pipe,ring,rod,group,rng,ao,glow} from './geo'
import {grain,tile,circ,disk,curved,profile} from './details'
import {clamp,curve,blend,wrap,rank,dyes,depth,glass} from './diveRules'
import {lacquer,cleatRing,glazing,sign,drum,plate,dapple} from './diveMaterials'
import {sand} from './diveSound'
import {heights} from './flight'
const {abs,sin,cos,pow,sqrt}=Math

function keel(parent,m,paint,helm){
 const hull=stitch(grid(40,24,(u,v)=>{
  const a=u*TAU,g=.456*pow(Math.max(0,sin(v*PI)),.55)+.028
  const neck=1-.123*v,up=cos(a)
  return [g*sin(a)*neck,-.078+up*g*(up>0?.604:.718),-.866+1.671*v]
 },true),40,24)
 mesh(parent,hull,paint)
 for(const [z,r]of [[-.732,.289],[.673,.279]]){
  const b=ring(parent,0,-.074,z,r,.026,m.rim,32)
  b.scale.y=.643
 }
 // A copper belly, skids and sacrificial ribs.
 oval(parent,0,-.191,0,.373,.24,.698,m.rim,22)
 box(parent,0,-.32,-.078,.26,.226,.923,m.gun,.079,2)
 for(let s of [-1,1]){
  const x=s*.357
  pipe(parent,[[x,-.27,-.718],[x,-.449,-.565],[x,-.486,-.378],[x,-.486,.426],[x,-.438,.653],[x,-.274,.712]],.028,m.chrome,16,6)
  box(parent,x,-.486,.016,.099,.063,.844,m.rubber,.024,1)
  for(const z of [-.333,.307])rod(parent,[x,-.464,z],[x*.75,-.18,z],.034,m.gun,8)
 }
 const shell=profile(parent,0,.088,-.023,[[.399,-.09],[.473,-.058],[.514,-.021],[.543,.026],[.532,.076],[.475,.118],[.439,.128]],paint,44)
 shell.scale.z=1.077
 for(const [y,r,t,material]of [[.155,.528,.032,m.shine],[.184,.496,.025,m.rubber],[.191,.478,.019,m.brass]]){
  const rim=circ(parent,0,y,-.023,r,t,material,42)
  rim.scale.y=1.077
 }
 for(let i=0;i<20;i++){
  const a=i/20*TAU
  cyl(parent,.525*sin(a),.18,-.023+.565*cos(a),.017,.026,m.gun,6)
 }
 cyl(parent,0,.183,-.021,.473,.02,m.seam,42)
 cyl(parent,0,.198,-.021,.423,.013,m.oak,39)
 // Perch and rudder pedals are visible through the hood.
 drum(parent,0,.238,-.043,.026,.562,m.nuts,'x',15)
 for(const s of [-1,1]){
  cyl(parent,.229*s,.216,-.043,.027,.049,m.brass,11)
  const lever=group(helm,.217*s,.213,-.233)
  lever.rotation.x=-.273
  cyl(lever,0,.064,0,.009,.124,m.chrome,8)
  oval(lever,0,.13,0,.028,.023,.024,m.rubber,9)
 }
 const spoke=group(helm,0,.317,-.319)
 spoke.rotation.x=-.338
 ring(spoke,0,0,0,.094,.012,m.brass,21)
 disk(spoke,0,0,0,.021,.036,m.red,13)
 for(let i=0;i<3;i++){
  const a=i*TAU/3+.135
  rod(spoke,[0,0,0],[.091*sin(a),.091*cos(a),0],.006,m.gun,6)
 }
 disk(spoke,0,0,-.047,.027,.101,m.gun,12)
}
function canopy(g,m){
 const hood=mesh(g,new T.SphereGeometry(.506,48,22,0,TAU,0,PI*.504),glazing(0xa6ecfe,1.027),0,.19,-.022)
 hood.scale.set(1,1.311,1.072);hood.renderOrder=5
 const clasp=group(g)
 for(let sign of [-1,1]){
  const arc=[]
  for(let i=0;i<=23;i++){
   const a=PI*.5*i/23
   arc.push([sign*.422*cos(a),.19+.656*sin(a),.286*cos(a)-.024])
  }
  pipe(clasp,arc,.012,m.rim,19,6)
  for(const t of [0,.686]){
   const a=t*PI*.5
   oval(clasp,sign*.422*cos(a),.19+.656*sin(a),.286*cos(a)-.023,.022,.023,.023,m.brass,9)
  }
 }
 cyl(clasp,0,.853,-.022,.066,.029,m.shine,18,.042)
 cyl(clasp,0,.881,-.022,.026,.033,m.gun,14)
 oval(clasp,0,.896,-.022,.021,.017,.021,m.amber,8)
 pack(clasp)
 return hood
}
function propeller(g,x,y,z,m,s,scale){
 const root=group(g,x,y,z);root.scale.setScalar(scale)
 disk(root,0,0,0,.04,.063,m.brass,14,.026)
 for(let i=0;i<4;i++){
  const a=i*PI/2
  const blade=mesh(root,grid(5,6,(u,v)=>{
   const h=u-.5
   const r=.021+v*.146,angle=.14*v+.943*h*(.325+.731*pow(sin(v*PI),.45))+.392*v*v
   return [sin(angle)*r,cos(angle)*r,.014+(.031*h+.012*v)*s]
  }),m.chrome)
  blade.rotation.z=a
 }
 pack(root)
 return root
}
function ballast(g,frame,m,paint,s){
 const x=s*.564,y=-.037
 box(frame,x*.73,y,-.072,.246,.129,.911,m.lock,.038,1)
 disk(frame,x,y,.089,.202,.838,paint,26)
 oval(frame,x,y,-.314,.2,.2,.309,paint,20)
 disk(frame,x,y,.492,.229,.068,m.gun,24)
 disk(frame,x,y,.572,.183,.127,m.lock,27)
 for(const z of [-.284,.286,.477])ring(frame,x,y,z,.201,.015,m.brass,25)
 const motor=group(frame,x,y,.692)
 disk(motor,0,0,-.069,.212,.051,m.rim,24)
 disk(motor,0,0,-.041,.182,.014,m.pane,24)
 const band=mesh(motor,new T.CylinderGeometry(.206,.194,.151,32,1,true),m.gun,0,0,.014)
 band.rotation.x=PI*.5
 ring(motor,0,0,.089,.206,.014,m.shine,27)
 for(let i=0;i<6;i++){
  const a=TAU*i/6
  rod(motor,[0,0,.094],[.2*sin(a),.2*cos(a),.091],.008,m.gun,5)
 }
 cleatRing(frame,x,y,-.593,.104,.022,m.rim,21,6,m.chrome)
 disk(frame,x,y,-.603,.087,.042,m.lock,22)
 oval(frame,x,y,-.625,.076,.076,.023,m.frost,14)
 glow(g,x,y,-.645,.387,0xffefb4,.42)
 const light=s===1?m.scarlet:m.cyan
 oval(frame,x+s*.158,y+.107,.474,.045,.045,.088,light,9)
 const panel=group(frame,x+s*.202,y,.021)
 panel.rotation.y=s*PI*.5
 sign(panel,0,0,0,.391,.102,'К О Л Б А','#25373b','#f2ddb2')
 for(const h of [-.203,.082])disk(frame,x+s*.008,y+.193,h,.036,.091,m.brass,8)
 pipe(frame,[[x*.63,.031,.298],[x*.842,.22,.464],[x,.22,.329],[x,.174,-.234]],.016,m.chrome,13,6)
 return propeller(g,x,y,.711,m,s,1)
}
function stern(g,m,slot,paint){
 const aft=group(g,0,-.034,.714)
 disk(aft,0,0,0,.214,.169,m.lock,24,.181)
 cleatRing(aft,0,0,.093,.162,.026,m.brass,23)
 disk(aft,0,0,.101,.144,.016,m.rubber,21)
 for(let i=0;i<4;i++){
  const z=(i-1.5)*.054
  box(aft,0,z,.117,.17+.063*sin((i+.5)*PI*.25),.017,.017,m.chrome)
 }
 for(let s of [-1,1]){
  const y=.314
  pipe(g,[[.126*s,.014,.654],[.199*s,.112,.774],[.297*s,y,.728],[.348*s,y,.397],[.42*s,.156,.246]],.021,m.brass,14,7)
  const plate=group(g,s*.307,.195,.586)
  plate.rotation.y=s*.197
  box(plate,0,0,0,.127,.258,.356,paint,.051,1)
  box(plate,0,.143,.06,.143,.046,.263,m.gun,.014,1)
  for(let k=0;k<4;k++)box(plate,s*.064,.032,k*.051-.073,.015,.075,.019,m.lock)
  const tank=group(g,.127*s,.287,.559)
  cyl(tank,0,0,0,.077,.288,m.gun,18)
  for(const y of [-.137,.134])oval(tank,0,y,0,.077,.059,.077,m.gun,14)
  for(const y of [-.08,.089])circ(tank,0,y,0,.079,.011,m.copper,15)
  cyl(tank,0,.197,0,.03,.063,m.brass,10)
  pipe(g,[[s*.127,.407,.559],[s*.159,.547,.578],[s*.263,.515,.568],[s*.319,.288,.529]],.011,m.rubber,12,6)
 }
 const plate=group(g,0,.217,.72)
 plate.rotation.x=-.216
 box(plate,0,0,0,.491,.16,.029,m.rim,.013,1)
 sign(plate,0,0,.016,.462,.137,'БОРТ  0'+(slot+1),'#123039','#f7e7b6')
 const pole=group(g,-.289,.319,.521)
 pole.rotation.z=.179
 cyl(pole,0,.211,0,.023,.399,m.brass,10)
 cyl(pole,0,.339,0,.013,.416,m.chrome,10)
 cyl(pole,0,.534,0,.028,.039,m.copper,12)
 oval(pole,0,.582,0,.031,.046,.031,m.scarlet,11)
}
function claw(g,m){
 const hinge=group(g,0,-.236,-.672),tool=group(hinge,0,0,-.119)
 for(const s of [-1,1]){
  disk(hinge,.084*s,0,0,.037,.264,m.gun,10)
  disk(hinge,.084*s,0,-.114,.029,.212,m.chrome,10)
 }
 drum(tool,0,0,-.061,.049,.242,m.brass,'x',10)
 const fingers=[-1,1].map(s=>{
  const joint=group(tool,s*.076,0,-.06)
  pipe(joint,[[0,0,.01],[s*.067,.011,-.102],[s*.068,.007,-.181],[s*.031,0,-.239]],.019,m.copper,10,7)
  box(joint,s*.024,0,-.24,.043,.039,.043,m.rubber,.009,1)
  return joint
 })
 return (open,dt)=>{
  const k=1-Math.exp(-dt*12.61)
  fingers[0].rotation.y=blend(fingers[0].rotation.y,open?.238:-.211,k)
  fingers[1].rotation.y=-fingers[0].rotation.y
  hinge.rotation.x=blend(hinge.rotation.x,open?-.417:.199,k)
  tool.position.z=blend(tool.position.z,open?-.238:-.119,k)
 }
}
export function hull(g,slot,m,time){
 const root=group(g),boat=group(root),structure=group(boat),pilot=group(boat,0,.25,-.052)
 const paint=lacquer(dyes[slot],.293,.282)
 const helm=group(boat)
 keel(structure,m,paint,helm)
 pack(helm)
 stern(structure,m,slot,paint)
 const fans=[-1,1].map(s=>ballast(boat,structure,m,paint,s))
 const hood=canopy(boat,m)
 const tool=claw(boat,m)
 pack(structure)
 const pulse=glow(boat,-.389,.893,.52,.267,0xff6941,.52)
 const shadow=ao(root,0,0,0,2.411,2.786,.549)
 const reading=group(boat,0,.324,-.244)
 const board=cockpit(reading,m)
 dapple(root,time)
 return {root,boat,pilot,hood,shadow,reading,
  update(u,t,dt,mode){
   root.position.fromArray(u.q);root.rotation.y=u.yaw
   boat.rotation.set(u.tilt||0,0,u.bank||0,'YXZ')
   boat.position.y=.019*sin(2.143*t+u.slot)
   for(let i=0;i<2;i++){
    const sign=i===0?1:-1
    fans[i].rotation.z+=dt*(4.678+u.rpm*12.615)*sign
   }
   tool(!!u.line,dt)
   pulse.material.opacity=.11+.536*pow(.5+.5*cos(t*5.64),9)
   const base=sand(u.q[0],u.q[2])
   shadow.position.y=base+.093-u.q[1]
   shadow.material.opacity=.597*clamp(1.11-(u.q[1]-base)*.179)
   shadow.visible=shadow.material.opacity>.057
   reading.visible=mode===1
   helm.visible=mode!==1
   hood.visible=mode!==1
   if(reading.visible)board(u,t)
  }}
}
function cockpit(g,m){
 const fixed=group(g),needles=[]
 const face=i=>tex('dive/dial/'+i,()=>canvasTex(262,262,(c,w,h)=>{
  c.translate(w*.5,h*.5)
  c.fillStyle='#efe3bf';c.beginPath();c.arc(0,0,w*.5,0,TAU);c.fill()
  c.strokeStyle='#27343f';c.fillStyle='#182a31';c.font='800 24px Manrope';c.textAlign='center';c.textBaseline='middle'
  const count=[4,7,5][i],step=[4,1,20][i]
  for(let j=0;j<=count*5;j++){
   const a=-2.307+j/(count*5)*4.614
   c.lineWidth=j%5?2.3:5.1
   c.beginPath();c.moveTo(117*sin(a),-117*cos(a));c.lineTo((j%5?104:96)*sin(a),-(j%5?104:96)*cos(a));c.stroke()
   if(!(j%5))c.fillText(String(j/5*step),77*sin(a),-77*cos(a))
  }
  c.font='800 16px Manrope';c.fillText(['ГЛУБИНА','ХОД','ЗАРЯД'][i],0,81)
 }))
 for(const [i,x]of [-.103,0,.103].entries()){
  const a=group(fixed,x,0,-.088)
  a.rotation.y=x*3.1;a.rotation.x=-.468
  disk(a,0,0,0,.052,.032,m.gun,24)
  ring(a,0,0,.017,.046,.004,m.brass,24)
  plane(a,0,0,.019,.087,.087,flat(0xffffff,{map:face(i),alphaTest:.47}))
  const needle=group(g)
  needle.position.copy(a.position);needle.rotation.copy(a.rotation)
  const pivot=group(needle,0,0,.021)
  box(pivot,0,.016,0,.0027,.042,.002,m.red)
  disk(pivot,0,0,0,.005,.004,m.rim,8);needles.push(pivot)
 }
 box(fixed,0,-.054,-.157,.368,.151,.093,m.trim,.022,2)
 for(let s of [-1,1]){
  const handle=group(fixed,s*.178,-.037,-.037)
  handle.rotation.z=s*.283
  cyl(handle,0,.04,0,.007,.106,m.brass,9)
  oval(handle,0,.093,0,.014,.027,.014,s>0?m.scarlet:m.cyan,11)
 }
 pack(fixed)
 return (u,t)=>{
  needles[0].rotation.z=2.307-4.614*clamp(depth(u.q)/16)
  needles[1].rotation.z=2.307-4.614*clamp(abs(u.rpm)/7)
  needles[2].rotation.z=2.307-4.614*u.charge
 }
}
