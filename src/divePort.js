import * as T from 'three'
import {V,C,PI,TAU,grid,mesh,mat,flat,tex,textured,group,box,block,ring,rod,pipe,plane,cyl,oval,pack,glow,rng,ao} from './geo'
import {circ,disk,curved,profile,grain,tile} from './details'
import {pulleys,parcel,wreck,berth,drydock,clamp,curve,blend,wrap,glass} from './diveRules'
import {arch,islets,posts,sand,aerators,pump,earthenware,bellGlass} from './diveSound'
import {cleatRing,drum,sign,lacquer,plate,glazing} from './diveMaterials'
const {cos,sin,abs,pow,hypot}=Math

function liftingPier(g,fixed,m){
 const f=group(fixed,...berth)
 const x=berth[0],z=berth[2]
 const deck=4.18-berth[1]
 block(f,-.74,deck-.231,0,4.981,.514,8.74,m.gun,3.763,.119)
 for(let n=0;n<19;n++){
  const h=(n-9)*.439
  block(f,-.765,deck+.039,h,4.934,.089,.415,n%4?m.oak:m.nuts,1.916,.013)
  for(const a of [-3.02,1.51])cyl(f,a,deck+.091,h,.048,.023,m.rim,6)
 }
 for(let s of [-1,1]){
  const h=s*4.227
  cyl(f,-1.834,deck+1.123,h,.213,7.83,m.rim,14)
  for(let n=0;n<4;n++){
   const height=deck+.314+1.519*n
   cyl(f,-1.834,height,h,.259,.256,m.brass,14)
   cyl(f,-1.834,height+.129,h,.273,.046,m.gun,14)
  }
  block(f,-.834,deck+5.19,h,3.227,.211,.224,m.trim,2.411,.068)
  rod(f,[-1.834,deck+3.561,h],[.144,deck+5.19,h],.088,m.copper,9)
  rod(f,[.631,deck+5.159,h],[.631,deck+5.159,-h],.117,m.rim,10)
  drum(f,.631,deck+5.159,h,.153,.216,m.gun,'z',11)
  const lantern=group(f,.413,deck+4.619,h*.921)
  cyl(lantern,0,.279,0,.037,.566,m.rim,11)
  cyl(lantern,0,.037,0,.166,.229,m.gun,21,.072)
  cyl(lantern,0,-.157,0,.123,.209,m.amber,17)
  circ(lantern,0,-.273,0,.142,.031,m.brass,17)
  glow(lantern,0,-.126,0,1.122,0xffac57,.64)
  for(let n=0;n<3;n++)cyl(f,.472-n*.816,deck+1.427,h*.951,.139,2.77,m.trim,11)
  for(let q of [.441,.983])rod(f,[-1.27,deck+q,h*.951],[.593,deck+q,h*.951],.054,m.copper,8)
 }
 const tag=group(f,.571,deck+5.654,0)
 tag.rotation.y=PI*.5
 box(tag,0,0,0,4.031,1.159,.146,m.rim,.058,2)
 sign(tag,0,0,.087,3.928,1.013,'К А М Б У З','#1b4550','#ffe2a1','П О С Ы Л К И  •  Д О К   0 1')
 for(let h of [-.443,.443])for(let s of [-1,1])disk(tag,s*1.899,h,.107,.041,.039,m.chrome,7)
 // Pier cable drums and a small freight hoist for the last approach.
 for(let s of [-1,1]){
  const axis=group(f,.412,deck+5.199,s*2.087)
  axis.rotation.y=PI*.5
  for(let n of [-1,1])disk(axis,0,0,n*.157,.33,.09,m.rim,17)
  for(let j=0;j<7;j++)ring(axis,0,0,-.096+.033*j,.245,.031,m.nuts,15)
  disk(axis,0,0,0,.092,.524,m.brass,15)
 }
 const pad=group(f,.436,deck+.127,0)
 for(let i=0;i<2;i++)circ(pad,0,.017*i,0,1.144+i*.194,.032,i?m.amber:m.brass,33)
 const plinth=group(f,-2.371,deck+.152,.22)
 plinth.rotation.y=PI*.5
 block(plinth,0,.931,0,3.456,1.963,.317,m.trim,3.16,.119)
 sign(plinth,0,.938,.168,3.19,1.381,'К О Л Б А','#133644','#ffce7e','СЛУЖБА ПОДВОДНОЙ ПОЧТЫ')
 for(let i=0;i<6;i++)disk(plinth,(i-2.5)*.417,.153,.171,.077,.034,i<4?m.cyan:m.scarlet,9)
 for(let s of [-1,1]){
  const reel=group(f,.947,deck+.169,s*3.282)
  cyl(reel,0,.234,0,.331,.462,m.nuts,17)
  for(let n=0;n<6;n++)circ(reel,0,.063*n,0,.338,.036,m.brass,18)
  cyl(reel,0,.496,0,.413,.074,m.rim,17)
 }
 const crane=group(g,drydock[0],8.886,z)
 const lines=[]
 for(const s of [-1,1])lines.push(cyl(crane,0,-.364,s*.831,.032,.729,m.gun,7))
 drum(crane,0,-.737,0,.083,1.913,m.rim,'z',14)
 for(const s of [-1,1]){
  ring(crane,0,-.806,s*.828,.153,.041,m.brass,16)
  box(crane,0,-.928,s*.828,.271,.112,.193,m.gun,.019)
 }
 pack(crane)
 return (d,t,now)=>{
  const k=d.phase==='feast'?curve((now-d.at)/1415):d.phase==='result'?1:0
  crane.position.y=8.861-.988*k+.023*sin(t*1.051)
 }
}
function filter(g,fixed,m){
 const [x,z]=pump,p=group(fixed,x,0,z)
 const plate=group(g,x-4.137,8.496,z+1.071)
 plate.rotation.y=-PI*.5
 const a=group(p,x-x-3.858,8.496,1.071);a.rotation.y=-PI*.5
 cyl(p,0,7.82,0,1.263,15.77,m.gun,28)
 cyl(p,0,4.143,0,1.326,5.772,m.trim,32)
 for(let i=0;i<8;i++){
  const y=1.657+i*1.736
  cyl(p,0,y,0,1.378,.131,m.rim,28)
  cyl(p,0,y+.061,0,1.413,.068,m.copper,28)
 }
 for(let i=0;i<30;i++){
  const a=TAU*i/30
  const slit=group(p,1.322*sin(a),4.281,1.322*cos(a));slit.rotation.y=a
  box(slit,0,0,0,.164,4.078,.086,m.rubber,.024,1)
  box(slit,.088,0,.014,.026,4.121,.109,m.chrome)
 }
 for(let i=0;i<8;i++)circ(p,0,8.573+i*.702,0,1.273,.041,m.chrome,25)
 cyl(p,0,15.684,0,1.489,1.851,m.trim,31)
 for(let i=0;i<4;i++)circ(p,0,15.007+i*.351,0,1.488,.041,m.brass,25)
 const badge=group(p,0,11.419,1.373)
 box(badge,0,0,0,1.901,1.233,.149,m.rim,.047,1)
 sign(badge,0,0,.086,1.818,1.122,'П О М П А','#173947','#f7dda4','ПОДАЧА   •   60 Л/Ч')
 const hose=pipe(p,[[.061,15.344,.017],[.038,12.129,.032],[-.289,9.12,.468],[-1.472,8.49,1.072],[-3.243,8.496,1.071]],.673,m.trim,23,20)
 disk(a,0,0,-.777,.776,1.674,m.rim,28)
 for(let i=0;i<5;i++)ring(a,0,0,-1.557+i*.389,.776,.057,m.brass,23)
 disk(a,0,0,.103,.773,.161,m.rubber,31)
 cleatRing(a,0,0,.142,.796,.063,m.gun,27,12,m.brass)
 for(let i=0;i<6;i++){
  const j=TAU*i/6
  rod(a,[0,0,.347],[.733*sin(j),.733*cos(j),.294],.038,m.chrome,7)
 }
 ring(a,0,0,.332,.446,.031,m.chrome,26)
 const rotor=group(plate)
 disk(rotor,0,0,0,.229,.173,m.gun,17)
 disk(rotor,0,0,.073,.15,.067,m.brass,15)
 for(let i=0;i<5;i++){
  const blade=group(rotor);blade.rotation.z=TAU*i/5
  const l=oval(blade,.08,.413,0,.147,.311,.044,m.chrome,13)
  l.rotation.set(.04,.271,-.256)
 }
 pack(rotor)
 const lamp=glow(p,-1.204,10.574,.172,1.211,0xff9358,.531)
 return t=>{
  rotor.rotation.z=t*4.746+sin(t*.716)*1.832
  lamp.material.opacity=.417+.241*sin(t*3.728)
 }
}
function clockwork(g,fixed,m){
 const [x,z]=bellGlass,y=sand(x,z)+2.271
 const p=group(fixed,x,y,z)
 p.rotation.set(-.164,-.672,.276,'YXZ')
 disk(p,0,0,0,1.787,1.419,m.red,37)
 disk(p,0,0,.718,1.713,.262,m.rim,36)
 cleatRing(p,0,0,.864,1.581,.082,m.brass,36,13,m.chrome)
 plate(p,0,0,.882,3.054,3.054,(c,w,h)=>{
  c.translate(w*.5,h*.5)
  c.fillStyle='#efe2b9';c.beginPath();c.arc(0,0,w*.5,0,TAU);c.fill()
  c.strokeStyle='#3c2d28';c.fillStyle='#342823';c.font='800 44px Manrope';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<60;i++){
   const a=TAU*i/60
   c.lineWidth=i%5?2.45:5.34;c.beginPath();c.moveTo(238*sin(a),-238*cos(a));c.lineTo((i%5?224:213)*sin(a),-(i%5?224:213)*cos(a));c.stroke()
   if(i%5===0)c.fillText(String(i?i/5:12),179*sin(a),-179*cos(a))
  }
  c.font='800 17px Manrope';c.fillText('РАССВЕТ',0,91)
  c.font='800 11px Manrope';c.fillText('11 КАМНЕЙ',0,117)
 },'clock')
 const hands=group(g,x,y,z);hands.rotation.copy(p.rotation)
 const parts=[.799,1.1,1.281].map((r,i)=>{
  const a=group(hands,0,0,.926+i*.037)
  box(a,0,r*.409,0,i===2?.036:.094,r,.037,i===2?m.red:m.gun,.016,1)
  return a
 })
 disk(p,0,0,1.036,.112,.11,m.rim,15)
 for(let s of [-1,1]){
  const bell=group(p,.961*s,1.921,0)
  bell.rotation.z=-s*.51
  cyl(bell,0,-.411,0,.09,.781,m.gun,10)
  mesh(bell,new T.SphereGeometry(.71,23,12,0,TAU,0,1.572),m.copper)
  circ(bell,0,0,0,.714,.043,m.rim,23)
  cyl(bell,0,.69,0,.126,.21,m.brass,13)
  rod(p,[.63*s,-1.43,0],[1.173*s,-2.447,.066],.139,m.gun,9)
 }
 const loop=ring(p,0,1.976,0,.496,.066,m.brass,22)
 return t=>{
  parts[0].rotation.z=-1.071-t*.00013
  parts[1].rotation.z=-4.033-t*.001
  parts[2].rotation.z=-1.377-Math.floor(t*.938)*TAU/60
 }
}
function amphora(g,m){
 const [x,z]=earthenware
 const a=group(g,x,sand(x,z)-.148,z)
 a.rotation.set(-.171,-.28,.197)
 const clay=lacquer(0xb55834,.791,.011,{side:T.DoubleSide})
 profile(a,0,0,0,[[.423,.04],[.646,.128],[.923,.68],[1.131,1.262],[1.073,1.59],
  [.918,1.838],[.511,2.217],[.438,2.458],[.498,2.627],[.576,2.684],[.491,2.756],[.423,2.691],[.366,2.481],[.433,2.242],[.793,1.884]],clay,27)
 cyl(a,0,1.979,0,.674,.069,m.seam,21)
 for(let y of [1.046,1.149,1.581])circ(a,0,y,0,y>1.5?1.077:1.101,.043,m.nuts,23)
 for(let s of [-1,1])pipe(a,[[.426*s,2.564,0],[1.109*s,2.483,.042],[1.273*s,2.064,.038],[.954*s,1.657,0]],.102,clay,14,9)
 for(let i=0;i<18;i++){
  const a0=i*TAU/18
  const panel=group(a,1.114*sin(a0),1.369,1.114*cos(a0));panel.rotation.y=a0
  box(panel,0,0,0,.14,.14,.038,m.shell).rotation.z=PI*.25
 }
}
export function equipment(g,m){
 const fixed=group(g)
 const dock=liftingPier(g,fixed,m),spray=filter(g,fixed,m),clock=clockwork(g,fixed,m)
 amphora(fixed,m)
 for(const [x,z,r]of aerators){
  const y=sand(x,z),p=group(fixed,x,y,z)
  cyl(p,0,.034,0,r*.497,.351,m.gun,16)
  for(let j=1;j<=3;j++)circ(p,0,.216,0,j*.113*r,.024,m.chrome,17)
  for(let n=0;n<7;n++){
   const a=n*TAU/7
   cyl(p,.364*r*sin(a),.219,.364*r*cos(a),.087,.139,m.rim,9)
  }
  pipe(p,[[0,0,0],[.294,.014,-.711],[1.067,-.056,-1.118],[2.198,-.419,-1.464]],.081,m.rubber,11,7)
 }
 pack(fixed)
 return (d,t,now)=>{dock(d,t,now);spray(t);clock(t)}
}
