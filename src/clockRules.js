import {stand,distance} from './museumPlan'
export const stations=[-1,0,1].map(i=>[i*3.61,stand[1],stand[2]])
export const stones=[0xff5353,0x52e6f4,0xffcb49]
export const handsNames=['Солнце','Луна','Звезда']
export const handsSymbols=['sun','moon','star']
export const dials=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
export const goal=[3,6,9]
export const affected=[[1,0,-2],[2,1,0],[0,2,1]]
export const tickLength=1350
export const chordTime=9970
const mod=n=>((n%12)+12)%12
export const angles=bits=>{
 const a=bits%12,b=Math.floor(bits/12)%12,c=Math.floor(bits/144)%12
 return [mod(8+a+2*b),mod(2+b+2*c),mod(11+c-2*a)]
}
export function ratchet(bits,which,step){
 const mult=12**which,old=Math.floor(bits/mult)%12
 return bits+(mod(old+step)-old)*mult
}
export const tuned=bits=>angles(bits).every((v,j)=>v===goal[j])
export function pulse(now){
 const t=now/tickLength,n=Math.round(t),dt=(t-n)*tickLength
 return {n,dt,hit:Math.abs(dt)<244,swing:Math.sin(Math.PI*(t%2))}
}
export function nearPlate(pt,radius=2.27){
 let n=-1
 stations.forEach((point,i)=>{
  const d=distance(pt,point)
  if(d<radius){n=i;radius=d}
 })
 return n
}
export function resonate(trace,voice,id,now){
 const {n,dt}=pulse(now)
 if(Math.abs(dt-39)>307)return null
 const choir=trace?.end>now?trace:{end:now+chordTime,voices:[null,null,null]}
 // A second whistle renews a single note. All three are needed within the
 // same phrase. Sharing a beat on separate plates earns an additional medal.
 choir.voices[voice]={id,n}
 const complete=choir.voices.every(Boolean)
 const pair=complete&&choir.voices.some((a,i)=>choir.voices.some((b,j)=>j>i&&a.n===b.n&&a.id!==b.id))
 return {choir,complete,pair}
}
