import * as T from 'three'
import {rng} from './geo'

// The tracks form a shallow impression in the same snow shader as the
// pass. The coordinates are world metres. They stay on ridges without
// a second mesh just above the surface, or a shadow projector.
const edgeX=-27,edgeZ=-141,W=512,H=1024,res=48
function pathMap(w){
 const pixels=new Float32Array(W*H)
 const random=rng(51701)
 function impression(x,z,a,halfWidth,halfLength,strength,foot=false){
  const len=1.17*Math.hypot(halfWidth,halfLength)
  const x0=Math.max(1,Math.floor((x-edgeX-len)*res)),x1=Math.min(W-1,Math.ceil((x-edgeX+len)*res))
  const z0=Math.max(1,Math.floor((z-edgeZ-len)*res)),z1=Math.min(H-1,Math.ceil((z-edgeZ+len)*res))
  const c=Math.cos(a),s=Math.sin(a)
  for(let i=z0;i<z1;i++)for(let j=x0;j<x1;j++){
   const dx=edgeX+(j+.5)/res-x,dz=edgeZ+(i+.5)/res-z
   let u=(dx*c-dz*s)/halfWidth,v=(dx*s+dz*c)/halfLength
   const alpha=1.04-(Math.abs(u)**2.6+Math.abs(v)**3.1)**.347+(random()-.5)*.121
   if(alpha<=0)continue
   const hollow=Math.min(1,alpha*5.43)
   const rim=Math.exp(-((alpha-.047)**2)*411)
   const lug=foot?.871+.143*Math.cos(15.72*(v+.19*Math.abs(u))):1
   const depth=(hollow*lug-.342*rim)*strength
   const index=i*W+j,a0=pixels[index]
   if(Math.abs(a0)<Math.abs(depth))pixels[index]=depth
  }
 }
 const walk=(start,end,phase,xx,curve,scale)=>{
  const track=t=>xx+curve*Math.sin(t*.481+phase)+.019*Math.sin(t*2.29)
  let phaseStep=0
  for(let z=start;z<end;z+=.458+.136*random()){
   const leg=phaseStep++%2===0?-1:1
   const angle=Math.atan2(track(z+.18)-track(z-.18),.36)+leg*.149+.121*random()-.06
   const c=Math.cos(angle),s=Math.sin(angle)
   const x=track(z)+leg*(.091+.042*random())
   const wear=scale*(.597+.361*random())
   impression(x+.051*s,z+.051*c,angle,.073,.113,wear,true)
   impression(x-.092*s,z-.092*c,angle,.064,.062,wear*.914,true)
   impression(x,z,angle,.082,.177,wear*.181)
   for(let k=0;k<4;k++){
    impression(x+(random()-.5)*.291,z+(random()-.5)*.469,angle,.019+random()*.021,.029+.036*random(),.126)
   }
   if(z< -125)w.darken(x,z,.483,.439,.083)
  }
 }
 walk(-140.196,-122.998,1.44,-21.193,1.217,.923)
 walk(-139.364,-123.221,.61,-21.483,1.491,.511)
 // Parallel marks left as one heavy case was dragged towards the deck.
 let older=-1e3,last=0
 for(let z=-138.49;z< -124.667;z+=.067){
  const x=-21.966+1.219*Math.sin(z*.481+1.422)
  let a=older< -999?.111:Math.atan2(x-older,.067)
  older=x
  last=.53*last+.47*a
  const bump=.79+.161*Math.cos(z*3.451)
  for(let side of [-1,1])impression(x+side*.224,z,last,.041,.092,bump*.487)
 }
 // Smaller, uneven splayed impressions between the pines and the eaves.
 for(let i=0;i<38;i++){
  let z=-132.774+i*.214,x=-24.611+.831*Math.sin(.139*i)+.089*(i%2)
  for(let toe of [-1,0,1])impression(x+.035*toe,z,.831*toe,.018,.046,.427)
 }
 const data=new Uint8Array(W*H*4)
 for(let j=0;j<W*H;j++){
  const dx=(pixels[j+1]||0)-(pixels[j-1]||0),dz=(pixels[j+W]||0)-(pixels[j-W]||0)
  data[j*4]=Math.round(127.5+Math.max(-1,Math.min(1,.867*dx))*127.5)
  data[j*4+1]=Math.round(127.5+Math.max(-1,Math.min(1,.867*dz))*127.5)
  data[j*4+2]=Math.round(Math.max(0,pixels[j])*246)
  data[j*4+3]=Math.round(Math.max(0,-pixels[j])*244)
 }
 const tex=new T.DataTexture(data,W,H,T.RGBAFormat,T.UnsignedByteType)
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true
 tex.name='Снег, следы от чемодана и ботинок'
 w.cleanup.push(()=>tex.dispose())
 return tex
}
export function trail(w){
 const map=pathMap(w)
 return shader=>{
  shader.uniforms.guardianTrail={value:map}
  shader.fragmentShader='uniform sampler2D guardianTrail;\n'+shader.fragmentShader.replace('diffuseColor.rgb*=max(vec3(.002),ground);',`
    vec2 trailUV=(ep.xz-vec2(-27.,-141.))*vec2(.09375,.046875);
    vec2 pxTrail=dFdx(trailUV),pyTrail=dFdy(trailUV);
    if(all(greaterThan(trailUV,vec2(0.)))&&all(lessThan(trailUV,vec2(1.)))&&ep.y<15.){
     vec4 signs=textureGrad(guardianTrail,trailUV,pxTrail,pyTrail);
     vec2 mark=(signs.rg-.50196)*2.;
     float wear=signs.b;
     vec3 compressed=ground*vec3(.481,.617,.794);
     ground=mix(ground,compressed,wear);
     ground*=1.+.281*signs.a;
     micro+=vec3(mark.x,0.,mark.y)*.73;
     sheen+=.219*wear;
    }
    diffuseColor.rgb*=max(vec3(.002),ground);
  `)
 }
}

