import * as T from 'three'
import {buildings,roads,WALK} from './nevaPlan'

// Baked proximity shadow for the pavement. One single-channel atlas covers
// the whole playable district, including the recesses alongside basement
// steps. Stored in linear space so overlapping shadows combine correctly.
export function streetLighting(w,m){
 const resolution=9,l=-142,n=-179,r=146,f=173
 const width=(r-l)*resolution,height=(f-n)*resolution
 const data=new Uint8Array(width*height)
 data.fill(255)
 const map=new T.DataTexture(data,width,height,T.RedFormat,T.UnsignedByteType)
 map.generateMipmaps=true
 map.minFilter=T.LinearMipMapLinearFilter
 map.magFilter=T.LinearFilter
 map.anisotropy=4
 map.name='Городская мостовая, окружающее затенение'
 w.cleanup.push(()=>map.dispose())
 function shadow(x,z,rx,rz,a=.396,wx=0,wz=0){
  if(rx<=.003||rz<=.003||a<=0)return
  const px=(x-l)*resolution-.5,pz=(z-n)*resolution-.5
  const dx=rx*resolution,dz=rz*resolution
  const sx=wx*resolution,sz=wz*resolution
  const ix=Math.max(0,Math.floor(px-dx-sx)),iy=Math.max(0,Math.floor(pz-dz-sz))
  const mx=Math.min(width,Math.ceil(px+dx+sx)),my=Math.min(height,Math.ceil(pz+dz+sz))
  for(let j=iy;j<my;j++){
   const q=Math.max(0,Math.abs(j-pz)-sz)/dz
   const h=q*q
   for(let i=ix,k=j*width+i;i<mx;i++,k++){
    const u=Math.max(0,Math.abs(i-px)-sx)/dx
    const t=1-h-u*u
    if(t>0)data[k]=Math.max(13,Math.round(data[k]*(1-a*t*t*t)))
   }
  }
 }
 w.darkenStreet=shadow
 for(let [x,z,x1,z1,h,,kind] of buildings){
  // Arched passages stay open. Feet of walls cast a soft penumbra on
  // both sides rather than blacking out the whole pedestrian passage.
  const span=h*.312+.731
  if(kind==='catArch'||kind==='dogArch'||kind==='southArch')continue
  let a=(x+x1)/2,b=(z+z1)/2,rx=(x1-x)/2,rz=(z1-z)/2
  shadow(a,b,span,span,.313,rx,rz)
  shadow(a,b,1.536,1.536,.336,rx,rz)
  shadow(a,b,.469,.469,.527,rx,rz)
  shadow(a,b,.172,.172,.653,rx,rz)
 }
 for(let [x,z,x1,z1] of roads){
  const width=x1-x,depth=z1-z
  if(Math.max(width,depth)<9)continue
  for(let s of [-1,1]){
   if(width>depth){
    shadow((x+x1)*.5,(z+z1+s*depth)*.5,.331,.519,.297,width*.5)
   }else{
    shadow((x+x1+s*width)*.5,(z+z1)*.5,.519,.331,.297,0,depth*.5)
   }
  }
 }
 w.finishStreets=()=>{
  for(let [x,z0,z,x1,y1,z1] of w.boxes){
   if(z0>WALK+.49||y1<WALK+.113||x1-x>11||z1-z>12)continue
   const rx=(x1-x)*.5,rz=(z1-z)*.5
   const h=Math.min(y1-z0,1.483)
   const strength=1-Math.max(0,z0-WALK)*1.91
   shadow(x+rx,z+rz,.491+.673*h,.491+.673*h,.267*strength,rx,rz)
   shadow(x+rx,z+rz,.212+.223*h,.212+.223*h,.562*strength,rx*.889,rz*.892)
   shadow(x+rx,z+rz,.174,.174,.61*strength,rx*.966,rz*.963)
  }
  map.needsUpdate=true
  delete w.darkenStreet
  delete w.finishStreets
 }
 // Use one shared shader for all street surfaces. The dirt embedded in the
 // stone also softens highlights where a wall would otherwise reflect sky.
 const texel={value:map}
 m.streetMap=texel
}
export function streetProgram(shader,map){
 shader.uniforms.uStreetShade=map
 shader.vertexShader='varying vec2 vStreetUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  vStreetUV=((modelMatrix*vec4(position,1.)).xz+vec2(142.,179.))/vec2(288.,352.);
 `)
 shader.fragmentShader='uniform sampler2D uStreetShade; varying vec2 vStreetUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  float trapped=texture2D(uStreetShade,vStreetUV).x;
  outgoingLight*=mix(vec3(.071,.083,.121),vec3(1.),trapped);
  #include <opaque_fragment>
 `)
}
