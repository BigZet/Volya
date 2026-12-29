export const screws=[[-.456,2.733],[-.456,3.151],[-.456,3.57],[.456,3.57],[.456,3.151],[.456,2.733]]
export const roofNames=['I','II','III','IV','V','VI']
export const lockMap=screws.map((_,i)=>i===5?[5,0,1]:[i,i+1])
export function ceilingStart(){
 // Synthesize a solvable state by applying five or six real turns.
 // The final gear has a fork. All six axles are independent modulo three.
 let result
 for(let k=0;k<8;k++){
  let t=[0,0,0,0,0,0]
  const skip=Math.floor(Math.random()*9)
  for(let i=0;i<6;i++)if(i!==skip)t=turnGear(t,i,Math.random()>.5?1:-1)
  if(t.filter(Boolean).length>=4){result=t;break}
 }
 return result||[2,0,2,2,0,2]
}
export function turnGear(gear,i,v,lockNext=false){
 const next=gear.slice()
 for(let n of lockMap[i]){
  next[n]=(gear[n]+v+3)%3
  if(lockNext)break
 }
 return next
}
export function nearestCog(p){
 let best=.208,index=-1
 for(const [i,[x,z]] of screws.entries()){
  const d=Math.hypot(p[0]-x,p[2]-z)
  if(d<best){best=d;index=i}
 }
 return index
}
export const inCage=([x,y,z])=>Math.abs(x)<.962&&z>2.368&&z<3.939&&y>.919&&y<2.616
