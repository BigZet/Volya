import * as T from 'three'
import {V,mat,rng} from './geo'

let plumes
// Grow filaments at barycentric samples of the actual surface. Their roots
// inherit up to four influences from all three vertices of the parent triangle.
// Geometry is baked once per tab and shared by all macaws.
export function down(mesh,bones,atlas){
 if(!plumes){
  let geo=mesh.geometry
  const {index,attributes:{position:pos,normal:norm,skinIndex:ids,skinWeight:weights,uv}}=geo
  const xyz=[],colors=[],normal=[],bone=[],mass=[],coords=[],tri=[]
  let random=rng(31982)
  const size=1024,canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const c=canvas.getContext('2d')
  c.drawImage(atlas.image,0,0,size,size)
  const d=c.getImageData(0,0,size,size).data
  let vert=Array.from({length:3},()=>V()),ns=Array.from({length:3},()=>V())
  let du=V(),dv=V(),w=V(),N=V(),P=V(),shaft=V(),cross=V(),aux=V(),transport=V(),temp=V()
  for(let i=0;i<index.count;i+=3){
   let ip=[index.getX(i),index.getX(i+1),index.getX(i+2)]
   let a=vert[0].fromBufferAttribute(pos,ip[0])
   if(a.y<.063||a.z>.159||a.z<-.218)continue
   const b=vert[1].fromBufferAttribute(pos,ip[1]),f=vert[2].fromBufferAttribute(pos,ip[2])
   let area=w.crossVectors(du.subVectors(b,a),dv.subVectors(f,a)).length()*.5
   const head=a.y>.46,breast=a.y<.41&&a.z<-.025
   const neck=a.y>.304&&a.y<.484&&a.z<.034
   let count=Math.min(24,Math.floor(area*(neck?133000:head?115500:breast?27500:15300)+random()))
   if(!count)continue
   for(let k=0;k<3;k++)ns[k].fromBufferAttribute(norm,ip[k])
   for(let j=0;j<count;j++){
    let t=Math.sqrt(random()),v=random()
    let A=1-t,B=t*(1-v),D=t*v,fac=[A,B,D]
    const U=uv.getX(ip[0])*A+uv.getX(ip[1])*B+uv.getX(ip[2])*D
    const G=uv.getY(ip[0])*A+uv.getY(ip[1])*B+uv.getY(ip[2])*D
    let pix=4*(Math.floor(U*size)+Math.floor(G*size)*size)
    let red=d[pix],green=d[pix+1],blue=d[pix+2]
    P.copy(a).multiplyScalar(A).addScaledVector(b,B).addScaledVector(f,D)
    const {x,y,z}=P,sg=x<0?-1:1
    const cheek=y>.46&&y<.554&&z<-.116&&z>-.19&&Math.abs(x)>.031&&green>127&&blue>110
    const scarlet=red>96&&red>green*1.62&&red>blue*1.58
    if(!scarlet&&!cheek)continue
    if(cheek&&(Math.hypot(y-.538,z+.161)<.0104||random()<.56))continue
    N.copy(ns[0]).multiplyScalar(A).addScaledVector(ns[1],B).addScaledVector(ns[2],D).normalize()
    const tip=head&&y>.538
    const towardsBack=Math.max(0,Math.min(1,(y-.496)*13))
    const side=Math.min(1,Math.abs(x)*10)
    shaft.set(sg*((tip?.11:cheek?.06:.043)+.4*(random()-.5)),
     -.952+towardsBack*.73+(tip?.36:.07)+(random()-.5)*.26,
     .08+side*.45+towardsBack*1.4+random()*.24)
    if(cheek)shaft.set(sg*.012,(y-.534)*18-.01,.69)
    shaft.addScaledVector(N,-N.dot(shaft)).normalize()
    cross.crossVectors(shaft,N).normalize()
    // The blade curls back towards the skin. Narrow primary filaments at
    // the edges break the silhouette without transparent cards.
    let quill=random()<(neck?.53:.13)&&!cheek&&!tip
    const length=(cheek?.0021:quill&&neck?.021:head?.0054:quill?.018:.0108)*(.54+random()*.95)
    const width=(cheek?.00018:quill&&neck?.0045:head?.00034:quill?.0022:.00064)*(.37+random())
    const gain=(cheek?.00046:quill&&neck?.0041:head?.00138:quill?.0019:.00255)*(.56+.81*random())
    let bm=Array(bones.bones.length).fill(0)
    for(let k=0;k<3;k++){
     for(let t=0;t<4;t++)bm[ids.getComponent(ip[k],t)]+=weights.getComponent(ip[k],t)*fac[k]
    }
    let order=bm.map((_,i)=>i).sort((a,b)=>bm[b]-bm[a]).slice(0,4)
    let sum=order.reduce((s,k)=>s+bm[k],0),wt=order.map(k=>bm[k]/sum)
    const val=.812+random()*.228,base=xyz.length/3
    for(let l=0;l<3;l++){
     let k=l===0?-.137:l===1?.47:1
     let depth=l===0?-gain*.235:l===1?gain*.731:gain
     transport.copy(P).addScaledVector(shaft,length*k).addScaledVector(N,depth)
     let taper=l===0?.46:l===1?1:.037
     for(let s of [-1,1]){
      temp.copy(transport).addScaledVector(cross,width*taper*s)
      let dye=(l===0?.827:l===1?1:1.128)*val
      xyz.push(temp.x,temp.y,temp.z)
      colors.push(dye*(cheek?1.02:.762),dye*(cheek?1.02:.741),dye*(cheek?1:.862))
      aux.copy(N).addScaledVector(cross,s*(quill?.19:.118)).addScaledVector(shaft,.17*k-.087).normalize()
      normal.push(aux.x,aux.y,aux.z)
      coords.push(U,G);bone.push(...order);mass.push(...wt)
     }
    }
    tri.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4,base+3,base+5,base+4)
   }
  }
  plumes=new T.BufferGeometry()
  for(let [key,values,n] of [['position',xyz,3],['uv',coords,2],['normal',normal,3],['skinWeight',mass,4],['color',colors,3]])plumes.setAttribute(key,new T.Float32BufferAttribute(values,n))
  plumes.setAttribute('skinIndex',new T.Uint16BufferAttribute(bone,4));plumes.setIndex(tri);plumes.userData.shared=true
  canvas.width=canvas.height=1
 }
 const fiber=new T.SkinnedMesh(plumes,mat(0xffffff,.935,0,{map:atlas,vertexColors:true,side:T.DoubleSide}))
 fiber.receiveShadow=true;fiber.frustumCulled=false
 mesh.add(fiber);fiber.bind(bones,new T.Matrix4())
 return fiber
}
