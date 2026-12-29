import * as T from 'three'
import {PI,TAU,V,C,mix,mat} from './geo'
import {grain} from './details'

const metal=0x46534d,patina=0x65746a,curls=0x303d37,black=0x151f1f,gilt=0xffc362,edge=0xb47630

// A seated bronze guardian modelled as a set of ring lofts. All four
// copies share one mesh, including the fluted vanes on the gilded wings.
function carving(){
 const pos=[],rgb=[],uv=[],tri=[]
 function vertex(p,c,f=1){
  const tone=C(c).multiplyScalar(f)
  pos.push(p.x,p.y,p.z);rgb.push(tone.r,tone.g,tone.b)
  uv.push((p.x+p.z)*1.409,p.y*1.562)
 }
 function strip(n,r,sample){
  const base=pos.length/3
  for(let j=0;j<=r;j++)for(let i=0;i<n;i++){
   sample(TAU*i/n,j/r,j)
   if(j===r)continue
   const a=base+j*n+i,b=base+j*n+(i+1)%n
   tri.push(a,b,a+n,b,b+n,a+n)
  }
 }
 function oval(x,y,z,a,b,c,rot,col,n=10,r=7){
  const u=Math.cos(rot),v=Math.sin(rot)
  strip(n,r,(theta,t)=>{
   const h=Math.sin(t*PI),i=h*Math.cos(theta)*a,j=-Math.cos(t*PI)*b
   vertex(V(x+u*i-v*j,y+v*i+u*j,z-h*Math.sin(theta)*c),col,.716+.37*t)
  })
 }
 function profile(path,c,sections=7){
  const centers=path.map(([x,y,z])=>V(x,y,z))
  const sides=centers.map((p,i)=>{
   const axis=centers[Math.min(i+1,path.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize()
   const u=(Math.abs(axis.z)>.94?V(0,1,0):V(0,0,1)).cross(axis).normalize()
   return [u,axis.cross(u).normalize()]
  })
  strip(sections,path.length-1,(theta,t,i)=>{
   const [u,v]=sides[i],r=path[i][3]
   const p=centers[i].clone().addScaledVector(u,r*Math.cos(theta)).addScaledVector(v,(path[i][4]||r)*Math.sin(theta))
   vertex(p,c,.866+.127*Math.sin(theta)+.111*t)
  })
 }
 // The torso leans forward under the weight of the suspension chain.
 oval(-.128,.743,0,.718,.409,.362,.572,metal,15,12)
 oval(.289,.942,0,.363,.541,.378,-.18,metal,14,11)
 oval(-.415,.568,0,.452,.507,.348,.12,metal,14,10)
 oval(.351,1.304,0,.351,.403,.353,-.347,curls,14,10)
 oval(.564,1.596,0,.331,.326,.298,-.218,metal,14,10)
 oval(.793,1.535,0,.224,.165,.205,.157,metal)
 oval(.946,1.589,0,.098,.073,.135,-.094,black)
 oval(.806,1.354,0,.222,.09,.148,.176,metal)
 oval(.814,1.423,0,.198,.064,.136,.021,black)
 // Tail curves over the haunch and back around the hind paws.
 profile([[-.734,.669,0,.082],[-.915,.452,0,.076],[-.926,.163,-.086,.059],[-.766,.081,-.414,.052],[-.452,.072,-.54,.046],[-.052,.085,-.532,.051],[.038,.163,-.537,.066],[-.091,.232,-.534,.029]],metal)
 oval(-.074,.211,-.516,.135,.064,.067,-.21,curls)
 for(let s of [-1,1]){
  oval(-.352,.462,s*.267,.378,.428,.21,-.343,metal,12,10)
  oval(-.234,.163,s*.349,.327,.11,.138,.003,metal)
  oval(-.02,.105,s*.363,.188,.095,.154,0,patina)
  oval(.312,.887,s*.279,.233,.329,.163,-.199,metal)
  profile([[.319,.916,s*.261,.159],[.408,.67,s*.261,.146],[.42,.552,s*.236,.139],[.52,.265,s*.242,.087],[.502,.166,s*.239,.126],[.557,.092,s*.248,.121]],metal,10)
  oval(.626,.112,s*.254,.212,.118,.139,-.132,metal)
  for(let i=-1;i<=1;i++){
   oval(.765,.078,s*.251+i*.083,.091,.069,.056,-.18,patina,7,5)
   oval(.097,.071,s*.343+i*.078,.08,.063,.052,.02,patina,7,5)
  }
  // Ears, eye sockets, brows, whisker pads, and a pair of small fangs.
  profile([[.442,1.697,s*.186,.097],[.407,1.798,s*.253,.118],[.366,1.918,s*.31,.051],[.36,1.932,s*.308,.004]],metal,9)
  oval(.526,1.819,s*.261,.034,.076,.054,-.18,curls,8,5)
  oval(.803,1.666,s*.18,.069,.063,.037,-.159,black,8,5)
  oval(.831,1.67,s*.188,.032,.029,.031,0,gilt,8,5)
  oval(.787,1.732,s*.187,.098,.049,.071,-.317,patina,8,5)
  oval(.866,1.511,s*.128,.12,.083,.086,-.175,patina)
  profile([[.928,1.514,s*.136,.032],[.921,1.435,s*.135,.024],[.902,1.397,s*.131,.002]],edge,6)
  // Layered bronze locks and beard.
  for(let i=0;i<10;i++){
   const h=i/9,x=.105+h*.572,y=1.665-h*h*.204,z=.263+.043*Math.sin(PI*h)
   profile([[x+.03,y+.036,s*(z-.064),.049],[x,y,s*z,.119],[x-.069,y-.146,s*(z+.046),.094],[x-.103,y-.264,s*(z+.016),.081],[x-.152,y-.343,s*z,.036],[x-.239,y-.342,s*(z+.031),.005]],i%2?curls:metal,6)
  }
  for(let i=0;i<6;i++){
   const x=.675-i*.019,z=.036+i*.036
   profile([[x,1.305,s*z,.091],[x+.033,1.187,s*(z+.043),.067],[x-.017,1.063,s*(z+.081),.049],[x-.041,.929,s*(z+.096),.003]],i%2?metal:curls,6)
  }
  function feather(x,y,a,b,r,c,alt,curve){
   // A narrow lenticular cross section with a raised rachis. The taper is
   // asymmetric so successive vanes cover one another towards the root.
   const angle=Math.atan2(b-y,a-x),dx=Math.sin(angle),dy=-Math.cos(angle)
   strip(6,7,(u,t)=>{
    const shape=.146*(1-t)+Math.sin(PI*t*.987)**.689
    const cross=Math.cos(u)*r*shape
    const arch=curve*Math.sin(PI*t)
    const p=V(mix(x,a,t)+dx*(cross+arch),mix(y,b,t)+dy*(cross+arch),s*(.314+.208*t+alt+.046*Math.sin(PI*t))-Math.sin(u)*r*.367*shape)
    vertex(p,c,.476+.478*t+.271*Math.sin(u)**2)
   })
  }
  // When looking along the bridge the wings form two distinct gold fans.
  for(let i=0;i<11;i++){
   const v=i/10
   feather(.177-.222*v,1.162+.353*v,-1.276+.72*v*v,1.181+v*1.823,.139,gilt,-.007*i,.267-.521*v)
  }
  for(let i=0;i<8;i++){
   const v=i/7
   feather(.203-.106*v,1.081+.268*v,-.754+.597*v*v,1.044+v*1.424,.139,0xe7a244,.071-.004*i,.202-.441*v)
  }
  for(let i=0;i<6;i++){
   const v=i/5
   feather(.092+.051*v,1.066+.213*v,-.369+.491*v,1.181+.763*v,.118,gilt,.124,.058-.226*v)
  }
  profile([[.026,1.111,s*.391,.084],[.048,1.437,s*.436,.096],[-.013,1.722,s*.491,.088],[-.078,2.14,s*.536,.064],[-.32,2.634,s*.577,.043],[-.556,3.012,s*.566,.003]],edge,7)
 }
 const geo=new T.BufferGeometry()
 for(const [key,data,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n))
 geo.setIndex(tri);geo.computeVertexNormals();geo.computeBoundingSphere()
 return geo
}
let cached=null
export function guardians(w,locations){
 if(!cached){
  cached=carving()
  cached.userData.shared=true
 }
 const bronze=mat(0xffffff,.407,.533,{map:grain(),vertexColors:true,side:T.DoubleSide})
 const lion=new T.InstancedMesh(cached,bronze,locations.length)
 lion.castShadow=lion.receiveShadow=true
 lion.name='Грифоны · золочёная бронза'
 w.live.add(lion)
 const model=new T.Object3D()
 let i=0
 for(const [x,y,z,s] of locations){
  model.position.set(x,y,z);model.rotation.y=-PI*.5*s
  model.updateMatrix()
  lion.setMatrixAt(i++,model.matrix)
  w.hit(x,y+.583,z,.736,1.166,1.41)
  w.hit(x,y+1.462,z+s*.474,.482,.788,.783)
  w.hit(x,y+1.712,z-s*.389,.81,1.67,.872)
  w.perch([x-.132,y+1.931,z+s*.567],[x+.132,y+1.931,z+s*.567],'Голова грифона')
  for(const a of [-1,1]){
   const u=x+a*.557,v=z-s*.558
   w.perch([u-.048,y+3.031,v],[u+.048,y+3.031,v],'Золотое крыло')
  }
 }
 lion.computeBoundingSphere()
 w.tick((t,d,state,p)=>{lion.visible=p.distanceToSquared(lion.boundingSphere.center)<(w.quality?117:79)**2})
 w.cleanup.push(()=>lion.dispose())
}
