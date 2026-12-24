// One continuous landscape from the glacial pass to the sheltered lagoon.
// The central river keeps its original survey so old nests and rocks line up.
import * as T from 'three'
import {C,mesh,mix,V} from './geo'
import {saturate,smooth} from './details'
import {fbm,noise} from './land'
import {basinHeight} from './basin'
import {earth} from './isleSurface'

export const RANGE=[-86,.23,-147,86,55,106]
export const CLEARINGS=[
 [29,28,9.77],[42,28,4.71],[48,28,4.991],[43,-48,11.769],[-36,61,7.671],[-21,-118,9.527],[-23.8,-111,5.173],
 [-7,-23,4.072],[-7.9,6.4,3.081],[0,12,4.91],[0,-10,4.279]
]
export function reserved(x,z,padding=0){
 for(let [cx,cz,r] of CLEARINGS){
  if((x-cx)**2+(z-cz)**2<(r+padding)**2)return true
 }
 return false
}
const S=(x,a,b)=>smooth((x-a)/(b-a))
const disk=(x,z,cx,cz,r,s)=>1-S(Math.hypot(x-cx,z-cz),r,s)
const oval=(x,z,cx,cz,rx,rz)=>Math.hypot((x-cx)/rx,(z-cz)/rz)
const bell=(x,z,cx,cz,rx,rz)=>Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2))
const warp=(x,z)=>fbm(x*.089+3.411,z*.092,3)
function teeth(x,z){
 let s=0,k=.572
 for(let i=0;i<5;i++){
  const a=noise(x,z)
  const v=1-Math.abs(a)
  s+=v*v*k
  const r=x
  x=x*1.412+z*1.331+8;z=z*1.412-r*1.331-29
  k*=.491
 }
 return s
}
// x, z, semiaxes, height above high tide, rotation, profile exponent
const islets=[
 [-46,61,18,12,3.84,-.289,.96],[-46.371,61.641,8.47,8.24,11.18,.521,.593],
 [-52,70,12.72,4.03,3.07,.534,1.2],[-63.46,59.68,12.44,10.42,6.8,.311,.84],
 [-68.37,69.411,9.614,6.71,13.7,.197,.51],[-68.173,76.241,7.441,6.788,3.31,.353,.88],
 [-64.66,87.78,5.847,5.117,5.581,.253,.804],[-42.111,91.168,16.24,5.311,2.996,.371,.91],
 [-36.021,85.478,8.183,5.751,10.313,-.831,.387],[-27.577,84.331,7.722,4.915,3.178,.43,.863],
 [-22.116,86.147,4.387,4.511,8.166,.139,.401],[-23.661,50.173,4.123,5.83,6.922,.43,.485],
 [-17.467,55.178,4.172,6.77,2.431,.694,.886],[-9.116,53.63,10.311,9.178,4.791,.319,.834],
 [-3.14,57.318,6.213,5.14,13.146,-.714,.511],[-1.441,67.62,7.267,12.067,2.32,.251,.979],
 [2.481,75.778,4.64,4.63,5.352,.182,.732],[14.381,87.163,14.384,9.246,3.94,.447,.939],
 [17.45,85.36,7.861,7.147,14.412,.552,.438],[30.916,91.826,12.473,8.19,3.16,.337,.849],
 [35.461,100.236,8.141,16.117,21.44,.499,.699],[56.381,89.161,18.413,13.768,4.17,-.73,.817],
 [68.099,85.413,22.811,13.72,19.182,-.711,.631],[49.3,70.941,9.611,5.23,6.681,.237,.591],
 [40.211,57.81,18.659,6.14,4.146,-.142,.813],[33.341,53.193,6.217,7.83,14.677,-.319,.499],
 [21.211,61.114,9.744,6.117,2.947,-.923,.871],[24.171,60.113,4.28,4.381,4.872,.238,.413],
 [-84.71,36.512,19.911,11.514,10.617,-.68,.591],[-78.613,23.619,6.313,6.512,4.253,-.333,.671],
 [-82.463,-6.183,11.116,18.519,4.167,-.588,.716],[-78.941,-12.885,7.392,10.641,14.117,-.53,.451],
 [-80,-34,10.311,15.71,19.678,.123,.441],[96.519,24.555,18.167,11.159,17.691,-.311,.518],
 [-102.781,85.71,29.736,27.165,23.772,.511,.496],[-49.6,123.433,11.772,8.572,12.13,.251,.671],
 [-47.191,122.393,18.336,9.176,4.791,.571,.972],[-149.397,47.556,27.889,39.553,26.727,.663,.679],
 [95.116,117.57,27.889,32.737,29.124,.773,.541],[116.341,89.883,26.714,19.154,25.553,.971,.577],
 [142.441,68.837,25.786,32.352,35.776,.291,.612],[114.467,-22.771,25.873,31.166,31.377,.151,.433]
].map(([x,z,rx,rz,h,angle,power])=>[x,z,rx,rz,h,Math.sin(angle),Math.cos(angle),power,Math.max(rx,rz)*1.25])
function keys(x,z,ocean){
 let h=ocean
 const n=warp(x,z),k=noise(x*.338,z*.341)
 const u=x+1.122*n,v=z+.896*noise(x*.091,z*.151)
 for(const [cx,cz,rx,rz,rise,s,c,power,bound] of islets){
  if(Math.abs(cx-x)>bound||Math.abs(cz-z)>bound)continue
  const du=u-cx,dv=v-cz
  const a=(du*c+dv*s)/rx,b=(dv*c-du*s)/rz
  const d=a*a+b*b
  if(d>1.51)continue
  const n2=n*.077+k*.023
  const roughness=rise>7?.37:.132
  const shore=1.014-d+n2
  const mound=Math.pow(Math.max(.001,shore),power)*(rise+.724)
  const q=Math.max(0,shore)
  const y=mound*(1+roughness*(n+k*.112))-.639-.167*noise(x*.399,z*.598)
  h=Math.max(h,mix(ocean,y,S(shore,-.387,.048)))
 }
 // The ruined stone landing is embedded into a sand tongue facing the bay.
 const pad=disk(x,z,-36,61,2.18,6.13)
 return mix(h,2.671+.121*noise(.279*x,.315*z),pad)
}
function foothills(x,z){
 const gx=x+4.179*noise(.026*x+.47,.039*z)
 const gz=z+3.479*noise(.031*x,.024*z-2.34)
 const v=teeth(gx*.051,gz*.064)
 const wall=fbm(gx*.041,gz*.038)
 const low=fbm(x*.246,z*.246,4)
 const inland=oval(gx,gz,.163,-24.281,72.233,76.731)
 let base=(1.037-inland)*34+wall*10.49
 base=Math.min(15.073,base)
 const rib=8*bell(gx,gz,-49.71,-11.661,7.611,22.053)+9.04*bell(gx,gz,55,-15,15.682,21.914)
 let y=base+mix(0,1,S(base,-2,10))*(.177+Math.pow(v,1.491)*9.674+rib-2.94)+low*.929
 // A succession of folded spurs and ravines skirts the ruined altar.
 const east=1-S(oval(gx,gz,47.618,-40.617,39.181,43.997),.689,1.172)
 if(east>0){
  const ravine=Math.abs(gz+37.146+.139*(gx-42)+5.68*Math.sin(gx*.111))
  const high=7.136+2.277*wall+9.841*(v-.317)+16*bell(gx,gz,65.187,-58.317,11.171,19.391)
  const slope=S(ravine,2.466,11.979)
  const bed=-.737+.164*low
  y=mix(y,mix(bed,high,slope)+low*.556,east)
 }
 const temple=1-S(Math.max(Math.abs(x-43)*.911,Math.abs(z+48)),7.231,14.841)
 y=mix(y,5.995+.291*low,temple)
 const depression=1-S(Math.hypot(x+52.167,(z+17.121)*.726),7.173,14.676)
 y=mix(y,-1.314+.45*wall,depression)
 const gate=disk(x,z,-57.727,9.152,3.736,10.696)
 y=mix(y,1.851+.236*low,gate)
 const creek=Math.abs(gx-6.93-.499*(gz-26.3))
 const flow=S(z,25,40)*(1-S(creek,1.617,8.92))
 return mix(y,-.701+.171*low,flow)
}
function highPass(x,z){
 const g=warp(x,z),grain=fbm(x*.326,z*.314,3)
 const dx=6.611*noise(x*.021861,z*.02743-4.42),dz=5.469*noise(4.17+x*.02638,.0141*z)
 const X=x+dx,Z=z+dz
 const sharp=.931*teeth(.0281*X,.0367*Z)+.069*fbm(.0173*X,.0213*Z)
 const bands=teeth(.0327*X+.061*Z,.0731*Z+3.624)
 const lower=6.889+2.227*fbm(x*.041,z*.048)+.557*grain
 let y=lower+11.12*(sharp-.412)+g*1.753
 const dist=Math.min(1,Math.max(0,-(z+81)*.0197))
 // Ice-carved ridges. A broad U-shaped pass is set back from the rock face.
 y+=31.136*bell(X,Z,-53.84,-113.716,25.93,38.167)*(.561+.853*sharp)
 y+=23.249*bell(X,Z,53.851,-128.714,21.712,46.405)*(.531+.969*sharp)
 y+=11.911*bell(X,Z,24.171,-85.31,34.336,17.19)*(.712+.69*sharp)
 y+=15.437*bell(X,Z,-6.881,-91.472,21.162,17.637)
 y+=20.881*bell(X,Z,-78.13,-84.112,29.097,18.311)*(.633+.927*sharp)
 const folded=(g*.217+.801+.279*bands)
 y+=47.818*S(Math.abs(x)+dx,78,127)*folded
 y+=63.274*S(-z-dz,137,184)*(.28+1.234*sharp)+31.58*S(-z+dz,159,205)*bands
 y+=13.92*S(-Z,155,181)*Math.sin(.112*X+.119*Z)
 y+=.274*grain
 const glacial=1-S(oval(X,Z,21,-113,27.472,39.921),.577,1.107)
 y=mix(y,.633+.276*grain+.056*g,glacial)
 const pass=1-S(Math.abs(X+21-.411*(Z+126)),3.42,17.317)
 const declination=8.717-.142*(-Z-135)+.887*grain
 y=mix(y,declination,pass*S(-z,106,128))
 const ridgeDist=oval(x+1.293*g,z+1.364*g,-23.142,-111.179,16.447,13.791)
 const ridge=32.641+1.841*grain+2.04*warp(x*.8,z*1.113)+3.72*(bands-.389)
 y=mix(y,ridge,1-S(ridgeDist,.412,1.022))
 // The mouth is open from the north. An independent stone overhang spans
 // its floor, leaving a real void large enough for a player to fly inside.
 // Further folds close the pass beyond the accessible valley. Real ridges
 // stay broad and atmospheric rather than growing into vertical spikes.
 const far=Math.max(S(-z,144,181),S(Math.abs(x),85,126))
 const horizon=24.456+21.677*teeth(X*.01381-1.987,Z*.01211)+11.14*fbm(X*.0184,Z*.0238)+.927*grain
 y=mix(y,horizon,far)
 if(y>44.61)y=44.61+9.172*Math.tanh((y-44.61)/9.172)
 const width=Math.abs(x+21.153),inside=1-S(width,5.433,9.987)
 const notch=(1-S(z,-114.871,-110.844))*(1-S(-z,124.229,137.513))*inside
 y=mix(y,10.764+.061*grain,notch)
 const landing=(1-S(width,5.081,6.874))*(1-S(z,-114.917,-113.417))*(1-S(-z,125.762,128.239))
 y=mix(y,10.883,landing)
 const nest=1-S(Math.max(Math.abs(x+23.8),Math.abs(z+111)),2.571,3.617)
 return mix(y,33,nest)
}
export function continent(){
 const valley=basinHeight()
 return (x,z)=>{
  if(z< -86)return highPass(x,z)
  const arctic=S(-z,61.277,86)
  const edge=Math.max(Math.abs(x)*.983,Math.abs(z+2.763)*.898)
  const core=1-S(edge,21.171,39.47)
  // Preserve small features such as the pool and the secret waterfall ledge.
  let h
  if(core>=1)h=valley(x,z)
  else{
   let ocean=-1.963+.459*noise(x*.131,z*.083)+.869*noise(x*.048,z*.029)
   const near=x> -112&&x<133&&z<72
   h=near?Math.max(ocean,foothills(x,z)):ocean
   if((z>27||Math.abs(x)>55)&&z> -65)h=Math.max(h,keys(x,z,ocean))
   if(arctic>0)h=mix(h,highPass(x,z),arctic)
   if(core>0)h=mix(h,valley(x,z),core)
  }
  if(x< -28&&x> -46&&z>50&&z<72){
   let fire=disk(x,z,-37.689,65.745,1.739,3.218)
   h=mix(h,2.203,fire)
   let tents=1-S(Math.max(Math.abs(x+35.981)*.954,Math.abs(z-59.79)*.711),2.629,4.28)
   h=mix(h,2.632+.099*noise(x*.219,z*.211),tents)
  }
  const treehouse=disk(x,z,29,28,5.677,14.718)
  if(treehouse>0){
   let rise=3.578+.611*fbm(x*.231,z*.224)
   h=mix(h,rise,treehouse)
  }
  return Math.max(-3.21,h)
 }
}
// Nonuniform spacing gives the creek and the shrine the finest resolution,
// with coarser terrain past the playable horizon and exact shared seam normals.
function axis(start,blocks){
 const values=[start],edges=[]
 for(let [to,n] of blocks){
  const dx=(to-start)/n
  edges.push({from:start,to,inv:1/dx,offset:values.length-1})
  for(let i=1;i<=n;i++)values.push(start+dx*i)
  start=to
 }
 const lookup=(n)=>{
  for(const e of edges)if(n<=e.to){
   if(n<e.from)return -1
   return (n-e.from)*e.inv+e.offset
  }
  return -1
 }
 return {values,lookup}
}
function mount(w,axes,heights,tx,tz,nx,nz,surface){
 const [x,z]=axes,stride=x.length
 const W=nx+1,len=W*(nz+1)
 const pos=new Float32Array(len*3),normal=new Float32Array(len*3)
 const colors=new Float32Array(len*3),uv=new Float32Array(len*2),indices=new Uint16Array(nx*nz*6)
 let index=0
 for(let v=0;v<=nz;v++)for(let u=0;u<=nx;u++){
  const i=u+tx,j=v+tz,key=i+j*stride
  const local=u+v*W,Y=heights[key],X=x[i],Z=z[j]
  const left=i?key-1:key,right=i<stride-1?key+1:key
  const back=j?key-stride:key,front=j<z.length-1?key+stride:key
  const k=3*local
  pos[k]=X;pos[k+1]=Y;pos[k+2]=Z
  const dx=(heights[left]-heights[right])/(x[Math.min(i+1,stride-1)]-x[Math.max(0,i-1)])
  const dz=(heights[back]-heights[front])/(z[Math.min(j+1,z.length-1)]-z[Math.max(0,j-1)])
  const len=1/Math.sqrt(1+dx*dx+dz*dz)
  normal[k]=dx*len;normal[k+1]=len;normal[k+2]=dz*len
  uv[local*2]=X*.31;uv[local*2+1]=Z*.31
  let shadow=1
  for(let delta of [2,6,13]){
   let a=i>=delta?heights[key-delta]:Y,b=i+delta<stride?heights[key+delta]:Y
   let c=j>=delta?heights[key-delta*stride]:Y,d=j+delta<z.length?heights[key+delta*stride]:Y
   let weight=Math.max(0,Math.min(1,(a+b+c+d-4*Y)/(delta*1.074)))
   shadow*=1-.116*weight
  }
  const tint=1+.105*noise(X*.754,Z*.714)+.089*noise(X*.186,Z*.187)
  const shade=Math.max(.4,shadow*tint)
  colors[k]=shade;colors[k+1]=shade;colors[k+2]=shade
  if(u<nx&&v<nz){
   indices[index++]=local;indices[index++]=local+W;indices[index++]=local+1
   indices[index++]=local+W;indices[index++]=local+W+1;indices[index++]=local+1
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.BufferAttribute(normal,3))
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 geo.setIndex(new T.BufferAttribute(indices,1))
 geo.computeBoundingSphere()
 const tile=mesh(w.scene,geo,surface)
 const d=geo.boundingSphere
 if(d.center.z< -176||Math.abs(d.center.x)>136||d.center.z>132)tile.castShadow=false
 tile.name='Рельеф'
 return {tx,tz,nx,nz,colors}
}
export function archipelago(w){
 const X=axis(-214,[[-95,37],[-34,77],[34,192],[96,85],[212,36]])
 const Z=axis(-227,[[-149,30],[-92,94],[-31,83],[33,184],[112,119],[206,34]])
 const width=X.values.length,height=Z.values.length
 const heights=new Float32Array(width*height),elevation=continent()
 for(let j=0;j<height;j++){
  for(let i=0;i<width;i++)heights[j*width+i]=elevation(X.values[i],Z.values[j])
 }
 function raw(x,z){
  const u=X.lookup(x),v=Z.lookup(z)
  if(u<0||v<0||u>=width-1||v>=height-1)return -2.93
  const i=Math.floor(u),j=Math.floor(v),index=i+j*width
  const dx=u-i,dz=v-j
  if(dx+dz<1)return heights[index]*(1-dx-dz)+heights[index+1]*dx+heights[index+width]*dz
  return heights[index+width+1]*(dx+dz-1)+heights[index+width]*(1-dx)+heights[index+1]*(1-dz)
 }
 w.waterLevel=RANGE[1]
 w.waterAt=(x,z)=>raw(x,z)<.251
 w.rawTerrain=raw
 w.terrain=(x,z)=>Math.max(RANGE[1],raw(x,z))
 w.waterBounds=[-111,-154,222,274]
 const surface=earth(w)
 const patches=[]
 const n=82
 for(let i=0;i<width-1;i+=n)for(let j=0;j<height-1;j+=n){
  patches.push(mount(w,[X.values,Z.values],heights,i,j,Math.min(n,width-i-1),Math.min(n,height-j-1),surface))
 }
 // Low-frequency contact light is baked into the terrain vertices. The
 // darkening follows the sampled shore and steep banks without floating
 // decals or polygon offsets, and requires no extra geometry or draw calls.
 w.darken=(x,z,rx,rz=rx,strength=.471)=>{
  const left=Math.floor(X.lookup(x-rx)),right=Math.ceil(X.lookup(x+rx))
  const north=Math.floor(Z.lookup(z-rz)),south=Math.ceil(Z.lookup(z+rz))
  if(left<0||north<0||right<0||south<0)return
  for(let {tx,tz,nx,nz,colors} of patches){
   if(left>tx+nx||right<tx||north>tz+nz||south<tz)continue
   for(let j=Math.max(tz,north);j<=Math.min(tz+nz,south);j++){
    for(let i=Math.max(tx,left);i<=Math.min(tx+nx,right);i++){
     const u=(X.values[i]-x)/rx,v=(Z.values[j]-z)/rz,r2=u*u+v*v
     if(r2>=1)continue
     let k=((j-tz)*(nx+1)+i-tx)*3
     let light=Math.max(.243,colors[k]*(1-strength*(1-r2)*(1-r2)))
     colors[k]=light;colors[k+1]=light;colors[k+2]=light
    }
   }
  }
 }
}
