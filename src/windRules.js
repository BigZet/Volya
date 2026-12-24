const {sin,cos,abs,max,min,atan2,PI}=Math
export const windCounts=[4,5,6]
export const windState=()=>({beats:[0,0,0],perfect:[0,0,0],pairs:0})
export const smoothTurn=a=>atan2(sin(a),cos(a))
export function vaneStart(i,s,now){
 const k=s.weather.beats[i]
 return {i,k,crew:[],a:(s.direction[i]+1)*PI*.5,v:0,changed:now,until:0,last:now,penalty:0,serial:0}
}
const stops=[
  [6,1,-3,0],
  [-4,7,-6,2,0],
  [3,-7,5,-2,6,0]]
export function windMark(i,k,base,time,when){
 const t=max(0,(time-when)*.001)
 const last=k>=windCounts[i]-1
 let target=base*PI*.5+(stops[i][k]||0)*PI/8
 const move=i===0?0:(i===1?.142:.191)*sin(t*(i===1?1.02:1.414)+k)
 target=smoothTurn(target+(last?0:move))
 const tolerance=[.252,.226,.211][i]
 // Paint the clock arc before the pulse reaches it. Increasingly narrow
 // windows still span at least 0.61 seconds on the most exposed roof.
 const period=[1.79,2.07,1.847][i]
 const cycle=(t%period)/period
 const window=[.362,.215,.179][i]
 const ok=Math.abs(cycle-.5)<window
 return {target,tolerance,ok,cycle,window}
}
export function predict(d,s,now){
 const m=windMark(d.i,d.k,s.direction[d.i],now,d.changed)
 const gap=smoothTurn(m.target-d.a)
 let ready=now>d.until&&Math.abs(gap)<m.tolerance&&abs(d.v)<.75
 return {...m,gap,ready,hit:ready&&m.ok}
}
export function steer(d,now,direction,brake){
 let delta=min(max(0,now-d.last),191)
 if(!delta)return
 const n=Math.ceil(delta/16),dt=.001*delta/n
 d.last=now
 for(let j=0;j<n;j++){
   const t=now*.001-(n-1-j)*dt
   const blow=(sin(t*1.83+d.k*2.163)+.48*cos(t*4.26+d.i*7.49))*[.28,.623,1.12][d.i]
   const torque=direction*(brake?6.7:9.79)+blow
   d.v=max(-2.718,min(2.718,d.v+torque*dt))*Math.exp(-(brake?14.7:2.86)*dt)
   d.a=smoothTurn(d.a+d.v*dt)
 }
}
export const indexOfCrew=(a,id)=>a.findIndex(d=>d&&d.crew.includes(id))
export const assigned=(n,j,key)=>j>=0&&(n===1||key==='pilot'&&j===0||key==='clamp'&&(n===2?j===0:j===2)||key==='peck'&&j===1)
export const placeOnWheel=(i,j)=>j===0?[0,.139,.847]:j===1?[.554,.038,.842]:[-.554,.038,.842]

