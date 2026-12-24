import * as T from 'three'
import {imageTex,mat} from './geo'

// Eight cube interiors baked from actual furnished rooms. The five sides
// behind each pane are sampled analytically, so moving past a window reveals
// the adjacent wall and ceiling without rendering another scene.
export function windowMaterial(panes){
 const cube=imageTex('art/rooms.webp')
 cube.anisotropy=2
 const m=mat(0xffffff,.241,.279,{
  map:panes,vertexColors:true,envMapIntensity:.761,
  emissive:0x000000
 })
 m.userData.shadow=true
 m.onBeforeCompile=shader=>{
  shader.uniforms.uFlats={value:cube}
  shader.vertexShader='varying vec3 vFlatNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vFlatNormal=mat3(modelMatrix)*normal;
  `)
  shader.fragmentShader=`
   uniform sampler2D uFlats;
   varying vec3 vFlatNormal;
   vec3 roomTrace(vec2 p, vec3 d, float slot, float dEye, float facing){
    // Window edges sit within a wall, rather than filling the whole room.
    // Parameterise a local room as [-1, 1]^3, with the pane at +Z.
    vec3 uvw=vec3((p-.5)*vec2(.746,1.476)+vec2(.195*facing,-.023),.9999);
    vec3 ray=d*vec3(.68,1.,.72);
    ray.z=min(-.001,ray.z);
    vec3 inv=sign(ray)/(abs(ray)+.0000001);
    vec3 edge=abs(inv)-uvw*inv;
    if(abs(ray.x)<.00001)edge.x=1e4;
    if(abs(ray.y)<.00001)edge.y=1e4;
    float time=min(min(edge.x,edge.y),edge.z);
    vec3 h=clamp(uvw+ray*time,-1.,1.);
    vec2 q=h.xy;
    float row=0.;
    if(edge.x<edge.z&&edge.x<edge.y){
     q=vec2(h.z*sign(ray.x),h.y);
     row=ray.x>0.?1.:2.;
    }else if(edge.y<edge.z){
     q=vec2(h.x,-h.z*sign(ray.y));
     row=ray.y>0.?3.:4.;
    }
    // Fade toward the interior albedo at distances where individual panes
    // are less than a few pixels tall. Avoid gutter bleed at every mip level.
    float lod=clamp(log2(.36*dEye+.41),.0,5.);
    float margin=max(.003,exp2(lod)*.00279);
    vec2 face=clamp(q*.5+.5,vec2(margin),vec2(1.-margin));
    vec2 lookup=(face+vec2(slot,4.-row))/vec2(8.,5.);
    return textureLod(uFlats,lookup,lod).rgb;
   }
  `+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec4 frameTex=texture2D(map,vMapUv);
   vec2 unit=vMapUv*vec2(8.,4.);
   vec2 id=floor(unit);
   vec2 point=fract(unit);
   vec3 N=normalize(vFlatNormal);
   vec3 inward=inverseTransformDirection(-vViewPosition,viewMatrix);
   vec3 rightDir=cross(vec3(0.,1.,0.),N);
   vec3 localRay=vec3(dot(rightDir,inward),inward.y,dot(N,inward));
   float seed=fract(id.x*.71421+id.y*.19135);
   float roomID=mod(id.x+id.y*3.,8.);
   float signOffset=2.*step(.5,seed)-1.;
   float shade=clamp(-localRay.z,0.,1.);
   vec3 furniture=roomTrace(point,localRay,roomID,length(vViewPosition),signOffset);
   float lit=step(.691,seed);
   vec3 lightTint=mix(vec3(.246,.36,.459),vec3(1.575,1.192,.815),lit);
   vec3 home=furniture*lightTint;
   home+=mix(vec3(.011,.022,.037),vec3(.117,.073,.037),lit);
   float reflection=pow(1.-shade,3.);
   home=mix(home,vec3(.141,.193,.227),.031+.481*reflection);
   vec3 border=frameTex.rgb;
   float rim=smoothstep(.748,.955,frameTex.a);
   diffuseColor.rgb*=mix(home*.667,border,frameTex.a);
   diffuseColor.a=1.;
   float sealed=step(.8,abs(N.y));
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(.132,.471,rim);
  `).replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   metalnessFactor=mix(.193,.157,rim);
  `).replace('#include <opaque_fragment>',`
   vec3 transmitted=home*(1.-frameTex.a);
   outgoingLight+=transmitted*(.838+.413*lit);
   outgoingLight+=border*frameTex.a*.132;
   outgoingLight=mix(outgoingLight,vec3(.161,.223,.238),sealed);
   #include <opaque_fragment>
  `)
 }
 m.customProgramCacheKey=()=>'Neva apartments'
 return m
}
