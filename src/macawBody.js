import {V,rng} from './geo'
import {MathUtils} from 'three'
const {abs,min,max,sin,cos,PI}=Math
const {smoothstep:ease}=MathUtils
const along=.805,rise=Math.sqrt(1-along*along)

// Slice the scanned body in planes normal to the trunk. Intersect each
// contour with a ray from the spine. The three barycentric weights at
// the root are used for every vertex of a vane, even on a moving shoulder.
function sections(geo,chin=false){
 const {position,normal,skinIndex,skinWeight}=geo.attributes
 const p=position.array,n=normal.array,index=geo.index.array
 const stations=new Float32Array(position.count),heights=new Float32Array(position.count)
 // Each station has 64 sectors. Bound the full triangle and the
 // displacement of the ray origin over its length before indexing it.
 const cuts=chin?57:114,sectors=64,mask=sectors-1,units=sectors/(2*PI)
 const bands=Array.from({length:cuts*sectors},()=>[])
 const bin=s=>Math.floor(200*(s+(chin?.476:.253)))
 const centerX=s=>chin?0:.008*ease(s,.093,.299)
 const centerH=s=>chin?-.071+.017*ease(s,-.433,-.302):.025-.059*ease(s,-.159,-.037)+.016*ease(s,.036,.261)
 for(let i=0;i<position.count;i++){
   const y=p[i*3+1]-.31,z=p[i*3+2]-.006
   stations[i]=chin?-p[i*3+1]:along*z-rise*y
   heights[i]=chin?p[i*3+2]:rise*z+along*y
 }
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   const lower=min(stations[a],stations[b],stations[c]),upper=max(stations[a],stations[b],stations[c])
   const lo=max(0,bin(lower)),hi=min(cuts-1,bin(upper))
   if(hi<lo)continue
   const x=(p[3*a]+p[3*b]+p[3*c])/3,h=(heights[a]+heights[b]+heights[c])/3
   const s=(lower+upper)*.5,dx=x-centerX(s),dh=h-centerH(s)
   const range=Math.sqrt(dx*dx+dh*dh)
   const radius=Math.sqrt(max((p[3*a]-x)**2+(heights[a]-h)**2,
     (p[3*b]-x)**2+(heights[b]-h)**2,(p[3*c]-x)**2+(heights[c]-h)**2))+.37*(upper-lower)+.0001
   const yaw=Math.atan2(dx,dh),arc=radius>=range?PI:Math.asin(radius/range)
   const start=Math.floor((yaw-arc)*units),end=min(start+sectors-1,Math.floor((yaw+arc)*units))
   for(let j=lo;j<=hi;j++)for(let k=start;k<=end;k++)bands[j*sectors+(k&mask)].push(i)
 }
 const mass=new Float32Array(21),vertices=[0,0,0],portion=[0,0,0]
 const point=V(),axis=V(),bone=[0,0,0,0],weight=[1,0,0,0]
 function attach(){
   weight.fill(0);mass.fill(0)
   for(let j=0;j<3;j++){
     const off=4*vertices[j]
     for(let k=off;k<off+4;k++)mass[skinIndex.array[k]]+=portion[j]*skinWeight.array[k]
   }
   for(let i=0;i<mass.length;i++){
     if(mass[i]<=weight[3])continue
     let j=3
     while(j&&weight[j-1]<mass[i]){weight[j]=weight[j-1];bone[j]=bone[j-1];j--}
     weight[j]=mass[i];bone[j]=i
   }
   const sum=weight[0]+weight[1]+weight[2]+weight[3]
   for(let j=0;j<4;j++)weight[j]/=sum
 }
 function contact(s,angle,root=false){
   const dx=sin(angle),dh=cos(angle)
   const h=centerH(s),x=centerX(s)
   const list=bands[bin(s)*sectors+(Math.floor(angle*units)&mask)]
   if(!list)return 0
   let reach=0
   for(let i=0;i<list.length;i++){
     const j=list[i],a=index[j],b=index[j+1],c=index[j+2]
     const A=stations[a]-s,B=stations[b]-s,C=stations[c]-s
     if((A>0&&B>0&&C>0)||(A<0&&B<0&&C<0))continue
     const ta=dh*(p[3*a]-x)-dx*(heights[a]-h)
     const tb=dh*(p[3*b]-x)-dx*(heights[b]-h)
     const tc=dh*(p[3*c]-x)-dx*(heights[c]-h)
     if((ta>0&&tb>0&&tc>0)||(ta<0&&tb<0&&tc<0))continue
     const det=(B-A)*(tc-ta)-(C-A)*(tb-ta)
     if(abs(det)<1e-11)continue
     const u=(ta*C-tc*A)/det,v=(tb*A-ta*B)/det,w=1-u-v
     if(min(u,v,w)<-.000001)continue
     const side=w*p[3*a]+u*p[3*b]+v*p[3*c]-x
     const dist=dx*side+dh*(w*heights[a]+u*heights[b]+v*heights[c]-h)
     if(dist<=reach||(chin&&h+dh*dist<-.176))continue
     reach=dist
     vertices[0]=a;vertices[1]=b;vertices[2]=c
     portion[0]=w;portion[1]=u;portion[2]=v
   }
   if(reach>0){
     const y=h+dh*reach
     if(chin)point.set(x+dx*reach,-s,y)
     else point.set(x+dx*reach,.31+along*y-rise*s,.006+rise*y+along*s)
     const a=3*vertices[0],b=3*vertices[1],c=3*vertices[2]
     const w=portion[0],u=portion[1],v=portion[2]
     axis.set(w*n[a]+u*n[b]+v*n[c],w*n[a+1]+u*n[b+1]+v*n[c+1],w*n[a+2]+u*n[b+2]+v*n[c+2]).normalize()
     if(root)attach()
   }
   return reach
 }
 return {contact,point,axis,bone,weight}
}

const islands=[[.448,.525],[.377,.812],[.268,.562],[.506,.352],[.548,.66]]
const advance=[0,.422,.766,1],span=[.238,.86,1,.391],lift=[-.485,.324,.871,1]
// Short interlocking body feathers grow in tracts down the back, then
// sweep towards the vent. They never share a hinge with a primary.
export function mantle(geo,out){
 const {xyz,normal,colors,coords,layout,tri}=out
 const rand=rng(754321)
 const across=V(),shaft=V(),N=V(),tip=V(),seed=V(),guide=V(),face=V()
 function blade(surface,s,angle,r,length,draft,width,height,apron=false){
   const {contact,point,axis,bone,weight}=surface
   seed.copy(point)
   const angWidth=min(.311,width/r)
   if(!contact(s+length,angle+draft))return
   tip.copy(point)
   if(apron){
     // The last row on the flank bridges the hock as the bird draws
     // its feet up. Roots that turn with the calf have a shorter reach.
     if(abs(seed.x)<.069||seed.y<.115||seed.y>.183)return
     let calf=0
     for(let j=0;j<4;j++)if(bone[j]>=13&&bone[j]<=16)calf+=weight[j]
     const bridge=length*(.953-.229*ease(calf,.078,.199))
     const bend=ease(abs(angle),2.117,2.433)
     const upper=ease(seed.y,.126,.166)
     const taper=.707-.053*upper
     tip.set(seed.x*(taper-.042*bend),seed.y-bridge*(.121+.343*upper-.201*bend),seed.z+bridge*.928)
   }
   shaft.subVectors(tip,seed)
   if(shaft.lengthSq()>length*length*3.23)return
   shaft.normalize()
   across.crossVectors(shaft,axis).normalize()
   face.crossVectors(across,shaft).normalize()
   const [U,G]=islands[Math.floor(rand()*islands.length)]
   const val=.881+.155*rand()
   const tilt=(rand()-.5)*.421
   const base=xyz.length/3
   for(let j=0;j<4;j++)for(let k=-1;k<=1;k++){
     const t=advance[j],sc=k*span[j]
     const reach=t-abs(k)*t*t*(.076+.069*rand())+.022*sc
     const edge=sc*(.895+.214*rand())
     // A ray either side of the hock can land on the other side of a
     // crease. Let the vane follow gentle curvature without crossing
     // over the ankle or stretching its width to the next feather.
     guide.lerpVectors(seed,tip,reach).addScaledVector(across,width*edge)
     if(apron)guide.x+=Math.sign(seed.x)*.0076*reach*(1-reach)
     if(!contact(s+length*reach,angle+draft*t-angWidth*edge)){
        point.copy(guide);axis.copy(face)
     }else{
        const d=point.distanceTo(guide),allow=.0021+.221*width*abs(edge)
        if(d>allow){
          point.lerp(guide,1-allow/d)
          axis.lerp(face,1-allow/d).normalize()
        }
     }
     const h=lift[j]-(abs(k)*.346*span[j])
     point.addScaledVector(axis,height*h)
     xyz.push(point.x,point.y,point.z)
     N.copy(axis).addScaledVector(across,.228*sc).addScaledVector(shaft,.271*t-.064).normalize()
     normal.push(N.x,N.y,N.z)
     const dye=val*(.751+.286*t+.072*Number(k===0)-.071*abs(k))
     colors.push(dye,dye*.984,dye*.954)
     coords.push(U+.0084*sc+(t-.5)*tilt*.027,G+.028*(t-.5)+.003*sc*tilt)
     out.bone.push(...bone);out.mass.push(...weight)
     if(k>-1&&j){
       const at=base+j*3+k+1
       tri.push(at-4,at-3,at-1,at-3,at,at-1)
     }
   }
   layout.push(12)
 }

 const trunk=sections(geo)
 // Separate tracts keep the coarse back feathers off the throat and
 // leave a narrow row down the midline between the two flexing legs.
 const tracts=[['mantle',-.148,.217],['nape',-.224,-.078],['belly',-.089,.207],['hock',.091,.158]]
 for(const [zone,start,end] of tracts){
   const cape=zone==='nape',bib=zone==='belly',apron=zone==='hock'
   for(let row=0,S=start;S<end;row++){
     const rear=ease(S,.074,.245),shoulder=ease(S,-.145,-.029)*(1-ease(S,.029,.141))
     const gap=ease(S,.021,.063)*(1-ease(S,.126,.177))
     const count=apron?14:cape?12:bib?Math.floor(9-4*gap):Math.floor(35+9*shoulder-14*rear)
     const offset=.414*row+rand()*.36
     for(let c=0;c<count;c++){
       const u=(c+offset+(rand()-.5)*.331)%count/count*2-1
       let angle=u*PI
       if(cape)angle=u*.52
       if(bib)angle=PI+u*(.611-.389*gap)
       if(apron)angle=(c%2?-1:1)*(2.081+(.386/7)*((c>>1)+.46+.33*sin(row*3.1+c)+.27*u))
       const side=abs(angle),s=S+.0043*sin(6.54*angle+.571*row)+.0074*(rand()-.5)
       if(cape&&side>.776-.483*ease(s,-.167,-.085))continue
       if(zone==='mantle'){
         const leg=ease(s,.014,.078)*(1-ease(s,.137,.199))
         if(side<.613*(1-ease(s,-.149,-.027))||side>2.733-.413*leg)continue
       }
       const {point,axis}=trunk,r=trunk.contact(s,angle,true)
       if(!r||point.y<(bib?.078:.107)||axis.lengthSq()<.9)continue
       if(bib&&((point.y<.118&&abs(point.x)>.038&&point.z<.061)||point.z>.214))continue
       if(cape&&(point.y<.396||point.z<-.107||abs(point.x)>.069))continue
       const size=.826+.347*rand(),drift=rand()-.5,breadth=.841+rand()*.353,curl=.91+.321*rand()
       let length,width,height,draft
       if(apron){
         const high=ease(point.y,.111,.169)
         length=(.026+.031*high)*size
         width=(.0074+.0027*high)*breadth
         height=(.0036+.0011*high)*curl
         draft=Math.sign(angle)*(.016+.082*drift)
       }else if(bib){
         length=(.031-.004*gap)*size
         width=(.0113-.0028*gap)*breadth
         height=(.00428+.00312*ease(s,.029,.121))*curl
         draft=-.193*(angle-PI)+.061*drift
       }else{
         const cap=shoulder*ease(side,.505,1.235)*(1-ease(side,1.585,2.081))
         const hock=(1-ease(point.y,.125,.203))*ease(abs(point.x),.013,.051)
         length=(cape?.0211:.025+.009*ease(s,-.142,.041)+.004*rear-.004*cap)*size*(1-.458*hock)
         width=(cape?.00631:.0123+.0033*ease(s,-.141,.053))*breadth*(1-.574*hock)
         height=(cape?.00389:.00431+.00091*rear-.00088*cap)*curl
         draft=(.105*sin(angle)-.027*cos(3*angle+row*2.08)+.076*drift)*(cape?.49:1)
       }
       blade(trunk,s,angle,r,length,draft,width,height,apron)
     }
     if(cape)S+=.0085+.0015*rand()
     else if(apron)S+=.0139+.0013*rand()
     else if(bib)S+=.0128+.0021*rand()
     else S+=.0147+.0047*rear+.0027*rand()
   }
 }
 // Around the throat the feathers turn with the cervical column.
 // Sample in horizontal rings there so the stems follow the cheek.
 const neck=sections(geo,true)
 for(let row=0,S=-.455;S<-.257;row++){
   const collar=ease(S,-.449,-.363)
   const gap=.0078+.0026*collar
   const lower=ease(S,-.357,-.272)
   const count=32-Math.floor(9*lower),offset=row*.543+.286*rand()
   for(let c=0;c<count;c++){
     const u=((c+offset+(rand()-.5)*.371)%count/count*2-1)
     const angle=PI+u*(1.867+.113*collar-.719*lower)
     const s=S+.0026*(rand()-.5)+.00343*cos(u*PI*3.1+row*.471)
     const r=neck.contact(s,angle,true)
     const {point,axis}=neck
     if(!r||point.z<-.172||point.z>-.027||axis.lengthSq()<.9)continue
     if(point.y>.452&&point.z<-.121)continue
     const chin=ease(-point.z,.095,.152)*(1-ease(s,-.441,-.392))
     // A short row of scapular feathers covers the leading edge. Long
     // cervical vanes here used to hang over the breast as blue islands.
     const edge=ease(abs(point.x),.053,.084)*ease(point.z,-.091,-.033)*(1-ease(point.y,.397,.443))
     const length=(.0189+.00921*collar+.00317*lower-.0061*chin)*(.865+.297*rand())*(1-.312*edge)
     const draft=u*(.098+.061*collar)+.029*(rand()-.5)
     const width=(.00571+.00281*collar+.00421*lower-.00111*chin)*(.858+.316*rand())*(1-.329*edge)
     const height=(.00367+.00089*collar+.00181*lower-.00153*chin)*(.839+.351*rand())*(1-.26*edge)
     blade(neck,s,angle,r,length,draft,width,height)
   }
   S+=gap+.00193*rand()
 }
}
