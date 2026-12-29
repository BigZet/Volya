import {remember} from './disposition'
import * as T from 'three'
import {V,PI,TAU,rng,mesh,mat,flat,group,oval,box,pipe,rod,ring,grid,pack,tex,canvasTex,dispose} from './geo'
import {clamp} from './shared'
import {hookBill} from './clingPose'
import {pose} from './posture'
import {reachFriend} from './duetPose'
import {tossAtBill} from './nutPlay'
import {present} from './care'
import {toolWing,toolLeg} from './clockwork'
import {eyeRig} from './cockpit'

const {damp}=T.MathUtils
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
 const surface=mat(0xffffff,.432,.367,{map,bumpMap:map,bumpScale:.00049,vertexColors:true})
 surface.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    // The paint is broken through to bare steel around sharp edges.
    float coat=dot(vColor.rgb,vec3(.39,.46,.15));
    float tooth=sin(142.*vMapUv.x+21.*vMapUv.y)*sin(161.*vMapUv.y+54.*vMapUv.x);
    float chipped=1.-smoothstep(.259,.41,coat+.14*tooth);
    vec3 nick=mix(vec3(.021,.017,.016),vec3(.337,.293,.255),smoothstep(.05,.4,coat));
    diffuseColor.rgb=mix(diffuseColor.rgb,nick,chipped);
   `).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,.793,chipped);')
 }
 return surface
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

// The pivot pin doubles as a jewelled inspection lens. It keeps the
// size and six-sided retaining nut of the real hinge.
function bearing(head,k,skin){
 const turn=group(head,k*.0286,0,0)
 turn.rotation.y=k*PI/2
 const rim=mat(skin?0xc0c1ba:0xa68c59,.31,.681)
 const chromed=mat(0x302a25,.31,.681)
 const lens=mat(0x171719,.164,.391)
 ring(turn,0,0,0,.0114,.00173,rim,28)
 ring(turn,0,0,.0007,.00828,.00141,chromed,12)
 const glass=oval(turn,0,0,.00054,.0078,.0078,.0027,lens,18)
 glass.castShadow=false
 pack(turn)
 const highlight=group(turn,0,0,.00306)
 const glint=flat(0xffefcf)
 oval(highlight,-.003,.002,.00029,.00214,.00109,.00031,glint,10).rotation.z=.591
 oval(highlight,.001,.004,0,.00083,.00077,.00021,glint,8)
 pack(highlight)
 return highlight
}
export class PipeBird{
 constructor(scene,skin){
  this.b=5;this.skin=skin
  this.obj=group(scene);this.root=group(this.obj);this.root.scale.setScalar(.762)
  this.pivot=group(this.root);this.body=group(this.pivot)
  this.jaw=machine(this.body,skin)
  this.head=group(this.body,0,.061,-.009)
  this.pins=[-1,1].map(k=>bearing(this.head,k,skin))
  this.wings=[-1,1].map(k=>toolWing(this.pivot,k,skin))
  this.legs=[-1,1].map(k=>toolLeg(this.root,k,skin))
  this.phase=Math.random()*TAU
  this.actions={};this.glance=[0,0,0];this.target=[0,0,0];this.next=0
  this.clock=0;this.open=0;this.grasp=0
 }
 move(id,t,relativeYaw){remember(this,id,t,relativeYaw)}
 update(t,dt,fly,walk,fast,pitch,lean=0,gliding=0,landing=0,flight=null){
  const posture=pose(this,t,dt,fly,walk,fast,pitch,lean,gliding,landing,flight)
  const {m,call,peck,dance,love,preen,step,beat,tilt,bank,air,flap,squash,grip,support}=posture
  const postureGrip=this.postureGrip=T.MathUtils.damp(this.postureGrip??grip,grip,31,dt)
  const onFloor=(1-air)*(1-postureGrip)
  const landingLift=Math.max(0,support-.046)*.713*grip
  const height=.325*(m.hop+posture.r.bodyShift-posture.r.compression-m.crouch)+.158-.039*postureGrip+.029*air+.009*abs(step)+.032*abs(beat)-.019*squash
  // The handles pass behind a perch. On solid ground the wrench
  // pitches forward as both spring-loaded feet come under the axle.
  this.pivot.position.set(-.017*m.stow-.004*step,
    height+landingLift-.057*peck*onFloor+.003*sin(t*3.51+this.phase)+.33*m.rise,
    -.006*(1-air)+.325*m.translate)
  this.pivot.position.addScaledVector(m.cling.delta,1/this.root.scale.x)
  this.body.position.x=this.body.position.y=0
  this.body.position.z=-.074-.014*air+.013*postureGrip-.017*preen
  const swing=tilt+.402*posture.load.nod-.245*onFloor*(1-m.cling.weight)-.109*peck-.132*m.nap+.229*m.yawn+.023*sin(t*2.33+this.phase)+.042*abs(step)+.114*beat+.041*this.incline-.103*preen
  const yaw=(this.glance[1]*.288+m.greet*.144+.42*m.tuck*m.nap+.638*posture.mood.yaw-.253*(this.brush?.side||0)*preen+love*.231+.284*this.sight)*(1-m.cling.lock)
  this.body.rotation.set(swing,yaw,.03*m.shiver,'YXZ')
  if(this.duet){
   this.body.rotation.y+=this.duet.facing*this.duet.mix
   this.body.rotation.x+=this.duet.arc*.431*this.duet.mix
  }
  this.pivot.rotation.z=bank-.024*step
  reachFriend(this)
  present(this,this.care)
  tossAtBill(this)
  hookBill(this)
  this.jaw.rotation.x=-.042-Math.max(.463*posture.load.gape,.296*m.yawn+.199*posture.mood.gasp+.162*m.cling.gape+call*(.236+.082*sin(28*t))+.117*peck+.044*dance+.069*abs(flap)*air+.086*love+.12*m.reply+.091*(this.duet?.nibble||0)+.531*(this.care?.gape||0)+.511*(this.nut?.gape||0)+.127*preen*posture.nibble)
  for(let i=0;i<2;i++){
   const pin=this.pins[i]
   pin.position.x=.0023*clamp(yaw*2.4,-1,1)
   pin.position.y=.0013*clamp(this.incline,-1,1)
   pin.rotation.z=m.flick*.812-.423*peck+.34*beat
   pin.visible=m.nap<.837
   this.wings[i].update(this.body,t,posture,this.clock,m.wings[i])
   this.legs[i].update(this.body,this.pivot,posture,i,this)
  }
 }
 dispose(){
  this.splash?.mesh.dispose()
  for(const w of this.wings)w.dispose()
  for(const leg of this.legs)leg.dispose()
  dispose(this.obj)
 }
}
function toolCrown(root,skin){
 const bill=group(root)
 const finish=enamel(skin),steel=mat(0x74706b,.341,.682)
 casting(bill,[[-.093,-.256],[-.117,-.194],[-.139,-.161],[-.154,-.153],[-.173,-.152],[-.196,-.162],[-.229,-.189],[-.263,-.228],[-.282,-.254],[-.272,-.269],[-.254,-.263],[-.205,-.222],[-.142,-.217]],.060,finish,.007)
 casting(bill,[[-.207,-.176],[-.228,-.188],[-.265,-.228],[-.282,-.246],[-.282,-.256],[-.241,-.235],[-.225,-.204]],.062,steel,.0031)
 for(let i=0;i<8;i++){
   const k=i/7
   rod(bill,[-.032,-.19-.052*k,-.23-.048*k],[.032,-.19-.052*k,-.23-.048*k],.00261,steel,4)
 }
 for(let k of [-1,1]){
  pipe(bill,[[k*.027,-.172,-.131],[k*.027,-.147,-.163],[k*.027,-.157,-.197],[k*.027,-.193,-.235]],.00191,steel,16,6)
 }
 pack(bill)
 return bill
}
export function toolBill(camera,skin){
 return eyeRig(camera,skin,toolCrown,true)
}
