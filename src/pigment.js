import * as T from 'three'
import {V,group,box,ring,mesh,pipe,oval,dispose,pack,mat,flat,PI} from './geo'
import {clamp} from './shared'

export const looks=[
 ['Кирпич','a05138','85452d','ab583a','562b23','e2b99a',3],
 ['Листва','689e37','40682c','254724','427330','aeb441',2],
 ['Облако','dde3df','f1ebdc','becbc5','9bacb0','e3e6e6',0],
 ['Сланец','4c5858','434c53','32434c','364449','829196',1],
 ['Карамель','faa59a','ffecc2','5acbc8','df96cc','fff7df',4],
 ['Фонарь','ffc742','d95526','e77c28','fff1bf','ffdd4d',1],
 ['Сумерки','27243d','474069','202641','8242ab','d6a4ff',4],
 ['Лазурь','37bbcb','ffc038','1368b4','0d467d','6ddf88',0]
]
export const inkZones=['Голова','Грудь','Крылья','Хвост','Узор']
export const patterns=['Без узора','Полоски','Пятна','Кладка','Горошек']
export const glasses=['Без очков','Пиксели','Розовые сердца','Круглые','Пилот']
export const swatches=['1a2025','55636b','9b958b','ede3c8','ffffff','614236','a25c3a','ec7864','c72434','ff8728','ffe349','b5d837','5f982d','2e5324','00ac8d','21706f','47ddde','85c8fc','1863bf','253059','653084','9766db','ee79ba','ffb9cd']
function shape(g,pts,m,depth=.068){
 const shape=new T.Shape()
 for(let i=0;i<pts.length;i++)shape[i?'lineTo':'moveTo'](...pts[i])
 shape.closePath()
 const o=mesh(g,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.013,bevelSize:.012,bevelSegments:2}),m)
 return o
}
function specs(actor,id){
 if(actor.glassesId===id)return
 actor.glassesId=id
 if(actor.glasses){dispose(actor.glasses);actor.glasses=null}
 if(!id)return
 const g=actor.glasses=group(actor.head)
 const k=actor.b,p=actor.profile
 let center=k===0?V(.049,.116,-.092):p?actor.sockets[1].n.clone().sub(V(0,-p.neckY,p.neckZ)):V(.022,.041,-.078)
 const radius=[.037,75,101,86,74,.038][k]
 const normal=[0x121721,0x0f1320,0xc52864,0x87551b,0x12232e][id]
 const rims=mat(normal,id===1?.61:.28,id===3?.74:.41)
 const highlight=flat(0xffffff),dusk=mat(0x071221,.253,.31)
 const frame=group(g,0,center.y,center.z)
 frame.scale.setScalar(radius)
 const l=Math.abs(center.x)/radius
 const bow=PI*(k===5?.207:k===2?.301:.326)
 let front=-Math.sin(bow)*1.064-.345
 const bridge=[-1,1].map(s=>[s*(l+.161-Math.cos(bow)*.953),.265,front+.13])
 if(bridge[1][0]>.019)pipe(frame,[bridge[0],[0,k===0?.507:.432,-[1.713,1.68,1.92,1.763,1.69,1.37][k]],bridge[1]],id===1?.093:.059,rims,16,7)
 for(let side of [-1,1]){
  let lens=group(frame,side*(l+.142),0,-.16)
  lens.rotation.y=-side*bow
  const casing=group(lens);casing.scale.x=side
  const stem=[[1.05,.256,0],[1.44,.254,.048],[1.873,.143,.282],[2.16,.036,.584]]
  pipe(casing,stem,.066,rims,17,6)
  if(id===1){
   let shapePts=[[-1.162,.574],[-1.162,.138],[-.963,.138],[-.963,-.256],[-.77,-.256],[-.77,-.496],[-.573,-.496],[-.573,-.647],[.487,-.647],[.487,-.496],[.73,-.496],[.73,-.257],[.947,-.257],[.947,.138],[1.157,.138],[1.157,.574]]
   const plastic=mat(0x080a0c,.59,.098)
   shape(casing,shapePts,plastic,.082)
   for(let [x,y]of [[-.643,.261],[-.444,.064],[-.243,-.136],[.116,.257],[.316,.056]])
    box(casing,x,y,-.033,.194,.198,.035,highlight)
  }else if(id===2){
   const outline=[]
   for(let i=0;i<42;i++){
    let a=i*PI/21
    outline.push([.066*16*Math.sin(a)**3,.058*(13*Math.cos(a)-5*Math.cos(a*2)-2*Math.cos(a*3)-Math.cos(a*4))+.045])
   }
   shape(casing,outline,rims)
   const pink=mat(0xe62663,.2,.12)
   shape(casing,outline.map(([x,y])=>[x*.84,y*.84]),pink).position.z=-.05
   oval(casing,.549,.434,-.081,.232,.071,.044,highlight,14).rotation.z=-.344
  }else{
   let edge=ring(lens,0,0,0,1,.084,rims,36)
   edge.scale.y=id===4?.781:1
   if(id===4)oval(lens,0,0,.012,1.024,.784,.18,dusk,24)
   else{
    const glass=mat(0x9fedea,.192,.176,{transparent:true,opacity:.246,depthWrite:false})
    oval(lens,0,0,0,1.025,1,.127,glass)
   }
   pipe(lens,[[-.527,.304,-.139],[-.296,.511,-.156],[-.099,.538,-.168]],.026,id===4?flat(0x73e1fd):highlight,12,6)
   if(id===4)ring(lens,0,0,-.154,.932,.032,mat(0xdaa347,.347,.679),32).scale.y=.754
  }
 }
 pack(g)
}
const fragmentHeader=`
 varying vec3 coatPos;
 uniform vec4 plume0,plume1,plume2,plume3,plume4;
 uniform float figure;
 float coatRand(vec2 p) {
   vec3 g=fract(vec3(p.xyx)*vec3(.1031,.1053,.11369));
   g+=dot(g,g.yzx+33.33);
   return fract((g.x+g.y)*g.z);
 }
 float paintPatch(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(coatRand(i),coatRand(i+vec2(1,0)),f.x),mix(coatRand(i+vec2(0,1)),coatRand(i+vec2(1,1)),f.x),f.y);
 }
`
const coating=`
 if(figure>.5&&plume4.a>0.&&coatInk.a>0.){
   vec2 gridPt=vec2(coatPos.x+.643*coatPos.z,coatPos.y+.327*coatPos.z);
   float band=0.;
   if(figure<1.5)band=smoothstep(.28,.57,cos((gridPt.y+.21*gridPt.x)*53.+1.27*sin(gridPt.x*17.)));
   else if(figure<2.5)band=smoothstep(.51,.59,paintPatch(gridPt*13.2)+.12*paintPatch(gridPt*28.));
   else if(figure<3.5){
    vec2 tile=gridPt*vec2(5.8,12.);
    tile.x+=mod(floor(tile.y),2.)*.5;
    band=max(1.-smoothstep(.021,.04,abs(fract(tile.x)-.5)),1.-smoothstep(.034,.062,abs(fract(tile.y)-.5)));
   }else band=1.-smoothstep(.207,.259,length(fract(gridPt*10.)-.5));
   coatInk.rgb=mix(coatInk.rgb,plume4.rgb,band*.886);
 }
 if(coatInk.a>.002&&coatMask>.005){
   vec3 oldPigment=diffuseColor.rgb;
   float value=max(max(oldPigment.r,oldPigment.g),oldPigment.b);
   float shade=clamp(.13+1.19*sqrt(value),.21,1.25);
   diffuseColor.rgb=mix(oldPigment,coatInk.rgb*shade,clamp(coatMask*coatInk.a,0.,1.));
 }
`
// Use rest coordinates, never world coordinates. Spots stay on their own
// feather during saccades, flap recovery and tail fan deformation.
function tint(actor){
 const b=actor.b,p=actor.profile
 const uni=actor.inks=[0,1,2,3,4].map(()=>({value:new T.Vector4(0,0,0,0)}))
 const figure=actor.figure={value:0}
 const denom=p?p.foot.toFixed(1):'0.613'
 let oldMats=new Map()
 function bind(o,key){
  if(!o?.isMesh||o.material.isMeshBasicMaterial||o.material.transparent)return
  const first=o.material
  if(!oldMats.has(first))oldMats.set(first,new Map())
  const bucket=oldMats.get(first)
  if(bucket.has(key)){o.material=bucket.get(key);return}
  let m=first
  const keyBase=first.customProgramCacheKey()
  if(bucket.size>0||first.userData.shared||key==='pipe'){
   m=first.clone();m.userData={...first.userData,shared:false}
   m.onBeforeCompile=first.onBeforeCompile
   m.customProgramCacheKey=first.customProgramCacheKey
   o.material=m
  }
  bucket.set(key,m)
  const hook=first.userData.prePigment||m.onBeforeCompile
  first.userData.prePigment=hook
  const split=key==='plumes'?`
    float crown=1.-smoothstep(${((p.chin-p.foot*.07)/p.foot).toFixed(4)},${((p.chin+p.foot*.066)/p.foot).toFixed(4)},-coatPos.y);
    coatInk=mix(plume1,plume0,crown);
   `:key==='scarlet'||key==='silk'?`
    float crown=smoothstep(.669,.793,coatPos.y);
    float tail=smoothstep(.213,.42,coatPos.z);
    float fold=smoothstep(.068,.191,abs(coatPos.x))*smoothstep(.092,.348,coatPos.z+.047)*
      (1.-smoothstep(.583,.71,coatPos.y));
    float wings=max(fold,smoothstep(.07,.28,max(diffuseColor.g,diffuseColor.b)-.33*diffuseColor.r)*(1.-smoothstep(.513,.741,coatPos.y)));
    coatInk=mix(mix(plume1,plume0,crown),plume2,wings);
    coatInk=mix(coatInk,plume3,tail);
    float feet=(1.-smoothstep(.099,.226,coatPos.y))*(1.-smoothstep(.083,.244,coatPos.z));
    float redBase=smoothstep(.014,.064,diffuseColor.r-max(diffuseColor.g*2.46,diffuseColor.b*2.14));
    float beak=smoothstep(.201,.268,-coatPos.z)*(1.-smoothstep(.902,.963,coatPos.y))*smoothstep(.621,.764,coatPos.y)*(1.-redBase);
    coatMask=(1.-feet)*(1.-beak);
   `:`coatInk=plume${key==='head'?0:key==='wing'?2:key==='tail'?3:1};`
  m.onBeforeCompile=shader=>{
   hook.call(m,shader)
   for(let i=0;i<5;i++)shader.uniforms['plume'+i]=uni[i]
   shader.uniforms.figure=figure
   shader.vertexShader='varying vec3 coatPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n coatPos=position/'+(key==='wing'&&o.isSkinnedMesh?'0.65':key==='pipe'?'0.32':denom)+';\n')
   shader.fragmentShader=fragmentHeader+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec4 coatInk;float coatMask=1.;\n'+split+coating)
  }
  m.customProgramCacheKey=()=>keyBase+'-livery-'+b+'-'+key+'-'+o.isSkinnedMesh
  m.needsUpdate=true
 }
 const all=(obj,part)=>obj?.traverse(o=>{if(o.isMesh&&!o.material.userData.shared)bind(o,part)})
 if(b===0){
  bind(actor.model,'scarlet');bind(actor.fringe,'silk');bind(actor.steer,'tail')
 }else if(b===5){
  actor.body.traverse(o=>{if(o.material?.map&&o.material?.bumpMap&&!o.material.transparent)bind(o,'pipe')})
 }else{
  actor.g.children.forEach(q=>{if(q.isSkinnedMesh)bind(q,'plumes')})
  actor.folded.forEach(q=>all(q,'wing'))
  all(actor.tail,'tail')
  actor.legs.forEach(leg=>all(leg.userData.thigh,'body'))
  all(actor.crest,'head')
 }
 for(let wing of actor.wings)all(wing.pivot||wing,'wing')
}
export function paintBird(actor,data){
 if(!actor)return
 const style=data||{}
 const dye=style.d||[]
 const key=dye.join()+'/'+(style.p||0)
 if(actor.paintKey!==key){
  actor.paintKey=key
  if(!actor.inks&&dye.some(Boolean))tint(actor)
  if(actor.inks){
   for(let i=0;i<5;i++){
    const c=new T.Color(dye[i]?'#'+dye[i]:0xffffff)
    actor.inks[i].value.set(c.r,c.g,c.b,dye[i]?1:0)
   }
   actor.figure.value=style.p||0
  }
 }
 specs(actor,style.g||0)
}
