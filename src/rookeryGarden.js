import * as T from 'three'
import {PI,TAU,V,C,group,mesh,grid,mat,oval,cyl,pipe,rod,rng,tint,pack,tex,canvasTex,textured} from './geo'
import {botany,palm,bladeMap} from './botany'
import {Z,SEA,outcrops,shoreline,ground,surface,reefHeight,shade,mix,clamp} from './rookeryRules'
const {cos,sin,abs,pow}=Math

function populate(parent,shape,material,list,cast=false){
 const stack=new T.InstancedMesh(shape,material,list.length)
 const tmp=new T.Object3D()
 let i=0
 for(const [x,y,z,rx,ry,rz,a,b,c,color] of list){
  tmp.position.set(x,y,z);tmp.rotation.set(a||0,b||0,c||0,'YXZ')
  tmp.scale.set(rx,ry,rz);tmp.updateMatrix()
  stack.setMatrixAt(i,tmp.matrix);stack.setColorAt(i++,C(color??0xffffff))
 }
 stack.castShadow=cast;stack.receiveShadow=true;stack.computeBoundingSphere()
 parent.add(stack)
 return stack
}
export const trees=[[-31.748,68.577,3.951,.112],[-31.439,72.771,2.911,.091],[-30.659,73.364,1.643,.061]]
function grove(parent,next){
 const g=group(parent),b=botany()
 b.bark=textured('palm_tree_bark',0xbba68c,.831,.572)
 for(const [x,z,height,r] of trees){
  const tree=palm(g,b,x,surface(x,z)-.153,z,height,r,next,1)
  const tip=tree.userData.tip
  for(let n=0;n<6;n++){
   const a=TAU*n/6.1
   const c=oval(g,tip[0]+r*cos(a)*1.48,tip[1]-.103-next()*.07,tip[2]+r*sin(a)*1.48,r*.81,r*1.1,r*.817,n%3?0x918b32:0xae8338,11)
   c.rotation.z=-cos(a)*.517;c.rotation.x=sin(a)*.44
  }
  for(let i=0;i<9;i++){
   const a=TAU*i/9.132
   const u=x+cos(a)*(r+.214),v=z+sin(a)*(r+.214)
   pipe(g,[ground(x,z,.318),ground((u+x)*.5,(v+z)*.5,.094),ground(u,v,.009)],.017,0x806238,6,6)
  }
 }
 for(const v of [-1,1]){
  const x=-31.6+.5*next(),z=Z+v*1.549,y=surface(x,z)+.075
  oval(g,x,y,z,.09,.11,.08,0x8c5a2d,13).rotation.z=v*.6
  for(let j=0;j<3;j++)oval(g,x+(j-1)*.025,y+.102,z+.012*(j%2),.009,.008,.01,0x392c1c,8)
 }
 pack(g)
}
function curl(u,v){
 const a=u*TAU,l=sin(PI*v)
 const y=.035+pow(v,1.61)*.705+.061*sin(5*a)*pow(v,6)
 const r=.115+v*.061+v*v*v*.374+.032*pow(v,4)*sin(a*5)
 return {p:[r*cos(a),y,r*sin(a)],c:tint(0x802653,0xffdbdb,.078+.817*v+.067*sin(5*a))}
}
function seaOats(parent,next){
 const tuft=[],leaf=[],bloom=[],stones=[],husk=[]
 for(let i=0;i<527;i++){
  const side=next()<.5?1:-1
  const x=-32.331+next()*7.298,z=Z+side*(3.52+next()*1.236)+.177*cos(x*2.83)
  const rear=i%4===0
  const u=rear?-32.263+next()*1.237:x,v=rear?Z+next()*6.17-3.085:z
  const y=reefHeight(u,v)
  if(y<.355||next()<.387||v>66.968&&v<67.84&&u>-28.4)continue
  const density=(.376+.624*next())*shade(.338,.82,y)
  const a=next()*TAU
  if(i%4){
   const h=.173+density*.45
   tuft.push([u,y-.027,v,h,h,h,0,a,.03, i%3?0x8f9d44:0xc2b356])
  }else{
   for(let j=0;j<8;j++){
    const s=a+j*2.398,k=.146+next()*.339
    leaf.push([u,y-.013,v,k,k,k,next()*.451,s,.08,next()>.5?0x458442:0x79a64f])
   }
   const k=.054+next()*.069
   bloom.push([u,y+.093,v,k,k,k,.224,a,.42,i%3?0xef8cd6:0xfff8d3])
  }
 }
 for(let i=0;i<584;i++){
  const z=Z-4.566+next()*9.11,x=next()<.7?shoreline(z)-next()**3*1.21:-32+next()*9.414
  const y=reefHeight(x,z)
  if(y<.074)continue
  const r=.007+next()**3*.035
  if(i%5===0){
   const width=.025+next()**2*.043
   husk.push([x,y+.004,z,width,width,width,-.03,next()*TAU,.072,i%3?0xedccb0:0xc09d8a])
  }else stones.push([x,y,z,r,.61*r,r*(.83+next()*.74),.4*next(),next()*TAU,.03,[0xfdf6dd,0x8f7a69,0xb19d83,0x836758,0x56574c][i%5]])
 }
 const blade=grid(4,8,(u,v)=>{
  const x=(u-.5)*.177*pow(Math.max(.01,sin(PI*v)),.45)
  return {p:[x,.727*v-.508*v*v-.087*abs(x),v*.885],c:tint(0x938872,0xffffff,v)}
 })
 const wax=mat(0xffffff,.503,.016,{vertexColors:true,map:bladeMap(0),side:T.DoubleSide})
 populate(parent,blade,wax,leaf,true)
 populate(parent,grid(20,5,curl,true),mat(0xffffff,.618,.043,{vertexColors:true,side:T.DoubleSide}),bloom,true)
 populate(parent,new T.IcosahedronGeometry(1,0),mat(0xffffff,.872),stones)
 const scallop=grid(24,7,(u,v)=>{
  const a=(u-.5)*2.643,k=pow(v,.7)
  const z=(v*.89+.112)*cos(a)
  return {p:[(v*.89+.111)*sin(a),(.165+.04*cos(12*TAU*u))*sin(PI*v*.846)*cos(a),z-.32],
   c:tint(0x8a6b55,0xffeddb,.157+.719*k+.11*cos(12*TAU*u))}
 })
 populate(parent,scallop,mat(0xffffff,.629,.018,{vertexColors:true,side:T.DoubleSide}),husk)
 const shape=group()
 for(let j=0;j<10;j++){
  const a=j*2.41,angle=.341+next()*.462,h=.583+next()*.397
  const geo=grid(1,4,(u,v)=>{
   const q=.383*v*v+v*angle*.32,x=(u-.5)*.077*(1-v*.895)
   return {p:[q*sin(a)+x*cos(a),v*h-.244*v*v,q*cos(a)-x*sin(a)],c:tint(0x78643e,0xfff9a2,.037+v*.96)}
  })
  mesh(shape,geo,wax)
 }
 pack(shape)
 const grass=mat(0xffffff,.753,.013,{side:T.DoubleSide,vertexColors:true})
 const breeze={value:0}
 grass.onBeforeCompile=shader=>{
  shader.uniforms.breeze=breeze
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float gust=.108*sin(breeze*1.483+base.x*.64+base.z*2.36)+.047*cos(breeze*2.8+base.z*4.51);
   transformed.x+=gust*position.y*position.y;
  `)
 }
 grass.customProgramCacheKey=()=>'moon-grass-v1'
 populate(parent,shape.children.find(o=>o.isMesh).geometry,grass,tuft)
 return t=>breeze.value=t
}
export function strands(parent){
 const next=rng(6184)
 grove(parent,next)
 return seaOats(parent,next)
}
export function tidalGardens(parent){
 const next=rng(83191),rock=[],stalk=[],shell=[],stone=[]
 const coral=[0xa66758,0xb67e58,0x776b9b,0xcb7852,0xec945b,0xd19380]
 for(const [x,z,r,h] of outcrops){
  for(let k=0;k<37;k++){
   const a=next()*TAU,d=r*(.37+1.06*next())
   const X=x+d*cos(a),Y=z+d*sin(a),base=reefHeight(X,Y)
   const size=r*(.094+next()*.286)
   rock.push([X,base-size*.284,Y,size,size*(.47+next()*.61),size*1.21,next(),a,next(),[0x97805d,0x747b64,0x717758,0x747569,0x8a8275,0xa49078][k%6]])
  }
  for(let k=0;k<13;k++){
   const a=next()*TAU,d=r*(1.12+.447*next())
   const u=x+cos(a)*d,v=z+sin(a)*d,base=reefHeight(u,v)
   const size=.12+next()*.39
   const color=coral[k%coral.length]
   for(let j=0;j<6;j++){
    const b=a+j*2.38,l=.447+next()*.53
    stalk.push([u,base-.027,v,size*l,size*l,size*l,.241+next()*.627,b,.129,color])
   }
  }
 }
 for(let k=0;k<386;k++){
  const x=-22.9+next()*13.88,z=65.353+next()*10.404
  const y=reefHeight(x,z)
  if(y>-.127)continue
  const r=.089+next()**2*.497
  stone.push([x,y-.053,z,r,r*.25,r*1.33,.012,next()*TAU,.04,k%3?0x706c52:0x515e50])
  if(k%2===0)for(let j=0;j<3;j++){
   const h=.113+next()**2*.264
   shell.push([x+.224*next(),y-.067,z+next()*.142,h,h,h,.257,next()*TAU,.039,k%3?0x90ba61:0x668745])
  }
 }
 const rockShape=new T.DodecahedronGeometry(1,0)
 const coarse=textured('lichen_rock',0xfff9dd,.876,.69)
 coarse.color.multiplyScalar(2.22)
 populate(parent,rockShape,coarse,rock,true)
 populate(parent,new T.IcosahedronGeometry(1,0),mat(0xffffff,.937),stone)
 const bush=grid(11,5,(u,v)=>{
  const x=(u-.5)*.581*Math.sin(PI*(.054+.85*v)),y=v*(.676+.13*cos(u*21.51))
  return {p:[x,y,v*v*.411+.022*cos(42*u)],c:tint(0x56352c,0xfffae7,v*v)}
 })
 populate(parent,bush,mat(0xffffff,.725,0,{side:T.DoubleSide,vertexColors:true}),stalk)
 const kelp=grid(2,5,(u,v)=>{
  const x=(u-.5)*.377*sin(PI*v)
  return {p:[x,v,sin(5*v)*.194+x*x],c:tint(0x426245,0xc0ad57,.143+.857*v)}
 })
 populate(parent,kelp,mat(0xffffff,.843,0,{side:T.DoubleSide,vertexColors:true}),shell)
}
