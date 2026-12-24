// Elapsed time in a room pauses while everyone is away. Starting a new
// campaign or reconnecting a companion does not change anyone else's sky.
export const dayPeriod=24*60*1000
export function afternoon(s,now,choice=0){
 if(choice===1)return 0
 if(choice===2)return .348
 if(choice===3)return .608
 if(!s?.start||!Number.isFinite(now))return 0
 return Math.max(0,now-s.start-(s.nevaStart||0))%dayPeriod/dayPeriod
}
function ease(a,b,x){
 let t=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
export function skylight(t){
 const dark=ease(.363,.537,t)*(1-ease(.718,.869,t))
 const gold=ease(.183,.348,t)*(1-ease(.851,.988,t))
 return {night:dark,honey:gold*(1-dark),day:(1-gold)*(1-dark)}
}
