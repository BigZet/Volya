import * as T from 'three'
import {V,group,mesh,plane,oval,cyl,box,rod,ring,ao,flat,pack,PI,TAU,rng,mat,tex,canvasTex} from './geo'
import {patios,crumbs,doves,treats,ballStep,throwVelocity,crumbNow,eating,feeding} from './alleyRules'
import {mouth} from './cargo'
import {pigeon} from './wildActors'

const {max,min,hypot,sin,cos,atan2}=Math
const {damp}=T.MathUtils
function pawMark(parent){
 let t=tex('paw-pad',()=>canvasTex(256,256,c=>{
  c.translate(128,131)
  c.fillStyle=c.strokeStyle='#fffeea';c.lineWidth=4
  c.beginPath()
  c.moveTo(-39,25);c.bezierCurveTo(-37,8,-22,-2,0,-2);c.bezierCurveTo(22,-2,36,13,37,26)
  c.bezierCurveTo(48,51,13,45,0,40);c.bezierCurveTo(-18,44,-48,53,-39,25);c.fill()
  for(let j=0;j<4;j++){
    const a=(j-1.5)*.607
    c.beginPath();c.ellipse(56*sin(a),-54*cos(a)+12,10,16,a,0,TAU);c.fill()
  }
  c.setLineDash([15,7])
  c.beginPath();c.arc(0,0,114,0,TAU);c.stroke()
  c.setLineDash([]);c.lineWidth=1.5;c.beginPath();c.arc(0,0,108,0,TAU);c.stroke()
  const random=rng(900)
  for(let j=0;j<4800;j++)c.clearRect(random()*256-128,random()*256-128,1.3,random()*3.4)
 }))
 let o=plane(parent,0,0,0,2.78,2.78,flat(0xffdb62,{map:t,transparent:true,opacity:.93,depthWrite:false}))
 o.rotation.x=-PI*.5;o.renderOrder=2
 return o
}
function tennis(parent){
 const o=group(parent,...patios.fetch)
 const green=mat(0xc5de41,.955),cream=mat(0xfffbce,.94)
 let felt=tex('ballfelt',()=>canvasTex(512,256,(c,w,h)=>{
  const rand=rng(952)
  c.fillStyle='#eaeae4';c.fillRect(0,0,w,h)
  for(let i=0;i<27000;i++){
   c.fillStyle=rand()<.7?'#88877b24':'#ffffff61'
   c.fillRect(rand()*w,rand()*h,rand()*3,rand()*3)
  }
 }))
 green.map=green.bumpMap=felt;green.bumpScale=.00018
 oval(o,0,0,0,.098,.098,.098,green,28)
 const band=[]
 for(let j=0;j<72;j++){
   const t=j/72*TAU,y=.893*sin(2*t)
   band.push(V(.097*sin(t)*cos(y),.097*sin(y),.097*cos(t)*cos(y)))
 }
 const tube=new T.TubeGeometry(new T.CatmullRomCurve3(band,true),112,.0053,5,true)
 mesh(o,tube,cream)
 o.rotation.set(.69,.311,-.38)
 return o
}
function crowNest(parent){
 const nest=group(parent,-20,3.204,-22)
 const r=rng(389),wood=mat(0x835c38,.726),straw=mat(0xbaa371,.889)
 const m=mat(0x81b8c9,.32,.679),sk=mat(0xbbb7ad,.43,.667)
 ao(nest,0,.001,0,1.61,1.78,.598)
 for(let j=0;j<115;j++){
  const a=j*2.399,radius=.148+.219*r(),x=sin(a)*radius,y=.017+r()*.1,z=cos(a)*radius
  const b=a+.167+r()*.613
  rod(nest,[x,y,z],[sin(b)*(.339+.067*r()),y+.07*r(),cos(b)*(.359+.08*r())],.006+r()*.012,r()>.5?wood:straw,5,.0039)
 }
 for(let i=0;i<23;i++){
  const a=TAU*r(),n=r()*.204
  let q=group(nest,sin(a)*n,.062+r()*.071,cos(a)*n)
  q.rotation.set(.641*(r()-.5),r()*PI,1.1*(r()-.5))
  if(i%3===1){
   cyl(q,0,0,0,.054,.016,i%2?sk:m,19)
   cyl(q,0,.014,0,.043,.012,i%4?0x145785:0xac3e2e,19)
  }else if(i%3){
   ring(q,0,0,0,.051,.008,m,18).rotation.x=PI/2
   box(q,0,.003,.078,.021,.01,.089,sk)
  }else{
   for(let j=0;j<4;j++)box(q,0,.013*j,0,.122,.005,.076,sk).rotation.y=.12*j
  }
 }
 const k=box(nest,0,.166,-.04,.249,.008,.167,0xf5dfb6,.002)
 k.rotation.y=.456
 box(nest,.071,.171,-.096,.05,.005,.046,0x927160).rotation.y=.456
 pack(nest)
 return nest
}
function bakery(w){
 const pc=group(w.live),extra=group(pc)
 const rand=rng(17)
 const bread=tex('rye-breadcrumb',()=>canvasTex(384,384,(c,w,h)=>{
   c.fillStyle='#ffe6b4';c.fillRect(0,0,w,h)
   for(let i=0;i<22500;i++){
     const x=w*rand(),y=h*rand(),u=rand()**7*9+.5,v=(.24+.78*rand())*u
     c.fillStyle=rand()>.68?'#fffdf4ae':rand()>.34?'#b47a381d':'#83491437'
     c.beginPath();c.ellipse(x,y,u,v,rand()*3.14,0,2*PI);c.fill()
   }
 }))
 const crust=mat(0xce8751,.879),inside=mat(0xffedcb,.929),pale=mat(0xfaecce,.936)
 inside.map=bread;inside.bumpMap=bread;inside.bumpScale=.00067;inside.vertexColors=true
 const baked=[crust,pale,pale,mat(0xe0b683,.869)]
 for(let i=0;i<127;i++){
   const theta=TAU*rand(),r=rand()*1.122
   let c=oval(extra,2.5+r*sin(theta),3.204,3+r*cos(theta),.003+.014*rand(),.003+rand()*.008,.003+rand()*.01,baked[i%4],6)
   c.rotation.set(rand(),rand()*PI,rand()*.381)
 }
 pack(extra)
 const loaves=crumbs.map((p,i)=>{
   const o=group(pc,...p)
   ao(o,0,-.029,0,.325,.245,.698)
   let q=group(o)
   q.rotation.y=i*3.67
   const geo=new T.SphereGeometry(1,36,22)
   const pos=geo.getAttribute('position')
   let cs=[]
   for(let j=0;j<pos.count;j++){
     let {x,y,z}=V().fromBufferAttribute(pos,j)
     const k=(x,y,z)=>.71*sin(x*17.3+4*y+i)*cos(9.67*z-11.89*y)+.29*sin(33*z-28.02*x+y)
     let n=k(x,y,z),r=1+n*.117+sin(x*4+y*3+z*8)*.052
     const h=v=>Math.sign(v)*Math.pow(Math.abs(v),.603)*r
     pos.setXYZ(j,.077*h(x)+.009*y,.052*h(y)+.015*x+.011,.048*h(z))
     let c=new T.Color(x+.16*y+.075*n<-.63||y+.14*n<-.667?0xb66835:x<-.54?0xf2af68:0xfff8ea)
     c.multiplyScalar(.949+n*.144)
     cs.push(...c.toArray())
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(cs,3));geo.computeVertexNormals()
   let loaf=mesh(q,geo,inside)
   loaf.scale.set(.893+rand()*.285,.914+.12*rand(),.879+rand()*.32)
   return o
 })
 const flock=doves.map(([x,y,z,yaw],i)=>{
  const k=pigeon(w,i)
  k.obj.position.set(x,y,z);k.obj.rotation.y=yaw
  return k
 })
 const highlight=group(pc)
 const edge=ring(highlight,0,0,0,.189,.009,flat(0xffdf8c,{toneMapped:false}),36)
 edge.rotation.x=Math.PI*.5
 const spot=ring(highlight,0,0,0,.205,.0026,flat(0xeec677,{toneMapped:false}),36)
 spot.rotation.x=Math.PI*.5
 highlight.visible=false
 return (a,now,t,dt,near,me)=>{
  pc.visible=near
  for(let g of flock)g.obj.visible=near
  if(!near)return
  const inGame=a&&!a.end,q=inGame?crumbNow(a):null
  const active=inGame&&now>=a.start&&now>=Number(a.panic||0)
  const ok=active&&feeding(a,now).ok
  for(let i=0;i<flock.length;i++){
    const {obj,pose}=flock[i],r=eating(i,t,a,now)
    const [x,y,z,yaw]=doves[i],flee=r.panic?.534:.024+.048*sin(t*1.89+i)
    const tx=x-flee*sin(yaw),tz=z-flee*cos(yaw)
    let turn=r.distracted?atan2(a.lurePos[0]-x,a.lurePos[2]-z):r.panic?yaw+3.1415:yaw+.143*sin(t*.937+i*6.07)
    const prev=obj.position
    let step=min(1,hypot(prev.x-tx,prev.z-tz)*6)
    obj.position.set(damp(prev.x,tx,5.47,dt),y,damp(prev.z,tz,5.47,dt))
    obj.rotation.y+=atan2(sin(turn-obj.rotation.y),cos(turn-obj.rotation.y))*(1-Math.exp(-dt*12))
    pose(t,r.peck,step,Number(!!(r.panic||r.alert)),r.phase)
    loaves[i]&&(loaves[i].visible=!a||!a.taken?.includes(i))
  }
  highlight.visible=!!(inGame&&me)
  if(highlight.visible){
    highlight.position.set(q[0],3.211,q[2])
    edge.material.color.setHex(ok?0x80ffbf:0xffcb60)
    highlight.scale.setScalar(.994+.078*sin(t*6))
  }
 }
}
export function streetProps(w){
 const nest=crowNest(w.live),bakeryScene=bakery(w)
 const ball=tennis(w.live),pad=pawMark(w.live)
 const shadow=ao(w.live,9,3.205,41,.23,.224,.714)
 const trajectory=group(w.live)
 const dots=Array.from({length:27},(_,i)=>oval(trajectory,0,0,0,.019,.019,.019,flat(0xffeda2,{transparent:true,opacity:1-.021*i,depthWrite:false}),8))
 trajectory.visible=false;pad.visible=false
 const dst=V()
 function frame(state,now,g,dt,game,charge){
   const p=g.flight.p,x=p.x,z=p.z
   nest.visible=hypot(x+20,z+22)<32
   bakeryScene(state?.crumbs,now,g.t,dt,hypot(x-2.5,z-3)<27,game?.key==='crumbs')
   const a=state?.fetch,inGame=a&&!a.end
   shadow.visible=ball.visible=hypot(x-9,z-41)<53
   trajectory.visible=pad.visible=!!(game?.key==='fetch'&&inGame)
   if(!ball.visible)return
   const point=inGame?a.ball.p:patios.fetch
   dst.fromArray(point)
   if(inGame&&a.held){
     const actor=g.players.get(a.held)?.actor
     if(actor){
       const f=actor.obj
       mouth(actor,dst)
       dst.add(V(-.044*sin(f.rotation.y),-.016,-.044*cos(f.rotation.y)))
       if(g.id===a.held&&!g.flight.subject){
        // Keep the felt edge in the lower corner, even for a lovebird
        // whose eye is closer to the ground than the ball's diameter.
        dst.set(.096,-.129,-.24).applyMatrix4(g.cam.matrixWorld)
       }
     }
   }
   const lens=inGame&&a.held===g.id&&!g.flight.subject
   ball.scale.setScalar(lens?.433:.618)
   if(lens){ball.position.copy(dst);shadow.visible=false}
   const velocity=inGame?a.ball.v:[0,0,0]
   const lean=1-Math.exp(-dt*(a?.held?30.5:24))
   const old=ball.position
   ball.rotateOnWorldAxis(V(velocity[2],0,-velocity[0]).normalize(),Math.min(.685,dt*hypot(velocity[0],velocity[2])*8.4))
   if(old.distanceTo(dst)>1.5)ball.position.copy(dst)
   else ball.position.lerp(dst,lean)
   shadow.position.set(old.x,3.208,old.z)
   shadow.material.opacity=.61*Math.exp(-1.7*Math.max(0,old.y-3.29))
   if(!pad.visible)return
   const q=treats[a.goal]
   pad.position.set(q[0],3.215,q[2])
   pad.material.opacity=.843+.11*sin(now*.008)
   pad.rotation.z=-.26+sin(now*.00142)*.102
   trajectory.visible=a.held===g.id
   if(trajectory.visible){
    const f=g.flight
    const sim={p:a.ball.p.slice(),v:throwVelocity(f.yaw,f.pitch,charge)}
    for(let i=0;i<dots.length;i++){
     for(let k=0;k<4;k++)ballStep(sim,.0111)
     dots[i].position.fromArray(sim.p)
     dots[i].visible=i>1
    }
   }
 }
 return {frame,ball}
}
