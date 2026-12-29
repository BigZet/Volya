import * as T from 'three'
import {PI,TAU,V,group,canvasTex,mat,mesh,tex} from './geo'
import {Panorama,coords} from './nevaMesh'
import {meshFace} from './climbing'
import {pinniped} from './nevaPinniped'
import {taxiCourse,sealSpray} from './nevaTaxiCourse'
import {berth,sealNames,sealPose} from './nevaTaxiRules'

const {sin,cos,min,max}=Math
const teal=0x0b424e,cream=0xffeed0,orange=0xf15f34,navy=0x162435,rope=0xc39d66,brass=0xcd9253
const stripe=[0xe95138,0x039b9d]
const deck=.746
const signPaint=(seat)=>tex('seal-plaque-'+seat,()=>canvasTex(1296,420,(c,w,h)=>{
 const dark='#132f3d',light='#fff1ce',coral=seat?'#068989':'#de4827'
 c.fillStyle=dark;c.fillRect(0,0,w,h)
 c.fillStyle=coral;c.fillRect(22,22,1252,376)
 c.strokeStyle=light;c.lineWidth=4;c.strokeRect(29,29,1238,362)
 c.fillStyle=dark;c.fillRect(33,34,1230,352)
 c.fillStyle=coral;c.fillRect(318,277,919,79)
 c.fillStyle=light;c.font='bold 54px Arial';c.fillText('Б А Л Т И Й С К О Е    Т А К С И',339,104,873)
 c.font='900 134px Arial Black,Arial';c.fillText(sealNames[seat].toUpperCase(),326,245,838)
 c.font='bold 48px Arial';c.fillText('Z   НА СПИНУ      •      E   СТАРТ',345,333,844)
 c.font='bold 64px Georgia';c.fillText('0'+(seat+1),1133,244,96)
 // Signwriter's seal badge and the two chalked wave patterns.
 c.fillStyle=coral;c.beginPath();c.arc(167,197,122,0,TAU);c.fill()
 c.lineWidth=3;c.beginPath();c.arc(167,197,112,0,TAU);c.stroke()
 const ellipse=(x,y,w,h,col=light,a=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill()}
 ellipse(157,236,67,103,light,-.241);ellipse(148,185,69,67)
 ellipse(149,208,63,38,'#e1bc89',-.257)
 for(let k of [-1,1]){
  const x=136+45*k,y=164-9*k
  ellipse(x,y,10,12,dark);ellipse(x-2,y-4,2.4,2.4)
  c.strokeStyle=dark
  for(let j=0;j<4;j++){
   c.beginPath();c.moveTo(136+23*k,195+8*j-6*k)
   c.quadraticCurveTo(129+k*62,169+12*j,130+k*83,178+15*j);c.stroke()
  }
 }
 ellipse(126,190,17,11,dark,-.064)
 ellipse(129,206,2,10,dark,-.172)
 c.beginPath();c.moveTo(113,216);c.bezierCurveTo(121,222,141,219,146,209);c.stroke()
 c.fillStyle=dark;c.fillRect(47,286,225,93)
 for(let j=0;j<3;j++){
  c.strokeStyle=j%2?coral:light;c.lineWidth=5;c.beginPath()
  for(let x=0;x<=218;x++)c.lineTo(x+52,295+j*28+6*sin(x*.084+j))
  c.stroke()
 }
}))
function ring(q,m,x,y,z,r,thickness,safety){
 const n=36,point=j=>[x+r*cos(j*TAU/n),y+r*sin(j*TAU/n),z]
 const joint=thickness/(TAU*r)*.52
 for(let j=0;j<n;j++){
  q.pole(point(j-joint),point(j+1+joint),thickness,safety?m.trim:m.cast,safety?(j%9<3?cream:orange):0x1e2529,8)
 }
 for(let k of [-1,1]){
  const a=point(k<0?14:4),b=[x+k*r,y+r+.141,z-.113]
  q.pole(a,b,.012,m.trim,rope,5)
 }
}
function wharf(w,p,m,i){
 const s=i?-1:1,wall=i?115.907:101.099
 const q=p.cloneAt(berth,wall,i?PI:0)
 const posts=[-4.126,4.126]
 const width=8.574,depth=1.559
 const surface=m.wood
 q.box(0,.419,.803,width-.167,.317,1.368,m.cast,navy)
 q.box(0,.616,.853,width-.021,.14,1.467,surface,0x633f32)
 q.box(0,.526,1.6,width+.021,.278,.102,m.cast,teal)
 q.box(0,.606,1.656,width-.012,.048,.009,m.trim,cream)
 const panel=width/42
 for(let j=0;j<42;j++){
  const x=(j-20.5)*panel
  q.box(x,deck-.039,.823,panel-.008,.078,depth,surface,[0xbb956c,0xa9754d,0xc38953,0xab7045,0xb48461][j%5])
  for(const z of [.163,1.459])q.pole([x,deck-.002,z],[x,deck+.002,z],.0078,m.cast,0x484035,5,.008,true)
 }
 w.hit(...q.point(0,.508,.823),width,.476,depth)
 for(const x of [-3.133,-1.233,1.222,3.073]){
  ring(q,m,x,.481,1.727,.171,.062,false)
  q.box(x,.766,1.413,.391,.046,.16,m.cast,teal)
  for(const side of [-.091,.091]){
   q.pole([x+side,.786,1.414],[x+side,.873,1.414],.039,m.cast,navy,8,.041)
   q.pole([x+side,.864,1.414],[x+side,.883,1.414],.06,m.cast,brass,8,.058,true)
  }
  q.box(x,.88,1.414,.387,.023,.042,m.cast,brass)
 }
 for(const x of posts){
  q.pole([x,.142,1.42],[x,1.224,1.42],.105,surface,0x6a4830,12,.104,true)
  for(let j=0;j<6;j++){
   const h=.911+j*.034
   q.pole([x,h,1.42],[x,h+.03,1.42],.117,m.trim,rope,11)
  }
  q.pole([x,1.223,1.42],[x,1.326,1.42],.127,m.cast,teal,12,.061,true)
  q.pole([x,1.308,1.42],[x,1.409,1.42],.064,m.trim,cream,12,.059)
  q.pole([x,1.409,1.42],[x,1.478,1.42],.079,m.cast,brass,12,.022,true)
  w.hit(...q.point(x,1.044,1.42),.223,.758,.223)
 }
 // Nameplate, awning, rope rail and enamel boarding arrows.
 q.box(0,2.062,.137,3.68,1.187,.201,m.wood,teal)
 const sign=mat(0xffffff,.548,.21,{map:signPaint(i),vertexColors:true})
 q.plane(0,2.062,.243,3.61,1.168,sign,0xffffff,coords())
 q.box(0,2.718,.22,3.78,.111,.434,m.cast,teal)
 for(let a=0;a<15;a++)q.box((a-7)*.247,2.717,.241,.247,.086,.416,m.trim,a%2?cream:stripe[i])
 q.box(0,2.635,.405,3.705,.151,.078,m.trim,stripe[i])
 q.box(0,2.567,.441,3.691,.021,.027,m.trim,cream)
 w.hit(...q.point(0,2.073,.176),3.671,1.315,.266)
 w.perch(q.point(-1.813,2.773,.348),q.point(1.813,2.773,.348),'Причал нерпы')
 for(let j=0;j<2;j++){
  const z=j*.343+.671
  for(const k of [-1,1]){
   const points=[q.point(0,deck+.004,z+.321),q.point(k*.32,deck+.004,z),q.point(k*.32,deck+.004,z+.117),q.point(0,deck+.004,z+.437)]
   q.quad(m.paint,stripe[i],...(k<0?points:points.reverse()))
  }
 }
 for(const x of [-2.471,2.471]){
  const center=1.97
  q.box(x,center,.095,.089,.959,.128,surface,teal)
  q.box(x,center+.323,.111,.64,.077,.094,m.cast,teal)
  ring(q,m,x,center,.272,.315,.081,true)
 }
 // Embarkation ladders are climbable from the wood landing in both lanes.
 const x=-3.461,z=.251
 for(const sign of [-1,1]){
  const dx=x+sign*.293
  q.pole([dx,.727,z],[dx,3.968,z],.033,m.cast,brass,9,.03,true)
  const turn=j=>[dx,3.967+.221*sin(j*PI/10),z-.221+.221*cos(j*PI/10)]
  for(let j=0;j<10;j++)q.pole(turn(j),turn(j+1),.031,m.cast,brass,7)
  q.pole(turn(10),[dx,3.322,z-.442],.03,m.cast,brass,7)
  for(const h of [1.01,2.304,3.22])q.pole([dx,h,z],[dx,h,-.111],.023,m.cast,navy,7)
 }
 for(let j=0;j<11;j++){
  const h=.901+.246*j
  q.pole([x-.297,h,z],[x+.297,h,z],.022,m.cast,teal,8,.022,true)
  q.box(x,h+.013,z,.439,.018,.041,m.cast,0xb89c7a)
 }
 const [xx,,zz]=q.point(x,deck,z+.023)
 const ladder=meshFace(xx,zz,0,s,.521,deck,3.768,'Лесенка такси','rope')
 ladder.crest=q.point(x,3.389,-.279)
 ;(w.climbFaces??=[]).push(ladder)
 return wall
}
function pennants(w,p,m,near,far){
 const x=berth-3.526,depth=far-near-2.614
 const wire=t=>[x,6.248-.828*4*t*(1-t),near+1.307+depth*t]
 for(const z of [near+1.307,far-1.307]){
  p.pole([x,deck,z],[x,6.436,z],.067,m.cast,teal,10,.038,true)
  for(const y of [.807,.962,4.527,5.854,6.159,6.412]){
   p.pole([x,y,z],[x,y+.065,z],y<1?.104:.058,m.cast,brass,9,y<1?.104:.061,true)
  }
  p.pole([x,6.477,z],[x,6.617,z],.062,m.cast,brass,10,.018,true)
  w.hit(x,3.558,z,.112,5.682,.112)
 }
 const flags=new T.BufferGeometry(),pts=[],idx=[],rgb=[],wave=[]
 const tones=[cream,orange,0xffbc2f,0x08a6a4,cream,0xe64628]
 for(let i=0;i<24;i++){
  const u=(i+.086)/24,v=(i+.915)/24
  p.pole(wire(i/24),wire((i+1)/24),.012,m.cast,rope,5)
  const col=new T.Color(tones[i%tones.length])
  const base=pts.length/3
  for(let j=0;j<5;j++){
   const h=j/4,r=(1-h)*.5
   for(const side of [-1,1]){
    const [a,b,c]=wire((u+v)/2+side*r*(v-u))
    pts.push(a,b-h*.742,c)
    rgb.push(col.r,col.g,col.b)
    wave.push(h)
   }
   if(j===0)continue
   const l=base+2*j
   idx.push(l-2,l-1,l,l,l-1,l+1)
  }
 }
 flags.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 flags.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 flags.setIndex(idx);flags.computeVertexNormals()
 const fabric=mat(0xffffff,.786,.021,{vertexColors:true,side:T.DoubleSide})
 const item=mesh(w.live,flags,fabric),buffer=flags.attributes.position
 const middle=wire(.5),focus=V(...middle)
 w.tick((t,dt,s,p,now)=>{
  item.visible=focus.distanceToSquared(p)<96*96
  if(!item.visible)return
  for(let j=0;j<buffer.count;j++){
   const h=wave[j],phase=now*.0053+pts[3*j+2]*1.53+h*1.93
   const yaw=.416+.299*sin(phase)+.187*sin(phase*1.931)
   buffer.setXYZ(j,x+.709*h*sin(yaw),pts[3*j+1]+.672*h*(1-cos(yaw)),pts[3*j+2]+.116*h*cos(phase))
  }
  buffer.needsUpdate=true
  flags.computeVertexNormals()
 })
}
export function sealPier(w,m){
 const q=new Panorama()
 const a=wharf(w,q,m,0),b=wharf(w,q,m,1)
 pennants(w,q,m,a,b)
 q.flush(w.live,{name:'Балтийское такси',distance:125,w})
 const observer=V(),up=V(0,1,0)
 const seals=sealNames.map((name,i)=>({...pinniped(w,w.live,i),wake:sealSpray(w)}))
 const gates=taxiCourse(w)
 const calls=[-1e4,-1e4]
 const simulate=(dt,p,now,rides=null)=>{
  for(let i=0;i<2;i++){
   const {obj,pose,wake}=seals[i]
   const ride=rides?.[i]||sealPose(i,now)
   obj.position.set(ride.x,ride.y,ride.z)
   const d=observer.copy(p).sub(obj.position).length()
   wake(now*.001,ride,d)
   obj.visible=d<64
   if(!obj.visible)continue
   obj.rotation.set(ride.tilt,ride.yaw,ride.bankAngle,'YXZ')
   observer.applyAxisAngle(up,-ride.yaw)
   pose(now*.001,min(.081,dt),ride,observer,(now-calls[i])*.001,max(0,min(1,(5.94-d)*.459)))
  }
 }
 let external=false
 w.tick((t,dt,s,p,now)=>{if(!external)simulate(dt,p,now)})
 return {
  seals,
  bark(i,now){calls[i]=now},
  update(dt,p,now,rides,seed){external=true;simulate(dt,p,now,rides);gates(rides,seed,p,now*.001)}
 }
}
