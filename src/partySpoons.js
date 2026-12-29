import {hideSpace} from './partyHideSpots.js'
import {clamp,dist,delta,dot,sum,len,unit,lerp} from './partyTracks.js'
import {publicBird} from './partyRules.js'

// Four stations at real perches. A spoon is always close to a surface and
// large enough to spot in flight. Work stays inside the hide-and-seek map.
const sets=[
 {center:[.28,1.43,-1.34],start:[.21,1.536,.725],slots:[[1,2,0],[3,4,5],[6,9,10],[13,15,17]],
  height:.224,scale:1,reach:1.074,arc:.279,throw:3.58,ring:.729,span:.97,clock:133},
 {center:[8.37,5.6,6.42],slots:[[0,1,2],[3,5,4],[6,7,9],[15,17,14]],
  height:.49,scale:2.41,reach:2.413,arc:.776,throw:11.91,ring:2.57,span:1.727,clock:151},
 {center:[.11,5.35,5.02],slots:[[0,1],[2,3],[4,5,8],[6,7,10]],
  height:.387,scale:1.86,reach:1.95,arc:.57,throw:8.31,ring:1.803,span:1.214,clock:154}
]
export const spoonProfiles=sets.map((p,z)=>({...hideSpace[z],...p,zone:z}))
export const spoonSigns=[
 {word:'Перо',icon:'feather',tone:'#9fe2ff',color:0x79bbe7},
 {word:'Вишня',icon:'cherry',tone:'#ff9d9c',color:0xdc5d56},
 {word:'Ракушка',icon:'shell',tone:'#ffdc81',color:0xe9a544}
]
export const spoonLetters=['А','Б','В','Г']
export const spoonStation=(zone,index)=>{
 const map=spoonProfiles[zone],spot=map.spots[index]
 // Move the first living room station onto the brass coffee tray.
 // The original hide-and-seek point is inside the sofa cushions.
 const point=zone===0&&index===0?[-3.274,.588,.71]:spot.slice(1,4)
 const q=sum(point,[0,map.height,0])
 return {point,q,area:map.zones[spot[0]],yaw:zone===0&&index===0?-Math.PI:spot[4]}
}
export const spoonStart=(layout,i)=>{
 const gap=layout.span*.47
 return sum(layout.start,[(i%2===0?-1:1)*gap*(1+(i>>1)),0,layout.zone===2?0:(i%2===0?1:-1)*gap*.51])
}
export const spoonEye=(p,bird,fly)=>sum(p,[0,publicBird.height[bird]*(fly?.721:.836),0])
export const spoonLook=rot=>[-Math.sin(rot[0])*Math.cos(rot[1]),Math.sin(rot[1]),-Math.cos(rot[0])*Math.cos(rot[1])]
export const spoonDials=[1.43,4.54,.37,2.52,5.12,3.737]
export const spoonTarget=(i,step)=>spoonDials[(i+step*3)%spoonDials.length]
export function spoonDial(post,i,t,hard){
 const duration=(hard?1540:2160)-post.hits*(hard?121:188)
 const sign=post.hits%2===1?-1:1
 const arc=hard?.456:.642
 const angle=(Math.max(0,t-post.since)/duration*Math.PI*2)*sign
 const target=spoonTarget(i,post.hits)
 const error=Math.abs(Math.atan2(Math.sin(angle-target),Math.cos(angle-target)))
 return {angle,target,error,arc,match:error<=arc}
}
export function spoonFlight(from,to,scale,progress,miss){
 const k=clamp(progress)
 const phase=miss?Math.sin(k*Math.PI):k
 const q=lerp(from,to,phase)
 q[1]+=.375*scale*Math.sin(phase*Math.PI)
 return q
}
export function spoonAim(layout,eye,dir){
 const v=delta(layout.center,eye),range=len(v)
 const axis=unit(v)
 const forward=dot(axis,dir)
 const level=clamp((range-layout.scale*.24)/Math.max(.15,layout.throw-layout.scale*.24))
 const threshold=clamp(layout.arc/(range||1),.093,1)+.042
 const cross=Math.sin(Math.acos(clamp(forward,-1,1)))
 const ok=range<layout.arc*.75||forward>0&&cross<threshold
 return {ok,range,axis,forward,cross,level,near:range<=layout.throw}
}
export function spoonSweep(from,to,center,radius){
 const offset=delta(to,from)
 const time=clamp(dot(delta(center,from),offset)/(dot(offset,offset)||1))
 return dist(sum(from,offset,time),center)<=radius
}
export const spoonReady=p=>p.shown<0&&!p.carrier&&!p.shot
export const spoonReport=post=>post.shown>=0?spoonSigns[post.shown]:null
export const spoonLooks=(card,posts)=>posts.reduce((score,p,i)=>score+Number(p.shown>=0&&p.shown===card.marks[i]),0)
export const spoonStatements=[
 ['Завтрак отменяется','Со стола исчезли чайные ложки'],
 ['По чашке чая','В чашках снова звенит пустота'],
 ['Дело о десерте','До мороженого осталась минута']
]
