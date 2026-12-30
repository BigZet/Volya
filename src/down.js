import * as T from 'three'
import {V,mat,rng} from './geo'
import {mantle} from './macawBody'
import {follicles} from './featherMotion'

let plumes
// Grow filaments at barycentric samples of the actual surface. Their roots
// inherit up to four influences from all three vertices of the parent triangle.
// Geometry is baked once per tab and shared by all macaws.
export function down(mesh,bones,atlas){
 if(!plumes){
  let geo=mesh.geometry
  const {index,attributes:{position:pos,normal:norm,skinIndex:ids,skinWeight:weights,uv}}=geo
  const xyz=[],colors=[],normal=[],bone=[],mass=[],coords=[],tri=[],layout=[]
  let random=rng(31982)
  const bm=new Float32Array(bones.bones.length),order=[0,0,0,0],wt=[0,0,0,0]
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
   if(a.y<.063||a.z>.243||a.z<-.218)continue
   const b=vert[1].fromBufferAttribute(pos,ip[1]),f=vert[2].fromBufferAttribute(pos,ip[2])
   let area=w.crossVectors(du.subVectors(b,a),dv.subVectors(f,a)).length()*.5
   const head=a.y>.46,breast=a.y<.41&&a.z<-.025
   const neck=a.y>.304&&a.y<.484&&a.z<.034
   let count=Math.min(24,Math.floor(area*(neck?79600:head?85100:breast?22400:12900)+random()))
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
    if(!cheek&&y>.491&&y<.551&&z<-.123&&Math.abs(x)>.022)continue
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
    const poll=tip&&z>-.157&&y>.546
    let quill=random()<(neck?.296:poll?.151:.135)&&!cheek&&(!tip||poll)
    // The tiny white cheek is edged by a strip of pale skin on the atlas.
    // A red texel there can average in white at a different mip. Keep only
    // short down along this border, too short to paint the lower throat.
    let trim=1
    // Keep the cere clear. Only a short fringe overhangs the upper bill.
    if(z<-.182&&y>.52&&y<.56)trim*=1-.712*Math.max(0,Math.min(1,(.561-y)*66))
    if(!cheek&&y>.431&&y<.516&&z<-.11&&z>-.194){
      for(let dv=-1;dv<=1;dv++)for(let du=-1;du<=1;du++){
        const p=pix+4*(du+dv*size)
        if(d[p+1]>.431*d[p]||d[p+2]>.372*d[p])trim=.167
      }
    }
    // The short throat feathers curve in just behind the mandible.
    const chin=1-.657*Math.min(1,Math.max(0,(-z-.099)*21))*Math.max(0,1-Math.abs(y-.434)*9.4)
    const length=trim*chin*(cheek?.0021:quill&&poll?.00921:quill&&neck?.017:head?.0069:quill?.0167:.0094)*(.718+random()*.681)
    const width=trim*(cheek?.00018:quill&&poll?.00237:quill&&neck?.0039:head?.00047:quill?.00284:.00061)*(.569+.953*random())
    const gain=trim*chin*(cheek?.00046:quill&&poll?.00173:quill&&neck?.00278:head?.00111:quill?.00213:.00197)*(.592+.689*random())
    bm.fill(0)
    for(let k=0;k<3;k++){
     for(let t=0;t<4;t++)bm[ids.getComponent(ip[k],t)]+=weights.getComponent(ip[k],t)*fac[k]
    }
    // A barycentric sample needs only its four largest influences.
    // Avoid allocating and sorting a full skeleton for every filament.
    let sum=0
    wt.fill(0)
    for(let n=0;n<bm.length;n++){
     const w=bm[n]
     if(w<=wt[3])continue
     let j=3
     while(j&&w>wt[j-1]){wt[j]=wt[j-1];order[j]=order[j-1];j--}
     wt[j]=w;order[j]=n
    }
    sum=wt[0]+wt[1]+wt[2]+wt[3]
    for(let n=0;n<4;n++)wt[n]/=sum
    const base=xyz.length/3,rows=quill?4:3,cols=quill?3:2
    const val=.896+random()*.176,lean=(random()-.5)*.51
    layout.push(rows*cols)
    for(let row=0;row<rows;row++){
     const q=row/(rows-1)
     const k=quill?[-.089,.332,.761,1][row]:[-.111,.52,1][row]
     const taper=quill?[.41,.917,1,.26][row]:[.427,1,.06][row]
     const depth=quill?[-.276,.454,.971,.837][row]:[-.167,.687,.952][row]
     transport.copy(P).addScaledVector(shaft,length*k).addScaledVector(N,gain*depth)
     for(let col=0;col<cols;col++){
      const side=col*2/(cols-1)-1
      const center=side===0
      temp.copy(transport).addScaledVector(cross,width*(taper*side+q*q*lean))
      if(quill)temp.addScaledVector(N,gain*(center?.104:-.09)*q)
      if(quill&&!center)temp.addScaledVector(shaft,-length*q*(.049+.062*random()))
      const dye=val*(.883+.164*q+.058*Number(center))
      xyz.push(temp.x,temp.y,temp.z)
      colors.push(dye*(cheek?1.02:.943),dye*(cheek?1.02:.914),dye*(cheek?1:.969))
      aux.copy(N).addScaledVector(cross,side*(quill?.164:.13)).addScaledVector(shaft,.126*k-.073).normalize()
      normal.push(aux.x,aux.y,aux.z)
      coords.push(U,G);bone.push(...order);mass.push(...wt)
      if(col&&row){
       const at=base+row*cols+col
       tri.push(at-cols-1,at-cols,at-1,at-cols,at,at-1)
      }
     }
    }
   }
  }
  mantle(geo,{xyz,colors,normal,bone,mass,coords,tri,layout})
  plumes=new T.BufferGeometry()
  for(let [key,values,n] of [['position',xyz,3],['uv',coords,2],['normal',normal,3],['skinWeight',mass,4],['color',colors,3]])plumes.setAttribute(key,new T.Float32BufferAttribute(values,n))
  plumes.setAttribute('skinIndex',new T.Uint16BufferAttribute(bone,4));plumes.setIndex(tri);plumes.userData.shared=true
  follicles(plumes,.614,layout)
  canvas.width=canvas.height=1
 }
 const fiber=new T.SkinnedMesh(plumes,mat(0xffffff,.935,0,{map:atlas,vertexColors:true,side:T.DoubleSide}))
 fiber.receiveShadow=true;fiber.frustumCulled=false
 mesh.add(fiber);fiber.bind(bones,new T.Matrix4())
 return fiber
}
