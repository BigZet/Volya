import * as T from 'three'
import {V,PI,TAU,group,mat,flat,cyl,mesh,ring,pipe,box,oval,ao,glow,pack,rng} from './geo'
import {smooth,curved,circ,disk} from './details'
import {bound,ease,flatGap,heading,shortest,parcelAt} from './raidRules.js'
import {floorAt} from './raidRoad.js'
import {yarnAt} from './raidYarn.js'
const {cos,sin,abs}=Math

// Reuse the apartment's CC0 tabby and its fur map. Its standing scan is
// oriented diagonally. Bind it in a forward-facing frame with individual
// limbs, a mobile shoulder belt, an articulated neck and a balancing tail.
export function bindWatchman(root,source,m,showCap=true){
 const geo=source.geometry.clone()
 geo.userData={shared:false}
 geo.rotateY(.66489);geo.translate(.039,0,.024)
 const p=geo.attributes.position,skin=[],weights=[]
 const material=source.material.clone()
 material.userData={shared:false};material.roughness=.919
 const cat=new T.SkinnedMesh(geo,material),bones=[]
 const add=(parent,x,y,z)=>{
  const bone=new T.Bone()
  bone.position.set(x,y,z);parent.add(bone);bones.push(bone);return bone
 }
 const body=add(cat,0,.18,0),chest=add(body,0,.032,.069)
 const neck=add(chest,.003,.043,.039),head=add(neck,.019,.051,.052)
 const tail=add(body,.016,.047,-.164),tip=add(tail,.022,.104,-.037)
 const legs=[]
 for(let k=0;k<4;k++){
  const front=k<2,left=k%2===0
  const shoulder=add(front?chest:body,left?-.049:.051,front?-.019:.013,front?.044:-.112)
  const elbow=add(shoulder,0,-.093,front?-.005:-.027)
  const paw=add(elbow,0,-.076,front?.01:-.002)
  legs.push({shoulder,elbow,paw,front,left,rest:shoulder.position.y})
 }
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const front=z>.013,above=front?smooth((z-.039)/.056):smooth((-.021-z)/.067)
  const leg=above*(1-smooth((y-.096)/.137))
  const upper=smooth((z+.061)/.177)
  const fur=smooth((y-.222)/.096)*smooth((z-.058)/.068)
  const top=smooth((y-.261)/.068)
  const stripe=smooth((y-.214)/.091)*smooth((-.109-z)/.057)
  if(leg>.001){
   const k=(front?0:2)+(x<-.001?0:1),index=6+k*3
   const bottom=1-smooth((y-.024)/.046),arm=smooth((y-.066)/.065)
   skin.push(front?1:0,index,index+1,index+2)
   weights.push(1-leg,leg*arm,leg*(1-arm-bottom),leg*bottom)
  }else if(stripe>.001){
   const curve=smooth((y-.303)/.126)
   skin.push(0,4,5,0);weights.push(1-stripe,stripe*(1-curve),stripe*curve,0)
  }else{
   skin.push(0,1,2,3)
   weights.push((1-upper)*(1-fur),upper*(1-fur),fur*(1-top),fur*top)
  }
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const skeleton=new T.Skeleton(bones)
 cat.updateMatrixWorld(true);cat.bind(skeleton)
 cat.frustumCulled=false;cat.castShadow=cat.receiveShadow=true
 root.add(cat)
 // The scanned head looks about 55 degrees to its right. Accessories
 // follow the local face axis, then the neck turns it into the gait.
 const whiskers=group(head,.061,.022,.068),rand=rng(9137)
 whiskers.rotation.y=.928
 const hair=mat(0xffedc4,.44,.03,{transparent:true,opacity:.681})
 for(let sign of [-1,1])for(let i=0;i<5;i++){
  const x=(.016+rand()*.009)*sign,h=(rand()-.5)*.021
  curved(whiskers,[[x,h*.26,.002],[x*2.7,h,.009],[sign*(.09+rand()*.031),h*1.63-.01,.003]],k=>.00046-.00034*k,hair,7,5)
 }
 const collar=group(chest,.001,.076,.083)
 collar.rotation.x=.566
 circ(collar,0,0,0,.079,.0058,m.red,35)
 circ(collar,0,.004,0,.079,.0016,m.brass,35)
 const seal=group(chest,.006,.007,.142)
 ring(seal,0,.018,0,.009,.0019,m.brass,14)
 disk(seal,0,0,0,.016,.004,m.brass,20)
 disk(seal,0,0,.002,.013,.003,m.shell,18)
 for(const x of [-.005,.005])box(seal,x,0,.004,.0024,.012,.001,m.ivory)
 box(seal,0,.006,.004,.012,.0024,.001,m.ivory)
 const cap=group(head,.021,.091,.037)
 cap.visible=showCap
 cap.rotation.set(.072,.947,-.097,'YXZ');cap.scale.setScalar(.896)
 cyl(cap,0,.004,0,.044,.014,m.trim,24,.048)
 cyl(cap,0,.018,0,.052,.018,m.shell,24,.065)
 cyl(cap,0,.03,0,.063,.01,m.shell,24,.057)
 circ(cap,0,.011,0,.049,.0024,m.brass,22)
 oval(cap,0,.003,.036,.048,.004,.034,m.glass,20)
 disk(cap,0,.019,.058,.009,.004,m.brass,18)
 disk(cap,0,.019,.061,.006,.002,m.red,17)
 box(cap,0,.019,.063,.008,.003,.001,m.ivory)
 box(cap,0,.019,.063,.003,.008,.001,m.ivory)
 pack(cap)
 const pawShades=legs.map(()=>ao(root,0,.003,0,.082,.091,.519))
 let pace=0,walk=0,angle=0
 return {
  update(c,now,dt){
   const t=now*.001,moving=bound(c.v*1.83),stalking=c.phase==='watch',leap=c.phase==='leap',play=c.phase==='toy'
   const l=leap?bound((now-c.at)/(c.until-c.at)):0
   const flying=sin(l*PI)
   const returnShot=Math.sin(PI*bound(1-(now-(c.batted||0))/376))
   const impulse=c.phase==='bat'?bound(1-(now-c.at)/644):returnShot
   const ready=stalking?bound((now-c.at)/(c.until-c.at)):0
   const crouch=.022*ready+.009*impulse
   const side=flatGap(c.q,c.aim)>.14?bound(shortest(heading(c.q,c.aim)-c.yaw),-.49,.49):0
   angle=ease(angle,side,7,dt)
   pace=ease(pace,moving,13,dt)
   walk+=Math.min(.056,dt)*(Math.max(.19,c.v)*TAU/(c.v>1.17?.431:.333))
   const bob=.0042*sin(walk*2)*pace
   body.position.y=.18+bob-crouch+.0014*sin(t*3.122)
   body.rotation.z=.042*sin(walk)*pace-.073*angle
   body.rotation.x=.072*ready-.103*flying+.013*sin(walk*2)*pace
   chest.rotation.y=.133*angle+.021*sin(walk+.43)*pace
   chest.rotation.x=.087*ready+.131*impulse
   neck.rotation.y=-.183+.221*angle+.021*sin(t*1.98)
   neck.rotation.x=.045*cos(t*2.384)+.094*ready-.142*flying+(play?.131:.04)
   head.rotation.y=-.638+.538*angle-.162*cos(t*1.182)*(1-.611*pace)
   head.rotation.x=(play?.171:.024)+.035*sin(t*2.68)-.141*ready+.13*impulse
   head.rotation.z=.117*angle+.04*sin(t*2.24)
   tail.rotation.x=-.14-.331*pace+.065*cos(t*2.6)
   tail.rotation.z=.347*sin(t*2.817)+.121*cos(walk)*pace+.115*ready
   tip.rotation.x=.273*cos(t*2.442+.37)
   tip.rotation.z=.451*sin(t*3.647+.536)
   seal.rotation.z=.276*sin(walk+.734)*pace+.212*sin(t*2.671)
   for(let [i,b]of legs.entries()){
    const fore=b.front,phase=walk+(b.left===fore?0:PI)+(fore?0:.466)
    const transfer=Math.max(0,sin(phase)),length=.063*pace
    const stretch=fore?flying*-.69:flying*.44
    const grab=fore&&b.left?.729*impulse:0
    const theta=cos(phase)*length/.19+stretch-grab
    const bend=(fore?1:-1)*.477*transfer*pace
    b.shoulder.rotation.x=theta-bend*.42
    b.elbow.rotation.x=bend
    b.paw.rotation.x=-theta*.674-.231*bend
    b.shoulder.position.y=b.rest-bob-.197*(1-cos(theta))+.035*transfer*pace+crouch+.009*grab
    const shadow=pawShades[i]
    shadow.position.set(b.left?-.051:.048,.003,(fore?.129:-.143)-.173*sin(theta))
    shadow.material.opacity=.52*(1-transfer*.75)*(1-flying)
   }
  },
  dispose(){skeleton.dispose()}
 }
}
export function inspector(g,m,world){
 const root=group(g),model=group(root)
 const shade=ao(root,0,.003,0,.537,.768,.674)
 const warning=group(g)
 const fog=flat(0xff4b37,{transparent:true,opacity:.213,side:T.DoubleSide,depthWrite:false})
 mesh(warning,new T.CircleGeometry(.613,36),fog).rotation.x=-PI*.5
 const loop=circ(warning,0,.008,0,.604,.008,m.hot,41)
 const clock=circ(warning,0,.009,0,.542,.012,m.yellow,39)
 for(let i=0;i<12;i++){
  const a=TAU*i/12
  box(warning,.559*sin(a),.011,.559*cos(a),.021,.009,.071,m.hot).rotation.y=a
 }
 const toy=group(g)
 oval(toy,0,0,0,.061,.061,.061,m.red,15)
 const rand=rng(49198)
 for(let i=0;i<14;i++){
  const thread=ring(toy,0,0,0,.06,.0028,i%3?m.red:m.copper,18)
  thread.rotation.set(rand()*TAU,rand()*TAU,rand()*PI)
  thread.scale.y=.923+rand()*.094
 }
 pipe(toy,[[0,0,.05],[.02,-.036,.058],[.057,-.037,.071],[.075,-.061,.12],[.124,-.031,.118]],.004,m.red,12,6)
 pack(toy)
 const shadow=ao(g,0,0,0,.297,.244,.367)
 const path=group(g),ghosts=[]
 const outline=flat(0xff9f64,{transparent:true,opacity:.787,depthWrite:false})
 for(let i=0;i<17;i++)ghosts.push(oval(path,0,0,0,.014,.014,.014,outline,6))
 const endpoint=circ(path,0,0,0,.132,.007,m.yellow,31)
 const returnMark=circ(g,0,0,0,.141,.005,m.lamp,21)
 let puppet=null
 const previous=world.cat?.visible??true
 return {root,update(c,now,dt,preview){
  root.position.fromArray(c.q)
  root.rotation.y=c.yaw+PI
  if(!puppet&&world.catRig?.cat)puppet=bindWatchman(model,world.catRig.cat,m)
  if(world.cat&&puppet)world.cat.visible=false
  if(puppet)puppet.update(c,now,dt)
  const height=Math.max(0,c.q[1]-floorAt(c.q[0],c.q[2]))
  shade.position.y=.001-height
  shade.material.opacity=.538-height*.73
  const toyOn=c.play&&now<c.play.until
  toy.visible=shadow.visible=!!toyOn
  path.visible=!!preview
  if(preview){
   ghosts.forEach((v,i)=>{
    const u=(i+1)/18
    v.position.fromArray(yarnAt(preview,preview.start+u*preview.span))
    v.scale.setScalar(.78+.324*sin(now*.012-u*9.99))
   })
   endpoint.position.fromArray(preview.to);endpoint.position.y-=.036
  }
  returnMark.visible=!!(toyOn&&c.play.returning)
  if(toyOn){
   const play=c.play
   const k=bound((now-play.start)/play.span)
   const q=yarnAt(play,now)
   const flight=c.phase==='toy'&&flatGap(c.q,q)<.44
   toy.position.fromArray(q)
   toy.rotation.x=-k*7.42+(flight?.38*sin(now*.019):0)
   toy.rotation.z=2.41*k+.12
   shadow.position.set(q[0],floorAt(q[0],q[2])+.001,q[2])
   returnMark.position.copy(shadow.position);returnMark.position.y+=.018
   returnMark.scale.setScalar(1+.156*sin(now*.0097))
  }
  warning.visible=c.phase==='watch'||c.phase==='leap'
  if(warning.visible){
   warning.position.fromArray(c.aim);warning.position.y+=.012
   const f=c.phase==='watch'?bound((now-c.at)/(c.until-c.at)):1
   clock.scale.setScalar(Math.max(.037,1-f));loop.scale.setScalar(1+.049*sin(now*.026))
   fog.opacity=.097+.199*f
  }
 },dispose(){if(world.cat)world.cat.visible=previous;puppet?.dispose()}}
}
