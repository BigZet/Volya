const {randomInt}=require('node:crypto')
const {fits,readSlots}=require('./raidRules.js')
const bank=new Map()
function allPositions(n){
 let all=bank.get(n)
 if(all)return all
 all=[]
 function add(list,left){
  if(left.length===0)all.push(readSlots(list))
  else for(let i=0;i<left.length;i++)add([...list,left[i]],left.filter((_,k)=>k!==i))
 }
 add([],Array.from({length:n},(_,i)=>i))
 bank.set(n,all)
 return all
}
function shuffle(a){
 const list=a.slice()
 for(let i=list.length-1;i>0;i--){
  const k=randomInt(i+1),t=list[i]
  list[i]=list[k];list[k]=t
 }
 return list
}
function repertoire(order){
 const n=order.length,out=[]
 for(let i=0;i<n;i++){
  const a=order[i]
  out.push(['even',a,-1,(i+1)%2])
  if(i!==(n-1)/2)out.push(['side',a,-1,Number(i*2>n-1)])
  out.push(['outer',a,-1,Number(i===0||i===n-1)])
  for(let j=i+1;j<n;j++){
   const b=order[j]
   out.push(['left',a,b,0])
   if(j===i+1)out.push(['next',a,b,0])
   const [x,y]=randomInt(2)?[a,b]:[b,a]
   if(j===i+1)out.push(['touch',x,y,0])
   else{
    out.push(['far',x,y,0])
    if(j-i<=5)out.push(['gap',x,y,j-i])
    out.push(['between',order[i+1+randomInt(j-i-1)],x,y])
   }
   if(i+j>1&&i+j<2*n-5)out.push(['sum',x,y,i+j+2])
  }
 }
 return shuffle(out)
}
function takeFacts(order,hard){
 let possible=allPositions(order.length),facts=[],pool=repertoire(order)
 const used=new Set()
 const minimum=hard?9:7
 for(let slot=0;slot<12&&possible.length>1;slot++){
  let best=null,loss=Infinity
  const remain=Math.max(1,minimum-slot)
  const target=Math.max(1,Math.pow(possible.length,1-1/remain))
  for(const fact of pool){
   const key=fact[2]<0?'single'+fact[1]:[fact[1],fact[2]].sort().join('.')
   const count=possible.reduce((n,p)=>n+Number(fits(fact,p)),0)
   if(count===possible.length)continue
   const score=Math.abs(Math.log(count/target))+(used.has(key)?.245:0)+randomInt(100)*.00114
   if(score<loss){loss=score;best={fact,key}}
  }
  if(!best)break
  used.add(best.key)
  facts.push(best.fact)
  possible=possible.filter(p=>fits(best.fact,p))
 }
 if(possible.length>1){
  for(let k=0;k<order.length-1&&possible.length>1;k++){
   const f=['next',order[k],order[k+1],0],remaining=possible.filter(p=>fits(f,p))
   if(remaining.length<possible.length){facts.push(f);possible=remaining}
  }
 }
 return facts
}
function divide(facts,n){
 // Each clue book must eliminate at least one plausible formation on
 // its own. Prefer partitions where all three are needed together.
 let best=null,score=-1
 const positions=allPositions(n)
 for(let trial=0;trial<20;trial++){
  const shuffled=shuffle(facts),pages=[[],[],[]]
  shuffled.forEach((f,i)=>pages[i%3].push(f))
  const left=pages.map((_,k)=>{
   const clues=pages.filter((p,j)=>j!==k).flat()
   return positions.reduce((v,p)=>v+Number(clues.every(f=>fits(f,p))),0)
  })
  const value=Math.min(...left)
  if(value>score){best=pages;score=value}
  if(value>=3)break
 }
 return {pages:best,score}
}
function manifest(hard=false){
 const n=hard?7:6
 let best=null
 for(let k=0;k<5;k++){
  const target=shuffle(Array.from({length:n},(_,i)=>i))
  const facts=takeFacts(target,hard)
  const {pages,score}=divide(facts,n)
  if(!best||best.score<score)best={pages,target,score}
  if(score>=2)break
 }
 let order=shuffle(best.target)
 while(order.filter((x,i)=>x===best.target[i]).length>2)order=shuffle(best.target)
 return {...best,order}
}
module.exports={manifest,allPositions}
