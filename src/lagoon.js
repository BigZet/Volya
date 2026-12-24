import * as T from 'three'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {ao,block,box,C,cyl,flat,glow,grid,group,imageTex,mat,mesh,mix,oval,PI,plane,ring,rng,rod,stitch,TAU,textured,tint,V} from './geo'
import {bolt,circ,cloth,curved,disk,particles,profile,smooth,tile} from './details'
import {Panorama,coords} from './nevaMesh'
import {enamel} from './nevaSigns'
import {scenery} from './worldProps'
import {loadCharacter} from './worldActors'
import {porch,postMaterials} from './canopyPost'
import {liana} from './jungleWood'
import {surf,noise} from './land'

function pier(w,q,m){
 const camp=3.5,deck=1.109
 // Field platform and the landing are supported separately, connected
 // by steps which descend towards the tidal channel.
 porch(w,q,m,-38.518,-33.417,56.193,63.412,camp,36,621)
 for(let x of [-38.329,-33.606])for(let z of [56.358,59.112,63.254]){
  let y=w.rawTerrain(x,z)-.381
  q.pole([x,y,z],[x,camp-.062,z],.163,m.timber,0xac9276,9,.137,true)
  w.hit(x,(y+camp)*.5,z,.249,camp-y,.249)
 }
 for(let i=0;i<14;i++){
  let x=-33.417+(i+.5)*.28,y=camp-(i+1)*(camp-deck)/14
  q.box(x,y-.047,61.04,.271,.094,1.709,m.plywood,i%3===2?0xc39c71:0xdcbb92)
  w.hit(x,y-.087,61.04,.283,.174,1.697)
  for(let z of [60.332,61.742]){
   q.pole([x,y,z],[x,y+.004,z],.018,m.steel,0x4e4839,8,.016,true)
  }
 }
 for(let z of [60.327,61.748]){
  q.pole([-33.504,3.263,z],[-29.463,.919,z],.081,m.plywood,0xb68c5e,7)
  q.pole([-33.551,4.351,z],[-29.383,1.909,z],.047,m.plywood,0xbb9d71,9)
  for(let j=0;j<=3;j++){
   const t=j/3,x=mix(-33.551,-29.383,t),y=mix(4.351,1.909,t)
   q.pole([x,y-1.317,z],[x,y+.056,z],.064,m.timber,0xbb9769,8,.059,true)
   w.hit(x,y-.57,z,.103,1.22,.103)
  }
 }
 function dock(x0,x1,z0,z1,n){
  const span=x1-x0,step=span/n
  for(let j=0;j<n;j++){
   const x=x0+step*(j+.5)
   q.box(x,deck-.047,(z0+z1)*.5,step-.016,.094,z1-z0,m.plywood,j%4===0?0xab8c69:0xddbb95)
   for(let z of [z0+.111,z1-.111])q.pole([x,deck+.004,z],[x,deck,z],.013,m.steel,0x55514b,7,.013,true)
  }
  for(let z of [z0+.114,z1-.114])q.box((x0+x1)*.5,deck-.177,z,span,.199,.108,m.plywood,0xa98351)
  w.hit((x0+x1)*.5,deck-.146,(z0+z1)*.5,span,.292,z1-z0)
 }
 dock(-29.497,-23.981,60.018,62.023,26)
 dock(-23.981,-21.171,58.232,63.824,13)
 for(let [x,z] of [[-29.395,60.128],[-29.395,61.928],[-27.776,60.126],[-27.776,61.907],[-25.581,60.128],[-25.581,61.907],[-23.881,60.131],[-23.881,61.907],
  [-23.872,58.337],[-21.283,58.337],[-21.283,63.704],[-23.872,63.704]]){
  const top=x>-25.713?1.738:1.276
  q.pole([x,-2.677,z],[x,top,z],.16,m.timber,0xb5976d,10,.119,true)
  w.hit(x,top*.5,z,.197,top,.197)
  for(let j=0;j<5;j++)circ(w.g,x,top-.182+j*.027,z,.123,.018,j%2?0x956134:0xc28a51,16).rotation.y=.073*Math.sin(x+j)
  q.pole([x,top-.017,z],[x,top-.011,z],.127,m.steel,0x453526,13,.123,true)
  q.pole([x,top-.003,z],[x,top+.011,z],.045,m.steel,0x433c33,9,.031,true)
  q.pole([x,.153,z],[x,.45,z],.166,m.timber,0x5b493a,8,.141,true)
  w.perch([x-.041,top,z],[x+.041,top,z],'Столбик причала')
 }
 w.perch([-23.67,deck,63.714],[-21.484,deck,63.714],'Тёплый причал')
 w.perch([-21.316,deck,59.029],[-21.316,deck,62.873],'Тёплый причал')
 const prop=(id,sites,d=35)=>scenery(w,id,sites,{distance:d})
 prop('Trout',[[-23.225,deck,58.933,-1.241,1.022]])
 prop('Cooler',[[-22.299,deck,58.788,-.089,1.123]])
 prop('Net',[[-22.179,deck+.003,63.265,1.289,1.104]])
 prop('Rope',[[-23.39,deck+.003,63.286,.071,1.157]])
 w.hit(-22.301,deck+.242,58.792,.837,.484,.519)
 w.hit(-23.225,deck+.145,58.933,.301,.289,.281)
 for(let [x,z,a,b] of [[-23.225,58.933,.717,.69],[-22.287,58.792,1.72,1.118],[-23.373,63.317,.961,.971],[-22.191,63.265,1.387,.794]]){
  ao(w.g,x,deck+.003,z,a,b,.529)
 }
 // Slightly sun-bleached rope rail on the shallow lee side.
 curved(w.g,[[-23.881,1.613,60.131],[-24.632,1.364,60.776],[-25.58,1.612,60.128]],.023,0xbf975f,16,5)
}
function shelter(w,q,m){
 const prop=(id,sites,d=51)=>scenery(w,id,sites,{distance:d})
 prop('Camp',[[-36.344,3.501,57.912,3.028,1.216]],69)
 prop('Tent',[[-35.361,3.503,59.138,.361,1.121]])
 prop('Bag',[[-38.047,3.503,58.88,1.937,.872]])
 prop('Lantern',[[-34.091,4.129,59.242,.683,1.217],[-36.801,3.501,58.763,.748,1.169]])
 prop('Crates',[[-34.137,3.501,59.261,-.238,1.034],[-34.021,3.501,58.541,.071,.963]])
 prop('Stove',[[-33.934,4.082,58.554,1.414,1.286]])
 prop('Coffee',[[-34.123,4.082,58.478,1.587,.927]])
 prop('Tin',[[-34.328,4.131,59.102,.313,1.043]])
 prop('Shell',[[-34.002,4.129,59.417,.378,1.186],[-35.75,3.502,63.189,.282,1.12],[-36.023,3.503,63.096,1.467,.834]])
 prop('Beach',[[-34.644,3.501,62.968,.053,.994]])
 prop('Firewood',[[-38.073,3.5,61.168,1.773,1.167]])
 for(let [x,y,z,a,h,d] of [[-36.372,3.5,57.937,2.384,1.114,1.573],[-38.031,3.5,58.881,.341,.543,.422],[-35.363,3.5,59.137,.419,.511,.299],
  [-34.136,3.5,59.259,.599,.626,.619],[-34.02,3.5,58.541,.575,.58,.571],[-38.081,3.5,61.148,.461,.537,.547]]){
  w.hit(x,y+h*.5,z,a,h,d)
  ao(w.g,x,y+.003,z,a*1.931,d*1.941,.497)
 }
 for(let [x,z] of [[-38.372,56.384],[-33.598,56.381],[-38.329,59.156],[-33.559,59.113]]){
  q.pole([x,3.341,z],[x,6.231,z],.066,m.plywood,0xb38746,8,.057,true)
  q.pole([x,5.976,z],[x,6.228,z],.083,m.rope,0xcea96f,9,.076,true)
  w.hit(x,4.853,z,.108,2.896,.108)
 }
 // Hand-stitched canvas fly. Its four lower corners are tied to the poles.
 const fly=cloth(0xe2c48b,.391)
 fly.vertexColors=true;fly.side=T.DoubleSide
 const point=(u,v)=>{
  let x=mix(-38.426,-33.543,u),z=mix(56.287,59.204,v)
  let a=(1-Math.abs(u*2-1))
  let y=6.103+.879*a-.264*Math.sin(v*PI)-.337*Math.sin(a*PI)
  y+=.018*Math.sin(71*u+1.639*v)+.009*Math.sin(131*u+v*.927)
  return [x,y,z]
 }
 const clothGeo=grid(52,13,(u,v)=>{
  const hem=u<.039||u>.961||v<.063||v>.932
  const col=hem?0x8c5628:tint(0xefdfad,0xf9f9e4,.381+.349*noise(u*5.776,v*7.172))
  return {p:point(u,v),uv:[u*4.887,v*2.81],c:col}
 },true)
 mesh(w.g,clothGeo,fly)
 for(let j=0;j<10;j++){
  const u=(j+.5)/10
  const y=point(u,.5)[1]
  w.hit(point(u,.5)[0],y+.092,57.734,.496,.216,2.961)
 }
 for(let x of [-38.369,-33.579]){
  q.pole([x,6.089,56.327],[x,6.089,59.203],.043,m.timber,0xb18a5a,7,.041,true)
 }
 q.pole([-35.982,6.891,56.104],[-35.982,6.891,59.474],.056,m.plywood,0xdbbc7e,9,.053,true)
 w.perch([-35.982,6.978,56.277],[-35.982,6.978,59.212],'Тент лагеря')
 q.pole([-38.422,5.736,59.174],[-33.493,5.736,59.174],.043,m.plywood,0xd8b880,8,.04,true)
 w.perch([-38.279,5.779,59.174],[-33.689,5.779,59.174],'Полевой лагерь')
 enamel(w.g,m,'ЛАГУНА','ПОЛЕВОЙ ЛАГЕРЬ',-35.993,5.513,59.236,1.537,.454,'teal',0,.054)
 for(let x of [-38.141,-34.311]){
  q.pole([x,5.719,59.182],[x,5.184,59.182],.011,m.steel,0x544332,6)
  q.pole([x,5.249,59.182],[x,5.087,59.182],.031,m.steel,0x3d3521,8,.059,true)
  q.pole([x,5.091,59.182],[x,4.953,59.182],.062,m.lit,0xffe2a4,9,.047,true)
  glow(w.g,x,5.041,59.183,.818,0xffb351,.589)
 }
}


function campfire(w,q,m){
 const x=-37.689,z=65.745,h=2.203
 scenery(w,'Fire',[[x,h,z,.271,1.431]],{distance:31})
 scenery(w,'Firewood',[[x-.97,h,z-.778,1.287,.816]],{distance:35})
 w.hit(x,h+.087,z,.897,.173,.834)
 ao(w.g,x,h+.003,z,2.431,2.391,.739)
 ao(w.g,x,h+.005,z,1.517,1.557,.671)
 const fire=group(w.live,x,h+.054,z),next=rng(97231)
 const logs=textured('bark_brown_01',0x60472c,.87,.398)
 for(let j=0;j<7;j++){
  const a=j*2.391
  rod(fire,[Math.sin(a)*.374,.027,Math.cos(a)*.374],[Math.sin(a+.934)*.146,.274,Math.cos(a+.934)*.146],.063,logs,7,.027)
 }
 const shader=new T.ShaderMaterial({
  uniforms:{time:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`
   uniform float time;
   varying vec2 tex;
   void main(){
    tex=uv;
    vec3 p=position;
    float height=uv.y;
    float s=sin(time*7.846+position.x*63.642+position.z*79.231+height*4.517);
    p.x+=height*height*(.126+.14*s+.039*sin(16.*height+time*3.139));
    p.z+=height*.071*cos(11.*height-time*3.721);
    p.y+=height*.051*sin(time*8.32+position.x*41.136+position.y*9.127);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:`
   varying vec2 tex;
   uniform float time;
   void main(){
    float y=tex.y;
    float edge=(1.-smoothstep(.08,.54,abs(tex.x-.5)));
    float alpha=edge*(1.-smoothstep(.211,1.,y))*.861;
    vec3 col=mix(vec3(1.,.841,.472),vec3(1.,.107,.024),smoothstep(.013,.583,y));
    gl_FragColor=vec4(col,alpha);
    #include <colorspace_fragment>
   }
  `
 })
 for(let i=0;i<9;i++){
  const a=2.398*i
  const x=Math.sin(a)*(.117+.017*i),z=Math.cos(a)*(.117+.017*i)
  const dx=Math.cos(a),dz=-Math.sin(a),height=.749+next()*.377
  const geo=grid(5,11,(u,v)=>{
   let k=.411*(u-.5)*(1-v*v)
   return [x*(1-v)+dx*k,v*height,z*(1-v)+dz*k]
  })
  mesh(fire,geo,shader)
 }
 glow(fire,0,.283,0,2.18,0xff8633,.519)
 glow(fire,.041,.186,-.039,.883,0xffbf57,.967)
 particles(w,{count:27,origin:[x,h+.678,z],size:[.69,1.441,.627],color:0xf87d21,alpha:.761,radius:.024,speed:.376,movement:.157,glimmer:true,seed:806})
 w.tick(t=>shader.uniforms.time.value=t)
}
function dinghy(w){
 const boat=group(w.live,-26.591,.059,63.127)
 boat.rotation.y=PI*.5-.117
 loadCharacter(w,'envPaddle',scene=>{
  const body=scene.clone(true)
  boat.add(body)
 })
 w.tick(t=>{
  boat.position.y=.053+.024*Math.sin(1.188*t+.567)
  boat.rotation.z=.029*Math.cos(t*1.216)
  boat.rotation.x=.014*Math.sin(t*.781)
 })
 w.hit(-26.591,.398,63.127,3.287,.389,1.171)
 for(let s of [-1,1]){
  w.hit(-26.578,.668,63.127+s*.632,2.37,.201,.091)
  w.perch([-27.578,.771,63.127+s*.632],[-25.473,.771,63.127+s*.632],'Борт лодки')
 }
 curved(w.g,[[-23.862,1.576,61.913],[-23.941,.976,62.693],[-24.464,.803,63.147],[-24.718,.843,63.343],[-24.953,.774,63.313]],.022,0xb88451,17,6)
}
function marine(w){
 const groupF=group(w.live)
 const next=rng(838)
 function swim(id,data){
  loadCharacter(w,'env'+id,(scene,clips)=>{
   const animation=clips.find(a=>a.name==='swim')
   for(let [x,y,z,r,d,rate,size,phase] of data){
    const o=cloneRig(scene)
    groupF.add(o)
    o.scale.setScalar(size)
    const movement=new T.AnimationMixer(o)
    if(animation)movement.clipAction(animation).play()
    w.tick((t,dt,s,p)=>{
     const near=(x-p.x)**2+(z-p.z)**2<Math.pow(18+r*2.281,2)
     o.visible=near
     if(!near)return
     const a=phase+rate*t
     const u=Math.cos(a),v=Math.sin(a)
     o.position.set(x+r*u,y+.027*Math.sin(2*a)+.039*Math.cos(a*3.771),z+v*d)
     o.rotation.y=Math.atan2(-v*r,u*d)
     o.rotation.z=.077*Math.sin(t*1.36+phase)
     movement.update(dt*(.839+size*.171))
    })
    w.cleanup.push(()=>{movement.stopAllAction();movement.uncacheRoot(o);o.traverse(n=>n.skeleton?.dispose())})
   }
  })
 }
 swim('Turtle',[[-24.612,.139,69.436,4.342,2.372,.138,1.272,.314],[-31.197,.127,74.063,4.941,2.481,.127,.916,1.388]])
 const shoal=[]
 for(let j=0;j<8;j++)shoal.push([-24.644,-.027-next()*.231,66.158,2.327+.45*next(),1.234+next()*.447,.414+next()*.061,.868+next()*.497,next()*.691])
 swim('Fish',shoal)
}
function shallows(w){
 const next=rng(5118)
 const stars=[],shells=[],corals=[],weeds=[],rocks=[],boulders=[]
 for(let i=0;i<947;i++){
  let x=next()*42-55.413,z=54.723+next()*27.991
  let y=w.rawTerrain(x,z)
  if(y>1.291||y<-.839)continue
  if(x>-30.813&&x<-20.713&&z>57.98&&z<64.77)continue
  let a=next()*TAU,s=.494+next()*.911
  if(y>.067){
   if(i%7===0)stars.push([x,y+.008,z,a,s])
   else if(i%4===1)shells.push([x,y-.019,z,a,s*.741])
   else if(i%5===1)boulders.push([x,y-.227*s,z,a,s*.773])
   else continue
  }else if(i%5===0)corals.push([x,y-.249,z,a,s*.759])
  else if(i%2)weeds.push([x,y-.081,z,a,s*.732])
  else rocks.push([x,y-.262*s,z,a,s])
 }
 scenery(w,'Star',stars,{distance:14,cast:false})
 scenery(w,'Shells',shells,{distance:23,cast:false})
 scenery(w,'Coral',corals,{distance:29})
 scenery(w,'Plants',weeds,{distance:21,wind:.071,cast:false})
 scenery(w,'Reef',rocks,{distance:39})
 scenery(w,'Boulder',boulders,{distance:27})
 surf(w,-33.831,66.723,4.923,-.672,1.024,.71)
 surf(w,-40.195,70.281,5.738,-.312,.79,1.368)
 surf(w,-30.523,60.631,4.629,1.521,.671,3.136)
}
export function camp(w){
 const q=new Panorama(),m=postMaterials()
 pier(w,q,m)
 shelter(w,q,m)
 campfire(w,q,m)
 q.flush(w.g,{name:'Полевой лагерь'})
 dinghy(w)
 marine(w)
 shallows(w)
}
