import * as T from 'three'
import {C,grid,mat,mesh,TAU} from './geo'

// Keep the cornea rigid. A thin curved lower lid sweeps over it and
// the upper lid meets it just above the centre of the pupil.
export function eyelid(parent,k,r,color,axial=false){
 const u={value:0}
 const m=mat(color,.785,.012,{side:T.DoubleSide,vertexColors:true})
 m.customProgramCacheKey=()=>'eyelid'
 m.onBeforeCompile=s=>{
  s.uniforms.blink=u
  s.vertexShader='varying vec2 lidUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lidUV=uv;')
  s.fragmentShader='varying vec2 lidUV;uniform float blink;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float h=lidUV.y-.043*lidUV.x;
   float radius=sqrt(max(0.,1.162-lidUV.x*lidUV.x));
   float opening=radius*(1.-blink);
   float crease=.139*blink+.057*(1.-lidUV.x*lidUV.x);
   float edge=abs(h-crease)-opening;
   if(edge<0.)discard;
   diffuseColor.rgb*=.72+.178*smoothstep(.004,.071,edge)+.036*sin(39.*h+lidUV.x*2.);
  `)
 }
 const skin=grid(40,11,(u,v)=>{
  const x=Math.sin(TAU*u)*v*1.1,y=Math.cos(TAU*u)*v*1.1
  const z=(axial?.551:.429)-(axial?.412:.352)*v*v
  const c=C(0xffffff).multiplyScalar(.72+.205*v+.034*Math.cos(u*51+v*3))
  return {p:axial?[x*r,y*r,z*r]:[k*z*r,y*r,x*r],uv:[x,y],c}
 },axial?false:k>0)
 const o=mesh(parent,skin,m)
 o.castShadow=false;o.visible=false;o.userData.blink=u
 return o
}
// A short double blink at rest. Close protectively just as the beak
// reaches the ground. No deformation of the cornea or the pupil.
export function blinkAt(bird,t,peck){
 const s=bird.phase
 const cycle=(t+s*3.21)%14.63
 let d=Math.min(Math.abs(cycle-1.87),Math.abs(cycle-5.09),Math.abs(cycle-5.397),Math.abs(cycle-10.121))
 const primary=1-T.MathUtils.smoothstep(d,.012,.079)
 return Math.max(primary,.94*T.MathUtils.smoothstep(peck,.751,.978))
}
export function blinkEyes(eyes,b){
 for(const {lid,glint} of eyes){
  lid.visible=b>.005;glint.visible=b<.716
  lid.userData.blink.value=b
 }
}
