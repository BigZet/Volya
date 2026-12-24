// The glazed parts of the conservatory pass sunlight, not birds. Door widths
// follow wingShell and the two interior openings of the salon.
const links=[
 ['main','terrace',.594,-4.56,.68,true],
 ['main','pets',-5.57,1.28,.54],
 ['main','hall',5.57,2.975,.775],
 ['pets','bath',-7.55,-.059,.83,true],
 ['hall','bed',7.611,-1.618,.82],
 ['hall','study',7.611,1.716,.79],
 ['bed','porch',13.88,-.902,.62],
 ['study','porch',13.88,.965,.68]
]
const label={terrace:'На балкон',main:'В гостиную',pets:'К аквариуму',hall:'В коридор',bath:'В прачечную',study:'В кабинет',bed:'В спальню',porch:'На лоджию'}
const neighbours={},cache={}
for(let [a,b,x,z,r,across]of links){
 for(let [from,to]of [[a,b],[b,a]]){
  const h=across?2:0
  ;(neighbours[from]??=[]).push({to,label:label[to],pos:[x,1.47,z],width:r-.2,h})
 }
}
export function roomAt([x,y,z]){
 if(x< -5.57)return z< -.059?'bath':'pets'
 if(x<5.57)return z< -4.54?'terrace':'main'
 if(x<7.611)return 'hall'
 if(x<13.88)return z< -.053?'bed':'study'
 return 'porch'
}
// There are two good routes between the bedroom and the study. Resolve
// ties by distance to avoid sending a bird back across the entire room.
function choices(a,b){
 const key=a+b
 if(cache[key])return cache[key]
 let out=[],length=9
 const trail=new Set()
 function explore(at,path){
  if(path.length>length||trail.has(at))return
  if(at===b){
   if(path.length<length){out=[];length=path.length}
   out.push(path);return
  }
  trail.add(at)
  for(const gate of neighbours[at])explore(gate.to,[...path,gate])
  trail.delete(at)
 }
 explore(a,[])
 return cache[key]=out
}
function inLine(p,q,gate){
 const {h,pos,width}=gate,k=2-h
 const t=(pos[h]-p[h])/(q[h]-p[h])
 return t>=0&&t<=1&&Math.abs(p[k]+(q[k]-p[k])*t-pos[k])<width
  &&p[1]+(q[1]-p[1])*t<2.36&&(pos[2]!==-4.56||p[1]+(q[1]-p[1])*t>.99)
}
const range=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
function linked(p,q){
 const a=roomAt(p),b=roomAt(q)
 if(a===b)return []
 let best,short=Infinity
 for(let route of choices(a,b)){
  if(route.every(gate=>inLine(p,q,gate)))return []
  let length=0,last=p
  for(let gate of route){length+=range(last,gate.pos);last=gate.pos}
  length+=range(last,q)
  if(length<short){short=length;best=route}
 }
 return best||[]
}
// A pair of doors sharing a partition needs a bend on the passage side.
export function homeRoute(p,q){
 const gates=linked(p,q),points=[]
 for(let i=0;i<gates.length;i++){
  const cur=gates[i].pos,prev=gates[i-1]?.pos
  if(prev&&cur[0]===prev[0]){
   const x=cur[0]+(cur[0]>10?.65:-.65)
   points.push([x,1.47,prev[2]],[x,1.47,cur[2]])
  }
  points.push(cur)
 }
 return points
}
export function doorway(p,q){
 const best=linked(p,q)
 if(!best.length)return
 // Skip a doorway only when the next doorway itself is visible through it.
 for(let i=best.length-1;i>0;i--){
  let visible=true
  for(let j=0;j<i;j++)if(!inLine(p,best[i].pos,best[j])){visible=false;break}
  if(visible)return best[i]
 }
 if(range(p,best[0].pos)>.47||p[1]>2.37)return best[0]
}
