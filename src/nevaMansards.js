import {C,PI,TAU,mat,textured} from './geo'
import {coords} from './nevaMesh'
import {windowUV} from './nevaTextures'
import {buildings} from './nevaPlan'

// Painted standing-seam tin. Rust eats through at low spots. Broad rivulets
// and short streaks use different scales so the sheet tile doesn't repeat
// every couple of metres when looking down from the observatory.
export function tins(m){
 const iron=m.zinc=textured('rusty_metal_sheet',0xffffff,.453,.587)
 iron.vertexColors=true
 iron.userData.metres=3.791
 iron.metalness=.376
 iron.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 oxidation=texture2D(map,vMapUv).rgb;
   vec3 secondSheet=texture2D(map,vMapUv*.287+vec2(.748,.131)).rgb;
   float ironGrain=smoothstep(.041,.317,dot(oxidation,vec3(.41,.447,.143)));
   float zincBloom=smoothstep(.079,.267,dot(secondSheet,vec3(.361,.493,.146)));
   float damage=smoothstep(.031,.128,oxidation.r-oxidation.b);
   vec3 paint=diffuseColor.rgb*(.769+.339*ironGrain+.212*zincBloom);
   diffuseColor.rgb=mix(paint,oxidation*vec3(.961,.603,.493),damage*.32);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.481+.158*damage+.123*ironGrain-.131*zincBloom,.198,.747);
  `)
 }
 iron.customProgramCacheKey=()=>'Painted zinc'
 const bitumen=m.ruberoid=textured('concrete_floor_02',0xffffff,.612,.651)
 bitumen.vertexColors=true
 bitumen.userData.metres=3.117
 bitumen.metalness=.081
 bitumen.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 roofing=texture2D(map,vMapUv).rgb;
   float tar=dot(roofing,vec3(.38,.467,.153));
   float sheet=fract(vMapUv.x*3.2281);
   float edge=max(.006,.461*fwidth(vMapUv.x*3.2281));
   float joins=mix(.979,smoothstep(.019-edge,.019+edge,sheet),1.-smoothstep(.02,.12,edge));
   float gap=fract(vMapUv.y*1.011+mod(floor(vMapUv.x*3.2281),3.)*.2531);
   float seam=1.-.31*max(0.,1.-gap*94.)*(1.-smoothstep(.02,.141,edge));
   float rough=smoothstep(.017,.188,texture2D(map,vMapUv*.271).x);
   diffuseColor.rgb*=vec3(.347,.378,.407)*(.409+.559*rough+tar*1.573)*(.479+.521*joins)*seam;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.164+.311*rough+.097*joins,.127,.653);
  `)
 }
 bitumen.customProgramCacheKey=()=>'Rolled waterproofing'
}
const mix=(a,b,t)=>a+(b-a)*t
const glow=(tint,n)=>C(tint).multiplyScalar(n)
const palette=[0x8c9085,0xa4a8a1,0x607471,0xb35f4c,0x777c7e,0x6c7477,0xa29b8a,0x647371,0x51726e,0x715448]
const pin=0x46443f
function dormer(w,q,detail,m,h,data,x,index,side){
 const high=data.high,base=data.over+.441
 const y0=data.height(base)
 const start=y0-.122
 const span=high?1.576:1.217
 const tint=palette[h.theme]
 const trim=glow(h.s.trim,.841)
 const depth=Math.min(data.run-base-.098,high?1.859:2.968)
 if(depth<.661)return
 const y1=data.height(base+depth)
 const eave=Math.min(data.height(data.run)-.212,start+(high?1.512:1.024))
 const arc=Math.min(.41,(eave-y0)*.42)
 if(eave-y0<.682)return
 const apex=eave+arc
 const r=span*.5
 const fix=q.cloneAt(x,-.441),orn=detail.cloneAt(x,-.441)
 const kind=(h.theme+index)%4
 const facade=kind===0?m.masonry:m.zinc
 const paint=kind===0?h.s.wall:glow(tint,.743)
 const ref=high?1:2
 fix.plane(0,(eave+start)*.5,0,span,eave-start,facade,paint)
 for(let s of [-1,1]){
  const u=fix.cloneAt(s*r,-depth/2,s*PI*.5)
  const a=-depth*.5,b=depth*.5
  const lower=k=>mix(start,y1-.271,s===1?(k-a)/depth:1-(k-a)/depth)
  const profile=k=>mix(eave,Math.max(eave,y1),s===1?(k-a)/depth:1-(k-a)/depth)
  u.shape(a,b,2,[-.027,0],profile,lower,m.zinc,glow(tint,.817))
 }
 const roof=p=>apex-arc*Math.abs(p)/(r+.081)
 fix.shape(-r,r,2,[-.112,.023],roof,()=>eave,facade,paint)
 const peak=Math.max(apex,y1+.176)
 const back=fix.cloneAt(0,-depth,PI)
 if(peak>y1+.033)back.shape(-r,r,2,[-.035,0],u=>peak-arc*Math.abs(u)/r,()=>Math.min(eave,y1)-.119,m.zinc,tint)
 for(let s of [-1,1]){
  const x=s*(r+.096),z=.133
  const a=fix.point(x,eave+.036,z),b=fix.point(0,apex+.056,z)
  const c=fix.point(0,peak,-depth),d=fix.point(x,peak-arc,-depth)
  if(s===1)fix.quad(m.zinc,tint,b,a,d,c)
  else fix.quad(m.zinc,tint,a,b,c,d)
  fix.pole([0,apex+.056,z],[x,eave+.036,z],.042,m.sheet,glow(tint,1.42),5)
  orn.pole([0,apex-.008,z-.047],[x,eave-.029,z-.047],.033,m.trim,trim,5)
  orn.pole([x,eave+.037,z],[x,peak-arc,-depth],.031,m.sheet,tint,5)
  orn.box(s*(r-.086),(eave+start)*.5,.036,.094,eave-start,.101,m.trim,trim,7)
 }
 fix.pole([0,apex+.062,.16],[0,peak+.015,-depth],.051,m.sheet,glow(tint,1.141),6)
 const left=span*.666,bottom=y0+.071,top=eave-.101
 const height=top-bottom
 const glint=kind===2&&h.theme!==3
 if(!glint)fix.plane(0,(top+bottom)*.5,.031,left,height,m.glass,0xd6ccc1,windowUV(ref,(h.theme+index+side)%8))
 else{
  fix.plane(0,(top+bottom)*.5,.031,left,height,m.cast,0x272e30)
  for(let j=0;j<8;j++){
   const y=bottom+height*(j+.5)/8
   orn.box(0,y,.047,left,.056,.059,m.sheet,tint,11)
  }
 }
 for(let s of [-1,1]){
  orn.box(s*(left*.5+.029),(top+bottom)*.5,.072,.071,height+.133,.118,m.trim,trim,31)
  orn.box(0,(top+bottom)*.5+s*(height*.5+.031),.081,left+.231,.072,.122,m.trim,trim,31)
 }
 orn.box(0,bottom-.063,.124,left+.276,.048,.233,m.sheet,tint,31)
 const [u,,v]=fix.point(0,0,-depth*.43)
 const size=depth*.864
 const vertical=side%2===1
 const broad=vertical?size:span,thick=vertical?span:size
 w.hit(u,(start+eave)*.5,v,broad,eave-start,thick)
 const ridge=Math.max(.284,(apex-eave)*.825)
 w.hit(u,eave+ridge*.5,v,vertical?size:span*.46,ridge,vertical?span*.46:size)
 if(depth>1.22){
  const a=fix.point(0,apex+.119,.089),b=fix.point(0,peak+.072,-depth+.161)
  w.perch(a,b,'Козырёк мансарды')
 }
}
function skyGlass(w,q,detail,m,h,data,x){
 const span=1.119
 const u=Math.max(1.071,data.run*.279),v=Math.min(u+1.646,data.run-.281)
 if(v-u<.708)return
 const y=data.height(u)+.053,k=data.height(v)+.053
 const tint=h.s.tin
 let body=q.cloneAt(x,0),orn=detail.cloneAt(x,0)
 const lower=data.over-u,upper=data.over-v
 body.quad(m.sheet,0x3f5863,body.point(-span*.5,y,lower),body.point(span*.5,y,lower),body.point(span*.5,k,upper),body.point(-span*.5,k,upper))
 for(let i of [-1,0,1])orn.pole([i*span*.5,y+.018,lower],[i*span*.5,k+.018,upper],i===0?.021:.047,m.sheet,glow(tint,1.411),5)
 orn.box(0,y,lower,span+.179,.072,.109,m.sheet,0x7f8078,63)
 orn.box(0,k,upper,span+.17,.095,.092,m.sheet,0x959990,63)
}
function free(h,q,x,side){
 let [u,,v]=q.point(x,0,.376)
 return !buildings.some(b=>b!==h.data&&u>b[0]-.113&&u<b[2]+.113&&v>b[1]-.113&&v<b[3]+.113&&b[4]>h.h-.291)
}
export function roofEdges(w,m,h,q,orn,len,data,side){
 if(w.vista||!data||len<4.13)return
 const high=data.high
 const tint=h.s.tin
 const gutter=0x535456
 const y=h.h-.058
 // A half-round rain gutter with cuffs, clips and expansion joints.
 const r=len*.5
 orn.pole([-r-.361,y,.437],[r+.361,y,.437],.076,m.sheet,gutter,7,.076,true)
 const n=Math.floor(len/1.566)
 for(let j=0;j<n;j++){
  const x=len*((j+.5)/n-.5)
  orn.box(x,y+.014,.391,.038,.16,.168,m.cast,pin,31)
 }
 if(len<6.4)return
 const count=Math.max(1,Math.floor((len-1.921)/(high?3.831:5.164)))
 const margin=Math.min(3.776,r*.481)
 for(let k=0;k<count;k++){
  const x=count===1?0:mix(-r+margin,r-margin,k/(count-1))
  if(!free(h,q,x,side))continue
  if(high||h.s.classic||!h.s.red&&(h.theme+side)%3===0){
   if(h.kind==='attic'&&side===0&&Math.abs(x)<.413)continue
   if((side%2===1)&&Math.abs(x)<2.157)continue
   dormer(w,q,orn,m,h,data,x,k,side)
  }else if(data.run>2.614)skyGlass(w,q,orn,m,h,data,x)
 }
}
