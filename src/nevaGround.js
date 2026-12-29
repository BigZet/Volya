import {riverVisibility} from './nevaWaterSight'
import {asphalt} from './nevaRoadwork'
export {asphalt}
import * as T from 'three'
import {C,group,mat,mesh,mix,PI,TAU,tex,textured,V} from './geo'
import {tile} from './details'
import {streetProgram} from './nevaOcclusion'
import {rainProgram} from './nevaPuddles'
import {water} from './land'
import {Panorama,coords,district} from './nevaMesh'
import {WALK,ROAD,RIVER,canals,roads,bridges,inList,wet,heightAt} from './nevaPlan'
import {openingBridge} from './nevaDrawbridge'
import {palaceBridge} from './nevaPalaceBridge'

const basalt=0x4e535a,iron=0x273939,brass=0xaf9566
const apron=[-342,-362,362,341]
const parks=[
 [-80.7,-59.98,-49.61,-16.157],[-43.594,15.316,-15.879,43.39],
 [-3.378,-7.135,26.584,12.873],[2.341,28.591,18.943,44.733],
 [-70.023,-2.864,-58.811,20.348],[-70.185,61.215,-31.302,89.416],
 [59.573,15.355,72.461,42.321],[-41.513,-142.92,26.743,-114.636],
 [61.123,73.416,80.361,87.247],[59.414,-65.381,89.014,-43.332]
]
const surfaceId=(x,z)=>wet(x,z)?0:inList(roads,x,z)?1:inList(parks,x,z)?3:2
const edges=(k,rects)=>[...new Set(rects.flatMap(a=>[a[k],a[k+2]]))].sort((a,b)=>a-b)
export function configureRiver(w){
 w.terrain=heightAt
 w.rawTerrain=(x,z)=>wet(x,z)?-1.831:heightAt(x,z)
 w.waterLevel=RIVER
 w.waterAt=wet
 w.waterBounds=[-145,-181,303,356]
 riverVisibility(w)
 w.nevaWater=water(w,{x:0,z:0,y:RIVER-.027,width:768,depth:764})
}
export function ironwork(m){
 if(m.lace)return m.lace
 const map=tile('neva/lace',(c,W,H)=>{
  c.clearRect(0,0,W,H)
  c.strokeStyle=c.fillStyle='white'
  c.lineWidth=9;c.lineJoin='round'
  // Cast iron grille with turned spindles and interlocking foliate scrolls.
  for(let i=0;i<5;i++){
   let x=i*W/4
   c.fillRect(x-5,0,10,H)
   for(let y of [31,61,H-64,H-33]){
    c.fillRect(x-12,y-4,24,8)
   }
   for(let q of [-1,1]){
    c.beginPath();c.moveTo(x,H/2-32);c.bezierCurveTo(x+q*46,48,x+q*117,76,x+q*109,139)
    c.bezierCurveTo(x+q*102,176,x+q*57,151,x+q*83,130);c.stroke()
    c.beginPath();c.moveTo(x,H/2+32);c.bezierCurveTo(x+q*46,H-48,x+q*117,H-76,x+q*109,H-139)
    c.bezierCurveTo(x+q*102,H-176,x+q*57,H-151,x+q*83,H-130);c.stroke()
   }
   c.beginPath()
   c.moveTo(x,H*.39);c.lineTo(x+22,H*.5);c.lineTo(x,H*.61);c.lineTo(x-22,H*.5);c.fill()
   if(i<4){
    c.beginPath();c.arc(x+W*.125,H*.5,64,0,TAU);c.stroke()
    c.beginPath();c.arc(x+W*.125,H*.5,49,0,TAU);c.stroke()
    for(let j=0;j<6;j++){
     const a=j*PI/3
     c.beginPath();c.arc(x+W*.125+21*Math.cos(a),H*.5+21*Math.sin(a),11,0,TAU);c.fill()
    }
   }
  }
  for(let y of [5,48,H-48,H-5])c.fillRect(0,y-5,W,10)
 },1024,448)
 let material=m.lace=mat(0xffffff,.489,.462,{map,vertexColors:true,alphaTest:.376,side:T.DoubleSide})
 material.userData.shadow=false
 material.alphaToCoverage=true
 return material
}
export function rail(w,q,m,cx,y,cz,length,scale=1,label='Чугунная ограда',hit=false){
 if(length<.292)return
 const r=scale,shade=0x223030
 q.box(cx,y+.89*r,cz,length,.054*r,.061*r,m.cast,shade,63)
 q.box(cx,y+.128*r,cz,length,.045*r,.044*r,m.cast,shade,63)
 q.plane(cx,y+.518*r,cz,length,.763*r,ironwork(m),shade,coords(0,0,Math.max(1,Math.round(length/(1.79*r))),1))
 const n=Math.max(1,Math.round(length/(2.372*r)))
 for(let i=0;i<=n;i++){
  let u=cx+length*(i/n-.5)
  q.box(u,y+.491*r,cz,.088*r,.982*r,.092*r,m.cast,shade,47)
  q.box(u,y+.082*r,cz,.131*r,.144*r,.131*r,m.cast,iron,47)
  q.box(u,y+.967*r,cz,.128*r,.037*r,.128*r,m.cast,brass,47)
 }
 if(w){
  const a=q.point(cx-length*.5,y+.919*r,cz),b=q.point(cx+length*.5,y+.919*r,cz)
  if(label)w.perch(a,b,label)
  if(hit){
   const [x,,z]=q.point(cx,y,cz)
   w.hit(x,y+.461*r,z,Math.abs(b[0]-a[0])+.057,.922*r,Math.abs(b[2]-a[2])+.057)
  }
 }
}
export function shoreRuns(){
 // Partition the pavement into non-overlapping strips without stacking
 // transparent or z-fighting planes. Join any collinear granite edges.
 const rectangles=[...roads,...canals,...parks,...bridges,[...apron]]
 const xs=edges(0,rectangles),zs=edges(1,rectangles)
 const rows=[],front=[],side=[]
 for(let i=0;i<zs.length-1;i++){
  const z=(zs[i]+zs[i+1])*.5,row=[]
  for(let j=0;j<xs.length-1;j++)row.push(surfaceId((xs[j]+xs[j+1])*.5,z))
  rows.push(row)
 }
 const flats=[]
 const id=(i,j)=>rows[i]?.[j]
 function addLine(axis,i,store){
  const values=axis?xs:zs
  const v=axis?zs[i]:xs[i]
  let type='',start=0
  for(let j=0;j<values.length;j++){
   const a=axis?id(i-1,j):id(j,i-1),b=axis?id(i,j):id(j,i)
   let code=''
   if(a!==undefined&&b!==undefined){
    const xx=axis?(values[j]+values[j+1])*.5:v,zz=axis?v:(values[j]+values[j+1])*.5
    const span=inList(bridges,xx,zz)||(!axis&&Math.abs(v-58)<.01&&zz>30.79&&zz<35.67)
    if((!a)!==(!b))code=(a?'1':'2')+(span?'B':'S')
    else if(a!==b&&a!==0&&b!==0&&(a===1||b===1))code=(a!==1?'1':'2')+'K'
   }
   if(code!==type){
    if(type&&values[j]-start>.0001)store.push([v,start,values[j],type])
    start=values[j];type=code
   }
  }
 }
 for(let i=1;i<zs.length-1;i++)addLine(1,i,front)
 for(let j=1;j<xs.length-1;j++)addLine(0,j,side)
 for(let i=0;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){
  const kind=id(i,j)
  if(kind===0)continue
  let u=j+1,v=i+1
  while(id(i,u)===kind)u++
  outer:while(v<rows.length){
   for(let k=j;k<u;k++)if(id(v,k)!==kind)break outer
   v++
  }
  for(let k=j;k<u;k++)for(let r=i;r<v;r++)rows[r][k]=0
  flats.push([xs[j],zs[i],xs[u],zs[v],kind])
 }
 return {flats,front,side}
}
function tidewall(w,root,m,data,side){
 const [v,start,end,type]=data
 const sign=type[0]==='1'?1:-1
 const along=side?0:1
 const x=side?v:(start+end)*.5,z=side?(start+end)*.5:v
 const q=root.cloneAt(x,z,side?sign*Math.PI/2:sign===1?0:Math.PI)
 const len=end-start
 const far=x< -148||x>166||z< -201||z>197
 if(type[1]==='K'){
  q.box(0,ROAD+.052,-.089,len,.169,.178,m.stone,0xf3f7ff,9)
  // Thin grout joints on curb stones.
  if(!far){
   const n=Math.round(len/1.138)
   for(let j=1;j<n;j++){
    q.box((j/n-.5)*len,ROAD+.071,-.091,.007,.139,.187,m.plain,0x4b4541,9)
   }
  }
  return
 }
 const bridge=type[1]==='B'
 const h=bridge?ROAD-.013:WALK
 q.box(0,h*.5-.152,-.228,len,h+.304,.456,m.limestone,0xb2a299,1,[.273,.273,.877,.877])
 q.box(0,.52,-.187,len,.894,.396,m.stone,0x847c74,1,[.441,.442,.82,.82])
 if(bridge)q.box(0,h-.198,-.189,len,.392,.424,m.stone,0xaaa59b,1)
 if(!bridge){
  q.box(0,h-.115,-.178,len,.32,.515,m.stone,0xc9bab6,15)
  q.box(0,h+.106,-.171,len,.162,.574,m.stone,0xe8dad5,31)
  if(!far&&len>1){
   // Opening in the north quay for the brig's folding gangway.
   const span=(a,b)=>rail(w,q,m,sign*((a+b)*.5-x),h+.183,-.177,b-a-.061,.971,'Парапет набережной')
   if(!side&&sign===1&&v===-103&&start<46&&end>49){span(start,46.6);span(48.2,end)}
   else if(!side&&(v===101||v===116)&&start< -84&&end> -74){
    const ladder=-79.04-3.461*sign
    span(start,ladder-.509);span(ladder+.509,end)
   }
   else rail(w,q,m,0,h+.183,-.177,len-.061,.971,'Парапет набережной')
  }
 }
 if(far)return
 // Stone walls keep a low flight from jumping vertically onto a quay.
 const [bx,,bz]=q.point(0,0,-.174)
 w.hit(bx,h*.5-.041,bz,side?.325:len,h+.082,side?len:.325)
 if(!bridge&&len>.373){
  w.hit(bx,h+.093,bz,side?.483:len,.184,side?len:.483)
 }
}
function bridge(w,q,m,data){
 let [a,b,c,d,style,dir]=data
 if(style==='arch'&&dir==='z'&&a===-49.83)return openingBridge(w,q,m,data,rail)
 if(style==='draw'&&dir==='z')return palaceBridge(w,q,m,rail)
 let x=(a+c)*.5,z=(b+d)*.5
 const along=dir==='x',walkway=style==='pedestrian',draw=style==='draw'
 let span=along?c-a:d-b,width=along?d-b:c-a
 let p=q.cloneAt(x,z,along?0:-PI/2)
 const side=walkway?0:Math.max(.419,(width-7)*.5)
 const floor=walkway?WALK:ROAD
 const color=draw?0x365653:style==='arch'?0x475360:style==='pedestrian'?0x465f50:0x47605d
 p.box(0,floor-.199,0,span,.398,width,m.cast,color,55)
 p.floor(0,floor,0,span,width,walkway?m.wood:m.asphalt,walkway?0xd1bca3:0xffffff)
 w.hit(x,floor-.199,z,c-a,.398,d-b)
 const half=width*.5
 for(let sideSign of [-1,1]){
  let s=p.cloneAt(0,half*sideSign,sideSign<0?PI:0)
  if(!walkway){
   s.box(0,ROAD+.057,-side*.5,span,.166,side,m.stone,0xf7f6f0,15)
   let [cx,,cz]=s.point(0,0,-side*.5)
   w.hit(cx,ROAD+.07,cz,along?span:side,.14,along?side:span)
  }
  s.box(0,2.992,.041,span+.032,.438,.138,m.cast,color,63)
  s.box(0,3.142,.075,span,.064,.132,m.cast,0x89918b,63)
  s.box(0,2.813,.077,span,.073,.145,m.cast,0x65706b,63)
  rail(w,s,m,0,3.199,-.112,span-.185,1.14,'Перила моста',true)
  for(let j=0;j<=span/1.54;j++)s.box(1.54*j-span*.5+.063,2.972,.127,.054,.273,.063,m.cast,0x283f40,15)
  const n=span>24?3:1,dSpan=span/n
  for(let i=0;i<n;i++){
   let p=s.cloneAt((i+.5)*dSpan-span*.5,0)
   let r=dSpan*.5
   if(style==='arch'||walkway||draw){
    let fn=u=>2.757-1.212*(1-Math.sqrt(Math.max(0,1-u*u/(r*r))))
    p.shape(-r,r,22,[-.211,.035],()=>2.91,fn,m.cast,color)
    p.shape(-r,r,22,[.037,.106],u=>fn(u)+.16,fn,m.cast,0x78756c)
   }else{
    for(let j=0;j<6;j++){
     let a=-r+dSpan*j/6,b=-r+dSpan*(j+1)/6
     p.pole([a,2.896,0],[b,2.38,0],.081,m.cast,color,4)
     p.pole([a,2.379,0],[b,2.896,0],.081,m.cast,color,4)
    }
    p.box(0,2.378,0,dSpan,.116,.19,m.cast,color,63)
   }
  }
 }
 if(span>24){
  for(let side of [-1,1]){
   let [px,,pz]=p.point(side*span/6,0,0)
   p.box(side*span/6,1.119,0,1.471,3.512,width+1.692,m.limestone,0xa09c97)
   p.box(side*span/6,2.557,0,1.715,.27,width+1.843,m.stone,0xc5bcb5)
   w.hit(px,1.207,pz,along?1.657:width+1.833,3.211,along?width+1.833:1.657)
  }
 }
}
function separate(q,m){
 // Tint on the first metre above the road, absorbed rain in patches. Vary
 // normal strength and roughness together to keep the wet reflection crisp.
 for(const surface of [m.asphalt,m.tile,m.granite]){
  const wetRoad=surface===m.asphalt
  const moisture=wetRoad?.675:.461
  surface.onBeforeCompile=shader=>{
   if(m.rainStreet&&wetRoad)rainProgram(shader,m.rainStreet)
   if(m.streetMap)streetProgram(shader,m.streetMap)
   shader.uniforms.groundGloss={value:moisture}
   shader.fragmentShader='uniform float groundGloss;\n'+shader.fragmentShader
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 ground=vMapUv;
    vec3 humid=texture2D(map,ground*.211).rgb;
    float moisture=dot(humid,vec3(.331,.453,.216));
    float wave=.37*sin(1.638*ground.x+sin(ground.y*.647)*1.872+ground.y*.413)+.29*cos(ground.y*2.393+cos(ground.x*.87)*1.147);
    float rain=groundGloss*smoothstep(.09,.587,.341+wave*.877+min(.7,moisture*5.7)-.354);
    diffuseColor.rgb*=vec3(.873,1.017,1.207)*(1.011-.316*rain);
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.633-.832*rain,.115,.726);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(mix(normal,nonPerturbedNormal,.853*rain));
   `)
  }
  surface.customProgramCacheKey=()=>m.rainStreet&&wetRoad?'Puddle/blocks':m.streetMap?'Puddle/street':'Puddle'
 }
}
export function ground(w,m){
 configureRiver(w)
 const q=new Panorama()
 const {flats,front,side}=shoreRuns()
 for(let [x,z,x1,z1,k] of flats){
  const y=k===1?ROAD:WALK
  q.floor((x+x1)*.5,y,(z+z1)*.5,x1-x,z1-z,k===1?m.asphalt:k===3?m.granite:m.tile,k===2?0xe4e8ea:0xffffff)
 }
 separate(q,m)
 const lines=new Map()
 for(let d of front)tidewall(w,district(lines,(d[1]+d[2])*.5,d[0],101),m,d,false)
 for(let d of side)tidewall(w,district(lines,d[0],(d[1]+d[2])*.5,101),m,d,true)
 for(let p of lines.values())p.flush(w.scene,{name:'Гранитная набережная'})
 for(let d of bridges)bridge(w,q,m,d)
 asphalt(w,m,q)
 q.flush(w.scene,{name:'Берега и разводные мосты'})
}
