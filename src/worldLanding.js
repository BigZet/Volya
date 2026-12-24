// Preserve exposed stretches of wires and branches, clipping off pieces
// hidden inside a building, buried in a hill or outside the flight volume.
export function exposedPerches(w){
 const zone=w.limits
 const buckets=new Map(),out=[]
 const cell=v=>Math.floor(v/6)
 for(let b of w.boxes){
  let hiX=cell(b[3]+.061),hiZ=cell(b[5]+.061)
  for(let z=cell(b[2]-.061);z<=hiZ;z++){
   for(let x=cell(b[0]-.061);x<=hiX;x++){
    const key=z*512+x
    let list=buckets.get(key)
    if(!list)buckets.set(key,list=[])
    list.push(b)
   }
  }
 }
 function clear(x,y,z){
  if(x<zone[0]+.081||x>zone[3]-.081||z<zone[2]+.081||z>zone[5]-.081||y>zone[4]-.322||y<zone[1])return false
  const list=buckets.get(cell(z)*512+cell(x))
  if(list)for(let box of list){
   if(box[4]<=y+.012||box[1]>=y+.296)continue
   if(x+.056>box[0]&&x-.056<box[3]&&z+.056>box[2]&&z-.056<box[5])return false
  }
  return !(w.terrain?.(x,z)>y+.012)
 }
 for(let row of w.perches){
  const [a,b,label]=row
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
  const span=Math.hypot(x,y,z)
  const n=Math.max(4,Math.ceil(span/.084))
  const at=i=>[a[0]+x*i/n,a[1]+y*i/n,a[2]+z*i/n]
  let start=-1
  for(let i=0;i<=n+1;i++){
   if(i<=n&&clear(a[0]+x*i/n,a[1]+y*i/n,a[2]+z*i/n)){
    if(start===-1)start=i
    continue
   }
   if(start>=0){
    if(start===0&&i===n+1)out.push(row)
    else if((i-1-start)*span>.077*n)out.push([at(start),at(i-1),label])
    start=-1
   }
  }
 }
 w.perches=out
}

