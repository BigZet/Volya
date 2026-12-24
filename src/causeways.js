// Two islands may be linked only if no other island is in between.
// The bounds propagator is also used offline to verify every engraving.
export function network(points){
 const edges=[],inc=points.map(()=>[]),cross=[]
 for(let i=0;i<points.length;i++)for(let along of [0,1]){
   const a=points[i]
   let far=Infinity,j=-1
   points.forEach((b,k)=>{
      if(b[1-along]===a[1-along]&&b[along]>a[along]&&b[along]<far){far=b[along];j=k}
   })
   if(j<0)continue
   const k=edges.length
   edges.push([i,j,along])
   inc[i].push(k);inc[j].push(k)
   cross.push([])
 }
 edges.forEach(([l,r,vertical],k)=>{
   if(vertical)return
   const x0=points[l][0],x1=points[r][0],y=points[l][1]
   edges.forEach(([t,b,v],j)=>{
      if(!v)return
      const x=points[t][0],y0=points[t][1],y1=points[b][1]
      if(x0<x&&x<x1&&y0<y&&y<y1){cross[k].push(j);cross[j].push(k)}
   })
 })
 return {points,edges,inc,cross}
}
export function spanCount(q,values){
 return q.inc.map(ids=>ids.reduce((n,i)=>n+values[i],0))
}
export function chains(q,values){
 const crew=q.points.map(()=>-1)
 let sets=0
 for(let i=0;i<crew.length;i++){
    if(crew[i]>=0)continue
    const queue=[i]
    while(queue.length){
       const j=queue.pop()
       if(crew[j]>=0)continue
       crew[j]=sets
       for(const k of q.inc[j])if(values[k])queue.push(q.edges[k][0]+q.edges[k][1]-j)
    }
    sets++
 }
 return {sets,crew}
}
export function validLinks(q,values){
 return values?.length===q.edges.length&&values.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=2&&(!v||q.cross[i].every(k=>!values[k])))
}
export function sound(q,values){
 return validLinks(q,values)&&spanCount(q,values).every((v,i)=>v===q.points[i][2])&&chains(q,values).sets===1
}
export function solve(q,limit=2,baseline=null,budget=20000){
 let m=q.edges.length,results=[],forks=0,tries=0
 function visit(lo,hi){
   if(results.length>=limit||++tries>budget)return
   let changed=true
   while(changed){
     changed=false
     for(let i=0;i<m;i++)if(lo[i])for(let k of q.cross[i]){
        if(lo[k])return
        if(hi[k]>0){hi[k]=0;changed=true}
     }
     for(let j=0;j<q.points.length;j++){
       let min=0,max=0
       const links=q.inc[j],n=q.points[j][2]
       for(let i of links){min+=lo[i];max+=hi[i]}
       if(min>n||max<n)return
       for(let i of links){
         const left=Math.max(lo[i],n-max+hi[i]),right=Math.min(hi[i],n-min+lo[i])
         if(left>right)return
         if(lo[i]!==left||hi[i]!==right){lo[i]=left;hi[i]=right;changed=true}
       }
     }
   }
   if(chains(q,hi).sets!==1)return
   let i=-1,score=-Infinity
   for(let k=0;k<m;k++)if(lo[k]!==hi[k]){
     const [a,b]=q.edges[k]
     const priority=6*(2-hi[k]+lo[k])+5*q.cross[k].length-q.inc[a].length-q.inc[b].length
     if(priority>score){score=priority;i=k}
   }
   if(i<0){results.push(lo);return}
   forks++
   for(let v=lo[i];v<=hi[i]&&tries<budget;v++){
      const a=lo.slice(),b=hi.slice();a[i]=b[i]=v
      visit(a,b)
   }
 }
 visit(baseline?.slice()||Array(m).fill(0),Array(m).fill(2))
 return {results,tries,forks,complete:tries<budget}
}
