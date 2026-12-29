import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,C,PI,TAU,grid,stitch,mesh,mat,flat,tex,textured,group,box,block,ring,rod,pipe,plane,cyl,oval,pack,glow,rng,ao} from './geo'
import {circ,disk,curved,profile,grain,tile} from './details'
import {clamp,curve,blend,wrap,heading,smoothAngle,ease,distance,along,add,drydock} from './diveRules'
import {resident} from './diveFishLogic'
import {drum,cleatRing} from './diveMaterials'
const {cos,sin,abs,pow,hypot,sqrt}=Math

// Radial profiles, from the lips to the caudal peduncle. The three
// channels are breadth, dorsum and ventral depth in survey units.
const forms=[
 {len:1.425,mouth:.033,eye:.133,iris:0xf4c26a,base:0xe25615,tip:0xffe6a1,
  ribs:[[.047,.04,.04],[.189,.163,.143],[.28,.302,.232],[.342,.414,.36],[.367,.476,.398],[.349,.458,.391],[.311,.4,.338],[.25,.331,.257],[.169,.23,.197],[.101,.142,.133],[.084,.089,.092]]},
 {len:1.198,mouth:.02,eye:.127,iris:0xe58b39,base:0x57524d,tip:0xd9bf83,
  ribs:[[.028,.036,.036],[.113,.101,.092],[.149,.261,.227],[.169,.438,.343],[.171,.542,.473],[.17,.548,.526],[.158,.487,.483],[.131,.349,.365],[.099,.213,.233],[.076,.12,.099],[.059,.078,.073]]},
 {len:1.031,mouth:.019,eye:.061,iris:0x8be4dd,base:0x46a1ba,tip:0xd7e9bc,
  ribs:[[.018,.023,.023],[.084,.086,.057],[.121,.144,.123],[.146,.181,.178],[.153,.208,.184],[.148,.201,.18],[.119,.174,.151],[.103,.14,.12],[.077,.104,.091],[.046,.062,.058],[.041,.051,.056]]},
 {len:1.194,mouth:.063,eye:.089,iris:0xb79571,base:0x7e142f,tip:0xf04736,
  ribs:[[.03,.026,.031],[.112,.109,.081],[.151,.168,.132],[.196,.251,.21],[.207,.275,.25],[.186,.269,.244],[.167,.25,.191],[.142,.214,.149],[.12,.166,.123],[.099,.141,.116],[.088,.133,.119]]},
 {len:1.363,mouth:-.08,eye:.067,iris:0xdac285,base:0x71533d,tip:0xd9bf86,
  ribs:[[.074,.039,.037],[.21,.119,.053],[.267,.209,.073],[.288,.274,.097],[.281,.329,.127],[.259,.317,.142],[.213,.276,.138],[.17,.199,.116],[.121,.149,.112],[.091,.102,.079],[.066,.079,.084]]}
]
function profileAt(row,v,j){
 const x=clamp(v)*10,k=Math.min(9,Math.floor(x)),f=x-k
 const a=row[Math.max(0,k-1)][j],b=row[k][j],c=row[k+1][j],d=row[Math.min(10,k+2)][j]
 return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
}
function point(form,u,t){
 const a=TAU*u,h=sin(a),side=cos(a),y0=(1-t)*form.mouth
 return [profileAt(form.ribs,t,0)*side,y0+h*profileAt(form.ribs,t,h>=0?1:2),form.len*(t-.5)]
}
const palettes=[
 [[252,240,182],[255,145,35],[201,64,9],[255,222,141]],
 [[240,235,194],[182,189,175],[91,92,76],[243,195,81]],
 [[233,218,191],[104,173,210],[10,56,89],[92,216,251]],
 [[247,105,73],[169,32,55],[25,74,128],[54,167,196]],
 [[227,211,167],[186,157,106],[81,76,45],[230,197,122]]
]
function pigments(i){
 return tile('dive/fish/'+i,(c,w,h)=>{
  const random=rng(1734+i),pixels=c.createImageData(w,h)
  const [low,mid,high,edge]=palettes[i]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const j=4*(y*w+x),u=x/w,v=1-y/h
   const highMix=clamp(v*1.94-.768),under=clamp(1.7-v*2.78)
   const ink=sin(23.31*u+1.345*cos(11.13*v))*.08+.07*cos(44.914*u-8.217*v)
   const f=.983+ink*.347+(random()-.5)*.064
   let band=0
   if(i===1){
    const freq=cos(TAU*(u*3.679+.124*(1-v)+.054*sin(v*5.287+u)))
    band=curve((freq-.233)*3.95)*(.826+.1*cos(v*9.5))
   }else if(i===4){
    const blot=cos(u*23.42+sin(v*9.41)+2.331*cos(v*12+u*5))+.61*sin(v*18.343-u*17.82)
    band=curve((blot-.693)*3.577)*clamp(v*3.4-.134)*.817
   }
   for(let b=0;b<3;b++){
    let p=blend(blend(mid[b],high[b],highMix),low[b],under)
    if(i===0){
     const pearl=curve((ink+.093*sin(7.46*u+v*5.14)-.106)*10.61)
     p=blend(p,[255,231,173][b],pearl*.417)
     p=blend(p,[255,162,28][b],clamp(1-u*5.23)*.684)
    }
    if(i===1)p=blend(p,edge[b],clamp(1-u*3)*v*.581)
    if(i===2){
     const stripe=v-.594-.043*cos(4.62*u)
     p=blend(p,[12,29,43][b],curve((.174-abs(stripe))/.06))
     p=blend(p,[248,25,48][b],curve((.429-v)*21.17)*curve((u-.391)*7.312))
     p=blend(p,[44,228,255][b],curve((.067-abs(stripe))/.024))
    }
    if(i===3)p=blend(p,edge[b],curve(v+.223*cos(11*u))*clamp(3*u-.413)*.613)
    p=blend(p,[33,39,39][b],band)
    pixels.data[j+b]=clamp(p*f,0,255)
   }
   pixels.data[j+3]=255
  }
  c.putImageData(pixels,0,0)
  // Scales overlap toward the tail. Their glints live on the lower arc.
  const rows=[17,22,12,16,11][i],cols=[31,29,38,34,27][i]
  const dx=w/cols,dy=h/rows
  for(let y=-1;y<rows+2;y++)for(let x=0;x<cols+1;x++){
   const u=(x+.423*(y%2))*dx,v=y*dy
   const a=clamp((u/w-.167)*8)
   c.strokeStyle='rgba(25,27,19,'+a*(.09+.217*random())+')';c.lineWidth=1.48
   c.beginPath();c.ellipse(u,v,.722*dx,.614*dy,0,-1.109,1.109);c.stroke()
   c.strokeStyle='rgba(254,244,198,'+a*(.099+random()*.538)+')';c.lineWidth=.93+random()
   c.beginPath();c.ellipse(u-1,v+2,.676*dx,.612*dy,0,-.864,.916);c.stroke()
  }
  for(let k=0;k<1172;k++){
   c.fillStyle=k%2?'rgba(26,41,38,.079)':'rgba(255,255,194,.327)'
   c.fillRect(random()*w,random()*h,.39+1.891*random(),.616+1.458*random())
  }
 },768,408)
}
function finMap(i){
 return tile('dive/rays/'+i,(c,w,h)=>{
  const f=forms[i],grad=c.createLinearGradient(0,h,0,0)
  grad.addColorStop(0,'#'+f.base.toString(16).padStart(6,'0')+'f9')
  grad.addColorStop(.64,'#'+f.tip.toString(16).padStart(6,'0')+'d6')
  grad.addColorStop(1,'#'+f.tip.toString(16).padStart(6,'0')+'84')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  const random=rng(78612+i)
  for(let j=0;j<21;j++){
   const x=j*w/20
   c.lineWidth=2.19;c.strokeStyle='#ffc18c81';c.beginPath();c.moveTo(x,h);c.lineTo(x+.079*h,0);c.stroke()
   c.lineWidth=1.671;c.strokeStyle='#39151370';c.beginPath();c.moveTo(x+2,h);c.lineTo(x+2.011+.079*h,0);c.stroke()
   for(let k=0;k<7;k++){
    const y=random()*h*.897
    c.fillStyle='#ffeda69a';c.fillRect(x+.079*(h-y),y,2.1,random()*3.341+.674)
   }
  }
 },512,192)
}
function bodyGeometry(f){
 const geo=stitch(grid(26,39,(u,v)=>{
  const p=point(f,u,v)
  return {p,uv:[v,.5+.491*sin(u*TAU)]}
 }),26,39)
 const index=[],weights=[],p=geo.attributes.position
 for(let j=0;j<p.count;j++){
  const t=p.getZ(j)/f.len+.5,w=curve((t-.186)/.429),q=curve((t-.485)/.465)
  index.push(0,1,2,0)
  weights.push(1-w,w*(1-q),w*q,0)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 return geo
}
function streamer(parent,f,i,m){
 const node=group(parent,0,0,.169*f.len)
 node.rotation.y=.03
 const length=[.806,.411,.332,.774,.484][i],spread=[.51,.326,.241,.553,.316][i]
 const bands=i===0?[-1,1]:[0]
 for(const s of bands){
  const tail=grid(21,8,(u,v)=>{
   const h=u*2-1,wave=cos(9.417*u)*.034+cos(28.613*u)*.019
   const edge=i===3?.686+.352*Math.sqrt(Math.max(0,1-h*h)):.57+.417*pow(abs(h),1.713)
   const z=length*v*(edge+wave),r=blend(f.ribs[10][1]*.926,spread,v)
   return [s*v*.164+.04*sin(v*PI*1.178)+wave*v*.424,h*r-.071*v+wave*v,z]
  })
  mesh(node,tail,m)
 }
 return node
}
function dorsal(root,i,m,s){
 const f=forms[i]
 const n=[.266,.631,.095,.417,.218][i],t0=i===1?.368:i===3?.291:.317
 const fin=grid(19,5,(u,v)=>{
  const t=t0+u*(.869-t0)
  const q=point(f,s===1?.25:.75,t),amount=pow(sin(u*PI),.481)
  const side=i===1?curve(1-Math.abs(u-.371)*1.639):amount
  q[1]+=s*(n*(s<0&&i!==1&&i!==3?.491:1)*v*side-.043)
  q[2]+=v*side*(i===1?.683:i===3?.416:.187)
  q[0]+=(sin(u*18.416)+.51*sin(19.442*u))*v*.023
  return q
 })
 return mesh(root,fin,m)
}
function portrait(root,i,m,f){
 const shell=group(root),lip=group(root,0,f.mouth,-.5*f.len),flippers=[],gills=[]
 const nose=mat(0x26161b,.46,.17),rim=mat(f.base,.47,.12),iris=mat(f.iris,.264,.216)
 const pupil=mat(0x0b1215,.167,.073),spark=flat(0xfff8ca)
 const eyeR=[.064,.052,.044,.048,.051][i]
 const x=profileAt(f.ribs,.146,0)*.881
 for(let s of [-1,1]){
  const eye=group(shell,s*x,f.eye,-.354*f.len)
  eye.rotation.y=s*2.04
  oval(eye,0,0,0,eyeR*1.134,eyeR*1.153,eyeR*.633,nose,16)
  oval(eye,0,0,eyeR*.14,eyeR*1.03,eyeR,eyeR*.596,iris,15)
  oval(eye,0,0,eyeR*.484,eyeR*.703,eyeR*.746,eyeR*.413,pupil,15)
  oval(eye,-eyeR*.256,eyeR*.426,eyeR*.826,eyeR*.202,eyeR*.138,eyeR*.081,spark,9)
  oval(eye,eyeR*.346,eyeR*.137,eyeR*.833,eyeR*.091,eyeR*.064,eyeR*.053,spark,7)
  const gill=group(root,0,0,0),pts=[]
  for(let j=0;j<=8;j++){
   const u=j/8
   const v=.202+.072*sin(u*PI)
   const a=.143-.311*u
   const p=point(f,a,v);p[0]=(p[0]+.003)*s
   pts.push(p)
  }
  const shade=mat(C(f.base).lerp(C(0x714939),.51),.593,.028)
  curved(gill,pts,t=>.0014+.004*sin(PI*t),shade,12,5)
  gills.push(gill)
  const flap=group(root,s*.923*profileAt(f.ribs,.289,0),-.037,-.206*f.len)
  const fin=mesh(flap,grid(9,7,(u,v)=>{
   const d=(u-.5)*2
   return [s*v*(.167+.074*sin(u*PI)),v*(d*.123-.108),v*(.387-.106*d*d)]
  }),m)
  flippers.push(flap)
  if(i===1)curved(shell,[[.079*s,-.202,-.173],[.088*s,-.532,-.087],[.114*s,-.74,.092],[.153*s,-.981,.527]],t=>.014*(1-.833*t),iris,12,5)
  if(i===4)for(let k=0;k<2;k++)
   curved(shell,[[.046*s,-.077,-.68],[.147*s,-.104,-.767],[.261*s,-.128,-.732+.16*k],[s*(.337-.071*k),-.176,-.743+.28*k]],t=>.009*(1-.68*t),rim,9,5)
 }
 const r=f.ribs[0][0]
 oval(lip,0,0,-.006,.96*r,.028,.008,nose,13)
 const chin=ring(lip,0,0,-.011,.033,.009,rim,17)
 chin.scale.set(1.256*r/.033,.896,1)
 pack(shell)
 return (t,speed)=>{
  const breathing=(i===0?.81:.613)+.173*sin(t*5.81)
  lip.scale.y=breathing
  for(let k=0;k<2;k++){
   const s=k===1?1:-1
   gills[k].rotation.y=s*.033*(1+sin(t*5.81+.35))
   flippers[k].rotation.y=s*(.096+.269*sin(t*(7.19+speed*.16)+k*.727))
   flippers[k].rotation.x=-.113+.121*cos(t*4.771+k)
  }
 }
}
function specimen(parent,i){
 const f=forms[i],root=group(parent)
 const scales=mat(0xffffff,i===2?.32:.447,.127,{map:pigments(i)})
 const membrane=mat(0xffffff,.391,.048,{map:finMap(i),side:T.DoubleSide,transparent:true,opacity:.957,depthWrite:false,alphaTest:.16})
 membrane.forceSinglePass=true
 const body=new T.SkinnedMesh(bodyGeometry(f),scales)
 body.castShadow=body.receiveShadow=true
 root.add(body)
 const head=new T.Bone(),stomach=new T.Bone(),tail=new T.Bone()
 stomach.position.z=-.131*f.len;tail.position.z=.462*f.len
 body.add(head);head.add(stomach);stomach.add(tail)
 const skeleton=new T.Skeleton([head,stomach,tail])
 body.updateMatrixWorld(true)
 body.bind(skeleton)
 const dorsalFrame=group(stomach,0,0,.131*f.len)
 dorsal(dorsalFrame,i,membrane,1)
 dorsal(dorsalFrame,i,membrane,-1)
 const fin=streamer(tail,f,i,membrane)
 const face=portrait(head,i,membrane,f)
 let pulse=i*1.804
 return {root,head,
  swim(t,dt,v){
   pulse+=dt*(4.986+Math.min(3,v)*2.917)
   head.rotation.y=.024*sin(pulse+.226)
   stomach.rotation.y=.139*sin(pulse-1.071)
   tail.rotation.y=.238*sin(pulse-2.226)
   fin.rotation.y=.331*sin(pulse-3.186)
   fin.rotation.z=.046*sin(pulse*.63)
   face(t,v)
  },
  dispose(){skeleton.dispose()}
 }
}

export function keyChain(parent,m){
 const g=group(parent)
 ring(g,0,0,0,.104,.019,m.shine,18)
 box(g,0,-.254,0,.043,.353,.045,m.brass,.011)
 for(let i=0;i<2;i++)box(g,.059,-.401+i*.107,0,.099,.063,.046,m.brass,.009)
 for(let y of [-.173,-.219])circ(g,0,y,0,.037,.012,m.shine,10)
 const chain=group(g,0,.054,.021)
 chain.rotation.y=1.094
 ring(chain,0,.057,0,.076,.016,m.brass,14)
 pack(g)
 glow(g,0,-.106,0,.566,0xffd06a,.491)
 return g
}
function shoal(g){
 const forms=[],f={len:.643,mouth:0,ribs:[[.013,.011,.008],[.046,.043,.036],[.082,.071,.071],[.092,.101,.092],
  [.083,.106,.102],[.073,.099,.083],[.064,.076,.075],[.052,.059,.059],[.039,.044,.039],[.027,.023,.023],[.02,.024,.021]]}
 forms.push(grid(9,12,(u,v)=>{
  const up=sin(TAU*u)
  let c=C(0xd0d5aa).lerp(C(0x206b77),clamp(.441+up*.573))
  if(up<.499&&up>-.183)c=C(0x52d5ef)
  if(v>.553&&up<-.08)c=C(0xe55837)
  if(v>.075&&v<.226&&up>.17&&up<.726)c=C(0x162129)
  return {p:point(f,u,v),c}
 }))
 forms.push(grid(4,2,(u,v)=>({p:[0,(u-.5)*(.051+.167*v),.318+(.127+.107*abs(u-.5))*v],c:0xedad6a})))
 const geo=mergeGeometries(forms),material=mat(0xffffff,.412,.183,{side:T.DoubleSide,vertexColors:true})
 const fish=new T.InstancedMesh(geo,material,39)
 fish.castShadow=false;fish.frustumCulled=false;g.add(fish)
 const p=new T.Object3D(),r=rng(2192)
 const stations=Array.from({length:39},(_,i)=>({x:(r()-.5)*4.416,y:(r()-.5)*1.147,z:(r()-.5)*2.831,
  scale:.751+.383*r(),lag:r()*TAU,k:i<21?1:-1}))
 return t=>{
  for(let i=0;i<stations.length;i++){
   const {x,y,z,scale,lag,k}=stations[i]
   const a=t*.228*k+.008*i+lag*.056
   const h=k>0?11.237:8.671,b=k>0?.127:.214
   const dx=h*cos(a),dz=2.372*sin(a)
   const vx=-sin(a)*h,vz=cos(a)*2.481
   const j=sin(lag+t*1.761)*.117
   p.position.set(k*7.65+dx+x+j,(k>0?10.147:7.668)+.819*sin(a*1.43)+y+j,k>0?-4.466+dz+z:3.231+dz+z)
   const heading=Math.atan2(-k*vx,-k*vz)
   p.rotation.set(.081*cos(t*1.04+lag),heading+b*sin(t*9.137+lag),.136*sin(a),'YXZ')
   p.scale.setScalar(scale)
   p.updateMatrix();fish.setMatrixAt(i,p.matrix)
  }
  fish.instanceMatrix.needsUpdate=true
 }
}
export function school(g,m){
 const specimens=forms.map((_,i)=>specimen(g,i)),scatter=shoal(g)
 const pendant=keyChain(g,m)
 let lastPhase=''
 return {
  update(d,t,now,dt){
   const feast=d.phase==='feast'||d.phase==='result'
   const hunt=d.phase==='chase'
   pendant.visible=hunt
   scatter(t)
   for(let i=0;i<specimens.length;i++){
    const subject=specimens[i]
    const node=subject.root
    const focal=hunt&&d.answer[0]===i
    const fish=focal?d.fish:resident(i,t)
    if(!fish)continue
    let q=fish.q.slice(),yaw=fish.yaw
    if(feast){
     const a=t*.614+i*TAU/specimens.length
     const offset=now-d.at
     const p=add(drydock,[2.173+2.291*sin(a),.266+.642*sin(a*1.683),2.484*cos(a)])
     q=along(q,p,d.phase==='result'?1:curve((offset-i*217)/2734))
     yaw=Math.atan2(-cos(a),sin(a))
    }
    const jump=!lastPhase||focal&&lastPhase==='inquest'||distance(node.position.toArray(),q)>8.783
    node.position.lerp(V(...q),jump?1:1-Math.exp(-dt*12.761))
    node.rotation.set(fish.tilt||0,jump?yaw:smoothAngle(node.rotation.y,yaw,dt,10.384),.076*sin(2.717*t+i),'YXZ')
    subject.swim(t,dt,fish.speed||.622)
    if(focal){
     const form=forms[i]
     const p=subject.head.localToWorld(V(0,form.mouth-.153,-form.len*.506-.039))
     pendant.position.copy(p)
     pendant.rotation.set(.213*cos(t*4.812),yaw+.38,.211*sin(t*4.72)+.117,'YXZ')
    }
   }
   lastPhase=d.phase
  },
  dispose(){for(const v of specimens)v.dispose()}
 }
}
