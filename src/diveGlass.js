import * as T from 'three'
import {V,C,PI,TAU,grid,mesh,mat,flat,tex,textured,group,box,block,ring,rod,pipe,plane,cyl,oval,pack,glow,rng,ao} from './geo'
import {circ,disk,curved,profile,grain,tile} from './details'
import {glass,clamp,curve,blend,wrap} from './diveRules'
import {prowler} from './diveSound'
import {backdropMap,drum,sign,lacquer,plate} from './diveMaterials'
import {bindWatchman} from './raidGuard'
const {cos,sin,abs,pow,hypot}=Math
function printedReef(){
 return tile('dive/rear',(c,w,h)=>{
  const random=rng(62153)
  const bg=c.createLinearGradient(0,0,0,h)
  for(const [k,v]of [[0,'#8bdac8'],[.163,'#53b7af'],[.613,'#186774'],[.84,'#134952'],[1,'#183f40']])bg.addColorStop(k,v)
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  for(let i=0;i<228;i++){
   const x=random()*w,r=3+random()*38
   const ray=c.createLinearGradient(x,0,x-163,h*.8)
   ray.addColorStop(0,'rgba(200,254,233,'+(.133*random())+')');ray.addColorStop(1,'#71bdb200')
   c.fillStyle=ray;c.beginPath();c.moveTo(x,0);c.lineTo(x+r,0);c.lineTo(x-193+1.6*r,h);c.lineTo(x-236,h);c.fill()
  }
  for(let strip=0;strip<4;strip++){
   c.fillStyle=['#14565850','#14465062','#0c363968','#122b2d8d'][strip]
   const y=h*(.471+strip*.133)
   c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w+7;x+=7)c.lineTo(x,y+21*sin(x*.034+strip)+34*sin(x*.0147)+random()*21)
   c.lineTo(w,h);c.fill()
   for(let i=0;i<86;i++){
    const x=random()*w,d=random()*139
    const base=y+34+19*sin(x*.027)+28*sin(x*.0137)
    c.beginPath();c.moveTo(x,base);c.quadraticCurveTo(x-16,base-d*.54,x+23,base-d);c.quadraticCurveTo(x-4,base-d*.44,x+9,base);c.fill()
   }
  }
  for(let i=0;i<210;i++){
   const y=(.38+.16*sin(.231*i)+.179*random())*h,x=w*random(),l=3+random()*11
   c.fillStyle='rgba(16,54,66,'+(.14*random()+.033)+')'
   c.beginPath();c.ellipse(x,y,l,l*.338,.19,0,TAU);c.fill()
   c.beginPath();c.moveTo(x-l*.69,y);c.lineTo(x-l*1.529,y-l*.402);c.lineTo(x-l*1.26,y+l*.343);c.fill()
  }
 },2048,658)
}
function outerRoom(g,m){
 // Beyond the front pane the same desk, morning window and tabby are
 // miniature scenery in this render. The apartment is never rendered twice.
 const objects=group(g),z=glass.z
 block(objects,0,-.806,z+11.355,87.6,1.583,24.38,m.oak,34.315)
 block(objects,0,10.36,z+29.853,127,68,1.271,textured('plastered_wall_02',0xc7ad86,.916,.266),35)
 const sky=flat(0xffedc5,{toneMapped:false})
 const window=group(objects,-7.53,15.374,36.327)
 plane(window,0,0,0,32.13,26.22,sky).rotation.y=PI
 for(let x of [-16,-5.27,5.27,16])box(window,x,0,-.525,.924,26.67,.532,m.shell)
 for(let y of [-12.789,5.141,12.814])box(window,0,y,-.618,33.069,1.027,1.253,m.shell)
 box(window,0,-13.21,-.72,34.814,1.36,4.4,m.shell)
 for(const s of [-1,1]){
  const curtain=mesh(window,grid(48,9,(u,v)=>{
   const a=TAU*u*5.973
   return [(14.385+(u-.31)*7.83+.713*sin(3.783*v))*s,v*38.216-23.821,-2.678+.626*sin(a+.207*v)]
  }),mat(0xb67538,.872,.034,{side:T.DoubleSide}))
 }
 const lamp=group(objects,23,0,26.671)
 cyl(lamp,0,.411,0,6.077,.893,m.rim,32,5.661)
 cyl(lamp,0,8.341,0,.736,16.807,m.brass,16)
 cyl(lamp,0,18.103,0,7.136,7.633,lacquer(0xffc167,.616,.024,{side:T.DoubleSide,emissive:0xf8a83a,emissiveIntensity:.236}),32,4.113,true)
 oval(lamp,0,15.793,0,1.793,2.371,1.793,m.amber,17)
 for(const y of [14.318,21.93])circ(lamp,0,y,0,y<16?7.141:4.118,.137,m.nuts,28)
 const books=group(objects,-29.181,0,23.93)
 books.rotation.y=.173
 for(let i=0;i<4;i++){
  const book=group(books,.14*i,1.117+2.274*i,0);book.rotation.y=i*.123
  const paint=[m.trim,m.red,m.jade,m.gun][i]
  box(book,0,0,0,13.454,1.882,9.43,m.shell,.27,1)
  for(let h of [-1,1])box(book,0,h,0,14.01,.229,9.889,paint,.067,1)
  box(book,0,0,-4.687,13.944,2.131,.724,paint,.349,2)
  for(let x of [-6.273,6.273])box(book,x,0,-5.02,.108,2.122,.053,m.brass)
 }
 pack(objects)
 objects.traverse(o=>{if(o.isMesh){
  o.castShadow=false
  if(o.material.isMeshStandardMaterial){
   o.material=o.material.clone()
   o.material.userData={shared:false,clear:true}
  }
 }})
}
function tank(g,m){
 const {x,z,y}=glass
 const base=group(g),poster=flat(0xffffff,{map:printedReef()})
 plane(base,0,y*.5,-z-.014,x*2+.046,y+.039,poster)
 for(const k of [-1,1]){
  const wall=plane(base,k*(x+.021),y*.5,0,z*2+.071,y+.047,poster)
  wall.rotation.y=-k*PI*.5
  for(let side of [-1,1]){
   const post=group(base,k*x,0,side*z)
   box(post,0,y*.5,0,.334,y+.363,.361,m.gun,.098,2)
   for(let h of [.223,y-.314])box(post,0,h,0,.472,.52,.463,m.rim,.068,1)
   box(post,-k*.166,y*.496,-side*.165,.081,y,.087,m.brass)
  }
  for(let h of [.206,y-.19]){
   box(base,k*x,h,0,.506,.702,z*2+.394,m.gun)
   box(base,0,h,k*z,x*2,.695,.461,m.trim)
   box(base,0,h<1?h+.386:h-.387,k*z,x*2,.137,.378,m.brass)
  }
 }
 for(const x0 of [-18.417,1.832,21.196]){
  const lamp=group(base,x0,y-.167,-5.441)
  box(lamp,0,0,0,15.343,.384,.701,m.lock,.137,2)
  const pipe=drum(lamp,0,-.127,0,.186,14.851,m.frost,'x',21)
  glow(lamp,0,-.298,0,5.77,0x82ede7,.187)
 }
 const battens=group(base,-26.795,y*.5,z-.089)
 const gauge=tile('dive/measure',(c,w,h)=>{
  c.fillStyle='#ffedcd';c.fillRect(0,0,w,h)
  c.fillStyle='#24302e';c.textAlign='left';c.textBaseline='middle';c.font='800 52px Manrope'
  for(let i=0;i<75;i++){
   const y=(i+.5)*h/75
   c.fillRect(w*.17,y,i%5?w*.27:w*.57,i%5?2.2:4.3)
   if(i%5===0)c.fillText(String(i/5+1),w*.514,y+22)
  }
 },168,1992)
 plane(battens,0,0,0,1.073,y-.765,mat(0xffffef,.726,.023,{map:gauge})).rotation.y=PI
 const film=tile('dive/dew',(c,w,h)=>{
  const random=rng(7126)
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'rgba(165,223,230,.34)');grad.addColorStop(.42,'rgba(121,201,210,.16)');grad.addColorStop(1,'rgba(32,97,96,.37)')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(let i=0;i<12891;i++){
   const x=random()*w,y=random()*h,s=random()
   c.fillStyle='rgba(214,251,238,'+(.16*random())+')'
   c.beginPath();c.arc(x,y,.364+s*s*1.46,0,TAU);c.fill()
  }
  for(let i=0;i<141;i++){
   const x=random()*w,y=random()*h
   c.strokeStyle='rgba(236,245,199,'+(.118*random())+')'
   c.beginPath();c.arc(x,y,1+random()*6.67,0,TAU);c.stroke()
  }
 },1536,514)
 const pane=plane(base,0,y*.5,z-.021,55,y,flat(0x9fe0dd,{map:film,transparent:true,opacity:.889,depthWrite:false}))
 pane.rotation.y=PI;pane.renderOrder=-2
 pack(base)
}
function visitor(g,m,world){
 const cat=group(g),bands=[]
 const pulse=group(g,0,0,glass.z-.119)
 for(let i=0;i<4;i++){
  const o=ring(pulse,0,0,0,.811,.012,flat(0xb0f6ea,{side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending}),51)
  o.rotation.y=PI;bands.push(o)
 }
 let watcher=null
 return {
  update(d,now,dt){
   const {at,q,slam}=prowler(d,now)
   cat.visible=at<17.21
   pulse.visible=slam>=0&&slam<1.6
   if(pulse.visible){
    pulse.position.x=q[0];pulse.position.y=4.861
    for(const [i,o]of bands.entries()){
     const v=clamp(slam*.828-.066*i)
     o.visible=v>0&&v<1
     o.scale.setScalar(.837+5.711*v)
     o.material.opacity=.519*(1-v)
    }
   }
   if(!cat.visible)return
   if(!watcher&&world.catRig?.cat){
    watcher=bindWatchman(cat,world.catRig.cat,m,false)
    cat.traverse(o=>{if(o.isMesh)o.castShadow=false})
   }
   if(!watcher)return
   const approach=curve(at/5.356),leave=curve((at-11.318)/5.62),paw=curve((slam+.46)/.474)*(1-curve(slam/.816))
   const close=approach-leave
   cat.scale.setScalar(30.924)
   cat.rotation.y=PI-.174+(.61-approach*.591)+leave*.721
   cat.position.set(q[0]+(1-approach)*17.639-leave*13.142,0,16.84+8.65*(1-close)-paw*.346)
   const phase=slam>-.42&&slam<.431?'bat':close>.78?'watch':'patrol'
   watcher.update({q:[q[0],0,0],v:close>.78?0:.173,phase,yaw:0,at:now-(slam+.334)*1000,until:now+822,
     aim:[q[0]+.128*sin(at),0,-1]},now,dt)
  },
  dispose(){watcher?.dispose()}
 }
}
export function glasshouse(g,m,world){
 outerRoom(g,m);tank(g,m)
 return visitor(g,m,world)
}
