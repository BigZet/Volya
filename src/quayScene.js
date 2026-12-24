import * as T from 'three'
import {V,group,grid,mesh,pipe,rod,oval,box,cyl,ring,pack,rng,TAU,PI,tex,canvasTex,mat,mix,tint,C,ao,flat} from './geo'
import {banks,fish,school,strike,range,powerAt,dropPoint,lakePoint,okNet,netCenter,tug} from './quayRules'
import {specimen} from './catchArt'
import {loadCharacter} from './worldActors'
import {clamp} from './shared'

const {sin,cos,max,min,sqrt,exp,abs,pow,hypot}=Math
const {damp}=T.MathUtils
const up=V(0,1,0)
function cone(o,a,b){
 o.position.lerpVectors(a,b,.5);o.scale.y=a.distanceTo(b)
 o.quaternion.setFromUnitVectors(up,V().subVectors(b,a).normalize())
}
function ellipse(g,r,thickness,color,opacity=.876){
 const q=ring(g,0,0,0,r,thickness,flat(color,{transparent:true,opacity,toneMapped:false,depthWrite:false}),56)
 q.rotation.x=PI/2
 return q
}
function patch(w,z){
 const o=group(w.live)
 const q=ellipse(o,1,.017,0xbbfff6,.796),p=ellipse(o,.93,.006,0xf5f3db,.738)
 const surf=group(o)
 const water=flat(0xdef8ef,{depthWrite:false,opacity:.772,transparent:true,toneMapped:false})
 for(let j=0;j<29;j++){
   let t=TAU*j/29,r=.7+.116*cos(j*4.142)
   let arc=oval(surf,r*sin(t),.007,r*cos(t),.049+sin(j)*.019,.006,.011,water,7)
   arc.rotation.y=t
 }
 const splashes=Array.from({length:9},(_,i)=>oval(o,0,0,0,.028,.03,.029,water,6))
 const dark=flat(0x0c393c,{transparent:true,depthWrite:false,opacity:.547})
 const shoal=Array.from({length:4},(_,i)=>{
  const a=group(o)
  oval(a,0,0,0,.173,.011,.051,dark,10)
  oval(a,-.154,0,0,.061,.007,.028,dark,7).rotation.y=.658
  oval(a,-.154,0,0,.061,.007,.028,dark,7).rotation.y=-.658
  return a
 })
 function paint(i,spot,t,over){
   o.visible=true
   o.position.fromArray(lakePoint(z,spot[0],spot[1],.024))
   o.scale.setScalar(spot[2])
   surf.rotation.y=.434*t
   q.scale.setScalar(.991+sin(t*3.1)*.016)
   q.material.color.setHex(over?0xffdc78:0x94e9f1)
   p.material.opacity=over?.981:.524
   for(let j=0;j<9;j++){
     let r=t*1.128+j*1.59+i,a=t+j*1.06,u=r%1
     splashes[j].position.set(.541*cos(a),u*(1-u)*.967-.051,.391*sin(a))
     splashes[j].scale.y=.028+.025*abs(1-2*u)
   }
   for(let [j,k] of shoal.entries()){
     let x=t*.87+TAU*j/4+i
     k.rotation.y=-x+.149*sin(t*8+j)
     k.position.set(.447*sin(x),-.032+.039*sin(3.65*t+j),-.388*cos(x))
   }
 }
 return {o,paint}
}
function bob(g){
 const b=group(g)
 const red=mat(0xd03018,.328),c=mat(0xfff3da,.37)
 oval(b,0,.078,0,.062,.103,.062,red,24)
 cyl(b,0,.037,0,.061,.036,c,24,.064)
 cyl(b,0,.206,0,.014,.178,0xf6eccc,12)
 cyl(b,0,.283,0,.0144,.062,0xde350f,12)
 cyl(b,0,.186,0,.0146,.031,0x303937,12)
 ring(b,0,.316,0,.012,.003,0x333734,12)
 pack(b)
 return b
}
function rodArt(w,bank){
 const base=group(w.live,...bank.deck)
 const wood=mat(0x996034,.729),carbon=mat(0x203434,.288,.218),metal=mat(0xb59970,.32,.724)
 const brass=mat(0xffc362,.313,.67),twine=mat(0xeecd9a,.714)
 const dark=mat(0x3e3a33,.662),green=mat(0x2e5446,.423,.224)
 const h=bank.sign
 const stand=group(base,.218*h,0,-.015*h)
 ao(stand,0,.002,0,.51,.52,.71)
 cyl(stand,0,.017,0,.099,.032,carbon,12,.113)
 cyl(stand,0,.11,0,.022,.241,metal,12)
 for(let a of [-1,1]){
   rod(stand,[0,.188,0],[0,.262,a*.064],.013,carbon)
   oval(stand,0,.263,.068*a,.014,.015,.016,twine,8)
 }
 pack(stand)
 const handle=group(base,.17*h,.241,-.003*h)
 cyl(handle,0,-.105,0,.024,.524,wood,21,.021)
 cyl(handle,0,-.104,0,.026,.083,carbon,16)
 for(let i of [-1,1]){
  cyl(handle,0,-.103+.042*i,0,.027,.007,metal,16)
  cyl(handle,0,-.091+.244*i,0,.026,.016,carbon,19)
 }
 for(let i=0;i<16;i++)ring(handle,0,i*.013-.341,0,.023,.0016,twine,12).rotation.x=PI/2
 const spool=group(handle,.003,-.099,.053*h)
 cyl(spool,0,0,0,.046,.057,dark,22).rotation.x=PI/2
 cyl(spool,0,0,0,.041,.062,metal,19).rotation.x=PI/2
 cyl(spool,0,0,.032*h,.037,.014,green,23).rotation.x=PI/2
 for(let j=0;j<7;j++){
  const r=TAU*j/7
  cyl(spool,sin(r)*.026,cos(r)*.026,.04*h,.005,.004,brass,9).rotation.x=PI/2
 }
 pack(handle)
 const crank=group(handle,.003,-.099,.095*h)
 box(crank,.027,0,0,.066,.009,.01,brass)
 cyl(crank,.063,0,.018*h,.01,.05,carbon,10).rotation.x=PI/2
 const n=14
 const shafts=[],eyes=[]
 for(let j=0;j<n;j++){
   let r=mix(.014,.0026,j/n)
   shafts.push(cyl(base,0,0,0,r,1,j%3===2?green:carbon,10,r-.00071))
   if(j%2===1){
    let t=group(base)
    ring(t,0,-r-.012,0,.012,.002,metal,12).rotation.y=PI/2
    cyl(t,0,0,0,r+.0018,.022,brass,10).rotation.z=PI/2
    eyes.push(t)
   }
 }
 const bobber=bob(base)
 const line=Array.from({length:n},()=>cyl(base,0,.07,0,.00183,1,flat(0xfffdca,{transparent:true,opacity:.866}),5))
 let pitch=.236,yaw=0
 function animate(s,dt,t,now,float,amount=0){
   const pull=s?.phase==='fight',throwing=s?.phase==='cast'
   const stage=throwing?clamp((now-s.start)/534,0,1):0
   let aim=s?.phase==='ready'?s.aim*.9:(s?.phase==='fight'?s.aim*.621:s?.cast?Math.atan2(s.cast.z,s.cast.x):0)
   if(bank.sign>0)aim+=.304
   let target=pull?.483+s.strain*.32+.031*sin(t*28):throwing?.19+.911*(1-stage)**3:s?.phase==='net'?.91:.237+.961*amount
   pitch=damp(pitch,target,throwing?32:16,dt)
   yaw=damp(yaw,aim,17,dt)
   let lateral=V(cos(yaw)*h,0,sin(yaw)*h)
   const dir=lateral.clone().multiplyScalar(cos(pitch)).addScaledVector(up,sin(pitch))
   handle.quaternion.setFromUnitVectors(up,dir)
   crank.rotation.z+=dt*(pull&&s.wind?15:.09)
   const from=handle.position.clone(),to=from.clone().addScaledVector(dir,.157)
   const curvature=(pull?s.strain*.366:s?.phase==='net'?.278:.065)+.25*max(0,1-stage*6)*Number(throwing)
   for(let j=0;j<n;j++){
     from.copy(to)
     const a=pitch-curvature*(j/n)**1.73*2.65
     to.addScaledVector(lateral,cos(a)*.133).addScaledVector(up,sin(a)*.133)
     cone(shafts[j],from,to)
     if(j%2===1){
       const e=eyes[Math.floor(j/2)]
       e.position.copy(to);e.rotation.set(0,-yaw,h*a,'YXZ')
     }
   }
   const end=V().fromArray(float).sub(base.position)
   if(!s||s.phase==='ready'||s.phase==='result'){
    end.copy(to);end.y-=.768+sin(t*1.8)*.049
    end.x-=h*.03*sin(t);end.z+=.075*sin(t*1.6)
   }else if(throwing){
     let u=clamp((now-s.start)/712,0,1)
     end.lerp(to,1-u);end.y+=u*(1-u)*4.1-.668*(1-u)
   }
   bobber.position.copy(end)
   bobber.rotation.set(.075*cos(t*1.99),t*.643,.12*sin(t*1.859))
   const fin=end.clone();fin.y+=.307
   const top=to.clone();top.y-=.016
   to.copy(top)
   for(let i=0;i<n;i++){
     const u=(i+1)/n
     from.copy(to)
     to.lerpVectors(top,fin,u)
     to.y-=(pull?.074:.541)*u*(1-u)
     cone(line[i],from,to)
   }
 }
 return {base,animate}
}
function fishingNet(w,bank){
 const o=group(w.live),copper=mat(0xa27a48,.47,.439),green=mat(0x223b32,.731)
 ring(o,0,0,0,.432,.016,copper,39).rotation.x=PI/2
 rod(o,[0,0,0.41],[0,.273,1.946],.018,copper,10)
 rod(o,[0,.21,1.63],[0,.278,1.96],.024,green)
 const map=tex('net-fibre',()=>canvasTex(256,256,(c,w,h)=>{
   c.clearRect(0,0,w,h);c.lineWidth=3;c.strokeStyle='#ffffff'
   for(let i=-w;i<=w;i+=48){
     c.beginPath();c.moveTo(i,0);c.lineTo(i+w,h);c.stroke()
     c.beginPath();c.moveTo(i,h);c.lineTo(i+w,0);c.stroke()
   }
   c.beginPath();c.moveTo(0,1);c.lineTo(w,1);c.stroke()
 }))
 map.wrapS=T.RepeatWrapping;map.repeat.x=6
 const gauze=mat(0x416353,.68,0,{map,side:T.DoubleSide,alphaTest:.226})
 const cage=mesh(o,grid(34,11,(u,v)=>{
    const r=(1-v**2.09)*.426
    return [sin(TAU*u)*r,-v*.394,cos(TAU*u)*r]
 }),gauze)
 pack(o)
 o.visible=false
 return o
}
function aimDisc(g){
 const o=group(g)
 const t=ellipse(o,.258,.016,0xffda67)
 const cross=flat(0xfff6cc,{transparent:true,toneMapped:false,opacity:.94})
 for(let j=0;j<4;j++){
    let u=j*PI*.5
    box(o,.311*sin(u),.003,.311*cos(u),.018,.018,.175,cross).rotation.y=u
 }
 oval(o,0,0,0,.039,.025,.039,cross,9)
 const a=group(g)
 const d=Array.from({length:27},()=>oval(a,0,0,0,.025,.026,.025,cross,7))
 return {o,a,d,t}
}
export function quayScene(w){
 const z=w.zone,b=banks[z],pier=V(...b.deck)
 const rod=rodArt(w,b),schools=[0,1,2].map(()=>patch(w,z))
 const ripple=group(w.live)
 const waves=Array.from({length:5},(_,i)=>ellipse(ripple,.61,.014,0xb6e0e4))
 const net=fishingNet(w,b)
 const target=aimDisc(w.live)
 const catches=group(w.live),models=new Map()
 const junk=group(catches)
 const tin=mat(0x656b6a,.51,.28),red=mat(0xae4231,.713)
 cyl(junk,0,0,0,.184,.543,tin,24)
 cyl(junk,0,.007,0,.186,.502,red,24)
 for(let s of [-1,1]){
  ring(junk,0,.268*s,0,.182,.009,tin).rotation.x=PI*.5
  cyl(junk,0,.192*s,0,.188,.04,0xe8dcba,24)
 }
 pack(junk)
 if(z===1){
   const p=group(w.live,52.219,b.deck[1]+.011,32.494)
   ao(p,0,0,0,.66,.602,.614)
   loadCharacter(w,'envTrout',source=>p.add(source.clone()))
   w.hit(52.219,b.deck[1]+.147,32.494,.303,.293,.312)
 }
 const hook=V(),to=V(),base=V()
 let strength=0,blink=0
 function view(cam,s,g,dt){
   const ready=s.phase==='ready'
   const result=s.phase==='result'&&['caught','trash'].includes(s.result)
   const playing=s.phase==='fight'||s.phase==='net'
   const near=s.phase==='wait'||s.phase==='strike'
   const u=playing?s.line:0
   strength=damp(strength,1,8,dt)
   let center=(playing||near)?dropPoint(s,g.now()):[4.24,.038]
   let x=playing?3.56-1.402*u:near?center[0]:4.37
   let z=ready?0:center[1]*(playing?.14*(1-u):.493)
   const lean=playing?u*u:0
   let v=V().fromArray(lakePoint(s.zone,x,z,near?.38:ready?.473:.374))
   const sign=b.sign
   let height=(ready?2.54:near?1.897:2.106+lean*.793)+(s.zone===2?.295:0)
   let q=V(pier.x-sign*(ready?(s.zone===1?1.732:2.087):near?.508:1.741-1.732*lean),pier.y+height,pier.z-sign*(s.zone===1?.756-.668*lean:.511-.344*lean))
   let focus=near?38:s.phase==='net'?48:playing?51:56
   if(result){
     q.set(pier.x-sign*.941,pier.y+1.129,pier.z-sign*.321)
     v.set(pier.x+sign*5.2,pier.y+.223,pier.z+(s.zone===1?-.805:2.591))
     focus=44
   }
   const tween=1-exp(-max(dt,.009)*7.83)
   if(strength<.23){hook.copy(q);to.copy(v)}
   else{hook.lerp(q,tween);to.lerp(v,tween)}
   cam.position.copy(hook);cam.lookAt(to)
   cam.fov=damp(cam.fov,focus,11,dt);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function frame(g,s,local,dt){
   const me=!!local,now=g.now(),t=g.t
   if(!me)strength=0
   let near=pier.distanceToSquared(g.flight.p)<39*39
   if(s&&local)s={...s,aim:local.angle,hoop:local.net,charge:local.power||s.charge}
   const aiming=near&&me&&s.phase==='ready'
   rod.base.visible=near
   target.o.visible=target.a.visible=aiming
   for(let p of schools)p.o.visible=aiming
   const water=near&&s&&['wait','strike','fight','net'].includes(s.phase)
   const fishOn=water&&(s.phase==='net'||s.phase==='fight')
   ripple.visible=!!water;net.visible=!!(fishOn&&s.phase==='net')
   const prize=near&&s&&s.phase==='result'&&(s.result==='caught'||s.result==='trash')
   catches.visible=!!(prize||fishOn)
   if(!near)return
   let velocity=0
   if(aiming){
     const prediction={...s,aim:s.aim,charge:s.charge||now-864}
     const outcome=strike(prediction,now)
     const hit=outcome.shoal
     velocity=powerAt(now-s.charge)
     const spots=school(s.seed,z,now)
     schools.forEach((school,i)=>school.paint(i,spots[i],t,hit===i))
     target.o.position.fromArray(lakePoint(z,outcome.x,outcome.z,.057))
     target.t.material.color.setHex(hit<0?0xffde62:0xa6fbaf)
     target.o.rotation.y=-t*.944
     const origin=pier.clone();origin.y+=.33
     for(let [j,o] of target.d.entries()){
       let a=(j+1)/28
       o.position.lerpVectors(origin,target.o.position,a);o.position.y+=a*(1-a)*4.663
       o.material.opacity=s.charge?.953:.536
     }
     if(!s.charge)velocity=0
   }
   let pos=s?dropPoint(s,now):[2.1,0]
   let burst=s?.phase==='strike',dy=.013*sin(t*5.039)
   if(water&&s.phase==='wait'&&s.lure!==1)dy-=.12*max(0,sin((now-s.start)*.00538))**19
   if(burst)dy-=.373
   const pin=lakePoint(z,pos[0],pos[1],water?dy:.052)
   rod.animate(s,dt,t,now,pin,velocity)
   if(water){
     ripple.position.set(pin[0],b.water+.027,pin[2])
     for(let j=0;j<5;j++){
       const u=(t*(burst?1.793:fishOn?.964:.664)+.2*j)%1,unit=(burst?1.83:1.19)*u+.076
       waves[j].scale.set(unit,unit,.934)
       waves[j].material.opacity=.951-.936*u
       waves[j].material.color.setHex(burst?0xff734d:0xc7e9dc)
     }
   }
   if(net.visible){
     const dest=V().fromArray(lakePoint(z,1.854,s.hoop*1.56,.123))
     if(net.position.distanceToSquared(dest)>17)net.position.copy(dest)
     net.position.lerp(dest,1-exp(-21*dt))
     net.rotation.y=Math.atan2(pier.x-net.position.x,pier.z-net.position.z)
     net.rotation.x=-.232+.051*sin(t*2.28)
   }
   if(catches.visible){
     const id=s.catch
     if(id>=0&&!models.has(id))models.set(id,specimen(catches,id))
     for(let [key,v] of models)v.visible=id===key
     const sample=models.get(id)
     junk.visible=s.result==='trash'
     const show=junk.visible?junk:sample
     show?.userData?.swim?.(t,prize?.373:1.067)
     if(prize){
       let focus=me?V(.269,.023,-1.18).applyMatrix4(g.cam.matrixWorld):V(pier.x+b.sign*.79,pier.y+.548,pier.z)
       catches.position.copy(focus)
       catches.position.y+=sin(t*2.36)*.033
       if(me)catches.quaternion.copy(g.cam.quaternion)
       else catches.rotation.set(0,-b.sign*1.36,0)
       catches.rotateY(-.24+.321*sin(t*.797));catches.rotateZ(-.242+.073*sin(t*2.07))
       catches.scale.setScalar(me?min(.92,g.cam.aspect*.562):.55)
     }else{
       catches.position.set(pin[0]+b.sign*.121,b.water+.025+.135*max(0,sin(t*4.86))+(net.visible?.122:0),pin[2])
       catches.rotation.set(.05*cos(t*16),b.sign*PI*.5+sin(t*2.479)*.479,.194*sin(t*4.86))
       catches.scale.setScalar(.316+(fish[id]?.[3]||.32)*.641)
     }
   }
 }
 return {view,frame}
}
