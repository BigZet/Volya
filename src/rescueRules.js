// Shared by the birds, the host and the rescue log. World space in metres.
export const cords=[
 {p:[-15.357,4.67,81.516],h:8.221,name:'Левая стропа',color:0xff9f43},
 {p:[-11.464,2.86,83.274],h:9.142,name:'Центральная стропа',color:0x53d2c7},
 {p:[-7.762,5.401,84.901],h:8.94,name:'Правая стропа',color:0xf2695a}
]
export const pocket=[-11.454,.49,83.372]
export const fallTime=1670
export function basket(stamp,now){
  if(!stamp)return [-11.454,2.259,83.372]
  let d=(now-stamp)/fallTime
  if(d<1)return [pocket[0],2.259-1.758*Math.max(0,d)**2,pocket[2]]
  const f=(now-stamp-fallTime)*.001
  return [pocket[0]+.377*Math.sin(.643*f),pocket[1]+.073*Math.sin(f*3.11)-.109*Math.sin(f*6.31)*Math.exp(-f),pocket[2]+.261*Math.sin(.89*f)]
}
export const tideReady=o=>o.log&&o.straps===7
export const equipped=o=>!!(o.sling&&o.transmit)
export function packStart(){
  return {log:false,opened:0,straps:0,drop:0,sling:0,ropeCrew:[],transmit:0,
      receiver:resetDial(),gesture:0,lesson:0,train:0,startCall:0,homeCrew:[],tutors:[],progressCalls:[],echoes:[],stops:0,departed:0,calm:false,errors:0,help:0,bestCalls:0}
}
// Combine separated sine traces. Phase steps are exact multiples of 30 degrees.
// Frequencies are distinct at a station so independent traces cannot annihilate.
export const bands=['Полярная','Долина','Старый сад']
export const dialMax=[6,5,12]
export const dialLabels=['Частота','Усиление','Фаза']
export const dialTurns=[1,1,1]
export const dialOpts=[
  [1,3,2,3,2,10,5,4,8],
  [2,2,8,5,1,4,4,3,9],
  [4,3,10,2,2,8,6,1,4]
]
export function carrier(seed,stage){
  let rand=((seed>>>0)+37211*stage+28361)>>>0
  const choose=n=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return Math.floor(rand/4294967296*n)}
  const channels=stage+1,options=[0,1,2,3,4,5]
  let lock=[]
  for(let c=0;c<channels;c++){
    lock.push(options.splice(choose(options.length),1)[0],1+choose(4),choose(12))
  }
  let start=lock.map((v,i)=>(v+1+choose(dialMax[i%3]-1))%dialMax[i%3])
  return {channels,lock,start}
}
export const resetDial=(seed=0,stage=0,old=null)=>({stage,crew:old?.crew||[],knobs:carrier(seed,stage).start,
  actors:old?.actors||[],switches:old?.switches||0,tips:old?.tips||0,lock:0,revision:(old?.revision||0)+1})
export function signal(knobs,t,solo=-1){
 let val=0
 for(let j=0;j<knobs.length;j+=3){
    if(solo!==-1&&solo!==j/3)continue
    val+=Math.sin(Math.PI*2*((1+knobs[j])*t+knobs[j+2]/12))*(1+knobs[j+1])
 }
 return val
}
export function dialNext(knobs,i,step){
 let prev=knobs[i],n=dialMax[i%3]
 const change=(prev+step+n)%n
 const next=knobs.slice();next[i]=change
 return next
}
export function dialOwn(i,n,k){
 if(n<2)return 0
 if(n<=k)return Math.floor(i/3)%n
 return (Math.floor(i/3)+k*(i%3))%n
}
export function dialDiff(level,knobs,pos=-1){
 let ids=[],good=0
 for(let j=0;j<level.channels;j++){
   let match=true
   for(let col=0;col<3;col++)if(knobs[3*j+col]!==level.lock[3*j+col])match=false
   ids.push(match);if(match)good++
 }
 const done=good===level.channels,focused=pos<0?done:ids[pos]
 let sum=0,base=0
 if(!focused){
   for(let k=0;k<48;k++){
     let v=signal(knobs,k/48,pos),u=signal(level.lock,k/48,pos)
     sum+=(u-v)**2;base+=u**2+v**2
   }
 }
 return {done,ids,good,score:focused?100:Math.min(99,Math.max(0,Math.round((1-sum/(2*base))*100)))}
}
export function dialTip(level,knobs,pos=-1){
 const order=Array.from({length:knobs.length},(_,k)=>k)
 const index=order.find(k=>(pos===-1||Math.floor(k/3)===pos)&&level.lock[k]!==knobs[k])
 if(index==null)return null
 const n=dialMax[index%3],delta=(level.lock[index]-knobs[index]+n)%n
 return {index,dir:delta>n*.5?-1:1}
}
