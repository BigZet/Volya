import * as T from 'three'
import {V,PI,TAU,rng,mesh,mat,flat,group,oval,box,pipe,rod,ring,grid,pack,tex,canvasTex,dispose} from './geo'
import {clamp} from './shared'
import {pose} from './posture'

const {damp,smoothstep}=T.MathUtils
const {sin,cos,abs}=Math
function enamel(skin){
 const map=tex('enamel'+skin,()=>{
  const t=canvasTex(768,768,(g,w,h)=>{
   g.fillStyle=['#c72719','#235898','#e76825'][skin];g.fillRect(0,0,w,h)
   const r=rng(475+skin)
   for(let i=0;i<34000;i++){
    let x=r()*w,y=r()*h
    g.fillStyle=r()>.41?'#2b150f':'#ffecda';g.globalAlpha=.042+r()*.193
    g.fillRect(x,y,1+r()*1.8,1+r()*1.6)
    if(i<544){
     let a=r()*TAU,ux=cos(a),uy=sin(a),size=.68+r()**4*3.55
     for(let j=0;j<32;j++){
      let px=x+ux*j*size*.29+(r()-.5)*size*3.3,py=y+uy*j*size*.29+(r()-.5)*size*2.63
      g.globalAlpha=.24+r()*.73
      g.fillStyle=j>21?'#27252a':r()>.5?'#48221a':'#e6dbcb'
      g.fillRect(px,py,size*r()*2+1,size*r()*1.47+1)
     }
    }
   }
   for(let i=0;i<320;i++){
    let x=r()*w,y=r()*h
    g.globalAlpha=.05+r()*.41;g.strokeStyle=r()<.42?'#150900':'#e6d6be'
    g.lineWidth=.26+r()*.81;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*68,y+(r()-.5)*112);g.stroke()
   }
  })
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 })
 return mat(0xffffff,.44,.31,{map,bumpMap:map,bumpScale:.00049,vertexColors:true})
}
// Silhouette is in the yz plane. The crown, jaw and two levers have
// independent pivots and a common pin. Worn edges are baked into vertices.
function casting(g,points,w,m,bevel=.0022,shift=0){
 const shape=new T.Shape()
 points.forEach(([z,y],i)=>shape[i?'lineTo':'moveTo'](-z,y))
 shape.closePath()
 const geo=new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel*.84,bevelSegments:4})
 const {uv,position:p,normal:n}=geo.attributes
 const col=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)-w/2
  uv.setXY(i,5.23*(x+z*.722),5.23*(y+z*.651))
  const scuff=Math.abs(sin(x*248.3+y*194.58-z*735.41)*sin(y*356+z*112))
  const edge=1-Math.abs(n.getZ(i))
  const k=1-(.19+.63*scuff**2)*edge
  col.push(k,k*.99,k*.975)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const o=mesh(g,geo,m,shift-w/2,0,0);o.rotation.y=PI/2
 return o
}
function pin(g,y,z,r,w,steel,dark){
 rod(g,[-w,y,z],[w,y,z],r,dark,28)
 for(const sign of [-1,1]){
  rod(g,[w*sign,y,z],[(w+.0021)*sign,y,z],r*.876,steel,26,r*.798)
  rod(g,[(w+.001)*sign,y,z],[(w+.00228)*sign,y,z],r*.433,dark,6)
  rod(g,[(w+.0022)*sign,y,z],[(w+.00232)*sign,y,z],r*.29,steel,6)
 }
}
function machine(g,skin){
 const red=enamel(skin),orange=skin?enamel(2):red
 const steel=mat(0xc5bbaa,.34,.814),edge=mat(0x434144,.47,.79),dark=mat(0x180f11,.7,.34)
 const outer=group(g),moving=group(g,0,.061,-.009)
 const base=group(moving,0,-.061,.009)
 const trim=mat(skin?0x285c98:0x941607,.57,.42)
 casting(outer,[[-.146,.102],[-.14,.113],[-.13,.128],[-.111,.143],[-.084,.1542],[-.067,.1569],[-.05,.155],[-.034,.149],[-.013,.136],[.004,.122],[.014,.109],[.026,.094],[.05,.081],[.083,.052],[.12,.02],[.118,.002],[.095,-.014],[.071,-.008],[.028,.011],[-.002,.033],[-.023,.059],[-.043,.092],[-.061,.11],[-.095,.113],[-.118,.106]],.035,red,.0035)
 casting(outer,[[-.146,.101],[-.119,.118],[-.096,.126],[-.077,.127],[-.06,.122],[-.045,.11],[-.041,.1],[-.057,.101],[-.068,.107],[-.089,.109],[-.118,.103],[-.134,.096]],.039,edge,.0011)
 casting(outer,[[-.146,.102],[-.119,.106],[-.083,.112],[-.057,.104],[-.06,.096],[-.093,.102],[-.12,.096],[-.136,.094]],.037,steel,.00064)
 casting(outer,[[.042,.079],[.074,.06],[.116,.022],[.254,-.112],[.295,-.149],[.312,-.156],[.324,-.164],[.328,-.172],[.324,-.18],[.311,-.186],[.293,-.179],[.231,-.127],[.076,.002],[.036,.028]],.023,red,.0034)
 for(let k of [-1,1]){
  casting(outer,[[.113,.008],[.264,-.128],[.313,-.164],[.31,-.17],[.269,-.142],[.127,-.023],[.105,-.004]],.002,trim,.00076,.01505*k)
  pipe(outer,[[k*.0142,.016,.106],[k*.0144,-.047,.172],[k*.0142,-.115,.249],[k*.014,-.17,.318]],.0012,steel,18,7)
 }
 casting(base,[[-.144,.079],[-.121,.072],[-.098,.071],[-.072,.074],[-.048,.088],[-.031,.086],[-.004,.079],[.01,.067],[.018,.053],[.014,.035],[.037,.017],[.066,-.006],[.071,-.018],[.061,-.029],[.042,-.026],[-.019,.011],[-.042,.026],[-.082,.046],[-.124,.061]],.027,red,.003)
 casting(base,[[-.141,.08],[-.128,.088],[-.099,.079],[-.077,.081],[-.058,.088],[-.046,.096],[-.042,.082],[-.066,.073],[-.089,.07],[-.115,.07]],.029,edge,.0011)
 for(let j=0;j<16;j++){
  const u=j/15,z=-.133+.074*u
  let h=.094+.006*sin(PI*u)-.001*u
  rod(outer,[-.018,h,z],[.018,h,z],.00324,j%5===4?edge:steel,4)
  rod(base,[-.014,.085-.007*sin(PI*u)+.004*u,z],[.014,.085-.007*sin(PI*u)+.004*u,z],.00334,j%7===4?steel:edge,4)
 }
 casting(base,[[.034,.021],[.078,-.009],[.099,-.031],[.113,-.067],[.148,-.118],[.194,-.168],[.217,-.183],[.231,-.196],[.23,-.208],[.224,-.214],[.204,-.205],[.166,-.172],[.13,-.135],[.1,-.096],[.081,-.063],[.058,-.045],[.034,-.028]],.018,orange,.0037)
 for(let k of [-1,1]){
   pipe(base,[[k*.0125,-.034,.075],[k*.012,-.063,.094],[k*.012,-.103,.122],[k*.012,-.153,.162],[k*.011,-.2,.221]],.0016,trim,23,8)
   casting(outer,[[-.015,.109],[.017,.102],[.045,.076],[.083,.019],[.081,.002],[.071,-.002],[.054,.006],[.029,.032],[-.017,.047],[-.029,.063],[-.027,.084]],.004,red,.0017,.022*k)
 }
 pin(outer,.061,-.009,.015,.026,steel,dark)
 pin(outer,.024,.052,.0088,.026,steel,dark)
 pin(base,-.011,.049,.0066,.017,steel,dark)
 pin(base,-.046,.085,.008,.014,steel,dark)
 // Knurled nut, threaded spindle and a retaining spring.
 const spindle=group(outer,0,.014,.109);spindle.rotation.x=-2.347
 rod(spindle,[0,-.031,0],[0,.071,0],.0126,edge,18)
 for(let i=0;i<11;i++){
  const y=.03+.0032*i
  rod(spindle,[0,y,0],[0,y+.0014,0],.0131,steel,18,.0123)
 }
 rod(spindle,[0,-.018,0],[0,.027,0],.016,steel,24)
 rod(spindle,[0,-.012,0],[0,.021,0],.0213,edge,26)
 for(let i=0;i<30;i++){
  let a=TAU*i/30,x=sin(a)*.0215,z=cos(a)*.0215
  rod(spindle,[x,-.011,z],[x,.02,z],.00127,steel,5)
 }
 let helix=[]
 for(let i=0;i<=72;i++){
  let a=TAU*i/7,u=i/72
  helix.push([.006*cos(a),.017-.044*u+.004*sin(a),.03+.061*u+.004*sin(a)])
 }
 pipe(outer,helix,.00148,edge,94,6)
 for(let k of [-1,1]){
  const stamp=tex('stamp17',()=>canvasTex(384,96,(c,w,h)=>{
   c.fillStyle='#e5d9bf';c.textAlign='center';c.font='700 54px Arial';c.fillText('АРА  •  17',192,70)
  }))
  const seal=mesh(outer,new T.PlaneGeometry(.091,.021),flat(0xffffff,{map:stamp,transparent:true,opacity:.78,depthWrite:false}),k*.0171,-.078,.193)
  seal.rotation.set(.742,k*PI/2,0,'XYZ')
 }
 pack(outer);pack(base)
 return moving
}

function toolFan(parent,k,skin){
 const shoulder=group(parent,k*.027,0,.006),arm=group(shoulder)
 const iron=mat(0xcac8c2,.28,.81),graphite=mat(0x4f545f,.42,.75)
 const m=mat(skin?0x276abf:0xa61a11,.48,.35)
 rod(arm,[0,0,0],[k*.144,0,.005],.0122,m,9,.019)
 rod(arm,[k*.068,-.003,.018],[k*.212,-.003,.044],.009,graphite,9,.016)
 const rivet=(x,y,z,r)=>{
  rod(arm,[x,y-.013,z],[x,y+.01,z],r,iron,19)
  rod(arm,[x,y+.009,z],[x,y+.014,z],r*.79,graphite,6)
 }
 rivet(k*.011,0,0,.021)
 rivet(k*.159,-.001,.016,.018)
 for(let i=0;i<8;i++){
  let u=i/7
  const bone=group(arm,k*(.162-.121*u**2),i*.0025-.01,.01)
  bone.rotation.y=k*(.193-u*1.521)
  const len=.209+.048*sin(PI*(u+.12))-.035*u
  const sp=group(bone);sp.rotation.z=k*-PI/2
  rod(sp,[0,0,0],[0,len-.011,0],.013,i%3?iron:m,8,.011).scale.x*=.38
  rod(sp,[0,.013,0],[0,len-.024,0],.007,graphite,8,.0058).scale.x*=.92
  ring(sp,0,len,0,.016,.0054,iron,12).rotation.y=PI/2
  ring(sp,0,len,0,.011,.0028,graphite,6).rotation.y=PI/2
 }
 pack(arm)
 return shoulder
}
export class PipeBird{
 constructor(scene,skin){
  this.b=5;this.skin=skin
  this.obj=group(scene);this.root=group(this.obj);this.root.scale.setScalar(.762)
  this.pivot=group(this.root);this.body=group(this.pivot)
  this.jaw=machine(this.body,skin)
  this.head=group(this.body,0,.061,-.009)
  this.wings=[-1,1].map(k=>toolFan(this.pivot,k,skin))
  this.phase=Math.random()*TAU
  this.actions={};this.glance=[0,0,0];this.target=[0,0,0];this.next=0
  this.clock=0;this.open=0;this.grasp=0
 }
 move(a,t){this.actions[a]=t}
 update(t,dt,fly,walk,fast,pitch,lean=0,gliding=0,landing=0,flight=null){
  let {shake,call,peck,dance,love,preen,step,beat,tilt,bank,air,thrust,spread,flap,slide,flare}=pose(this,t,dt,fly,walk,fast,pitch,lean,gliding,landing,flight)
  const slideDown=!flight||flight.perch?1:0
  this.grasp=damp(this.grasp,(1-air)*slideDown,14,dt)
  const base=.168+.021*sin(t*2.33+this.phase)
  this.pivot.position.set(0,.23-.148*this.grasp-.047*air+.022*abs(step)+.061*abs(beat)-.011*this.squash,.007-.04*(1-air))
  this.body.position.z=-(.149-.059*air-.057*this.grasp)
  this.body.position.y=0
  this.body.rotation.x=base*(1-air)+tilt-.38*peck*(1-.61*air)+.058*abs(step)+.201*beat+.075*this.incline-.213*preen
  this.body.rotation.y=this.glance[1]*.312+shake*.29*sin(t*12)+love*.306+.287*this.sight
  this.pivot.rotation.z=bank-.021*step
  this.jaw.rotation.x=-.063-call*(.214+.085*sin(28*t))-.112*peck-.044*dance-.074*abs(flap)*air-.065*love
  for(let i=0;i<2;i++){
   const k=i?1:-1,w=this.wings[i]
   w.visible=spread>.016
   if(!w.visible)continue
   w.scale.setScalar(smoothstep(spread,.012,.83))
   w.position.set(k*.024,.061,-.009).applyQuaternion(this.body.quaternion).add(this.body.position)
   w.rotation.set(this.path*air*.42,k*(-1.25+1.18*spread+.11*flap),k*(.092+.749*flap+.18*flare),'XZY')
  }
 }
 dispose(){dispose(this.obj)}
}
export function toolBill(camera,skin){
 const o=group(camera)
 const m=mat(skin?0x2c65a7:0xc0291b,.45,.46)
 box(o,0,.001,-.035,.061,.039,.107,m,.014,3)
 const steel=mat(0x818890,.41,.82)
 box(o,0,.017,-.051,.056,.018,.072,steel,.006)
 for(let i=0;i<9;i++)box(o,0,.026,-.019-i*.0078,.053,.006,.006,0x52504d).rotation.x=.8
 for(let k of [-1,1])rod(o,[k*.022,.016,-.021],[k*.022,.016,-.083],.0021,steel,10)
 pack(o)
 o.traverse(c=>{if(c.isMesh){c.material=c.material.clone();c.material.userData.shared=false;c.castShadow=c.receiveShadow=false}})
 o.userData.animate=(f,t,elapsed,sway)=>{
  const th=Math.tan(camera.fov*PI/360),hit=elapsed<=.33?sin(elapsed/.33*PI):0,drop=sway?sin(t*3.71)*.001:0
  o.position.set(0,-.234*th-.021+hit*.015+drop,-.184+hit*.016)
  o.scale.setScalar(.666*th/.68)
  o.rotation.x=.109-hit*.123
  o.rotation.z=-.15*f.lean
 }
 return o
}
