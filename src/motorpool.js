import * as T from 'three'
import {V,C,PI,TAU,mix,mesh,grid,stitch,box,mat,flat,ao,pack,label,rod,pipe,ring,group,plane,oval,cyl,tex,rng,canvasTex,textured,imageTex} from './geo'
import {paints} from './routeMath'
import {skate} from './nevaPlan'
import {wheelRise} from './nevaSkateRules'
import {passenger} from './avenue'
import {redTram} from './nevaTram'
import {loadCharacter} from './worldActors'

const rubber=0x101417,skirt=0x1d252c,plate=0xcbd0d1,brass=0xc49847
const lacquer=color=>mat(color,.286,.339)
const chrome=()=>mat(0xc9cbcc,.243,.76)
const panes=()=>mat(0x192d36,.172,.419)
const lamp=(color,strength=.48)=>mat(color,.236,.113,{emissive:color,emissiveIntensity:strength})
const wrap=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
function contact(g,w,l){
 ao(g,0,.006,0,1.85*w,1.42*l,.643)
 ao(g,0,.003,0,1.35*w,l*1.232,.719)
}
function panel(g,x,y,z,w,h,angle,text,opt={}){
 const {bg='#172128',fg='#fff8c8',digital=false}=opt
 let t=tex('sign:'+text+bg,()=>canvasTex(768,Math.max(72,Math.round(768*h/w)),(c,W,H)=>{
  c.fillStyle=bg;c.fillRect(0,0,W,H)
  c.font='900 '+Math.min(H*.81,W/Math.max(2,text.length*.547))+'px Arial';c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=fg;c.fillText(text,W/2,H*.554,W*.927)
  if(digital){
   c.fillStyle='#14232b98'
   for(let i=0;i<W;i+=4)c.fillRect(i,0,1,H)
   for(let i=0;i<H;i+=4)c.fillRect(0,i,W,1)
  }else{
   c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(7,6,W-14,H-12)
  }
 }))
 let m=digital?flat(0xffffff,{map:t}):mat(0xffffff,.543,.1,{map:t})
 let l=plane(g,x,y,z,w,h,m);l.rotation.y=angle;l.castShadow=false
 return l
}
function streetLighting(){
 // A tiny equirectangular light probe baked on a street in this city.
 // Surface highlights respond to camera motion in the standard PBR pass.
 const env=imageTex('props/party-neva.webp')
 env.mapping=T.EquirectangularReflectionMapping
 env.wrapT=T.ClampToEdgeWrapping;env.anisotropy=1
 return env
}

// The cleaned, quantized meshes supply a baked ambient factor, a tint mask
// and local material properties. Paint stays adjustable per car while trim,
// alloy, tyres and lamps still share one opaque pass.
function finish(paint,wheels=false,cabin=false){
 const m=mat(0xffffff,.39,.216,{vertexColors:true,side:T.DoubleSide,envMap:streetLighting(),envMapIntensity:1.27})
 m.onBeforeCompile=program=>{
  if(!wheels)guardShadow(program)
  program.uniforms.vehicleTint={value:C(paint)}
  program.vertexShader='attribute vec4 _motor; varying vec4 finish; varying vec3 chassis;\n'+program.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   finish=_motor;
   chassis=position*6.;
  `)
  program.fragmentShader='uniform vec3 vehicleTint; varying vec4 finish; varying vec3 chassis;\n'+program.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb *= diffuseColor.rgb;
    diffuseColor.rgb *= mix(vec3(1.),vehicleTint,finish.r);
   `)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=max(.049,finish.b);
   `)
   .replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    metalnessFactor=finish.g;
   `)
   .replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*finish.a;
   `)
  if(cabin){
   // A single colour in the compact mesh marks the blue moquette. Anchor
   // both the pattern and its thread grain in the bus body, then fade them
   // separately as they become smaller than a screen pixel.
   program.vertexShader='varying float seatEdge;\n'+program.vertexShader.replace('chassis=position*6.;','chassis=position*6.; seatEdge=abs(normal.x);')
   program.fragmentShader='varying float seatEdge;\n'+program.fragmentShader.replace('#include <normal_fragment_begin>',`
    vec2 woven=vec2(chassis.x-.123*chassis.z,chassis.y+chassis.z)*vec2(18.,21.);
    float scale=length(fwidth(woven));
    float stitch=(1.-smoothstep(.15,1.,scale))*(1.-smoothstep(.11,.67,seatEdge));
    float thread=1.-smoothstep(.014,.108,scale);
    vec2 clothTile=fract(woven)-.5;
    float tile=abs(clothTile.x+.38*clothTile.y);
    if(diffuseColor.b>diffuseColor.r+.042){
     float fleck=1.-smoothstep(.056,.148,tile);
     float tag=step(abs(clothTile.y),.293);
     float seed=fract(dot(floor(woven),vec2(.2381,.3819)));
     vec3 cloth=mix(vec3(.09,.21,.29),vec3(.319,.372,.348),step(.886,seed));
     diffuseColor.rgb=mix(diffuseColor.rgb,cloth,.78*stitch*fleck*tag);
     diffuseColor.rgb*=.929+.136*seed*stitch+.112*thread*sin(86.*woven.x)*cos(72.*woven.y);
    }else if(finish.g<.009&&finish.b>.687&&finish.b<.713){
     vec2 speck=chassis.xz*172.;
     float grain=fract(dot(floor(speck),vec2(.4179,.2837)));
     diffuseColor.rgb*=1.+thread*(.43*grain-.17);
     // Inner shadow near the riser and wall. Soften the seat contacts
     // across the central aisle with one local-space analytic mask.
     float ledge=smoothstep(.099,.913,abs(chassis.x));
     float service=smoothstep(-2.726,-2.281,chassis.z)*(1.-smoothstep(4.13,4.55,chassis.z));
     diffuseColor.rgb*=1.-.32*ledge*service;
    }
    #include <normal_fragment_begin>
   `)
  }
  if(wheels){
   program.fragmentShader=program.fragmentShader.replace('#include <normal_fragment_begin>',`
    vec2 hub=chassis.yz;
    float radial=length(hub);
    float footprint=length(fwidth(hub));
    float edge=max(.00028,.537*footprint);
    float phase=atan(hub.y,hub.x+.0000001);
    if(finish.b>.63&&finish.g<.11){
     float lane=chassis.x;
     float tread=1.-smoothstep(.009,.029,footprint);
     float shallow=smoothstep(.37,.71,cos(lane*166.));
     float shoulder=cos(phase*72.+abs(lane)*104.);
     float groove=smoothstep(.28,.47,shoulder);
     float ridges=1.-smoothstep(.002,.004,abs(mod(radial+.008,.019)-.0095));
     float side=smoothstep(.082,.103,abs(lane))*(1.-smoothstep(.294,.316,radial));
     diffuseColor.rgb *= 1.047+tread*mix(.213-.35*groove-.19*shallow,.257*ridges-.093*groove,side);
     roughnessFactor+=tread*mix(.07*groove,-.098*ridges,side);
    }else if(finish.g>.93&&finish.b>.331&&finish.b<.38&&radial<.06){
     // Recessed centre nut & five fasteners, stabilised at a distance.
     float a=mod(phase+.628318,1.256637)-.628318;
     vec2 nut=radial*vec2(cos(a),sin(a))-vec2(.036,0.);
     float radius=length(nut);
     float rim=abs(radial-.0221);
     float ring=1.-smoothstep(.0015-edge,.0016+edge,rim);
     float well=1.-smoothstep(.0095-edge,.0096+edge,radius);
     float cap=1.-smoothstep(.0066-edge,.0067+edge,radius);
     float shade=smoothstep(-.004,.004,nut.y);
     float fade=1.-smoothstep(.015,.047,footprint);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.023,.034),fade*(1.-smoothstep(.019,.021,radial)));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023),fade*well);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.64,.66),fade*(ring+cap*(.34+.66*shade)));
     metalnessFactor*=1.-fade*.357*(ring+cap);
     roughnessFactor+=fade*(.275*well-.387*cap);
    }
    #include <normal_fragment_begin>
   `)
  }
 }
 m.customProgramCacheKey=()=>wheels?'volya-tyre-2':cabin?'volya-cabin-moquette':'volya-finish-1'
 return m
}
function glazing(bus){
 const pane=mat(bus?0x4c6572:0x445866,.086,.391,{transparent:true,opacity:bus?.418:.506,depthWrite:false,side:T.DoubleSide,envMap:streetLighting(),envMapIntensity:1.872})
 pane.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec4 _motor;varying float seal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nseal=_motor.x;')
  shader.fragmentShader='varying float seal;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float rim=1.-abs(dot(normalize(vViewPosition),normal));
   diffuseColor.a=mix(opacity,.984,max(seal,rim*rim));
   outgoingLight=mix(outgoingLight,vec3(.009,.011,.013),seal*.935);
   #include <opaque_fragment>
  `)
  if(bus){
   shader.vertexShader='varying vec3 panePoint;\n'+shader.vertexShader.replace('seal=_motor.x;','seal=_motor.x; panePoint=position*6.;')
   shader.fragmentShader='varying vec3 panePoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float fade=1.-smoothstep(.153,.957,length(fwidth(panePoint.xy))*118.);
    if(panePoint.z< -4.94){
     float brow=smoothstep(2.264,2.863,panePoint.y);
     float vignette=max(smoothstep(.934,1.139,abs(panePoint.x)),smoothstep(2.659,2.829,panePoint.y));
     float dist=length(fract(panePoint.xy*118.)-.5);
     float dots=mix(.24,1.-smoothstep(.16,.41,dist),fade);
     float mark=max(.23*brow,vignette*(.24+.25*dots));
     diffuseColor.a=mix(diffuseColor.a,.955,mark);
     outgoingLight=mix(outgoingLight,vec3(.006,.014,.019),mark);
    }
    #include <opaque_fragment>
   `)
  }else{
   shader.vertexShader='varying vec3 panePoint;\n'+shader.vertexShader.replace('seal=_motor.x;','seal=_motor.x; panePoint=position*6.;')
   shader.fragmentShader='varying vec3 panePoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 pane=vec2(panePoint.x,panePoint.y-.041*pow(abs(panePoint.x),2.));
    float pixels=length(fwidth(pane))*24.;
    if(panePoint.z>.99&&abs(pane.x)<.65&&pane.y>1.006){
     float pitch=abs(fract(pane.y*24.)-.5);
     float width=.017+.52*pixels;
     float wire=1.-smoothstep(.009,width,pitch);
     float film=.049+.26*wire*(1.-smoothstep(.018,.336,pixels));
     outgoingLight=mix(outgoingLight,vec3(.193,.094,.044),film);
     diffuseColor.a=mix(diffuseColor.a,.972,film);
    }
    #include <opaque_fragment>
   `)
  }
 }
 pane.customProgramCacheKey=()=>bus?'volya-bus-glass':'volya-cabin-fine-wire'
 pane.forceSinglePass=true
 return pane
}

// Close to a light metal roof the city-wide shadow texels are visible.
// Push the shadow query slightly along the surface normal, leaving the
// surface itself and the parrot's landing height untouched.
function guardShadow(shader){
 const chunk=T.ShaderChunk.shadowmap_vertex
 shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',chunk.replace(
  'shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias',
  'shadowWorldNormal * (directionalLightShadows[ i ].shadowNormalBias + 0.037)'
 ))
}

function coachRoof(body){
 const roof=tex('0717 • aluminium',()=>canvasTex(512,2048,(c,W,H)=>{
  const random=rng(124772)
  c.fillStyle='#c4cbcc';c.fillRect(0,0,W,H)
  for(let i=0;i<95;i++){
   const x=W*random(),y=H*random(),size=33+190*random()
   const gradient=c.createRadialGradient(x,y,0,x,y,size)
   gradient.addColorStop(0,i%3?'#87766519':'#f9f3db51');gradient.addColorStop(1,'#d0deef00')
   c.fillStyle=gradient;c.fillRect(x-size,y-size,size*2,size*2)
  }
  for(let i=0;i<5255;i++){
   c.fillStyle=random()<.43?'#232a3011':'#edf7fc29'
   c.fillRect(W*random(),H*random(),random()*1.8,2+random()**3*137)
  }
  for(let x of [18,55,456,493]){
   c.fillStyle='#75808095';c.fillRect(x-2,0,4,H)
   c.fillStyle='#fafdf858';c.fillRect(x+1,0,2,H)
   for(let j=12;j<H-5;j+=79){
    c.fillStyle='#4853548c';c.beginPath();c.arc(x-2,j+2,2.9,0,TAU);c.fill()
    c.fillStyle='#cbd1cc';c.beginPath();c.arc(x-2,j+1,1.93,0,TAU);c.fill()
   }
  }
  for(let y of [47,238,660,867,1192,1381,1810,1993]){
   c.fillStyle='#343a4047';c.fillRect(26,y,W-52,3)
   c.fillStyle='#ffffffaa';c.fillRect(26,y+3,W-52,1)
  }
  for(let y of [323,1642]){
   c.shadowColor='#131f29bf';c.shadowBlur=22
   c.fillStyle='#707978';c.fillRect(124,y-158,264,340)
   c.shadowBlur=0
  }
  for(let [x,y,sign]of [[91,511,1],[422,1504,-1]]){
   c.save();c.translate(x,y);c.rotate(-sign*PI/2)
   c.fillStyle='#48535cbe';c.textAlign='left';c.font='900 34px Arial';c.fillText('0717',0,10)
   c.fillStyle='#3440499e';c.font='700 10px Arial';c.fillText('НЕВА   •   САНКТ-ПЕТЕРБУРГ',.5,24)
   c.restore()
  }
  // Flush service hatch in the middle with a recessed gasket.
  c.strokeStyle='#5b686974';c.lineWidth=4;c.beginPath();c.roundRect(148,945,216,162,13);c.stroke()
  c.strokeStyle='#fcfdeb89';c.lineWidth=2;c.beginPath();c.roundRect(151,948,210,156,10);c.stroke()
  for(let x of [168,341])for(let y of [964,1084]){
   c.fillStyle='#687576';c.fillRect(x-5,y-3,10,7)
   c.fillStyle='#d5dddc';c.fillRect(x-4,y-2,9,3)
  }
  for(let i=0;i<35957;i++){
   c.fillStyle=random()<.66?'#23252221':'#ffffff3d'
   c.fillRect(W*random(),H*random(),.6+random()*1.33,.9+random()*2.1)
  }
 }))
 const deck=mat(0xffffff,.638,.162,{map:roof,bumpMap:roof,bumpScale:.00145})
 deck.onBeforeCompile=guardShadow;deck.customProgramCacheKey=()=> '0717-roof'
 const surface=grid(44,12,(u,v)=>{
  const x=2*u-1,z=2*v-1
  return [x*1.176,3.289-.047*x**38-.0027*z**30,z*5.01]
 },true)
 mesh(body,surface,deck)
 const silver=mat(0xbac1c0,.467,.229),lip=mat(0x899395,.467,.229)
 const meshwork=mat(0x536065,.467,.229),dark=mat(0x222b2d,.467,.229)
 for(let z of [-3.044,3.361]){
  box(body,0,3.285,z,1.254,.012,1.726,lip,.005,1)
  box(body,0,3.289,z,1.217,.008,1.694,silver,.003,1)
  for(let sign of [-1,1]){
   const x=.288*sign
   box(body,x,3.294,z-.396,.507,.003,.711,meshwork)
   for(let i=0;i<13;i++)box(body,x,3.296,z-.72+.054*i,.498,.004,.036,lip)
   const hub=z+.387
   cyl(body,x,3.294,hub,.251,.002,dark,26)
   for(let i=0;i<9;i++)box(body,x,3.296,hub,.451,.002,.016,meshwork).rotation.y=PI*i/9
   for(let radius of [.081,.131,.19,.238])ring(body,x,3.297,hub,radius,.0048,lip,30).rotation.x=PI*.5
   for(let i=0;i<5;i++)box(body,x,3.298,hub,.48,.003,.008,silver).rotation.y=PI*i/5
   cyl(body,x,3.299,hub,.044,.004,lip,15)
   for(let j=-2;j<=2;j++)cyl(body,.589*sign,3.293,z+.393*j,.009,.004,meshwork,7)
  }
 }
}


function licence(parent,z,y,number,region,tilt=0){
 const side=Math.sign(z)
 const key='volya plate '+number+' '+region
 const face=tex(key,()=>canvasTex(512,110,(c,W,H)=>{
  c.fillStyle='#14191c';c.fillRect(0,0,W,H)
  c.fillStyle='#e7e6da';c.beginPath();c.roundRect(3,3,W-6,H-6,10);c.fill()
  c.fillStyle='#16191c';c.fillRect(388,3,4,H-6)
  c.fillRect(13,13,365,1)
  const code=number.split(' ')
  c.textBaseline='middle';c.textAlign='center'
  c.font='700 78px Arial';c.fillText(code[0],46,61,53)
  c.font='700 95px Arial';c.fillText(code[1],166,58,178)
  c.font='700 78px Arial';c.fillText(code[2],320,61,116)
  c.font='700 68px Arial';c.fillText(region,450,39,91)
  c.font='700 23px Arial';c.fillText('RUS',422,86,46)
  for(let i=0;i<3;i++){
   c.fillStyle=['#fff','#45618b','#a3302c'][i];c.fillRect(448,74+7*i,42,7)
  }
  for(let x of [12,499]){
   c.beginPath();c.arc(x,55,4.8,0,TAU);c.fillStyle='#484c4f';c.fill()
   c.fillStyle='#7e8383';c.fillRect(x-3,54,6,2)
  }
 }))
 const frame=group(parent,0,y,z);frame.rotation.x=tilt
 box(frame,0,0,0,.555,.138,.026,0x151a1d,.008,1)
 const plate=plane(frame,0,0,.014*side,.523,.113,mat(0xf4f7fb,.51,.071,{map:face}))
 plate.rotation.y=side<0?PI:0;plate.castShadow=false
}

// A shared sheet for the operator's mark, fleet numbers, door and ticket
// instructions. Transparent margins around each item allow a soft mip falloff.
function transfers(g){
 const ranges={
  name:[0,0,752,124],run:[761,0,259,123],
  clear:[0,138,240,128],ramp:[255,138,128,128],bus:[402,138,128,128],
  emergency:[551,167,461,65],fare:[0,292,161,192],map:[175,288,838,219],
  flags:[0,518,388,125],exit:[398,518,378,125],service:[0,664,682,96],
  speed:[864,560,143,143],logo:[697,665,152,122],
  panel:[0,808,428,198],cab:[442,811,354,181],dispatch:[805,811,201,173]
 }
 const ink='#e8f5f5',blue='#0b5d80',sea='#1486aa',red='#b03828',amber='#f4b93f'
 const map=tex('transit • 17',()=>canvasTex(1024,1024,c=>{
  const print=(word,x,y,h,w,fill=ink)=>{
   c.fillStyle=fill;c.font='900 '+h+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(word,x,y,w)
  }
  const rect=(x,y,w,h,r,color)=>{
   c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
  }
  const line=(p,w=6,color=ink)=>{
   c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.lineCap='round'
   c.beginPath();for(let [x,y] of p)c.lineTo(x,y);c.stroke()
  }
  const circle=(x,y,r,color=ink)=>{
   c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
  }
  for(let [label,[x,y,w,h]]of Object.entries(ranges)){
   c.save();c.translate(x,y)
   if(label==='name'||label==='logo'){
    circle(94,31,16,amber)
    line([[12,41],[59,65],[79,53],[90,53]],11)
    line([[36,73],[69,89],[109,69],[136,71]],7)
    line([[72,109],[112,91],[133,92]],5)
    if(label==='name'){
     print('Н Е В А',311,57,97,282)
     rect(478,16,4,91,0,ink)
     print('ГОРОДСКОЙ',614,44,33,208)
     print('ТРАНСПОРТ',614,86,34,210)
    }
   }else if(label==='run'){
    print('0717',129,63,96,235)
   }else if(label==='clear'){
    rect(3,4,w-6,h-8,19,blue)
    print('ВХОД',120,67,70,177)
   }else if(label==='ramp'){
    rect(4,4,120,120,20,blue);circle(57,23,12)
    c.strokeStyle=ink;c.lineWidth=7;c.beginPath();c.arc(51,79,27,.38,4.4);c.stroke()
    line([[56,40],[60,73],[88,73],[99,95],[108,93]],8)
    line([[59,56],[80,56]],7)
   }else if(label==='bus'){
    rect(4,4,120,120,20,blue)
    line([[22,41],[33,41],[44,87],[94,87],[103,56],[38,56]],7)
    circle(49,101,9);circle(86,101,9)
    c.fillStyle=ink;c.beginPath();c.arc(103,47,28,PI,PI*1.5);c.lineTo(103,47);c.fill()
   }else if(label==='emergency'){
    rect(5,5,w-10,h-10,6,red)
    print('АВАРИЙНЫЙ ВЫХОД',w/2,34,35,w-36)
   }else if(label==='fare'){
    rect(2,2,w-4,h-4,14,'#142c3a')
    print('17',80,37,54,114,amber)
    for(let r of [17,31,45]){
     c.beginPath();c.arc(63,98,r,-.73,.73);c.lineWidth=5;c.strokeStyle=ink;c.stroke()
    }
    rect(42,76,21,44,6,ink)
    print('КАРТА',80,157,29,119)
   }else if(label==='map'){
    rect(5,5,w-10,h-10,11,ink)
    rect(13,12,90,194,14,blue)
    print('17',58,106,66,76)
    print('МАРШРУТ АВТОБУСА',459,51,30,435,blue)
    line([[173,109],[717,109]],13,sea)
    let names=['Почтамт','Обсерватория','Рыбный рынок','Стадион']
    names.forEach((n,i)=>{
     const x=177+i*181
     circle(x,109,16,blue);circle(x,109,7,amber)
     print(n,x,163,24,161,blue)
    })
   }else if(label==='flags'||label==='exit'){
    rect(2,4,w-4,h-8,16,blue)
    const enter=label==='flags'
    circle(66,62,45,ink)
    const d=enter?-1:1
    line([[66,64-d*28],[66,64+d*24]],9,blue)
    line([[44,67],[66,64+d*23],[88,67]],9,blue)
    print(enter?'ВХОД':'ВЫХОД',238,67,61,212)
   }else if(label==='service'){
    print('ДЕРЖИТЕСЬ ЗА ПОРУЧНИ',w/2,h/2,41,w-33,blue)
   }else if(label==='panel'){
    rect(0,0,w,h,12,'#182329')
    for(let side of [-1,1]){
     const x=214+side*122,y=99
     circle(x,y,82,'#506168')
     circle(x,y,78,'#091318')
     c.save();c.translate(x,y)
     for(let j=0;j<=32;j++){
      const a=PI*(.743+1.51*j/32),r=j%4?65:58
      line([[r*Math.cos(a),r*Math.sin(a)],[72*Math.cos(a),72*Math.sin(a)]],j%4?1.7:3.1,j>25?red:ink)
      if(!(j%4))print(String(j/4*(side<0?10:1)),47*Math.cos(a),47*Math.sin(a),12,24)
     }
     print(side<0?'км/ч':'× 1000',0,34,12,58)
     line([[0,0],[side<0?-41:48,-37]],5,'#e45936')
     circle(0,0,7,'#bebdb9')
     c.restore()
    }
    rect(179,84,70,48,5,'#233b3e')
    print('0717',214,107,24,55)
    for(let x of [184,245])line([[x-9,55],[x,47],[x+9,55]],4,'#8dce82')
    for(let x of [179,202,225,248])circle(x,157,6,amber)
   }else if(label==='cab'){
    rect(0,0,w,h,9,ink)
    rect(9,10,w-18,43,5,blue)
    print('АВТОБУС № 17',w/2,33,27,w-45)
    print('ВОДИТЕЛЯ',w/2,86,38,w-44,'#182428')
    print('НЕ ОТВЛЕКАТЬ',w/2,135,38,w-44,'#182428')
   }else if(label==='dispatch'){
    rect(0,0,w,h,7,'#1e3439')
    print('МАРШРУТ',w/2,31,25,w-23,'#afbcc4')
    print('17',w/2,87,72,w-56,amber)
    rect(9,h-43,w-18,29,3,'#215e55')
    print('НА ЛИНИИ',w/2,h-27,18,w-34,'#cdffe7')
   }else if(label==='speed'){
    circle(w/2,h/2,69,ink);circle(w/2,h/2,65,red);circle(w/2,h/2,52,ink)
    print('60',w/2,h/2+1,66,w*.754,'#192029')
   }
   c.restore()
  }
 }))
 const film=mat(0xffffff,.496,.067,{map,alphaTest:.406,side:T.DoubleSide})
 return (key,x,y,z,s,angle=0)=>{
  const [px,py,w,h]=ranges[key],part=new T.PlaneGeometry(s,s*h/w)
  const uv=part.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,(px+w*uv.getX(i))/1024,1-(py+h*(1-uv.getY(i)))/1024)
  const p=mesh(g,part,film,x,y,z)
  p.rotation.y=angle;p.castShadow=false
  return p
 }
}

function coachCab(g,decal,brass,steel,navy,dark,silver,rubber){
 // Instrument binnacle, vents and route tablet on the bulkhead.
 const grey=mat(0x69747b,.571,.226),blue=mat(0x153247,.571,.226)
 const red=mat(0xb73727,.571,.226),coal=mat(0x161b1d,.571,.226)
 box(g,-.728,1.131,-4.693,.512,.208,.296,dark,.049,2)
 box(g,-.728,1.198,-4.712,.49,.118,.245,blue,.033,1)
 box(g,-.728,1.135,-4.547,.397,.173,.034,steel,.011,1)
 decal('panel',-.728,1.132,-4.528,.371)
 for(let x of [-.973,-.487]){
  box(g,x,1.104,-4.612,.052,.072,.153,coal,.008,1)
  for(let j=0;j<5;j++)box(g,x,1.106+j*.009,-4.534,.047,.003,.009,grey)
 }
 for(let x of [-.976,-.764,-.57,-.354,-.172]){
  box(g,x,1.049,-4.839,.169,.018,.071,coal,.005,1).rotation.x=.214
  for(let j=0;j<4;j++)box(g,x,1.056+j*.003,-4.856+j*.014,.162,.006,.006,steel).rotation.x=.141
 }
 const d=-.223
 rod(g,[d,1.054,-4.661],[d,1.217,-4.661],.023,dark,9)
 cyl(g,d,1.076,-4.661,.047,.023,rubber,16)
 const mount=group(g,d,1.244,-4.66)
 mount.rotation.y=-.42;mount.rotation.x=-.13
 box(mount,0,0,0,.208,.188,.038,coal,.015,2)
 let consoleFace=decal('dispatch',d,1.244,-4.66,.186)
 mount.add(consoleFace);consoleFace.position.set(0,0,.02)
 for(let i=0;i<2;i++){
  const bottom=1.026+i*.029
  box(g,-.264,bottom,-4.501,.289,.031,.099,coal)
  for(let j=0;j<8;j++){
   box(g,-.384+.034*j,bottom+.001,-4.448,.028,.021,.012,j===5&&i?red:i===0&&j<3?brass:steel,.003,1)
  }
 }
 // The driver can see along the aisle between the steel posts.
 for(let z of [-3.506,-4.088]){
  rod(g,[-.207,.352,z],[-.207,2.839,z],.019,steel,9)
  for(let y of [.863,1.803,2.477])cyl(g,-.207,y,z,.025,.047,dark,10)
 }
 box(g,-.231,.926,-3.798,.04,1.204,.582,steel,.012,1)
 box(g,-.201,.918,-3.798,.024,1.141,.511,grey,.008,1)
 box(g,-.18,1.299,-3.798,.017,.217,.395,coal,.014,1)
 decal('cab',-.169,1.299,-3.798,.369,PI/2)
 box(g,-.18,.67,-3.798,.011,.258,.393,dark,.009,1)
 for(let j=0;j<11;j++)box(g,-.171,.561+j*.021,-3.798,.012,.009,.369,grey).rotation.z=.427
 for(let z of [-3.58,-4.016]){
  box(g,-.173,1.041,z,.019,.076,.045,rubber,.004,1)
  cyl(g,-.16,1.041,z,.009,.011,silver,7).rotation.z=PI*.5
 }
 for(let h of [1.769,2.513])rod(g,[-.21,h,-3.5],[-.21,h,-4.092],.017,steel,8)
 pipe(g,[[-.199,.923,-4.088],[-.129,.94,-4.088],[-.104,1.071,-4.088],[-.104,1.436,-4.088],[-.129,1.548,-4.088],[-.197,1.563,-4.088]],.015,brass,15,7)
 // The two stop-request buttons closest to the centre doors are opposite
 // the priority seats. All four are fixed directly to an existing stanchion.
 for(let [x,y,z]of [[.23,1.498,.277],[-.23,1.454,-.364],[-.23,1.514,-1.653],[-.23,1.837,1.572]]){
  const s=Math.sign(x)
  box(g,x,y,z,.072,.127,.067,brass,.013,1)
  for(let h of [-.077,.077])cyl(g,x,y+h,z,.028,.034,steel,12)
  cyl(g,x-s*.037,y,z,.024,.009,coal,16).rotation.z=PI*.5
  cyl(g,x-s*.044,y,z,.019,.014,red,16).rotation.z=PI*.5
 }
 for(let [s,zs] of [[1,[-3.678,-1.01,.277,3.133,4.148]],[-1,[-3.035,-1.654,-.36,1.57,2.675]]]){
  for(let z of zs){
   cyl(g,.23*s,2.41,z,.031,.076,steel,10)
   rod(g,[.23*s,2.41,z],[.442*s,2.41,z],.015,brass,7)
   cyl(g,.442*s,2.41,z,.023,.063,dark,9).rotation.x=PI*.5
  }
 }
 for(let [s,zs]of [[1,[-1.801,-1.11,.732,1.423]],[-1,[-1.893,-1.202,-.511,.18,.87,1.561]]]){
  for(let z of zs){
   for(let x of [.333,.531])cyl(g,x*s,1.371,z+.042,.02,.047,steel,7)
   pipe(g,[[.333*s,1.359,z+.04],[.333*s,1.423,z+.039],[.376*s,1.451,z+.038],[.494*s,1.451,z+.038],[.529*s,1.428,z+.04],[.53*s,1.357,z+.042]],.013,brass,12,7)
   box(g,s*.658,.615,z-.14,.041,.24,.029,steel)
  }
 }
}

function coachLights(parent,brake,indicators){
 const g=group(parent)
 const satin=color=>mat(color,.458,.264)
 const black=satin(0x0d1419),graphite=satin(0x19232e),gunmetal=satin(0x36434a)
 const mirror=mat(0xd7e0e2,.238,.618,{envMap:streetLighting(),envMapIntensity:1.633})
 const pearl=lamp(0xffefd2,.516)
 const white=mat(0xb6c7d4,.196,.311)
 const ruby=satin(0x750915),red=satin(0x9f1218)
 const clear=satin(0xbdc6bf),bronze=satin(0x975320)
 const align=(x,y,z,r,h,m,n=16)=>{
  const lens=cyl(g,x,y,z,r,h,m,n)
  lens.rotation.x=PI/2
  return lens
 }
 // A fine grille below the number plate fits the existing bumper radius.
 box(g,0,.415,-5.051,1.351,.148,.047,graphite,.019,1)
 box(g,0,.415,-5.067,1.316,.121,.02,black,.009,1)
 for(let j=0;j<5;j++){
  box(g,0,.369+.023*j,-5.082,1.286,.008,.015,gunmetal).rotation.x=-.29
 }
 for(let j=-4;j<=4;j++)box(g,.146*j,.417,-5.08,.009,.109,.012,graphite)
 for(let side of [-1,1]){
  // Side repeater mounted in the small amber aperture beside each lamp.
  const amber=indicators[side]
  box(g,side*.638,.672,-5.046,.125,.178,.023,graphite,.009,1)
  box(g,side*.638,.672,-5.062,.099,.157,.014,bronze,.006,1)
  for(let j=-3;j<=3;j++)box(g,side*.638,.672+j*.02,-5.07,.086,.013,.006,amber)
  const x=side*.909
  box(g,x,.723,-5.035,.468,.241,.054,graphite,.026,2)
  box(g,x,.723,-5.051,.446,.222,.034,black,.017,1)
  box(g,x,.826,-5.065,.414,.017,.021,gunmetal,.005,1)
  box(g,x,.626,-5.068,.359,.008,.019,pearl,.004,1)
  for(let [cx,r] of [[.802,.076],[.978,.062]]){
   const x=cx*side,y=.724
   align(x,y,-5.069,r+.009,.012,gunmetal,35)
   align(x,y,-5.077,r,.011,mirror,36)
   align(x,y,-5.084,r-.008,.009,black,34)
   align(x,y,-5.09,r*.737,.013,white,31)
   oval(g,x,y,-5.097,r*.635,r*.637,.016,pearl,24)
   ring(g,x,y,-5.095,r*.752,.0036,mirror,33)
  }
  box(g,1.089*side,.719,-5.07,.041,.147,.021,bronze,.009,1)
  for(let i=0;i<5;i++)box(g,1.09*side,.669+i*.024,-5.083,.034,.014,.006,amber)
  for(let x of [.704,1.108])align(side*x,.815,-5.073,.005,.007,mirror,7)
  box(g,.922*side,.412,-5.046,.276,.132,.047,graphite,.019,1)
  box(g,.922*side,.412,-5.072,.247,.096,.013,black,.006,1)
  align(.96*side,.412,-5.081,.043,.014,mirror)
  align(.96*side,.412,-5.089,.037,.016,white)
  for(let i=-1;i<=1;i++)box(g,.86*side,.412+.021*i,-5.081,.09,.007,.01,gunmetal)
 }
 // The rear lamp wraps around the curved body. Brake bands, reflectors and
 // the indicator follow the same sampled profile instead of protruding.
 const contour=[5.035,5.032,5.029,5.023,5.014,5.005,4.992,4.977,4.956,4.922]
 const band=(s,y,h,w,z,m)=>{
  const geo=grid(13,2,(u,v)=>{
   const ix=(.5+(u-.5)*w)*8.999,base=Math.floor(ix)
   const x=1.03+.02*ix,py=y+h*(v-.5)
   const depth=mix(contour[base],contour[base+1],ix-base)
   return [s*x,py,depth+.009*(1.29-py)+z]
  },s<0)
  mesh(g,geo,m)
 }
 for(let s of [-1,1]){
  const amber=indicators[s]
  band(s,1.095,.935,1,.007,graphite)
  band(s,1.096,.91,.89,.01,ruby)
  band(s,1.421,.128,.956,.013,bronze)
  for(let j=0;j<4;j++)band(s,1.379+.027*j,.017,.89,.015,amber)
  band(s,.764,.097,.902,.013,clear)
  for(let j=0;j<4;j++)band(s,.734+.02*j,.006,.899,.016,white)
  for(let y of [.916,1.234]){
   band(s,y,.149,.977,.013,red)
   for(let j=-2;j<=2;j++)band(s,y+j*.026,.015,.879,.016,brake)
  }
  for(let y of [.691,.827,1.063,1.335,1.498])band(s,y,.016,.986,.013,black)
  box(g,s*.9,.435,5.045,.247,.069,.04,graphite,.012,1)
  box(g,s*.9,.435,5.068,.194,.038,.016,red,.004,1)
 }
 box(g,0,2.726,5.043,.684,.078,.02,black,.009,1)
 box(g,0,2.726,5.056,.638,.055,.015,ruby,.004,1)
 for(let j=-7;j<=7;j++)box(g,j*.039,2.726,5.066,.026,.029,.007,brake)
 pack(g)
 return g
}

function coachFittings(parent){
 const g=group(parent),decal=transfers(g)
 const brass=mat(0xd8a934,.571,.226),steel=mat(0x475057,.571,.226),navy=mat(0x153746,.571,.226)
 const amber=mat(0xed9821,.571,.226),dark=mat(0x232a30,.571,.226),silver=mat(0xb6bfbc,.571,.226)
 const rubber=mat(0x111a21,.571,.226),porcelain=mat(0xced5cd,.571,.226)
 const lampGlass=lamp(0xffeccc,.382)
 // Fixed and moving parts of the doors keep separate transforms.
 for(let [z,width,floor] of [[-4.358,.876,.282],[-.362,1.14,.289],[3.621,.849,.647]]){
  const h=floor+.036
  box(g,1.075,floor,z,.332,.052,width,dark)
  box(g,1.226,h,z,.048,.014,width,amber)
  box(g,1.171,h,z,.013,.007,width,silver)
  for(let s of [-1,1]){
   const gap=z+s*width*.5
   box(g,1.159,1.662,gap,.063,2.486,.022,navy)
   rod(g,[1.063,h+.383,gap],[1.063,2.617,gap],.017,brass,9)
   for(let y of [h+.385,2.605]){
    rod(g,[1.043,y,gap],[1.161,y,gap],.022,steel,8)
   }
  }
  box(g,1.168,2.806,z,.114,.032,width*.818,lampGlass,.008,1)
 }
 // Ceiling and gently curved hand straps over the aisle.
 for(let sign of [-1,1]){
  const x=.442*sign
  box(g,.673*sign,2.842,0,.113,.026,8.579,silver)
  box(g,.673*sign,2.825,0,.086,.012,8.428,lampGlass)
  rod(g,[x,2.41,-3.41],[x,2.41,4.139],.016,brass,9)
  box(g,1.203*sign,2.51,.819,.019,.029,4.785,dark)
  for(let j=0;j<10;j++){
   const z=-3.19+j*.729
   cyl(g,x,2.41,z,.026,.047,navy,10).rotation.x=PI/2
   box(g,x,2.299,z,.012,.203,.033,navy)
   pipe(g,[[x,2.211,z],[x,2.122,z-.072],[x,2.109,z],[x,2.122,z+.072]],.012,brass,14,6,true)
   if(j%3===1)rod(g,[x,2.422,z+.079],[x,2.835,z+.079],.017,steel,8)
  }
 }
 // Contactless readers appear at the normal eye line beside the doors.
 for(let [x,z] of [[.516,-3.628],[.524,.278],[.76,3.117]]){
  let y=z>2?1.792:1.464
  rod(g,[x,y-.864,z],[x,2.766,z],.023,brass,10)
  box(g,x+.038,y,z,.116,.336,.25,dark,.024,2)
  box(g,x+.091,y,z,.073,.312,.235,amber,.021,2)
  decal('fare',x+.13,y,z,.192,PI*.5)
  for(let h of [-.178,.178])cyl(g,x,y+h,z,.037,.033,steel,9)
 }
 coachCab(g,decal,brass,steel,navy,dark,silver,rubber)
 // Passenger information and city operator markings.
 decal('map',.389,2.591,-3.723,1.063,0)
 box(g,.389,2.591,-3.737,1.098,.327,.019,steel,.006,1)
 for(let x of [.05,.714])rod(g,[x,2.739,-3.737],[x,2.878,-3.737],.012,steel,7)
 box(g,-.755,2.588,-3.654,.929,.148,.033,porcelain,.011,1)
 for(let x of [-1.134,-.398])rod(g,[x,2.637,-3.655],[x,2.901,-3.655],.012,steel,7)
 decal('service',-.755,2.588,-3.635,.869,0)
 decal('ramp',1.264,1.234,.456,.174,PI*.5)
 decal('bus',1.264,1.234,.648,.174,PI*.5)
 decal('emergency',1.263,2.391,1.379,.483,PI*.5)
 for(let z of [-1.377,1.018,3.245])decal('emergency',-1.264,2.406,z,.483,-PI*.5)
 decal('name',-1.253,.666,-.611,2.84,-PI*.5)
 decal('name',1.253,.679,-1.66,1.327,PI*.5)
 decal('run',1.253,.667,.898,.492,PI*.5)
 decal('run',-1.254,.667,-4.055,.47,-PI*.5)
 decal('run',.406,.647,-5.066,.221,PI)
 decal('logo',-.413,.669,-5.067,.221,PI)
 decal('speed',-.963,1.553,5.049,.202,0)
 decal('run',.782,.598,5.046,.339)
 // Engine cover and rear power vents below the rear window.
 box(g,0,1.261,5.054,1.521,.287,.024,navy,.012,1)
 for(let i=0;i<8;i++){
  const y=1.148+i*.033
  box(g,0,y,5.073,1.47,.012,.021,steel).rotation.x=-.278
 }
 for(let x of [-.757,0,.757])box(g,x,1.261,5.087,.013,.279,.012,silver)
 for(let s of [-1,1]){
  // Fuel and service hatches, edge markers, rubber strips.
  box(g,s*.885,1.266,5.058,.118,.026,.028,dark,.008,1)
  box(g,s*.983,.484,5.046,.357,.053,.025,0x9c151f,.005,1)
  box(g,s*.884,.504,-5.054,.236,.042,.023,dark,.005,1)
  for(let z of [-2.098,-1.198,1.445,2.714,4.273])box(g,s*1.253,.677,z,.007,.468,.009,steel)
  for(let z of [1.206,2.963]){
   box(g,s*1.253,.84,z,.019,.034,.114,navy,.005,1)
   box(g,s*1.264,.834,z,.007,.013,.086,silver)
  }
 }
 pack(g)
 return g
}

// Rubber mirror stalks and thin daylight lamps conform to the three bonnets.
function runningLights(g,name,indicators){
 const red=lamp(0xc71a12,.185),clear=mat(0xa9b0a2,.278,.206)
 if(name==='liner')return red
 const sedan=name==='sedan',hatch=name==='hatch'
 const [y,z]=sedan?[1.038,-1.125]:hatch?[1.044,-.983]:[1,-1.005]
 const tail=sedan?[[.586,.976,2.212],[.734,.978,2.202],[.836,.982,2.189]]:hatch?
  [[.585,.966,2.105],[.711,.96,2.099],[.821,.945,2.092]]:
  [[.564,.901,2.215],[.726,.899,2.209],[.835,.895,2.203]]
 const rubber=mat(0x171c1e,.521,.217)
 for(let sign of [-1,1]){
  const side=points=>points.map(([x,y,z])=>[sign*x,y,z])
  pipe(g,side([[.742,y-.104,z+.068],[.794,y-.092,z+.034],[.866,y-.036,z-.002],[.902,y,z]]),.029,rubber,11,8)
  oval(g,.796*sign,y-.089,z+.04,.044,.025,.063,rubber,11)
  pipe(g,side(tail),.011,red,13,8)
  let [x,py,pz]=tail[0]
  const dz=hatch?.021:sedan?.004:.003
  pipe(g,side([[x+.016,py-.045,pz+dz],[x+.106,py-.045,pz+dz-.008]]),.013,clear,3,8)
  const lamp=indicators[sign]
  pipe(g,side([[x+.125,py-.045,pz+dz-.011],[x+.234,py-.046,pz+dz-.025]]),.014,lamp,4,7)
  const h=sedan?.703:hatch?.697:.638
  const k=sedan?-2.163:hatch?-2.149:-2.189
  pipe(g,side([[.765,h,k],[.795,h+.002,k+.018],[.821,h,k+.041]]),.013,lamp,5,7)
  oval(g,sign*.91,y-.016,z-.021,.051,.009,.015,lamp,8)
  if(sedan){
   const silver=mat(0xaeb3b6,.262,.532)
   rod(g,[.58*sign,.688,2.225],[.817*sign,.684,2.21],.008,silver,7)
  }
 }
 return red
}

// Fresh chrome sits a few millimetres off the curved bonnet. A badge made of
// two swept quills, pressed fins, the lenses and sill strips share the body
// probe. Only the brake filament needs a separate, time-dependent pass.
const fittings=new WeakMap()
function carFittings(w,body,name,brake){
 let catalogue=fittings.get(w)
 if(!catalogue)fittings.set(w,catalogue={})
 if(!catalogue[name])catalogue[name]=press(name,brake)
 const root=group(body)
 for(let o of catalogue[name].children){
  let mesh=o.clone(false)
  if(mesh.userData.stop)mesh.material=brake
  root.add(mesh)
 }
 return root
}
function press(name,brake){
 const g=group(),hatch=name==='hatch',taxi=name==='taxi',sedan=name==='sedan'
 const satin=(colour,polished=true)=>mat(colour,polished?.223:.482,polished?.586:.147,{envMap:streetLighting(),envMapIntensity:1.045})
 const silver=satin(0xbfc8ca),nickel=satin(0x6a787b),tungsten=satin(0x433d38)
 const pearl=satin(0xe7d9be),shadow=satin(0x0a0d11,false),carbon=satin(0x23282c,false)
 const ruby=satin(0x890814,false),red=satin(0xd41a15,false),orange=satin(0xf38327,false)
 const lens=satin(0x2f455d),flash=satin(0xf4feff,false)
 // Die-cast wing at the nose and a matching, slightly larger tailgate release.
 const badge=(y,z,pitch,r)=>{
  const frame=group(g)
  frame.position.set(0,y,z);frame.rotation.x=pitch
  if(z<0)frame.rotation.y=PI
  frame.scale.setScalar(r)
  oval(frame,0,0,0,.078,.042,.016,carbon,16)
  oval(frame,0,0,.005,.074,.039,.016,silver,16)
  oval(frame,0,0,.011,.067,.033,.013,shadow,20)
  for(let s of [-1,1]){
   let p=[[.002*s,-.019,.026],[.019*s,.005,.024],[.049*s,.014,.021]]
   rod(frame,p[0],p[1],.0048,silver,6,.008)
   rod(frame,p[1],p[2],.008,silver,6,.0016)
   rod(frame,[.017*s,-.012,.024],[.043*s,.004,.022],.0039,silver,6,.001)
  }
 }
 badge(...(taxi?[.6,-2.24,.015,.99]:hatch?[.65,-2.234,.048,1]:[.723,-2.22,.293,.845]))
 badge(...(taxi?[.833,2.229,-.069,1.096]:hatch?[.922,2.159,-.268,.942]:[.934,2.227,-.066,1.074]))
 function louvres(width,rows,depth,arc,lean,bright){
  const curve=(x,y)=>depth+arc*x*x+lean*(y-rows[0])
  for(let [i,y] of rows.entries()){
   let path=[]
   const edge=i===0||i===rows.length-1
   const size=edge?width-.016:width
   for(let j=-4;j<=4;j++){
    const x=size*j*.25
    path.push([x,y,curve(x,y)])
   }
   pipe(g,path,.0083,carbon,10,6)
   pipe(g,path.map(([x,y,z])=>[x,y+.004,z-.005]),edge&&bright?.0041:.0028,edge&&bright?silver:nickel,10,5)
  }
  for(let i=-6;i<=6;i++){
   const x=i*width*.147,y0=rows[0],y1=rows.at(-1)
   rod(g,[x,y0,curve(x,y0)+.002],[x,y1,curve(x,y1)+.002],.0046,carbon,5)
  }
 }
 if(hatch){
  louvres(.331,[.594,.624,.654,.684,.714],-2.23,.109,.054,true)
  louvres(.479,[.331,.362,.393,.424,.455],-2.229,.099,0,false)
 }else if(taxi)louvres(.372,[.539,.579,.619,.659],-2.234,.066,.014,true)
 else louvres(.301,[.704,.726,.748],-2.22,.127,.195,false)
 const latchY=hatch?.856:sedan?.846:.726,latchZ=hatch?2.171:2.231
 box(g,0,latchY,latchZ,.285,.031,.021,shadow,.008,1).rotation.x=hatch?-.253:-.041
 box(g,0,latchY+.008,latchZ+.008,.293,.018,.017,silver,.007,1)
 box(g,0,latchY-.008,latchZ+.009,.115,.013,.009,carbon,.003,1)
 for(let s of [-1,1]){
  const side=group(g)
  side.scale.x=s
  // Inner projector and the outer reflector follow the swept-back lens.
  // Small neutral highlights are actual curved surfaces, not emissive decals.
  const cluster=taxi?[[.566,.636,-2.217,.054],[.711,.636,-2.209,.073]]:
                hatch?[[.53,.697,-2.201,.07],[.693,.7,-2.19,.192]]:
                      [[.548,.718,-2.198,.076],[.655,.718,-2.19,.094]]
  for(let [i,[x,y,z,angle]]of cluster.entries()){
   const cup=group(side)
   cup.position.set(x,y,z);cup.rotation.set(.09,angle,0)
   const width=sedan?.087:hatch&&!i?.138:.127
   if(!sedan){
    box(cup,0,0,0,width,.049,.011,nickel,.005,1)
    box(cup,0,0,-.005,width-.006,.044,.011,shadow,.005,1)
   }else{
    cyl(cup,0,0,-.002,.031,.01,nickel,24).rotation.x=PI*.5
   }
   if(!sedan)for(let p of [-1,1])for(let j=0;j<3;j++){
    const dx=width*.5-.008-j*.0064
    if(dx<.029)continue
    rod(cup,[p*dx,-.014,-.011],[p*(dx-.002),.014,-.011],.002,j%2?silver:nickel,4)
   }
   cyl(cup,0,0,-.009,.0268,.011,carbon,20).rotation.x=PI*.5
   ring(cup,0,0,-.015,.023,.0037,silver,18)
   oval(cup,0,0,-.014,.02,.019,.008,i?lens:tungsten,12)
   oval(cup,-.001,-.003,-.019,.014,.013,.005,i?nickel:pearl,10)
   oval(cup,.003,.003,-.023,.008,.008,.003,flash,10)
   oval(cup,-.007,.009,-.021,.003,.003,.002,flash,8)
  }
  if(!sedan){
   const amber=hatch?[.783,.704,-2.163,.442]:[.794,.637,-2.201,.267]
   const [x,y,z,yaw]=amber
   box(side,x,y,z,.035,.031,.009,carbon,.004,1).rotation.y=yaw
   for(let j=-1;j<=1;j++)box(side,x+.009*j,y,z-.005+.009*j*yaw,.006,.022,.005,orange).rotation.y=yaw
  }
  // Ruby nacelle, segmented reflector and amber end marker.
  const fy=taxi?.814:hatch?.9:.919
  const curve=x=>taxi?2.214-(x-.556)*.034:hatch?2.124-(x-.555)*.085:2.212-(x-.555)*.056
  const tilt=hatch?.261:.056
  const lamp=group(side)
  lamp.position.set(.694,fy,curve(.694));lamp.rotation.set(-tilt,hatch?.085:taxi?.034:.056,0)
  box(lamp,0,0,0,.256,.038,.012,ruby,.005,1)
  for(let j=-6;j<=6;j++){
   const height=Math.abs(j)===6?.012:.022
   box(lamp,.0185*j,0,.007,.014,height,.005,j%2?red:brake)
  }
  const wink=group(lamp)
  wink.position.set(.073,.036,.001)
  box(wink,0,0,0,.102,.022,.012,ruby,.004,1)
  for(let i=-4;i<=4;i++)box(wink,i*.01,0,.007,.007,.015,.004,i%2?red:orange)
  const rocker=hatch?.901:.907,limit=hatch?1.072:taxi?.789:.843
  const sill=[[-1.046,.009],[-.921,.003],[-.586,0],[.08,.001],[limit-.102,.002],[limit,.006]].map(([z,d])=>[rocker+d,.31,z])
  pipe(side,sill,.01,carbon,12,6)
  pipe(side,sill.map(([x,y,z])=>[x+.008,y+.003,z]),.004,sedan?silver:nickel,12,5)
 }
 pack(g)
 for(let o of g.children.slice()){
  if(!o.isMesh){o.removeFromParent();continue}
  o.castShadow=false
  if(o.material===brake)o.userData.stop=true
 }
 return g
}
function fleetMark(parent,name,i){
 const bus=name==='liner'
 const number=bus?'А 017 РА':'К '+[175,999,830,388,233,621,540,711,516,314][i]+' ОТ'
 const front=bus?[-5.061,.617]:name==='sedan'?[-2.222,.55]:[-2.238,.471]
 const back=bus?[5.05,.61]:name==='sedan'?[2.243,.741]:name==='hatch'?[2.208,.753]:[2.243,.609]
 licence(parent,...front,number,bus?'178':'78')
 licence(parent,...back,number,bus?'178':'78',name==='hatch'?-.207:0)
 if(bus){
  const route={fg:'#ffb63d',digital:true}
  panel(parent,0,3.057,-5.012,1.897,.263,PI,'17    ПОЧТАМТ — РЫНОК',route)
  panel(parent,0,3.048,5.044,1.88,.29,0,'17    РЫБНЫЙ РЫНОК',route)
  panel(parent,1.257,2.621,-3.187,1.341,.257,PI*.5,'17   РЫБНЫЙ РЫНОК',route)
  for(let s of [-1,1]){
   const w=group(parent);w.scale.x=s
   rod(w,[.84,1.124,-5.089],[.34,1.33,-5.092],.013,skirt,8)
   rod(w,[.943,1.226,-5.083],[.071,1.419,-5.112],.017,rubber,8)
  }
 }else if(name==='taxi'){
  for(let sign of [-1,1]){
   panel(parent,sign*.929,.548,-.389,.671,.121,sign*PI*.5,'ТАКСИ • НЕВА',{bg:'#282523',fg:'#f0bf59'})
  }
 }
}

// Individual arms sit just above the curved bottom edge of each windscreen.
function wipers(g,wipes){
 const hardware=group(g)
 for(let [pivot,line]of wipes){
  const black=mat(0x0d1215,.523,.136)
  const satin=mat(0x20252a,.377,.325)
  const raised=line.map(([x,y,z])=>[x,y+.008,z-.005])
  const [x,y,z]=pivot
  const [a,b,c]=raised[4]
  pipe(hardware,line,.0084,black,12,6)
  pipe(hardware,raised.slice(1,8),.0063,satin,9,6)
  pipe(hardware,[pivot,[x-.019,y+.026,z-.021],[a+.029,b+.009,c-.014],[a,b,c]],.0081,satin,12,5)
  cyl(hardware,x,y,z,.019,.017,black,14)
  box(hardware,a,b,c,.069,.016,.023,black,.004,1)
 }
 pack(hardware)
 return hardware
}
function hubcap(surface,x){
 const sign=Math.sign(x),offset=1.232-Math.abs(x)
 const f=group(surface)
 f.scale.set(sign/6,1/6,1/6)
 const chrome=mat(0xb8c0c0,.316,.541,{envMap:streetLighting(),envMapIntensity:1.431})
 const bolt=mat(0x8a9191,.316,.541)
 const series=mat(0x22292d,.316,.541)
 const inner=mat(0x151a1c,.316,.541)
 const insert=(d,y,z,r,h,m,count=32)=>{cyl(f,offset+d,y,z,r,h,m,count).rotation.z=PI*.5}
 const trim=(d,r,h,m)=>{ring(f,offset+d,0,0,r,h,m,32).rotation.y=PI*.5}
 insert(-.006,0,0,.228,.023,chrome)
 trim(.001,.22,.009,chrome)
 trim(.004,.206,.003,series)
 insert(.003,0,0,.172,.016,bolt)
 insert(.011,0,0,.115,.012,chrome)
 insert(.018,0,0,.076,.021,series)
 insert(.029,0,0,.057,.018,bolt)
 trim(.039,.049,.004,chrome)
 insert(.039,0,0,.036,.012,series)
 for(let j=0;j<10;j++){
  const a=TAU*j/10
  const y=Math.cos(a),z=Math.sin(a)
  insert(.01,.161*y,.161*z,.028,.004,inner,14)
  insert(.021,.091*y,.091*z,.013,.018,bolt,6)
  insert(.03,.091*y,.091*z,.008,.008,chrome,8)
 }
 pack(f)
 return f
}
// Geometry is loaded once per body style. The suspension and all the moving
// pieces remain separate from the networked origin of a car or bus.
function motor(w,q){
 const parent=w.live,obj=group(parent),body=group(obj),details=group(body)
 const bus=q.kind==='bus',i=q.car||0
 const name=bus?'liner':i===0||i===4||i===9?'taxi':i%3===1?'hatch':'sedan'
 const coating=finish(bus?0xc0d9da:paints[i]),rubber=finish(0x343536,true)
 const inside=bus?finish(0xc0d9da,false,true):coating
 const glass=glazing(bus),lens=mat(0x8195aa,.082,.231,{transparent:true,opacity:.108,depthWrite:false,side:T.DoubleSide,envMap:streetLighting(),envMapIntensity:1.286})
 lens.forceSinglePass=true
 const wheels=[],cabin=[],doors=[],surfaces=[],shadows=[],trim=[]
 const riders=[]
 if(bus){
  riders.push(passenger(w,body,20,[-.721,.963,-3.89],true))
  for(let [v,x,y,z] of [[2,.682,.943,-1.357],[5,-.688,.936,-.736],[12,-.676,.947,.629],[11,.757,1.364,2.8],[6,-.688,1.329,3.529]])riders.push(passenger(w,body,v,[x,y,z]))
  box(details,-.718,.792,-3.861,.478,.175,.451,0x31353b,.046,2)
 }else{
  const v=[0,5,8,2,4,9,14,12,1,16][i]
  const seat=name==='sedan'?[.598,.224]:name==='taxi'?[.599,.102]:[.615,.059]
  riders.push(passenger(w,body,v,[-.375,...seat],true,true))
 }

 contact(obj,bus?3.08:1.94,bus?10.1:4.58)
 if(bus){
  coachRoof(details)
  trim.push(coachFittings(body))
 }
 fleetMark(details,name,i)
 const indicators={[-1]:lamp(0xe17b1a,.194),1:lamp(0xe17b1a,.194)}
 const brake=runningLights(details,name,indicators)
 if(bus)trim.push(coachLights(body,brake,indicators))
 else trim.push(carFittings(w,body,name,brake))
 pack(details)
 loadCharacter(w,'party-'+name,src=>{
  const info=src.userData
  if(info.wipes)trim.push(wipers(body,info.wipes))
  const meshes=Object.fromEntries(src.children.map(o=>[o.name,o]))
  for(let [id,o]of Object.entries(meshes)){
   if(id.endsWith('_far'))continue
   const wheel=info.wheel[id],door=info.doors[id.replace('_glass','')]
   const glazing=id==='glass'||id.endsWith('_glass')
   const surface=o.clone(false)
   surface.material=wheel?rubber:glazing?glass:id==='lens'?lens:id==='indoor'?inside:coating
   surface.castShadow=!glazing&&id!=='lens'&&id!=='indoor'
   surface.receiveShadow=!glazing
   body.add(surface)
   const low=meshes[id+'_far']
   if(low)surfaces.push({surface,normal:o.geometry,low:low.geometry})
   if(id==='indoor'||id==='lens')cabin.push(surface)
   if(wheel){
    surface.position.fromArray(wheel)
    const [x,y,z]=wheel
    if(bus)trim.push(hubcap(surface,x))
    wheels.push({surface,radius:y,x,z,phase:0})
    shadows.push(ao(obj,x,.014,z,y*2.34,y*2.13,.782))
   }
   if(door){
    let dx=id.startsWith('door_front_a')?-.43:id.startsWith('door_front_b')?.43:door[2]-.028
    doors.push({surface,dx})
    if(!glazing&&!id.includes('front_a')){
     const label=group(surface);label.scale.setScalar(1/6)
     const decal=transfers(label)
     decal(id.includes('front')?'flags':'exit',1.259,1.131,door[1],id.includes('front')?.334:.402,PI*.5)
     trim.push(label)
    }
   }

  }
  obj.userData.model=name
 })
 let previous=0,prevSpeed=0,braking=0,wheelYaw=0
 return {obj,step(q,d,t){
  const active=d<(w.quality===0?16:29)*(bus?1.48:1),close=d<(bus?67:38)
  for(let t of trim)t.visible=active
  for(let part of surfaces)part.surface.geometry=active?part.normal:part.low
  for(let cover of cabin)cover.visible=close
  for(let shade of shadows)shade.visible=close
  details.visible=d<(bus?76:47)
  glass.opacity=close?(bus?.418:.506):.951
  let dt=Math.min(85,Math.max(0,t-(previous||t)))*.001;previous=t
  const speed=q.speed||0,ax=q.ax||0,bend=q.bend||0
  if(q.stoplight||Math.abs(speed)<Math.abs(prevSpeed)-.085||ax<-.41||bus&&q.rest>.016)braking=t+196
  const axleSpan=bus?5.352:2.81,steer=Math.atan(axleSpan*bend)
  wheelYaw+=(steer-wheelYaw)*(1-Math.exp(-17*dt))
  const pitch=q.tilt||0,bank=q.bankAngle||0,bob=q.bob||0
  body.rotation.set(pitch,0,bank)
  body.position.y=bob
  for(let update of riders)update(d,t,q.rest,-ax,bank,false,wheelYaw)
  prevSpeed=speed
  brake.emissiveIntensity=braking>t?1.946:.257
  const flash=wrap((Math.sin(t*.00831+i*1.873)+.126)*5,0,1)
  for(const side of [-1,1])indicators[side].emissiveIntensity=.147+(side===q.signal?flash*2.589:0)
  // Inner and outer tyres turn through different angles and distances.
  // Keep the contact patch fixed while the saloon kneels at a stop.
  if(close)for(const wheel of wheels){
   const {surface,radius,x,z}=wheel
   const ratio=1+x*bend
   const offset=z<-.691?Math.atan(Math.tan(wheelYaw)/ratio):0
   const rolling=q.hand&&z>0?.06:1
   wheel.phase=(wheel.phase-dt*speed*rolling*ratio/radius)%TAU
   surface.rotation.set(wheel.phase,offset,-bank,'ZYX')
   surface.position.y=radius+z*pitch-x*bank-bob
  }
  if(bus){
   const amt=q.open
   for(let {surface,dx} of doors){
    surface.position.x=.087*Math.min(1,amt*4)
    surface.position.z=dx*Math.max(0,(amt-.167)/.833)
   }
  }
 }}
}

// The simulation owns the ride origin, speed and tricks. Wheels, joints and
// contact marks are local animation only, measured in metres.
function rolling(tyres,radius,steer=false){
 let phase=0,previous=0
 return (speed,time,lean,distance)=>{
  const dt=previous?wrap(time-previous,0,110)*.001:0
  phase=(phase-dt*(speed||0)/radius)%TAU;previous=time
  if(distance>31)return
  for(let wheel of tyres){
   if(steer&&wheel.position.z<0)wheel.rotation.y=-(lean||0)*.296
   wheel.rotation.x=phase
  }
 }
}
const enamel=(color,r=.311,m=.215)=>mat(color,r,m,{envMap:streetLighting(),envMapIntensity:1.274})
const tin=color=>enamel(color,.318,.523)
const soft=color=>mat(color,.814,.031)
const scuff=(t,k=1)=>{
 const m=mat(0xffffff,.715,.06,{map:t,bumpMap:t,bumpScale:k*.00072})
 m.side=T.DoubleSide
 return m
}
function rotary(g,x,y,z,axis=-1){
 const swivel=group(g,x,y,z),local=group(swivel)
 swivel.rotation.order='YXZ'
 local.scale.x=axis
 return [swivel,local]
}
function turned(g,x,y,z,profile,m,n=22){
 const o=mesh(g,new T.LatheGeometry(profile.map(([width,r])=>new T.Vector2(r,width)),n),m,x,y,z)
 o.rotation.z=-PI/2
 return o
}

function swing(parent,x){
 const hinge=group(parent,x,5.86,3.25),fixed=group(parent,x,5.86,3.25)
 const seat=group(hinge),near=group(hinge),far=group(hinge)
 const under=ao(parent,x,3.212,3.25,1.142,.697,.323)
 const zinc=tin(0x828d91),polished=tin(0xb4bec0),rust=tin(0x6b5340),black=tin(0x31373a)
 const drop=soft(0x252729),edge=soft(0x1a1a1e)
 const red=enamel(0xa83022,.584,.081),brick=enamel(0xbf4731,.584,.081)
 const oak=textured('oak_veneer_01',0xe9c188,.581,.511)
 const wood=mat(0xce8743,.668,.02)
 // Alternating planes let the short oval links actually pass through one
 // another. A distant chain needs only a slender continuous silhouette.
 const loop=[]
 for(let j=0;j<10;j++){
  const a=j/10*TAU
  loop.push([.011*Math.cos(a),.0108*Math.sin(a)+.0116*(Math.sin(a)>=0?1:-1),0])
 }
 const stock=pipe(near,loop,.00324,zinc,15,5,true)
 stock.removeFromParent()
 for(let sign of [-1,1]){
  const u=sign*.266
  cyl(fixed,u,0,0,.077,.077,black,24).rotation.z=PI*.5
  for(let side of [-1,1]){
   cyl(fixed,u+side*.039,0,0,.082,.014,zinc,22).rotation.z=PI*.5
   cyl(fixed,u+side*.048,0,0,.071,.008,rust,20).rotation.z=PI*.5
   box(fixed,u+side*.034,-.084,0,.008,.061,.058,polished,.004,1)
  }
  cyl(fixed,u,-.101,0,.014,.096,zinc,13).rotation.z=PI*.5
  cyl(fixed,u+.053*sign,-.101,0,.022,.017,polished,6).rotation.z=PI*.5
  ring(hinge,u,-.119,0,.032,.007,zinc,15).rotation.y=PI*.5
  rod(far,[u,-.121,0],[u,-1.696,0],.0064,zinc,7)
  const count=42,gap=1.493/(count-1)
  for(let i=0;i<count;i++){
   const link=mesh(near,stock.geometry,i%7?zinc:polished,u,-.161-gap*i,0)
   link.rotation.y=(i%2?PI*.5:0)+.052*Math.sin(i*.734+x)
  }
  ring(seat,u,-1.685,0,.027,.0065,zinc,13).rotation.y=PI*.5
  cyl(seat,u,-1.703,0,.011,.046,polished,11).rotation.z=PI*.5
  for(let side of [-1,1]){
   const z=.103*side
   const strut=group(seat,u,-1.703,0)
   strut.rotation.x=-side*.246
   cyl(strut,0,-.208,0,.0067,.413,zinc,9)
   cyl(strut,0,-.308,0,.013,.184,drop,11)
   for(let i=0;i<11;i++)cyl(strut,0,-.238-i*.013,0,.014,.0057,edge,11)
   for(let y of [-.211,-.403])cyl(strut,0,y,0,.015,.014,black,11)
   ring(seat,u,-2.094,z,.016,.0052,zinc,10).rotation.y=PI*.5
   cyl(seat,u,-2.112,z,.008,.041,zinc,10)
   cyl(seat,u,-2.102,z,.019,.006,polished,12)
   cyl(seat,u,-2.119,z,.023,.012,black,11)
  }
  box(seat,sign*.285,-2.15,0,.046,.055,.281,brick,.017,2)
  box(seat,sign*.289,-2.184,0,.052,.023,.287,drop,.01,2)
 }
 // Laminated wooden slats are recessed into the rubber shell. The seat plane
 // is always 2.105 metres below its hinge, matching the travel arc.
 box(seat,0,-2.161,0,.628,.079,.313,red,.029,3)
 box(seat,0,-2.189,0,.546,.022,.199,drop,.009,2)
 box(seat,0,-2.13,0,.581,.018,.28,wood,.007,1)
 for(let j=-1;j<=1;j++){
  const z=j*.091
  box(seat,0,-2.1185,z,.557,.027,.086,oak,.009,2)
  for(let s of [-1,1]){
   const x=.211*s
   cyl(seat,x,-2.105,z,.0088,.0027,rust,12)
   cyl(seat,x,-2.104,z,.0067,.003,polished,10)
   box(seat,x,-2.102,z,.009,.0009,.0017,black).rotation.y=.762+j*.49
  }
 }
 for(let side of [-1,1]){
  box(seat,0,-2.139,.156*side,.536,.007,.002,brick)
  for(let x of [-.235,.235])cyl(seat,x,-2.161,.155*side,.011,.008,zinc,8).rotation.x=PI*.5
 }
 pack(fixed);pack(near);pack(far);pack(seat)
 stock.geometry.dispose()
 return {obj:hinge,noposition:true,step(q,d,t){
  const a=hinge.rotation.x=q.angle||0
  near.visible=d<19;far.visible=!near.visible
  under.position.z=3.25-2.13*Math.sin(a)
  under.material.opacity=.123+.296*Math.cos(a)**4
 }}
}

// Silk-screened deck and replaceable coarse grip. Graphics share the city's
// wing-and-wave insignia, with chips concentrated on the two kick tails.
function boardScreen(back=false,wave=false){
 return tex((back?'street-deck-under':'street-deck-grip')+(wave?'wave':''),()=>canvasTex(320,1184,(c,w,h)=>{
  const rand=rng(back?8237:3619)
  const shadow='#151e24',cream='#ede4c0',ember=wave?'#28b9bb':'#d44d31',yellow=wave?'#d7eff2':'#eab253',lake=wave?'#304982':'#0f6578'
  const fill=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
  const arc=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
  const spot=(text,x,y,font,color,room=w*.9)=>{
   c.fillStyle=color;c.font=font;c.textBaseline='middle';c.textAlign='center'
   c.fillText(text,x,y,room)
  }
  const stroke=(points,width,color)=>{
   c.beginPath();for(let [x,y]of points)c.lineTo(x,y)
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  c.lineCap=c.lineJoin='round'
  if(back){
   // Readable from beneath while the deck is turning over.
   c.translate(w,0);c.scale(-1,1)
   fill(0,0,w,h,ember)
   fill(19,0,w-38,h,cream)
   fill(29,0,w-58,h,lake)
   fill(37,0,w-74,h,shadow)
   for(let i=0;i<9;i++){
    const y=50+i*55
    stroke([[-18,y],[167,y+91],[340,y]],7,lake)
   }
   arc(162,558,141,cream);arc(162,558,127,ember);arc(162,558,106,yellow)
   // The port, its lamp and an arched bridge under the gulls.
   fill(16,607,w-32,221,lake)
   const blocks=[[28,561,46],[65,579,49],[107,562,17],[217,537,29],[237,558,58]]
   for(let [x,y,b]of blocks)fill(x,y,b,626-y,shadow)
   for(let j=0;j<9;j++)fill(31+(j%3)*11,572+Math.floor(j/3)*13,6,7,cream)
   fill(202,494,5,126,shadow);fill(199,481,11,22,shadow);arc(204,480,6,cream)
   fill(139,466,33,163,shadow);fill(145,473,20,124,cream)
   for(let j=0;j<5;j++)fill(145,489+j*24,20,11,ember)
   fill(130,449,51,22,shadow);fill(137,452,37,12,yellow)
   arc(155,442,13,shadow)
   arc(155,424,5,ember)
   stroke([[28,659],[75,630],[140,618],[193,623],[273,660]],12,cream)
   for(let i=0;i<6;i++)stroke([[32,678+i*21],[101,664+i*21],[196,693+i*21],[267,676+i*21]],8,i<3?cream:yellow)
   stroke([[64,423],[92,435],[121,408]],8,cream)
   stroke([[173,392],[199,406],[254,376]],8,cream)
   spot('Н Е В А',160,855,'900 51px Arial',cream,215)
   spot('ЛЕТИ',160,340,'italic 900 72px Arial',yellow,206)
   spot('МОДЕЛЬ   17',160,389,'700 19px Arial',cream)
   for(let i=0;i<235;i++){
    const x=rand()*w,y=137+rand()*(h-275),d=rand()**3*51
    stroke([[x,y],[x+rand()*7-3,y+d]],rand()*2+.4,'#ddd1aa77')
   }
  }else{
   fill(0,0,w,h,wave?'#263948':'#201f22')
   c.save();c.translate(160,h*.5);c.rotate(-.171)
   fill(-196,-57,392,9,ember)
   fill(-196,45,392,13,ember)
   fill(-196,62,392,4,yellow)
   spot(wave?'ВОЛНА':'НЕВА',-12,0,'italic 900 69px Arial',cream,222)
   spot(wave?'06':'17',124,-16,'700 22px Arial',yellow,33)
   c.restore()
   // Small maker's mark distinguishes the nose.
   arc(172,142,9,yellow)
   stroke([[126,146],[150,162],[181,148],[198,150]],6,cream)
   stroke([[138,165],[161,177],[187,165]],4,ember)
   for(let z of [244,939])for(let side of [-1,1])for(let d of [-34,34]){
    arc(160+46*side,z+d,19,'#171617b5')
   }
  }
  // Local speckle on the grip normal and colour maps.
  const image=c.getImageData(0,0,w,h),data=image.data
  for(let i=0;i<data.length;i+=4){
   const k=rand(),v=back?(k-.5)*32:k>.987?95:(k-.493)*46
   data[i]+=v;data[i+1]+=v;data[i+2]+=v
  }
  c.putImageData(image,0,0)
  for(let i=0;i<1145;i++){
   const x=rand()*w,tail=rand()<.5
   const edge=100*(1-Math.sqrt(Math.max(0,1-(x/w*2-1)**2)))
   const y=(tail?0:h)+(tail?1:-1)*(edge+rand()**3*104)
   fill(x,y,.66+rand()*2.6,rand()*11,'#cc9b6269')
  }
 }))
}
function skateboardDeck(deck,wave){
 const point=(u,v,e=1)=>{
  const angle=(u-.5)*PI,m=Math.sin(angle),q=v*2-1
  const x=m*(.1177+.0043*q*q)
  const z=.46*q-.108*q**3*(1-Math.cos(angle))
  const kick=wrap((Math.abs(z)-.307)/.153,0,1)
  const y=.086+e*.017+.057*kick**1.92+.0059*m*m
  return [x,y,z]
 }
 const surface=(u,v,e)=>{
  const p=point(u,v,e)
  return {p,uv:[.5+p[0]/.244,.5-p[2]/.920]}
 }
 const grip=scuff(boardScreen(false,wave),.57),enamel=mat(0xffffff,.386,.078,{map:boardScreen(true,wave)})
 mesh(deck,grid(18,78,(u,v)=>surface(u,v,1),true),grip)
 mesh(deck,grid(18,78,(u,v)=>surface(u,v,0)),enamel)
 // Each ply forms a continuous closed band around both ends and rails.
 const rim=t=>{
  const q=t*4
  return q<1?[q,0]:q<2?[1,q-1]:q<3?[3-q,1]:[0,4-q]
 }
 const stripe=tex('laminated maple',()=>canvasTex(128,96,(c,w,h)=>{
  const r=rng(7358)
  const list=['#252522','#efc787','#c69c65','#81332a','#deb377','#b89364','#dfba7e','#e0b372','#ac442e']
  for(let i=0;i<list.length;i++){c.fillStyle=list[i];c.fillRect(0,Math.floor(i*h/list.length),w,12)}
  for(let i=0;i<472;i++){c.fillStyle=r()<.5?'#35241526':'#ffffd926';c.fillRect(w*r(),h*r(),3+r()*19,.93)}
 }))
 const edge=mat(0xffffff,.728,.05,{map:stripe,side:T.DoubleSide})
 mesh(deck,stitch(grid(168,4,(u,v)=>{
  const [a,b]=rim(u)
  return point(a,b,v)
 }),168,4),edge)
}
function wheelsForBoard(g,tyres,z){
 const axle=tin(0xa5aaab),deep=tin(0x333b41),pad=tin(0x1e2424)
 const black=soft(0x29282b),yellow=soft(0xcf7832)
 // Forged hanger, pivot cup and paired bushings.
 const sign=Math.sign(z)
 box(g,0,.083,z,.078,.008,.104,black,.003,1)
 box(g,0,.078,z,.074,.009,.101,axle,.004,1)
 box(g,0,.072,z-.008*sign,.041,.017,.059,deep,.004,1)
 rod(g,[0,.067,z+.033*sign],[0,.032,z],.012,axle,12,.023)
 rod(g,[-.092,.034,z],[.092,.034,z],.0098,axle,14,.0098)
 for(let side of [-1,1]){
  rod(g,[side*.073,.034,z],[side*.008,.035,z],.011,axle,12,.017)
  rod(g,[side*.048,.034,z],[0,.058,z-.019*sign],.0052,deep,9,.0081)
  for(let i of [-1,1]){
   let x=.03*side,d=z+.031*i
   const h=.10426
   cyl(g,x,h,d,.00487,.0019,pad,12)
   box(g,x,h+.001,d,.0061,.0003,.00091,axle).rotation.y=side*i*.5
   cyl(g,x,.071,d,.0053,.006,deep,6)
  }
  const [wheel,part]=rotary(g,.104*side,.034,z,side)
  tyres.push(wheel)
  const urethane=soft(0xd2ac6c),dirt=soft(0x8f714a),insert=soft(0x443a34)
  turned(part,0,0,0,[[-.018,.0139],[-.02,.023],[-.018,.03],[-.014,.0333],[-.008,.034],[.011,.034],[.017,.032],[.02,.026],[.018,.014],[.015,.011],[-.017,.011],[-.018,.0139]],urethane,22)
  ring(part,.0194,0,0,.025,.001,dirt,22).rotation.y=PI*.5
  ring(part,.0187,0,0,.021,.0014,insert,22).rotation.y=PI*.5
  for(let n=0;n<6;n++){
   const a=n*PI/3
   cyl(part,.0203,.026*Math.cos(a),.026*Math.sin(a),.0024,.0007,insert,7).rotation.z=PI*.5
  }
  cyl(part,0,0,0,.013,.03,pad,16).rotation.z=PI*.5
  cyl(part,.016,0,0,.011,.005,axle,16).rotation.z=PI*.5
  cyl(part,.021,0,0,.0069,.006,deep,6).rotation.z=PI*.5
  cyl(part,.0248,0,0,.004,.002,axle,12).rotation.z=PI*.5
  pack(part)
 }
 const mount=group(g,0,.05,z-.021*sign)
 mount.rotation.x=.193*sign
 cyl(mount,0,0,0,.007,.061,axle,11)
 for(let m of [-1,1]){
  cyl(mount,0,.012*m,0,.014,.014,yellow,13)
  cyl(mount,0,.0195*m,0,.0148,.002,deep,15)
 }
 cyl(mount,0,-.025,0,.0089,.008,axle,6)
}
function board(parent,wave=false){
 const obj=group(parent),spin=group(obj),deck=group(spin,0,-.103,0),body=group(deck)
 skateboardDeck(body,wave)
 const tyres=[]
 for(let z of [-.27,.27])wheelsForBoard(deck,tyres,z)
 // Merge the static truck hardware without baking in the moving wheels.
 for(let tyre of tyres)tyre.removeFromParent()
 pack(deck)
 for(let tyre of tyres)deck.add(tyre)
 const shadow=group(obj);ao(shadow,0,-.101,0,.603,1.268,.588)
 for(let z of [-.27,.27])for(let s of [-1,1])ao(shadow,.106*s,-.101,z,.125,.146,.672)
 const roll=rolling(tyres,.034)
 return {obj,step(q,d,t){
  roll(q.speed,t,q.lean,d)
  poseTrick(spin,q,t,shadow,tyres)
 }}
}

// t is in the host's milliseconds. The board is almost a metre long and
// cannot somersault directly below two feet that only lift by 184 mm. Kick
// it outward, clear the deck edges and finish the turn before touchdown.
function poseTrick(spin,q,t,shadow,wheels){
 const elapsed=q.trickAt?Math.max(0,t-q.trickAt)*.001:0
 const h=q.height||0,v=q.dy||0,deck=q.kind==='deck'
 let pitch=q.angle||0,lean=deck?q.bankAngle||0:-(q.lean||0)*.03,support=0
 if(shadow){
  // Transform the ramp normal to the vehicle's axes. The contact marks
  // stay on the tarmac even when the toy leaves it.
  const slope=(skate(q.x+.025,q.z)-skate(q.x-.025,q.z))*20
  const along=-slope*Math.sin(q.yaw),across=slope*Math.cos(q.yaw)
  const rx=Math.atan(along),rz=Math.atan2(across,Math.hypot(1,along))
  const normal=Math.hypot(1,slope),touch=1-wrap(h/.215,0,1)
  const rise=(deck?.104:.228)*(normal-1)
  shadow.position.y=rise-h-(q.rail?.336:0)
  shadow.rotation.set(rx,0,rz)
  shadow.visible=h<.451&&!q.rail
  pitch+=(rx-pitch)*touch;lean+=rz*touch
  support=deck?wheelRise(q):Math.min(.013,rise*.39)*touch
  const spring=(rise*touch-support)/normal
  for(const wheel of wheels)wheel.position.y=(deck?.034:.071)+spring
 }
 if(elapsed<=0||elapsed>=.335){
  spin.rotation.set(pitch,0,lean)
  spin.position.set(0,support,0)
  return
 }
 const left=(v+Math.sqrt(v*v+23.14*h))/11.57
 const tf=wrap(elapsed/Math.max(.018,Math.min(.335,elapsed+left-.012)),0,1)
 const a=TAU*tf*(.12+.88*tf*(3-2*tf)),n=q.trick,amp=Math.sin(tf*PI)
 spin.rotation.set(pitch+(n===5?a:0),n===2?a:n===3?-a:0,lean+[a,-a,0,0,a,0][n??0])
 let y=-Math.min(.094*amp,h*.88),x=0
 if(n===5||n===0||n===1||n===4){
  const R=deck?.104:.228
  const extent=n===5?(deck?.46:.259):(deck?.127:.184)
  const sa=Math.abs(Math.sin(a)),ca=Math.cos(a)
  const lo=extent*sa+R*Math.max(0,ca)+(deck?.056:.012)*Math.max(0,-ca)
  const brief=wrap((.25-elapsed-left)/.044,0,1)
  const sideways=deck?n===5?.258:(n===1?-.24:.24)*brief:.302*brief
  x=sideways*(1-(1-amp)**3)
  if(!deck)y-=.077*Math.max(0,-ca)+.055*sa
  y=Math.max(y,lo-h-R)
 }
 spin.position.set(x,y+support,0)
}

// The polycarbonate body is lofted across measured bulkheads, with a separate
// canopy. Keep the flat part of the roof exactly 228 mm above the asphalt.
const shellProfile=[
 // z, half-width, centre height, shoulder, floor
 [-.237,.071,.108,.095,.078],[-.231,.085,.119,.101,.067],
 [-.199,.091,.133,.11,.066],[-.162,.094,.143,.121,.063],
 [-.118,.092,.147,.126,.061],[-.094,.109,.159,.131,.054],
 [-.062,.122,.166,.14,.05],[.003,.123,.171,.153,.05],
 [.072,.121,.163,.145,.052],[.099,.111,.156,.136,.057],
 [.128,.095,.144,.129,.06],[.167,.09,.139,.119,.069],
 [.207,.083,.118,.095,.073],[.213,.072,.104,.087,.072]
]
function bodyStripe(kind){
 return tex('rally foil '+kind,()=>canvasTex(300,kind==='top'?860:174,(ctx,w,h)=>{
  const r=rng(kind==='top'?784:877)
  const red='#c13924',pearl='#f5ead0',night='#162930',sun='#e09e2b'
  const polygon=(fill,ps)=>{
   ctx.beginPath()
   for(let [x,y]of ps)ctx.lineTo(x,y)
   ctx.fillStyle=fill;ctx.fill()
  }
  const type=(s,x,y,size,col,max)=>{
   ctx.font='italic 900 '+size+'px Arial'
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(s,x,y,max)
  }
  ctx.fillStyle=kind==='wing'?night:red;ctx.fillRect(0,0,w,h)
  if(kind==='top'){
   polygon(night,[[0,0],[75,0],[271,686],[300,714],[300,h],[239,h],[0,160]])
   polygon(pearl,[[77,0],[121,0],[300,556],[300,681]])
   polygon(sun,[[130,0],[151,0],[300,437],[300,528]])
   for(let side of [0,1]){
    ctx.save();if(side){ctx.translate(w,0);ctx.scale(-1,1)}
    polygon(night,[[0,0],[18,33],[23,121],[9,199],[40,318],[27,553],[0,687]])
    polygon(pearl,[[0,181],[22,260],[22,312],[0,262]])
    ctx.restore()
   }
   ctx.fillStyle=pearl;ctx.beginPath();ctx.arc(158,111,58,0,TAU);ctx.fill()
   ctx.save();ctx.translate(158,111);ctx.rotate(PI)
   type('17',-4,4,82,night,93);type('4 × 4',0,-75,22,pearl,78)
   ctx.restore()
   for(let i=0;i<8;i++){
    ctx.fillStyle='#f7d99e';ctx.fillRect(222-i*5,713+i*12,63,6)
   }
  }else if(kind==='wing'){
   polygon(red,[[0,0],[57,0],[13,h],[0,h]])
   polygon(sun,[[244,h],[300,h],[300,0],[288,0]])
   type('ВОЛЯ',148,90,108,pearl,232)
  }else if(kind==='roof'){
   polygon(pearl,[[0,0],[73,0],[147,h],[68,h]])
   polygon(sun,[[91,0],[122,0],[183,h],[152,h]])
   polygon(night,[[153,0],[189,0],[248,h],[201,h]])
   type('17',236,81,122,pearl,108)
  }else{
   const invert=kind==='left'
   if(invert){ctx.translate(w,0);ctx.scale(-1,1)}
   polygon(night,[[-7,0],[89,0],[3,h],[0,h]])
   polygon(sun,[[222,0],[300,0],[300,61],[171,h],[136,h]])
   polygon(pearl,[[81,0],[221,0],[151,h],[8,h]])
   polygon(night,[[257,0],[300,0],[300,38],[210,145],[191,145]])
   if(invert)ctx.setTransform(1,0,0,1,0,0)
   type('17',invert?174:112,77,122,night,91)
   type('ВОЛЯ',invert?184:101,145,24,night,64)
  }
  for(let i=0;i<(kind==='top'?2870:877);i++){
   const x=r()*w,y=r()*h
   ctx.fillStyle=r()<.51?'#d5c4a873':'#10100e3c'
   ctx.fillRect(x,y,.47+r(),.86+r()**5*16)
  }
 }))
}
function foil(key){
 const map=bodyStripe(key)
 const paint=enamel(0xffffff,.326,.233)
 paint.map=map;paint.side=T.DoubleSide
 return paint
}
function rcShell(g){
 const fire=enamel(0xb62d1f,.326,.233),edge=enamel(0x22262b,.326,.233)
 const chart=shellProfile
 const strip=foil('top')
 const shoulder=(u,j)=>{
  const [z,w,y,e]=chart[j]
  const x=2*u-1
  return [x*w,y-(y-e)*(.18*x*x+.82*x**6),z]
 }
 mesh(g,grid(14,chart.length-1,(u,v,i,j)=>{
  const p=shoulder(u,j)
  return {p,uv:[u,1-(p[2]+.237)/.45]}
 },true),strip)
 for(let side of [-1,1]){
  const skin=(j,v)=>{
   const [z,w,y,e,low]=chart[j]
   const x=side*w*(.86+.17*v-.03*v**10)
   return [x,low+(e-low)*v,z]
  }
  mesh(g,grid(6,chart.length-1,(u,v,i,j)=>skin(j,u),side<0),fire)
  const rail=chart.map((row,j)=>skin(j,.091))
  pipe(g,rail,.0056,edge,26,6)
  mesh(g,grid(4,6,(u,v,i,j)=>{
   const index=j+4,pt=skin(index,.185+u*.77)
   pt[0]+=.0013*side
   const z=(pt[2]+.118)/.246
   return {p:pt,uv:[side<0?z:1-z,u]}
  },side<0),foil(side<0?'left':'right'))
  for(let i=0;i<4;i++){
   let z=.076-.014*i
   box(g,.1226*side,.142,z,.005,.013,.006,edge,.002,1).rotation.x=.29
  }
 }
 for(let i of [0,chart.length-1])mesh(g,grid(13,1,(u,v)=>{
  const p=shoulder(u,i)
  p[1]=mix(chart[i][4],p[1],v)
  return p
 },!i),fire)
}
function rcCabin(g){
 const shell=enamel(0x19252b,.205,.389),red=enamel(0x9f3328,.326,.233),coal=soft(0x151b20)
 const lens=enamel(0x182d36,.092,.449)
 lens.envMapIntensity=2.47
 lens.side=T.DoubleSide
 const flap=foil('roof')
 const roof=(u,v)=>{
  const x=(2*u-1),z=.11*v-.058
  return [x*.0725,.228-.0034*x**8,z]
 }
 mesh(g,grid(12,5,(u,v)=>({p:roof(u,v),uv:[u,1-v]}),true),flap)
 for(let rear of [0,1]){
  const base=rear?.133:-.142,high=rear?.151:.144
  mesh(g,grid(14,6,(u,v)=>{
   const top=roof(u,rear)
   const x=u*2-1
   return [mix(.083*x,top[0],v),mix(high-.012*x*x,top[1],v),mix(base,top[2],v)+(rear?1:-1)*.006*(1-x*x)*Math.sin(PI*v)]
  },!rear),lens)
  pipe(g,Array.from({length:11},(_,j)=>{
   const x=j*.2-1
   return [.083*x,high-.012*x*x,base]
  }),.0048,coal,12,6)
  pipe(g,Array.from({length:9},(_,j)=>roof(j/8,rear)),.0031,shell,12,6)
 }
 for(let sign of [-1,1]){
  const near=roof(sign>0?1:0,0),far=roof(sign>0?1:0,1)
  const a=[sign*.083,.132,-.142],b=[sign*.083,.139,.133]
  const panel=(u,v)=>[mix(.083,.0725,v)*sign,mix(.132+u*.007,.2246,v),mix(mix(-.142,.133,u),mix(-.058,.052,u),v)]
  mesh(g,grid(13,6,panel),lens)
  pipe(g,[a,[.078*sign,.177,-.103],near,far,[.078*sign,.173,.109],b],.0058,shell,24,7)
  rod(g,a,near,.0053,red,8)
  rod(g,b,far,.0061,red,8)
  rod(g,[.083*sign,.138,.066],[.073*sign,.223,.023],.0046,shell,8)
  rod(g,[.084*sign,.155,.091],[.083*sign,.152,-.108],.0047,shell,8)
  for(let k=0;k<3;k++)rod(g,[.08*sign,.188,.069-.01*k],[.078*sign,.207,.057-.01*k],.0013,coal,5)
 }
}


// Rounded shoulders and two rows of staggered blocks keep a true rolling
// radius of 71 mm. Steering pivots above the hub rather than around the nose.
function buggyTyre(body,x,z,tyres,detail){
 const side=Math.sign(x),[drive,w]=rotary(body,x,.071,z,side)
 tyres.push(drive)
 const rubber=soft(0x1b1b1d),ridge=soft(0x2b2929),dark=soft(0x111517)
 const steel=tin(0x899293),satin=tin(0x31373e),gold=tin(0xcf7f31)
 const tread=group(w),hub=group(w)
 const axle=(g,x,y,z,r,h,m,n=16)=>{
  const o=cyl(g,x,y,z,r,h,m,n)
  o.rotation.z=PI*.5
  return o
 }
 const ringAt=(g,x,r,d,m,n=24)=>{
  const o=ring(g,x,0,0,r,d,m,n)
  o.rotation.y=PI*.5
 }
 turned(w,0,0,0,[[-.038,.042],[-.04,.048],[-.039,.054],[-.035,.06],[-.029,.064],[-.019,.065],[.019,.065],[.029,.064],[.035,.06],[.039,.054],[.04,.048],[.038,.042],[-.038,.042]],rubber,28)
 axle(w,0,0,0,.042,.067,dark,24)
 ringAt(w,.038,.042,.0032,gold)
 ringAt(w,.036,.0365,.0022,satin)
 axle(w,.036,0,0,.019,.014,steel)
 axle(w,.043,0,0,.0123,.01,satin,6)
 axle(w,.048,0,0,.0072,.007,gold,6)
 for(let i=0;i<8;i++){
  const a=i*TAU/8,p=Math.cos(a),q=Math.sin(a)
  rod(w,[.04,p*.015,q*.015],[.034,Math.cos(a+.19)*.039,Math.sin(a+.19)*.039],.0032,steel,7,.0069)
 }
 hub.removeFromParent();tread.removeFromParent()
 pack(w)
 w.add(hub,tread)
 ringAt(hub,.039,.047,.0009,ridge,24)
 ringAt(hub,.039,.054,.0008,dark,24)
 for(let i=0;i<12;i++){
  let a=i*TAU/12,p=Math.cos(a),q=Math.sin(a)
  axle(hub,.042,.041*p,.041*q,.0019,.003,steel,6)
  if(i%3===1)box(hub,.04,.051*p,.051*q,.002,.003,.011,ridge).rotation.x=a
 }
 for(let i=0;i<20;i++)for(let k of [-1,1]){
  const a=(i+.18*k)*TAU/20,y=Math.cos(a),z=Math.sin(a)
  const block=box(tread,k*.017,.067*y,.067*z,.032,.0081,.01, i%7?rubber:ridge,.0013,1)
  block.rotation.set(a,k*.299,0)
  const corner=box(tread,k*.034,.062*y,.062*z,.011,.0064,.012,rubber,.0011,1)
  corner.rotation.set(a+.048,0,-.541*k)
 }
 pack(hub);pack(tread)
 detail.push(hub,tread)
}
function spring(strut,top,bottom,finish,steel){
 const a=V(...bottom),b=V(...top),axis=b.clone().sub(a),height=axis.length()
 const pivot=group(strut,...bottom)
 pivot.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize())
 cyl(pivot,0,height*.49,0,.0047,height,steel,8)
 cyl(pivot,0,height*.73,0,.0068,height*.39,finish,9)
 for(let y of [.108,.879])cyl(pivot,0,y*height,0,.0138,.006,steel,12)
 const loop=Array.from({length:64},(_,i)=>{
  const t=i/63,a=TAU*6.5*t
  return [Math.sin(a)*.01,height*(.131+.723*t),Math.cos(a)*.01]
 })
 pipe(pivot,loop,.00189,finish,62,4)
}
function buggyFrame(g,detail){
 const steel=tin(0xb6b7b1),satin=tin(0x545d65),graphite=soft(0x161a1d),orange=tin(0xe15a13)
 const red=enamel(0xba3d22,.447,.193),rim=soft(0x2d3136)
 // Reinforced skid plate, central spine and suspension wishbones.
 box(g,0,.045,0,.158,.023,.378,graphite,.011,2)
 box(g,0,.057,0,.191,.019,.207,rim,.009,2)
 for(let s of [-1,1]){
  box(g,s*.103,.054,.005,.029,.013,.188,graphite,.004,1)
  for(let z of [-.069,0,.069])cyl(detail,.064*s,.032,z,.006,.004,steel,7)
 }
 for(let end of [-1,1]){
  const z=.17*end
  box(g,0,.073,z,.074,.062,.088,graphite,.021,2)
  rod(g,[-.149,.071,z],[.149,.071,z],.0079,satin,12)
  for(let sign of [-1,1]){
   for(let k of [-1,1]){
    rod(g,[.036*sign,.061,z+.033*k],[.111*sign,.058,z+.009*k],.0059,graphite,8)
    rod(g,[.051*sign,.089,z+.019*k],[.117*sign,.083,z],.0047,satin,7)
   }
   const pivot=z+.037*end
   rod(g,[.058*sign,.063,z],[.08*sign,.151,pivot],.0082,graphite,9)
   spring(detail,[.089*sign,.148,pivot],[.108*sign,.061,z+.032*end],orange,satin)
   rod(detail,[.073*sign,.151,pivot],[.096*sign,.148,pivot],.0094,steel,11)
   rod(detail,[.096*sign,.148,pivot],[.1*sign,.148,pivot],.0053,satin,6)
   rod(g,[.06*sign,.126,z+.012*end],[.08*sign,.148,pivot],.0067,red,8)
  }
 }
 const bumper=group(g,0,.076,-.243)
 box(bumper,0,0,0,.203,.025,.026,graphite,.008,2)
 box(bumper,0,-.008,-.014,.169,.017,.013,rim,.004,1)
 for(let s of [-1,1]){
  rod(bumper,[.093*s,0,.003],[.087*s,.002,.071],.0088,rim,8)
  rod(bumper,[.084*s,.003,-.012],[.056*s,.036,.007],.0056,graphite,9)
  box(bumper,.073*s,-.012,-.019,.017,.007,.011,red,.002,1)
  rod(g,[.054*s,.076,.188],[.061*s,.073,.24],.0069,rim,9)
  box(g,.079*s,.092,.216,.024,.019,.014,red,.003,1)
 }
 box(g,0,.071,.237,.153,.021,.023,graphite,.006,1)
 const lampCover=lamp(0xffe0af,.736),tail=lamp(0xb11914,.518)
 for(let s of [-1,1]){
  const c=group(g,.057*s,.098,-.239)
  box(c,0,0,0,.044,.024,.007,graphite,.003,1)
  for(let i of [-1,1]){
   cyl(c,.009*i,0,-.004,.008,.005,satin,13).rotation.x=PI*.5
   cyl(c,.009*i,0,-.007,.0058,.002,lampCover,12).rotation.x=PI*.5
  }
  box(g,.042*s,.092,.214,.031,.009,.006,tail,.002,1)
 }
 box(g,0,.094,-.238,.061,.024,.007,rim,.003,1)
 for(let n=-5;n<=5;n++)box(detail,n*.005,.094,-.243,.002,.019,.004,satin)
}

function buggyWing(g,detail){
 const carbon=soft(0x23292c),steel=tin(0x8f9797),red=enamel(0xb63725,.436,.219)
 const lampCap=lamp(0xe49122,.354)
 const wing=group(g,0,.216,.211)
 wing.rotation.x=-.106
 box(wing,0,0,0,.289,.008,.066,carbon,.004,1)
 box(wing,0,.005,.029,.287,.011,.007,carbon,.003,1)
 const signature=plane(wing,0,.0045,-.003,.186,.051,foil('wing'))
 signature.rotation.x=-PI*.5
 for(let s of [-1,1]){
  const foot=s*.071
  box(wing,s*.145,.002,0,.006,.031,.077,red,.003,1)
  box(wing,s*.148,.002,.023,.002,.016,.015,carbon)
  box(wing,foot,-.007,0,.012,.012,.057,steel,.003,1)
  rod(g,[foot,.115,.165],[foot,.209,.187],.006,carbon,8)
  rod(g,[foot,.117,.175],[foot,.212,.233],.0059,carbon,8)
  rod(g,[foot,.149,.186],[foot,.174,.211],.0048,carbon,8)
  for(let z of [-.019,.018])cyl(wing,foot,.0047,z,.0034,.003,steel,8)
  for(let z of [-.157,.147]){
   cyl(detail,.046*s,.143,z,.006,.024,carbon,12)
   cyl(detail,.046*s,.156,z,.005,.003,steel,8)
   pipe(detail,[[s*.054,.156,z],[s*.038,.156,z],[s*.028,.156,z-.006],[s*.026,.156,z+.004],[s*.039,.156,z+.003]],.00147,steel,13,5)
  }
  pipe(detail,[[s*.014,.127,.173],[s*.031,.156,.153],[s*.057,.164,.175],[s*.056,.123,.195]],.0031,s>0?red:carbon,14,6)
 }
 // Finned heatsink and flexible whip antenna.
 box(g,0,.145,.157,.054,.026,.059,carbon,.005,1)
 for(let j=-3;j<=3;j++)box(detail,j*.007,.162,.157,.0033,.018,.054,steel,.001,1)
 const mast=group(g,.082,.136,.114)
 mast.rotation.z=-.171;mast.rotation.x=.271
 cyl(mast,0,.012,0,.006,.035,carbon,9,.004)
 cyl(mast,0,.126,0,.0021,.238,carbon,8,.0015)
 cyl(mast,0,.241,0,.0035,.019,red,9)
 oval(mast,0,.253,0,.005,.007,.005,lampCap,8)
}
function toyCar(parent){
 const obj=group(parent),spin=group(obj),body=group(spin,0,-.228,0)
 const frame=group(body),details=group(body),tyres=[],trim=[details]
 rcShell(frame)
 rcCabin(frame)
 buggyFrame(frame,details)
 buggyWing(frame,details)
 pack(frame);pack(details)
 const shadow=group(obj)
 ao(shadow,0,-.225,0,.553,.819,.71)
 for(let x of [-.148,.148])for(let z of [-.17,.17]){
  buggyTyre(body,x,z,tyres,trim)
  ao(shadow,x,-.225,z,.185,.184,.819)
 }
 const roll=rolling(tyres,.071,true)
 return {obj,step(q,d,t){
  for(let part of trim)part.visible=d<13
  roll(q.speed,t,q.lean,d)
  poseTrick(spin,q,t,shadow,tyres)
 }}
}

export function vehicle(w,q){
 const parent=w.live
 if(q.kind==='tram')return redTram(w)
 if(q.kind==='bus'||q.kind==='car')return motor(w,q)
 if(q.kind==='swing')return swing(parent,q.x)
 if(q.kind==='deck')return board(parent,q.id==='deckB')
 if(q.id==='rc')return toyCar(parent)
}
export function hoop(g,width,color){
 const obj=group(g),rim=mat(color,.35,.2,{emissive:color,emissiveIntensity:.47,transparent:true,opacity:.883})
 for(let s of [-1,1]){
  let leg=group(obj,s*width/2,0,0)
  box(leg,0,width*.29,0,width*.025,width*.58,width*.025,rim)
  box(leg,-s*width*.059,width*.51,0,width*.11,width*.08,width*.021,rim)
 }
 return obj
}
