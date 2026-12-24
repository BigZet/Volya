import * as T from 'three'
import {route,perchAt} from './homingRules.js'

// Build a small clearance volume covering the longitudinal leg of the trip.
// It protects both moving birds and the camera following high behind them.
// Only non-solid leaves sample the volume; posts, trunks and the physics stay.
export function treePassage(w){
 const W=84,H=92,D=226,s=.5,base=[-33,0,-118]
 const bytes=new Uint8Array(W*H*D)
 function tunnel(x,y,z,r,h,d){
  const ax=(x-base[0])/s-.5,ay=(y-base[1])/s-.5,az=(z-base[2])/s-.5
  for(let k=Math.max(0,Math.floor(az-d/s));k<=Math.min(D-1,az+d/s);k++){
   const p=((k-az)*s/d)**2
   if(p>=1)continue
   for(let j=Math.max(0,Math.floor(ay-h/s));j<=Math.min(H-1,ay+h/s);j++){
    const q=p+((j-ay)*s/h)**2
    if(q>=1)continue
    const u=(k*H+j)*W
    for(let i=Math.max(0,Math.floor(ax-r/s));i<=Math.min(W-1,ax+r/s);i++){
     const v=1-q-((i-ax)*s/r)**2
     if(v<=0)continue
     bytes[u+i]=Math.max(bytes[u+i],Math.round(255*Math.min(1,1.86*v)))
    }
   }
  }
 }
 for(let i=0;i<route.length-1;i++){
  const a=perchAt(i),b=perchAt(i+1)
  const drift=route[i][4],high=route[i][3]
  for(let j=0;j<=36;j++){
   const u=j/36,bend=Math.sin(u*Math.PI)
   const x=a[0]+(b[0]-a[0])*u-.387,y=a[1]+(b[1]-a[1])*u,z=a[2]+(b[2]-a[2])*u
   const px=x+drift*bend,py=y+(high+.31)*bend
   const alpine=Math.min(1,Math.max(0,(-z-73)*.118))
   const radius=(i===4?4.31:3.78)-1.497*alpine
   tunnel(px,py+.48,z,radius,2.913-alpine*1.163,3.433-alpine*1.23)
   tunnel(px,py+1.32,z-1.68,radius-.12,2.727-alpine*.627,3.117-alpine*.995)
   // Free flight along the chord towards the next visible flag.
   tunnel(x,y+.61,z,3.528-alpine*1.891,2.719-alpine*.973,3.386-alpine*1.421)
  }
 }
 const tex=new T.Data3DTexture(bytes,W,H,D)
 tex.format=T.RedFormat;tex.type=T.UnsignedByteType
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.unpackAlignment=1;tex.needsUpdate=true
 w.cleanup.push(()=>tex.dispose())
 w.pruneLeaves=(shader,position)=>leafWindow(shader,position,tex)
}
export function leafWindow(shader,worldPos,texture){
 shader.uniforms.flightTunnel={value:texture}
 shader.fragmentShader='uniform highp sampler3D flightTunnel;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
  #include <alphatest_fragment>
  {
   vec3 shellUVW=(${worldPos}+vec3(33.,0.,118.))/vec3(42.,46.,113.);
   float leafWindow=texture(flightTunnel,shellUVW).r;
   float nearness=1.-smoothstep(.674,1.927,length(vViewPosition));
   float fadeLeaf=max(leafWindow,nearness);
   if(fadeLeaf>=.962)discard;
   if(fadeLeaf>.029){
    float noiseLeaf=fract(52.9827*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(fadeLeaf>noiseLeaf)discard;
   }
  }
 `)
}
