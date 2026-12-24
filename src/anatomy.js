import {eyelid,blinkEyes,blinkAt} from './eyelid'
import {neckPath,neckPose,neckWeights} from './neck'
import {pose} from './posture'
import * as T from 'three'
import {V,vec,TAU,PI,C,mix,tint,rng,mesh,mat,flat,group,oval,box,cyl,pipe,rod,ring,grid,stitch,pack,tex,canvasTex,dispose,imageTex} from './geo'
import {clamp} from './shared'
import {profiles} from './profiles'
import {footMesh} from './rig'
import {sails} from './wings'
const ease=(a,b,v)=>{let k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const uv=(z,y)=>[z/1024,1-y/1536]
function at(table,y){
 let i=0
 while(i<table.length-2&&table[i+1][0]<y)i++
 const before=table[i-1]||table[i],left=table[i],right=table[i+1],after=table[i+2]||right
 const dy=right[0]-left[0],t=clamp((y-left[0])/dy,0,1)
 return left.map((v,j)=>{
  let d=(right[j]-before[j])/(right[0]-before[0])*dy,e=(after[j]-v)/(after[0]-left[0])*dy
  return mix(v,right[j],t*t*(3-2*t))+t*(1-t)*(d*(1-t)-e*t)
 })
}
function shellGeo(cols,rows,fn,flip=false,wrap=true){
 let blend=[],uvB=[]
 const geo=grid(cols,rows,(u,v)=>{
  let a=fn(u,v)
  blend.push(a.blend||0);uvB.push(...(a.fb||[0,0]))
  return a
 },flip)
 if(wrap)stitch(geo,cols,rows)
 geo.setAttribute('facet',new T.Float32BufferAttribute(uvB,2))
 geo.setAttribute('fusion',new T.Float32BufferAttribute(blend,1))
 return geo
}
function closeMap(profile,isHorn=false,flight=false){
 let map=imageTex('plumage/'+profile.name+'.webp')
 const other=imageTex('plumage/'+profile.name+'fb.webp')
 const material=mat(0xffffff,isHorn?.48:.84,isHorn?.05:0,{map,vertexColors:true,side:T.DoubleSide})
 const molt=material.userData.molt={value:0}
 material.onBeforeCompile=s=>{
  s.uniforms.secondMap={value:other};s.uniforms.molt=molt
  s.vertexShader='attribute vec2 facet;attribute float fusion;varying vec3 vOther;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvOther=vec3(facet,fusion);')
  if(flight)s.vertexShader='attribute vec4 mantle;varying vec4 vMantle;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMantle=mantle;')
  s.fragmentShader=(flight?'uniform float molt;varying vec4 vMantle;\n':'')+'uniform sampler2D secondMap;varying vec3 vOther;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec4 birdPixel = texture2D(map,vMapUv);
  vec4 otherPixel = texture2D(secondMap,vOther.xy);

  vec3 melanin=mix(birdPixel.rgb,otherPixel.rgb,clamp(vOther.z,0.,1.));
  ${profile.name==='white'&&!isHorn?`
   vec2 atPx=vec2(1024.0,1536.0)*vec2(vMapUv.x,1.0-vMapUv.y);
   float front=(1.0-smoothstep(149.,204.,atPx.x))*smoothstep(302.,350.,atPx.y)*(1.0-smoothstep(485.,540.,atPx.y))*smoothstep(29.,51.,length(atPx-vec2(194.,346.)));
   vec2 sidePx=vec2(179.+.542*(atPx.x-85.)+.067*(atPx.y-400.),411.+.65*(atPx.y-359.)+.034*atPx.x);
   vec3 offwhite=texture2D(map,vec2(sidePx.x/1024.,1.0-sidePx.y/1536.)).rgb;
   melanin=mix(melanin,offwhite*(.842+.135*smoothstep(95.,157.,atPx.x)),front);
  `:''}
  ${flight?`
    vec3 down=texture2D(secondMap,vMantle.xy).rgb;
    float lengthwise=vMantle.w;
    float band=smoothstep(.07,.53,lengthwise);
    float rump=smoothstep(.51,.77,lengthwise);
    float depth=dot(down,vec3(.3,.46,.24));
    ${{
      love:`down*=mix(vec3(.57,.77,.98),vec3(.27,.595,1.08),band);
         down=mix(down,(.23+2.22*depth)*vec3(.009,.269,.421),rump);`,
      sun:`down=mix(down,vec3(.09,.286,.021)*(.11+1.67*depth),smoothstep(.04,.38,lengthwise)*.85);
         down=mix(down,vec3(.022,.091,.13)*(.23+depth),rump);`,
      grey:`down*=mix(vec3(.754,.819,.887),vec3(.359,.391,.473),band); `,
      white:`down*=1.0-.094*band; `
     }[profile.name]}
    melanin=mix(melanin,down,clamp(vMantle.z*(.24+.76*molt),0.,1.));
  `:''}
  float plumageHeight = sqrt(dot(melanin,vec3(.261,.585,.154)));
  diffuseColor.rgb*=melanin;
  
  `)
 }
 const colorHook=material.onBeforeCompile
 material.onBeforeCompile=s=>{
  colorHook(s)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 dp0=dFdx(-vViewPosition),dp1=dFdy(-vViewPosition);
   vec3 du=cross(dp1,normal),dv=cross(normal,dp0);
   float area=dot(du,dp0);
   vec3 grad=du*dFdx(plumageHeight)+dv*dFdy(plumageHeight);
   normal=normalize(normal- ${isHorn?.00028:.00082}*sign(area)*grad/max(abs(area),.000000001));
   `)
 }
 material.customProgramCacheKey=()=> 'pennaceous-'+isHorn+'-'+(flight?profile.name:(profile.name==='white'))
 return material
}
function bodyShell(b){
 let {profile:p,body,g,skin,head}=b
 let [a,h]=[p.body[0][0],p.body.at(-1)[0]],noise=rng(465)
 const profiles=new Map()
 const skullRatio=[1,.913,.87,.875,.934][b.b]
 const socketCross=at(p.body,p.eye[1])
 const egg=[0,.313,.243,.282,.298][b.b]
 const dir=1-2*(p.eye[0]-socketCross[1])/(socketCross[2]-socketCross[1])
 const socketWidth=skullRatio*socketCross[3]*Math.sqrt(1-dir*dir)*(1-dir*egg)
 const obliquity=[0,.433,.431,.401,.441][b.b]
 const tip=at(p.body,p.eye[1]),pole=at(p.body,a)
 const sample=(u,v,raise=0)=>{
  let y=mix(a,h,v)
  if(!profiles.has(v))profiles.set(v,at(p.body,y))
  let [,front,back,r,frontY,rearY,frontW,rearW]=profiles.get(v)
  const lift=clamp((y-a)/(p.eye[1]-a),0,1)
  if(lift<.72){
   // Lay the top of the skull on an ovoid. A regular loft through the
   // last few profile samples made a straight rim at the brow.
   const q=Math.sqrt(Math.max(0,1-(1-lift)**2)),k=ease(.66,.056,lift)
   const bias=(pole[1]+pole[2])*.5
   front=mix(front,mix(bias,tip[1],q),k*.759)
   back=mix(back,mix(bias,tip[2],q),k*.779)
   r=mix(r,tip[3]*q,k*.931)
  }
  const billStart=p.upper[0][0],midpoint=p.upper[3][0],billEnd=p.lower.at(-1)[0]
  const nose=front-(b.b===2?17*ease(274,325,y)*ease(445,382,y):0)
  if(b.b===3){frontY-=Math.max(0,(frontY-579)*.44);frontW=Math.min(frontW,146)}
  if(b.b===4)frontY-=Math.max(0,(frontY-647)*.24)
  let angle=u*TAU,co=Math.cos(angle),si=Math.sin(angle)
  const z=mix(nose,back,.5-.5*co)
  const skull=ease(p.chin+10,p.chin-90,y)
  const bill=p.upper[0][0]
  const f=ease(bill-38,bill+36,y)*ease(p.chin+73,p.chin+10,y)
  const [eyeZ,eyeY,rad]=p.eye
  const eyeArea=Math.hypot((z-eyeZ)/rad,(y-eyeY)/rad)
  // Model a shallow eye socket and a brow, and a soft cheek bulge behind the mandible.
  const cap=ease(a,a+15,y),chin=ease(p.chin-14,p.chin+145,y)
  let brow=ease(2.88,.81,eyeArea)*(.46-ease(1.43,.38,eyeArea))
  const feathered=1-ease(.2,.9,co)*skull
  const down=feathered*r*.0018*(Math.sin(u*91.1+y*.078)+Math.cos(u*63+y*.03)*.5+.33*Math.sin(146.6*u+y*.2))
  r*=mix(skullRatio,1,ease(eyeY+rad*2.65,p.chin+102,y))
  const taper=egg*skull
  const cheek=1-taper*co*(co<0?.65:1)+.064*f*ease(.92,.45,co)
  let x=si*(r+down+raise)*cheek+(si>=0?1:-1)*brow*rad*.115
  if(eyeArea<2.33){
    const ring=ease(2.33,1.04,eyeArea)
    x=mix(x,(si<0?-1:1)*(socketWidth+.156*(y-eyeY)+obliquity*(z-eyeZ)-.026*rad*eyeArea**2),ring)
  }
  const vault=ease(eyeY-rad*1.29,a,y)*[0,16,30,23,12][b.b]
  const rolloff=ease(eyeY-1.25*rad,a,y)*Math.abs(si)**1.54
  const fluff=ease(p.chin+63,a+12,y)*(.5+.5*Math.cos(u*TAU*7.0+.009*y))*.007*rad
  const browRise=ease(eyeY+rad*.55,eyeY-rad*1.7,y)*ease(eyeY-4.7*rad,eyeY-rad*1.1,y)
  const browFeather=browRise*ease(.62,.9,co)*(b.b===1?6.2:3.5)
  const p0=[x*(1-.035*rolloff),-y-raise*.23+vault-rolloff*rad*.397*ease(a,a+rad*1.92,y)+fluff,z-co*(raise+down+browFeather)]
  if(v===0&&raise===0){p0[0]=0;p0[1]=vault-a+1;p0[2]=(back+front)*.5}
  let sideZ=clamp(z,front+Math.min(5,(back-front)*.09),back-Math.min(19,(back-front)*.19))
  let faceX=co>0?p.front+si*frontW:p.back-si*rearW
  let faceY=co>0?frontY:rearY

  let blend=co>0?ease(.6,.975,co):ease(.11,.83,-co)
  if(co>0){
   // Profile and frontal atlas are blended on the rounded cheeks, on both
   // sides of the central beak. Never project the eye across the front plane.
   const bSide=Math.abs(si),sign=si<0?-1:1
   const orb=ease(2.32,1.67,eyeArea)
   let transition=b.b===4?ease(.5,.708,co):ease(.562,.808,co)
   const start=[0,138,138,129,222][b.b],end=p.billY[1],join=eyeY-.31*rad
   const mappedY=start+(y-billStart)*(end-start+14)/(billEnd-billStart)
   const throat=ease(billEnd+16,billEnd+291,y)
   const bridge=ease(billStart-114,billStart-8,y)*(1-throat)
   faceY=mix(faceY,Math.min(mappedY,end+13)+Math.max(0,mappedY-end-13)*.55,bridge)
   const radius=[0,48,53,51,36][b.b]
   const headW=[0,125,139,118,83][b.b]
   const meet=ease(start-3,start+23,faceY)*ease(end+13,end-25,faceY)
   const sep=radius*meet
   const mask=ease(.0,.42,bSide)
   const xx=bSide*frontW
   const fbEyeY=[0,146,139,108,251][b.b]
   const fbLimit=[0,66,84,66,47][b.b]
   const eyeFree=1-ease(81,53,Math.abs(faceY-fbEyeY))
   const safeW=mix(fbLimit,frontW,eyeFree)
   let project=sep*.774+Math.max(0,safeW*1.09-sep*.774)*bSide
   project=mix(Math.min(bSide*safeW,safeW*.944),project,meet)
   faceX=p.front+sign*project
   transition=mix(transition,ease(.61,.837,co),ease(2.22,1.41,eyeArea))
   // The separate convex cornea covers only the iris. The textured orbital
   // skin is a continuous annulus, rigidly attached to the skull.
   if(eyeArea<1.17&&Math.abs(si)>.53){
    const d=Math.max(.0001,eyeArea)
    const k=(1.11+.055*d)/d
    const yy=eyeY+(y-eyeY)*k
    sideZ=eyeZ+(z-eyeZ)*k
    return {p:p0,uv:uv(sideZ,yy),fb:[faceX/1536,1-faceY/1024],blend:0,c:C(0xffffff).multiplyScalar(.88)}
   }
   transition*=1-orb
   blend=mix(transition,ease(-.067,.58,co),chin)
  }
  const baseDark=.185*ease(.685,1,v)+.279*(1-chin)*f*ease(.33,.904,co)
  const wingOcclusion=ease(p.shoulder[1]-70,p.shoulder[1]+75,y)*ease(.52,.06,Math.abs(co))*ease(.96,.73,v)
  const light=C(0xffffff).multiplyScalar(1-baseDark-wingOcclusion*.18)
  return {p:p0,uv:uv(sideZ,y+6*(1-cap)),fb:[faceX/1536,1-(faceY+8*(1-cap))/1024],blend,c:light}
 }
 // Fit an orthonormal frame at each socket directly from its surface tangents.
 b.sockets=[]
 for(let sign of [-1,1]){
   const [ez,ey,r]=p.eye
   const [,front,back]=at(p.body,ey)
   const u=sign*Math.acos(1-2*(ez-front)/(back-front))/TAU,v=(ey-a)/(h-a)
   const xyz=(u,v)=>V(...sample(u,v).p)
   const n=xyz(u,v),A=xyz(u+.004,v).sub(xyz(u-.004,v)),B=xyz(u,v+.003).sub(xyz(u,v-.003))
   const normal=V(sign,.156,-obliquity).normalize()
   const tangent=V(0,1,0).cross(normal).normalize().multiplyScalar(-sign)
   const top=tangent.clone().cross(normal).multiplyScalar(sign).normalize()
   b.sockets.push({n:n.addScaledVector(normal,r*.048),normal,tangent,top,sign})
 }
 const cols=112,rows=142
 let base=shellGeo(cols,rows,sample)
 let detail=[]
 // Offset overlapping feathers along the local growth direction. Primaries,
 // larger chest feathers and small head feathers have different lengths.
 for(let i=0;i<2350;i++){
  let u=noise(),v=noise()*.925+.009
  let y=mix(a,h,v),face=Math.cos(u*TAU),head=y<p.chin+20
  if(head&&face>.33&&y>p.eye[1]-p.eye[2]*2.4)continue
  if(y>p.shoulder[1]&&Math.abs(face)<.43)continue
  let scale=head?.46:face>0?.91:1.1
  let guide=!!(i%3)
  const l=(.025+noise()*.072)*scale*(guide?.68:1),w=(.005+noise()*.014)*scale*(guide?.34:1)
  const amplitude=(.004+noise()*.013)*p.foot*scale
  if(v+l>=.992)continue
  let tilt=Math.sin(TAU*u)*.014+(noise()-.5)*.012
  let arr=[]
  for(let j=0;j<4;j++){
    let q=j/3,side=j===3?.04:j===0?.6:1
    for(let k of [-1,0,1]){
     let du=k*side*w,qv=v+q*l
     let aa=sample(u+du+tilt*q,qv,amplitude*((.3+.73*q)*q-.23-.12*Math.abs(k)))
     aa.c.multiplyScalar(.94+.112*q-.064*Math.abs(k));arr.push(aa)
    }
  }
  detail.push(arr)
 }
 // Overlapping contour feathers beneath the ears. The quills are seated
 // individually; the tips slide over their neighbours during a head turn.
 const rowsNeck=b.b===3?16:14
 for(let row=0;row<rowsNeck;row++){
  let count=40+Math.floor(row*.8)
  for(let i=0;i<count;i++){
   let u=(i+(row%2)*.5+(noise()-.5)*.41)/count
   let back=.5-.5*Math.cos(u*TAU)
   let y=mix(p.chin-.009*p.foot,p.neckY-.027*p.foot,back)
   y+=((row+noise()*.67)/rowsNeck*.302-.087)*p.foot
   if(y<p.eye[1]+p.eye[2]*1.84||y>p.foot*.63)continue
   const arr=[],length=(.035+.029*noise())*p.foot/(h-a)
   let tilt=.016*Math.sin(u*TAU)+.005*(noise()-.5)
   let width=(.54+noise()*.66)/count
   let mass=.83+.136*noise()
   let amp=(.006+.006*noise())*p.foot
   let h0=(y-a)/(h-a)
   for(let j=0;j<4;j++){
    const t=j/3,diameter=[.54,.941,1,.172][j]
    for(let k of [-1,0,1]){
     let pt=sample(u+tilt*t+k*width*diameter,h0+length*t,amp*(.214-.412*(1-t)**2+.45*t-.146*Math.abs(k)))
     pt.c.multiplyScalar(mass+.096*t-.064*Math.abs(k))
     arr.push(pt)
    }
   }
   detail.push(arr)
  }
 }
 // Fine swept filaments frame the cheeks, crown and the cere. Keep them
 // off the cornea and direct each strand away from the base of the bill.
 for(let i=0;i<2150;i++){
  const side=noise()>.5?1:-1
  const u=side*(.014+.435*noise()),v=.026+.335*noise()
  const [x,py,z]=sample(u,v).p
  const [ez,ey,er]=p.eye
  if(Math.hypot(z-ez,py+ey)<er*1.91)continue
  const l=(.005+.013*noise()),w=.00057+.00155*noise()
  let tilt=side*(.006+.014*noise()),arr=[],amp=p.foot*(.0011+.0032*noise())
  for(let j=0;j<4;j++){
    const q=j/3
    for(let k of [-1,0,1]){
     const point=sample(u+k*w*(1-q*.975)+tilt*q,v+q*l*Math.sin(((-py-ey)/p.foot+.016)*6.21),amp*(q-.06))
     point.c.multiplyScalar(.962+.096*noise()+.03*q)
     arr.push(point)
    }
  }
  detail.push(arr)
 }
 const ix=[],vv=[],uv0=[],uv2=[],bl=[],colors=[],ns=[]
 for(let piece of detail){
  let k=bl.length
  for(const pt of piece){
   vv.push(...pt.p);uv0.push(...pt.uv);uv2.push(...pt.fb);bl.push(pt.blend);colors.push(...pt.c.toArray())
   let y=-pt.p[1],rr=at(p.body,y)
   let nm=V(pt.p[0],0,pt.p[2]-(rr[1]+rr[2])*.5)
   let j=clamp(Math.round((y-a)/(h-a)*rows),1,rows-1),ang=Math.atan2(nm.x,-nm.z)
   let offset=j*(cols+1)+Math.round(((ang+TAU)%TAU)/TAU*cols)
   let normal=V().fromBufferAttribute(base.attributes.normal,offset)
   normal.x+=.042*noise()-.021;normal.y+=.14*noise()-.085;normal.z+=.064*noise()-.032
   ns.push(...normal.normalize().toArray())
  }
  for(let j=0;j<3;j++)for(let i=0;i<2;i++){let t=k+j*3+i;ix.push(t,t+1,t+3,t+1,t+4,t+3)}
 }
 let featherGeo=new T.BufferGeometry();featherGeo.setIndex(ix)
 for(const [attr,values,n] of [['position',vv,3],['uv',uv0,2],['facet',uv2,2],['fusion',bl,1],['color',colors,3],['normal',ns,3]])featherGeo.setAttribute(attr,new T.Float32BufferAttribute(values,n))
 let trunkBone=new T.Bone(),neckBone=new T.Bone()
 trunkBone.add(neckBone);neckBone.position.copy(head.position);g.add(trunkBone)
 const vertebrae=b.vertebrae=neckPath(trunkBone,neckBone)
 const frame=new T.Matrix4().makeTranslation(0,p.neckY,-p.neckZ)
 const skeleton=new T.Skeleton([trunkBone,neckBone,...vertebrae],[new T.Matrix4(),frame,...vertebrae.map(()=>frame.clone())])
 const coat=b.coat=closeMap(p,false,true)
 for(let geom of [base,featherGeo]){
  let ids=[],weights=[],mantle=[]
  let m=new T.SkinnedMesh(geom,coat);g.add(m);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false
  for(let i=0;i<geom.attributes.position.count;i++){
   const y=-geom.attributes.position.getY(i),z=geom.attributes.position.getZ(i)
   const quill=geom===featherGeo?Math.floor(i/12)*12+4:i
   const rootZ=geom.attributes.position.getZ(quill)
   const rootY=-geom.attributes.position.getY(quill)
   const dorsal=ease(p.neckZ-p.foot*.105,p.neckZ+p.foot*.128,rootZ)
   const high=mix(p.chin-21,p.neckY-p.foot*.082,dorsal)
   const low=mix(p.chin+p.foot*.185,p.neckY+p.foot*.159,dorsal)
   const influence=1-ease(high,low,rootY)
   neckWeights(ids,weights,2,influence)
   const u=geom.attributes.position.getX(i),by=(y-p.chin)/p.foot
   const [,near,far,r]=at(p.body,y)
   const si=clamp(u/Math.max(r,1),-1,1)
   const back=(z-near)/(far-near)
   // The tail coverts and the mantle lie underneath the folded wing.
   // Use the species' own short contour feathers as the flight undercoat.
   const mask=ease(-.051,.107,by)*ease(.23,.525,back)
   const rump=ease(.272,.672,by)*ease(.22,.63,back)
   const panelY=by*[0,1.09,1.07,1.17,1.31][b.b]
   const wide=b.b===4?107:125
   const u2=p.front+si*wide+12*Math.sin(panelY*7)
   const top=[0,443,515,319,432][b.b],end=[0,744,696,707,780][b.b]
   const v2=mix(top,end,clamp(panelY*1.61+back*.056,0,.97))
   mantle.push(u2/1536,1-v2/1024,mask,(by-.196)*1.46*ease(.14,.78,back))
  }
  geom.setAttribute('mantle',new T.Float32BufferAttribute(mantle,4))
  geom.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geom.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  m.bind(skeleton,new T.Matrix4())
 }
 b.neckBone=neckBone;b.skeleton=skeleton
}


function headDetails(b){
 const {head,profile:p}=b,pivot=group(head,0,p.neckY,-p.neckZ)
 const [pz,py]=p.beakPivot
 const id=b.b
 const jaw=group(pivot,0,-py,pz),maxilla=group(pivot,0,-py,pz)
 b.jaw=jaw;b.upper=maxilla;b.eyes=[]
 const bridge=p.upper[3][3],length=pz-p.upper[5][1]
 for(const part of [p.upper,p.lower]){
  let lower=part===p.lower,first=part[0][0],last=part.at(-1)[0]
  let geo=shellGeo(56,48,(u,v)=>{
    let y=mix(first,last,v),[,f,r,width]=at(part,y),s=Math.sin(TAU*u),c=Math.cos(TAU*u),z=mix(f,r,.5-.5*c)
    let tz=mix(f,r,.5-.407*c),ty=clamp(y,first+3,last-3)
    // At the tomial edge, the upper sheath curves down and forward over
    // the lower mandible. The mandible broadens towards the commissure.
    const slope=ease(.33,.65,v)
    const peak=lower?0:ease(.08,.28,v)*ease(.709,.405,v)
    let x=s*width*(lower?[0,.974,1.192,.976,.994][id]:[0,1.193,.982,1.117,1.125][id])
    x*=1+(lower?.076:-.074)*c+.054*peak-.055*slope
    let height=py-y+(py-y)*(id===4?.035:id===2?-.015:.002)
    let extent=(z-pz)+(z-pz)*[0,.071,.138,.127,.317][id]
    if(lower){
     height+=bridge*[0,.119,.155,.122,.087][id]*ease(.103,.41,v)
     if(id===2){
      extent-=42*(1-v)**1.23
      height+=14*(1-v)+13*Math.sin(v*PI)
      height+=16*Math.sin(v*PI)
      ty=mix(310,379,v);tz=103+12*c
     }
     extent-=bridge*[0,.06,.22,.057,.028][id]*ease(.09,.49,v)
    }else{
     let ridge=Math.pow(Math.max(0,c),12)
     extent-=length*(ridge*.026+.029*peak)
     height+=bridge*(.29*peak-.172*v)*(.54-c*.45)
    }
    if(lower&&id===3){ty=Math.max(316,Math.min(366,ty));tz=122+14*c}
    const taper=lower?.058:.095
    const hue=C(0xffffff).multiplyScalar((lower?.863:1)*(.748+.252*ease(-.8,.53,c))*(1-taper*slope))
    return {p:[x,height,extent],uv:uv(tz,ty),fb:[(p.front+x*[0,.966,.614,.604,.591][id])/1536,1-(p.billY[0]+v*(p.billY[1]-p.billY[0]))/1024],blend:lower?0:ease(.47,.923,c),c:hue}
  })
  mesh(lower?jaw:maxilla,geo,b.horn)
 }
 const throat=mat(id===2?0x703b24:0x1a1316,.855)
 oval(pivot,0,-py-bridge*.312,pz-length*.286,bridge*.734,bridge*.519,length*.341,throat,36)
 const tongue=mat(id===2?0x9d6953:0x432938,.48)
 oval(jaw,0,-bridge*.395,-length*.356,bridge*.614,bridge*.19,length*.264,tongue,24)
 // Cere at the base of the bill. The central bridge and nostrils are flush
 // with the feathered surface. For the other two species they are in the atlas.
 if(id===4||id===2){
   let fac=id===2?1.4:1
   for(let k of [-1,1]){
    const n=V(.495*k,.39,-.78).normalize(),t=V(.78*k,-.37,.347).normalize(),up=t.clone().cross(n).normalize().multiplyScalar(k)
    const center=id===4?V(k*23.8,-352.4,84):V(k*36.7,-219.8,76)
    const geo=grid(36,10,(u,v)=>{
     const a=TAU*u,dy=fac*4.9*v*Math.sin(a),dx=fac*7.46*v*Math.cos(a)
     const d=fac*(2.27+2.66*ease(.34,.62,v)-5.8*ease(.666,1,v))
     let pale=id===2?0xf9ccac:0xc0b1a0
     let c=tint(id===2?0xb87858:0x372920,pale,ease(.42,.77,v))
     return {p:center.clone().addScaledVector(n,d).addScaledVector(t,dx).addScaledVector(up,dy),c:c.multiplyScalar(.873+.175*v)}
    },k<0)
    const o=mesh(pivot,geo,mat(0xffffff,.79,0,{vertexColors:true,side:T.DoubleSide}));o.castShadow=false
   }
 }
 let [z,y,r,x0]=p.eye
 for(const {n,normal,tangent,top,sign:k} of b.sockets){
  const eye=group(pivot,...n.toArray())
  let frame=new T.Matrix4().makeBasis(normal.clone().multiplyScalar(k),top,tangent)
  eye.quaternion.setFromRotationMatrix(frame)
  const cap=shellGeo(44,14,(u,v)=>{
    const rad=r*1.062*v,a=TAU*u,dy=rad*Math.sin(a),dz=rad*Math.cos(a)
    const surface=r*(.361-.327*v*v)
    return {p:[k*surface,dy,dz],uv:uv(z+dz*.923,y-dy*.923),c:0xffffff}
  },k>0)
  const shine=b.horn.clone()
  shine.roughness=.21;shine.onBeforeCompile=b.horn.onBeforeCompile;shine.customProgramCacheKey=b.horn.customProgramCacheKey
  const lens=mesh(eye,cap,shine);lens.castShadow=false
  const glint=oval(eye,k*.33*r,.23*r,-.224*r,.072*r,.065*r,.071*r,flat(0xfffff3,{toneMapped:false}),12)
  const lid=eyelid(eye,k,r,p.lid)
  b.eyes.push({eye,e:lens,lid,glint})
 }
 if(p.crest)coronet(b,pivot)
}
// A cockatoo's recumbent crest folds along the back of the skull. Model the
// rachis and both vanes around a curved centerline. The outer feathers trail
// slightly when the crown goes up.
function coronet(b,pivot){
 const {from:[z0,y0]}=b.profile.crest
 const base=b.crest=group(pivot,0,-y0,z0),noise=rng(18825)
 const m=mat(0xffffff,.69,0,{map:b.skin.map,vertexColors:true,side:T.DoubleSide})
 // Coordinates of the feather rachis and vane width on the profile atlas
 const upper=[[0,232,249,11],[.2,304,207,18],[.4,365,180,21],[.59,413,143,19],[.735,435,96,14],[.88,435,52,10],[1,413,18,1]]
 const middle=[[0,254,258,15],[.19,326,244,26],[.42,390,238,28],[.61,459,218,22],[.82,514,173,21],[.918,533,131,10],[1,525,80,1]]
 const lower=[[0,266,271,12],[.18,340,274,21],[.46,406,287,24],[.69,462,279,17],[.88,520,251,14],[1,551,202,2]]
 const back=[[0,276,271,15],[.21,327,280,26],[.5,386,311,26],[.81,445,319,14],[1,485,303,3]]
 const fan=[
 // Template, left/right, length, radial spread, lift, width, twist, base color
 [upper,.01,1,8,0,1.5,.52,1.05],[upper,-.28,.962,29,-12,1.48,.57,.98],
 [upper,.32,.904,24,-12,1.57,.59,1.04],[middle,-.13,.98,56,4,1.36,.41,1.04],
 [middle,.33,1,31,2,1.28,.3,1.13],[middle,-.52,.91,41,-2,1.48,.39,1],
 [middle,.56,.842,32,-7,1.27,.45,.92],[lower,.05,.97,5,7,1.44,.52,1.08],
 [lower,-.44,.917,40,-1,1.45,.58,.96],[lower,.42,.942,36,6,1.5,.56,.99],
 [back,-.61,1,31,7,1.49,.67,.96],[back,.57,1,34,13,1.25,.82,1]]
 for(let i=0;i<fan.length;i++){
  let [path,side,span,drift,rise,width,twist,value]=fan[i]
  const root=group(base)
  const sign=side<0?-1:1
  const rough=noise()*6.28
  const plume=(v,q,puff=0)=>{
   const [,z,y,w]=at(path,v),[,nz,ny]=at(path,v+.002),[,pz,py]=at(path,v-.002)
   const inv=1/Math.max(.001,Math.hypot(nz-pz,ny-py))
   const dy=(nz-pz)*inv,dz=(ny-py)*inv
   const heave=q*w*width,camber=w*(.14*(1-q*q)+.083*Math.exp(-Math.abs(q)*17)+puff)
   const roll=twist+.24*v+.06*Math.sin(5.14*v+rough)
   const sideways=Math.sin(roll)*heave+Math.cos(roll)*camber
   const height=Math.cos(roll)*heave-Math.sin(roll)*camber
   const profile=at(path,clamp(v*.964+.018,0,1))
   const light=value*(.973+.125*(q===0?1:0)+.075*q+.063*Math.sin(rough+v*7.36))*(.74+.26*ease(0,.37,v))
   return {p:[
     side*(78+32*v)+sign*(drift*v+sideways+Math.sin(v*7)*4),
     (y0-y)*span+rise*v+dy*height,
     (z-z0)*span+dz*height],
    uv:uv(profile[1]+q*dz*profile[3]*.784,profile[2]-q*dy*profile[3]*.81),c:C(0xfffdf4).multiplyScalar(light)}
  }
  const geom=grid(12,43,(u,v)=>plume(v,u*2-1),sign>0)
  mesh(root,geom,m)
  let arr=[],uv0=[],cols=[],ix=[]
  const count=46
  for(let j=0;j<count;j++){
   const d=j%2?1:-1,start=.04+.86*noise(),length=(.061+noise()*.102)*(1-start**4)
   const extent=1.035+noise()*.207
   const id=arr.length/3
   for(let l=0;l<4;l++){
    const t=l/3,hi=mix(.315,extent,t),low=hi-mix(.086,.002,t)
    for(let q of [low,hi]){
     let x=plume(Math.min(.993,start+length*t),q*d,.042+.079*t)
     arr.push(...x.p);uv0.push(...x.uv);cols.push(...x.c.toArray())
    }
    if(l<3){let u=id+2*l;ix.push(u,u+1,u+2,u+1,u+3,u+2)}
   }
  }
  const fringe=new T.BufferGeometry()
  fringe.setAttribute('position',new T.Float32BufferAttribute(arr,3))
  fringe.setAttribute('uv',new T.Float32BufferAttribute(uv0,2))
  fringe.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  fringe.setIndex(ix);fringe.computeVertexNormals()
  mesh(root,fringe,m)
  pack(root)
  root.userData={side,age:i/12}
 }
}
function folded(b,k){
 const {profile:p,g,skin}=b
 let [x,y,z]=p.shoulder
 const h=group(g,k*x,-y,z)
 const a=p.wings[0][0],t=p.wings.at(-1)[0]
 const surface=(u,v,extrude=0)=>{
  let pos=mix(a,t,v),[,f,r,cx,rx]=at(p.wings,pos)
  const tip=ease(.27,.87,v)
  cx*=.89-.46*tip
  rx*=.97+.09*tip
  let s=Math.sin(u*TAU),c=Math.cos(u*TAU)
  let x1=cx+(rx+extrude)*s
  x1-=cx*(c<0?.66:0)*c*c
  const edge=Math.sin(31*u-3.23*v)*.0022*p.foot+Math.sin(89*u-v*12.9)*.0021*p.foot
  let z1=mix(f,r,.5-.5*c)-extrude*c-c*edge+ease(.14,.91,-c)*p.foot*.012
  let q=mix(f,r,.5-.44*c)
  if(p.name==="white")q=Math.min(q,at([[620,425],[733,537],[820,578],[908,626],[1011,684],[1135,754],[1251,819],[1308,843],[1380,851]],pos)[1])
  let shade=1-.11*ease(0,-.7,s)-.03*ease(.09,0,v)-.07*ease(.86,1,v)
  const width=clamp(x1/([0,210,339,316,276][b.b]),-.01,.99)
  return {p:[k*(x1-x),y-pos,z1-z],uv:uv(q,pos),fb:[(p.back-k*width*(b.b===4?143:193))/1536,1-([0,304,349,260,385][b.b]+(b.b===4?548:601)*v)/1024],blend:ease(.39,.949,-c),c:C(0xffffff).multiplyScalar(shade)}
  }
 const geo=shellGeo(54,62,surface,k<0)
 mesh(h,geo,skin)
 // Give the upper wing its own relief and wind-swept, overlapping coverts.
 const random=rng(7),feathers=[]
 for(let band=0;band<7;band++){
  const num=band<4?11:9
  for(let i=0;i<num;i++){
   let v=.037+.087*band+.038*random(),u=.107+(i+random()*.28)/num*.352
   let length=(.105+.034*random())*(band>3?1.68:1)
   let scale=(t-a)*(.012+random()*.0098)
   feathers.push({u,v,length,scale})
  }
 }
 let line=feathers.length*5
 const detail=shellGeo(5,line-1,(u,v)=>{
   let j=Math.round(v*(line-1)),item=feathers[Math.floor(j/5)],h=(j%5)/4
   let width=.028*Math.sin((.059+h*.935)*PI)**.44,offset=u*2-1
   let du=offset*width+h*.013
   let raise=item.scale*(h**1.7-.24+.11*Math.cos(offset*PI)-offset*offset*.27)
   let vtx=surface(item.u+du,item.v+h*item.length,raise)
   vtx.c.multiplyScalar(.94+.06*h-.067*offset*offset)
   return vtx
 },k<0,false)
 let ix=[]
 for(let i=0;i<line-1;i++)if(i%5!==4)for(let j=0;j<5;j++){
  let l=i*6+j
  ix.push(...(k<0?[l,l+6,l+1,l+1,l+6,l+7]:[l,l+1,l+6,l+1,l+7,l+6]))
 }
 detail.setIndex(ix);detail.computeVertexNormals()
 mesh(h,detail,skin)
 return h
}
function tailSurface(b){
 const map=tex('rectrix-grain',()=>canvasTex(256,640,(c,w,h)=>{
  let rand=rng(13)
  c.fillStyle='#d6d6d6';c.fillRect(0,0,w,h)
  for(let side of [-1,1]){
   for(let i=0;i<798;i++){
    let v=rand(),y=i-98
    c.strokeStyle='rgba('+(v<.6?'255,255,255':'30,30,30')+','+(.081+.156*rand())+')'
    c.lineWidth=.45+rand()*1.74
    c.beginPath();c.moveTo(w*.5,y)
    c.bezierCurveTo(w*.5+side*54,y+27,w*.5+side*83,y+61,w*.5+side*w*.5,y+113+rand()*12)
    c.stroke()
   }
  }
  c.strokeStyle='#ffffff52';c.lineWidth=3;c.beginPath();c.moveTo(w*.5,0);c.lineTo(w*.5,h);c.stroke()
 }))
 return mat(0xffffff,.76,.012,{map,vertexColors:true,bumpMap:map,bumpScale:.000069,side:T.DoubleSide})
}
function tailFan(b){
 const {profile:p,g}=b
 // Ventral coverts close the gap beneath the folded primaries. The shaft
 // of each rectrix curves away from its neighbors rather than lying flat.
 const rectrices=[
 null,
 [[704,450,98,96],[769,485,105,131],[861,548,109,105],[978,636,103,82],[1080,699,101,68],[1214,772,87,48],[1358,868,67,32],[1516,985,13,7]],
 [[970,576,174,123],[1072,668,166,141],[1170,750,157,134],[1297,812,149,91],[1401,891,121,53],[1494,969,24,12]],
 [[958,542,168,105],[1098,620,164,127],[1180,701,174,131],[1243,761,184,120],[1306,815,176,95],[1387,873,173,79],[1467,950,119,41]],
 [[999,529,157,92],[1093,596,150,107],[1191,675,158,102],[1296,731,151,97],[1395,824,128,72],[1492,896,89,29]]
 ][b.b]
 const [y,z,w]=rectrices[0],[ty,tz]=rectrices.at(-1),scale=ty-y
 const fan=group(g,0,-y,z),r=rng(10)
 const ventEnd=[0,.415,.623,.531,.692][b.b]
 const primary=[null,
 [[819,452,121],[963,582,80],[1094,681,62],[1214,759,53],[1368,863,42],[1462,937,17]],
 [[1107,648,126],[1217,733,118],[1325,817,92],[1431,916,41],[1468,949,24]],
 [[1113,575,102],[1199,656,126],[1263,737,125],[1320,803,113],[1397,877,70],[1454,935,32]],
 [[1030,504,136],[1198,654,132],[1292,716,89],[1382,787,73],[1468,897,44]]][b.b]
 const cover=mesh(fan,shellGeo(36,34,(u,v)=>{
   const c=Math.cos(u*TAU),s=Math.sin(u*TAU),l=v*ventEnd
   const [h,mean,span,d]=at(rectrices,mix(y,ty,l))
   let edge=(.824+.19*Math.sin(v*PI))*(1-.9998*v**8)**.487
   const dz=mean-z-c*d*edge-.066*w,dx=s*edge*span
   let py=mix(y+22,Math.min(ty,y+scale*l+32),.95)
   let px=mean-c*d*edge*.65+13
   if(b.b===1)px=Math.max(px,341+((h-750)*.676))
   if(b.b===2)px=Math.max(px,617+((h-1120)*.612))
   if(b.b===3)px=Math.min(px,504+((h-1060)*.51))
   return {p:[dx,-scale*l+edge*3*Math.sin(u*14+v*12),dz],uv:uv(px,py),c:C(0xffffff).multiplyScalar(.807+.108*v)}
  }),b.skin)
 cover.userData.factor=0
 b.coverts=cover
 const vane=tailSurface(b)
 const colors=[null,
 [0xd0a003,0xb8a92a,0x327356,0x1e6177],
 [0x206569,0x3e99b8,0x407b4b,0x90b14d],
 [0x942329,0xd72c2b,0xd72b2a,0xc61c25],
 [0xb7aa81,0xe8debc,0xf0e6cc,0xefe5c2]][b.b]
 for(let i=-6;i<=6;i++){
  let side=i/6,idx=Math.abs(side),jitter=r()*.05
  let len=1-idx**1.88*[0,.357,.167,.101,.142][b.b]-jitter*.376
  if(i===0)len=1
  const o=mesh(fan,shellGeo(10,36,(u,v)=>{
   const d=u*2-1,l=v*len
   let end=(1-.999*v**(b.b===1?6:13))**.58
   const [h,mean,span,depth]=at(rectrices,mix(y,ty,l))
   let width=w*(.39-.065*v)*end
   let dx=side*(.702*span+.33*w*l)+width*d
   let arch=.897-1.365*idx-.448*d*Math.sign(side)-.139*d*d-.026*Math.abs(d)+.075*Math.sin(l*6.7+side*7.1)
   const dh=depth*arch*(1-.34*l)
   let dz=mean-z+dh*.784
   let py=mix(primary[0][0],primary.at(-1)[0],l)
   if(b.b===3)py=mix(1227,1446,l)
   const [,center,breadth]=at(primary,py)
   let px=center+(.613-.97*idx+.24*d)*breadth
   const shaft=1-ease(.01,.16,Math.abs(d))
   let val=(.68+.34*ease(0,.69,v))*(1-.1*idx-.162*d*d+.147*shaft)
   if(b.b===3)val*=.83
   const transition=b.b===2?ease(.47,.76,v+idx*.079):ease(.13,.8,v)
   const tone=tint(colors[0],colors[1],ease(.14,.45,v))
   tone.lerp(tint(colors[2],colors[3],ease(.45,.99,v)),transition)
   tone.multiplyScalar((val+.138)*1.412*(1-.195*d*d))
   return {p:[dx,y-h+dh*.36, dz],uv:[u,1-v],c:tone}
  },true,false),vane)
  o.userData.factor=side
 }
 return fan
}
function toes(b,k){
 const {profile:p,g}=b,[z,y,z1,y1,w]=p.thigh
 const x=k*p.legX,foot=group(b.root,x,0,0)
 // The hidden upper part of each thigh passes into the body. The skin stops
 // where the feathers meet the tarsus. All coordinates are local to the foot.
 const R=w*1.013,h=p.foot-y,shank=p.foot*[0,.062,.069,.061,.058][b.b]
 const tData=[null,[[310,665],[312,842]],[ [454,961],[450,1199]],[[387,962],[425,1223]],[[316,992],[319,1219]]][b.b]
 const ends=[null,[92,635,872,28],[97,742,883,18],[103,672,841,22],[87,721,902,20]][b.b]
 const form=(u,v,raise=0)=>{
  let a=TAU*u,si=Math.sin(a),co=Math.cos(a)
  const r=R*Math.pow(Math.max(.001,Math.sin(PI*(v*.87+.127))),.39)*(1.04+.17*Math.cos(v*PI))
  const center=mix(tData[0][0],tData[1][0],v)
  const py=mix(tData[0][1],tData[1][1],v)
  let dz=h*(.11*(1-v)**2-.004*Math.sin(v*PI)+.036*v)
  let dy=mix(h,shank*.81,v)+co*w*.09*v+raise*-.4
  return {p:[si*(r+raise),dy,dz-(r+raise)*co*1.12],uv:uv(center-co*r*.39,py),
    fb:[(p.front+k*(ends[0]+si*ends[3]))/1536,1-mix(ends[1],ends[2],v)/1024],
    blend:ease(-.59,.12,co),c:C(0xffffff).multiplyScalar(.83+.14*v)}
 }
 const thigh=group(foot)
 mesh(thigh,shellGeo(42,35,form),b.skin)
 const random=rng(87672)
 let fibers=[]
 for(let n=0;n<145;n++)fibers.push([random(),random()*.72,random()*.18+.16,.019+.032*random(),w*(.056+.148*random())])
 const rows=fibers.length*4-1
 let skirt=shellGeo(3,rows,(u,v)=>{
  let row=Math.round(v*rows),t=(row%4)/3,[ang,base,l,wide,am]=fibers[Math.floor(row/4)]
  let s=u*2-1,q=Math.min(.99,base+t*l)
  const pt=form(ang+wide*s*(1-t**4*.98)+t*.028,q,am*(t-.19-.1*s*s))
  pt.c.multiplyScalar(.92+.09*t)
  return pt
 },false,false)
 const ix=[]
 for(let j=0;j<rows;j++)if(j%4!==3)for(let i=0;i<3;i++){let l=j*4+i;ix.push(l,l+1,l+4,l+1,l+5,l+4)}
 skirt.setIndex(ix);skirt.computeVertexNormals();mesh(thigh,skirt,b.skin)
 let base=group(foot,0,0,0)
 const scale=p.foot*[0,1.43,1.59,1.46,1.33][b.b]
 let o=footMesh(base,k,scale)
 o.position.z=scale*.013
 foot.userData.digits=o
 o.scale.y*=.94
 const thickness=p.foot*.017
 const skin=mat(p.footHue,.8,.015)
 pipe(base,[[0,scale*.012,0],[k*4,shank*.7,shank*.16],[0,shank*1.36,shank*.06]],thickness,skin,9,10)
 for(let j=0;j<6;j++){
  let t=j/6
  oval(base,0,scale*.022+t*(shank-scale*.021),shank*(.1+t*.056),thickness*1.06,thickness*.4,thickness*1.08,skin,12)
 }
 foot.userData.thigh=thigh;foot.userData.claw=base
 return foot
}

export class LivingBird{
 constructor(parent,b,skin){
  let p=this.profile=profiles[b];this.b=b;this.skinId=skin
  this.obj=group(parent);this.root=group(this.obj)
  this.root.scale.set(p.size*1.09,p.size,p.size*1.06)
  this.phase=Math.random()*6;this.clock=0;this.actions={};this.open=0
  let cy=p.foot*.53
  this.body=group(this.root,0,p.foot-cy,0)
  this.g=group(this.body,0,cy,-p.center)
  this.skin=closeMap(p);this.horn=closeMap(p,true)
  this.head=group(this.g,0,-p.neckY,p.neckZ)
  bodyShell(this);headDetails(this)
  this.tail=tailFan(this);this.folded=[folded(this,-1),folded(this,1)]
  this.legs=[toes(this,-1),toes(this,1)]
  const axes=this.anchors=group(this.obj)
  const scale=p.size*p.foot/.614
  axes.scale.setScalar(scale)
  this.wings=[-1,1].map(k=>sails(axes,b,k,p.wingScale*1.12,skin))
  this.glance=[0,0,0];this.target=[0,0,0];this.next=0
 }
 move(id,t){this.actions[id]=t}
 update(t,dt,fly,walk,fast,pitch,lean=0,gliding=0,landing=0,flight=null){
  let s=this.phase,p=this.profile
  let {nibble,restLeg,grip,balance,compression,stretch,stepX,stepZ,settling,step,beat,peck,call,preen,dance,love,shake,spread,air,flare,tilt,bank,bob,wingPitch,thrust,squash,q}=pose(this,t,dt,fly,walk,fast,pitch,lean,gliding,landing,flight)
  this.coat.userData.molt.value=ease(.07,.752,spread)
  const sway=p.size*p.foot*bob
  const ribHeight=p.size*p.foot*(.235/.614)*air
  this.root.position.x=ribHeight*Math.sin(bank)
  this.root.position.y=sway+ribHeight*(1-Math.cos(bank))
  this.root.rotation.z=bank
  this.body.rotation.x=tilt
  this.body.position.x=-p.legX*.514*restLeg
  this.body.position.z=p.foot*((-.024-.052*peck)*(1-air)+.047*balance)
  this.body.position.y=p.foot*(.47-(.029*peck+.012*step*step)*(1-air))
  const gape=call*(.169+.122*Math.sin(t*32))+peck*.192+.064*dance+.191*nibble*preen
  this.jaw.rotation.x=-gape
  this.upper.rotation.x=gape*.294
  this.jaw.position.z=p.beakPivot[0]-.51*p.upper[3][3]*gape
  const cervical=clamp((tilt+.72)*.061,-.028,.025)
  this.head.position.y=-p.neckY+p.foot*(-preen*(.047+.022*nibble)+thrust*.94-(.73*(bob+compression)+.073*peck)*(1-air)-air*.006)
  this.head.position.z=p.neckZ-p.foot*(-.042*preen+air*(.017+cervical)+.012*step+(.026+balance*[0,.089,.06,.089,.135][this.b])*peck+stretch)
  this.head.quaternion.copy(q)
  this.neckBone.position.copy(this.head.position)
  this.neckBone.quaternion.copy(q)
  neckPose(this.vertebrae,this.neckBone)
  const alpha=Math.sin(tilt),beta=Math.cos(tilt)
  // Place the bases of the flight feathers between the scapulae. All
  // attachment coordinates rotate about the same pivot as the sternum.
  const sy=p.foot*(.102-.052*flare),sz=p.foot*.022
  const y0=(this.body.position.y+sy*beta-sz*alpha)*.614/p.foot
  const z0=(this.body.position.z+sy*alpha+sz*beta)*.614*1.06/p.foot
  if(this.crest){
   let display=Math.max(call,.33*peck,dance,shake,.58*love,.16+.12*Math.sin(.91*t+s))*(1-.94*this.air)
   this.crown=T.MathUtils.damp(this.crown||0,display,14,dt)
   this.crest.rotation.x=.178-.923*this.crown+.207*this.air+.014*Math.sin(t*4.2+s)
   this.crest.children.forEach((o,i)=>{
    let {side,age}=o.userData
    o.rotation.x=age*(this.crown*.205-.124)+.028*Math.sin(t*(this.air?14:3)+s-i*.28)
    o.rotation.y=side*(this.crown*.55-.205)
    o.rotation.z=-this.crown*side*.435
   })
  }
  const blink=blinkAt(this,t,peck)
  blinkEyes(this.eyes,blink)
  for(let i=0;i<2;i++){
   let sign=i?1:-1
   let leg=this.legs[i],side=sign*step
   const restFoot=Math.max(0,sign*restLeg)
   const tuck=air*(1-flare)
   // Transform the folded ankles with the body so they cannot sweep
   // through the tail or protrude through the back in a climb.
   const akY=-p.foot*.315,akZ=-p.foot*.018
   const flightY=this.body.position.y+beta*akY-alpha*akZ
   const flightZ=this.body.position.z+alpha*akY+beta*akZ
   let lift=Math.max(0,side+.66*beat*sign)
   const perchY=(lift*.058+restFoot*.185)*p.foot-(p.legX*sign*Math.sin(bank)+sway/p.size)
   const perchZ=p.foot*(sign*.112*stepZ+.028*restFoot)
   leg.position.x=sign*p.legX*(1+.59*stepX-.546*restFoot)
   leg.position.y=mix(perchY+.013*p.foot*flare*air,flightY,tuck)
   leg.position.z=mix(perchZ-.123*p.foot*flare*air,flightZ,tuck)
   leg.rotation.x=mix(.116*side+.177*flare*air,tilt-.243,tuck)
   leg.rotation.z=-bank*(1-tuck)+sign*.127*stepX
   const takeWeight=(1-tuck)*Math.max(0,-side)
   leg.userData.thigh.scale.set(1-.13*tuck+.066*takeWeight,1.227-.43*tuck-.16*squash-.226*restFoot-(.46*peck+.14*lift)*(1-tuck),1.13-.19*tuck)
   leg.userData.thigh.rotation.x=.033*side-.169*tuck+(1-tuck)*(.071-.78*perchZ/(p.foot-p.thigh[1]))
   leg.userData.digits.morphTargetInfluences[0]=Math.max(grip*(1-.74*lift),.976*tuck)
   leg.userData.claw.rotation.x=side*.141+restFoot*.20-tuck*.978+.248*flare*air
   leg.userData.claw.scale.setScalar(1-.426*tuck-.203*restFoot)
   let w=this.wings[i],fold=this.folded[i]
   fold.scale.set(1-.9*spread,1-.34*spread,1-.45*spread)
   fold.position.x=sign*p.shoulder[0]*(1-.54*spread)
   fold.visible=spread<.875
   fold.rotation.z=i?0:.14*preen
   fold.rotation.x=i?0:.073*preen
   w.update(this.clock,spread,air,wingPitch,bank,sway/this.anchors.scale.x,this.glide,y0,z0,flare)
  }
  this.coverts.scale.set(1-.267*spread,1-.39*spread,1-.41*spread)
  this.coverts.visible=spread<.84
  this.tail.rotation.y=.037*Math.sin(t*2.8+s)+lean*.16
  this.tail.rotation.x=([0,.215,.259,.23,.192][this.b]+(.289+.082*settling)*flare)*air+.014*Math.cos(t*2.8+s)+peck*.142-balance*([0,.251,.042,.01,.062][this.b]-.024*beat)
  this.tail.children.forEach(o=>{o.rotation.y=o.userData.factor*(.155+.245*flare)*spread})
 }
 dispose(){this.skeleton.dispose();this.wings.forEach(o=>o.dispose());dispose(this.obj)}
}
