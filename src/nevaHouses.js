import * as T from 'three'
import {C,mix,PI,rng,TAU,tint,V} from './geo'
import {buildings,shapeOf,WALK,heightAt} from './nevaPlan'
import {Panorama,district,coords} from './nevaMesh'
import {glazing,windowUV,doorUV} from './nevaTextures'
import {rail} from './nevaGround'
import {joinery} from './nevaJoinery'
import {facadeDetails} from './nevaPatina'
import {tins,roofEdges} from './nevaMansards'
import {carvedPanels,civicFront} from './nevaOrders'

// Wall, rusticated base, carved stone, window frames and folded metal roof.
// Muted yellow and mint façades sit on granite plinths above the Neva.
export const paintsets=[
 [0xcf7758,0xf5dcb6,0xffeed6,1,0x863d30],
 [0xe6bd76,0xffe9bf,0xfff0d2,1,0x4a625e],
 [0x79ab99,0xd2dbc4,0xf8ead1,1,0x547b70],
 [0xbcc3be,0xeee2cf,0xf4ead8,2,0x8a5241],
 [0xe1aa91,0xf3dccc,0xf6ead0,0,0x51626a],
 [0xe0b288,0xf1d5b8,0xeed5aa,2,0x666560],
 [0xd4b9a7,0xeadfcf,0xf8e9d7,3,0x49575a],
 [0xa2bfc2,0xf8edce,0xf7e7c6,1,0x484c50],
 [0x9eb4bc,0xd9dbd0,0xfff0db,1,0x355958],
 [0xebc696,0xffe3bd,0xe2c4a3,3,0x784b40]
]
const shade=(color,k)=>C(color).multiplyScalar(k)
const cap=(x,a,b)=>Math.max(a,Math.min(b,x))
const archData={
 catArch:{axis:'x',center:9,span:4.68},dogArch:{axis:'x',center:35.832,span:3.942},
 southArch:{axis:'z',center:10.013,span:4.389}
}
const shopKinds=['post','hotel','tailor','bakery','bookshop','school','club','market','marketHall','depot','fire','observatory','grocer','warehouse','works']
export function style(m,h){
 const [wall,base,trim,row,tin]=paintsets[h.theme]
 const red=['warehouse','factory','marketHall','depot','works','fire','garage'].includes(h.kind)||h.theme===9
 const classic=['palace','hotel','post','observatory','school'].includes(h.kind)
 const finish=red?(h.kind==='depot'||h.kind==='factory'?m.patch:m.red):m.masonry
 // Chalk and lime scatter considerably more light than bare brick.
 const chalk=C(wall).lerp(C(0xfff0d7),classic?.066:.029).multiplyScalar(classic?1.39:1.215)
 return {wall:red?0xffece0:chalk,base,trim,row:red?3:row,tin,finish,red,classic,
  ground:red?m.red:h.theme%3===1||classic?m.masonry:m.limestone,
  first:red?WALK+4.13:WALK+(classic?4.403:3.944)}
}
export function sideOf(p,h,j){
 if(j===0)return [p.cloneAt(h.cx,h.b,PI),h.width]
 if(j===1)return [p.cloneAt(h.r,h.cz,PI/2),h.depth]
 if(j===2)return [p.cloneAt(h.cx,h.f),h.width]
 return [p.cloneAt(h.l,h.cz,-PI/2),h.depth]
}
function hidden(h,a,j){
 let max=WALK-.1
 // Omit windows on a blind party wall. A taller gable still needs masonry
 // above the roof next door, even if there are no balconies on that side.
 for(let data of h.plan||buildings){
  if(data===h.data)continue
  const [l,b,r,f,y]=data
  if(a[0]>l&&a[0]<r&&a[2]>b&&a[2]<f)max=Math.max(max,y)
 }
 return max
}
function spanWall(q,m,x0,x1,y0,y1,depth,finish,c,t=1,l=1){
 if(x1<=x0||y1<=y0)return
 q.plane((x0+x1)*.5,(y0+y1)*.5,depth,x1-x0,y1-y0,finish,c,null,[l,l,t,t])
}
function stoneCap(q,m,x,ty,width,c,ornament,red){
 const sides=31,r=width*.5
 if(red){
  q.box(x,ty+.073,.058,width+.221,.144,.145,m.red,0xdab08b,sides)
  q.box(x,ty+.037,.091,.143,.191,.167,m.trim,c,sides)
  return
 }
 q.box(x,ty+.046,.051,width+.241,.121,.131,m.trim,c,sides)
 if(ornament>1){
  q.box(x,ty+.143,.091,width+.312,.081,.191,m.trim,c,sides)
  q.box(x,ty+.19,.119,width+.374,.052,.247,m.trim,c,sides)
 }
 if(ornament===2){
  q.box(x,ty+.071,.107,.167,.243,.123,m.trim,shade(c,.893),sides)
  q.box(x,ty+.161,.159,.199,.073,.106,m.trim,c,sides)
 }else if(ornament>=3){
  let f=u=>ty+.193+.304*(1-Math.abs(u-x)/(r+.14))
  q.shape(x-r-.14,x+r+.14,2,[.036,.12],f,()=>ty+.191,m.trim,shade(c,.709))
  q.shape(x-r-.18,x+r+.18,2,[.038,.241],u=>f(u)+.081,f,m.trim,c)
  for(let s of [-1,1]){
   q.box(x+s*(r-.057),ty+.016,.129,.11,.238,.133,m.trim,c,31)
  }
 }
}
function balcony(w,q,m,x,y,d,span){
 const color=0xcec0a8
 q.box(x,y-.058,d*.487,span,.174,d,m.trim,color,31)
 q.box(x,y-.172,d*.49,span-.14,.079,d*.942,m.trim,0xa99c87,31)
 for(let s of [-1,1]){
  const leg=q.cloneAt(x+s*(span*.5-.417),0)
  leg.pole([0,y-.542,.088],[0,y-.171,d-.093],.067,m.cast,0x354040,5)
  leg.box(0,y-.357,.098,.129,.651,.131,m.cast,0x3f4a48,31)
  rail(null,q.cloneAt(x+s*(span*.5-.066),d*.497,s*PI*.5),m,0,y+.025,0,d-.119,.954,'')
 }
 rail(w,q,m,x,y+.021,d-.065,span-.181,.954,'Балкон')
 if(w){
  const a=q.point(x-span*.5,y,0),b=q.point(x+span*.5,y,d)
  w.hit((a[0]+b[0])*.5,y-.072,(a[2]+b[2])*.5,Math.abs(b[0]-a[0]),.205,Math.abs(b[2]-a[2]))
 }
}
function fenestration(w,q,orn,m,h,p,free,i,j,level,a,b,lo,hi,next,inside=false){
 const s=h.s
 const first=level===0,width=b-a,x=(a+b)*.5
 const wall=first?s.ground:s.finish,c=first?s.base:s.wall
 const hgt=hi-lo
 const stair=i===Math.floor(p*.5)
 const door=first&&stair&&!inside&&width>2.12&&!['attic','observatory'].includes(h.kind)&&h.kind!=='grocer'
 const factory=s.red&&(level>0||!door)
 const ornate=level===1&&s.classic
 const commercial=(['bakery','bookshop','school'].includes(h.kind)&&j===2)||(h.kind==='homes'&&[16.143,60.384].includes(h.l)&&j===2)||(h.kind==='club'&&j===0)||(['tailor','pier'].includes(h.kind)&&j===3)
 const works=(h.r===26.122&&j===1)||(h.l===103.461&&j===2)||(commercial&&level===1)
 const hasBalcony=!works&&!inside&&!first&&free&&width>2.49&&!s.red&&level!==h.levels-1&&((level===1&&i===Math.max(1,Math.floor(p*.36))&&p>=3)||(level>1&&p>5&&i===p-2&&j%2===1&&h.theme%2===0))
 const opening=Math.min(width-.582,door?1.968:factory?2.051:first?1.582:ornate?1.548:hasBalcony?1.403:1.329)
 const sill=door?lo+.036:hasBalcony?lo+.159:lo+hgt*(factory?.184:first?.201:.216)
 const top=hi-hgt*(door?.172:factory?.167:.17)
 const vl=x-opening/2,vr=x+opening/2
 const height=top-sill
 if(width<1.82||hgt<2.437||inside||opening<.82){
  spanWall(q,m,a,b,lo,hi,0,wall,c,.769,first?.632:1)
  return
 }
 const glassId=Math.floor(next()*8)
 const white=s.trim,stone=s.red?0xe4bf99:white
 const shadow=shade(first?s.base:s.wall,.574),recess=door?.218:.161
 w?.aging?.(q,orn,h,a,b,level,lo,hi,x,top,sill,opening,free,j,i,door,hasBalcony)
 w?.detailOpening?.(q,h,x,sill,top,opening,recess,glassId,door,hasBalcony,first,free,j,level,i)
 // The window is inset physically. Sills, returns and lintels have their own
 // normals, which keeps the street view readable even at grazing angles.
 spanWall(q,m,a,vl,lo,hi,0,wall,c,.835,first?.699:.989)
 spanWall(q,m,vr,b,lo,hi,0,wall,c,.835,first?.699:.989)
 spanWall(q,m,vl,vr,lo,sill,0,wall,c,.621,first?.704:1)
 spanWall(q,m,vl,vr,top,hi,0,wall,c,.827,.985)
 q.quad(m.trim,shadow,q.point(vl,sill,0),q.point(vl,sill,-recess),q.point(vl,top,-recess),q.point(vl,top,0))
 q.quad(m.trim,shadow,q.point(vr,sill,-recess),q.point(vr,sill,0),q.point(vr,top,0),q.point(vr,top,-recess))
 q.quad(m.trim,shadow,q.point(vl,top,-recess),q.point(vr,top,-recess),q.point(vr,top,0),q.point(vl,top,0))
 q.floor(x,sill,-recess*.5,opening,recess,m.trim,shade(white,.748))
 q.plane(x,(sill+top)*.5,-recess,opening,height,door?m.entry:m.glass,
  door?0xffffff:shade(0xe6edf4,.862+next()*.199),door?doorUV(h.theme%4):windowUV(s.row,glassId))
 if(!door){
  q.box(x,sill-.035,.079,opening+.258,.091,.203,m.trim,stone,31)
 }else{
  q.box(x,sill-.012,.144,opening+.254,.031,.328,m.stone,0xc5c5bd,15)
 }
 if(first||hasBalcony||s.classic||!s.red&&h.theme%2===1){
  for(let sign of [-1,1]){
   const u=x+sign*(opening*.5+.048)
   q.plane(u,(sill+top)*.5,.018,.107,height+.029,m.trim,stone)
   orn.box(u,(sill+top)*.5,.039,.077,height+.029,.069,m.trim,stone,7)
  }
 }
 if(!door&&hasBalcony)balcony(w,q,m,x,sill-.075,.987,opening+.919)
 const decor=door?2:first&&s.classic?2:level===1?(i%2===0&&s.classic?3:h.theme%3?2:1):1
 if(!s.red||level===1)q.box(x,top+.059,.047,opening+.181,.112,.104,m.trim,stone,11)
 if(top+.586<hi||door)stoneCap(orn,m,x,top+.016,opening,stone,decor,s.red)
 if(s.classic&&level===1&&!hasBalcony){
  orn.box(x,sill-.256,.035,opening-.074,.254,.061,m.trim,shade(white,.822),31)
  orn.box(x,sill-.256,.075,opening-.196,.18,.035,m.trim,shade(s.wall,.892),31)
 }
 if(first&&door){
  for(let a of [-1,1])orn.box(x+a*(opening*.5+.1),(top+sill)*.5,.076,.135,height,.123,m.trim,stone,31)
 }
}
function passage(h,side,q){
 if(!h.arch)return null
 const {axis,center,span}=h.arch
 if(axis==='x'&&side%2===0||axis==='z'&&side%2===1)return null
 const middle=axis==='x'?(center-q.z)*q.dz:(center-q.x)*q.dx
 return {a:middle-span/2,b:middle+span/2,middle,span}
}
function archedFace(q,m,s,g,high){
 const {a,b,middle,span}=g,r=span*.5
 let bottom=x=>WALK+2.321+.893*Math.sqrt(Math.max(0,1-((x-middle)/r)**2))
 q.shape(a,b,20,[-.121,.002],()=>high,bottom,s.ground,s.base)
 q.shape(a,b,20,[.009,.173],x=>bottom(x)+.273,bottom,m.trim,s.trim)
 for(let j=1;j<12;j++){
  let x=a+span*j/12
  q.box(x,bottom(x)+.135,.174,.022,.267,.019,m.trim,shade(s.trim,.581),1)
 }
 for(let sign of [-1,1]){
  const x=middle+sign*(r+.105)
  q.box(x,WALK+1.278,.082,.224,2.556,.176,m.trim,s.trim,31)
  q.box(x,WALK+.191,.107,.342,.382,.236,m.stone,0xbab9b2,31)
 }
 q.box(middle,WALK+3.39,.189,.338,.507,.169,m.trim,s.trim,31)
}
function groundGrocer(q,m,h,lo,hi){
 const left=h.cx-11,right=h.cx-0
 const x=h.cx-6
 spanWall(q,m,-h.width/2,left,lo,hi,0,m.limestone,0xe9d9bc)
 spanWall(q,m,right,h.width/2,lo,hi,0,m.limestone,0xe9d9bc)
 spanWall(q,m,left,right,6.05,hi,0,m.limestone,0xe9d9bc)
 for(let [a,b] of [[left,x-1.2],[x+1.2,right]]){
  for(let u of [a+.204,b-.204]){
   q.box(u,(lo+6.05)*.5,-.142,.408,6.05-lo,.284,m.limestone,0xdfd2b1)
   q.box(u,(lo+6.05)*.5,.069,.221,6.05-lo,.138,m.trim,0x2c4742)
  }
  q.box((a+b)*.5,lo+.311,-.172,b-a,.622,.344,m.trim,0x2e4a44)
  q.box((a+b)*.5,lo+.553,.039,b-a,.119,.238,m.trim,0x879180)
 }
 q.box(x,lo+.019,-.016,2.38,.038,.632,m.stone,0xa7a7a1)
}
function cornice(q,m,h,len,y,top,style){
 const c=style.trim
 if(top){
  q.box(0,y-.316,.069,len+.293,.121,.161,m.trim,c,31)
  q.box(0,y-.191,.127,len+.458,.144,.271,m.trim,shade(c,.861),31)
  q.box(0,y-.081,.189,len+.724,.071,.398,m.trim,c,31)
  q.box(0,y-.024,.203,len+.743,.043,.427,m.sheet,style.tin,31)
 }else{
  q.box(0,y-.053,.068,len+.224,.172,.158,m.trim,c,31)
  q.box(0,y+.073,.107,len+.353,.086,.238,m.trim,c,31)
 }
}
function facade(w,p,small,m,h,j,next){
 let [q,len]=sideOf(p,h,j)
 const [orn]=sideOf(small,h,j)
 const s=h.s
 const link=passage(h,j,q)
 const front=h.kind==='attic'&&j===0
 const axis=h.kind==='grocer'&&j===0
 const high=h.kind==='attic'?17.2:h.h
 const floors=Math.max(2,Math.round((high-s.first)/3.358)+1)
 const story=(high-s.first)/(floors-1)
 h.levels=floors
 const bays=Math.max(1,Math.round((len-.772)/(s.red?3.729:s.classic?3.117:2.881)))
 const dx=(len-.752)/bays
 let low=WALK
 const minY=hidden(h,q.point(0,0,.086),j)
 const full=minY<WALK+.05
 for(let k=0;k<floors;k++){
  let highFloor=k===0?s.first:s.first+k*story
  const first=k===0
  if(first&&j===2&&h.museum&&h.roof==='mansard'){
   // The exhibition entrance replaces the five ground-floor windows.
   cornice(q,m,h,len,highFloor,false,s)
   low=highFloor;continue
  }
  if(first&&axis){
   groundGrocer(q,m,h,low,highFloor)
   cornice(q,m,h,len,highFloor,false,s)
   low=highFloor;continue
  }
  if(first&&link)archedFace(q,m,s,link,highFloor)
  const finish=first?s.ground:s.finish,wall=first?s.base:s.wall
  for(let side of [-1,1]){
   const u=side*(len*.5-.188)
   q.plane(u,(low+highFloor)*.5,0,.376,highFloor-low,finish,wall,null,[first?.682:1,first?.682:1,.848,.848])
  }
  function row(l,r,count){
   const span=r-l
   if(span<1.674){
    spanWall(q,m,l,r,low,highFloor,0,finish,wall)
    return
   }
   const width=span/count
   for(let i=0;i<count;i++){
    let a=l+i*width,b=a+width,x=(a+b)*.5
    const hiddenY=hidden(h,q.point(x,low,.098),j)
    let blind=hiddenY>low+1.117
    let free=hidden(h,q.point(x,low,1.413),j)<low
    if(free&&h.kind==='post'&&j===1)free=false
    fenestration(w,q,orn,m,h,count,free,i,j,k,a,b,low,highFloor,next,blind)
   }
  }
  const edge=len*.5-.376
  if(first&&link){
   row(-edge,link.a,Math.max(1,Math.round((link.a+edge)/2.993)))
   row(link.b,edge,Math.max(1,Math.round((edge-link.b)/2.993)))
  }else row(-edge,edge,bays)
  if(first&&full)cornice(q,m,h,len,highFloor,false,s)
  else if(s.classic&&k===floors-2&&full)q.box(0,highFloor+.07,.054,len+.187,.11,.122,m.trim,s.trim,31)
  if(first&&full){
   if(link){
    let edge=len*.5
    for(let [a,b] of [[-edge,link.a],[link.b,edge]])q.box((a+b)*.5,WALK+.139,.043,b-a,.34,.102,m.stone,0xc9bfaf,15)
   }else{
    // The entrance threshold must stay at street level.
    const entry=-edge+(Math.floor(bays*.5)+.5)*dx
    for(let [a,b] of [[-len*.5,entry-1.09],[entry+1.09,len*.5]])q.box((a+b)*.5,WALK+.125,.055,b-a,.314,.121,m.stone,0xbbaea0,15)
   }
  }
  low=highFloor
 }
 if(h.kind==='attic'){
  if(front){
   const x=h.cx-18.4
   for(let [l,r] of [[-len*.5,x-1.8],[x+1.8,len*.5]]){
    q.box((l+r)*.5,(17.2+h.h)*.5,-.176,r-l,h.h-17.2,.352,m.patch,0xd8c5a2)
    const u=(l+r)*.5
    q.plane(u,19.014,.018,1.24,1.974,m.glass,0xada79a,windowUV(3,5))
    q.box(u,17.996,.084,1.467,.119,.181,m.trim,0xd4cdb5,31)
   }
   q.box(x,(20.14+h.h)*.5,-.176,3.6,h.h-20.14,.352,m.patch,0xe7cda3)
   q.box(x,17.119,.073,3.789,.162,.356,m.trim,0xa09b8e,31)
  }else{
   q.box(0,(17.2+h.h)*.5,-.176,len,h.h-17.2,.352,m.patch,0xcbb8a2)
   for(let i=0;i<bays;i++){
    let u=-len/2+.376+(i+.5)*dx
    q.plane(u,19.032,.014,1.391,2.066,m.glass,0xd9d1bd,windowUV(3,i%8))
    q.box(u,18.002,.091,1.53,.101,.232,m.trim,0xd1c6b6,31)
   }
  }
 }
 if(minY<h.h+.2)cornice(q,m,h,len,h.h,true,s)
 // Quoins, rain heads, pipes and dentils are grouped in a near-distance batch.
 for(let side of [-1,1]){
  const x=side*(len*.5-.256)
  if(hidden(h,q.point(x,0,.098),j)>WALK+.1)continue
  if(s.classic){
   const hy=(h.h-s.first)*.5
   orn.box(x,s.first+hy,.072,.369,hy*2,.169,m.trim,shade(s.trim,.971),7)
   orn.box(x,h.h-.47,.104,.508,.264,.233,m.trim,s.trim,31)
   orn.box(x,s.first+.243,.104,.487,.291,.223,m.trim,s.trim,31)
  }else if(!s.red){
   const n=Math.round((s.first-WALK)/.433)
   for(let k=0;k<n;k++){
    orn.box(side*(len*.5-(k%2?.188:.289)),WALK+(k+.5)*(s.first-WALK)/n,.062,k%2?.364:.576,(s.first-WALK)/n-.027,.127,m.trim,shade(s.trim,.947),31)
   }
  }
  if(side>0){
   const tin=h.theme%3?0x4f5e60:0x755241
   orn.pole([x,.412+WALK,.273],[x,h.h-.713,.273],.079,m.sheet,tin,9)
   orn.pole([x,.412+WALK,.273],[x,.239+WALK,.458],.079,m.sheet,tin,9,.088)
   orn.pole([x,h.h-.717,.273],[x,h.h-.253,.309],.079,m.sheet,tin,9,.173)
   for(let y=WALK+.613;y<h.h-.713;y+=1.873)orn.box(x,y,.193,.194,.062,.368,m.cast,0x3e4342,31)
  }
 }
 if(s.classic&&full){
  let n=Math.round(len/.531)
  for(let i=0;i<n;i++)orn.box((i+.5)*len/n-len*.5,h.h-.373,.14,.191,.208,.176,m.trim,s.trim,31)
 }
 civicFront(w,q,orn,m,h.panels,h,len,bays,j,story,full)
}


function solid(w,x0,z0,x1,z1,y0,y1){
 if(x1<=x0||z1<=z0||y1<=y0)return
 return w.hit((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0)
}
function shell(w,p,m,h){
 const {cx,cz,l,r,b,f,width,depth,h:top,s,kind,arch}=h
 // Vertical city contacts stop motion before a player reaches roof terrain.
 if(h.museum){solid(w,l,b,r,f,top-.24,top);return}
 if(kind==='grocer'){
  solid(w,l,b,r,f,6.832,top)
  solid(w,l,b,0,f,3.091,6.832)
  solid(w,11,b,r,f,3.091,6.832)
  solid(w,0,25,11,f,3.091,6.832)
  solid(w,0,b,4.8,b+.329,3.091,6.832)
  solid(w,7.2,b,11,b+.329,3.091,6.832)
  solid(w,4.8,b,7.2,b+.329,6.05,6.832)
  return
 }
 if(kind==='attic'){
  solid(w,l,b,r,f,3.091,17.2)
  solid(w,l,b,l+.352,f,17.2,top)
  solid(w,r-.352,b,r,f,17.2,top)
  solid(w,l,f-.352,r,f,17.2,top)
  solid(w,l,b,16.6,b+.352,17.2,top)
  solid(w,20.2,b,r,b+.352,17.2,top)
  solid(w,16.6,b,20.2,b+.352,20.14,top)
  solid(w,l,b,r,f,21.914,top)
  return
 }
 if(!arch){
  solid(w,l,b,r,f,3.027,top)
  return
 }
 const across=arch.axis==='x',q=sideOf(p,h,across?1:0)[0],len=across?width:depth
 const {a,b:edge,middle,span}=passage(h,across?1:0,q)
 const lo=arch.center-span*.5,hi=arch.center+span*.5
 if(across){
  solid(w,l,b,r,lo,3.091,top)
  solid(w,l,hi,r,f,3.091,top)
  solid(w,l,lo,r,hi,6.371,top)
 }else{
  solid(w,l,b,lo,f,3.091,top)
  solid(w,hi,b,r,f,3.091,top)
  solid(w,lo,b,hi,f,6.371,top)
 }
 for(let x of [a,edge]){
  q.box(x+(x===a?-.041:.041),WALK+1.214,-len*.5,.082,2.429,len,m.patch,0xabb8b8,63)
  q.box(x+(x===a?.021:-.021),WALK+.187,-len*.5,.042,.374,len,m.stone,0x8c8980,63)
  const [u,,v]=q.point(x+Math.sign(middle-x)*.216,0,-len*.5)
  w.hit(u,6.324,v,across?len:.492,1.351,across?.492:len)
 }
 q.shape(a,edge,16,[-len+.108,-.108],()=>WALK+3.822,u=>WALK+2.321+.893*Math.sqrt(Math.max(0,1-((u-middle)/(span*.5))**2)),m.limestone,0xb5aaa0)
 q.floor(middle,WALK+.008,-len*.5,span,len,m.granite,0x827c74)
}
function roofProfile(h){
 const over=.378
 const half=Math.min(h.width,h.depth)*.5
 const run=Math.max(.616,half-.348)+over
 const high=h.roof==='mansard'
 const rise=Math.min(high?3.791:3.113,run*(high?.672:.484))
 const knee=high?.277:1
 const kn=high?.691:1
 const height=u=>{
  const r=cap(u/run,0,1)
  return h.h+rise*(r<knee?kn*r/knee:high?kn+(1-kn)*(r-knee)/(1-knee):r)
 }
 const floor=(x,z)=>height(over+Math.min(x-h.l,z-h.b,h.r-x,h.f-z))
 return {over,half,run,high,rise,knee,kn,height,floor}
}
function chimney(w,q,m,h,x,z,u){
 const roof=u.floor(x,z),height=h.h+u.rise+.642
 if(roof>=height-.238)return
 const a=0xd4b59b
 q.box(x,(height+roof-.361)*.5,z,.659,height-roof+.361,.739,m.red,a)
 q.box(x,height-.113,z,.761,.14,.818,m.red,0xbda28d)
 q.box(x,height-.012,z,.829,.127,.87,m.stone,0xefddbc)
 for(let s of [-1,1]){
  q.box(x,height+.128,z+s*.18,.197,.191,.214,m.cast,0x464441)
  q.box(x,height+.218,z+s*.18,.231,.034,.248,m.cast,0x292e30)
 }
 if(w)w.hit(x,(height+roof+.219)*.5,z,.806,height-roof+.219,.836)
}
function roof(w,p,details,m,h,next,roofs){
 const {l,b,r,f,cx,cz,width,depth,s,roof,h:base}=h
 if(roof==='flat'){
  p.floor(cx,base,cz,width+.699,depth+.699,m.ruberoid,s.red?0x6b7370:0x838782)
  for(let j=0;j<4;j++){
   const [q,len]=sideOf(p,h,j)
   if(h.kind==='post'&&j===1)continue
   if(h.kind==='grocer'&&j===0)continue
   q.box(0,base+.136,-.031,len+.048,.273,.241,m.trim,shade(s.trim,.761),47)
   q.box(0,base+.293,-.041,len+.131,.081,.362,m.sheet,s.tin,63)
   if(w){
    const [x,,z]=q.point(0,0,-.031)
    w.hit(x,base+.166,z,j%2?.324:len,.333,j%2?len:.324)
   }
  }
  return
 }
 const data=roofProfile(h)
 const {over,run,high,rise,height,floor}=data
 const divisions=high?[0,run*data.knee,run]:[0,run]
 for(let j=0;j<4;j++){
  let [q,len]=sideOf(p,h,j)
  const [orn]=sideOf(details,h,j)
  roofEdges(w,m,h,q,orn,len,data,j)
  for(let n=0;n<divisions.length-1;n++){
   let a=divisions[n],b=divisions[n+1]
   let u=len*.5+over-a,v=len*.5+over-b
   const y=height(a),y2=height(b)
   const c=shade(s.tin,(n?.879:1)*(.938+next()*.061))
   const pts=[q.point(-u,y,over-a),q.point(u,y,over-a),q.point(v,y2,over-b),q.point(-v,y2,over-b)]
   p.quad(m.zinc,c,...pts,null,[.726,.734,1,1])
   // Folded standing seams read as long unbroken lines from high above.
   const count=Math.floor(u/.673)
   for(let k=-count;k<=count;k++){
    const x=k*.673
    let end=Math.min(b,len*.5+over-Math.abs(x)-.023)
    if(end<=a)continue
    const yt=height(end)+.021
    const g=orn.point(x-.021,y+.021,over-a)
    const e=orn.point(x+.021,y+.021,over-a)
    const p1=orn.point(x+.021,yt,over-end)
    const p2=orn.point(x-.021,yt,over-end)
    orn.quad(m.sheet,shade(s.tin,1.276),g,e,p1,p2)
    const mid=q.point(x-.014,y-.006,over-a),endP=q.point(x-.014,yt-.028,over-end)
    orn.quad(m.sheet,shade(s.tin,.597),mid,g,p2,endP)
   }
   q.pole([-u,y+.018,over-a],[-v,y2+.018,over-b],.046,m.sheet,s.tin,5)
   if(n===1)q.box(0,y+.013,over-a,u*2,.071,.074,m.sheet,s.tin,11)
  }
 }
 const w2=width+over*2-run*2,d2=depth+over*2-run*2,highY=base+rise
 p.floor(cx,highY,cz,w2,d2,m.sheet,s.tin)
 const across=width>=depth
 p.box(cx,highY+.021,cz,across?w2:.193,.082,across?.193:d2,m.sheet,s.tin,47)
 if(w){
  const ax=across?Math.max(.3,w2*.5-.171):0,az=across?0:Math.max(.3,d2*.5-.171)
  w.perch([cx-ax,highY+.062,cz-az],[cx+ax,highY+.062,cz+az],'Конёк крыши')
  if(h.arch||h.kind==='attic'||h.museum){
   // A building with a passage cannot use a single-valued ground field.
   let last=base
   for(let j=0;j<8;j++){
    let u=Math.max(0,run*j/8-over),y=height(run*(j+.48)/8)
    if(j===7)y=highY+.053
    w.hit(cx,(y+last)*.5,cz,width-2*u,y-last+.007,depth-2*u)
    last=y
   }
  }else roofs.push([h,floor])
 }
 for(let side of [-1,1]){
  if(next()<.328&&side>0)continue
  const x=cx+side*width*.254,z=cz+(next()-.5)*depth*.332
  chimney(w,p,m,h,x,z,data)
 }
}
function overlayRoofs(w,roofs){
 const index=new Map()
 const id=(x,z)=>Math.floor(x/18)+64*Math.floor(z/18)
 for(const [h,floor] of roofs){
  for(let x=Math.floor(h.l/18);x<=Math.floor(h.r/18);x++)for(let z=Math.floor(h.b/18);z<=Math.floor(h.f/18);z++){
   const key=x+z*64
   if(!index.has(key))index.set(key,[])
   index.get(key).push([h.l+.026,h.b+.026,h.r-.026,h.f-.026,floor])
  }
 }
 const lower=w.terrain
 w.terrain=(x,z)=>{
  const candidates=index.get(id(x,z))
  if(candidates)for(let a of candidates){
   if(x>a[0]&&z>a[1]&&x<a[2]&&z<a[3])return a[4](x,z)
  }
  return lower(x,z)
 }
}
export function houses(w,m,plan=buildings){
 glazing(m)
 tins(m)
 if(w&&!w.vista){joinery(w,m);facadeDetails(w,m)}
 const blocks=new Map(),close=new Map(),roofs=[]
 const panels=w&&!w.vista?carvedPanels(w):null
 const next=rng(1934)
 for(const data of plan){
  const h=shapeOf(data)
  h.data=data;h.plan=plan
  h.museum=!!w?.museumOpen&&!w.vista&&h.kind==='palace'&&h.cx>40&&h.cz< -110
  h.panels=panels
  h.s=style(m,h)
  h.arch=archData[h.kind]
  const p=district(blocks,h.cx,h.cz,w.vista?842:89),details=district(close,h.cx,h.cz,w.vista?842:59)
  shell(w,p,m,h)
  for(let j=0;j<4;j++)facade(w,p,details,m,h,j,next)
  roof(w,p,details,m,h,next,roofs)
 }
 for(let p of blocks.values())p.flush(w.scene,{name:'Фасады и крыши'})
 for(let p of close.values())p.flush(w.scene,{name:'Лепнина и фальцы',w,distance:58,cast:false})
 overlayRoofs(w,roofs)
 panels?.finish()
 w?.finishJoinery?.()
 w?.finishAging?.()
}
