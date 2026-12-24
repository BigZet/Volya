import {pole,slotPoint} from './partyRoost.js'
import {delta,sum,dist,dot,len,unit,clamp,lerp,look} from './partyTracks.js'
// Foot positions on the temporary perches. The last two entries, when
// present, override the angle and width of a bar through a narrow door.
export const cables=[
 {name:'От фикуса до кухни',
  points:[[-8.12,1.77,3.28,.13,1.63],[-7.17,1.32,1.36,.043,1.24],[-4.78,1.34,1.25,-1.57,1.01],[-3.24,1.16,-1.77],[-.33,1.68,-3.31],[2.27,1.35,-1.39],[3.41,1.46,.79,.12],[3.72,1.41,2.93,-1.57,1.32],[6.63,1.39,2.96,-1.57,1.08],[6.69,1.35,1.58,.03,1.08],[9.17,1.74,1.36,-1.57,1.51],[11.3,1.79,2.61],[13.05,1.23,1.12,.63,1.36],[15.42,1.62,.73,-1.57,1.2],[15.29,1.77,-1.01,.034,1.44],[12.17,1.29,-1.27,.042,1.45],[10.26,1.54,-2.15],[8.39,1.91,-2.36,.34,1.36],[6.41,1.43,-1.45,-1.57,1.36]],
  width:1.8,catch:1.31,scale:1,rise:.52,loss:.77},
 {name:'Провода Невы',
  points:[[-10.65,13.13,27.42],[-9.43,17.71,8.4],[-10.41,20.75,-10.52],[-9.71,24.52,-29.97],[-6.43,29.62,-48.08],[-1.91,24.51,-68.56],[17.35,18.21,-85.37],[38.31,13.45,-85.46],[56.4,13.29,-80.8],[54.76,18.44,-58.48],[49.65,11.91,-40.85],[53.24,7.85,-18.12],[48.73,12.48,1.4],[50.88,16.95,23.79],[49.03,14.62,44.71],[51.41,10.21,65.43],[49.66,13.24,88.37]],
  width:4.86,catch:5.41,scale:4.9,rise:3.36,loss:4.2},
 {name:'Качели лиан',
  points:[[6.7,4.87,26.69],[3.63,6.58,18.19],[1.18,4.89,10.06],[-3.06,3,3.15],[-5.71,5.49,-5.68],[-7.84,7.85,-13.76],[-4.37,6.76,-18.23],[3.39,4.63,-18.35],[10.85,6.67,-12.34],[6.63,7.04,-5.97],[1.22,8.06,-2.73],[-5.2,7.64,-7.8],[-5.18,5.86,-16.74],[2.15,7.2,-19.54],[8.4,7.62,-18.77],[10.58,6.58,-10.37],[3.31,7.58,-3.37],[0.35,6.9,4.5],[-5.28,5.64,5.76]],
  width:2.92,catch:2.95,scale:2.62,rise:1.69,loss:2.67}
]
export function wireCourse(zone,opt){
 const course=cables[zone],points=course.points.slice()
 if(opt.reverse)points.reverse()
 const bars=points.map((p,i)=>{
  let q=p.slice(0,3),prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)]
  let yaw=p[3]??look(delta(next,prev))[0]
  const line=pole(q,p[4]||course.width,yaw,'Жёрдочка '+i)
  if(i){
   let h=q[1]-prev[1],gap=dist(q,prev),diff=delta(q,prev)
   line.hot=i>1&&i%4===3
   line.wind=i>3&&i%3!==0?(i%2===0?-1:1)*(opt.hard?1.31:1):0
   const budget=Math.max(1,Math.round((gap/course.scale-1.36)*.591+Math.max(0,h)/course.rise*.957))
   line.allow=budget+(opt.hard?0:1)
   line.drop=Math.max(zone===0?.16:.53,Math.min(q[1],prev[1])-course.loss)
   line.side=unit([-diff[2],0,diff[0]])
   line.group=!!opt.sync&&i%4===0&&i<points.length-1
  }
  return line
 })
 return {...course,bars,total:bars.length-1,zone}
}
export function wireWindow(line,now,liveAt,hard){
 if(!line.hot)return {green:true,time:0}
 const period=hard?4370:4930,on=hard?2150:3180
 const phase=((now-liveAt+1034)%period+period)%period
 return {green:phase<on,time:(phase<on?on:period)-phase}
}
export function wirePose(course,id,m,n){
 let bars=course.bars,line=bars[id]
 const p=slotPoint(line,m.place,n)
 const next=bars[id+1]
 const rot=next?look(delta(slotPoint(next,m.place,n),p)):[line.yaw,0]
 rot[1]=clamp(rot[1]-.019,-.37,.34)
 return {p,rot}
}
export function windPower(course,line,now,liveAt){
 if(!line?.wind)return 0
 const t=(now-liveAt)*.001
 return line.wind*course.scale*(1.02+.72*Math.sin(t*3.22)+.19*Math.cos(t*5.13))
}
