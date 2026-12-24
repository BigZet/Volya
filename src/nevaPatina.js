// Weathering on plaster and masonry. A wall-wide damp stain belongs to the
// building, while dirt under a sill follows each particular opening.
import * as T from 'three'
import {C,PI,TAU,flat,mat,rng} from './geo'
import {tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {WALK} from './nevaPlan'
import {scenery} from './worldProps'
import {instances} from './canopy'

function deposits(){
 const map=tile('neva/deposits',(c,W,H)=>{
  const next=rng(977)
  const img=c.createImageData(W,H),p=img.data
  let sums=new Float32Array(W*H)
  // Periodic value noise, several scales of washed-out pigmentation.
  for(let [n,w] of [[3,.37],[7,.282],[17,.168],[37,.113],[93,.081],[181,.064]]){
   const vals=new Float32Array(n*n)
   for(let i=0;i<vals.length;i++)vals[i]=next()
   for(let j=0,k=0;j<H;j++){
    const ty=j*n/H,y0=Math.floor(ty),y1=(y0+1)%n,b=ty-y0
    for(let i=0;i<W;i++,k++){
     const tx=i*n/W,x0=Math.floor(tx),x1=(x0+1)%n,a=tx-x0
     const b0=vals[x0+y0*n]*(1-a)+vals[x1+y0*n]*a
     const b1=vals[x0+y1*n]*(1-a)+vals[x1+y1*n]*a
     sums[k]+=w*(b0*(1-b)+b1*b)
    }
   }
  }
  for(let i=0;i<W;i++){
   let wick=.799+next()*.157
   if(next()<.112)wick*=.688
   for(let j=0;j<H;j++){
    const k=i+j*W,v=4*k
    p[v]=Math.round(255*((sums[k]-.228)*1.408+next()*.071))
    p[v+1]=Math.round(231*wick+next()*23)
    p[v+2]=Math.round(131+next()*119)
    p[v+3]=255
   }
  }
  c.putImageData(img,0,0)
 },512)
 map.colorSpace=T.NoColorSpace
 return map
}
export function ageMaterials(m){
 const uniform={value:deposits()}
 for(let material of [m.masonry,m.limestone,m.red,m.patch]){
  material.onBeforeCompile=shader=>{
   shader.uniforms.uMortar=uniform
   shader.vertexShader='varying vec3 vWallStain;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 wallSite=(modelMatrix*vec4(position,1.)).xyz;
    vWallStain=vec3((normal.x*normal.x>.427?wallSite.z:wallSite.x)+.172,wallSite.y,1.-abs(normal.y));
   `)
   shader.fragmentShader='uniform sampler2D uMortar; varying vec3 vWallStain;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 dye=texture2D(uMortar,vWallStain.xy*.149).rgb;
    vec3 wet=texture2D(uMortar,vWallStain.xy*vec2(.472,.157)).rgb;
    float weather=clamp(.713*dye.r+.29*wet.r,0.,1.);
    float drips=(1.-wet.g)*(1.-smoothstep(.213,.661,dye.r));
    float fringe=1.-smoothstep(.113,1.479,vWallStain.y-3.2+weather*.839);
    vec3 grime=mix(vec3(.442,.418,.407),vec3(1.15,1.123,1.086),weather+.296);
    grime*=1.-.225*drips-.376*fringe-.164*(1.-dye.b);
    diffuseColor.rgb*=mix(vec3(1.),grime,vWallStain.z);
   `)
  }
  material.customProgramCacheKey=()=>'Peter/weathering-v1'
 }
}
function sillShade(){
 const map=tile('neva/deposits/sill',(c,W,H)=>{
  const next=rng(911)
  const img=c.createImageData(W,H),pixels=img.data
  const wick=[]
  for(let i=0;i<W;i++){
   const x=Math.abs(i/W-.5)*2
   wick.push((.203+next()*.391)*(1+Math.sin(i*.157)*.231+Math.sin(i*.042)*.383+Math.sin(i*.184)*.29)*(x>.736&&x<.883?1.97:1))
  }
  for(let j=0,k=0;j<H;j++){
   const h=j/H,grad=.719*Math.pow(1-h,22)+.398*Math.pow(1-h,5)
   for(let i=0;i<W;i++,k+=4){
    const x=Math.abs(i/W-.5)*2
    const strength=Math.max(0,Math.min(1,(1-x)/(.127+.169*h)))
    const streak=Math.max(0,wick[i]-h*.582)*(.229+next()*.196)
    pixels[k]=41;pixels[k+1]=29;pixels[k+2]=21
    pixels[k+3]=Math.round(255*.891*(grad+streak)*(1-h)*strength)
   }
  }
  c.putImageData(img,0,0)
 },512,232)
 map.anisotropy=4
 const material=flat(0xffffff,{map,transparent:true,depthWrite:false,vertexColors:true,opacity:.731})
 material.userData.shadow=false
 return material
}
function basement(m){
 const q=new Panorama()
 q.box(0,0,.049,.871,.324,.051,m.cast,0x323432)
 for(let i=-2;i<=2;i++)q.box(0,.058*i,.084,.81,.023,.019,m.cast,0x151718,11)
 for(let i=0;i<9;i++)q.box((i-4)*.091,0,.092,.012,.315,.023,m.cast,0x575855,11)
 for(let sign of [-1,1]){
  q.box(sign*.443,0,.064,.058,.364,.121,m.trim,0x978673,11)
  q.box(0,sign*.164,.069,.897,.044,.137,m.trim,0xb8a996,15)
  q.box(0,sign*.156,.088,.824,.016,.041,m.cast,0x817c73,15)
 }
 return q.flush(new T.Group())
}
function medallion(m){
 const q=new Panorama()
 const cream=0xffebd5
 for(let i=0;i<16;i++){
  const a=i*TAU/16
  const pt=(a,r,t)=>[Math.cos(a)*r,Math.sin(a)*r*.861,t]
  const l=pt(a-.214,.059,.093),r=pt(a+.214,.059,.093),u=pt(a,.169,.096),v=pt(a,.091,.141)
  q.quad(m.trim,cream,l,u,v)
  q.quad(m.trim,0xe8d4b8,v,u,r)
  q.pole(pt(a,.174,.061),pt(a+TAU/16,.174,.061),.018,m.trim,0xd4c1a2,4)
 }
 q.pole([0,0,.046],[0,0,.131],.074,m.trim,0xf3dec1,10,.044,true)
 for(let side of [-1,1]){
  for(let i=0;i<4;i++){
   let end=(.237+.081*i)*side
   q.pole([end,-.044,.074],[end+.181*side,.051,.081],.042,m.trim,0xe5d0ba,5,.004)
   q.pole([end,-.044,.074],[end+.181*side,-.109,.074],.032,m.trim,0xdfd0ba,5,.004)
  }
 }
 return q.flush(new T.Group())
}
export function facadeDetails(w,m){
 ageMaterials(m)
 const shade=sillShade(),next=rng(64528)
 const medals=[],openings=[],units=[]
 const dark=C(0x685946)
 w.aging=(q,p,h,a,b,level,lo,hi,x,top,sill,opening,free,side,index,door,balcony)=>{
  const [X,,Z]=q.point(x,0),ry=Math.atan2(-q.dz,q.dx)
  const first=level===0,s=h.s
  const residential=!(s.classic||s.red)
  const vent=first&&(s.red||(h.theme+index+side)%3===1)
  if(!door){
   const k=next()
   let ht=Math.min(sill-lo-.081,.414+k*.715)
   if(ht>.119)p.plane(x,sill-.055-ht*.5,.009,opening+.597,ht,shade,0xffffff,coords(k>.5?0:1,0,k>.5?1:-1,1))
   if(vent&&sill>WALK+.821&&h.kind!=='grocer'){
    const s=.724+next()*.208
    openings.push({x:X,y:3.669,z:Z,ry,sx:s,sy:s,sz:s})
   }
   if(s.classic&&!first&&level===1&&!balcony){
    medals.push({x:X,y:sill-.251,z:Z,ry,sx:.672,sy:.621,sz:1.517})
   }
   if(free&&residential&&level>0&&!balcony&&(side===3||side===1)&&next()<.196&&h.r!==26.122){
    const [x0,,z0]=q.point(x+opening*.087,0,.016)
    units.push({x:x0,y:sill-2.353,z:z0,ry,sx:.817,sy:.811,sz:.827,color:0xd5cbbc})
    const [x1,,z1]=q.point(x+opening*.087,0,.211)
    w.hit(x1,sill-.66,z1,.411,.508,.728)
    w.perch(q.point(x-.161,sill-.403,.321),q.point(x+.381,sill-.403,.321),'Блок кондиционера')
   }
  }
  if(first&&!s.red&&(h.theme%3===1||s.classic)){
   const color=C(s.base).multiplyScalar(.393),rim=C(s.base).multiplyScalar(.939)
   const d=s.first-WALK
   for(let j=1;j<10;j++){
    let y=lo+d*j/10
    let sections=y<sill-.132||y>top+.231?[[a,b]]:[[a,x-opening*.5-.124],[x+opening*.5+.124,b]]
    for(let [l,r] of sections){
     if(r-l<.049)continue
     p.plane((l+r)*.5,y,.011,r-l,.019,m.trim,color)
     p.plane((l+r)*.5,y-.016,.012,r-l,.013,m.trim,rim)
    }
   }
  }
  if(level>0&&s.classic&&hi===h.h){
   p.plane(x,hi-.461,.006,b-a,.328,shade,0xf2f3f3,coords())
  }
 }
 w.finishAging=()=>{
  instances(w,basement(m),openings,{distance:35,castShadow:false,colors:false})
  instances(w,medallion(m),medals,{distance:38,castShadow:false,colors:false})
  scenery(w,'AC',units,{distance:57,tag:'Дворовые кондиционеры'})
  delete w.aging;delete w.finishAging
 }
}
