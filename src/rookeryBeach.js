import * as T from 'three'
import {PI,TAU,V,C,group,mesh,grid,mat,flat,box,block,plane,pipe,cyl,rod,ring,oval,rng,tint,pack,glow,tex,canvasTex,textured,dispose} from './geo'
import {Z,SEA,nests,gnarls,lamps,outcrops,watchPost,reefHeight,ground,surface,shade,mix,clamp,lampPos,relative} from './rookeryRules'
import {strands,tidalGardens,trees} from './rookeryGarden'
const {cos,sin}=Math

function dune(){
 const m=textured('coast_sand_01',0xfffaeb,.837,.532)
 const time={value:0}
 m.vertexColors=true
 m.onBeforeCompile=s=>{
  s.uniforms.sandTime=time
  s.vertexShader='varying vec3 strandWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   strandWorld=position;
  `)
  s.fragmentShader='varying vec3 strandWorld;\nuniform float sandTime;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    #include <map_fragment>
    float shallows=1.-smoothstep(.076,.263,strandWorld.y);
    vec2 beach=strandWorld.xz;
    float wave=.289+.035*sin(sandTime*1.41+beach.y*1.38)+.009*sin(beach.x*2.7+beach.y*6.37);
    float wet=1.-smoothstep(wave-.008,wave+.013,strandWorld.y);
    float deep=1.-smoothstep(-.43,.197,strandWorld.y);
    float drift=sin(38.*beach.x+cos(beach.y*8.46)*.84+beach.y*2.8);
    diffuseColor.rgb*=1.+.037*drift*wet;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.73,.697),wet);
    vec2 caustic=(beach+vec2(.34*sin(beach.y*2.2+sandTime*.716),.18*cos(beach.x*2.9-sandTime*.9)))*13.71;
    float field=sin(caustic.x+.457*cos(caustic.y))+cos(caustic.y+.64*sin(caustic.x*.62));
    float glint=pow(max(0.,1.-abs(field)),5.);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.943,1.151)*(1.+glint*.999),shallows);
   `)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.253,wet);
   `)
 }
 m.customProgramCacheKey=()=>'moon-coast-v2'
 const geo=grid(221,117,(u,v)=>{
  const x=-35+u*26.74,z=63.91+v*13.5,y=reefHeight(x,z)
  const rock=outcrops.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r*1.38)**2)
  let c=rock?tint(0x5b5945,0xc3b89f,shade(.069,.77,y)):tint(0xf4e1b5,0xfffcf4,.5+.313*sin(x*2+z)+.18*cos(z*4.744))
  for(const n of nests){
   const d=(x-n.x)**2+(z-n.z)**2
   c.multiplyScalar(.738+.262*shade(0,.162,d))
  }
  for(const [a,b] of lamps)c.multiplyScalar(.69+.31*shade(0,.139,(x-a)**2+(z-b)**2))
  return {p:[x,y,z],c,uv:[x*.432,z*.432]}
 },true)
 const sheet=mesh(null,geo,m)
 sheet.castShadow=false;sheet.name='Черепашья коса'
 return {sheet,time}
}

function boardArt(){
 return tex('moonwatch/sign',()=>canvasTex(1024,481,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h)
  g.addColorStop(0,'#2d6960');g.addColorStop(1,'#0e3332')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  const next=rng(8254)
  for(let i=0;i<1510;i++){
   c.fillStyle=next()>.5?'#bddab20d':'#1118100f';c.fillRect(next()*w,next()*h,7+next()*169,.26+next()*1.5)
  }
  c.strokeStyle='#e7d59b';c.lineWidth=7;c.strokeRect(18,18,w-36,h-36)
  c.strokeStyle='#9dc0ac';c.lineWidth=2;c.strokeRect(32,32,w-64,h-64)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ffedb3';c.beginPath();c.arc(505,98,41,.03,TAU);c.fill()
  c.fillStyle='#21504a';c.beginPath();c.arc(524,88,36,0,TAU);c.fill()
  c.fillStyle='#b8e4ce'
  for(const s of [-1,1]){
   c.fillRect(504+s*214-112,98,224,4)
   for(let i=0;i<3;i++){
    c.beginPath();c.arc(504+s*(372+i*21),99,7-i,0,TAU);c.fill()
   }
  }
  c.fillStyle='#f8edc8';c.font='800 95px Unbounded,Arial';c.fillText('ЛУННЫЙ',512,207,760);c.fillText('ПАТРУЛЬ',512,312,812)
  c.fillStyle='#b3e4c9';c.font='800 32px Manrope,Arial';c.fillText('З А П О В Е Д Н И К    •    К О С А   07',512,404)
  for(let i=0;i<320;i++){
   c.fillStyle=next()>.5?'#dfd4b768':'#15211c6c'
   const x=next()*w,y=next()*h
   c.fillRect(x,y,1+next()*5.34,.4+next()*1.37)
  }
 }))
}
function weatheredSign(parent,bark){
 const g=group(parent,...watchPost)
 const oak=mat(0x8e5831,.819),grey=mat(0x505150,.481,.473),rim=mat(0xd0a466,.492,.451)
 const backing=textured('wood_table_001',0x88603e,.749,.405)
 block(g,0,0,0,.958,.464,.051,backing,.837,.017)
 const art=mat(0xffffff,.659,.084,{map:boardArt()})
 for(const s of [1,-1]){
  const panel=plane(g,0,.001,s*.028,.929,.435,art)
  if(s<0)panel.rotation.y=PI
  cyl(g,s*.356,-.19,-.077,.046,.654,bark,14,.042)
  for(const h of [-.167,.167])oval(g,s*.392,h,.031,.012,.012,.007,rim,9)
  for(let i=0;i<4;i++)ring(g,s*.356,-.26-i*.011,-.078,.0465,.0058,0xc6975b,13).rotation.x=PI/2
 }
 box(g,0,.249,-.004,1.007,.043,.099,oak,.008)
 const rail=group(g,-.348,-.16,.058)
 ring(rail,0,0,0,.118,.028,0xe06b39,35)
 for(let i=0;i<4;i++)ring(rail,0,0,0,.118,.0286,0xf4ddae,8,.466).rotation.z=i*PI/2-.229
 pipe(rail,[[-.145,.051,0],[-.111,.129,-.018],[.027,.149,.001],[.141,.089,-.018],[.143,0,.003]],.0048,0xc69b69,14,5)
 const tube=group(g,.309,-.399,.143)
 cyl(tube,0,.096,0,.066,.192,mat(0xbb6954,.473,.155),22)
 cyl(tube,0,.202,0,.064,.023,rim,22)
 cyl(tube,0,.218,0,.057,.018,grey,22)
 pipe(tube,[[.061,.177,0],[.089,.172,0],[.091,.108,0],[.064,.094,0]],.007,rim)
 ring(tube,0,.052,0,.066,.008,0xe8c387,20).rotation.x=PI/2
 for(let i=0;i<5;i++){
  const r=.084+i*.019
  const p=[]
  for(let k=0;k<=24;k++){
   let a=k*TAU/24
   p.push([-.021+cos(a)*r,-.395+(i%2)*.012+.006*sin(a*3),.223+sin(a)*r*.69])
  }
  pipe(g,p,.012,i%2?0xa58052:0xbf9a69,24,6)
 }
 pack(g)
}
function lantern(parent,i,bark){
 const g=group(parent,...lampPos(i)),shell=group(g)
 const iron=mat(0x35443d,.45,.68),brass=mat(0xbd8b42,.421,.56)
 cyl(shell,0,-.496,0,.046,.86,bark,14,.035)
 for(let j=0;j<7;j++)ring(shell,0,-.189-.008*j,0,.043,.0047,0xb4844d,15).rotation.x=PI/2
 for(const y of [-.117,.114])cyl(shell,0,y,0,.127,.032,iron,14,.121)
 cyl(shell,0,.158,0,.166,.078,iron,12,.052)
 cyl(shell,0,.214,0,.068,.052,brass,12,.039)
 cyl(shell,0,.246,0,.061,.019,iron,12,.057)
 ring(shell,0,.268,0,.037,.006,brass,16)
 ring(shell,0,.118,0,.157,.007,brass,18).rotation.x=PI/2
 for(let i=0;i<6;i++)cyl(shell,.096*cos(i*TAU/6),0,.096*sin(i*TAU/6),.007,.224,iron,8)
 pack(shell)
 const glass=mat(0xf8ddaa,.41,.031,{emissive:0xff9f3c,emissiveIntensity:.3})
 cyl(g,0,0,0,.078,.219,glass,18,.091)
 const light=glow(g,0,0,0,1.617,0xffb35d,.43)
 return (active,t)=>{
  glass.color.setHex(active?0xffd791:0x9ca99b)
  glass.emissiveIntensity=active?2+.273*sin(t*9.847+i):.031
  light.visible=!!active
  light.material.opacity=.599+.032*sin(t*8.361+i)
 }
}
function driftwood(parent){
 const wood=textured('bark_brown_02',0xbd9779,.887,.651)
 const ends=textured('wood_table_001',0xe8b484,.818,.37)
 const g=group(parent),next=rng(3453)
 for(const [x,z,b,d,r] of gnarls){
  const pt=(t,s=0,h=0)=>ground(mix(x,b,t)+s,mix(z,d,t),r*.57+h)
  pipe(g,[pt(0),pt(.22,-.017,.015),pt(.61,.013,.024),pt(1)],r,wood,14,14)
  rod(g,pt(.982),pt(1.002),r*.961,ends,14)
  rod(g,pt(-.002),pt(.014),r*.971,ends,14)
  for(let i=0;i<4;i++){
   const k=next()*.714+.129,s=next()<.5?1:-1
   const h=.09+next()*.244
   const f=.07+next()*.257
   rod(g,pt(k),pt(k+.139,s*f*.74,h),r*.449,wood,10,r*.268)
   rod(g,pt(k+.139,s*f*.74,h),pt(k+.248,s*f,h*.873),r*.275,wood,9,r*.131)
  }
 }
 pack(g)
}
export function attachStrand(w){
 const raw=w.rawTerrain,original=w.terrain,waterAt=w.waterAt
 const merged=(x,z)=>Math.max(raw(x,z),reefHeight(x,z))
 const patch=(x,z)=>x>-35&&x<-8.26&&z>63.91&&z<77.41
 w.rawTerrain=(x,z)=>patch(x,z)?merged(x,z):raw(x,z)
 const terrain=(x,z)=>patch(x,z)?Math.max(SEA,merged(x,z)):original(x,z)
 w.terrain=terrain
 w.waterAt=(x,z)=>patch(x,z)?merged(x,z)<.251:waterAt(x,z)
 const boxes=[],rails=[]
 function solid(q,w0,h,d){
  boxes.push(w.hit(...q,w0,h,d))
 }
 function rail(a,b,label){w.perch(a,b,label);rails.push(w.perches.at(-1))}
 solid(watchPost,.969,.468,.09)
 solid([watchPost[0],watchPost[1]+.253,watchPost[2]],1.008,.043,.109)
 rail([-31.125,1.855,70.63],[-30.205,1.855,70.63],'Доска патруля')
 for(const s of [-1,1])solid([-30.67+s*.356,1.357,70.552],.091,.444,.092)
 for(const [x,z] of lamps){
  solid(ground(x,z,.371),.087,.764,.087)
  solid(ground(x,z,.891),.237,.347,.236)
 }
 for(const [x,z,h,r] of trees)solid(ground(x,z,.46*h),r*1.77,h*.907,r*1.77)
 for(const [x,z,a,b,r] of gnarls){
  const n=Math.ceil(Math.hypot(a-x,b-z)/(1.11*r))
  for(let i=0;i<=n;i++)solid(ground(mix(x,a,i/n),mix(z,b,i/n),r*.639),1.71*r,1.826*r,1.71*r)
 }
 const {sheet,time}=dune()
 const base=group(w.scene);base.add(sheet)
 let detail,plant,lamp=[]
 function build(){
  if(detail)return
  detail=group(base)
  const wood=textured('palm_tree_bark',0xa78660,.79,.48)
  weatheredSign(detail,wood)
  lamp=lamps.map((_,i)=>lantern(detail,i,wood))
  driftwood(detail)
  plant=strands(detail)
  tidalGardens(detail)
 }
 return {
  update(t,q,active){
   const d=(q.x+22.9)**2+(q.z-Z)**2
   base.visible=d<119*119
   if(!base.visible)return
   time.value=t
   if(d<48*48)build()
   if(!detail)return
   detail.visible=d<53*53
   if(!detail.visible)return
   plant?.(t)
   lamp.forEach((f,i)=>f(!!active?.includes(i),t))
  },
  dispose(){
   if(w.terrain===terrain){w.rawTerrain=raw;w.terrain=original;w.waterAt=waterAt}
   for(const [array,items] of [[w.boxes,boxes],[w.perches,rails]]){
    const remove=new Set(items)
    for(let i=array.length-1;i>=0;i--)if(remove.has(array[i]))array.splice(i,1)
   }
   base.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
   dispose(base)
  }
 }
}
