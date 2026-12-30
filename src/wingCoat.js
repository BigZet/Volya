import {grid,V,rng} from './geo'
import {MathUtils} from 'three'
const {lerp:mix,smoothstep:ease,clamp}=MathUtils
const {PI,sin,cos,max,min,pow}=Math

// An outer web sits above the shorter patagium. Use this same
// cross-section for the skin, the shaft attachments and the sleeve
// around the wrist. Otherwise accelerating shafts sink into the skin.
export function tissue(x){
 const r=clamp(x/567,0,1)
 return (.549+.087*r+.012*cos(x*.121))*(1-ease(x,382,583))
}
export function relief(x,v){
 const r=clamp(x/567,0,1)
 return max(0,sin(PI*v))**.61*.039*(1-r**1.08)
}

// Shorter covert rows bury the quills of the next row. Lengths are
// measured to the *outer* edge, so distal ends nest instead of making
// a saw-tooth cutout under a folded elbow. Left and right have small
// but stable differences in size and tip rounding.
export function wingCoat(b,k,geos,vane,quills,point,edge){
 quills.lining=[]
 const random=rng(31159+b*19+73*(k+1)), jitter=()=>random()-.5
 function blade(x0,y0,x1,y1,w,arc,rank,number,camber,cols,rows,below=false){
   const f=1+.09*jitter(),tilt=jitter()*4
   const power=4.8+2.6*random(),shade=.861+.189*random()
   const sense=below?-1:1
   const first=vane.length/4
   const patch=grid(cols,rows,(u,s)=>{
     // Extra samples at the round end keep the tip smooth in profile.
     const d=2*u-1,v=1-(1-s)**1.72,z=sin(PI*v)
     const shaftX=mix(x0,x1,v)+arc*z
     const shaftY=mix(y0,y1,v)
     const radius=d*f*w*min(.995,.318+1.74*v)*pow(max(.00001,1-v**power),.427)
     const sweep=ease(x0,203,505)
     const x=shaftX+radius*(1-.38*sweep)
     const [a,c]=edge(x)
     const raw=shaftY-radius*(.195+.79*sweep)+d*z*tilt
     const y=max(a+(below?6:1),raw)
     const ramp=clamp((y-a-2)/((c-a-2)*tissue(x)),0,1)
     const h=relief(x,ramp)
     const rise=camber*ease(v,.057,.59)-.0037*(1-v)**3
     const bow=.0062*z*(.7-d*d)+.0027*d*z
     const shadeEdge=shade*(.692+.326*ease(v,0,.8)+.065*z-.097*d*d)
     return point(x,y,sense*(h+rise+bow),shadeEdge,x,y,1+number,d,v,rank)
   },k>0)
   geos.push(patch)
   if(rank===23||rank===24||rank===23.31){
     const positions=patch.attributes.position
     const at=n=>V().fromBufferAttribute(positions,n*(cols+1)+cols/2)
     const layer=below?quills.lining:quills.coat
     layer.push({root:at(0),end:at(rows),first,count:positions.count,row:below?0:rank-22,x:number/(below?14:12)})
   }
 }
 // Lesser, median and greater secondary coverts from shoulder to
 // wrist. The two longer rows have individual inertial joints.
 for(let j=0;j<3;j++)for(let i=0;i<13;i++){
   const x0=19+i*29.8+(j===1?11:1)+jitter()*8
   const carpus=ease(x0,251,385)
   const x1=x0+mix((i-4.7)*3.11,41+10*j,carpus)+jitter()*9
   const [lead,trail]=edge(x0)
   const y0=lead+5+j*18+2.7*jitter()
   const width=trail-lead
   const band=([.369,.544,.648][j]-.063*carpus+.022*sin(.919*i+j)+.012*cos(i*2.35))*width
   const y1=lead+band+(i%2===0?2:-2)+jitter()*18
   const lift=[.0227,.0176,.0077][j]
   blade(x0,y0,x1,y1,25.9+j*.46,9*jitter()+carpus*8-1.6,22+j,i,lift,6,9)
 }
 // Primary coverts sweep outward with the hand. A group of small
 // rounded leading feathers overlaps the red/yellow boundary at the
 // wrist, instead of tinting half of each long primary by UV.
 for(let j=0;j<2;j++)for(let i=0;i<8;i++){
   const x0=345+19.57*i+9*j+jitter()*6
   const lead=edge(x0)[0],r=i/7
   const x1=x0+60+21*j+.03*i+jitter()*6
   const y0=lead+11+22*j
   const y1=lead+mix(95+44*j,34+12*j,r)+8*jitter()
   blade(x0,y0,x1,y1,21.6-5*r,8,22.55+.25*j,i,.0126-.0059*j,5,7)
 }
 for(let j=0;j<2;j++)for(let i=0;i<20;i++){
   const x=9+i*18.6+jitter()*7+7*j
   const [lead,trail]=edge(x)
   const yard=(trail-lead)*(.19+.104*j+.029*sin(.831*i+j))
   blade(x,lead+2+13*j,x+6+ease(x,91,352)*36+3*j,lead+yard+17*jitter(),
     15.29+1.886*j,9*jitter(),22.15+.123*j,i,.0221-.0041*j,4,6)
 }
 // The ventral side shows a separate set of underwing coverts.
 for(let j=0;j<2;j++)for(let i=0;i<15;i++){
   const x0=16+28.6*i+13*j
   const [lead,trail]=edge(x0)
   const reach=.354+.223*j-.057*ease(x0,325,420)
   // The carpal lining rides below the bent shafts. A little more
   // camber there keeps the free gold tips underneath at high twist.
   const depth=.0108-.0053*j+j*.018*ease(x0,257,414)
   const x1=x0+1.41*(i-4)+49*ease(x0,197,433)
   blade(x0,lead+12+21*j+8*ease(x0,303,408),x1,lead+(trail-lead)*reach+10*jitter(),25.1+2*j,
     5*jitter()+5*ease(x0,255,427),23.31+j*.15,i,depth,4,6,true)
 }
 // The smallest marginal coverts curl around the leading edge and
 // overlap the roots of the lesser coverts. Bend both faces about
 // the same nose so an edge-on view never sees a strip of flat skin.
 const fringe=36
 for(let j=0;j<fringe;j++){
   const base=12+j*10.91+jitter()*3,turn=ease(base,97,364)
   const broad=10.26+2.77*jitter(),sweep=5.1+turn*15+7.86*jitter()
   const reach=21.6+10.18*jitter()-turn*4.9
   const loft=.0122+.0046*jitter(),tint=.878+.116*random()
   geos.push(grid(4,5,(u,l)=>{
     const d=2*u-1,v=1-(1-l)**1.37
     const width=pow(max(.00001,1-v**5),.44)*min(1,.63+1.81*v)
     const x=base+sweep*v+broad*d*width
     const [a,c]=edge(x)
     const leading=ease(v,0,.316),above=ease(v,.22,1)
     const offset=9.6*(1-leading)-1.78+reach*above-2.37*d*width
     const t=clamp((offset-2)/((c-a-2)*tissue(x)),0,1)
     const fold=ease(v,.01,.518),sign=2*fold-1
     const h=sign*relief(x,t)+loft*(fold-.138*(1-leading))-.0037*d*d*width-.0032*(1-leading)
     const shade=tint*(.869+.162*v-.087*d*d+.047*sin(PI*v))
     return point(x,a+offset,h,shade,x,a+offset,1+j*.313,d,v,22.058)
   },k>0))
 }
 return [[6,9,39,4],[5,7,16,3],[4,6,40,2],[4,6,30,2],[4,5,fringe,2]]
}
