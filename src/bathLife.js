import * as T from 'three'
import {C,box,block,cyl,flat,group,grid,mat,mesh,oval,pack,plane,PI,pipe,ring,rod,rng,stitch,TAU} from './geo'
import {circ,disk,edging,grain,tile} from './details'
import {scenery} from './worldProps'

// Foam collects against the curved sides of the tub, with little islands of
// open water. The normal perturbation and wake use the existing PBR lighting.
function lather(){
 return tile('room/lather',(c,W,H)=>{
  const next=rng(5191)
  const gradient=c.createLinearGradient(0,0,0,H)
  for(let [t,value] of [[0,'#a1b7ae'],[.34,'#619695'],[.59,'#467e83'],[1,'#79a8a2']])gradient.addColorStop(t,value)
  c.fillStyle=gradient;c.fillRect(0,0,W,H)
  // Reflections of the sash and flecks in the glaze.
  for(let i=0;i<136;i++){
   let x=W*next(),y=H*next(),d=6+next()*18
   c.fillStyle='rgba(214,238,234,'+(next()*.144)+')'
   c.beginPath();c.ellipse(x,y,d,.7+.93*next(),next()*.3-.15,0,TAU);c.fill()
  }
  const m=v=>Math.sign(v)*Math.abs(v)**.693
  for(let i=0;i<96;i++){
   let a=TAU*next()
   let r=i<42?.993:i<66?.832+next()*.146:.4+next()*.477
   let x=W*(.5+.463*m(Math.sin(a))*r),y=H*(.5+.457*m(Math.cos(a))*r)
   let size=i<42?31:7+next()**2*29
   let count=11+Math.round(size*1.91)
   for(let j=0;j<count;j++){
    let d=TAU*next(),u=size*next()
    let xx=x+Math.cos(d)*u,yy=y+Math.sin(d)*u
    let s=1.47+next()**2*(i<65?8.61:4.91)
    c.fillStyle='rgba(245,248,236,'+(.349+next()*.451)+')'
    c.beginPath();c.arc(xx,yy,s,0,TAU);c.fill()
    c.lineWidth=.67
    c.strokeStyle='#61989767';c.stroke()
    c.strokeStyle='#fffcebda'
    c.beginPath();c.arc(xx,yy,s*.77,.972*PI,1.522*PI);c.stroke()
   }
  }
 },1024,512)
}
function foldedBoat(w,x,z){
 const root=group(w.live,x,.519,z)
 const child=group(root)
 const paper=mat(0xffefd2,.884,0,{map:grain('silk'),side:T.DoubleSide})
 const warm=mat(0xd6c4a9,.843,0,{map:grain('silk'),side:T.DoubleSide})
 const stamp=tile('room/boat-17',(c,W,H)=>{
  const next=rng(519)
  c.fillStyle='#f7e9cc';c.fillRect(0,0,W,H)
  for(let i=0;i<1842;i++){
   c.fillStyle=next()<.5?'#fffbed5f':'#835e3827'
   c.fillRect(W*next(),H*next(),1+next()*5,1)
  }
  c.fillStyle='#b03c2c';c.fillRect(0,94,W,11);c.fillRect(0,88,W,2)
  c.fillStyle='#30424c';c.font='bold 34px Georgia';c.textAlign='center';c.fillText('З А Р Я',W*.5,71)
  for(let side of [-1,1]){
   let x=W*.5+side*121
   c.beginPath();c.arc(x,59,8,0,TAU);c.fill()
  }
 },512,128)
 const hull=mat(0xffffff,.878,0,{map:stamp,vertexColors:true})
 const lining=mat(0xeee0c6,.888,0,{map:grain('silk'),side:T.BackSide})
 const face=(a,b,c,d,m)=>mesh(child,grid(1,1,(u,v)=>v?(u?d:c):(u?b:a)),m)
 for(let s of [-1,1]){
  const mid=[0,.096,.073*s]
  const base=[0,-.006,.049*s]
  for(let a of [-1,1]){
   const left=[.138*a,-.006,.013*s],tip=[.201*a,.078,.001*s]
   const fold=grid(1,1,(u,v)=>{
    const p=v?(u?tip:mid):(u?left:base)
    return {p,uv:[.5+p[0]*s/.402,(p[1]+.006)/.102],c:!v?0xe5c9a6:a>0?0xe7d9c6:0xffffff}
   },a!==s)
   mesh(child,fold,hull)
   mesh(child,fold,lining)
   face([0,.033,.011*s],[a*.095,.041,.007*s],[0,.157,0],[0,.157,0],a>0?warm:paper)
  }
 }
 pack(child)
 const film=flat(0x37595c,{transparent:true,opacity:.639,depthWrite:false})
 const filmShape=oval(root,0,.003,0,.155,.002,.059,film,17)
 filmShape.renderOrder=1
 const home=x,bobSeed=1.919
 let tilt=0
 w.tick((t,dt,s,pos)=>{
  if(!root.parent?.parent?.visible)return
  const d=(pos.x-home)**2+(pos.z-z)**2+(pos.y-.52)**2
  tilt+=(Math.max(0,1-d*.621)-tilt)*(1-Math.exp(-dt*3.71))
  root.position.x=home+.045*Math.sin(.239*t)
  root.position.z=z+.057*Math.cos(.351*t)
  root.rotation.y=.138+.112*Math.sin(t*.343)+tilt*.141*Math.cos(t*1.12)
  child.position.y=.002*Math.sin(2.47*t+bobSeed)
  child.rotation.x=(.021+tilt*.13)*Math.cos(t*1.833)
  child.rotation.z=.028*Math.sin(t*2.81)+tilt*.073*Math.cos(t*3.743)
 })
}
export function bathWater(w,g,m,x,z,sample){
 const clock={value:0}
 const water=mat(0xe1f0e8,.167,.199,{map:lather(),envMapIntensity:1.716})
 water.userData.skipBake=true
 water.customProgramCacheKey=()=>'wash-water'
 water.onBeforeCompile=shader=>{
  shader.uniforms.bathT=clock
  shader.fragmentShader='uniform float bathT;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   float u=vMapUv.x, v=vMapUv.y;
   float w1=.018*sin(163.*u+25.*v+2.81*bathT)+.013*cos(211.*v-31.*u+1.87*bathT);
   float w2=.014*sin(101.*v+42.*u+3.93*bathT)+.021*sin(32.*v-61.*u+.89*bathT);
   normal=normalize(normal+mat3(viewMatrix)*vec3(w1,0.,w2));
  `)
 }
 mesh(g,grid(60,8,(u,v)=>{
  let [px,y,pz]=sample(u,.716)
  px*=.947*(1-v);pz*=.894*(1-v)
  return {p:[px,.52+.00071*Math.cos(px*8+pz*7),pz],uv:[.5+px/2.436,.5-pz/1.086]}
 }),water)
 const dapples=mat(0xf8f8ea,.186,.033,{envMapIntensity:1.382})
 const next=rng(819)
 for(let j=0;j<42;j++){
  const a=next()*TAU,r=.818+.119*next()
  let px=Math.sin(a)*r,pz=.476*Math.cos(a)*r
  const size=.004+.012*next()
  let o=oval(g,px,.521,pz,size,size*.632,size,dapples,7)
  o.castShadow=false
 }
 const k=group(w.live,x-.727,.5216,z-.427)
 const ring1=ring(k,0,0,0,.173,.0038,flat(0xfafffe,{transparent:true,opacity:.69,depthWrite:false}),28)
 const ring2=ring(k,0,0,0,.133,.0022,ring1.material,28)
 ring1.rotation.x=ring2.rotation.x=-PI*.5
 const drop=oval(k,0,.331,0,.0042,.009,.0042,mat(0xc3d8d9,.166,.461),9)
 w.tick(t=>{
  clock.value=t%1200
  let f=(t*.439)%1
  drop.visible=f<.128
  if(drop.visible)drop.position.y=.418-.423*(f/.128)**2
  const after=Math.max(0,Math.min(1,(f-.123)/.317))
  ring1.visible=ring2.visible=after>0&&after<1
  ring1.material.opacity=after>0?(1-after)*.41:0
  ring1.scale.setScalar(.014+after*.517)
  ring2.scale.setScalar(.021+after*.517)
 })
 foldedBoat(w,x-.173,z+.172)
}

function coastalPrint(g,m){
 const map=tile('room/washprint',(c,W,H)=>{
  const next=rng(448)
  c.fillStyle='#e6daba';c.fillRect(0,0,W,H)
  c.strokeStyle='#967b51';c.lineWidth=3;c.strokeRect(21,21,W-42,H-42)
  c.fillStyle='#264c52';c.font='bold 27px Georgia';c.textAlign='center';c.fillText('П Т И Ц Ы   З А Л И В А',W/2,76)
  c.fillStyle='#896e44';c.fillRect(83,91,W-166,2)
  c.fillStyle='#c7ceb3';c.beginPath();c.arc(261,301,179,0,TAU);c.fill()
  function gull(x,y,a,s){
   c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
   for(let j of [-1,1]){
    c.save();c.scale(1,j)
    c.fillStyle=j>0?'#e7dcc4':'#fbf2df';c.strokeStyle='#3b5c5a';c.lineWidth=1.4
    c.beginPath();c.moveTo(-38,1);c.quadraticCurveTo(-34,42,9,88)
    c.quadraticCurveTo(-13,174,-5,212);c.quadraticCurveTo(6,196,19,163)
    c.quadraticCurveTo(36,127,51,91);c.quadraticCurveTo(27,46,34,-1);c.lineTo(-38,1);c.fill();c.stroke()
    c.fillStyle='#475c5a';c.beginPath();c.moveTo(-8,154);c.lineTo(-6,214);c.lineTo(26,146);c.quadraticCurveTo(8,172,-8,154);c.fill()
    for(let i=0;i<11;i++){
     c.strokeStyle='#6d7f7768';c.beginPath();c.moveTo(-18+2.82*i,44+i*5);c.lineTo(12+1.6*i,116+i*4.27);c.stroke()
    }
    c.restore()
   }
   c.fillStyle='#f4e8d1';c.beginPath();c.moveTo(-113,23);c.quadraticCurveTo(-65,17,-37,15)
   c.bezierCurveTo(39,32,52,8,97,0);c.bezierCurveTo(44,-7,33,-28,-34,-17);c.lineTo(-111,-22);c.lineTo(-72,0);c.fill()
   c.fillStyle='#325252';c.beginPath();c.ellipse(76,-1,19,11,.021,0,TAU);c.fill()
   c.fillStyle='#f6e5c3';c.beginPath();c.arc(83,-5,3,0,TAU);c.fill()
   c.fillStyle='#a64930';c.beginPath();c.moveTo(93,-5);c.lineTo(131,2);c.lineTo(93,5);c.fill()
   c.restore()
  }
  gull(248,291,-.889,.872)
  gull(372,420,-1.171,.381)
  c.fillStyle='#315052';c.font='italic 29px Georgia';c.fillText('Речная крачка',W/2,536)
  c.font='italic 19px Georgia';c.fillText('Sterna hirundo',W/2,569)
  for(let i=0;i<4100;i++){
   c.fillStyle=i%2?'#70562b24':'#fffde933';c.fillRect(next()*W,next()*H,2,next()*3)
  }
 },502,627)
 const picture=group(g,-11.748,2.108,-1.324)
 picture.rotation.y=PI*.5
 box(picture,0,0,0,.941,1.163,.022,m.oak)
 edging(picture,0,0,.027,.943,1.178,.051,.042,m.nut)
 plane(picture,0,0,.021,.871,1.114,mat(0xffffff,.77,0,{map}))
}
export function toiletries(w,g,m){
 coastalPrint(g,m)
 scenery(w,'Linen',[
  [-11.213,1.885,-2.889,0,1.176],
  [-11.212,2.045,-2.895,.04,1.148,0x97c8be],
  [-9.397,1.427,-3.457,-PI*.5,.932,0xf4e8d6]
 ])
 w.contact(-11.213,1.883,-2.889,.671,.542,.68)
 scenery(w,'Soap',[[-9.402,1.427,-3.844,.158,.871]])
 const p=group(g,-9.408,0,-3.688)
 block(p,0,1.404,0,.344,.044,.891,m.cane,1.16,.007)
 for(let a of [-1,1]){
  rod(p,[-.161,1.214,.343*a],[.081,1.377,.343*a],.009,m.gun,7)
  box(p,-.159,1.29,.343*a,.023,.209,.039,m.chrome,.004,1)
 }
 w.hit(-9.408,1.404,-3.688,.344,.044,.891)
 w.contact(-9.402,1.427,-3.844,.194,.193,.65)
 w.contact(-9.398,1.427,-3.454,.479,.59,.64)
 // The clay rail warmer has exposed wall unions and a thermostat.
 const rack=group(g,-9.439,.519,-.241)
 cyl(rack,0,0,0,.034,.111,m.chrome,9,.029)
 rod(rack,[0,.008,0],[.092,.008,0],.019,m.gun,11)
 rod(rack,[.066,.008,0],[.126,.008,0],.036,m.shell,17,.041)
 for(let y of [.058,.172])cyl(rack,0,y,0,.024,.072,m.chrome,9)
 pipe(rack,[[0,-.048,0],[0,-.086,0],[0,-.101,.117]],.016,m.chrome,15,7)
 const mats=mat(0xeed7a8,.873,.029,{map:grain('silk')})
 for(let j=0;j<64;j++){
  const x=-9.132+j*.0267
  for(let s of [-1,1])rod(g,[x,.012,-2.375+.389*s],[x-.006,.002,-2.375+.414*s],.0046,mats,5)
 }
 w.contact(-8.291,.001,-2.371,2.061,1.16,.523)
}
