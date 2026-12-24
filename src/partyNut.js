import {unit,sum,dist,delta,clamp,lerp} from './partyTracks.js'
export const touchRadius=field=>field.scale*.425
export const nutReach=field=>field.scale*6.03
export const fuseDuration=round=>Math.max(6750,15900-(round-1)*1310)
export const nutOrigin=(field,q)=>sum(q,[0,field.scale*.21+.081,0])
export function lobPoint(field,leaf,ms,hand){
 const t=clamp((ms-leaf.at)/leaf.ms)
 const pit=t<=.65?t/.65:1-(t-.65)/.35
 const back=lerp(leaf.to,hand||leaf.p,clamp((t-.65)/.35))
 const q=t<=.65?lerp(leaf.p,leaf.to,pit):back
 q[1]+=Math.sin(pit*Math.PI)*leaf.height
 return q
}
export const escapeLength=3150
export const nutCost=2970
