import {rectrices} from './rectrices'
import {blueMacaw,downAzure} from './ararauna'
import {eyelid,blinkEyes,blinkAt} from './eyelid'
import {neckPath,neckPose,neckWeights} from './neck'
import {pose} from './posture'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {V,vec,TAU,PI,C,mix,tint,rng,mesh,mat,flat,group,oval,box,cyl,pipe,rod,ring,grid,stitch,pack,tex,canvasTex,dispose,imageTex} from './geo'
import {clamp} from './shared'
import {down} from './down'
import {sails} from './wings'
const ease=(a,b,v)=>{let k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const Y=V(0,1,0),ZAxis=V(0,0,1)
function levelHead(v){v.sub(V(-.00917,.5379,-.1545)).applyAxisAngle(ZAxis,-.195).applyAxisAngle(Y,-.101).add(V(0,.5379,-.1545));return v}
// The source was scanned in a three-quarter twist. Correct its narrow front
// silhouette at the tomia, add a soft crown, and keep the eyes on the socket.
function form(v){
 const {x,y,z}=v
 const skull=ease(.423,.539,y)
 const bill=ease(-.153,-.2,z)*ease(.413,.444,y)
 const face=ease(-.096,-.181,z)
 const brow=ease(.549,.587,y)
 const crown=1-ease(.017,.112,Math.abs(z+.14))
 const neck=ease(.271,.456,y)*ease(.557,.458,y)
 v.x=x*(1+.053*skull+.061*face*neck+.39*bill+.066*brow*face)
 v.y=y+.014*brow*crown*(1-.5*ease(.016,.058,Math.abs(x)))+.01*bill*ease(.484,.431,y)
 v.z=z-.006*skull*face-.0054*brow-.006*bill*ease(.521,.464,y)+.004*neck
 // The scan has the neck craned over one shoulder. Move only the root
 // of the neck back to the midpoint. Do not shear the eye or the beak.
 const shoulder=ease(.31,.419,y)*ease(.537,.456,y)*ease(-.195,-.129,z)
 v.x+=.0185*shoulder-.007*ease(.32,.21,y)*ease(.06,.13,z)
 const nape=ease(.513,.561,y)*ease(-.19,-.131,z)
 v.z+=nape*.0078*ease(-.119,-.037,z)
 v.x*=1+.069*nape
 // Fill the crop and keel, and blend the abdomen into the feathered thighs.
 const crop=ease(.125,.309,y)*ease(.459,.309,y)*ease(.078,-.052,z)
 const keel=ease(.132,.231,y)*ease(.412,.211,y)*ease(.136,.045,Math.abs(x))
 const full=1-.769*ease(.033,.109,Math.abs(x))
 v.z-=.029*crop*full+.008*keel*ease(.078,-.044,z)
 v.y-=.013*keel*ease(.154,.012,z)
 if(z>.237){
  const t=z-.237,u=t/.158
  const s=t* Math.pow(1+u*u*u,-1/3)
  const root=ease(.012,.209,t)
  const h=.159-.774*t
  v.y=.159-.774*s+(y-h)*(1-.871*root)
  v.x*=1-.604*root
  v.z=.237+s
 }
 if(y<.09&&z<.105){
  const feet=ease(.09,.041,y)
  v.y+=feet*(-(x>0?.005:.005)+(x>0?.018:.023)*ease(.005,.079,-z))
  v.z+=feet*(x>0?.006:.002)
 }
 return v
}
let base,pending
const variants=new Map()
export function prepareBirds(){
 if(!pending){
   for(const name of ['sun','sunfb','love','lovefb','grey','greyfb','white','whitefb','wing']) imageTex('plumage/'+name+'.webp')
   pending=new GLTFLoader().loadAsync('plumage/scarlet.glb').then(gltf=>{
  base=gltf.scene.children[0]
  for(let o of [base.material.map,base.material.normalMap,base.material.metalnessMap]){
   if(!o)continue
   o.userData.shared=true;o.anisotropy=8
  }
  imageTex('plumage/wing.webp')
  return base
 }).catch(err=>{pending=null;throw err})
 }
 return pending
}
const dimensions=[
 // Scale, tail length, neck, breast width, head size, bill, wing span
 [.535,1,1,1,1,1,1],
 [.421,.71,.80,1.08,1.14,.71,.88],
 [.345,.25,.68,1.23,1.25,.64,.76],
 [.48,.45,.84,1.1,1.12,.82,.91],
 [.515,.64,.99,1.04,1.04,.88,.99]
]
// The two forward and two rear toes open on flat surfaces. Curl each
// digit around the cylinder in its local sagittal plane for a branch.
// Both the mesh and its shadow sample the same morph target.
function wrapDigits(geo,independent=false){
 const {position:p,normal:n}=geo.attributes
 const dp=new Float32Array(p.count*3),dn=new Float32Array(dp.length)
 const radius=independent?.051:.037
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),z=p.getZ(i),weight=ease(.049,.013,y)*ease(.11,.065,z)
  if(!weight)continue
  const center=independent?-.013:-.003
  const angle=(z-center)/(radius+.0102)
  const h=radius+.0002+y*.895
  const c=Math.cos(angle),s=Math.sin(angle)
  const u=n.getY(i),v=n.getZ(i)
  dp[i*3+1]=weight*(c*h-radius-y)
  dp[i*3+2]=weight*(s*h+center-z)
  dn[i*3+1]=weight*(u*(c-1)-s*v)
  dn[i*3+2]=weight*(s*u+(c-1)*v)
 }
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[new T.BufferAttribute(dp,3)]
 geo.morphAttributes.normal=[new T.BufferAttribute(dn,3)]
}
function geometry(b){
 if(variants.has(b))return variants.get(b)
 const [size,len,neck,bulk,cap,bill]=dimensions[b]
 const src=base.geometry,geo=new T.BufferGeometry()
 let pos=[],ns=[],ids=[],weights=[],natural=[],v=V(),norm=V(),pivot=V()
 const {position,normal}=src.attributes
 const rest=[]
 for(let j=0;j<position.count;j++){
  let x=position.getX(j),y=position.getY(j),z=position.getZ(j)
  let head=ease(.558,.707,y),neckTurn=ease(.582,.704,y)
  if(x>.078&&y>.64)neckTurn=Math.max(neckTurn,ease(.076,.118,x))
  let leg=ease(.425,.28,y)*ease(.13,.196,z),tail=ease(.142,-.115,z)
  let mouth=head*ease(.055,.108,x),jaw=mouth*ease(.732,.696,y)*ease(.149,.11,x)
  const shift=-.016+.022*ease(.46,.685,y)-.023*ease(.16,-.2,z)
  const ax=x-shift,az=z-.343
  const rot=-1.58*neckTurn
  // Bring the head, feet and spine back to a neutral pose before binding the skeleton.
  let X=-(ax*Math.cos(rot)+az*Math.sin(rot))
  let H=y-.223+leg*(x<0?-.009:.007)
  let Z=.265-(az*Math.cos(rot)-ax*Math.sin(rot)+.343)
  X*=mix(bulk,cap,head)
  X*=mix(1,bill,mouth)
  Z+=mouth*(1-bill)*Math.max(0,-Z-.092)
  H-=Math.max(0,y-.446)*(1-neck)*.84
  H+=head*(y-.687)*(cap-1)*.86
  H+=tail*(1-len)*(.345-y)
  Z-=tail*(1-len)*Math.max(0,.16-z)
  H+=leg*(1-bulk)*Math.max(0,y-.223)*.62
  if(b===2||b===3){Z-=ease(.4,.05,y-.1)*ease(.17,.016,z)*.01;X*=1+.12*tail}
  if(head>0){
   v.set(X,H,Z);v.lerp(levelHead(pivot.copy(v)),head)
   X=v.x;H=v.y;Z=v.z
  }
  form(v.set(X,H,Z));X=v.x;H=v.y;Z=v.z
  pos.push(X,H,Z)
  natural.push(X,y,Z)
  norm.fromBufferAttribute(normal,j).applyAxisAngle(Y,rot)
  norm.set(-norm.x,norm.y,-norm.z).applyAxisAngle(ZAxis,-.195*head).applyAxisAngle(Y,-.101*head)
  ns.push(norm.x,norm.y,norm.z)
  if(head>.42){
   jaw=ease(-.132,-.166,Z)*ease(-.224,-.178,Z)*ease(.512,.475,H)*ease(.434,.46,H)
   jaw=Math.min(jaw,head)
  }
  const nape=ease(-.131,-.039,Z)
  const whead=Math.max(mix(head,ease(.628,.766,y),nape),mouth,jaw),upper=whead-jaw,wleg=leg*(1-whead),wtail=tail*(1-whead-wleg)
  const rem=1-whead-wleg-wtail
  const fw=ease(.038,.108,Math.abs(X))*ease(.335,.18,z)*(1-whead-wleg-wtail)
  if(whead>.00001&&whead<.99999&&jaw<.0001){
   neckWeights(ids,weights,8,whead/(1-fw),1-fw,fw,X>=0?6:7)
  }else if(whead>.00001){
   ids.push(0,1,2,X>=0?6:7)
   weights.push(Math.max(0,1-whead-fw),upper,jaw,fw)
  }else{
   ids.push(0,X>=0?3:4,5,X>=0?6:7)
   weights.push(Math.max(0,1-wleg-wtail-fw),wleg,wtail,fw)
  }
 }
 for(let [key,a,n] of [['position',pos,3],['normal',ns,3],['skinWeight',weights,4],['resting',natural,3]])geo.setAttribute(key,new T.Float32BufferAttribute(a,n))
 geo.setAttribute('uv',src.attributes.uv)
 geo.setIndex(src.index);geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 wrapDigits(geo)
 geo.userData.shared=true;geo.computeBoundingSphere()
 variants.set(b,geo);return geo
}
function plumage(b,skin){
 const m=base.material.clone()
 m.metalness=.009;m.roughness=.77;m.normalScale.set(1.18,1.18)
 const molt=m.userData.molt={value:0}
 m.customProgramCacheKey=()=> skin?'scarlet-plumes':'macaw17-ag'
 m.onBeforeCompile=s=>{
  s.uniforms.molt=molt
  s.vertexShader='attribute vec3 resting; varying vec3 birdP; varying vec3 birdLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbirdP=resting;birdLocal=position;')
  s.fragmentShader='varying vec3 birdP; varying vec3 birdLocal;uniform float molt;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 raw=diffuseColor.rgb;
   float crimson=smoothstep(.027,.18,raw.r-max(raw.g*1.87,raw.b*1.6));
   float tarsus=(1.-smoothstep(.28,.43,birdP.y))*(1.-smoothstep(.082,.18,birdP.z));
   vec3 reds=raw*vec3(.798,.681,.746)+vec3(.012,.002,.002)*crimson;
   reds*=1.-.25*tarsus;
   float dark=smoothstep(.142,.73,raw.r);
   float throat=(1.-smoothstep(-.145,-.065,birdP.z))*(1.-smoothstep(.59,.71,birdP.y))*smoothstep(.46,.54,birdP.y);
   float keratin=(1.-smoothstep(-.2,-.151,birdP.z))*smoothstep(.42,.46,birdP.y)*(1.-smoothstep(.746,.78,birdP.y));
   float rim=smoothstep(.46,.61,birdP.y)*(1.-smoothstep(.66,.793,birdP.y));
   float depth=smoothstep(-.115,.01,birdP.z);
   float shadow=.689+.182*smoothstep(.386,.495,birdP.y)+.068*depth-.15*throat;
   vec3 shade=vec3(shadow)*(1.+.15*(dark-.5));
   diffuseColor.rgb=mix(raw,reds*shade,crimson);
   // In flight the shoulder coverts lift off the torso. Under them the
   // flanks are scarlet, shading to dark blue at the base of the tail.
   float cover=molt*smoothstep(.001,.062,max(raw.b*1.75,raw.g*2.46)-.22*raw.r)*(1.-smoothstep(.133,.29,birdP.z));
   cover*=smoothstep(.226,.381,birdP.y)*(1.-smoothstep(.565,.63,birdP.y));
   float lum=clamp(.83*max(raw.r,max(raw.b,raw.g))+.119*raw.g+.035,.07,1.);
   vec3 contour=mix(vec3(.762,.015,.011),vec3(.019,.075,.302),smoothstep(.102,.153,birdP.z));
   diffuseColor.rgb=mix(diffuseColor.rgb,contour*lum,cover);
   diffuseColor.rgb*=1.-.078*keratin+.039*rim;
   // Fine creases of the naked cheek radiating out from the eye. Using
   // rest-space coordinates prevents the pattern crawling with the blink.
   vec2 cheek=(birdLocal.zy-vec2(-.1606,.538))*vec2(.84,1.);
   float orbit=length(cheek);
   float paper=smoothstep(.22,.51,min(raw.g,raw.b))*smoothstep(.029,.041,abs(birdLocal.x));
   paper*=(1.-smoothstep(.032,.053,orbit))*(1.-smoothstep(-.134,-.097,birdLocal.z))*smoothstep(-.198,-.185,birdLocal.z);
   float grain=sin(1621.*cheek.x+247.*cheek.y)*cos(1322.*cheek.y-.7)+.31*cos(3187.*cheek.x+921.*cheek.y);
   float rings=orbit*(1610.-5520.*orbit)+sin(384.*cheek.x+cheek.y*66.)*.61+grain*.52;
   float wrinkles=pow(.5+.5*sin(rings),2.4);
   float closeup=1.-smoothstep(.0019,.0045,fwidth(orbit));
   vec3 ivory=mix(raw,vec3(.968,.885,.818),.19)*vec3(1.,.97,.948);
   ivory*=1.-closeup*wrinkles*vec3(.126,.273,.238);
   diffuseColor.rgb=mix(diffuseColor.rgb,ivory,paper);
   float tip=smoothstep(.518,.553,birdLocal.y)*(1.-smoothstep(-.21,-.184,birdLocal.z));
   diffuseColor.rgb*=1.-tip*.201;
   ${skin?'':blueMacaw}
   
   `)
 }
 return m
}
function eyeSocket(head,side){
 const pos=side<0?V(-.05249,.52956,-.15):V(.034,.54645,-.15914)
 form(levelHead(pos)).sub(head.position)
 const pivot=group(head,...pos.toArray())
 const normal=V(.91*side,.033,-.342)
 pivot.quaternion.setFromUnitVectors(V(0,0,1),normal.normalize())
 const map=tex('iris-amber',()=>canvasTex(192,192,c=>{
   let r=rng(9434)
   const grad=c.createRadialGradient(96,96,44,96,96,96)
   for(let [d,k] of [[0,'#181008'],[.1,'#82703e'],[.34,'#9e9066'],[.76,'#d5c994'],[.85,'#564934'],[1,'#27201c']])grad.addColorStop(d,k)
   c.fillStyle=grad;c.fillRect(0,0,192,192)
   for(let i=0;i<540;i++){
    let a=r()*TAU,d=48+r()*16,e=66+r()*18
    c.beginPath();c.strokeStyle=i%2?'#f3df9263':'#4027147a';c.lineWidth=r()*1.2
    c.moveTo(96+d*Math.cos(a),96+d*Math.sin(a));c.lineTo(96+e*Math.cos(a+.046),96+e*Math.sin(a+.046));c.stroke()
   }
   c.fillStyle='#0f0b09';c.beginPath();c.arc(96,96,51,0,TAU);c.fill()
 }))
 const geo=grid(40,9,(u,v)=>{
  let x=Math.cos(u*TAU)*v,y=Math.sin(u*TAU)*v
  return {p:[x*.00743,y*.00743,.00359-.00406*v*v],uv:[.5+.5*x,.5+.5*y]}
 },true)
 const lens=mesh(pivot,geo,mat(0xffffff,.21,.038,{map,side:T.DoubleSide}))
 lens.castShadow=false
 const glint=oval(pivot,-side*.00139,.0019,.00317,.00081,.00078,.00059,flat(0xfffcde,{toneMapped:false}),10)
 const rim=ring(pivot,0,0,-.00027,.00756,.00073,mat(0xbb9076,.86),32)
 const lid=eyelid(pivot,side,.00755,0xefc9ab,true)
 pivot.scale.setScalar(1.057)
 return {pivot,lens,rim,lid,glint}
}
function nare(head,k){
 const p=(k>0?V(.0178,.542,-.2097):V(-.0134,.5419,-.2098)).sub(head.position)
 const normal=V(.823*k,.057,-.567).normalize(),axis=V(.565*k,-.38,.817).normalize()
 const vertical=axis.clone().cross(normal).normalize().multiplyScalar(k)
 const geo=grid(28,11,(u,r)=>{
  const a=TAU*u,lateral=.0053*r*Math.cos(a),up=.00216*r*Math.sin(a)
  const depth=.00088+.00153*Math.exp(-((r-.65)**2)/.033)-.0026*(r**4)
  let s=tint(0x27130d,0x80503c,ease(.33,.613,r))
  s.lerp(C(0xe0c0a8),ease(.52,.75,r)).multiplyScalar(1-up*76)
  return {p:p.clone().addScaledVector(normal,depth).addScaledVector(axis,lateral).addScaledVector(vertical,up),c:s}
 },k<0)
 const hole=mesh(head,geo,mat(0xffffff,.74,0,{vertexColors:true,side:T.DoubleSide}));hole.castShadow=false
}
function joint(g,p){
 let o=new T.Bone()
 o.position.copy(p)
 g.add(o);o.userData.rest=p.clone()
 return o
}
export class Rig{
 constructor(g,b,skin=0){
  this.b=b;this.skin=skin
  this.obj=group(g);this.root=group(this.obj)
  const [scale,length,neck,bulk,cap,bill,span]=dimensions[b]
  this.root.scale.setScalar(scale)
  this.phase=Math.random()*TAU;this.clock=0;this.actions={};this.open=0;this.air=0
  const geo=geometry(b),paint=plumage(b,skin)
  let model=this.model=new T.SkinnedMesh(geo,paint)
  this.root.add(model)
  model.frustumCulled=false;model.castShadow=true;model.receiveShadow=true
  const trunk=this.trunk=joint(model,V())
  const neckPos=V(0,.424-(1-neck)*.154,-.068)
  const skull=this.head=joint(trunk,neckPos)
  const jaw=this.jaw=joint(skull,V(0,.075,-.081))
  this.feet=[joint(trunk,V(.075,.14,0)),joint(trunk,V(-.075,.14,0))]
  this.tail=joint(trunk,V(0,.18,.112))
  this.folds=[joint(trunk,V(.08,.313,-.008)),joint(trunk,V(-.08,.313,-.008))]
  this.vertebrae=neckPath(trunk,skull)
  const bones=[trunk,skull,jaw,...this.feet,this.tail,...this.folds,...this.vertebrae]
  const offsets=bones.map(j=>{
   let p=j.position.clone(),par=j.parent
   while(par?.isBone){p.add(par.position);par=par.parent}
   return new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z)
  })
  this.skeleton=new T.Skeleton(bones,offsets)
  model.bind(this.skeleton,new T.Matrix4())
  this.fringe=down(model,this.skeleton,paint.map)
  if(!skin)downAzure(this.fringe,paint.userData.molt)
  this.steer=rectrices(this.tail,skin)
  this.wings=[-1,1].map(s=>sails(this.root,b,s,span,skin))
  this.eyes=[eyeSocket(skull,-1),eyeSocket(skull,1)]
  nare(skull,1);nare(skull,-1)
  this.glance=[0,0,0];this.target=[0,0,0];this.next=0;this.blink=0
 }
 move(id,t){this.actions[id]=t}
 update(t,dt,fly,walk,fast,pitch,lean=0,gliding=0,landing=0,flight=null){
  let s=this.phase
  let {preen,nibble,restLeg,grip,balance,compression,stretch,stepX,stepZ,step,beat,peck,call,dance,spread,air:lift,flare,tilt,bank,bob,wingPitch,thrust,q}=pose(this,t,dt,fly,walk,fast,pitch,lean,gliding,landing,flight)
  this.model.morphTargetInfluences[0]=Math.max(grip,.995*lift*(1-flare))
  this.model.material.userData.molt.value=ease(.08,.772,spread)
  this.trunk.rotation.set(tilt,0,bank,'ZXY')
  const sway=bob*.608
  const crouch=(1-lift)*(.024+.013*grip-.023*peck+.006*this.walking)
  this.trunk.position.set(0,.235,0).sub(V(0,.235,0).applyQuaternion(this.trunk.quaternion))
  this.trunk.position.y+=sway-.006*balance-crouch
  this.trunk.position.x-=.039*restLeg
  this.trunk.position.z+=balance*(.017+.006*this.walking)+.014*grip
  this.head.position.copy(this.head.userData.rest)
  this.head.scale.setScalar(1.035)
  this.head.position.y-=.010*(1-lift)+(.016+.017*nibble)*preen
  this.head.position.z+=preen*(.025+.009*Math.sin(t*11))
  this.head.position.y+=-.67*(sway+.608*compression)*(1-lift)-peck*.065*(1-lift)+.019*call+thrust*.186
  this.head.position.z-=lift*.035+stretch*.564+step*.007+(.011+.042*balance)*peck
  this.head.quaternion.copy(q)
  neckPose(this.vertebrae,this.head)
  const y0=.235+.076*Math.cos(tilt)-.006*Math.sin(tilt)-crouch
  const z0=.076*Math.sin(tilt)+.006*Math.cos(tilt)
  this.jaw.rotation.x=.143-(call*(.514+.13*Math.sin(t*33))+peck*.369+.114*dance+.272*preen*nibble)
  const blink=blinkAt(this,t,peck)
  blinkEyes(this.eyes,blink)
  const inv=this.trunk.quaternion.clone().invert()
  for(let i=0;i<2;i++){
   let sign=i?1:-1,w=this.wings[i],leg=this.feet[i]
   const rest=leg.userData.rest, support=V(rest.x,0,0)
   const restFoot=Math.max(0,-sign*restLeg)
   let pace=sign*(step+beat*.496),lifted=Math.max(0,pace)
   const target=V(rest.x*(1-.543*restFoot)+sign*.051*stepX,.05*lifted+.143*restFoot,sign*.082*stepZ+.018*restFoot)
   const grounded=inv.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),pace*.136+.382*restFoot))
   const perch=target.sub(this.trunk.position).applyQuaternion(inv).sub(support.sub(rest).applyQuaternion(grounded))
   const airborne=new T.Quaternion().setFromAxisAngle(V(1,0,0),-1.021+1.903*flare)
   leg.quaternion.copy(grounded).slerp(airborne,lift)
   leg.position.copy(perch).lerp(rest.clone().add(V(0,.078-.082*flare,-.003-.031*flare)),lift)
   leg.scale.setScalar(1-.397*(1-flare)*lift-.168*restFoot)
   this.folds[i].rotation.z=i?.069*preen:0
   this.folds[i].scale.set(1-spread*.92,1-spread*.17,1-spread*.37)
   w.update(this.clock,spread,lift,wingPitch,bank,sway,this.glide,y0,z0,flare)
  }
  this.tail.rotation.y=.038*Math.sin(t*2.8+s)+lean*.21
  this.tail.rotation.x=(.258+.372*flare)*lift+.014*Math.cos(t*2.8+s)+peck*.187-.063*balance
  this.tail.scale.x=1+spread*(.057+.09*Math.abs(lean)+.17*flare)
  this.steer.morphTargetInfluences[0]=clamp(.033+spread*(.224+.534*Math.abs(lean)+.678*flare)+.13*this.walking+.224*dance,0,1)
 }
 dispose(){this.skeleton.dispose();for(let w of this.wings)w.dispose();dispose(this.obj)}
}

let claws
// The scaly feet are isolated from the source mesh and fitted to each tarsus.
export function footMesh(g,k,scale){
 if(!claws){
  let s=base.geometry,{position:p,normal:n,uv}=s.attributes,ix=s.index.array
  let used=new Map(),xyz=[],ns=[],tc=[],ind=[]
  for(let i=0;i<ix.length;i+=3){
   let a=ix.slice(i,i+3)
   if(a.some(j=>p.getX(j)>.0||p.getY(j)>.277||p.getZ(j)<.173))continue
   for(let j of a){
    if(!used.has(j)){
     used.set(j,used.size)
     let x=p.getX(j)+.082,y=p.getY(j)-.235,z=.252-p.getZ(j)
     y+=ease(.054,.031,y)*(.018*ease(-.005,.086,-z)-.0012)
     xyz.push(-x,y,z);ns.push(-n.getX(j),n.getY(j),-n.getZ(j));tc.push(uv.getX(j),uv.getY(j))
    }
    ind.push(used.get(j))
   }
  }
  claws=new T.BufferGeometry();claws.setIndex(ind)
  for(let [k,a,n] of [['position',xyz,3],['normal',ns,3],['uv',tc,2]])claws.setAttribute(k,new T.Float32BufferAttribute(a,n))
  wrapDigits(claws,true);claws.userData.shared=true
 }
 let m=base.material.clone();m.normalScale.set(.93,.93);m.metalness=.05
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float sc=dot(diffuseColor.rgb,vec3(.4,.47,.13));diffuseColor.rgb=vec3(.864,.693,.59)*sc;
 `)}
 const foot=mesh(g,claws,m);foot.scale.set(k*scale,scale,scale)
 return foot
}
