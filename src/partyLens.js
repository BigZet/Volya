import {publicBird} from './partyRules.js'
import {hideSpace} from './partyHideSpots.js'
import {poses} from './partyEcho.js'
import {sum,dot,delta,dist,look,clamp} from './partyTracks.js'
// Camera eyes are in the physical room. The game uses the player's
// usual world pass for the viewfinder and stores just the best exposed JPEG.
export const eyeLines=[
 [[15,10.241,1.111,2.388,0.31],[5,1.575,1.187,-1.315,0.75],[14,9.197,0.836,-1.79,1.19],[18,14.888,1.063,-2.099,0.77],[13,9.99,1.018,-3.043,-0.69],[16,8.817,2.735,2.884,0.27],[19,14.872,2.123,-0.45,1.43],[9,-10.067,1.311,-1.473,-2.47]],
 [[1,-2.582,14.271,21.789,-1.52],[12,7.826,3.523,1.954,1.13],[8,-1.598,16.759,24.575,-0.33],[13,15.445,6.237,2.155,0.44],[4,16.966,8.448,27.697,0.825],[10,19.557,17.527,18.422,0.63],[17,20.841,3.523,3.097,0.48],[0,-2.511,13.743,23.058,-0.25]],
 [[4,2.911,9.253,-15.928,-2.89],[0,-1.96,4.465,10.938,0.5],[3,1.262,6.528,-7.882,2.82],[8,-8.028,3.089,-3.13,-1.26],[6,6.051,4.993,-6.06,1.62],[10,5.082,14.293,-14.338,2.78],[2,-0.246,6.499,-8.071,-2.26],[7,7.706,5.229,-7.123,1.24]]
]
export const crops=[
 ['Портрет',0,.024,.452],
 ['Справа',.335,.092,.338],
 ['Крупно',0,-.09,.582],
 ['Слева',-.335,.044,.31],
 ['С запасом',0,.174,.284],
 ['По центру',0,.061,.39]
]
export const film=5,poseSpan=1740
export function sceneAt(z,index,bird){
 const [spot,x,y,c,yaw]=eyeLines[z][index],row=hideSpace[z].spots[spot]
 const p=row.slice(1,4),height=publicBird.height[bird],target=sum(p,[0,.574*height,0]),eye=[x,y,c]
 const [pan,tilt]=look(delta(target,eye))
 return {z,spot,p,eye,yaw,target,height,pan,tilt,caption:hideSpace[z].zones[row[0]]}
}
export function idealZoom(scene,fmt){
 return 360/Math.PI*Math.atan(scene.height/(dist(scene.eye,scene.target)*2*crops[fmt][3]))
}
export function photoMeter(scene,d,eye,view,now){
 const [yaw,pitch,angle,aspect]=view
 const s=Math.sin(yaw),c=Math.cos(yaw),u=Math.cos(pitch),v=Math.sin(pitch)
 const fwd=[-s*u,v,-c*u],right=[c,0,-s],up=[s*v,u,c*v]
 const ray=delta(scene.target,eye)
 const t=dot(fwd,ray),lens=Math.tan(angle*Math.PI/360)
 const w=Math.max(.001,t*lens)
 const x=dot(right,ray)/(w*aspect),y=dot(up,ray)/w,ratio=scene.height/(2*w)
 const [title,tx,ty,r]=crops[d.fmt]
 const error=Math.hypot((x-tx)*aspect,y-ty)
 const position=clamp(1-Math.max(0,error-.066)*1.51)
 const scale=clamp(1-Math.max(0,Math.abs(Math.log(ratio/r))-.087)*1.13)
 const duration=(now-d.at)/poseSpan
 const visible=t>.01&&Math.abs(x)<.97&&Math.abs(y)<1.03&&ratio>.055&&ratio<1.226
 const match=d.action===d.pose&&duration>=0&&duration<=1
 const pose=match?.67+.33*clamp(1-Math.abs(duration-.46)*2.7):0
 const pts=visible?Math.round(30*position+30*scale+40*pose):0
 return {x,y,ratio,error,position,scale,match,pose,visible,pts,r,tx,ty,title}
}
