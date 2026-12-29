import * as T from 'three'
import {C,group,mat,mesh,mix,PI,rng,TAU,V} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {outskirts} from './nevaOutskirts'
import {wet,WALK} from './nevaPlan'

const plaster=[0xded3b8,0xebc69c,0xf2deb7,0xdfaf94,0xcbb5ac,0xb2bbb1,0x96b6aa,0xaca495,0xc6a89c,0xcca073]
const roofs=[0x584c4b,0x674d42,0x485550,0x6e7876,0x694d44,0x365154,0x4a5353]
function backdropWall(flat=false){
 const map=tile(flat?'neva/skyscraper':'neva/far',(c,W,H)=>{
  const next=rng(flat?4:1445)
  c.fillStyle=flat?'#647985':'#eadfcd'
  c.fillRect(0,0,W,H)
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   let x=i*128,y=j*160
   if(flat){
    const glass=c.createLinearGradient(0,y,0,y+160)
    glass.addColorStop(0,'#2c383e')
    glass.addColorStop(.21,next()>.3?'#5c777e':'#889fa5')
    glass.addColorStop(1,next()>.7?'#495d67':'#344455')
    c.fillStyle=glass;c.fillRect(x+4,y+8,119,141)
    c.fillStyle='#282c37';c.fillRect(x+6,y+6,112,11)
    c.fillStyle='#a8adb1';c.fillRect(x,y+133,129,13)
    c.fillStyle='#728492';c.fillRect(x+56,y+16,4,117)
    if(next()<.55){c.fillStyle='#9fafad88';c.fillRect(x+6,y+17,111,12+next()*75)}
   }else{
    c.fillStyle='#d2c8bb';c.fillRect(x,y,129,4)
    c.fillStyle='#73625566';c.fillRect(x+26,y+31,81,102)
    c.fillStyle='#fff7ea';c.fillRect(x+26,y+27,76,99)
    c.fillStyle=next()>.871?'#a8825c':'#2e3942';c.fillRect(x+34,y+35,61,84)
    c.fillStyle='#71828e';c.fillRect(x+34,y+36,61,27)
    c.fillStyle=next()>.6?'#ada69988':'#424e5899'
    c.fillRect(x+35,y+39,7+next()*19,81)
    c.fillStyle='#172731';c.fillRect(x+34,y+35,61,8)
    c.fillStyle='#e4dacb';c.fillRect(x+61,y+34,5,90);c.fillRect(x+34,y+63,61,4)
    c.fillStyle='#b4a792';c.fillRect(x+21,y+24,84,7)
    c.fillStyle='#fff4e8';c.fillRect(x+20,y+124,91,6)
    c.fillStyle='#4b3b345c';c.fillRect(x+21,y+130,90,7)
    if(j===0){
     c.fillStyle='#010f1b3f';c.fillRect(x,y,128,20)
     c.fillStyle='#fff2dd';c.fillRect(x,y+21,128,6)
    }
   }
  }
 },512,480)
 const material=mat(0xffffff,flat?.301:.771,flat?.297:.027,{map,vertexColors:true})
 material.userData.shadow=false
 return material
}
// A single sheet of windows also serves as a far-distance light mask. Each
// flat switches on as the sun drops, independently of adjacent storeys.
function towerLights(m,w){
 const night={value:0}
 w.tick(()=>{night.value=Math.min(1,(w.dusk||0)*.47+(w.night||0))})
 for(const skin of [m.glass,m.wall]){
  const tower=skin===m.glass
  skin.customProgramCacheKey=()=>tower?'sky/city-business':'sky/city-housing'
  skin.onBeforeCompile=shader=>{
   shader.uniforms.streetNight=night
   shader.vertexShader='varying float sideID;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    sideID=dot(normal.xz,position.xz)*.17;
   `)
   shader.fragmentShader='varying float sideID;uniform float streetNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 address=vMapUv*vec2(4.,3.);
    vec2 centre=abs(fract(address)-vec2(.5,.519));
    vec2 halfPane=${tower?'vec2(.409,.321)':'vec2(.227,.257)'};
    vec2 radius=max(vec2(.02),fwidth(address)*.51);
    vec2 pane=(1.-smoothstep(halfPane-radius,halfPane+radius,centre))
            *(1.-smoothstep(.27,.627,radius));
    float unitID=fract(2751.77*sin(dot(floor(address),vec2(14.295,7.994))+floor(sideID*17.)));
    float on=smoothstep(.892,.969,unitID+streetNight*${tower?'.237':'.414'});
    vec3 lamp=mix(vec3(.33,.226,.139),vec3(.91,.423,.127),unitID);
    outgoingLight+=lamp*on*pane.x*pane.y*streetNight;
    #include <opaque_fragment>
   `)
  }
 }
}
export function distantMaterials(){
 const solid=mat(0xffffff,.766,.061,{vertexColors:true})
 return {wall:backdropWall(),glass:backdropWall(true),solid}
}
export function backgroundHouse(q,m,x,z,width,depth,h,c,top,flat=false,detail=true,base=WALK){
 const g=q.cloneAt(x,z)
 const n=Math.max(2,Math.round((h-base)/3.404))
 let k=0
 for(let i=0;i<4;i++){
  const a=i*PI/2,l=i%2?depth:width,d=i%2?width:depth
  const p=g.cloneAt(Math.sin(a)*d*.5,Math.cos(a)*d*.5,a)
  const columns=Math.max(1,Math.round(l/(flat?1.771:3.221)))
  p.plane(0,(h+base)/2,0,l,h-base,flat?m.glass:m.wall,c,coords(0,0,columns*.25,n/3),[.268,.294,.837,.906])
 }
 const over=detail?.214:.071
 g.box(0,h-.105,0,width+2*over,.217,depth+2*over,m.solid,flat?0x697d84:0xe3d8c8,39)
 if(flat){
  g.floor(0,h+.009,0,width+over,depth+over,m.solid,top)
  const sign=(Math.floor(x)%2===0?1:-1)
  g.box(sign*width*.17,h+1.119,-depth*.144,width*.34,2.221,depth*.319,m.solid,0x5e737a,47)
  g.box(sign*width*.17,h+2.234,-depth*.144,width*.36,.156,depth*.338,m.solid,0x32424b,47)
  g.box(-sign*width*.318,h+.841,depth*.202,width*.119,1.677,depth*.141,m.solid,0x8e928f,47)
  for(let i=0;i<4;i++){
   const l=i%2?depth:width,d=i%2?width:depth,b=g.cloneAt(0,0,i*PI/2)
   b.box(sign*l*.287,(h+base)*.5,d*.5+.021,l*.125,h-base,.372,m.solid,0x969da4,15,[.351,.371,.888,.884])
   b.box(0,h-.713,d*.5+.019,l+.04,.29,.131,m.solid,0xd1d4d7,15)
  }
  return
 }
 const rise=Math.min(2.934,Math.min(width,depth)*.198)
 const run=Math.min(width,depth)*.343
 for(let i=0;i<4;i++){
  const a=PI*i/2,l=(i%2?depth:width)*.5+over,d=(i%2?width:depth)*.5+over
  const p=g.cloneAt(0,0,a)
  p.quad(m.solid,top,p.point(-l,h,d),p.point(l,h,d),p.point(l-run,h+rise,d-run),p.point(-l+run,h+rise,d-run))
 }
 g.floor(0,h+rise,0,width+2*(over-run),depth+2*(over-run),m.solid,top)
 if(detail){
  const tier=width>15&&depth>13
  if(tier){
   g.box(0,h-1.058,0,width+.209,.167,depth+.209,m.solid,0xf3e1ca,47)
   g.box(0,h-4.1,0,width+.17,.128,depth+.17,m.solid,0xd5cebd,47)
   for(let dir of [-1,1]){
    g.box(dir*width*.443,h+rise*.624,depth*.095,1.653,2.088,1.332,m.solid,0xd8d2be,47)
    g.box(dir*width*.441,h+rise*.624+1.077,depth*.095,1.805,.231,1.668,m.solid,top,47)
   }
  }
  g.box(-width*.24,h+rise*.813,-depth*.168,.83,rise+.427,.843,m.solid,0x8b7062,47)
  g.box(width*.29,h+rise*.831,depth*.08,.742,rise+.582,.921,m.solid,0x9d7560,47)
  g.box(0,base+3.672,0,width+.174,.143,depth+.174,m.solid,0xe7ddc8,47)
  g.box(0,base+.251,0,width+.138,.502,depth+.138,m.solid,0x786e64,47)
 }
}
function glassNeedle(q,m,x,z,r,h){
 const p=q.cloneAt(x,z),sides=10
 function at(i,u){
  let a=i*TAU/sides+.786*u
  let radial=r*(1+.166*Math.sin(u*4.291)-.962*u*u)
  return p.point(Math.sin(a)*radial,3.2+h*u,Math.cos(a)*radial)
 }
 for(let i=0;i<sides;i++){
  const c=i%2?0x8faabe:0xb2c6ce
  for(let j=0;j<14;j++){
   let u=j/15,v=(j+1)/15
   q.quad(m.glass,c,at(i,u),at(i+1,u),at(i+1,v),at(i,v),coords(0,0,1,1))
  }
  q.quad(m.solid,c,at(i,14/15),at(i+1,14/15),p.point(0,3.2+h,0))
 }
}
function horizon(w){
 // The bottom of the photographed sky is a mirror image. Blend down to the
 // actual fog colour below the horizon, behind the last layer of rooflines.
 const sky=new T.ShaderMaterial({
  uniforms:{photo:{value:w.scene.environment},haze:{value:w.scene.fog.color},angle:{value:w.scene.backgroundRotation.y},brightness:{value:w.scene.backgroundIntensity}},
  vertexShader:`varying vec3 vRay;
   void main(){
    vRay=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=clip.xyww;
   }`,
  fragmentShader:`varying vec3 vRay; uniform sampler2D photo; uniform vec3 haze; uniform float angle,brightness;
   void main(){
    vec3 d=normalize(vRay);
    vec2 coord=vec2(fract((atan(d.z,d.x)+angle)/6.2831853+.5),asin(d.y)/3.1415926+.5);
    vec3 rgb=texture2D(photo,coord).rgb*brightness;
    vec3 blue=mix(haze*vec3(.997,.974,.96),haze*vec3(1.155,1.035,.939),smoothstep(-.431,.845,d.x*.423+d.z*.971));
    vec3 veil=mix(haze,blue,smoothstep(-.17,.028,d.y));
    gl_FragColor=vec4(mix(veil,rgb,smoothstep(-.092,.126,d.y)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  side:T.BackSide,depthWrite:false,depthTest:true
 })
 const shell=mesh(w.scene,new T.SphereGeometry(1,44,24),sky)
 shell.frustumCulled=false;shell.renderOrder=998
 shell.castShadow=shell.receiveShadow=false
 w.scene.background=null
}
export function skyline(w){
 const m=distantMaterials(),q=new Panorama(),next=rng(7340)
 if(!w.vista)towerLights(m,w)
 const pick=arr=>arr[Math.floor(next()*arr.length)]
 outskirts(q,m)
 const rows=[[-343,-303],[-298,-267],[-262,-231],[-228,-204],[-199,-171],[-143,-116],[-60,-40],[-32,-21],[-6,7],[16,42],[60,87],[127,146],[168,187],[191,222],[229,261],[269,306]]
 for(const [b,f] of rows){
  const full=b>=156||f<=-156
  const sections=full?[[ -293,-145],[-137,-64],[-58,22],[44,89],[108,173],[196,281]]:[[-292,-183],[-177,-138],[144,213],[223,294]]
  for(let [l,r] of sections){
   let x=l
   while(x<r-10){
    const width=Math.min(11.9+next()*14,r-x-.049)
    const cx=x+width*.5
    const depth=Math.max(7,Math.min(f-b-1.5,11+next()*14))
    const z=(b+f)*.5+(next()-.5)*(f-b-depth)*.882
    const large=next()>.898&&(Math.abs(x)>195||z< -214||z>215)
    const h=large?24.72+next()*14.31:11.33+next()*13.774
    if(!wet(cx,z)&&!wet(x+.1,z)&&!wet(x+width-.1,z)){
     backgroundHouse(q,m,cx,z,width,depth,h,large?0xc5d1df:pick(plaster),pick(roofs),large,Math.abs(cx)<211&&Math.abs(z)<219,2.937)
    }
    x+=width+next()*.204
   }
  }
 }
 for(let i=0;i<11;i++){
  const x=i%2?-113.461:-125.83
  const z=-54.7+13.88*i
  if(wet(x,z)||i===4||i===5||i===7)continue
  if(i%2===1)continue
  const h=14.13+5.26*next()
  backgroundHouse(q,m,x,z,11.7,12.551,h,pick(plaster),pick(roofs),false,true,2.974)
  w.hit(x,(h+3.2)*.5,z,11.7,h-3.2,12.551)
  w.hit(x,h+.996,z,7.87,1.991,9.047)
 }
 glassNeedle(q,m,-151.311,-163.228,7.637,93.311)
 q.flush(w.scene,{name:'Дальние кварталы',cast:false,receive:false})
 if(!w.vista)horizon(w)
}
