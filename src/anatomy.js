import {remember} from './disposition'
import {tiered} from './birdLod'
import {eyeSurface,updateEyes} from './eyelid'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {neckPath,neckPose,neckWeights} from './neck'
import {padAngle,padAt,circularFoot} from './sway'
import {wallPad,wallAngle,hookBill} from './clingPose'
import {pose} from './posture'
import {reachFriend} from './duetPose'
import {reachShoulder,reachCheek,handTarget} from './preen'
import {tossAtBill} from './nutPlay'
import {present} from './care'
import {billFinish} from './billFinish'
import {follicles,furrow,flutter} from './featherMotion'
import {headBrace} from './thrust'
import {breastWeights,chestRig} from './breast'
import * as T from 'three'
import {V,vec,TAU,PI,C,mix,tint,rng,mesh,mat,flat,group,oval,box,cyl,pipe,rod,ring,grid,stitch,pack,tex,canvasTex,dispose,imageTex} from './geo'
import {clamp} from './shared'
import {profiles} from './profiles'
import {orbitShader,fillContour,breastVanes} from './contours'
import {articulatedFoot,clutch} from './claws'
import {rudder,steerTail} from './tailRig'
import {splitHock} from './hock'
import {footSkin,tarsometatarsus} from './scutes'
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
function closeMap(profile,isHorn=false,flight=false,sharedMolt=null){
 let map=imageTex('plumage/'+profile.name+'.webp')
 const other=imageTex('plumage/'+profile.name+'fb.webp')
 const material=mat(0xffffff,isHorn?.48:.84,isHorn?.05:0,{map,vertexColors:true,side:T.DoubleSide})
 const molt=material.userData.molt=sharedMolt||{value:new T.Vector2()}
 material.onBeforeCompile=s=>{
  s.uniforms.secondMap={value:other};s.uniforms.molt=molt
  s.vertexShader='attribute vec2 facet;attribute float fusion;varying vec3 vOther;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvOther=vec3(facet,fusion);')
  if(flight)s.vertexShader='attribute vec4 mantle;varying vec4 vMantle;varying float vShoulder;varying vec3 contourPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMantle=mantle;vShoulder=position.x;contourPos=position;')
  s.fragmentShader=(flight?'uniform vec2 molt;varying vec4 vMantle;varying float vShoulder;varying vec3 contourPos;\n':'')+'uniform sampler2D secondMap;varying vec3 vOther;\n'+s.fragmentShader.replace('#include <map_fragment>',`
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
    float lifted=mix(molt.x,molt.y,smoothstep(-26.,26.,vShoulder));
    melanin=mix(melanin,down,clamp(vMantle.z*(.24+.76*lifted),0.,1.));
  `:''}
  ${flight?orbitShader(profile):''}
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
  if(isHorn)billFinish(s)
 }
 material.customProgramCacheKey=()=> 'pennaceous-'+isHorn+'-'+(flight?profile.name:(profile.name==='white'))
 return material
}
// Geometry is immutable. Skeletons, eyes, colour uniforms and poses
// remain unique to the individual even when the flock shares a species.
const bodies=new Map(),mantles=new Map(),fans=new Map(),feet=new Map(),bills=new Map()
function bodyShell(b){
 const p=b.profile
 if(bodies.has(p))return bindContours(b,bodies.get(p))
 let [a,h]=[p.body[0][0],p.body.at(-1)[0]],noise=rng(465)
 const profiles=new Map()
 const skullRatio=[1,.901,.857,.899,.929][b.b]
 const socketCross=at(p.body,p.eye[1])
 const egg=[0,.269,.226,.221,.247][b.b]
 const dir=1-2*(p.eye[0]-socketCross[1])/(socketCross[2]-socketCross[1])
 const socketWidth=skullRatio*socketCross[3]*Math.sqrt(1-dir*dir)*(1-dir*egg)
 const obliquity=[0,.473,.468,.501,.483][b.b]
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
  const cheek=1-taper*co*(co<0?.65:1)+[0,.053,.044,.049,.112][b.b]*f*ease(.92,.45,co)
  let x=si*(r+down+raise)*cheek+(si>=0?1:-1)*brow*rad*.115
  if(eyeArea<2.33){
    const ring=ease(2.33,1.04,eyeArea)
    x=mix(x,(si<0?-1:1)*(socketWidth+.156*(y-eyeY)+obliquity*(z-eyeZ)-.026*rad*eyeArea**2),ring)
  }
  const vault=ease(eyeY-rad*1.29,a,y)*[0,13,22,17,9][b.b]
  const rolloff=ease(eyeY-1.25*rad,a,y)*Math.abs(si)**1.54
  const fluff=ease(p.chin+63,a+12,y)*(.5+.5*Math.cos(u*TAU*7.0+.009*y))*.007*rad
  const browRise=ease(eyeY+rad*.55,eyeY-rad*1.7,y)*ease(eyeY-4.7*rad,eyeY-rad*1.1,y)
  const browFeather=browRise*ease(.62,.9,co)*[0,6.1,3.8,4.7,8.1][b.b]
  const p0=[x*(1-.035*rolloff),-y-raise*.23+vault-rolloff*rad*.397*ease(a,a+rad*1.92,y)+fluff,z-co*(raise+down+browFeather)]
  fillContour(p0,b.b,y,co,p.foot,ease)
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
   const meet=ease(start-36,start+7,faceY)*ease(end+13,end-25,faceY)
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
  const baseDark=.185*ease(.685,1,v)+.231*(1-chin)*f*ease(.33,.904,co)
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
   b.sockets.push({n:n.addScaledVector(normal,r*.023),normal,tangent,top,sign})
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
 breastVanes(b.b,p,detail,sample,noise)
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
 for(let geom of [base,featherGeo]){
  let ids=[],weights=[],mantle=[]
  geom.userData.shared=true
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
  breastWeights(geom,p,geom===featherGeo)
 }
 tiered(base,[[cols,rows]])
 follicles(featherGeo,p.foot,12)
 const art={base,featherGeo,sockets:b.sockets}
 bodies.set(p,art)
 bindContours(b,art)
}
function bindContours(b,{base,featherGeo,sockets}){
 const {head,g,profile:p}=b
 b.sockets=sockets
 let trunkBone=new T.Bone(),neckBone=new T.Bone()
 trunkBone.add(neckBone);neckBone.position.copy(head.position);g.add(trunkBone)
 const vertebrae=b.vertebrae=neckPath(trunkBone,neckBone)
 const frame=new T.Matrix4().makeTranslation(0,p.neckY,-p.neckZ)
 const breast=chestRig(b,trunkBone)
 const inverse=breast.map(part=>new T.Matrix4().makeTranslation(...part.position.clone().negate().toArray()))
 const skeleton=new T.Skeleton([trunkBone,neckBone,...vertebrae,...breast],[new T.Matrix4(),frame,...vertebrae.map(()=>frame.clone()),...inverse])
 const coat=b.coat=closeMap(p,false,true)
 for(const geom of [base,featherGeo]){
  const layer=new T.SkinnedMesh(geom,geom===base?coat:closeMap(p,false,true,coat.userData.molt))
  g.add(layer);layer.castShadow=layer.receiveShadow=true;layer.frustumCulled=false
  layer.bind(skeleton,new T.Matrix4())
  if(geom===featherGeo)b.fringe=layer
  else b.core=layer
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
  const key=id+(lower?'lower':'upper')
  let geo=bills.get(key)
  if(!geo)geo=shellGeo(56,48,(u,v)=>{
    let y=mix(first,last,v),[,f,r,width]=at(part,y),s=Math.sin(TAU*u),c=Math.cos(TAU*u),z=mix(f,r,.5-.5*c)
    let tz=mix(f,r,.5-.407*c),ty=clamp(y,first+3,last-3)
    // At the tomial edge, the upper sheath curves down and forward over
    // the lower mandible. The mandible broadens towards the commissure.
    const slope=ease(.33,.65,v)
    const peak=lower?0:ease(.06,.27,v)*ease(.76,.411,v)
    const cut=ease(.395,.676,v)*ease(.98,.744,v)
    const corner=ease(.43,.93,-c)
    const ridge=Math.max(0,c)**10
    // Round the culmen independently from the cutting edge. The sides of
    // the upper sheath converge more quickly toward its ventral hook.
    const tip=ease(.667,.992,v)
    let x=s*width*(lower?[0,.807,.973,.815,.806][id]:[0,1.139,1.013,1.107,1.117][id])
    x*=1+(lower?.034:-.049)*c+.057*peak-.024*slope
    let height=(py-y)*(id===4?.979:id===2?.977:1.)
    let extent=(z-pz)*[0,1.066,1.173,1.116,1.218][id]
    if(lower){
     const cutting=(1-corner)
     // The cutting edge sits just inside the maxilla, with a round heel
     // hidden by the cheek. Do not bend or stretch it as the mouth opens.
     x*=1-.128*ease(.76,1,v)-.148*ease(.51,.167,v)*(1.08-.66*corner)
     height+=bridge*[0,.083,.086,.055,.038][id]*ease(.09,.44,v)
     height-=bridge*.069*corner*ease(.345,.061,v)
     extent-=bridge*[0,.084,.173,.089,.056][id]*(.45+.55*cutting)
     if(id===2){
      extent-=21*(1-v)**1.17
      height+=3*(1-v)+14*Math.sin(v*PI)
      ty=mix(320,388,v);tz=102+14*c
     }
     if(id===3){ty=clamp(ty,316,367);tz=120+14*c}
     if(id===4){ty=clamp(ty,431,475);tz=133+12*c}
     if(id===1){ty=clamp(ty,224,269);tz=95-9*c}
    }else{
     const side=Math.abs(s)
     const base=ease(.32,.08,v)
     x*=1+.079*cut+.038*base-(id===2?.117*ease(.486,.069,v):0)
     extent-=length*(ridge*.012+.039*peak-.008*tip)
     extent+=bridge*(.108*cut*corner+.078*side*base)
     height+=bridge*((.201*peak-.136*v)*(.52-c*.39)+[0,.061,.092,.084,.166][id]*tip-.136*side*base)
     ty=clamp(y,first+13,last-5)
    }
    const taper=lower?.081:.069
    const edge=lower?ease(.31,.084,v):ease(.21,.57,v)*ease(.94,.56,v)*corner
    const hue=C(0xffffff).multiplyScalar((lower?.856:1)*(.737+.263*ease(-.8,.53,c))*(1-taper*slope)*(.988-.219*edge))
    return {p:[x,height,extent],uv:uv(tz,ty),fb:[(p.front+x*[0,.916,.608,.618,.596][id])/1536,1-(p.billY[0]+v*(p.billY[1]-p.billY[0]))/1024],blend:lower?0:ease(.46,.933,c),c:hue}
  })
  if(!bills.has(key))bills.set(key,tiered(geo,[[56,48]]))
  mesh(lower?jaw:maxilla,geo,b.horn)
 }
 const throat=mat(id===2?0x703b24:0x1a1316,.855)
 oval(pivot,0,-py-bridge*.312,pz-length*.286,bridge*.734,bridge*.519,length*.341,throat,36)
 const tongue=mat(id===2?0xb06249:0x4c343d,.42)
 oval(jaw,0,-bridge*.298,-length*.391,bridge*.659,bridge*.196,length*.276,tongue,24)
 // Bilateral nares are recessed into a continuous band of cere.
 // The lower edge follows the horn when the upper bill lifts to call.
 const [ridgeY,ridgeZ,w,h,light,dark,spot]=[
  null,[147,48,44,14.7,0xcfa996,0x885742,0x321f18],
  [224,62,66,18,0xf4c198,0xae684b,0x552f24],
  [216,75,54,21,0xd3cfc5,0xa39a93,0x27201f],
  [353,81,39,14,0xb4a9a0,0x65594f,0x241d19]
 ][id]
 const tag=id+'cere'
 const cere=bills.get(tag)||grid(72,20,(u,v)=>{
   const s=2*u-1,d=2*v-1,side=Math.abs(s)
   const orbital=side**2
   const gap=(side-.594+d*.061)/.123,dy=(d-.254+s*s*.315)/.309
   const radius=Math.sqrt(gap*gap+dy*dy)
   const rim=Math.exp(-((radius-1.071)**2)*7.3)
   const hollow=1-ease(.34,.96,radius)
   const x=s*w*(1-.139*d)
   // The nares have to clear both the vaulted forehead and the high
   // cutting edge. Sink the outside of the saddle into the facial disk.
   const advance=[0,5.6,9.3,5.9,6.8][id]*(1-.69*d*d)*ease(.991,.743,side)
   const z=ridgeZ+w*(.568*orbital+.114*d*d+.083*d+.029*hollow-.022*rim+.518*side**6+.088*d**4)-advance
   const y=ridgeY-h*d+h*(.697*orbital-.065*rim)
   const c=tint(dark,light,.571+.144*d+.089*Math.cos(8*s)+.143*rim)
   c.lerp(C(spot),1-ease(.479,.857,radius)).multiplyScalar(.934+.071*Math.sin(u*212)*Math.cos(36*v)+.043*d)
   return {p:[x,py-y,z-pz],c}
 },true)
 if(!bills.has(tag))bills.set(tag,tiered(cere,[[72,20]]))
 const bridgeMesh=mesh(maxilla,cere,mat(0xffffff,.742,0,{vertexColors:true,side:T.DoubleSide}))
 bridgeMesh.castShadow=false
 const r=p.eye[2]
 for(const {n,normal,tangent,top,sign:k} of b.sockets){
  const eye=group(pivot,...n.toArray())
  let frame=new T.Matrix4().makeBasis(normal.clone().multiplyScalar(k),top,tangent)
  eye.quaternion.setFromRotationMatrix(frame)
  b.eyes.push(eyeSurface(eye,k,r*[0,1.036,1.029,1.065,1.16][id],id))
 }
 if(p.crest)coronet(b,pivot)
}
// A cockatoo's recumbent crest folds along the back of the skull. Model the
// rachis and both vanes around a curved centerline. The outer feathers trail
// slightly when the crown goes up.
let crestSurface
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
 const plates=[]
 if(!crestSurface)for(let i=0;i<fan.length;i++){
  let [path,side,span,drift,rise,width,twist,value]=fan[i]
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
  for(const geo of [geom,fringe]){
    const count=geo.attributes.position.count
    const ids=new Uint16Array(count*4),weights=new Float32Array(count*4)
    for(let j=0;j<count;j++){ids[4*j]=i;weights[4*j]=1}
    geo.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
    geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
    plates.push(geo)
  }
 }
 if(!crestSurface){
   crestSurface=mergeGeometries(plates)
   tiered(crestSurface,fan.flatMap(()=>[[12,43],[1,3,46,0]]))
 }
 const crest=new T.SkinnedMesh(crestSurface,m)
 crest.castShadow=crest.receiveShadow=true;crest.frustumCulled=false
 base.add(crest)
 const joints=b.crestPins=fan.map((data,i)=>{
   const bone=new T.Bone()
   bone.userData={side:data[1],age:i/12};crest.add(bone)
   return bone
 })
 b.crestSkeleton=new T.Skeleton(joints,joints.map(()=>new T.Matrix4()))
 crest.bind(b.crestSkeleton,new T.Matrix4())
}
function folded(b,k){
 const {profile:p,g,skin}=b
 let [x,y,z]=p.shoulder
 const h=group(g,k*x,-y,z),key=p.name+k
 if(mantles.has(key)){
   mesh(h,mantles.get(key),skin)
   return h
 }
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
 const shell=mergeGeometries([geo,detail])
 shell.userData.shared=geo.userData.shared=true
 tiered(shell,[[54,62]],geo)
 mantles.set(key,shell)
 mesh(h,shell,skin)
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
 if(fans.has(p)){
   const cached=fans.get(p)
   b.coverts=mesh(fan,cached.cover,b.skin)
   b.steer=rudder(fan,cached.tail,tailSurface(b))
   return fan
 }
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
 b.coverts=cover
 const all=[]
 const colors=[null,
 [0xd0a003,0xb8a92a,0x327356,0x1e6177],
 [0x206569,0x3e99b8,0x407b4b,0x90b14d],
 [0x942329,0xd72c2b,0xd72b2a,0xc61c25],
 [0xb7aa81,0xe8debc,0xf0e6cc,0xefe5c2]][b.b]
 for(let i=-6;i<=6;i++){
  let side=i/6,idx=Math.abs(side),jitter=r()*.05
  let len=1-idx**1.88*[0,.357,.167,.101,.142][b.b]-jitter*.376
  if(i===0)len=1
  const o=shellGeo(10,36,(u,v)=>{
   const d=u*2-1,l=v*len
   let end=(1-.999*v**(b.b===1?6:13))**.58
   const [h,mean,span,depth]=at(rectrices,mix(y,ty,l))
   let width=w*(.39-.065*v)*end
   let dx=side*(.702*span+.33*w*l)+width*d
   let arch=.897-1.365*idx-.448*d*Math.sign(side)-.139*d*d-.026*Math.abs(d)+.075*Math.sin(l*6.7+side*7.1)
   // The bases of the central rectrices lie underneath the rump.
   // Develop their camber as they emerge, avoiding an exposed stalk
   // between the flanking feathers when the tail spreads in flight.
   const insertion=1-ease(.014,.443,l)
   const dh=depth*arch*(1-.34*l)*(1-.827*insertion)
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
  },true,false)
  all.push(o)
 }
 const tail=mergeGeometries(all)
 tiered(cover.geometry,[[36,34]])
 fans.set(p,{tail,cover:cover.geometry})
 b.steer=rudder(fan,tail,tailSurface(b))
 return fan
}
function toes(b,k){
 const {profile:p,g}=b,[z,y,z1,y1,w]=p.thigh
 const x=k*p.legX,foot=group(b.root,x,0,0)
 // The hidden upper part of each thigh passes into the body. The skin stops
 // where the feathers meet the tarsus. All coordinates are local to the foot.
 const R=w*[0,1.119,.934,1.057,1.129][b.b],h=p.foot-y,shank=p.foot*[0,.062,.069,.061,.058][b.b]
 // The upper quills disappear into the flank. The narrower distal
 // feathers point back and down over the joint, leaving the scales clear.
 const tData=[null,[273,718,342,879],[421,961,474,1214],[322,979,431,1227],[299,992,319,1249]][b.b]
 const ends=[null,[119,97,724,903,22],[115,118,761,899,19],[109,78,736,873,15],[87,69,721,912,21]][b.b]
 const form=(u,v,raise=0)=>{
  const a=TAU*u,si=Math.sin(a),co=Math.cos(a)
  const curve=1.222-.834*v+.116*Math.sin(v*PI)
  const r=R*curve*(.052+.948*ease(0,.289,v)**.417)*(.157+.843*ease(1,.847,v)**.473)
  const center=mix(tData[0],tData[2],v)
  const py=mix(tData[1],tData[3],v*.981)
  const dz=h*(-.009*(1-v)-.079*Math.sin(v*PI)+.036*v)
  const yr=v*.964+.036*ease(.24,.81,v)
  const dy=mix(h*1.182,shank*.764,yr)+co*w*.088*v-raise*.701
  const root=C([0,0xdd922c,0xcac995,0x939594,0xd4c4ae][b.b])
  // The conure's orange breast feathers run down the front of the
  // thigh. Keep the exposed lower edges yellow where they meet the leg.
  const mixTone=b.b===1?ease(.489,.992,v-.065*co+.029*Math.sin(7*a+4*v)):
    ease(.235,.801,v+.056*co+.023*Math.sin(7*a))
  const shade=root.lerp(C(0xffffff),mixTone).multiplyScalar(.732+.195*v+.035*co-.041*Math.max(0,-k*si))
  if(b.b===1)shade.multiplyScalar(.674+.326*ease(.434,.841,v))
  const side=mix(ends[0],ends[1],v)+k*si*ends[4]*curve
  return {p:[si*(r+raise)-k*.29*w*(1-v),dy,dz-(r+raise)*co*1.143],uv:uv(center-co*r*.463,py),
    fb:[(p.front+k*side)/1536,1-mix(ends[2],ends[3],v*.963)/1024],
    blend:ease(.19,.807,co)*.778,c:shade}
 }
 const thigh=group(foot),key=p.name+k
 let cover=feet.get(key)
 if(!cover){
  const smooth=shellGeo(42,35,form)
  const random=rng(87672)
  let fibers=[]
  for(let n=0;n<181;n++)fibers.push([random(),random()*.668+.138,random()*.161+.128,.013+.029*random(),w*(.062+.103*random())])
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
  skirt.setIndex(ix);skirt.computeVertexNormals();cover=mergeGeometries([smooth,skirt]);tiered(cover,[[42,35]]);feet.set(key,cover)
 }
 mesh(thigh,cover,b.skin)
 const scale=p.foot*[0,1.391,1.507,1.427,1.317][b.b]
 const palm=scale*.015
 const base=group(foot,0,palm,0)
 const skin=b.footSkin??(b.footSkin=footSkin(b.b))
 const digits=articulatedFoot(base,k,scale,skin)
 // The body has a longer fore-aft scale. The contact solver, unlike the
 // plumage, needs equal radii in Y and Z to wrap a circular twig.
 digits.scale.y*=b.root.scale.z/b.root.scale.y
 digits.position.y=-palm
 const shaft=group(foot)
 tarsometatarsus(shaft,skin,p.foot*.0159,shank)
 Object.assign(foot.userData,{thigh,claw:base,digits,shaft,shank,origin:V(0,palm,0),restRise:h-.81*shank})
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
  furrow(this)
  this.glance=[0,0,0];this.target=[0,0,0];this.next=0
 }
 move(id,t,relativeYaw){remember(this,id,t,relativeYaw)}
 update(t,dt,fly,walk,fast,pitch,lean=0,gliding=0,landing=0,flight=null){
  let s=this.phase,p=this.profile
  let {nibble,restLeg,grip,balance,compression,stretch,m,support,settling,step,beat,peck,call,preen,dance,love,shake,spread,air,flare,tilt,bank,bob,wingPitch,thrust,squash,q}=pose(this,t,dt,fly,walk,fast,pitch,lean,gliding,landing,flight)
  this.coat.userData.molt.value.set?.(ease(.11,.648,m.wings[0].open),ease(.11,.648,m.wings[1].open))
  const sway=p.size*p.foot*bob
  const ribHeight=p.size*p.foot*(.235/.614)*air
  this.root.position.x=ribHeight*Math.sin(bank)
  this.root.position.y=sway+ribHeight*(1-Math.cos(bank))
  this.root.rotation.z=bank
  this.body.rotation.set(tilt,m.pelvis,0,'YXZ')
  this.body.position.x=-p.legX*(.537*restLeg+.105*step+.114*m.transfer)
  this.body.position.z=p.foot*(m.translate+(-.024-.052*peck)*(1-air)+.047*balance)
  this.body.position.y=p.foot*(.47-(.029*peck+.012*step*step)*(1-air))
  this.body.position.x+=m.cling.delta.x/this.root.scale.x
  this.body.position.y+=m.cling.delta.y/this.root.scale.y
  this.body.position.z+=m.cling.delta.z/this.root.scale.z
  const gape=Math.max(.56*this.pose.load.gape,.185*this.pose.mood.gasp+.239*m.yawn+.216*m.cling.gape+call*(.169+.122*Math.sin(t*32))+peck*.192+.064*dance+.191*nibble*preen+.144*(this.duet?.nibble||0)+.624*(this.care?.gape||0)+.456*(this.nut?.gape||0))
  this.jaw.rotation.x=-gape
  this.upper.rotation.x=gape*.294
  this.jaw.position.z=p.beakPivot[0]-.51*p.upper[3][3]*gape
  const cervical=clamp((tilt+.72)*.061,-.028,.025)
  this.head.position.x=p.foot*(m.leadX+.006*m.shiver+.258*m.pelvis+.021*m.transfer-.036*m.tuck*m.doze)
  this.head.position.y=-p.neckY+p.foot*(-.051*m.grasp-.044*m.doze+thrust*.94-(.73*(bob+compression-m.hop)+.073*peck)*(1-air)-air*.006)
  this.head.position.z=p.neckZ-p.foot*(.067*m.grasp-.071*m.doze+air*(.017+cervical)+(.026+balance*[0,.089,.06,.089,.135][this.b])*peck+stretch)
  headBrace(this)
  this.head.quaternion.copy(q)
  reachShoulder(this)
  reachCheek(this)
  reachFriend(this)
  present(this,this.care)
  tossAtBill(this)
  hookBill(this)
  this.neckBone.position.copy(this.head.position)
  this.neckBone.quaternion.copy(q)
  neckPose(this.vertebrae,this.neckBone,p.foot,m.puff+.438*m.nap)
  const alpha=Math.sin(tilt),beta=Math.cos(tilt)
  // Place the bases of the flight feathers between the scapulae. All
  // attachment coordinates rotate about the same pivot as the sternum.
  const sy=p.foot*(.102-.052*flare),sz=p.foot*.022
  const y0=(this.body.position.y+sy*beta-sz*alpha)*.614/p.foot
  const z0=(this.body.position.z+sy*alpha+sz*beta)*.614*1.06/p.foot
  if(this.crest){
   let display=Math.max(call,.27*peck,dance,shake,.71*love,.57*this.meet,.74*m.puff,Math.abs(m.flick),.104+.084*Math.sin(.906*t+s))*(1-.94*this.air)
   display=Math.max(display*(1-.962*m.nap),this.pose.mood.flare,.768*this.pose.mood.focus)
   this.crown=T.MathUtils.damp(this.crown||0,display,display>(this.crown||0)?17.6:8.57,dt)
   // Quiet cockatoos lay the crest over the nape. During a call the
   // central feathers rise first, followed by both outer rows.
   const drift=this.pose.weather
   this.crest.rotation.x=.736-1.355*this.crown+.106*this.air+.018*Math.sin(t*4.2+s)+.121*drift.back-.071*drift.rise
   this.crest.rotation.z=-.172*drift.across+.042*drift.ripple+.046*drift.toss
   this.crestPins.forEach((o,i)=>{
    let {side,age}=o.userData
    const q=o.userData.spring=T.MathUtils.damp(o.userData.spring??this.crown,this.crown,26-16*age,dt)
    o.rotation.x=age*(q*.18-.063)+.023*Math.sin(t*(3+11*air)+s-i*.28)+.67*(this.crown-q)
    o.rotation.y=side*(q*.531-.24)
    o.rotation.z=-q*side*.435
   })
  }
  updateEyes(this,t,dt,peck)
  for(let i=0;i<2;i++){
   let sign=i?1:-1
   const leg=this.legs[i],wing=m.wings[i]
   const {x,z,lift,rest,extend,tuck,toe,point,toeKick:kick,take,hold,airReach,crosswind,airPitch}=m.legs[i]
   // Work back from the pad contact. The shank may rotate with the
   // body only once the foot is clear of the branch.
   const akY=-p.foot*(.357+.023*airReach)
   const akZ=-p.foot*([0,.056,.093,.076,.085][this.b]+.052*airReach)
   const flightY=this.body.position.y+beta*akY-alpha*akZ
   const flightZ=this.body.position.z+alpha*akY+beta*akZ
   const dx=p.legX*(sign*(1-.528*rest)+x)
   let dy=p.foot*(m.hop+.063*lift+.161*rest+.073*extend+.021*point+.013*kick)-sway/p.size
   const dz=p.foot*(z+.028*rest+.139*extend-.159*point+.137*kick)
   const size=this.root.scale
   const pointAt=padAt(this,leg.position.set(dx,dy,dz),size)
   const roll=Math.sin(bank),upright=Math.cos(bank)
   // The shoulder rotates about the ribcage in air. Its pivot offset
   // must vanish from an extended foot, especially on a banked flare.
   const baseX=pointAt.x-this.root.position.x/size.x
   const baseY=pointAt.y-(this.root.position.y-sway)/size.y,baseZ=pointAt.z
   leg.position.x=mix(baseX*upright+baseY*roll*size.y/size.x,sign*p.legX+.029*p.foot*crosswind,tuck)
   leg.position.y=mix(baseY*upright-baseX*roll*size.x/size.y,flightY,tuck)
   leg.position.z=mix(baseZ,flightZ,tuck)
   handTarget(this,m.legs[i],i,leg.position)
   leg.rotation.set(mix(-.149*toe+.117*point-.133*kick,tilt-.243+airPitch,tuck),m.legs[i].yaw,-bank*(1-tuck),'ZXY')
   wallPad(this,i,leg.position)
   padAngle(this,leg.quaternion,bank)
   wallAngle(this,i,leg.quaternion)
   splitHock(this,leg,sign,m.legs[i],peck,squash)
   const digits=leg.userData.digits
   leg.userData.claw.rotation.x=-.164*toe+.276*rest-tuck*.926+.249*point-.198*kick-.39*extend+1.361*hold
   leg.userData.claw.scale.setScalar(1-.137*tuck-.066*rest-.031*hold)
   const unit=digits.scale.z*this.root.scale.z
   m.legs[i].clearance=(dy*size.y+sway)/unit
   m.legs[i].anklePitch=leg.userData.claw.rotation.x-.149*toe+.117*point-.133*kick
   clutch(digits,m.legs[i],mix(support,.008,Math.max(hold,m.cling.weight)),unit)
   circularFoot(digits,size)
   const w=this.wings[i],fold=this.folded[i],slide=wing.open
   const retract=ease(.186,.674,slide),part=Math.sin(Math.PI*retract)
   fold.scale.set(1-.527*retract,1-.17*retract,1-.228*retract)
   fold.position.x=sign*p.shoulder[0]*(1-.847*retract+.178*part+.076*wing.puff+.037*wing.shiver+.074*wing.brush)
   fold.visible=retract<.996
   fold.rotation.z=-sign*(.056*wing.puff+.115*wing.brush-.12*part)
   fold.rotation.x=.073*wing.brush-.076*wing.stretch
   w.update(this.clock,slide,air,wingPitch,bank,sway/this.anchors.scale.x,this.glide,y0,z0,flare,wing)
  }
  const vent=1-ease(.496,.909,spread)
  this.coverts.scale.set((1-.267*spread)*vent,(1-.39*spread)*vent,(1-.41*spread)*vent)
  this.coverts.visible=vent>.008
  flutter(this,t,dt,this.pose.care)
  steerTail(this,t,dt,lean)
 }
 dispose(){for(const leg of this.legs)leg.userData.digits.skeleton.dispose();this.splash?.mesh.dispose();this.skeleton.dispose();this.steer.skeleton.dispose();this.crestSkeleton?.dispose();this.wings.forEach(o=>o.dispose());dispose(this.obj)}
}
