import * as T from 'three'
import {PI,TAU,V,mesh,grid,stitch,group,mat,oval,cyl,pipe,box,rod,ring,pack,plane,glow,lathe,block,rng} from './geo'
import {MX,MY,MZ,wing,left,right,ceiling,centerOf,west,east,depth} from './museumPlan'
const {cos,sin,abs}=Math
// Pools of warm light below the chandeliers and cool pools near the
// leaded windows. Applied to the interior alone, no extra live shadows
// or full-scene lights for the people on the other side of the river.
function lightGallery(shader){
 const add='varying vec3 vGallery;\n'
 shader.vertexShader=add+shader.vertexShader.replace('#include <worldpos_vertex>',
  '#include <worldpos_vertex>\n vGallery=(modelMatrix * vec4(transformed,1.)).xyz-vec3('+MX+','+MY+','+MZ+');')
 shader.fragmentShader=add+shader.fragmentShader.replace('#include <opaque_fragment>',lighting)
}
const lighting='#define MUSEUM_GALLERY\n'+
 'float xC=vGallery.x< -'+wing+'?'+left+':vGallery.x>'+wing+'?'+right+':0.0;\n'+
 'float span=vGallery.x< -'+wing+'?'+(left-west)+':vGallery.x>'+wing+'?'+(east-right)+':'+wing+';\n'+
 'vec3 loc=vGallery-vec3(xC,0.,0.);\n'+
 'float edge=min(span-abs(loc.x),11.27-abs(loc.z));\n'+
 'float pool=1./(1.+.045*dot(loc.xz,loc.xz));\n'+
 'float front=smoothstep(3.,11.,loc.z)*(1.-smoothstep(0.,6.,abs(loc.x)));\n'+
 'float foot=smoothstep(.04,1.,min(loc.y,17.26-loc.y));\n'+
 'float oa=.48+.52*smoothstep(.18,1.4,edge+.6*foot);\n'+
 'float lamps=max(.0,1.-.069*abs(7.6-loc.y));\n'+
 'float slats=1.-smoothstep(.0,.45,abs(fract((loc.x-loc.z*.374+loc.y*.41)*.318)-.5));\n'+
 'float sheen=smoothstep(.35,6.6,-loc.z)*slats*(1.-smoothstep(.0,.82,loc.y));\n'+
 'vec3 flux=vec3(.338,.283,.259)+vec3(.605,.402,.206)*(pool*.921+lamps*.472)+vec3(.419,.492,.567)*(front+sheen*.54);\n'+
 'outgoingLight=totalEmissiveRadiance+(outgoingLight-totalEmissiveRadiance)*(flux*oa)+diffuseColor.rgb*(vec3(.176,.099,.046)*pool*oa+vec3(.067,.037,.019)*lamps);\n'+
 '#include <opaque_fragment>'
const cacheLight=()=> 'volya.gallery.color.1'
export function gilded(o){
 o.traverse(el=>{
  const m=el.material
  if(!m?.isMeshStandardMaterial||m.transparent||m.onBeforeCompile===lightGallery)return
  if(m.userData.shared)el.material=m.clone()
  el.material.onBeforeCompile=lightGallery
  el.material.customProgramCacheKey=cacheLight
 })
}
const bulb=[0,.108,.216,.318,.433]
export function sconce(g,m,x,y,z){
 const o=group(g,x,y,z)
 oval(o,0,0,0,.172,.349,.067,m.brass,10)
 for(let s of [-1,1]){
  pipe(o,[[0,-.077,0],[.17*s,-.193,.136],[s*.215,-.04,.265]],.028,m.gilt,7,5)
  cyl(o,s*.215,-.035,.265,.054,.126,m.brass,10,.126)
  oval(o,s*.215,.163,.265,.094,.172,.094,m.warm,10)
 }
}
export function crystal(g,m,x,y,z,r=1){
 const o=group(g,x,y,z)
 rod(o,[0,.06,0],[0,ceiling-y,0],.024*r,m.brass,8)
 cyl(o,0,ceiling-y-.08,0,r*.147,.19,m.gilt,19,r*.428)
 const core=group(o);core.scale.setScalar(r)
 lathe(core,0,0,0,[[.02,-1.62],[.186,-1.477],[.076,-1.36],[.131,-1.09],[.319,-.86],[.341,-.69],[.226,-.578],[.246,.44],[.71,.83],[.45,.95],[.158,1.18],[.106,1.31],[.05,1.664]],m.brass,28)
 for(let k=0;k<2;k++){
  const radius=k?.96:1.482,y=k?.81:-.56
  const crown=group(core,0,y,0)
  for(const a of [-.055,.052])ring(crown,0,a,0,radius,.038,m.gilt,44).rotation.x=PI/2
  for(let i=0,n=k?8:12;i<n;i++){
   const q=group(crown);q.rotation.y=TAU*(i+.33*k)/n
   const c=radius+.071
   pipe(q,[[0,.049,0],[.62*radius,k?.102:-.473,0],[radius,-.391,0],[c,.108,0]],.035,m.brass,9,5)
   cyl(q,c,.118,0,.056,.166,m.gilt,9,.143)
   cyl(q,c,.39,0,.046,.446,m.marble,8)
   oval(q,c,.71,0,.071,.151,.072,m.warm,9)
   const tip=mesh(q,new T.OctahedronGeometry(.093),m.glassBead,c,-.653,0)
   tip.scale.y=1.96
   for(let j=0;j<6;j++){
    const u=j/6
    const a=TAU*u/n
    oval(q,c*cos(a),-.143-.142*sin(PI*u),c*sin(a),.045,.055,.045,m.glassBead,6)
    if(!k)oval(q,.106+u*1.387,-1.438+.914*u*u,0,.077,.089,.077,m.glassBead,6)
   }
  }
 }
 glow(core,0,.073,0,6.09,0xffcb72,.218)
}
export function shaft(g,m,x,z,r=.48,height=13.42){
 const o=group(g,x,0,z)
 const base=height*.13,top=height*.89
 block(o,0,base*.42,0,r*2.7,base*.84,r*2.7,m.granite,1.63,.045)
 block(o,0,.159,0,r*3.018,.318,r*3.018,m.white,2.77,.029)
 box(o,0,.374,0,r*2.792,.054,r*2.792,m.brass)
 block(o,0,base*.869,0,r*3.079,base*.127,r*3.079,m.white,2.25,.04)
 const detail=(a,b)=>a.map(([r,y])=>[r*b,y])
 const rim=lathe(o,0,base,0,detail([[1.28,-.183],[1.36,-.082],[1.217,.086],[1.034,.137],[1.14,.216],[1.035,.297]],r),m.marble,24)
 const n=66,h=top-base-.263
 const ff=grid(n,6,(u,v)=>{
   const a=u*TAU
   const k=r*(1.027-.16*v+.048*sin(PI*v)+.031*cos(a*22))
   return {p:[k*sin(a),base+.27+h*v,k*cos(a)],uv:[u*1.296,v*5.511]}
 })
 mesh(o,stitch(ff,n,6),m.white)
 for(let [k,y] of [[1.207,base+.061],[1.09,base+.223],[.981,top-.182],[1.298,top+.386]]){
  ring(o,0,y,0,k*r,.031,m.gilt,28).rotation.x=PI/2
 }
 lathe(o,0,top,0,detail([[.872,-.194],[1.044,-.124],[1.022,.013],[1.16,.119],[1.36,.346],[1.266,.461],[1.433,.524]],r),m.marble,28)
 for(let j=0;j<12;j++){
  const a=TAU*(j+.21)/12
  const leaf=group(o,sin(a)*r,top+.133,cos(a)*r);leaf.rotation.y=a
  oval(leaf,0,.04,.075,.069,.227,.072,m.brass,8).rotation.x=.532
 }
 for(let a of [-1,1])for(let b of [-1,1])ring(o,a*r*1.091,top+.282,b*r*1.061,.144,.053,m.gilt,14).rotation.y=(a*b)*.73
 block(o,0,top+.631,0,3.29*r,.233,3.29*r,m.white,2,.043)
 const gap=height-top-.733
 box(o,0,top+.721+gap/2,0,r*2.889,gap,r*2.889,m.marble)
}
export function monument(g,m,p,r,ink=m.teal){
 const [x,y,z]=p
 const q=group(g,x,0,z)
 box(q,0,.088,0,r*1.56,.176,r*1.56,m.lining,.036,2)
 box(q,0,.186,0,r*1.522,.078,r*1.522,m.brass,.026)
 cyl(q,0,(y-.106)*.5,0,r*.692,y-.133,ink,8,r*.728)
 for(let j=0;j<8;j++){
  const a=TAU*j/8
  cyl(q,r*.727*sin(a),(y-.078)*.5,r*.727*cos(a),.043,y-.241,m.gilt,8,.021)
 }
 cyl(q,0,y-.214,0,r*.76,.166,m.brass,24,r*.942)
 cyl(q,0,y-.091,0,r*.956,.128,m.lining,32,r)
 cyl(q,0,y-.029,0,r*1.016,.056,m.gilt,32)
 return q
}
