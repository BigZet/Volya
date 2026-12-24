import {area,posts,chartOf} from './escapeRules.js'

// A candidate is shared by stations, not by player ids. If a bird leaves or
// rejoins, its replacement inherits the same working copy of the chart.
const index=(token,cell)=>token*49+cell
export const stationBit=id=>posts.includes(id)?1<<posts.indexOf(id):0
export const votes=(x,token,cell)=>x.draft?.[index(token,cell)]??0
export const agreed=n=>!!(n&(n-1))
export function sketch(x,id,token,cell){
 if(x.decoded||!Number.isInteger(token)||token<0||token>2)return false
 const stamp=stationBit(id)
 if(!stamp||!Number.isInteger(cell)||cell< -1||cell>48)return false
 if(cell===-1){
  const own=area.filter(i=>votes(x,token,i)&stamp)
  for(const i of own)sketch(x,id,token,i)
  return !!own.length
 }
 const chart=chartOf(x.seed)
 if(chart.blocks.includes(cell)||chart.anchors.includes(cell))return false
 x.draft??={}
 const mask=votes(x,token,cell)^stamp
 if(mask)x.draft[index(token,cell)]=mask
 else delete x.draft[index(token,cell)]
 return true
}
