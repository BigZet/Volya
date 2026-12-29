const {vaultRoll,vaultDistance}=require('./partyVault.js')
const {randomInt}=require('node:crypto')
function makePanel(w,rand){
 const n=w*w
 const walls=new Array(n).fill(0)
 for(let p=0;p<n;p++){
  const x=p%w,y=Math.floor(p/w)
  if(!x)walls[p]|=8
  if(x===w-1)walls[p]|=2
  if(!y)walls[p]|=1
  if(y===w-1)walls[p]|=4
  if(x+1<w&&rand()<.22){walls[p]|=2;walls[p+1]|=8}
  if(y+1<w&&rand()<.22){walls[p]|=4;walls[p+w]|=1}
 }
 const paths=Array.from({length:4},(_,dir)=>walls.map((_,p)=>vaultRoll(walls,p,dir,w)))
 const start=Math.floor(rand()*n)
 const queue=[start],distance=new Int8Array(n).fill(-1)
 distance[start]=0
 for(let i=0;i<queue.length;i++)for(let d=0;d<4;d++){
  const next=paths[d][queue[i]]
  if(distance[next]!==-1)continue
  distance[next]=distance[queue[i]]+1
  queue.push(next)
 }
 return {start,paths,walls,distance,reachable:queue.length}
}
// Search only reachable positions. The boards have at most 36 cells each.
// A joint state fits into one 16-bit index, even on a three-board safe.
function explore(panels,start,stop,depth,visit){
 const n=panels[0].walls.length
 const cells=n**panels.length
 const seen=new Int8Array(cells),move=new Uint8Array(cells),last=new Uint16Array(cells)
 const nodes=new Uint16Array(cells)
 const [a,b,c]=panels
 const pack=(x,y,z=0)=>x+n*(y+n*z)
 const goal=stop?pack(...stop):-1
 let head=0,tail=1
 const first=pack(...start)
 nodes[0]=first;seen[first]=1
 function path(id){
  const out=[]
  while(id!==first&&out.length<cells){out.push(move[id]);id=last[id]}
  return out.reverse()
 }
 while(head<tail){
  const key=nodes[head++],x=key%n,y=Math.floor(key/n)%n,z=Math.floor(key/(n*n))
  if(key===goal)return path(key)
  const length=seen[key]-1
  if(visit)visit(key,x,y,z,length,path)
  if(length>=depth)continue
  for(let d=0;d<4;d++){
   const k=pack(a.paths[d][x],b.paths[d][y],c?c.paths[d][z]:0)
   if(seen[k])continue
   seen[k]=length+2;move[k]=d;last[k]=key
   nodes[tail++]=k
  }
 }
 return null
}
function vaultPlan(panels,position,finish){return explore(panels,position,finish,96)}
function vaultGenerate(round,count,hard,seed=randomInt(1000000000)){
 const w=Math.min(6,4+Math.floor((round-1)/2)+Number(hard))
 let num=seed>>>0
 const rand=()=>((num=(Math.imul(num,1664525)+1013904223)>>>0)/4294967296)
 const desired=(hard?6:3)+round-1+(count===3&&round>1?1:0)
 let chosen=null
 for(let tries=0;tries<6;tries++){
  const panels=[]
  for(let i=0;i<count;i++){
   let best=null
   for(let j=0;j<7;j++){
    const p=makePanel(w,rand)
    if(!best||p.reachable>best.reachable)best=p
    if(p.reachable>=w*w*.55)break
   }
   panels.push(best)
  }
  const start=panels.map(o=>o.start)
  let top=-Infinity,finish=null,depth=0
  explore(panels,start,null,desired+1,(key,x,y,z,length)=>{
   if(length<2)return
   const dest=count===2?[x,y]:[x,y,z]
   const delta=dest.map((a,i)=>vaultDistance(a,start[i],w))
   if(Math.min(...delta)<1)return
   // Prefer combinations that force cooperation. The optimal shared route
   // should outgrow the shortest route on any single plate.
   const individual=Math.max(...dest.map((p,i)=>panels[i].distance[p]))
   const joint=Math.min(2,length-individual)
   const score=11*joint-43*Math.abs(desired-length)+Math.min(...delta)*4+rand()*1.7
   if(score>top){top=score;finish=dest;depth=length}
  })
  if(finish&&(!chosen||top>chosen.score))chosen={score:top,panels,finish,start,par:depth,w}
  if(top>=10&&depth===desired)break
 }
 if(chosen)return chosen
 // Simple guaranteed two-move route for an unlikely run of unusable panels.
 const panels=Array.from({length:count},()=>makePanel(w,()=>.76))
 return {panels,start:panels.map(()=>0),finish:panels.map(()=>w*w-1),par:2,w}
}
module.exports={vaultGenerate,vaultPlan}
