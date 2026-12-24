import {lanterns} from './glassworks.js'
import {rngOf,shuffle} from './postalRules.js'
const {floor,abs,max,min}=Math
export const spectrum=['#63efc0','#fea257','#d19aff','#ff6e83']
export const colorNames=['Изумруд','Янтарь','Аметист','Рубин']
export const alphabet='АБВГДЕЖЗИ'
export const cellName=(p,n)=>alphabet[p%n]+(floor(p/n)+1)
// Boundary ports are numbered north, east, south, west. Local coordinates
// are screen indices, x right and y down, including the two border rows.
export function edge(n,u){
 let d=floor(u/n),a=u%n
 return {x:[a,n,a,-1][d],z:[-1,a,n,a][d],d:(d+2)%4}
}
const DX=[0,1,0,-1],DZ=[-1,0,1,0]
export function compile(n,cells){
 const size=n*n,lens=new Int16Array(size)
 lens.fill(-1)
 cells.forEach((v,i)=>lens[v]=i)
 const step=new Int16Array((size+4*n)*4)
 for(let i=0;i<size+4*n;i++){
   const inside=i<size
   let x=i%n,z=floor(i/n),from=0
   if(!inside){let p=edge(n,i-size);x=p.x;z=p.z;from=p.d}
   for(let d=0;d<4;d++){
    if(!inside&&from!==d)continue
    let a=x,b=z,id
    do{a+=DX[d];b+=DZ[d];id=b*n+a}while(a>=0&&a<n&&b>=0&&b<n&&lens[id]===-1)
    step[i*4+d]=a<0||a>=n||b<0||b>=n?size+d*n+(d%2===1?b:a):id
   }
 }
 function trace(id,mask,line){
   let start=id,l=size+id,d=(floor(id/n)+2)%4
   for(let k=0;k<4*cells.length+3;k++){
     l=step[l*4+d]
     if(l>=size)return l-size
     if(line)line.push(l)
     d^=(mask&(1<<lens[l]))?3:1
   }
   return start
 }
 return trace
}
export function inspect(l,mask){
  return l.sources.map((u,i)=>{
    const line=[],to=l.trace(u,mask,line)
    return {u,to,line,ok:to===l.receivers[i],i}
  })
}
export function align(l,mask){return l.sources.every((u,i)=>l.trace(u,mask)===l.receivers[i])}
export const sideNames=['Север','Восток','Юг','Запад']
export function labelPort(n,u){
 return ['С','В','Ю','З'][floor(u/n)]+(u%n+1)
}
const units=new Map()
export function lamp(seed,k){
 const id=seed+'-'+k
 if(units.has(id))return units.get(id)
 const seq=rngOf(seed^(k+3)*0x4bf1c1b5)
 let {n,cells,ports,sol}=lanterns[k][Math.floor(seq()*lanterns[k].length)]
 // Half-turns preserve both mirror orientations.
 if(seq()<.5){
   cells=cells.map(x=>n*n-1-x)
   ports=ports.map(a=>a.map(v=>((floor(v/n)+2)%4)*n+n-1-(v%n)))
 }
 ports=shuffle(ports,seq).map(a=>seq()>.5?a:[a[1],a[0]])
 const sources=ports.map(p=>p[0]),receivers=ports.map(p=>p[1])
 // For each pair the engraved bridge makes a one-way cam. The first
 // element turns both, the second turns itself. All positions are reachable.
 const p=shuffle(cells.map((_,i)=>i),seq)
 const gears=[]
 if(k>0){
   let available=p.slice()
   while(gears.length<(k===1?3:6)&&available.length>=2){
     let i=available.pop()
     let cost=j=>abs(cells[i]%n-cells[j]%n)+abs(floor(cells[i]/n)-floor(cells[j]/n))
     available.sort((a,b)=>cost(b)-cost(a))
     let j=available.pop()
     gears.push([i,j])
   }
 }
 const weights=cells.map((_,i)=>1<<i)
 for(let [a,b] of gears)weights[a]|=1<<b
 const gears2=Object.fromEntries(gears)
 const assignment=new Int8Array(cells.length)
 p.forEach((v,j)=>assignment[v]=j)
 let start=sol
 const indices=shuffle(p,seq)
 for(let i=0;i<floor(cells.length*.645);i++)start^=weights[indices[i]]
 const trace=compile(n,cells)
 const q={k,n,cells,gears,gears2,weights,assignment,trace,start,sources,receivers,sol}
 if(units.size>32)units.clear()
 units.set(id,q);return q
}
export function mirrorPath(q,mask){
 const out=[],need=mask^q.sol
 let dx=need
 for(let [i,_] of q.gears)if(dx>>i&1){dx^=q.weights[i];out.push(i)}
 for(let i=0;i<q.cells.length;i++)if(dx>>i&1)out.push(i)
 return out
}
export function prismDefault(seed){
 return {seed,stage:0,mask:lamp(seed,0).start,crew:[],moves:0,n:0,history:[],hints:0,best:[],coop:[],tip:-1,by:[],focus:-1}
}
export const deskFor=(q,i,n)=>q.assignment[i]%Math.min(n,3)
export const granted=(d,q,id,i)=>d.crew.indexOf(id)%3===deskFor(q,i,d.crew.length)

