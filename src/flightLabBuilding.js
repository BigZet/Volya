// Three empty flight rooms. Distances are in the same metres as the
// integrator. Grid and window projections are shaded on the actual floor
// so no second scene, deferred pass or screen-space mirror is needed.
import * as T from 'three'
import {V,PI,TAU,grid,stitch,mesh,group,rod,box,block,mat,flat,ao,pack,textured,plane,ring,cyl,canvasTex,tex,rng} from './geo'
const {cos,sin,abs}=Math
const daylight=flatSky=>flat(flatSky,{toneMapped:false})
const fixed=g=>g.traverse(o=>{if(o.isMesh)o.castShadow=false})
const join=(g,x,y,z,angle=0)=>{const a=group(g,x,y,z);a.rotation.y=angle;return a}
function surface(m,def,inside){
 const cosy=def.id===1,tunnel=def.id===3
 const code=cosy?`
   vec2 room=roomPoint.xz-vec2(24.,0.);
   float edge=min(3.8-abs(room.x),4.8-abs(room.y));
   float ao=.64+.36*smoothstep(-.02,.52,edge);
   float wx=room.x+3.8,wz=room.y-wx*.458;
   float col=abs(mod(wz+1.40,2.80)-1.4);
   float row=abs(mod(wx+.651,1.302)-.651);
   float mullion=abs(mod(wz+.343,.686)-.343);
   float pen=.027+wx*.021;
   float bright=(1.-smoothstep(1.09-pen,1.09+pen,col))*
      (1.-smoothstep(4.02,4.34,abs(wz)))*
      smoothstep(.72,.72+pen*3.,wx)*(1.-smoothstep(5.04,5.04+pen*3.,wx));
   bright*=mix(.45,1.,smoothstep(.0,.034+pen,mullion));
   bright*=mix(.76,1.,smoothstep(.015,.056+pen,row));
   float leaf=.82+.079*sin(room.y*8.6+room.x)*sin(room.x*12.18-room.y)+.07*sin(room.x*5.87+room.y*9.41);
   vec3 tint=vec3(.67,.684,.66)+bright*vec3(1.07,1.028,.815)*leaf;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.472,.294,.158),.314)*tint*ao;
  `:`
   vec2 room=roomPoint.xz;
   float edge=min(${(def.w*.5).toFixed(2)}-abs(room.x),${(def.l*.5).toFixed(2)}-abs(room.y));
   float ao=.54+.46*smoothstep(-.12,1.72,edge);
   float z=${(def.l*.5).toFixed(2)}-room.y;
   float x=abs(room.x);
   vec2 shifted=vec2(room.x,z);
   vec2 du=clamp(fwidth(shifted),vec2(.0001),vec2(1.));
   vec2 cell=abs(fract(shifted+.5)-.5);
   vec2 mark=abs(fract(shifted*.2+.5)-.5)*5.;
   vec2 major=abs(fract(shifted*.1+.5)-.5)*10.;
   float line=1.-min(smoothstep(.002,.006+du.x,cell.x),smoothstep(.002,.006+du.y,cell.y));
   float grid=1.-min(smoothstep(.008,.017+du.x,mark.x),smoothstep(.008,.017+du.y,mark.y));
   float path=1.-smoothstep(.019,.028+du.x,abs(x-${tunnel?'3.0':'5.0'}));
   float strip=1.-smoothstep(.047,.06+du.x,abs(x-${tunnel?'6.36':'15.74'}));
   float date=1.-smoothstep(.021,.034+du.y,major.y);
   float tick=(1.-smoothstep(.009,.015+du.y,cell.y))*step(x,.22+.366*step(mark.y,.25));
   float axis=(1.-smoothstep(.024,.043+du.x,x))*smoothstep(-.031,.02,sin(z*3.14159));
   float blur=1.-smoothstep(.06,.68,max(du.x,du.y));
   float light=(.5+.5*cos(z*${tunnel?'1.570796':'0.6283185'}));
   vec3 coat=${tunnel?'vec3(.029,.069,.083)':'vec3(.147,.229,.274)'};
   float roof=(1.-smoothstep(2.42,5.55,x))*smoothstep(.547,.996,light);
   diffuseColor.rgb=mix(diffuseColor.rgb,coat,${tunnel?'.782':'.756'})*(.784+.134*light+.135*roof)*ao;
   diffuseColor.rgb+=vec3(.6,.81,.82)*(.063*line*blur+.116*grid);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.976,.945),max(path*.87,max(tick,max(axis,date*.72))));
   diffuseColor.rgb=mix(diffuseColor.rgb,${tunnel?'vec3(.054,.695,.771)':'vec3(.969,.407,.085)'},strip);
  `
 const wall=`
   vec3 room=roomPoint.xyz-vec3(${def.x.toFixed(2)},0.,0.);
   float edge=min(${(def.w*.5).toFixed(2)}-abs(room.x),${(def.l*.5).toFixed(2)}-abs(room.z));
   float edgeB=max(${(def.w*.5).toFixed(2)}-abs(room.x),${(def.l*.5).toFixed(2)}-abs(room.z));
   float d=min(room.y,${def.h.toFixed(2)}-room.y);
   float shade=(.73+.27*smoothstep(.026,${cosy?'0.36':'1.9'},edgeB))*(.60+.4*smoothstep(.02,${cosy?'0.36':'1.48'},d));
   ${cosy?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.732,.749,.668),.683)*(.876-.047*room.x);':''}
   diffuseColor.rgb*=shade;
  `
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 roomPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nroomPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
  shader.fragmentShader='varying vec3 roomPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',
   '#include <map_fragment>\n{'+(inside?code:wall)+'}\n')
 }
 m.customProgramCacheKey=()=>'flight-finish-'+def.id+'-'+Number(inside)
 return m
}
function glass(soft=true){
 const pane=tex('fl-window-'+Number(soft),()=>canvasTex(512,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,soft?'#b9dbe5':'#9ed0e0')
  grad.addColorStop(.618,'#f3ffff')
  grad.addColorStop(1,soft?'#c6dabd':'#d7f0ee')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  if(soft){
   const rnd=rng(273)
   c.filter='blur(12px)'
   for(let i=0;i<165;i++){
    const x=rnd()*w,y=h*(1.05-rnd()*.41+.11*sin(x*.02))
    const r=7+rnd()*18
    c.fillStyle=i%3?'#7b9b654d':'#f8f6c43b'
    c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
   }
   c.filter='none'
  }
  const gleam=c.createLinearGradient(0,0,w,h)
  for(const [t,a] of [[0,0],[.28,.13],[.3,.28],[.35,.20],[.36,0],[1,.09]])gleam.addColorStop(t,'rgba(255,255,255,'+a+')')
  c.fillStyle=gleam;c.fillRect(0,0,w,h)
 }))
 return flat(0xffffff,{map:pane,toneMapped:false})
}
function wallGroups(g,def){
 const {w,l}=def
 return [join(g,0,0,-l*.5),join(g,w*.5,0,0,-PI*.5),join(g,0,0,l*.5,PI),join(g,-w*.5,0,0,PI*.5)]
}
function windowFrame(g,x,y,w,h,m,n=3){
 const a=group(g,x,y,0)
 const q=.049
 plane(a,0,0,.014,w,h,m.glass)
 for(const s of [-1,1]){
  box(a,w*.5*s,0,.025,q*1.72,h+.162,.093,m.trim)
  box(a,0,h*.5*s,.03,w+.083,q*1.72,.1,m.trim)
  box(a,w*.5*s,0,.085,q*.63,h+.135,.032,m.shade)
  box(a,0,h*.5*s,.084,w+.117,q*.64,.034,m.shade)
 }
 box(a,0,-h*.5-.029,.129,w+.242,.057,.27,m.oak)
 for(let j=1;j<n;j++){
  const k=w*(j/n-.5)
  box(a,k,0,.036,q*.69,h,.048,m.trim)
  box(a,k-.013,0,.063,.009,h,.012,m.light)
 }
 for(const v of [-.119,.264]){
  box(a,0,h*v,.035,w,q*.689,.051,m.trim)
  box(a,0,h*v+.008,.077,w,.009,.006,m.light)
 }
}
function pavilion(g,def){
 const {w,h,l}=def
 const m={
  wall:surface(textured('white_plaster_02',0xf3eddf,.864,.147),def,false),
  floor:surface(textured('herringbone_parquet',0xfff6e9,.678,.294),def,true),
  trim:mat(0xe5e4d6,.564),shade:mat(0xb7bdad,.73),light:mat(0xfaf5e9,.44),
  sage:mat(0x77968b,.758),inset:mat(0x6a8b7e,.751),dark:mat(0x436d60,.678),
  oak:textured('oak_veneer_01',0xf2d6ae,.621,.325),glass:glass(true)
 }
 block(g,0,-.038,0,w+.142,.076,l+.146,m.floor,2.067)
 box(g,0,h+.054,0,w+.152,.108,l+.192,m.light)
 for(const [index,wall] of wallGroups(g,def).entries()){
  const span=index%2?l:w,panels=index%2?12:10
  block(wall,0,h*.5,-.102,span+.115,h+.032,.204,m.wall,2.9)
  box(wall,0,.357,.008,span,.714,.021,m.inset)
  for(let n=0;n<panels;n++){
   const k=span/panels,x=(n+.5)*k-span*.5
   box(wall,x,.376,.021,k-.119,.451,.017,m.sage)
   for(const s of [-1,1]){
    box(wall,x+k*.5*s,.376,.032,.045,.58,.038,m.sage)
    box(wall,x,.383+s*.26,.027,k-.033,.052,.04,m.sage)
    box(wall,x+s*(k*.5-.046),.377,.036,.011,.484,.02,m.sage)
   }
  }
  for(const [y,t,d,material] of [[.055,.111,.066,m.dark],[.114,.011,.069,m.sage],[.68,.083,.061,m.sage],[.72,.022,.09,m.dark],[.741,.024,.1,m.oak],
    [h-.155,.103,.08,m.trim],[h-.211,.031,.087,m.light],[h-.076,.073,.15,m.light],[h-.018,.033,.183,m.trim]]){
   box(wall,0,y,d*.5,span,t,d,material)
  }
  if(index===3){
   for(const z of [-2.8,0,2.8])windowFrame(wall,z,2.136,2.21,2.319,m)
  }else if(index===0||index===2){
   windowFrame(wall,0,2.423,4.272,1.647,m,6)
   for(const sign of [-1,1]){
    box(wall,sign*2.83,2.214,.024,.125,h-.739,.093,m.trim)
    box(wall,sign*2.83,2.196,.081,.078,h-.815,.021,m.light)
    box(wall,sign*2.83,3.546,.067,.265,.152,.162,m.trim)
   }
  }else{
   for(let n=0;n<4;n++){
    const x=(n-1.5)*2.12
    for(const s of [-1,1]){
     box(wall,x+s*.916,2.215,.024,.038,2.371,.034,m.trim)
     box(wall,x,2.215+s*1.186,.024,1.849,.038,.034,m.trim)
    }
   }
  }
 }
 for(let n=-2;n<=2;n++){
  block(g,0,h-.059,n*1.789,w,.118,.128,m.oak,.69)
  box(g,0,h-.021,n*1.789+.082,w,.041,.039,m.trim)
 }
 pack(g);fixed(g)
}
function stand(scene,def){
 const {span,h,r,z}=def.pole
 const g=group(scene,def.x,0,z)
 const oak=textured('oak_veneer_01',0xd6ac7d,.633,.319)
 const leather=mat(0x312c27,.668),brass=mat(0xc19a5c,.366,.715),nick=mat(0x614325,.514,.654)
 const bark=textured('bark_brown_02',0xc68a50,.814,.641)
 const cols=64,rows=94
 const shell=grid(cols,rows,(u,v)=>{
  const t=TAU*u,taper=.99+.012*cos(v*21)+.014*cos(v*37)
  const radius=taper*r*(1+.029*sin(t*7+v*13)+.022*cos(t*13-v*2.07))
  return {p:[span*(v-.5),cos(t)*radius-r+h,sin(t)*radius],uv:[u*.38,v*5.84]}
 })
 mesh(g,stitch(shell,cols,rows),bark)
 for(const sign of [-1,1]){
  const x=(span*.5-.026)*sign
  block(g,x,.019,0,.184,.038,.585,oak,.361,.011)
  block(g,x,.039,0,.108,.021,.245,oak,.381,.007)
  cyl(g,x,h*.49,0,.032,h-.011,oak,32,.024)
  for(const end of [-1,1]){
   cyl(g,x,.044,end*.074,.008,.008,brass,24)
   box(g,x,.048,end*.074,.0018,.001,.012,nick)
   cyl(g,x,.004,end*.234,.036,.009,leather,28)
  }
  for(const y of [.055,.068,h-.064,h-.051])cyl(g,x,y,0,y<.5?.036:.031,.008,brass,32)
  rod(g,[x-.033,h-r,0],[x+.033,h-r,0],r+.0031,brass,48)
  rod(g,[x-.035,h-r,0],[x+.035,h-r,0],r*.931,nick,48)
  rod(g,[x-.036,h-r,0],[x+.036,h-r,0],r*.796,oak,48)
  ao(g,x,.00088,0,.32,.721,.72)
 }
 const shade=ao(g,0,.001,0,span*1.17,.54,.217)
 shade.position.z=-.119
 pack(g)
}

// Metric stencils share an atlas and a draw call, including wall, floor
// and ceiling signs. The typesetting is local to these test chambers.
function stencils(g,dark=false){
 const rows=8,cols=8,sw=256,sh=192
 const items=Array.from({length:34},(_,i)=>String(i*5).padStart(2,'0'))
 items.push('12','16','24','01','02','03','м','↑','↓','←','→')
 const atlas=tex('fl-measure',()=>canvasTex(sw*cols,sh*rows,c=>{
  c.textAlign='center';c.textBaseline='middle'
  c.font='900 119px Manrope,Arial,sans-serif';c.fillStyle='#ffffff'
  items.forEach((v,i)=>c.fillText(v,sw*(i%cols+.5),sh*(Math.floor(i/cols)+.53),sw*.95))
 }))
 const m=flat(dark?0x224557:0xf0f6ea,{map:atlas,alphaTest:.333,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 return (root,n,x,y,z,size,yaw=0,tilt=0)=>{
  const k=items.indexOf(typeof n==='string'?n:String(n).padStart(2,'0'))
  if(k<0)return
  const geo=new T.PlaneGeometry(size*sw/sh,size),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++){
   uv.setXY(i,((k%cols)+uv.getX(i))/cols,(rows-1-Math.floor(k/cols)+uv.getY(i))/rows)
  }
  const glyph=mesh(root,geo,m,x,y,z)
  glyph.rotation.set(tilt,yaw,0,'YXZ')
  return glyph
 }
}
function terminal(g,def,m,number,end){
 const {w,h}=def,air=def.id===3
 const stop=end?0:Math.floor(def.l/10)*10
 const tone=air?m.cyan:m.orange
 if(air){
  const mat=turbineMaterial()
  plane(g,0,h*.5,.047,w-.414,h-.528,mat)
  for(const k of [-1,1]){
   const x=k*3.63,y=h*.5
   for(const [r,s,t] of [[3.31,.154,m.dark],[3.273,.032,m.cyan],[3.035,.04,m.steel],[2.938,.023,m.ice]]){
    ring(g,x,y,.245,r,s,t,84)
   }
   for(let j=0;j<20;j++){
    const a=TAU*j/20
    const l=join(g,x,y,.106);l.rotation.z=a
    const wing=box(l,1.687,0,0,2.44,.37,.09,m.panel)
    wing.rotation.z=.133
    wing.rotation.x=-.261
   }
   const hub=cyl(g,x,y,.163,.526,.323,m.dark,52,.48)
   hub.rotation.x=PI*.5
   ring(g,x,y,.297,.498,.037,m.steel,43)
   ring(g,x,y,.339,.271,.017,m.cyan,42)
   ring(g,x,y,.351,.061,.03,m.orange,38)
   for(let n=0;n<9;n++){
    const angle=n*PI/9
    rod(g,[x-cos(angle)*3.11,y-sin(angle)*3.11,.36],[x+cos(angle)*3.11,y+sin(angle)*3.11,.36],.021,m.steel,8)
   }
  }
  for(const y of [1.32,h-1.32]){
   for(let j=-5;j<=5;j++){
    box(g,j*1.237,y,.156,.923,.044,.095,j===0?m.orange:m.ice)
   }
  }
 }else{
  for(const s of [-1,1]){
   for(let k=0;k<8;k++){
    const panel=(k+.5)*w/16
    box(g,s*panel,h*.47,.041,w/16-.087,h*.91,.082,k%2?m.panel:m.alt)
    box(g,s*panel,h*.111,.101,w/16-.087,h*.211,.093,m.teal)
   }
   for(const u of [3.87,8.515,13.19]){
    box(g,s*u,h*.5,.22,.21,h,.439,m.steel)
    box(g,s*u,14.4,.458,.061,12.76,.051,m.ice)
   }
   box(g,s*10,h*.5,.095,6.12,h*.547,.16,m.slate)
   number(g,'↑',s*10,12.1,.29,5.8)
   box(g,s*10,6.66,.214,5.55,.085,.033,m.ice)
  }
  box(g,0,10.875,.191,7.218,21.21,.13,m.teal)
  box(g,0,4.87,.304,7.316,.171,.037,m.orange)
  number(g,stop,0,10.019,.279,4.859)
  for(const sign of [-1,1]){
   plane(g,sign*10.47,20.78,.349,12.19,3.966,m.glass)
   for(let n=0;n<=6;n++)box(g,sign*(4.353+n*2.045),20.78,.398,.137,4.011,.104,m.steel)
  }
 }
 for(const s of [-1,1]){
  const x=s*(w*.5-.588)
  for(let y=1;y<h;y++){
   const major=y%5===0
   box(g,x,y,air?.415:.519,major?.742:.319,major?.075:.037,.031,major?tone:m.ice)
   if(major)number(g,y,x-s*.803,y,air?.433:.531,.681)
  }
 }
}
function turbineMaterial(){
 const t=tex('fl-turbine',()=>canvasTex(512,512,(c,w,h)=>{
  c.fillStyle='#13202a';c.fillRect(0,0,w,h)
  c.strokeStyle='#4a6066';c.lineWidth=1.45
  for(let j=-1;j<25;j++)for(let i=-1;i<17;i++){
   const x=i*32+(j%2?16:0),y=j*24
   c.beginPath()
   for(let k=0;k<6;k++){
    const angle=(k+.5)*PI/3
    c[k?'lineTo':'moveTo'](x+17.15*cos(angle),y+15.79*sin(angle))
   }
   c.closePath();c.stroke()
  }
 }))
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(8,6)
 return flat(0x9caebe,{map:t})
}
function hall(g,def){
 const {w,h,l}=def,air=def.id===3
 const m={
  wall:surface(textured('concrete_floor_02',air?0x536372:0x9abcca,.781,.311),def,false),
  floor:surface(textured('concrete_floor_02',air?0x405e6e:0x94b9ca,air?.629:.732,.108),def,true),
  steel:mat(air?0x607986:0x476579,.471,.314),dark:mat(air?0x26373e:0x294452,.566,.285),
  trim:mat(air?0x42565b:0xc2d6d5,.61,.12),slate:mat(air?0x253d4a:0x1b4e63,.537,.215),
  panel:mat(air?0x364c59:0xbbcec9,.687,.115),alt:mat(air?0x2d4556:0xb8c9cd,.697,.145),
  teal:mat(air?0x1c313d:0x337481,.614,.144),ice:daylight(0xe6fcff),cyan:daylight(0x87f6ee),orange:daylight(0xf6a548),glass:glass(false)
 }
 block(g,0,-.091,0,w+.123,.182,l+.127,m.floor,air?3.14:6.62)
 box(g,0,h+.066,0,w+.132,.132,l+.26,m.alt)
 const number=stencils(g)
 const walls=wallGroups(g,def)
 for(const [k,wall] of walls.entries()){
  const span=k%2?l:w
  block(wall,0,h*.5,-.137,span+.16,h+.045,.274,m.wall,5.17)
  if(k%2===0){terminal(wall,def,m,number,k===2);continue}
  const bay=air?4:10
  for(let j=0;j<l/bay;j++){
   const x=-l*.5+(j+.5)*bay
   const top=air?9.6:18.9
   box(wall,x,h*.5,.03,bay-.179,h-.26,.061,j%2?m.alt:m.panel)
   box(wall,x,air?2.621:3.14,.097,bay-.281,air?4.656:5.74,.083,m.teal)
   if(air){
    for(let n=0;n<4;n++){
     box(wall,x,5.311+.857*n,.103,bay-.428,.732,.081,n%2?m.slate:m.teal)
     box(wall,x,5.679+.857*n,.169,bay-.489,.026,.037,m.cyan)
    }
    for(const y of [.391,4.744,h-1.11])box(wall,x,y,.182,bay-.31,.058,.032,m.ice)
    for(let q=0;q<7;q++)box(wall,x+(q-3)*.466,1.035,.164,.077,.367,.046,m.steel).rotation.z=.339
   }else{
    plane(wall,x,top,.123,bay-.499,6.415,m.glass)
    for(let p=-3;p<=3;p++)box(wall,x+p*1.441,top,.206,.081,6.539,.121,m.steel)
    for(const offset of [-3.23,0,3.23])box(wall,x,top+offset,.208,bay-.399,.112,.127,m.steel)
    box(wall,x,7.18,.091,bay-.254,1.04,.113,m.trim)
    box(wall,x,7.66,.169,bay-.367,.155,.037,m.orange)
    box(wall,x,11.24,.102,bay-.311,4.868,.094,m.trim)
    for(const edge of [-1,1]){
     box(wall,x+edge*4.454,11.24,.212,.118,5.54,.034,m.slate)
     box(wall,x+edge*2.743,11.24,.199,1.036,.14,.037,m.dark)
    }
   }
   const end=x-bay*.5
   if(j===0)continue
   box(wall,end,h*.5,.173,air?.149:.289,h,.343,m.dark)
   box(wall,end,h*.5,.348,air?.094:.192,h,.063,m.steel)
   const marker=air?.36:.504
   for(let i=1;i<h;i++){
     const major=i%5===0
     box(wall,end,i,marker,major?.506:.181,major?.081:.034,.036,major?m.orange:m.ice)
     if(major&&(!air||j%2===0))number(wall,i,end+.579,i,marker+.021,air?.463:.659)
   }
  }
  for(const y of [.111,h-.268])box(wall,0,y,.169,l,.19,.298,m.dark)
 }
 const bay=air?4:10
 for(let j=1;j<l/bay;j++){
  const z=l*.5-j*bay
  box(g,0,h-.158,z,w,.314,air?.183:.289,m.dark)
  box(g,0,h-.328,z,w,.057,.195,m.steel)
  for(const s of [-1,1]){
   const x=s*(w*.5-.338)
   const q=air?.796:2.081
   rod(g,[x,h-q,z],[x-s*q,h-.195,z],air?.081:.146,m.steel,6)
   box(g,s*w*.326,h-.371,z,w*.247,.038,.187,m.ice)
  }
 }
 for(const s of [-1,1]){
  for(const q of [.162,.416]){
   const x=s*w*q
   box(g,x,h-.074,0,.617,.131,l,m.steel)
   box(g,x,h-.155,0,.304,.041,l,air?m.cyan:m.ice)
  }
  if(air){
   for(const y of [.102,h-.452]){
    for(const k of [6.982,7.324]){
     box(g,s*k,y,0,.085,.116,l,m.cyan)
     box(g,s*(k+.083),y-.049,0,.134,.111,l,m.dark)
    }
   }
  }
 }
 if(!air){
  for(let j=0;j<l/10;j++){
   const z=l*.5-(j+.5)*10
   plane(g,0,h-.011,z,8.16,9.643,m.glass).rotation.x=PI*.5
   for(let i=-2;i<=2;i++)box(g,i*1.613,h-.103,z,.13,.115,9.73,m.trim)
   for(let i=-1;i<=1;i++)box(g,0,h-.103,z+i*2.449,8.29,.115,.14,m.steel)
  }
 }
 for(let z=10;z<l;z+=10){
  for(const s of [-1,1]){
   const x=s*(air?4.331:6.841)
   number(g,z,x,.006,l*.5-z+.964,air?1.132:1.75,0,-PI*.5)
   number(g,z,x,.006,l*.5-z-.964,air?1.132:1.75,PI,-PI*.5)
   const wall=walls[s>0?1:3]
   // The centre mark on each plate is on the same station as the two
   // stencils straddling its floor stripe. Keep the plate over the rib.
   const center=s*(l*.5-z),y=air?2.913:2.581
   const width=air?2.44:4.92,depth=air?.433:.526
   box(wall,center,y,depth-.037,width,air?1.64:3.37,.092,m.slate)
   box(wall,center,y-(air?.873:1.757),depth,.061,air?.244:.391,.041,air?m.cyan:m.orange)
   number(wall,z,center,y,depth+.025,air?1.82:3.488)
   const push=air?1.417:2.47
   number(g,'↑',s*push,.005,l*.5-z+4.9,air?.971:1.693,0,-PI*.5)
  }
 }
 pack(g);fixed(g)
}
export function buildFlightRoom(scene,def){
 const building=group(scene,def.x)
 if(def.id===1){pavilion(building,def);stand(scene,def)}
 else hall(building,def)
 return building
}
