import * as T from 'three'
import {PI,TAU,V,mat,flat,mesh,group,canvasTex,tex,box,block,cyl,pipe,ring,rod,plane,oval,ao,glow,pack,dispose} from './geo'
import {disk,circ,bolt,tile} from './details'
import {divePost} from './diveRules'
import {divingKit,sign,cleatRing,drum} from './diveMaterials'
const {cos,sin}=Math

function dial(){
 return tex('dive/scope',()=>canvasTex(384,384,(c,w,h)=>{
  const grad=c.createRadialGradient(159,132,5,192,192,186)
  grad.addColorStop(0,'#2ba688');grad.addColorStop(.66,'#09605d');grad.addColorStop(1,'#0e333f')
  c.fillStyle=grad;c.beginPath();c.arc(192,192,192,0,TAU);c.fill()
  c.translate(192,192)
  c.strokeStyle='#89efd1';c.lineWidth=1.6
  for(let i=1;i<=5;i++){c.beginPath();c.arc(0,0,i*35.61,0,TAU);c.stroke()}
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffedac';c.font='800 16px Manrope'
  for(let i=0;i<60;i++){
   const a=TAU*i/60,r=i%5?174:166
   c.beginPath();c.moveTo(r*sin(a),r*cos(a));c.lineTo(181*sin(a),181*cos(a));c.stroke()
   if(!(i%5))c.fillText(String(i),154*sin(a),154*cos(a))
  }
  c.strokeStyle='#6cc6b3';c.lineWidth=2
  for(const a of [0,PI/2]){
   c.beginPath();c.moveTo(143*sin(a),143*cos(a));c.lineTo(-143*sin(a),-143*cos(a));c.stroke()
  }
  c.fillStyle='#fff5b4'
  for(const [x,y]of [[-63,-46],[108,-22],[46,81]]){
   c.beginPath();c.arc(x,y,6,0,TAU);c.fill()
  }
 }))
}
function consoleModel(g,m){
 const fixed=group(g)
 block(fixed,0,-.071,-.012,.527,.044,.288,m.oak,.861,.014)
 for(let s of [-1,1]){
  box(fixed,s*.227,-.038,-.012,.033,.031,.236,m.rim,.007,1)
  for(const z of [-.118,.103])cyl(fixed,s*.217,-.054,z,.012,.028,m.brass,8)
 }
 box(fixed,0,.029,-.021,.483,.141,.205,m.trim,.039,3)
 box(fixed,0,.077,-.02,.481,.024,.195,m.gun,.011,1)
 box(fixed,0,-.016,-.023,.479,.012,.211,m.brass,.005,1)
 box(fixed,0,.035,.068,.451,.133,.029,m.lock,.015,2)
 const device=group(fixed,0,.036,.096)
 disk(device,0,0,-.002,.071,.047,m.rim,32)
 disk(device,0,0,.024,.066,.013,m.gun,32)
 cleatRing(device,0,0,.033,.064,.006,m.brass,29,9,m.chrome)
 plane(device,0,0,.034,.121,.121,mat(0xffffff,.236,.114,{map:dial(),alphaTest:.39,emissive:0x0b523a,emissiveIntensity:.293}))
 for(let s of [-1,1]){
  const panel=group(fixed,s*.143,.043,.084)
  for(let i=0;i<4;i++)box(panel,s*.025,.034-i*.01,.003,.071,.004,.005,m.chrome)
  for(let i=0;i<2;i++){
   const x=(i-.5)*.064
   disk(panel,x,-.036,.005,.023,.011,m.rim,17)
   disk(panel,x,-.036,.014,.017,.024,i===1&&s===1?m.red:m.gun,14)
   box(panel,x,-.036,.026,.004,.028,.002,m.shell).rotation.z=s*.707-.428*i
  }
  for(const y of [-.05,.043])bolt(panel,s*.059,y,.003,.004,m.brass)
  const hook=group(fixed,s*.188,-.029,.106)
  pipe(hook,[[0,0,-.077],[0,-.077,.006],[0,-.079,.226],[0,-.06,.241]],.006,m.gun,11,7)
 }
 // Hardwood approach rail hangs out over the glass.
 drum(fixed,0,-.081,.343,.012,.511,m.nuts,'x',15)
 for(const x of [-.191,.191])drum(fixed,x,-.081,.343,.015,.022,m.brass,'x',15)
 const scope=group(fixed,-.165,.098,-.059)
 cyl(scope,0,.017,0,.041,.039,m.chrome,19)
 cyl(scope,0,.074,0,.03,.113,m.brass,17)
 pipe(scope,[[0,.106,0],[0,.144,.008],[0,.152,.037],[0,.151,.093]],.03,m.copper,9,13)
 disk(scope,0,.151,.091,.043,.081,m.gun,24,.046)
 disk(scope,0,.151,.134,.042,.011,m.rubber,21)
 disk(scope,0,.151,.141,.035,.009,m.brass,24)
 oval(scope,0,.151,.143,.032,.032,.009,m.pane,13)
 for(const y of [.029,.11])circ(scope,0,y,0,.031,.004,m.rim,17)
 const crank=group(fixed,.163,.104,-.022)
 crank.rotation.z=-.259
 cyl(crank,0,.024,0,.018,.062,m.chrome,12)
 drum(crank,0,.057,0,.013,.081,m.brass,'x',11)
 for(let s of [-1,1])oval(crank,s*.039,.057,0,.017,.017,.017,m.red,12)
 for(let i=0;i<5;i++){
  const x=(i-2)*.028
  cyl(fixed,x,.099,-.003,.009,.023,m.gun,11)
  oval(fixed,x,.112,-.003,.008,.007,.008,i===4?m.scarlet:i===1?m.cyan:m.amber,9)
 }
 sign(fixed,.003,.031,-.127,.329,.082,'К О Л Б А','#122f37','#ffdf94','СТАНЦИЯ ПОГРУЖЕНИЯ').rotation.y=PI
 const tag=group(fixed,.003,-.126,.276)
 box(tag,0,0,0,.33,.06,.008,m.brass,.003,1)
 sign(tag,0,0,.005,.324,.056,'БАТИСКАФЫ','#183642','#ffdaa0')
 for(const x of [-.149,.149]){
  rod(tag,[x,0,0],[x,.025,-.054],.002,m.gun,5)
  bolt(tag,x,0,.006,.0038,m.brass)
 }
 pack(fixed)
 ao(g,0,-.092,0,.864,.442,.456)
 const sweep=group(g,0,.036,.132)
 box(sweep,0,.029,0,.0017,.057,.001,m.cyan)
 disk(sweep,0,0,.001,.005,.004,m.brass,11)
 const pulse=glow(g,-.028,.116,-.005,.071,0x71ffdd,.74)
 return (t,occupied)=>{
  sweep.rotation.z=-t*(occupied?5.232:1.923)
  pulse.material.opacity=.274+.377*Math.abs(sin(t*(occupied?3.625:1.723)))
 }
}
export function diveStation(w){
 const g=group(w.scene,...divePost),m=divingKit()
 const [x,y,z]=divePost
 const scene=consoleModel(g,m)
 const boxes=[
  w.hit(x,y-.004,z-.017,.468,.165,.204),
  w.hit(x-.165,y+.161,z-.017,.081,.174,.155)
 ]
 const index=w.perches.length
 w.perch([x-.206,y-.068,z+.343],[x+.206,y-.068,z+.343],'Пульт батискафов')
 const rail=w.perches[index]
 return {
  visible(t,p,playing){
   const r=(p.x-x)**2+(p.y-y)**2+(p.z-z)**2
   g.visible=r<11.784*11.784
   if(g.visible&&r<22)scene(t,playing)
  },
  dispose(){
   for(const b of boxes){
    const i=w.boxes.indexOf(b)
    if(i>=0)w.boxes.splice(i,1)
   }
   const i=w.perches.indexOf(rail)
   if(i>=0)w.perches.splice(i,1)
   dispose(g)
  }
 }
}
