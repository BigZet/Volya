import * as T from 'three'
import {ao,box,C,cyl,flat,group,imageTex,mat,mesh,mix,oval,pack,PI,plane,rng,rod,TAU,tint,V} from './geo'
import {circ,curved,profile,tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {ironwork} from './nevaGround'
import {scenery} from './worldProps'

// The rain layer lives on the same surface as the boards. Trace only the
// shape of the nearby ironwork. No reflection pass or framebuffer readback.
function boards(w,m){
 const plank=m.wood.clone()
 plank.userData.shared=false
 plank.normalScale.set(.427,.43)
 const grade=imageTex('textures/concrete_floor_02D.webp')
 const guard=ironwork(m).map
 const hours={value:new T.Vector3(1,1,1)},nightFloor=V(.086,.111,.198)
 w.tick(()=>{const evening=w.dusk||0,n=w.night||0;hours.value.set(1-.859*n,1-.234*evening-.837*n,1-.339*evening-.743*n).max(nightFloor)})
 plank.onBeforeCompile=s=>{
  s.uniforms.deckStain={value:grade}
  s.uniforms.deckSky=hours
  s.uniforms.deckRail={value:guard}
  s.vertexShader='varying vec3 pSill;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    pSill=(modelMatrix*vec4(position,1.)).xyz;
  `)
  s.fragmentShader='varying vec3 pSill;uniform sampler2D deckStain,deckRail;uniform vec3 deckSky;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 l=pSill.xz;
     vec2 broad=l*vec2(.317,.131);
     float baseDamp=texture2D(deckStain,broad).r;
     float grainDamp=texture2D(deckStain,l*vec2(1.883,.719)).g;
     float flow=.591*baseDamp+.151*grainDamp+.036;
     flow+=.036*sin(7.37*l.y+2.011*l.x+cos(12.741*l.x));
     float rain=1.-smoothstep(.052,.187,flow);
     float shelter=1.-smoothstep(21.871,25.054,l.y);
     rain*=shelter;
     float lip=max(smoothstep(23.631,25.191,l.y),smoothstep(3.302,3.751,abs(l.x+.07)));
     float foot=1.-smoothstep(.014,.227,length(l-vec2(.9877,20.4337)));
     foot+=1.-smoothstep(.014,.227,length(l-vec2(2.6723,21.2263)));
     float fence=.226*exp(-4.411*abs(l.y-19.845))*smoothstep(1.04,1.271,abs(l.x+.07));
     float dampShade=1.-.283*rain-.347*lip-.427*foot-fence;
     diffuseColor.rgb*=vec3(1.116,1.162,1.207)*max(.17,dampShade);
   `)
   .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=mix(.591,.121,pow(rain,.793));
   `)
   .replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec3 upDir=mat3(viewMatrix)*vec3(0.,1.,0.);
     normal=normalize(mix(normal,upDir,.86*rain));
   `)
   .replace('#include <opaque_fragment>',`
     if(rain>.026){
       vec3 view=normalize(pSill-cameraPosition);
       vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
       vec3 ray=reflect(view,nWorld);
       float grazing=clamp(1.+view.y,0.,1.);
       vec3 glowSky=mix(vec3(.513,.591,.65),vec3(.761,.793,.81),smoothstep(.09,.58,ray.y));
       float mural=0.;
       if(ray.z<-.001){
         vec3 front=pSill+ray*(19.834-pSill.z)/ray.z;
         float x=front.x+.062,y=front.y-13.;
         float trim=abs(x);
         if(trim>1.235&&trim<3.677){
          vec2 uv=vec2((x-(x>0.?2.455:-2.455))/2.432+.5,(y-.5056)/.7447+.5);
          float base=textureLod(deckRail,uv,2.413).a;
          mural=base*smoothstep(.117,.147,y)*(1.-smoothstep(.864,.891,y));
          mural=max(mural,float(abs(y-.869)<.027||abs(y-.125)<.025));
          if(min(abs(trim-1.239),abs(trim-3.671))<.039&&y<.951)mural=1.;
         }
         // Light façades and roof profiles across the street.
         vec3 farWall=pSill+ray*(-17.58-pSill.z)/ray.z;
         float skylight=smoothstep(17.717,19.107,farWall.y);
         float tile=fract((farWall.x+4.383)*.327);
         float pane=smoothstep(.137,.213,tile)*(1.-smoothstep(.663,.739,tile));
         float wall=1.-smoothstep(.01,.21,abs(fract(farWall.y*.297)-.514));
         vec3 color=mix(vec3(.376,.303,.266),vec3(.081,.109,.136),pane*wall);
         glowSky=mix(color,glowSky,skylight);
       }
       glowSky=mix(glowSky,vec3(.021,.034,.041),mural*.87);
       float strength=(.021+.421*pow(grazing,3.167))*rain;
       outgoingLight=mix(outgoingLight,glowSky*deckSky,strength);
     }
     #include <opaque_fragment>
   `)
 }
 plank.customProgramCacheKey=()=>'after-rain/terrace'
 return plank
}
function fading(m){
 if(m.deckShadow)return m.deckShadow
 const map=tile('neva/terrace/contact',(c,w)=>{
  let fade=c.createRadialGradient(.5*w,.5*w,0,.5*w,.5*w,.5*w)
  fade.addColorStop(0,'rgba(14,21,28,.766)')
  fade.addColorStop(.37,'rgba(28,28,30,.527)')
  fade.addColorStop(.7,'rgba(24,15,10,.259)')
  fade.addColorStop(1,'rgba(18,16,8,0)')
  c.fillStyle=fade;c.fillRect(0,0,w,w)
 },128)
 m.deckShadow=flat(0xffffff,{map,transparent:true,depthWrite:false,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 m.deckShadow.userData.shadow=false
 return m.deckShadow
}
function battens(w,m){
 const q=new Panorama(),next=rng(3297)
 const oak=boards(w,m)
 const darkness=0x4d4034
 const start=-3.8135,end=3.6735,length=7.302,z0=19.735,z1=z0+length
 const n=44,pitch=(end-start)/n
 // Individual scanned boards cropped inside the original shadow gutters.
 // Small raised edges and recessed sides follow the natural grain.
 const ranges=[[55,119],[139,202],[225,290],[310,375],[396,460],[482,546],
 [567,631],[651,716],[737,800],[823,887],[908,973]]
 const nail=new Panorama()
 for(let i=0;i<n;i++){
  const x=start+(i+.5)*pitch
  const hue=C(0xc7c0af).multiplyScalar(.839+.316*next())
  const width=pitch-(.0051+.0014*next())
  const chunk=1+Math.floor(next()*4)
  const spans=[z0,z0+chunk*1.113,z1]
  for(let j=0;j<2;j++){
   const a=spans[j]+.0021,b=spans[j+1]-.0021,d=b-a,z=(a+b)*.5
   const [u,v]=ranges[(i+7*j+Math.floor(next()*6))%ranges.length],low=next()
   const h=.004+next()*.00183
   const high=low+d*(.373+.116*next())
   const color=hue.clone().multiplyScalar(.965+next()*.069)
   const U=(next()<.5?[u,v]:[v,u]).map(t=>t/1024)
   const l=x-width*.5,r=x+width*.5,y=13-next()*.0019
   const side=(shade)=>color.clone().multiplyScalar(shade)
   q.floor(x,y,z,width-.0043,d,oak,color,[U[0],low,U[1],low,U[1],high,U[0],high])
   for(let sign of [-1,1]){
    let outer=x+sign*width*.5,inner=outer-sign*.00215
    let a0=[outer,y-h,a],a1=[outer,y-h,b],a2=[inner,y,b],a3=[inner,y,a]
    if(sign>0)q.quad(m.cast,side(.509),a0,a1,a2,a3)
    else q.quad(m.cast,side(.527),a3,a2,a1,a0)
   }
   q.box(x,y-h-.018,z,width,.036,d,m.cast,darkness,39)
   // Screws are small enough to leave the bird's footing level.
   if(a<25.1)for(let sign of [-1,1]){
    const X=x+sign*width*.288+(next()-.5)*.006
    const Z=a+.056+next()*.007
    nail.pole([X,y-.004,Z],[X,y+.0008,Z],.008,m.cast,0x523d2c,7,.0065,true)
    nail.pole([X,y+.0009,Z],[X,y+.0013,Z],.0047,m.cast,0x776959,7,.0045,true)
    nail.cloneAt(X,Z,next()*PI).box(0,y+.00148,0,.0069,.0003,.0013,m.cast,0x261f1b,8)
   }
  }
 }
 q.box(-.07,12.959,23.386,7.487,.031,7.302,m.cast,0x302925,63)
 for(let [x,z] of [[-3.733,19.834],[-1.301,19.834],[1.176,19.834],[3.61,19.834],[-3.761,22.584],[3.642,22.584],[.9877,20.4337],[2.6723,21.2263]]){
  q.floor(x,13.0011,z,.411,.429,fading(m),0xffffff,coords())
 }
 q.flush(w.scene,{name:'Дощатая терраса дома № 17',w,distance:65,cast:true})
 nail.flush(w.scene,{name:'Шляпки саморезов',w,distance:8,cast:false})
}


function fallenLeaves(w,m){
 const q=new Panorama(),next=rng(2229)
 const paper=mat(0xffffff,.481,.027,{vertexColors:true,side:T.DoubleSide})
 const amber=[0xb18536,0xb25525,0xcf7934,0x79633e,0xa65c28,0x9a772c,0x956840]
 function single(x,z,size,heading,stem=true){
  const s=q.cloneAt(x,z,heading),color=C(amber[Math.floor(next()*amber.length)])
  const rise=next()**1.231
  const base=13.0032+next()*.004
  const pivot=s.point(0,base+.003,-size*.401)
  const points=[[0,-.399],[.211,-.466],[.163,-.37],[.378,-.331],[.328,-.29],[.471,-.211],[.437,-.147],[.383,-.111],[.304,-.134],[.361,-.037],[.231,-.069],[.388,.191],[.361,.216],[.407,.312],[.274,.307],[.233,.364],[.209,.217],[.163,.31],[.114,.249],[.111,.413],[.082,.397],[.032,.57],[0,.671]]
  const world=(u,v,sign)=>{
   let offset=size*v
   const curl=size*(rise*.241+.017)*(Math.abs(u)*1.3+.204*v+.083*Math.cos(14*v+sign))
   return s.point(size*u*sign,base+Math.max(0,curl),offset)
  }
  for(let side of [-1,1]){
   let a=pivot
   for(let j=1;j<points.length;j++){
    const b=world(...points[j],side)
    if(j>1)q.quad(paper,color,pivot,a,b,null,null,[.459,.812+next()*.376,.627+next()*.478])
    if([5,13,22].includes(j))q.pole(pivot,b,size*.0051,m.cast,0x8e6c32,4,size*.002)
    a=b
   }
  }
  if(stem)s.pole([0,base+.003,-size*.381],[size*.037,base+.001,-size*.817],size*.009,m.cast,0x78441f,4,size*.006)
  s.floor(0,13.0001,0,size*1.297,size*1.371,fading(m),0xffffff,coords())
 }
 // Scattered in small windrows, leaving the centre of the passage open.
 for(let [x,z,a,l] of [[-.446,21.382,.64,.166],[.617,21.121,-.874,.112],[-.91,20.51,2.139,.141],[-1.406,21.137,.546,.151],[1.079,22.044,.44,.126],[.198,20.223,.42,.089]])single(x,z,l,a)
 for(let [x,z,amount] of [[-1.877,20.029,6],[1.997,20.414,4],[-2.741,21.883,5],[3.3,23.918,5],[-2.927,24.531,3],[1.181,23.091,3],[2.582,22.462,2]]){
  for(let j=0;j<amount;j++){
   let u=x+(next()-.5)*.926,v=z+(next()-.5)*.621
   if(v<19.871||u>3.636)continue
   single(u,v,.056+next()*.109,next()*TAU,j%5!==0)
  }
 }
 q.flush(w.scene,{w,distance:13,cast:false,name:'Опавшие кленовые листья'})
}

function sillBox(w,m){
 const x=-2.186,z=19.614,y=13.343,width=1.44
 const q=new Panorama(),p=q.cloneAt(x,z)
 const verdigris=0x477676,tin=0x8caaa2,deep=0x315454,brass=0xb69b65
 for(let s of [-1,1]){
  const u=s*.521
  // Clamps wrap around the upright at the back of the hanging trough.
  p.box(u,y+.041,-.04,.064,.041,.455,m.cast,deep)
  p.box(u,y+.301,.176,.061,.558,.033,m.cast,verdigris)
  p.box(u,y+.568,.227,.061,.036,.141,m.cast,verdigris)
  p.box(u,y+.519,.29,.061,.128,.026,m.cast,deep)
  p.box(u,y+.489,.314,.034,.038,.024,m.cast,tin)
  p.pole([u,y+.067,-.222],[u,y+.301,.159],.019,m.cast,verdigris,7)
  p.pole([u,y+.492,.319],[u,y+.492,.336],.009,m.cast,brass,8,.009,true)
  p.box(u,y+.179,-.167,.059,.253,.017,m.cast,deep)
 }
 const basket=0x667f73
 p.box(0,y+.161,0,width,.204,.341,m.sheet,basket)
 p.box(0,y+.097,0,width+.022,.017,.352,m.cast,deep)
 p.box(0,y+.241,0,width+.032,.054,.363,m.cast,verdigris)
 p.box(0,y+.272,0,width+.048,.014,.373,m.cast,brass)
 p.box(0,y+.279,0,width-.042,.016,.313,m.fresh,0x4e3327)
 for(let k=-8;k<=8;k++)p.box(.08*k,y+.158,.172,.012,.107,.011,m.cast,tin)
 // Several types of shoots spill over the rail. All are non-solid.
 const geranium=[],roses=[],next=rng(38431)
 for(let j=-2;j<=2;j++){
  let u=x+j*.277,z1=z+(next()-.5)*.114
  let scale=.731+next()*.352
  geranium.push([u,y+.264-.166*scale,z1,next()*TAU,scale])
  if(j%2===0)roses.push([u,y+.227,z1+.046,next()*TAU,.431+next()*.167])
 }
 scenery(w,'Geranium',geranium,{distance:26,wind:.011,tag:'Подвесные ящики',include:o=>o.material.name==='alley_leaves'})
 scenery(w,'Rose',roses,{distance:28,wind:.019,tag:'Цветы у лестницы'})
 q.flush(w.scene,{name:'Ящик на перилах',distance:39,w})
}
export function housePorch(w,m){
 battens(w,m)
 fallenLeaves(w,m)
 sillBox(w,m)
}

function roofingGuide(){
 const tex=tile('neva/stroll/front',(c,W,H)=>{
  c.fillStyle='#174145';c.fillRect(0,0,W,H)
  c.fillStyle='#132528';c.fillRect(0,0,14,H)
  c.strokeStyle='#bd9555';c.lineWidth=2;c.strokeRect(28,19,W-47,H-38)
  c.strokeStyle='#63847e';c.lineWidth=3;c.beginPath();c.moveTo(16,0);c.lineTo(16,H);c.stroke()
  c.lineWidth=1;c.strokeRect(32,23,W-55,H-46)
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 42px Georgia';c.fillStyle='#efdfbc'
  c.fillText('Петербург',W/2+7,85,301)
  c.font='italic 35px Georgia';c.fillStyle='#cbab6d'
  c.fillText('с высоты',W/2+7,127)
  c.font='bold 12px Georgia';c.fillStyle='#eacf98'
  c.fillText('Д В О Р Ы   •   М О С Т Ы   •   К Р Ы Ш И',W/2+7,174)
  const pc=W*.5
  const next=rng(581)
  c.fillStyle='#a08349'
  for(let i=0;i<8;i++){
   let x=36+i*39,y=346+next()*54
   c.fillRect(x,y,39,411-y)
   c.beginPath();c.moveTo(x-2,y+2);c.lineTo(x+12,y-14);c.lineTo(x+27,y-14);c.lineTo(x+41,y+2);c.fill()
   c.fillStyle='#273e40'
   for(let j=0;j<3;j++)c.fillRect(x+4+j*11,y+7,5,10)
   c.fillStyle='#a08349'
  }
  c.fillStyle='#d1b777'
  c.beginPath();c.ellipse(pc,325,61,73,0,PI,TAU);c.fill()
  c.fillRect(pc-72,325,144,11)
  c.fillRect(pc-12,236,24,24)
  c.beginPath();c.arc(pc,237,13,PI,TAU);c.fill()
  c.fillRect(pc-1,210,2,19)
  c.fillRect(pc-7,215,14,2)
  c.strokeStyle='#415758';c.lineWidth=1.7
  for(let j=1;j<=4;j++){
   c.beginPath();c.ellipse(pc,325,12*j,73,0,PI,TAU);c.stroke()
  }
  for(let j=0;j<11;j++)c.fillRect(pc-62+12*j,335,7,66)
  c.fillRect(pc-76,382,152,9)
  c.fillRect(pc-81,398,162,9)
  c.fillStyle='#203c40';c.fillRect(38,410,315,42)
  c.fillStyle='#c5975f'
  for(let j=0;j<71;j++){
   let x=38+303*next(),y=414+33*next()
   c.fillRect(x,y,5+next()*12,1)
  }
  c.font='italic 18px Georgia'
  c.fillText('Путеводитель по островам',pc+7,479)
  c.fillText('№  17',pc+7,511)
  c.fillStyle='#fdebc9'
  for(let j=0;j<593;j++){
   let x=next()*W,y=next()*H
   if(Math.min(x,W-x,y,H-y)>23)continue
   c.globalAlpha=next()*.753;c.fillRect(x,y,1+next()*2,1+next()*2)
  }
 },384,576)
 return mat(0xffffff,.586,.028,{map:tex})
}
function coffee(){
 const t=tile('neva/cafe/foam',(c,W)=>{
  let next=rng(731)
  const fade=c.createRadialGradient(116,111,31,125,128,129)
  fade.addColorStop(0,'#513123');fade.addColorStop(.57,'#341a0e')
  fade.addColorStop(.87,'#632d13');fade.addColorStop(1,'#be8750')
  c.fillStyle=fade;c.fillRect(0,0,W,W)
  for(let j=0;j<951;j++){
   let a=next()*TAU,r=123-next()**4*51
   c.fillStyle=j%7===0?'#fff3bd':'#c89358'
   let x=128+r*Math.sin(a),y=128+r*Math.cos(a)
   c.globalAlpha=.24+.431*next()
   c.beginPath();c.arc(x,y,.517+next()**3*2.886,0,TAU);c.fill()
  }
 },256)
 return mat(0xffffff,.233,.261,{map:t})
}
function breakfast(w,m){
 const g=w.chunk(),x=-2.186,z=23.426,y=13.631
 const table=group(g,x,y,z),dishes=group(table,.103,0,.063)
 const china=mat(0xe5eee9,.237,.036),blue=mat(0x13376c,.294,.127),copper=mat(0xceac70,.297,.779)
 ao(g,x,y+.0011,z,.512,.458,.239)
 ao(table,.103,.0018,.063,.239,.239,.81)
 profile(dishes,0,0,0,[[.001,.002],[.049,.002],[.077,.009],[.09,.011],[.088,.015],[.064,.008],[.033,.007],[.001,.007]],china,36)
 circ(dishes,0,.014,0,.088,.0016,copper,36)
 circ(dishes,0,.011,0,.076,.0013,blue,32)
 profile(dishes,0,.007,0,[[.001,.001],[.029,.001],[.031,.006],[.04,.016],[.048,.039],[.051,.078],[.054,.086],[.051,.087],[.048,.082],[.046,.056],[.036,.026],[.001,.013]],china,42)
 circ(dishes,0,.093,0,.052,.0017,copper,39)
 circ(dishes,0,.084,0,.0514,.0019,blue,36)
 circ(dishes,0,.036,0,.0449,.0019,blue,36)
 curved(dishes,[[.049,.082,0],[.073,.085,0],[.083,.071,0],[.075,.049,0],[.042,.03,0]],.0045,china,22,8)
 const liquid=mesh(dishes,new T.CircleGeometry(.0485,42),coffee(),0,.0811,0)
 liquid.rotation.x=-PI*.5
 for(let j=0;j<9;j++){
  let a=j*TAU/9,bud=group(dishes,0,.058,0)
  bud.rotation.y=a
  oval(bud,0,0,.0493,.0047,.005,.0015,blue,7)
  for(let i=0;i<5;i++){
   let b=TAU*i/5,t=i%2?blue:mat(0x3056a1,.334,.16)
   let o=oval(bud,Math.cos(b)*.0091,Math.sin(b)*.0091,.0483+Math.sin(b)*.0019,.0056,.0029,.0014,t,6)
   o.rotation.z=b
  }
 }
 const book=group(table,-.119,.002,.004)
 book.rotation.y=2.939
 box(book,0,.009,0,.141,.016,.213,0xeee1be,.0014)
 for(let h of [.001,.019])box(book,0,h,0,.147,.002,.218,0x1f4346,.0009)
 box(book,-.07,.01,0,.008,.02,.217,0x2d4947,.004)
 plane(book,0,.02018,0,.145,.217,roofingGuide()).rotation.x=-PI/2
 box(book,.036,.008,.115,.014,.001,.041,0xa95335,.0004)
 ao(table,-.119,.0019,.004,.304,.406,.741)
 const spoon=group(table,.137,.005,-.061)
 spoon.rotation.y=1.147
 oval(spoon,0,.011,.061,.014,.0044,.021,m.steel||copper,11)
 curved(spoon,[[0,.007,.047],[0,.012,.036],[0,.009,.024],[0,.003,-.045],[0,.002,-.081]],t=>.0021+.0019*t,copper,14,7)
 pack(g)
 const point=V(x,y,z)
 w.tick((t,dt,s,p)=>{g.visible=p.distanceToSquared(point)<18*18})
}
export function roofFurniture(w,m,x,y,z){
 scenery(w,'Bench',[{x,y:y+.004,z,ry:PI,sx:.899,sy:.913,sz:.841,color:0xe7ceaa}],{distance:36,tag:'Скамейка на террасе'})
 scenery(w,'Marble',[{x:-2.186,y,z:23.426,sx:1.323,sy:.841,sz:1.323}],{distance:41,tag:'Столик на террасе'})
 breakfast(w,m)
}
