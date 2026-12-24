// A very small distance field for rainwater in the streets. Rays only hit
// the surveyed building footprints. No second camera or render target.
import * as T from 'three'
import {C} from './geo'
import {buildings,shapeOf,ROAD} from './nevaPlan'

const L=-140,B=-177,W=294,H=358
export function rainSurvey(w,m,style){
 const grid=new Uint8Array(W*H*2)
 const rows=new Float32Array(256*3*4)
 for(let i=0;i<grid.length;i+=2)grid[i]=255
 for(let i=0;i<buildings.length&&i<255;i++){
  const h=shapeOf(buildings[i]),s=style(m,h)
  const {l,b,r,f}=h
  const color=C(s.red?0x9f6353:s.wall)
  rows.set([l,b,r,f],(i+1)*4)
  rows.set([color.r,color.g,color.b,h.h-ROAD],(i+257)*4)
  rows.set([s.red?3.729:s.classic?3.117:2.881,s.first-ROAD,s.red?1:0,h.roof==='flat'?0:1],(i+513)*4)
  const minX=Math.max(0,Math.floor(l-L-27)),maxX=Math.min(W,Math.ceil(r-L+27))
  const minZ=Math.max(0,Math.floor(b-B-27)),maxZ=Math.min(H,Math.ceil(f-B+27))
  for(let j=minZ;j<maxZ;j++){
   const z=B+j+.5
   let dz=Math.max(b-z,z-f,0)
   for(let k=minX,p=(j*W+k)*2;k<maxX;k++,p+=2){
    const x=L+k+.5,dx=Math.max(l-x,x-r,0)
    const n=Math.floor(Math.sqrt(dx*dx+dz*dz)*9)
    if(grid[p]>n){
     grid[p]=n;grid[p+1]=i+1
    }
   }
  }
 }
 const sdf=new T.DataTexture(grid,W,H,T.RGFormat,T.UnsignedByteType)
 const houses=new T.DataTexture(rows,256,3,T.RGBAFormat,T.FloatType)
 for(let t of [sdf,houses]){
  t.minFilter=t.magFilter=T.NearestFilter
  t.needsUpdate=true
  t.name='Дождевые лужи'
 }
 const level={value:1}
 w.tick(()=>level.value=w.quality===2?1:w.quality===1?.769:0)
 m.rainStreet={wetBlocks:{value:houses},wetSDF:{value:sdf},wetLevel:level}
 w.cleanup.push(()=>{sdf.dispose();houses.dispose()})
}

const helpers=`
uniform sampler2D wetSDF,wetBlocks;
uniform float wetLevel;
vec4 wallEcho(vec3 p,vec3 d){
 float r=.371;
 vec2 inv=1./(d.xz+vec2(.00031));
 for(int i=0;i<9;i++){
  vec2 point=p.xz+d.xz*r;
  vec2 field=textureLod(wetSDF,(point+vec2(140.,177.))/vec2(294.,358.),0.).rg*255.;
  float hop=field.r*.111111;
  if(hop<1.491){
   int id=int(field.g+.5);
   vec4 box=texelFetch(wetBlocks,ivec2(id,0),0);
   vec2 mn=(box.xy-p.xz)*inv,mx=(box.zw-p.xz)*inv;
   vec2 t0=min(mn,mx),t1=max(mn,mx);
   float enter=max(t0.x,t0.y),leave=min(t1.x,t1.y);
   if(enter>.041&&leave>=enter){
    vec4 shade=texelFetch(wetBlocks,ivec2(id,1),0);
    vec4 data=texelFetch(wetBlocks,ivec2(id,2),0);
    vec3 v=p+d*enter;
    float y=v.y-3.06;
    if(y>shade.w+1.98*data.w||y<0.)break;
    bool side=t0.x>t0.y;
    vec2 size=box.zw-box.xy;
    float span=(side?size.y:size.x)-.752;
    float dx=span/max(1.,floor(.5+(span-.02)/data.x));
    float u=side?v.z-box.y:v.x-box.x;
    float nx=abs(fract((u-.376)/dx)-.5)*dx;
    float stories=max(1.,floor(.5+(shade.w-data.y)/3.358));
    float ty=y<data.y?y/data.y:fract((y-data.y)*stories/(shade.w-data.y));
    float sunlight=side?-sign(d.x):-sign(d.z);
    float k=1.-smoothstep(.526,.868,nx);
    float k2=smoothstep(.151,.223,ty)*(1.-smoothstep(.739,.867,ty));
    float glass=k*k2*smoothstep(.021,.099,nx)*smoothstep(.026,.071,abs(ty-.592));
    float glow=step(.79,fract(float(id)*.841+floor((u-.376)/dx)*.735+floor(y*.291)*.318));
    vec3 paint=shade.rgb;
    if(y<data.y)paint=mix(paint,vec3(.746,.541,.349),.572*(1.-data.z));
    if(y>shade.w)paint=mix(paint,vec3(.071,.102,.119),.938);
    vec3 lit=paint*mix(vec3(.38,.44,.55),vec3(1.,.847,.647),sunlight*.5+.5);
    lit=mix(lit,mix(vec3(.052,.091,.154),vec3(.662,.358,.139),glow*.861),glass);
    lit*=mix(.562,1.,smoothstep(0.,6.151,y));
    return vec4(lit,(1.-smoothstep(36.,78.,enter))*(1.-smoothstep(shade.w+1.31*data.w,shade.w+.468+1.31*data.w,y)));
   }
  }
  r+=max(.97,hop-.159);
  if(r>78.||r*d.y>37.)break;
 }
 return vec4(0.);
}
`

export function rainProgram(shader,surfaces){
 Object.assign(shader.uniforms,surfaces)
 shader.vertexShader='varying vec3 vWetStreet;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  vWetStreet=(modelMatrix*vec4(position,1.)).xyz;
 `)
 shader.fragmentShader='varying vec3 vWetStreet;\n'+helpers+shader.fragmentShader.replace('#include <opaque_fragment>',`
  float rainFar=smoothstep(23.,56.,length(vViewPosition));
  float mirrorWeight=wetLevel*(1.-rainFar)*smoothstep(.229,.595,rain);
  if(mirrorWeight>.042){
   vec3 view=normalize(vWetStreet-cameraPosition);
   vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
   vec3 ref=reflect(view,normalize(mix(vec3(0.,1.,0.),nWorld,.728)));
   float grazing=clamp(1.+view.y,0.,1.);
   if(ref.y>.005&&grazing>.18){
    vec4 echo=wallEcho(vWetStreet,ref);
    float fresnel=.029+.524*grazing*grazing*grazing;
    vec3 dyed=diffuseColor.rgb*vec3(.207,.221,.236)+echo.rgb*fresnel;
    outgoingLight=mix(outgoingLight,dyed,echo.a*mirrorWeight*(.66+.259*grazing));
   }
  }
  #include <opaque_fragment>
 `)
}

