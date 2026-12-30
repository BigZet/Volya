import {Vector3,Quaternion,Matrix4,MathUtils,Color} from 'three'
import {grid,rng} from './geo'
import {follow,marker} from './wingFold'
const {min,max,sin,cos,pow,PI,floor}=Math
const {lerp:mix,smoothstep:ease,clamp}=MathUtils
const v=()=>new Vector3()
const uAxis=v(),sAxis=v(),dorsal=v(),arc=v(),down=v()
const matrix=new Matrix4(),inverse=new Quaternion()
const anchor={position:v(),quaternion:new Quaternion()}

// Cross sections from the nape to the rump. Samples at 0.05 intervals
// in the neutral rig. Each triplet is dorsal height (negative depth),
// outer radius with the ulna tucked, and depth at that radius, x 1000.
// Working in this plane keeps the mantle aligned as the keel pitches.
const back=[
 [[-126,84,20],[-110,113,35],[-102,145,53],[-96,154,47],[-88,153,49],[-76,148,49],[-62,130,48],[-43,118,36],[-23,97,30]],
 [[-158,107,-8],[-142,121,15],[-108,138,41],[-91,165,33],[-81,168,26],[-70,159,36],[-48,141,42],[-24,122,53],[17,94,58]],
 [[-125,119,15],[-116,135,39],[-96,156,56],[-87,171,31],[-81,174,34],[-65,160,40],[-42,143,42],[-7,118,53],[23,91,54]],
 [[-99,103,30],[-69,123,48],[-52,153,67],[-46,162,63],[-33,162,55],[-4,150,62],[21,137,69],[62,119,69],[78,88,84]],
 [[-75,80,-12],[-59,91,64],[-27,115,93],[-7,141,86],[7,143,95],[23,137,91],[42,126,97],[59,109,96],[75,85,97]]
]
const axis=[.633,.840,.930,.854,.801]
const nx=8,nz=9,strip=.239,reach=.4
// Displacement of the tail coverts as the tail falls into line with
// the trunk. At the last part of the mantle the two tracts overlap,
// instead of leaving a shelf of red feathers above a blue rump.
const settling=[.029,.017,.013,.031,.013]

// The material coordinates describe each vane, so neither the grain
// nor the colour drifts as its root and its tip slide past each other.
export function scapulaPatch(k,b,list,field){
 const seed=rng(75436+b*71+(k>0?0:7872))
 let amount=0
 const rows=13
 for(let j=0;j<rows;j++){
   const band=j/(rows-1)
   const columns=11+Math.round(4*sin(PI*band))
   const bank=1-.228*ease(band,.519,.93)
   for(let i=0;i<columns;i++){
     const x=clamp((i+.34+.36*(j%2)+.41*(seed()-.5))/columns,0,1)
     const start=.006+.803*x*bank
     const root=.082+(.737-.178*x*x)*band+seed()*.053+.008*x
     const end=mix(.17,.192,x)*(.743+.388*seed())*(1-.327*ease(band,.637,1))
     const run=(.071+.094*seed())*ease(x,.053,.531)*(1-.391*band)
     const width=(.92+.413*seed())/columns*(1-.241*ease(x,0,.32))
     const loft=.0028+.0037*seed(),curve=(seed()-.5)*.064
     const rough=.862+.187*seed(),tilt=.026*(seed()-.5)
     const darkness=.029+.067*x
     const geo=grid(4,5,(u,l)=>{
       l=1-(1-l)**1.39
       const d=2*u-1,f=sin(PI*l)
       const spread=width*pow(max(.00001,1-l**4.9),.48)*min(1,.317+1.384*l)
       const r=start+run*l+curve*f+d*spread
       const t=root+end*l+tilt*d-.293*d*spread
       const place=r<0?.069*Math.tanh(r/.069):min(r,.999)
       const h=loft*(.931*l+.331*f-1.026*(1-l)**2-.39*d*d)
       const shade=rough*(.816+.197*l-.062*d*d-darkness*(1-l)+.041*f)
       field.push(1+start+run,d,l,28+clamp(root+end,.0001,.9999))
       return {p:[k*place*strip,h,clamp(t,0,.999)*reach],uv:[.075+.224*place,.889-.212*t],c:new Color(shade,shade,shade)}
     },k>0)
     list.push(geo)
     amount++
   }
 }
 return [4,5,amount,3]
}

export function scapulaWeights(indices,weights,pos,first,k){
 // A narrow overlap from each side extends beyond the spine. Carry
 // that free edge on the centre row, never mirror its skin weights.
 const u=clamp(k*pos.x*(nx-1)/strip,0,nx-1)
 const t=clamp(pos.z*(nz-1)/reach,0,nz-1)
 const i=min(nx-2,floor(u)),j=min(nz-2,floor(t))
 const a=u-i,b=t-j,o=first+i+nx*j
 indices.push(o,o+1,o+nx,o+nx+1)
 weights.push((1-a)*(1-b),a*(1-b),(1-a)*b,a*b)
}

export function shoulderTract(k,b,span,joint,height){
 const sa=sin(axis[b]),ca=cos(axis[b]),scale=1/span
 const point=(r,s,d)=>new Vector3(k*r,-s*sa-d*ca,s*ca-d*sa)
 const rows=back[b],mounts=[],links=[]
 for(let j=0;j<nz;j++){
   const s=-.094+.05*j,t=j/(nz-1)
   const [top,side,bottom]=rows[j].map(x=>x*.001)
   const outer=.165+.061*sin(PI*t)+.014*ease(t,.029,.485)
   const leading=1-ease(t,0,.312)
   const z=mix(-.036,.182,t)
   const track=marker(new Vector3(outer*k,height(outer,z)+.012+.009*(1-ease(t,.329,.721))-.041*leading,z))
   const guide={turn:track,tip:v(),normal:v(),axis:v(),sensor:v()}
   links.push(guide)
   for(let i=0;i<nx;i++){
     const r=i/(nx-1),angle=1.478*r
     const root=point(-.002,s,top-.009*ease(t,.676,.903))
     const edge=ease(t,0,.197)*(1-ease(t,.688,.979))
     const folded=point((side+.007*edge)*sin(angle),s,
       top+(bottom-top)*(1-cos(angle))-.013*sin(PI*r)*edge)
     // Anchor the short medial vanes on the vertebral tract. The
     // lateral ones follow the rotating patagium, with a round tangent
     // at the shoulder and a shallow tangent at the wing.
     const x2=point(side*.561,s,top-.004*edge-.012*ease(t,.59,.832))
     const along=point(side*.912,s,top+.033-.029*ease(t,.326,.862))
     const saddle=b===0?.0064*ease(t,.211,.483)*(1-ease(t,.604,.881)):0
     const lay=(settling[b]*ease(t,.658,1)+saddle)*(1-ease(r,.372,.752))
     const rootY=.089*leading+.021*ease(t,.853,1)*ease(r,.136,.636)+.006*(1-ease(r,0,.243))*(1-ease(t,.443,.753))
     const rim=.016*ease(r,.753,1)+.011*ease(r,.337,.76)*(1-ease(t,.11,.286))
     const tuck=point(0,0,rootY+rim)
     folded.add(tuck);root.add(tuck);x2.add(tuck);along.add(tuck)
     const w=1-r
     const base=root.multiplyScalar(w*w*w).addScaledVector(x2,3*w*w*r)
     const bend=3*w*r*r,end=r*r*r
     const jointAt=new Vector3(k*r*strip,0,t*reach)
     mounts.push({guide,base,along,bend,end,r,t,edge,folded,lay,bone:joint(jointAt)})
   }
 }
 return {mounts,links,scale,k,down:point(0,0,1)}
}

// A small moving surface shared by the scapulars on one side. Bone
// guides have no inertia of their own. They follow the current shoulder
// in body space and the current arm in wing space, also during folding.
export function coverShoulder(tract,bed,wrap,offset,rotation,pose,trim=0){
 const {links,mounts,scale,k}=tract
 inverse.copy(rotation).invert()
 for(let j=0;j<nz;j++){
   const g=links[j]
   follow(anchor,g.turn,bed)
   g.tip.copy(anchor.position)
   g.normal.set(0,1,0).applyQuaternion(anchor.quaternion)
   g.axis.set(k,0,0).applyQuaternion(anchor.quaternion)
   g.sensor.copy(g.tip).addScaledVector(g.axis,-.113)
 }
 const extent=1-wrap
 down.copy(tract.down).applyQuaternion(inverse).multiplyScalar(scale*extent*(.386+.614*trim))
 const drive=pose.stroke
 // As the ulna rises, the inner row lifts the overlying mantle.
 // Keep the trailing edge on its own side of the nearest secondaries.
 const support=.027*extent*ease(drive.upper,.424,1.116)
 const breath=clamp(.17*(pose.puff||0)+.08*(pose.brush||0)+.024*(drive.charge||0),0,.22)
 for(const a of mounts){
   const {guide:g,base,bend,end,r,t,edge,folded,bone}=a
   const p=bone.position
   arc.copy(base).addScaledVector(a.along,bend*.537).multiplyScalar(scale)
   arc.addScaledVector(offset,-scale*(1-end-.463*bend)).applyQuaternion(inverse)
   arc.addScaledVector(g.tip,end).addScaledVector(g.sensor,.463*bend)
   p.subVectors(folded,offset).multiplyScalar(scale).applyQuaternion(inverse)
   p.lerp(arc,extent).addScaledVector(down,a.lay)
   const rise=(.054*breath+.0043*(drive.buffet||0))*sin(PI*r)*edge
   const pressure=support*ease(r,.29,.69)*(1-.55*ease(r,.79,1.06))*ease(t,.29,.536)*(1-ease(t,.836,1))
   p.addScaledVector(g.normal,rise+pressure)
 }
 // Tangents come from the same control surface as the roots. There are
 // no hard-coded world normals that could flip on the recovering wing.
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const o=i+j*nx
   uAxis.subVectors(mounts[i===nx-1?o:o+1].bone.position,mounts[i?o-1:o].bone.position).multiplyScalar(k)
   sAxis.subVectors(mounts[j===nz-1?o:o+nx].bone.position,mounts[j?o-nx:o].bone.position)
   dorsal.crossVectors(sAxis,uAxis).normalize()
   sAxis.normalize()
   uAxis.crossVectors(dorsal,sAxis).normalize()
   mounts[o].bone.quaternion.setFromRotationMatrix(matrix.makeBasis(uAxis,dorsal,sAxis)).normalize()
 }
}
