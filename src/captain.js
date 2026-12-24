import * as T from 'three'
import {ao,box,C,cyl,grid,group,lathe,mat,mesh,mix,oval,pack,PI,pipe,ring,rng,rod,stitch,TAU,tint,V} from './geo'
import {body} from './people'
import {Bird} from './birds'
import {paintBird} from './pigment'
import {dockman,shoulder,freeShoulder} from './berth'
import {clamp} from './shared'
const {sin,cos,abs,sqrt}=Math

function loft(g,profile,m,n=40,wrinkle=0){
 const geo=stitch(grid(n,profile.length-1,(u,v,i,j)=>{
   const [y,x,z,c=0]=profile[j],a=TAU*u
   const fold=1+wrinkle*(sin(12*a+v*1.85)*.54+cos(7*a-Math.sin(v*5))*.7)
   return [x*sin(a)*fold,y,c+z*cos(a)*fold]
 }),n,profile.length-1)
 return mesh(g,geo,m)
}
function hat(g,brass,bone){
 const felt=mat(0x171523,.96),trim=mat(0x383040,.9),scarf=mat(0xb7251f,.82)
 const k=group(g,0,1.68,-.006)
 k.rotation.z=-.066
 loft(k,[[-.021,.097,.119],[-.012,.104,.125],[.014,.108,.124],[.066,.096,.1]],scarf,48,.012)
 const band=[]
 for(let i=0;i<50;i++){let a=i*TAU/50;band.push([sin(a)*.103,cos(a*4)*.002-.007,.123*cos(a)])}
 pipe(k,band,.005,scarf,52,8,true)
 for(let i=-8;i<=8;i++){
  let a=i*.19
  const b=box(k,.106*sin(a),.001+.002*sin(a*5),.1255*cos(a),.006,.007,.0009,bone)
  b.rotation.set(0,a,.627,'YXZ')
 }
 const crown=loft(k,[[.022,.125,.148],[.09,.127,.154],[.15,.113,.128],[.169,.093,.106],[.18,.043,.056],[.18,.0001,.0001]],felt,54)
 loft(k,[[.051,.119,.13],[.074,.121,.131]],brass,40)
 const brim=(a,v)=>{
  const front=Math.pow(Math.max(0,cos(a)),3),tip=Math.pow(abs(sin(a)),3.6)
  let x=sin(a)*(.102+.101*Math.pow(v,.68))
  let z=cos(a)*(.118+.108*v-.058*Math.pow(v,2.33))*(.974+tip*.27)
  const h=.021+(.038+front*.162+tip*.028-.016*cos(2*a))*Math.pow(v,1.7)
  z-=front*.035*v*v
  return [x,h+sin(a*3)*.011*v,z]
 }
 const lip=stitch(grid(80,11,(u,v)=>brim(u*TAU,v),true),80,11)
 mesh(k,lip,mat(0x1b1929,.92,0,{side:T.DoubleSide}))
 for(let [d,r,m]of [[1,.0069,trim],[.965,.0022,brass],[.913,.0012,brass]]){
  const edge=[]
  for(let i=0;i<80;i++)edge.push(brim(i*TAU/80,d))
  pipe(k,edge,r,m,110,7,true)
 }
 const banner=group(k,0,.127,.164)
 banner.rotation.x=-.242
 for(let s of [-1,1]){
  const stem=[[s*.048,-.043,.005],[0,-.028,.004],[-s*.046,-.009,.006]]
  pipe(banner,stem,.0036,bone)
  for(let [x,y,z]of [stem[0],stem[2]])for(let a of [-1,1])oval(banner,x,y+.003*a,z,.0056,.0045,.0046,bone,10)
 }
 oval(banner,0,.006,.007,.027,.024,.006,bone,22)
 for(let s of [-1,1]){
  oval(banner,.011*s,.005,.013,.0079,.0097,.003,0x12111a,13).rotation.z=-.34*s
 }
 oval(banner,0,-.006,.013,.0035,.004,.003,0x19141e,12)
 for(let i=-2;i<=2;i++)box(banner,i*.0059,-.018,.009,.005,.01,.005,bone,.0014)
 for(let i=0;i<3;i++)oval(k,-.097+.004*i,-.04,.03,.011,.082,.018,scarf).rotation.z=-.49+.17*i
}
function whiskers(g,gold){
 const gen=rng(1762)
 const colors=[0x9a4925,0xb96c40,0xd28150,0xc77d49,0xe6a471,0xa05a39,0x894720,0xc07749,0xc47c52]
 const amber=mat(0xa96036,.91)
 // Each curl widens at its root. Fine strands break up the edge of the beard.
 function curl(points,radius,tone,n=7){
   const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
   const tube=new T.TubeGeometry(path,n,radius,5,false)
   const pos=tube.attributes.position
   for(let i=0;i<pos.count;i++){
    const t=Math.floor(i/6)/n
    const a=V().fromBufferAttribute(pos,i).lerp(path.getPointAt(t),Math.pow(t,2.3)*.987)
    pos.setXYZ(i,...a.toArray())
   }
   mesh(g,tube,tone)
 }
 loft(g,[[1.444,.008,.008,.086],[1.456,.049,.035,.081],[1.495,.086,.079,.055],[1.526,.084,.083,.046],[1.543,.074,.071,.037]],amber,35,.055)
 for(let a of [-1,1]){
   oval(g,.068*a,1.552,.036,.021,.075,.051,amber).rotation.z=-.052*a
   oval(g,.074*a,1.554,-.023,.019,.101,.057,0x833b1c)
   oval(g,.079*a,1.603,.01,.016,.08,.037,0x994e28).rotation.x=-.23
   for(let i=0;i<249;i++){
    let u=gen(),y=1.495+gen()*.076
    let x=(.007+.073*Math.sin(u*1.64))*a,z=.114-.069*u*u
    let h=(.058+.017*gen())*(1-.39*u)
    if(y>1.537&&u<.51)y=1.516+gen()*.013
    const d=gen()*.016-.004
    curl([[x*.843,y,z-.012],[x*.962,y-.013,z+.007+d],[x*1.019,y-.024,z+.012+d],[x*.917,y-.655*h,z+.006+d],[x*.832+gen()*.02-.01,y-h,z-.013+d]],.0028+gen()*.0038,colors[Math.floor(gen()*9)])
   }
   for(let i=0;i<127;i++){
    let v=gen(),y=1.639+gen()*.019
    let x=(.061+gen()*.017)*a,d=v*.147-.106
    let end=(.083+gen()*.014)*a,h=.067+gen()*.089
    curl([[x,y,d],[(x+end)*.5,y-.042,d+.002],[end,y-.097,d+.009],[end*1.07,y-h,d-.007]],.002+gen()*.0042,colors[Math.floor(gen()*9)])
   }
   for(let i=0;i<42;i++){
    let d=(i/42)*.016
    curl([[a*.001,1.572-d,.122-d*.5],[a*.027,1.569-d,.108+gen()*.008],[a*.049,1.557-d*.78,.104-d*.61],[a*.061,1.56-d*.72,.089],[a*(.063+gen()*.011),1.572+gen()*.008-d*.69,.087]],.0018+gen()*.0017,colors[Math.floor(gen()*6)],10)
   }
   const hoop=ring(g,.095*a,1.562,-.004,.018,.00284,gold,19)
   hoop.rotation.y=a*.257;hoop.scale.y=1.32
 }
}
function face(g,gold,bone){
 whiskers(g,gold)
 const patch=mat(0x110f16,.46),leather=mat(0x251b18,.68)
 const eyepatch=group(g,.035,1.629,.105)
 eyepatch.rotation.set(-.045,.424,-.333)
 oval(eyepatch,0,0,0,.032,.025,.009,patch)
 oval(eyepatch,0,0,.0008,.027,.025,.009,leather)
 for(let s of [-1,1])oval(eyepatch,s*.025,.009,.006,.0022,.0022,.0022,gold,12)
 pipe(g,[[-.054,1.689,.081],[-.023,1.671,.111],[.006,1.654,.118],[.045,1.629,.109],[.079,1.612,.074],[.095,1.604,-.009]],.0047,patch,25,8)
 pipe(g,[[-.069,1.649,.079],[-.053,1.658,.101],[-.033,1.66,.112],[-.018,1.656,.115]],.0046,0x96461d,19)
 hat(g,gold,bone)
}
function suit(g,brass,bone){
 const coat=mat(0x8c171b,.807),cuff=mat(0x472026,.654),edge=mat(0xca4532,.79)
 const lapel=mat(0x731419,.823),leather=mat(0x38211d,.631),lining=mat(0xf6ebce,.87)
 loft(g,[[.76,.247,.193,-.027],[.774,.25,.199,-.027],[.913,.212,.182,-.022],[.98,.208,.17,-.018],[1.218,.208,.174,-.02],[1.36,.235,.162,-.04],[1.414,.211,.13,-.039],[1.486,.1,.101,-.028]],coat,48,.042)
 loft(g,[[.914,.226,.191,-.018],[1.004,.221,.183,-.016]],leather,42,.013)
 box(g,0,.962,.177,.126,.081,.014,brass,.011)
 box(g,0,.962,.184,.093,.058,.005,leather,.004)
 box(g,.03,.96,.187,.069,.009,.009,brass,.003)
 for(let i=0;i<5;i++)oval(g,-.094-i*.022,.959,.162-i*.015,.006,.006,.006,brass,10)
 for(let i=0;i<6;i++){
  const scarf=group(g,0,1.444-i*.025,.075+i*.016)
  const m=mat(i%2===1?0xece2c7:0xfff6e0,.8,0,{side:T.DoubleSide})
  const r=.072-.0058*i
  const ruffle=grid(27,8,(u,v)=>{
   let a=TAU*u*4,w=sin(a)+.233*sin(2*a)
   return [(2*u-1)*r*(1-.274*v),(.031+.013*w)*v+.023*Math.pow(2*u-1,2),.056*(1-v)-.021*Math.pow(2*u-1,2)+.007*w]
  })
  const o=mesh(scarf,ruffle,m)
  scarf.rotation.z=.084*cos(i*2.6)
 }
 for(let a of [-1,1]){
  const shoulder=group(g,a*.22,1.452,.002)
  oval(shoulder,0,-.041,-.026,.108,.089,.129,coat)
  oval(shoulder,0,.022,-.023,.121,.02,.114,brass)
  oval(shoulder,0,.027,-.019,.112,.016,.104,cuff)
  for(let j=-5;j<=5;j++){
   const x=a*cos(j*.262)*.121,z=sin(j*.262)*.113-.019
   pipe(shoulder,[[x,.017,z],[x*1.043,-.01,z*1.038],[x*1.091,-.06+.01*sin(j),z*1.09]],.0058,brass,6,6)
  }
  const strip=[[a*.092,1.511,.009],[a*.138,1.426,.066],[a*.092,1.314,.11],[a*.064,1.175,.163],[a*.041,1.048,.161]]
  pipe(g,strip,.027,lapel)
  pipe(g,strip.map(([x,y,z])=>[x+.012*a,y,z+.026]),.0046,brass)
  pipe(g,strip.map(([x,y,z])=>[x-.016*a,y,z+.022]),.003,edge)
  for(let i=0;i<5;i++){
   const x=a*(.102+i*.0107),z=.129-.014*i
   rod(g,[x,1.066+i*.068,z-.045],[x,1.066+i*.068,z],.014,brass,17)
   oval(g,x,1.066+i*.068,z,.012,.012,.005,brass,10)
  }
 }
}
function trumpet(point){
 const brass=mat(0xb68341,.254,.69),black=mat(0x18181e,.6,.21)
 const tube=group(point)
 tube.rotation.set(.461,.128,-1.56)
 cyl(tube,0,0,0,.024,.317,brass,24,.017)
 for(let i=0;i<12;i++)cyl(tube,0,-.084+.013*i,0,.027,.01,black,18)
 for(let i=0;i<3;i++)cyl(tube,0,-.126+.116*i,0,.03,.015,brass,27)
 cyl(tube,0,-.16,0,.04,.041,brass)
 cyl(tube,0,-.181,0,.038,.003,black)
 cyl(tube,0,-.183,0,.029,.003,mat(0x233e47,.031,.6))
 return pack(tube)
}

export function shipmate(w){
 const g=group(w.live,...dockman)
 g.rotation.y=-PI/2
 const brass=mat(0xd5a157,.383,.636),bone=mat(0xfff3d2,.675)
 const [x,y,z]=shoulder
 w.hit(dockman[0],dockman[1]+.696,dockman[2],.282,1.392,.496)
 w.hit(dockman[0],dockman[1]+1.63,dockman[2],.206,.464,.22)
 w.perch([x,y,z-.039],[x,y,z+.039],freeShoulder)
 const bird=new Bird(g,1)
 bird.obj.position.set(.265,1.495,.012);bird.obj.rotation.y=-2.335
 bird.obj.scale.setScalar(.898)
 paintBird(bird,{d:['1d9149','ffd341','246f45','0f5e5c',''],g:0,p:0})
 w.cleanup.push(()=>bird.dispose())
 body(w,g,0x9f1720,({actor,bones,rotate,socket,loc})=>{
  let clothes=group(actor)
  suit(clothes,brass,bone)
  const head=socket('Head')
  face(head,brass,bone)
  pack(head)
  for(let side of [-1,1]){
   let k=side===1?'Left':'Right'
   const boot=group(clothes,side*.164,.004,-.054)
   boot.rotation.y=side*.151
   const leather=mat(0x342221,.58),polish=mat(0x241917,.387)
   oval(boot,0,.056,.064,.083,.059,.18,polish,21)
   loft(boot,[[.006,.073,.173,.064],[.022,.09,.184,.064],[.035,.083,.18,.066]],0x1c191b,24)
   loft(boot,[[.039,.081,.11,.021],[.114,.085,.102,.012],[.175,.084,.099,.003],[.323,.089,.103],[.394,.083,.124]],leather,24,.03)
   loft(boot,[[.34,.089,.118],[.365,.093,.122],[.418,.096,.121]],polish,25)
   loft(boot,[[.406,.098,.123],[.416,.098,.123]],brass,27)
   box(boot,0,.128,.123,.053,.032,.014,brass,.006)
   box(boot,0,.128,.13,.037,.017,.008,leather,.001)
   rotate(k+'Arm',-.132,0,-.501*side)
   rotate(k+'ForeArm',side===1?-.42:-1.245,side===1?.08:.364)
   const start=loc(k+'Arm'),wrist=loc(k+'Hand'),elbow=loc(k+'ForeArm')
   const sleeve=group(actor)
   rod(sleeve,start.toArray(),elbow.toArray(),.099,0x891516,26,.076)
   oval(sleeve,...elbow.toArray(),.076,.076,.076,0x91181d)
   let joint=elbow.clone().lerp(wrist,.799)
   rod(sleeve,elbow.toArray(),wrist.toArray(),.076,0x95191b,19,.063)
   rod(sleeve,joint.toArray(),wrist.toArray(),.078,0x501522,21,.081)
   rod(sleeve,wrist.clone().lerp(elbow,.07).toArray(),wrist.toArray(),.083,brass,21)
   pack(sleeve)
   if(side===-1){
    const handle=group(actor,...wrist.toArray())
    handle.position.add(V(.017,-.015,.063))
    trumpet(handle)
   }
  }
  pack(clothes)
  let glance=0
  w.tick((t,dt,s,p)=>{
   const d=g.position.distanceTo(p)
   g.visible=d<58;bird.obj.visible=d<15
   head.visible=d<26
   if(d>26)return
   const watch=p.distanceToSquared(V(...shoulder))<.095?.013*sin(t*.57):d<5.3?clamp(Math.atan2(p.z-dockman[2],dockman[0]-p.x),-.556,.556):.216*sin(t*.76)
   glance=T.MathUtils.damp(glance,watch,4.52,dt)
   rotate('Head',.034+.02*cos(t*2.371),glance,.027*sin(t*1.682))
   if(!bird.obj.visible)return
   bird.update(t,dt,false,false,false,.09*sin(t*2.06),0,0,0,{perch:true,look:sin(t*.872)*.492})
  })
 })
 return g
}

export function captainCloseup(g){
 const age=g.t-g.portraitAt,point=V(...dockman)
 const z=Math.min(1,g.cam.aspect/1.33)
 let angle=-.31+.411*(1-Math.exp(-age*.407))
 const r=(1.162+.396*Math.exp(-age*.417))/z
 const target=point.add(V(0,1.571,.102))
 g.cam.position.copy(target).add(V(-Math.cos(angle)*r,.048+.157*Math.sin(age*.248),r*sin(angle)-.104))
 g.cam.fov=38;g.cam.updateProjectionMatrix()
 g.cam.lookAt(target)
 g.flight.subject=true
}
