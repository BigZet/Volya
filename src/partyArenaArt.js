import * as T from 'three'
import {group,oval,rod,cyl,box,ring,lathe,pipe,mesh,mat,flat,grid,pack,tex,rng,canvasTex,V,C,dispose} from './geo'
import {gameColors} from './partyRules.js'
import {tau,foodAt,shotPos,balloonPos} from './partyArena.js'
import {lerp,clamp,unit,delta} from './partyTracks.js'

const gold=0xffc555,ivory=0xfff4ca,ink=0x26353d
const cloth=[0xff7b57,0x72e4d0,0xffdb6b,0xeaf0ec,0x3597b7]
const letter=[0xf7a527,0xe83b30,0x1084d0]
const tiny=0x4d301d
export function displayProp(g){
 g.traverse(x=>{x.castShadow=false;x.receiveShadow=false})
 return g
}
// The cord follows a smooth sag between flagpoles. Each fabric triangle
// has a turned-back hem and a slight ripple so it also reads from below.
export function pennants(parent,arena,over=false){
 const root=group(parent),b=arena.bounds,s=arena.scale
 const h=over?arena.high:Math.min(arena.high,arena.center[1]+.911*s)
 const corners=[[b[0],h,b[2]],[b[3],h,b[2]],[b[3],h,b[5]],[b[0],h,b[5]]]
 const cord=mat(0x594229,.76,.01),fabric=cloth.map(c=>mat(c,.75,.015,{side:T.DoubleSide}))
 for(let i=0;i<corners.length;i++){
  const start=corners[i],end=corners[(i+1)%4]
  const n=i%2===0?14:10
  function get(t){
   const p=lerp(start,end,t)
   p[1]-=s*(.108+.17*Math.sin(i+1)**2)*Math.sin(t*Math.PI)
   return p
  }
  pipe(root,Array.from({length:11},(_,j)=>get(j/10)),.006*s,cord,14,5)
  const [x,y,z]=start
  if(!arena.id){
   rod(root,start,[x,b[4]+.15,z],.009,cord,8)
   cyl(root,x,b[4]-.027,z,.044,.054,cord,10)
  }else{
   const base=b[1]-.45
   rod(root,start,[x,base,z],.011*s,cord,10,.029*s)
   cyl(root,x,base+s*.133,z,.147*s,.204*s,0xf3ae34,13,.113*s)
   cyl(root,x,base+s*.146,z,.152*s,.046*s,ivory,13)
  }
  oval(root,x,y+.039*s,z,.045*s,.054*s,.045*s,gold,9)
  for(let j=0;j<n;j++){
   const direction=i===0||i===3?1:-1
   const surface=grid(4,3,(u,v)=>{
    const t=(j+.5+(u-.5)*(.756-.752*v))/n
    const p=get(t),puff=(Math.cos(u*tau)-.72*Math.sin(t*16))*.024*v
    p[1]-=v*s*(.181+.064*Math.cos(j)**2)
    p[i%2===0?2:0]+=s*direction*(v*.056+puff)
    return p
   })
   mesh(root,surface,fabric[(j+3*i)%5])
  }
 }
 return displayProp(pack(root))
}
function willow(){
 const map=tex('party wicker',()=>canvasTex(512,128,(c,w,h)=>{
  // A shared weave, lit by the scene through the same map's height field.
  const r=rng(7162)
  c.fillStyle='#643e23';c.fillRect(0,0,w,h)
  const band=(x,y,len,wide,up,seed)=>{
   c.save();c.translate(x,y);if(up)c.rotate(Math.PI/2)
   const shade=c.createLinearGradient(0,-wide/2,0,wide/2)
   const from=['#c88245','#b8783d','#c08754','#98632d'][seed]
   for(let [t,col]of [[0,'#53351f'],[.11,'#935d36'],[.3,'#ffc985'],[.5,from],[.83,'#92532a'],[1,'#5a321d']])shade.addColorStop(t,col)
   c.fillStyle=shade;c.beginPath()
   c.roundRect(-len/2,-wide/2,len,wide,wide*.31);c.fill()
   for(let k=0;k<6;k++){
    c.fillStyle=k%2?'#451c142e':'#ffe2a04b'
    c.fillRect(-len*.46+r()*len*.24,r()*wide-wide*.5,len*(.2+r()*.46),.45+r()*.39)
   }
   c.restore()
  }
  for(let i=0;i<32;i++)band(i*16+8,h/2,h+34,12,true,i%4)
  for(let i=-1;i<33;i++)for(let j=0;j<8;j++)if((i+j)%2)band(i*16+8,j*16+8,24,16,false,Math.floor(r()*4))
  c.fillStyle='#5f290e40';c.fillRect(0,0,w,7);c.fillRect(0,h-8,w,8)
 }))
 return mat(0xffebcb,.782,.008,{map,bumpMap:map,bumpScale:.0039})
}
export function basket(parent,cookies=true){
 const root=group(parent),r=.206,h=.217
 const side=willow(),rope=0xd4a369
 cyl(root,0,0,0,r*.69,h,side,28,r)
 for(let i=0;i<8;i++){
  const a=tau*i/8,x=Math.sin(a),z=Math.cos(a)
  rod(root,[x*r*.674,-h/2,z*r*.674],[x*r,h/2,z*r],.009,rope,5)
 }
 for(let k of [0,1,5,6])ring(root,0,h*(k/6-.5),0,r*(.69+.31*k/6),k===6?.016:.007,k%2?0xc08548:0xc7955e,22).rotation.x=Math.PI/2
 for(let sign of [1,-1]){
  const q=Array.from({length:81},(_,i)=>{
   let a=i/81*tau,t=a*18,r0=r+.016*sign*Math.cos(t)
   return [r0*Math.sin(a),h*.491+.016*sign*Math.sin(t),r0*Math.cos(a)]
  })
  pipe(root,q,.0047,0xf3c585,93,5,true)
 }
 if(cookies){
  pipe(root,[[-r,0,0],[-r,.24,0],[0,.38,0],[r,.24,0],[r,0,0]],.016,rope,13,6)
  for(let j=0;j<5;j++){
   const ang=.69+j*tau/5,x=.123*Math.sin(ang),z=.113*Math.cos(ang),height=.115+.037*Math.sin(ang)
   const toast=group(root,x,height,z)
   toast.rotation.set(.13*Math.cos(ang),ang+.39,.27*Math.sin(ang))
   box(toast,0,0,0,.142,.161,.068,0xbc6221,.022)
   box(toast,0,0,0,.116,.136,.071,0xf5bb72,.017)
   for(let k=0;k<6;k++)oval(toast,.039*Math.sin(k*4.41),.051*Math.sin(k*1.55),.036,.005,.005,.003,0xb7672f,6)
  }
  // Red checked linen and a little ivory cross for the healing pickup.
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   let yaw=.184*i
   box(root,Math.sin(yaw)*.203,.02+j*.032,Math.cos(yaw)*.203,.039,.033,.008,i===0||j===0?ivory:(i+j)%2?0xb11f27:0xd74034).rotation.y=yaw
  }
 }
 return root
}
function tabby(parent,k){
 const root=group(parent,0,.155,0),fur=[0xd8792e,0x606269,0xffebc1][k],stripe=[0x9a4327,0x31343e,0x914f34][k]
 const ear=(x,inner=false)=>{
  const r=inner?.033:.055,y=inner?.149:.151
  const piece=cyl(root,x,y,inner?.078:.041,r,inner?.084:.121,inner?0xffad98:fur,5,.002)
  piece.rotation.z=-Math.sign(x)*.204
 }
 for(let x of [-.103,.103]){ear(x);ear(x,true)}
 // Tiny paper bandit. Ears, mask and paws all have real thickness.
 oval(root,0,.022,0,.172,.144,.149,fur,22)
 for(let i=-1;i<=1;i++)oval(root,.042*i,.131,.059,.012,.041,.011,stripe,9).rotation.x=-.457
 for(let side of [-1,1]){
  oval(root,.072*side,.04,.115,.085,.052,.036,ink,16).rotation.z=side*.199
  oval(root,.066*side,.048,.148,.029,.032,.013,ivory,14)
  oval(root,.061*side,.047,.158,.015,.021,.008,0x151421,12)
  oval(root,.055*side,.055,.166,.006,.008,.004,ivory,8)
  oval(root,.03*side,-.01,.144,.041,.029,.017,ivory,13)
  oval(root,side*.128,-.037,.15,.044,.045,.05,fur,13)
  oval(root,side*.128,-.055,.167,.041,.034,.042,ivory,13)
  for(let k=0;k<3;k++){
   rod(root,[side*.047,-.01,.161],[side*.177,.021-k*.023,.151],.0022,tiny,4)
   let x=side*.129+(k-1)*.015
   rod(root,[x,-.054,.205],[x,-.069,.201],.0018,stripe,4)
  }
 }
 oval(root,0,.006,.161,.018,.012,.013,0x992c29,9)
 oval(root,0,-.037,.14,.021,.012,.012,tiny,9)
}
function skyCat(parent,k){
 const root=group(parent),bag=group(root,0,-.468,0)
 basket(bag,false);tabby(bag,k)
 // The basket hangs below the target centre. Use two loops to tie it.
 const rope=0x7c562b
 for(let side of [-1,1])for(let z of [-1,1])rod(root,[side*.14,-.39,z*.14],[side*.052,-.172,z*.031],.005,rope,6)
 cyl(root,0,-.218,0,.031,.051,letter[k],9,.008)
 const env=new T.MeshPhysicalMaterial({color:letter[k],roughness:.19,metalness:.06,clearcoat:.65,clearcoatRoughness:.18})
 const poly=lathe(root,0,0,0,[[0,-.208],[.046,-.19],[.099,-.159],[.147,-.102],[.182,-.03],[.19,.057],[.173,.139],[.132,.19],[.08,.222],[.04,.232],[0,.234]],env,24)
 // Paint a softbox-shaped reflection and a gold patch on the reinforced one.
 oval(root,-.081,.137,.129,.027,.045,.009,0xffefb2,11).rotation.set(-.6,-.411,-.199)
 if(k===1){
  for(let y of [-.03,.018])ring(root,0,y,0,.19,.009,0xd18d2c,21).rotation.x=Math.PI/2
  box(root,0,.001,.191,.074,.093,.013,0xeeba54,.009)
  oval(root,0,.007,.202,.018,.022,.006,ink,10)
 }
 if(k===2)for(let side of [-1,1]){
  oval(root,.211*side,.017,.012,.087,.029,.044,ivory,12).rotation.z=side*.483
 }
 displayProp(pack(root));root.visible=false
 return root
}
function sphereShield(parent){
 const paint=new T.ShaderMaterial({
  uniforms:{pulse:{value:.42},color:{value:C(0x44e8ff)}},side:T.FrontSide,transparent:true,depthWrite:false,
  vertexShader:`varying float vEdge;
   void main(){vec4 pos=modelViewMatrix*vec4(position,1.);
   vEdge=1.-max(0.,dot(normalize(-pos.xyz),normalize(normalMatrix*normal)));
   gl_Position=projectionMatrix*pos;}`,
  fragmentShader:`uniform float pulse;uniform vec3 color;varying float vEdge;
   void main(){gl_FragColor=vec4(color,pulse*(.032+pow(vEdge,2.34)));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`
 })
 const orb=mesh(parent,new T.SphereGeometry(1,30,17),paint)
 orb.visible=false;orb.castShadow=false;orb.receiveShadow=false
 return orb
}
function kernel(){
 // A tapered, two-sided hull with a pale ridge. The tint comes from each
 // pilot's instance colour, so all the projectiles still cost one draw.
 const geo=new T.SphereGeometry(1,14,9),p=geo.attributes.position
 const ink=new T.BufferAttribute(new Float32Array(p.count*3),3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const spine=.92-.285*y-.13*y*y
  p.setXYZ(i,x*spine,y,z*spine*.621)
  const value=.42+.18*(1-y*y)+.35*(.5+.5*Math.cos(Math.atan2(x,z)*6))**2
  ink.setXYZ(i,value,value*.96,value*.91)
 }
 geo.setAttribute('color',ink);geo.computeVertexNormals()
 return geo
}
export class BattleArt{
 constructor(view){
  this.view=view;this.m=view.m;this.field=view.field;this.swarm=view.swarm
  const root=this.root=group(this.m.group)
  this.bubbles=new Map();this.seeds=new Map();this.cats=new Map();this.spare=[[],[],[]]
  this.pulse=[]
  this.flag=pennants(root,this.field,true)
  this.treat=displayProp(pack(basket(root)))
  this.treat.scale.setScalar(this.field.scale*.97)
  const n=128
  this.kernels=new T.InstancedMesh(kernel(),mat(0xffffff,.572,.025,{vertexColors:true,emissive:0xffc476,emissiveIntensity:.106}),n)
  this.streaks=new T.InstancedMesh(new T.CylinderGeometry(.66,.01,1,5),flat(0xffffff,{transparent:true,opacity:.69,depthWrite:false,blending:T.AdditiveBlending}),n)
  for(let mesh of [this.kernels,this.streaks]){
   mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false
   root.add(mesh)
  }
  this.axis=V(0,1,0);this.tmp=new T.Object3D()
 }
 event(e){
  if(e.what==='shots'){
   const who=this.m.a.members.find(x=>x.id===e.bullets[0].owner),color=C(gameColors[who?.place||0])
   for(let shot of e.bullets)this.seeds.set(shot.id,{...shot,color:shot.gold?C(0xfffa5e):color})
  }
  if(['impact','dud'].includes(e.what))this.seeds.delete(e.id)
  if(e.what==='gust'){
   let o=this.pulse.find(p=>!p.visible)
   if(!o){o=sphereShield(this.root);this.pulse.push(o)}
   o.position.fromArray(e.p);o.visible=true;o.userData.at=e.at;o.userData.range=e.range
  }
 }
 seedsAt(now){
  const t=this.tmp,arena=this.field,s=arena.scale
  let j=0
  for(let [id,k] of this.seeds){
   let age=now-k.at
   if(age>1920){this.seeds.delete(id);continue}
   if(age<6||j>=128)continue
   let q=shotPos(arena,k,now),past=shotPos(arena,k,now-77)
   if(q[1]<arena.bounds[1]-.07){this.seeds.delete(id);continue}
   const v=V(...delta(q,past)),length=v.length(),eye=this.m.g.cam.position
   const d=Math.hypot(eye.x-q[0],eye.y-q[1],eye.z-q[2])
   const amount=Math.min(s,.71+d*.165)*(k.gold?.032:.022)
   t.quaternion.setFromUnitVectors(this.axis,v.normalize())
   t.position.fromArray(q);t.scale.set(amount,amount*2.1,amount)
   t.updateMatrix();this.kernels.setMatrixAt(j,t.matrix);this.kernels.setColorAt(j,k.color)
   t.position.fromArray(lerp(q,past,.5));t.scale.set(amount*.72,length,amount*.72)
   t.updateMatrix();this.streaks.setMatrixAt(j,t.matrix);this.streaks.setColorAt(j,k.color)
   j++
  }
  for(let mesh of [this.kernels,this.streaks]){
   mesh.count=j;mesh.visible=j>0
   if(j){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  }
 }
 update(now){
  const {a,g}=this.m,d=a.data
  const s=this.field.scale
  this.treat.visible=this.swarm||now>=d.treatAt
  if(this.treat.visible){
   this.treat.position.fromArray(foodAt(this.field,now))
   this.treat.rotation.set(.06*Math.sin(now*.004),now*.001,.055*Math.cos(now*.0025))
  }
  this.seedsAt(now)
  if(this.swarm){
   for(let [id,o]of this.cats){
    if(d.balloons.some(x=>x.id===id))continue
    o.visible=false;this.spare[o.userData.kind].push(o);this.cats.delete(id)
   }
   for(let b of d.balloons){
    let o=this.cats.get(b.id)
    if(!o){
     o=this.spare[b.kind].pop()||skyCat(this.root,b.kind)
     o.visible=true;o.userData.kind=b.kind;this.cats.set(b.id,o)
    }
    o.position.fromArray(balloonPos(this.field,b,now))
    o.rotation.y=Math.atan2(g.cam.position.x-o.position.x,g.cam.position.z-o.position.z)
    o.rotation.z=Math.sin(now*.002641+b.id)*.103
    o.scale.setScalar(s*(b.kind===1?b.hp===2?1.13:.91:1)*(.5+.5*clamp((now-b.since)/550)))
   }
   for(let o of this.pulse)if(o.visible){
    const t=clamp((now-o.userData.at)/780)
    o.scale.setScalar(o.userData.range*(1-(1-t)**2))
    o.material.uniforms.pulse.value=1.05*(1-t)
    if(t>=1)o.visible=false
   }
  }else{
   for(let [id,o]of this.bubbles)o.visible=false
   for(let u of a.members){
    if(u.bubble<=now||u.left||u.offline||u.id===g.id&&!g.flight.subject)continue
    const b=this.view.actors.actor(u.id)
    if(!b)continue
    let o=this.bubbles.get(u.id)
    if(!o){o=sphereShield(this.root);this.bubbles.set(u.id,o)}
    o.visible=true;o.position.copy(b.obj.position);o.position.y+=.172
    o.scale.setScalar(Math.max(.366,this.field.hit*1.45))
    o.material.uniforms.pulse.value=1+.33*Math.sin(now*.019)
   }
  }
 }
 destroy(){this.kernels.dispose();this.streaks.dispose()}
}
