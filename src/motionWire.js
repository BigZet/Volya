// Append-only pose schema. Older browsers can keep their existing
// shaft, wing, grip and locomotion fields when a room is restored.
export const poseLengths=[11,15,17,26,31,33,35,37,42,48,53,59,61,63]
const fields=[
 'phase','rate','path','look','brake','impact','cruise','span','bank','landing','gliding',
 'across','along','strideSpeed','rooftop','reach','supportRadius',
 'groundSpeed','verticalSpeed','clearance','launch','push','yawSpeed','surf','stride','landingTime',
 'climb','grabPhase','grabX','grabY','gripDistance','twist','candle','leftRoom','rightRoom','invert','hopTime',
 'pressure','incidence','slip','power','load',
 'grade','rodYaw','groundRoll','groundPitch','lip','lipYaw',
 'strokeForce','recoil','windHead','windCross','upflow',
 'leftLoad','rightLoad','leftDrag','rightDrag','leftLag','rightLag','leftTwist','rightTwist','gustBend','gustPitch'
]
const caps=[
 6.284,47,1.571,1.16,1,1,3,1,.97,1,1,
 1,1,47,1,1,.14,40,27,160,1,1,18,1,6.284,2,
 1,1,1,1,.22,6.284,1,1,1,1,1,1.6,.9,1.47,1.3,3,
 1.571,1.572,1.571,1.571,.35,3.142,
 1.55,1,16,16,16,2.2,2.2,1,1,.21,.21,1,1,1,1
]
const signed=new Set([2,3,8,11,12,18,22,28,29,31,36,38,39,42,43,44,45,47,49,50,51,52,55,56,57,58,59,60,61,62])
const defaults={leftTwist:0,rightTwist:0,gustBend:0,gustPitch:0,reach:0,supportRadius:0,climb:0,grabPhase:0,grabX:0,grabY:0,gripDistance:0,twist:0,candle:0,leftRoom:1,rightRoom:1,invert:0,hopTime:-1,grade:0,rodYaw:0,groundRoll:0,groundPitch:0,lip:.35,lipYaw:0}
export function acceptMotion(values){
 if(!Array.isArray(values)||!poseLengths.includes(values.length)||!values.every(Number.isFinite))return null
 return values.map((v,i)=>Math.min(caps[i],Math.max(signed.has(i)?-caps[i]:0,v)))
}
export function unpackMotion(state,values){
 if(!Array.isArray(values)||!poseLengths.includes(values.length))return state
 const pose=state||{remote:true}
 for(let i=0;i<fields.length;i++){
  const name=fields[i]
  pose[name]=values[i]??defaults[name]
 }
 return pose
}
