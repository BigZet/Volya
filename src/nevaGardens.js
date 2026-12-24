import * as T from 'three'
import {C,mix,rng,PI,TAU,mat,textured,V} from './geo'
import {WALK,heightAt,wet,roads,inList,inBuilding} from './nevaPlan'
import {Panorama,district,coords} from './nevaMesh'
import {scenery} from './worldProps'
import {sidewalks} from './nevaRoutes'

// The northern capital in late spring. Low planting leaves sight-lines open
// for a bird at paving height. A rounded kerb surrounds each planted island.
const plots=[
 // western courtyard and apple trees in the adjoining garden
 [-70.559,-2.113,-64.877,5.428,1.067,1],[-70.279,12.839,-66.468,17.687,.982,2],
 [-64.381,-1.774,-59.544,1.93,.952,1],[-63.712,17.913,-60.827,20.437,.71,2],
 [5.422,29.188,14.061,33.938,.814,3],
 [15.981,29.718,18.776,34.891,.662,1],[16.047,36.41,18.779,40.934,.611,2],
 [3.248,29.611,5.012,32.469,.563,2],
 // Pigeon square, quiet flowerbeds either side of the playground
 [-2.781,-.319,.187,3.638,.773,2],[-2.947,-4.83,2.308,-1.046,.993,1],
 [5.358,-5.771,7.841,-.478,.758,2],[5.841,4.878,8.51,8.713,.689,1],
 [.141,7.587,2.431,10.682,.951,1],[10.054,-6.38,14.312,-4.444,.533,2],
 [17.702,-6.381,25.641,-4.487,.607,2],[25.793,.842,26.747,7.954,.307,2],
 // Behind the post, the cathedral forecourt and the skate park
 [-24.221,-24.622,-22.347,-16.128,.59,1],[-29.851,-19.884,-27.481,-15.922,.751,2],
 [-44.839,46.976,-32.793,50.241,.88,4],[-29.187,46.96,-16.271,50.288,.892,4],
 [-75.539,-20.492,-69.281,-18.234,.843,1],[-61.83,-20.487,-55.836,-18.289,.841,1],
 [-80.491,-60.818,-71.917,-59.038,.354,2],[-58.127,-60.811,-49.778,-59.081,.415,2],
 // Northern embankment, corner parks and promenade
 [-40.148,-141.144,-30.764,-134.336,1.281,4],[-25.164,-141.11,-12.221,-134.321,1.273,4],
 [-9.452,-142.147,-7.869,-134.191,.47,1],[.117,-118.687,7.512,-116.278,.725,1],
 [12.159,-118.667,19.342,-116.276,.719,1],
 [59.927,-112.097,65.523,-111.947,.031,0],
 [4.637,76.029,8.729,80.678,.619,2],[7.919,82.332,14.831,87.962,.971,1],
 [62.872,82.171,70.247,87.216,.894,4],[72.719,74.719,78.917,87.331,1.027,2],
 [62.872,43.044,67.113,45.427,.798,2],[68.362,42.747,72.681,46.311,.668,1],
 [60.713,15.814,69.97,17.542,.637,2],[104.831,39.669,110.619,44.52,.784,1]
].filter(([x,b,r,f])=>r-x>.4&&f-b>.4&&!inBuilding((x+r)*.5,(b+f)*.5))
const pathOffsets=sidewalks.flatMap(line=>line.slice(1).map(([x,z],i)=>{
 let [u,v]=line[i],dx=x-u,dz=z-v
 return {x:u,z:v,dx,dz,d:1/(dx*dx+dz*dz)}
}))
function path(x,z,margin){
 for(let p of pathOffsets){
  const a=x-p.x,b=z-p.z
  const k=Math.max(0,Math.min(1,(a*p.dx+b*p.dz)*p.d))
  if((a-p.dx*k)**2+(b-p.dz*k)**2<margin*margin)return true
 }
 return false
}
const gap=(a,x,z)=>{
 const [l,b,r,f,d]=a
 let u=Math.max(0,l+d-x,x-r+d),v=Math.max(0,b+d-z,z-f+d)
 return d-Math.hypot(u,v)
}
export const inGarden=(x,z)=>plots.some(a=>gap(a,x,z)>.147)
function patio(q,m,a,next){
 const [l,b,r,f,d,type]=a
 const u=(l+r)*.5,v=(b+f)*.5
 const center=q.point(u,WALK+.031,v)
 const top=WALK+.026
 const tone=C(type===1?0xc9d091:0xc2ca93).multiplyScalar(.86+.215*next())
 const contour=[]
 for(let j=0;j<4;j++){
  let x=j===0||j===3?r-d:l+d,z=j<=1?f-d:b+d
  for(let k=0;k<=9;k++){
   const a=(j+k/9)*PI*.5,dx=Math.cos(a),dz=Math.sin(a)
   contour.push([x+d*dx,z+d*dz,dx,dz])
  }
 }
 for(let j=0;j<contour.length;j++){
  const [x,z,dx,dz]=contour[j], [u,v,du,dv]=contour[(j+1)%contour.length]
  const count=Math.max(1,Math.round(Math.hypot(u-x,v-z)/.691))
  const at=(t,y,w=0)=>q.point(mix(x,u,t)+mix(dx,du,t)*w,y,mix(z,v,t)+mix(dz,dv,t)*w)
  q.quad(m.grassBed,tone,center,at(1,top),at(0,top),null,null,[1,.724,.789])
  for(let k=0;k<count;k++){
   const h=top+.034+(next()-.5)*.008
   const color=C(0xc2bdb2).multiplyScalar(.921+.188*next())
   const t0=k/count,t1=t0+1/count
   q.quad(m.stone,color,at(t0,h),at(t1,h),at(t1,h,.095),at(t0,h,.095))
   q.quad(m.stone,color,at(t0,WALK,.095),at(t0,h,.095),at(t1,h,.095),at(t1,WALK,.095))
   if(k>0)q.quad(m.plain,0x69635b,at(t0,h+.001),at(t0+.005,h+.001),at(t0+.005,h+.001,.096),at(t0,h+.001,.096))
  }
 }
}
function parkSprays(w,m,a,next,sites){
 const [l,b,r,f,d,type]=a
 const cx=(l+r)*.5,cz=(b+f)*.5
 const size=(r-l)*(f-b)
 const width=Math.min(r-l,f-b)
 w.darkenStreet(cx,cz,.481,.481,.532,(r-l)*.5,(f-b)*.5)
 function place(name,x,z,h,color,wiggle=.018){
  let y=WALK+.029-(name==='Grass'?.024:name==='Wildflower'?.023:.01)
  let ry=next()*TAU,sx=h*(.894+.211*next())
  if(name==='Rose')y-=.09
  sites[name].push({x,y,z,sx,sy:h*(.855+.291*next()),sz:h,ry,rx:(next()-.5)*wiggle,rz:(next()-.5)*wiggle,color})
 }
 for(let i=0;i<size*3.671;i++){
  let x=mix(l,r,next()),z=mix(b,f,next())
  if(gap(a,x,z)<.232)continue
  if(type===3&&Math.hypot(x-9.76,z-31.81)<1.891)continue
  const blocked=path(x,z,.393)
  let s=next(),c=C([0xd5d1b2,0xcad8bc,0xd9c99f,0x9cb37b][i%4])
  if(blocked||s<.571){
   place('Meadow',x,z,.238+next()*.238,c.multiplyScalar(.93))
  }else if(s<.679){
   place('Grass',x,z,.379+next()*.469,c.multiplyScalar(.741),.076)
  }else if(s<.784){
   place('Dandelion',x,z,.477+next()*.447,c.multiplyScalar(1.228))
  }else if(s<.931){
   place('Meadow',x,z,.311+next()*(type===4?.73:.397),c)
  }else{
   place('Wildflower',x,z,.469+next()*.548,c.multiplyScalar(1.217))
  }
 }
 if(type===1||type===3){
  let broad=r-l>=f-b,n=Math.max(2,Math.round(Math.max(f-b,r-l)/1.103))
  for(let i=0;i<n;i++){
   let nx=(i+.5)/n,x=broad?mix(l,r,nx):cx,z=broad?cz:mix(b,f,nx)
   if(type===3){
    x=9.76+Math.cos(nx*TAU)*3.238;z=31.81+Math.sin(nx*TAU)*2.384
   }else{
    x+=(next()-.5)*.29;z+=(next()-.5)*.26
   }
   if(gap(a,x,z)<.291||path(x,z,.871))continue
   place(i%4===2?'Wildflower':'Rose',x,z,.728+next()*.441,C(0xfff6dd),.081)
  }
 }
}
export function gardens(w,m){
 const next=rng(78124),beds=new Panorama()
 const sites={Lawn:[],Grass:[],Meadow:[],Dandelion:[],Wildflower:[],Rose:[]}
 m.grassBed=textured('leafy_grass',0xcacead,.824,.551)
 m.grassBed.vertexColors=true
 m.grassBed.userData.metres=1.617
 m.grassBed.userData.shadow=false
 for(let a of plots){
  patio(beds,m,a,next)
  parkSprays(w,m,a,next,sites)
 }
 const reach={Lawn:22,Grass:19,Meadow:26,Dandelion:23,Wildflower:37,Rose:42}
 for(let [name,list] of Object.entries(sites)){
  scenery(w,name,list,{distance:reach[name],cast:name==='Rose',wind:name==='Lawn'?.016:.044,tag:'Скверы и палисадники'})
 }
 beds.flush(w.scene,{name:'Кромка сквера',cast:false})
}
