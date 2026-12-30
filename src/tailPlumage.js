import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {C,tint,grid,mat,group,rng} from './geo'
import {rudder} from './tailRig'
import {loft,collar} from './tailCollar'

const {abs,sin,cos,sqrt,pow,max}=Math
const {lerp:mix,smoothstep:ease}=T.MathUtils
const cache=new Map()

// The tail is measured in a sagittal section of the species' own body,
// not in camera space. The first pair lies above both adjacent vanes.
// Lengths are relative to the longest central pair, not to the body.
const sections=[null,{
 start:[704,450],end:[1516,985],width:98,
 lengths:[.967,.912,.829,.762,.691,.621],breadth:.372,spacing:.402,
 // Along axis, lateral radius, dorsum, belly (local atlas units).
 // Tuck the first ventral coverts into the belly so they clear a
 // branch while the conure compresses its legs before takeoff.
 boot:[[-.097,157,122,-216],[0,143,125,-201],[.057,129,111,-183],
       [.137,106,65,-142],[.201,88,45,-98],[.252,74,31,-53],
       [.300,61,17,-29],[.355,53,8,-17],[.419,43,4,-10]],
 upper:[0xd5a01b,0xf5a815,0xc0a11a],lower:[0xa56c26,0xdb990f,0x8d972d]
},{
 start:[970,576],end:[1494,969],width:174,
 lengths:[.994,.974,.951,.916,.879,.829],breadth:.341,spacing:.592,
 boot:[[-.117,237,210,-324],[0,228,211,-311],[.143,209,175,-259],
       [.257,181,125,-203],[.352,155,83,-140],[.422,139,52,-83],
       [.480,121,26,-42],[.538,106,13,-24],[.633,88,7,-13]],
 upper:[0x628e19,0x3e8752,0x1265ac],lower:[0x536d29,0x73a326,0x59822d]
},{
 start:[958,542],end:[1467,950],width:168,
 lengths:[.979,.983,.961,.943,.919,.872],breadth:.329,spacing:.625,
 boot:[[-.122,215,154,-293],[0,204,157,-294],[.132,184,134,-288],
       [.257,161,96,-252],[.351,144,76,-195],[.416,129,42,-134],
       [.464,121,21,-97],[.542,108,10,-53],[.636,87,6,-21]],
 upper:[0x555861,0x6c7078,0x92979e],lower:[0x5e6674,0x8c7378,0xb51b25]
},{
 start:[999,529],end:[1492,896],width:157,
 lengths:[.972,.966,.949,.922,.899,.838],breadth:.345,spacing:.632,
 boot:[[-.115,169,111,-301],[0,171,111,-288],[.121,161,104,-227],
       [.215,143,93,-177],[.299,131,75,-112],[.362,125,53,-71],
       [.434,115,28,-44],[.498,105,14,-28],[.594,96,7,-14]],
 upper:[0xb6b1a6,0xccc6be,0xeee5d9],lower:[0x9d9795,0xe7d8b8,0xe2c979]
}]
const pairCount=6
const n=pairCount*2

// A different ventral surface is necessary on the underside of a wing
// or a tail. Colour and grain travel with each shaft through the fold.
function rectrixMaterial(){
 const m=mat(0xffffff,.806,.004,{vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
   s.vertexShader='attribute vec3 lining;attribute vec2 vane;varying vec3 underside;varying vec4 strand;\n'+s.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n underside=lining;strand=vec4(uv,vane);')
   s.fragmentShader='varying vec3 underside;varying vec4 strand;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     if(!gl_FrontFacing)diffuseColor.rgb=underside;
     float barbX=strand.x*2.-1.,dist=abs(barbX),u=strand.y,key=strand.z;
     float phase=u*strand.w-27.*pow(dist,.82)+key*3.1+4.*sin(4.23*u+key)+5.*dist*u;
     float shaft=1.-smoothstep(.007,.036+min(.25,fwidth(barbX))*.58,dist);
     float mask=smoothstep(.04,.18,u)*(1.-smoothstep(.86,1.,u));
     float visible=1.-smoothstep(1.48,4.7,fwidth(phase));
     float lines=.058*sin(phase)+.028*sin(2.17*phase+key)+.047*sin(phase*.429+key*2.7);
     float grain=(1.-smoothstep(3.,16.,fwidth(phase)))*(.038*sin(.139*phase+key*2.81)+.022*cos(.267*phase+key));
     float tip=1.-smoothstep(.098,.412,fwidth(barbX));
     float sheen=tip*(.193*shaft*mask-.111*pow(dist,3.)+.076*barbX);
     diffuseColor.rgb*=1.+step(1.,strand.w)*(sheen+lines*visible*mask+grain);
    `)
 }
 m.customProgramCacheKey=()=> 'parrot-rectrices'
 return m
}
function quill(gridX,gridY,key,length,shape,weights=null){
 const lining=[],seed=[]
 const geo=grid(gridX,gridY,(u,v)=>{
   const q=shape(u,v)
   lining.push(q.under.r,q.under.g,q.under.b)
   seed.push(key,length)
   if(weights)weights.push(q.body,q.follow,q.side)
   return {p:q.p,c:q.c,uv:[u,v]}
 },true)
 geo.setAttribute('lining',new T.Float32BufferAttribute(lining,3))
 geo.setAttribute('vane',new T.Float32BufferAttribute(seed,2))
 return geo
}
function shades(b,v,rank,web,wear){
 const t=v+.012*wear
 let top,under
 if(b===1){
   // A. solstitialis. The long tail is olive above, with blue at
   // the distal ends. The olive-grey ventral face is much duller.
   const olive=tint(0x767521,0x286420,.61*rank+.348*(1-web))
   const blue=ease(t+.096*rank+.042*web,.693,.921)
   top=tint(0x8c8114,olive,ease(v,.051,.487))
     .lerp(tint(0x165555,0x153477,ease(t,.669,.928)),blue)
   under=tint(0xa7a64b,0x787858,ease(t,.195,.816))
 }else if(b===2){
   // Rosy-faced lovebirds have a blue rump and blue-tipped
   // green rectrices. The central pair lacks the flank bands.
   const side=ease(rank,.046,.314)*ease(web,-.071,.274)
   const spot=t+.032*rank+.019*wear+.069*(web-.314)**2
   top=tint(0x1b6840,0x448920,ease(t,.057,.824))
   top.lerp(C(0x121e22),side*(1-ease(spot,.373,.487)))
   top.lerp(C(0xcd3817),side*ease(spot,.392,.523)*(1-ease(spot,.647,.786)))
   top.lerp(C(0x131e21),side*ease(spot,.693,.766)*(1-ease(spot,.792,.868)))
   top.lerp(C(0x286b89),ease(t+.033*rank+.015*wear,.895,.999))
   under=top.clone().lerp(C(0x8db747),.265)
 }else if(b===3){
   top=tint(0x68141e,0xb30c0d,ease(t,.194,.748))
   top.lerp(C(0x811926),.193*rank+.159*web+.075*(1-wear))
   top.lerp(C(0xd51b0a),.413*ease(t,.797,.987))
   under=tint(0xbc2a25,0xe94033,ease(t,.256,.89))
 }else{
   top=tint(0xa7a29c,0xe2ddd1,ease(t,.116,.75))
   under=tint(0xdac99a,0xf4e4ab,ease(t,.163,.692))
 }
 return {top,under}
}
function pennant(s,b,i,p,rng){
 const k=i<pairCount?-1:1,order=k===1?i-pairCount:pairCount-1-i
 const rank=order/(pairCount-1),side=(i-(n-1)*.5)*2/(n-1)
 const w=s.width,root=.019+.034*rank+.017*rng()
 // A short square tail is a set of rounded, staggered ends. The
 // outer quills turn in and sometimes lose part of the outside web.
 const wear=sin(1.863*i+.71*b)
 const last=s.lengths[order]+.014*(rng()-.5)+(b===1?.006:.012)*wear
 const split=.827+.092*sin(1.49*i+.39*b)
 const round=b===1?.004:.021+.006*cos(1.344*i)
 const half=w*s.breadth*(1-.094*rank)*(.938+.111*rng())
 const hue=.818+rng()*.209
 const roll=.012*(rng()-.5)+k*.011*(1-rank)
 return quill(10,36,23.41*i,449*last,(u,v)=>{
   const x=u*2-1,edge=abs(x),inside=x*k
   const spread=.697+.303*ease(v,.027,.297)
   // Parameterize the last row across the rounded crown of the
   // tip. Collapsing it to a point makes a saw edge when splayed.
   const cup=round*v*v*v
   const end=sqrt(1-pow(v-cup,b===1?5.31+rank:9.83-rank*2.35+wear*.87))
   const notch=.161*max(0,inside)*max(0,1-33*abs(v-split))
   const blade=half*x*end*spread*(1-.139*inside)*(1-.022*edge*sin(65*v+i*12)-notch)
   const t=mix(root,last,v)+.016*inside*v*end-cup*x*x
   const width=w*s.spacing*(.891+.109*ease(v,.008,.286))
   const centre=side*width*(1-(b===1?.36:.05)*ease(v,.234,.913))*(order?1:1-.77*v)
   const drift=(order?.014:.071)*(b===1?.37:1)*ease(v,.151,.647)
   const x0=centre+blade+k*w*(.023*sin(3.21*v+rank)+drift+.014*wear*v*v)
   const curve=order?.043*inside+.042*x*x:.031*inside+.111*x*x
   const camber=(.091-.236*rank-curve*end+roll)*(1-.38*v)
   const arch=w*(camber-(.105-.046*wear)*v*v+.013*sin(5.2*v+rank))
   const {top,under}=shades(b,v,rank,.5-.5*inside,wear)
   const energy=hue*(.533+.502*ease(v,.083,.696))*(1-.285*edge*edge+.059*wear)
   return {p:p(x0,t,arch),c:top.multiplyScalar(energy),under:under.multiplyScalar(.99*energy)}
 })
}

function bridge(s,b,point,weights,random){
 const limit=s.boot[7][0]
 function surface(t,angle,rise,shade){
   const x=sin(angle),z=cos(angle)
   t+=limit*(.078*z*z-.034)*ease(t/limit,.442,1.08)
   const u=t/limit
   const [,r,top,vent]=loft(s.boot,t)
   // Flatter dorsal sections meet the shoulder coverts at the sides
   // of the cockatoo’s rump. The ventral silhouette stays round.
   const side=s.width*x*x*(1-ease(u,.397,.794))
   const swell=(b===2?.071:b===4?.064:b===1?.04:.036)*side
   const crown=b===4?.198*side*max(0,z):0
   const d=(top+vent)*.5+z*((top-vent)*.5+rise+.53*swell)+crown
   const color=stops=>tint(stops[0],stops[1],ease(u,.02,.697)).lerp(C(stops[2]),ease(u,.518,1.054))
   const c=color(s.lower).lerp(color(s.upper),ease(z,-.473,.357)).multiplyScalar(shade)
   // Root vertices stay with the torso. The leading edge of each
   // shingle moves with the tail and follows its nearest pair of rays.
   const belly=1-ease(z,-.73,.11)
   c.multiplyScalar(1-.21*belly*(1-ease(u,.139,.653)))
   // Keep the upper coverts near the pygostyle while their outer
   // edges slide with the splaying rectrices in a deep flare.
   const hold=ease(z,.392,.923)
   const anchor=(b===1?.036:b===3?.413+.214*hold:b===2?.272+.156*hold:.238)+.18*belly
   return {p:point(x*(r+swell+rise),t,d),c,under:c,side:x,body:1-ease(u,anchor,(b===3?1.128+.078*hold:.959)+.054*belly),follow:ease(u,.542,1.17)*.766}
 }
 return collar(s.boot,0,limit,s.width,random,surface,quill,weights)
}
function feathers(b){
 const s=sections[b],random=rng(1823+b*157)
 const dy=s.end[0]-s.start[0],dz=s.end[1]-s.start[1]
 const length=Math.hypot(dy,dz)
 const point=(x,t,d)=>[x,-dy*t+dz*d/length,dz*t+dy*d/length]
 const tail=[]
 for(let i=0;i<n;i++)tail.push(pennant(s,b,i,point,random))
 const weights=[]
 const {shapes,layout}=bridge(s,b,point,weights,random)
 const geometry=mergeGeometries([...tail,...shapes])
 geometry.userData.rectrix={count:n,layout,weights:new Float32Array(weights)}
 return geometry
}
export function contourTail(b){
 const [y,z]=sections[b.b].start
 const fan=group(b.g,0,-y,z)
 if(!cache.has(b.b))cache.set(b.b,feathers(b.b))
 b.steer=rudder(fan,cache.get(b.b),rectrixMaterial())
 return fan
}
