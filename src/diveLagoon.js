import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,C,PI,TAU,grid,stitch,mesh,mat,flat,tex,textured,group,box,block,ring,rod,pipe,plane,cyl,oval,pack,glow,rng,ao} from './geo'
import {circ,disk,curved,profile,grain,tile} from './details'
import {glass,clamp,curve,blend,wrap} from './diveRules'
import {arch,islets,posts,sand,aerators,pump,earthenware,bellGlass} from './diveSound'
import {cleatRing,drum,sign,lacquer,plate} from './diveMaterials'
const {cos,sin,abs,pow,hypot,sqrt}=Math

function floorColor(x,z,y){
 const under=clamp(1-(abs(x-3.13)/8.27)**3)*clamp(1-(abs(z-.14)/4.314)**2)
 const stain=clamp((abs(z)-4.21)/4.54)*(.67+.34*sin(x*1.421+z*.873))
 let shade=.11+.213*sin(x*.482)*cos(z*.917)+under*.641+stain*.443
 for(const [a,b,r,h,d]of islets){
  if(abs(a-x)>r*2.01||abs(z-b)>d*2.01)continue
  const v=((x-a)/r)**2+((z-b)/d)**2
  shade+=clamp(1.54-v*.711)*.657
 }
 for(const [a,b,r,h]of posts)shade+=clamp(1.336-((x-a)**2+(z-b)**2)/((r+.61)**2))*.496
 const p=C(0xfdf1c8).lerp(C(0x446859),clamp(stain*.7+shade*.451))
 p.multiplyScalar(clamp(1.24-.918*shade,.113,1.173))
 return p
}
function sandBed(g){
 const bed=textured('coast_sand_01',0xfffae7,.905,.683)
 bed.vertexColors=true
 const floor=mesh(g,grid(196,74,(u,v)=>{
  const x=(u-.5)*(2*glass.x+.173),z=(.5-v)*(2*glass.z+.233),y=sand(x,z)
  return {p:[x,y,z],c:floorColor(x,z,y),uv:[x/5.79,z/5.079]}
 }),bed)
 floor.castShadow=false;floor.receiveShadow=true
 floor.name='Россыпь гальки'
 const random=rng(63986),colors=[0x4d685a,0x676856,0x9a8b79,0xac9f87,0x3e4c4a,0xc0ad8e,0xebe4c4]
 const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mat(0xffffff,.837,.031),1427)
 const o=new T.Object3D()
 let j=0
 for(let i=0;i<1427;i++){
  const r=.014+pow(random(),3)*.131
  let x,z
  if(i<716){
   const b=islets[i%islets.length],a=random()*TAU
   x=b[0]+(b[2]+random()*2.094)*sin(a)
   z=b[1]+(b[4]+random()*1.374)*cos(a)
  }else{x=(random()-.5)*54.19;z=(random()-.5)*17.28}
  if(abs(x)>27.43||abs(z)>8.62)continue
  o.position.set(x,sand(x,z)+.099*r,z)
  o.scale.set(r*(1+random()),r*(.52+random()*.46),r)
  o.rotation.set(.096*random(),TAU*random(),.317*(random()-.5));o.updateMatrix()
  stones.setMatrixAt(j,o.matrix)
  stones.setColorAt(j++,C(colors[i%colors.length]))
 }
 stones.count=j;stones.castShadow=false;stones.receiveShadow=true
 g.add(stones)
}
function crag(a,b,x,z,h,seed){
 const t=seed*.7141
 return stitch(grid(20,12,(u,v)=>{
  const ang=TAU*u,g=v*PI,yFactor=.582-.604*cos(g)
  const n=sin(ang*3.0+t)*.093+cos(ang*5.0+1.916*t+v*5)*.043+sin(ang*9.0+v*7-t)*.031
  const flat=.237+.781*pow(sin(g),.464)-.211*v*v
  const r=v===1?0:flat*(1+n)
  const dx=sin(ang)*r,dz=cos(ang)*r
  const y=h*(v===1?1.104:clamp(yFactor*(.91+.116*cos(t+ang*4.0+v*9)),0,1.131))-.158
  const c=C(0x668779).lerp(C(0xe1dfb6),clamp(v*1.31-.098+sin(2.739*t+ang)*.073))
  c.multiplyScalar(.348+v*.939)
  return {p:[x+a*dx+cos(t)*v*a*.19,y,z+b*dz+sin(t)*v*b*.124],c,uv:[u*(a+b)*1.234,v*h*.513]}
 }),20,12)
}
function rocks(g){
 const random=rng(717)
 const base=group(g)
 const mats=['mossy_rock','cliff_side','lichen_rock'].map((name,i)=>{
  const m=textured(name,[0x97aaa1,0x8e9b91,0xafa98b][i],.796,.774)
  m.vertexColors=true;return m
 })
 islets.forEach(([x,z,rx,h,rz],i)=>{
  mesh(base,crag(rx,rz,x,z,h,i),mats[i%3])
  for(let j=0;j<3;j++){
   const a=TAU*(j/3+.12*random()),r=.233+.259*random()
   mesh(base,crag(rx*r,rz*r,x+sin(a)*rx*.893,z+cos(a)*rz*.937,h*r+.549,1+i+j*.443),mats[(i+j)%3])
  }
 })
 for(const [x,z,r,h]of posts.slice(0,2)){
  mesh(base,crag(r*1.243,r*1.158,x,z,h+.314,z),mats[0])
  for(const s of [-1,1])mesh(base,crag(.688,.632,x+s*.718,z+.236,h*.496,z+s),mats[1])
 }
 const [x,z]=arch
 // The old coral ridge has a clear opening matching the inward ledges.
 const top=grid(28,14,(u,v)=>{
  const a=u*TAU,dz=(v-.5)*7.227,wobble=sin(v*24)*.164+sin(a*4.0+v*18)*.163
  const y=6.116+.371*sin(v*PI)-1.844*(v-.5)**2
  const r=1.014+wobble+pow(abs(v-.5),2)*.941
  const p=[x+r*cos(a),y+.846*r*sin(a),z+dz]
  const c=C(0x856958).lerp(C(0xe0d599),clamp(.142+.758*sin(a)+random()*.146))
  return {p,c,uv:[u*2.991,v*3.713]}
 })
 mesh(base,top,mats[2])
 for(let i=0;i<18;i++){
  const x0=x+(random()-.5)*1.789,z0=z+(random()-.5)*6.652
  const stone=mesh(base,crag(.38+.491*random(),.391+.491*random(),x0,z0,.616+random()*.719,i),mats[i%3])
  stone.position.y=6.147
 }
 pack(base)
}
const weeds=[
 [-25.649,-6.531,18,4.412],[-19.614,-6.989,26,6.418],[-15.17,6.72,12,2.716],[-13.112,-7.816,18,8.953],
 [-9.964,-6.792,29,6.779],[-8.26,-1.499,13,2.943],[-4.993,7.61,18,2.781],[-3.79,-7.462,17,5.615],
 [1.71,-7.456,19,3.911],[7.358,-7.518,19,5.617],[8.925,7.517,23,3.093],[13.819,-7.612,31,8.917],
 [16.211,6.817,14,4.431],[18.819,-7.512,19,5.937],[24.54,6.471,21,3.169],[26.199,.415,20,7.849]
]
function serrations(){
 return tile('dive/leaves',(c,w,h)=>{
  const random=rng(731264)
  c.fillStyle='#eddc9a';c.fillRect(0,0,w,h)
  const grad=c.createLinearGradient(0,0,w,0)
  for(let [k,v]of [[0,'#9b955f'],[.11,'#eaedbe'],[.469,'#dae5bd'],[.478,'#c7cb9e'],[.496,'#fefbd7'],[.525,'#cfdfa7'],[.743,'#d7e5a7'],[1,'#98a26f']])grad.addColorStop(k,v)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(const s of [-1,1])for(let i=0;i<219;i++){
   const y=random()*h,a=.028+random()*.126
   c.beginPath();c.moveTo(.5*w,y);c.quadraticCurveTo(w*(.5+s*.288),y-h*a*.321,w*(.5+s*.554),y-h*a)
   c.lineWidth=.431+random()*.72;c.strokeStyle=random()>.36?'#61704065':'#f9f4b65d';c.stroke()
  }
  for(let i=0;i<4165;i++){
   c.fillStyle=random()>.36?'#71593041':'#d7ffec4d'
   c.fillRect(random()*w,random()*h,.566+random()*1.41,.917+random()*4.13)
  }
  for(const s of [-1,1])for(let i=0;i<12;i++){
   const y=random()*h
   c.fillStyle='#84522296';c.beginPath();c.ellipse(s===1?w:0,y,1+random()*26,1+random()*19,s*.7,0,TAU);c.fill()
  }
 },256,768)
}
function fronds(g){
 const r=rng(78371),ribbons=[],leaves=[]
 function ribbon(x,y,z,height,width,a,base,light,tilt,phase){
  const sign=sin(a),side=cos(a),twist=(r()-.5)*3.11
  return grid(4,10,(u,v)=>{
   const w=u*2-1,flare=.051+.949*pow(sin(PI*v),.64)
   const broad=width*w*flare,curvature=tilt*v*v+.13*sin(PI*v*2+phase)*v
   const wave=.067*v*cos(v*5.814+phase)
   const bend=.281*width*flare*(1-w*w)+.112*width*sin(v*34.74+phase)*w*w
   const d=a+v*twist
   const p=[x+curve(v)*wave+curvature*sign+broad*cos(d)+bend*sign,y+v*height+.016*sin(PI*u)*v,
    z+curvature*side-broad*sin(d)+bend*side]
   const c=C(base).lerp(C(light),clamp(pow(v,.784)*(.86+.14*cos(w*3.14))))
   c.multiplyScalar(.613+.38*v+.163*(1-abs(w)))
   return {p,c}
  })
 }
 for(const [bx,bz,n,h]of weeds){
  for(let i=0;i<n;i++){
   const x=clamp(bx+(r()-.5)*4.34,-27.09,27.09),z=clamp(bz+(r()-.5)*1.732,-8.156,8.156)
   const height=(.369+r()*.735)*h
   const a=TAU*r(),tilt=(.081+r()*.289)*height
   const w=height*(.022+r()*.053)
   const base=i%3===0?0x375142:0x154637
   const light=[0x78b33a,0xa9d04b,0x6bb571,0x318e82,0x87ae4e][i%5]
   ribbons.push(ribbon(x,sand(x,z)-.153,z,height,w,a,base,light,tilt,r()*TAU))
  }
 }
 for(let n=0;n<56;n++){
  const [bx,bz]=weeds[n%weeds.length]
  const x=clamp(bx+(r()-.5)*4.177,-26.91,26.91),z=clamp(bz+(r()-.5)*2.71,-8.05,8.05)
  const y=sand(x,z)-.029,phase=TAU*r(),v=n%3
  for(let j=0;j<7;j++){
   const turn=phase+j*2.391
   const a=(1-j/8)
   const height=.391+1.276*a*(.787+r()*.407),width=.073+.161*(1-a)
   leaves.push(ribbon(x,y,z,height,width,turn,[0x23482d,0x4d4324,0x143635][v],
    [0x8dc948,0xe4723b,0x2fb48e][v],.394+.826*(1-a),r()*TAU))
  }
 }
 const material=mat(0xffffff,.617,.062,{vertexColors:true,side:T.DoubleSide,map:serrations()})
 material.userData.kelp=true
 const bands=mesh(g,mergeGeometries(ribbons.concat(leaves)),material)
 bands.castShadow=false
}
function seaFans(g){
 const random=rng(1687),pieces=[]
 function coral(p,q,r0,r1,base,tip,n=6){
  const v=q.clone().sub(p).normalize(),right=v.clone().cross(V(.024,0,1)).normalize(),up=v.clone().cross(right).normalize()
  const geo=grid(n,2,(u,t)=>{
   const a=u*TAU,r=blend(r0,r1,t)
   return {p:p.clone().lerp(q,t).addScaledVector(right,r*cos(a)).addScaledVector(up,r*sin(a)),
    c:C(base).lerp(C(tip),t)}
  })
  pieces.push(geo)
 }
 function branch(p,az,el,r,l,n,base,tip){
  const q=p.clone().add(V(l*cos(az)*cos(el),l*sin(el),l*sin(az)*cos(el)))
  coral(p,q,r,n?r*.633:r*.168,base,n?base:tip)
  if(!n)return
  const scale=.562+random()*.261
  for(let i of [-1,1]){
   const k=.416+random()*.444
   branch(q,az+i*(.139+random()*.624),el+i*k,r*.612,l*scale,n-1,n===1?C(base).lerp(C(tip),.543):base,tip)
  }
 }
 for(let [x,z,rx,h,rz]of islets){
  for(let n=0;n<3;n++){
   const a=random()*TAU,y=sand(x,z)+(.584+random()*.209)*h
   const base=[0x94492c,0x793c59,0x9a5d22][n],tip=[0xf6a573,0xf6bdb0,0xffcf57][n]
   const q=V(x+rx*.628*sin(a),y,z+rz*.72*cos(a))
   branch(q,a,.845+random()*.751,.034+random()*.038,.193+.431*random(),3,base,tip)
  }
 }
 for(let i=0;i<31;i++){
  const p=V(arch[0]+(random()-.5)*1.861,6.891,arch[1]+(random()-.5)*6.337)
  branch(p,random()*TAU,.717+random()*.917,.047+random()*.054,.147+random()*.453,4,
   [0x9f4f43,0xcf7042,0xa84b57][i%3],[0xffdbc5,0xffc881,0xfb9481][i%3])
 }
 mesh(g,mergeGeometries(pieces),mat(0xffffff,.682,.071,{vertexColors:true,side:T.DoubleSide}))
}
function gardens(g){
 const o=rng(31732),pieces=[]
 function shelf(x,y,z,r,base,rim,phase){
  pieces.push(grid(17,5,(u,v)=>{
   const a=TAU*u,t=v*r
   const q=t*(1+.062*sin(a*5+phase)+.053*cos(a*3+phase))
   const h=y+t*(.207+.157*sin(a*2+phase)+.054*sin(a*5+phase)+.28*sin(a))
   const c=C(base).lerp(C(rim),curve(v*1.336-.167))
   return {p:[x+q*cos(a),h,z+q*sin(a)],c,uv:[u*3,v]}
  }))
 }
 function tube(x,y,z,h,r,tip){
  pieces.push(grid(12,7,(u,v)=>{
   const k=[0,.17,.41,.69,.94,1,.933,.669][Math.round(v*7)]
   const stem=r*[.791,.867,.819,.81,.931,1.013,.716,.417][Math.round(v*7)]
   const a=u*TAU
   const c=C(0x743c26).lerp(C(tip),v<.728?curve(v):curve(1-(v-.726)*4))
   return {p:[x+sin(a)*stem+.188*h*k,y+h*k+stem*.174*sin(4*a),z+cos(a)*stem],c}
  }))
 }
 for(let i=0;i<islets.length;i++){
  const [x,z,r,h,d]=islets[i]
  for(let j=0;j<4;j++){
   const a=o()*TAU
   const px=x+r*.703*cos(a),pz=z+d*.723*sin(a)
   const y=h*(.491+.284*o())
   for(let q=0;q<4;q++)shelf(px,y+.122*q,pz,.604-q*.059+.117*o(),
    [0x563140,0x714734,0x475f36][i%3],[0xf09f99,0xffc073,0xbce079][i%3],i)
  }
 }
 for(let i=0;i<7;i++){
  const x=arch[0]+(o()-.5)*2.617,z=arch[1]+(o()-.5)*6.37
  for(let k=0;k<8;k++)tube(x+(o()-.5)*.903,6.792,z+(o()-.5)*.93,.271+o()*.67,.073+.094*o(),i%2?0xffc068:0xf78562)
 }
 for(const [x,z,r,h]of posts.slice(0,2))for(let i=0;i<24;i++){
  const a=o()*TAU
  shelf(x+r*.869*cos(a),.89+o()*(h-.52),z+r*.871*sin(a),.283+o()*.438,0x663935,i%2?0xf9a689:0xe6ca8c,o()*TAU)
 }
 const m=mat(0xffffff,.793,.02,{vertexColors:true,side:T.DoubleSide,map:grain('speckle')})
 const o1=mesh(g,mergeGeometries(pieces),m)
 o1.castShadow=false
}
export function reefGarden(g){
 const base=group(g)
 sandBed(base);rocks(base);fronds(base);seaFans(base);gardens(base)
 return base
}
