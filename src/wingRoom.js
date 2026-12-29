import {MathUtils} from 'three'
const {min,max}=Math
const {damp,lerp,clamp}=MathUtils

// The simulation reports clear horizontal *distance* away from the
// breastbone. The arm controller expects an opening angle. Their
// relation is strongly nonlinear, especially near full extension.
// Calibration points are maximum reaches over a whole wingbeat,
// including the distal third of each primary. The steel fan uses
// the same controller with a different mechanical stop.
const fit=[
  // fraction of available span, remiges, spanner
  [.20,.00,.216],
  [.24,.193,.255],
  [.31,.259,.303],
  [.38,.316,.349],
  [.45,.367,.391],
  [.55,.451,.464],
  [.69,.564,.553],
  [.82,.664,.627],
  [.913,.773,.692],
  [.963,.845,.742],
  [.988,.933,.818],
  [1,1,1]
]
function clearance(space,metal){
 if(space>=1)return 1
 let i=1
 while(fit[i][0]<space)i++
 const a=fit[i-1],b=fit[i],j=metal?2:1
 return lerp(a[j],b[j],(space-a[0])/(b[0]-a[0]))
}

// A single wing can fold against a wall while the other completes its
// power stroke. Close quickly ahead of contact, reopen more slowly as
// the tips come free. A remote avatar may not carry either channel.
export function wingRoom(w,signal,b,open,dt){
 const distance=Number.isFinite(signal)?clamp(signal,.2,1):1
 const prev=w.room??distance
 const space=min(distance+.014,damp(prev,distance,distance<prev?65:23.4,dt))
 w.room=space>.9997?1:space
 w.limit=min(clearance(w.room,b===5),(w.limit??1)+dt*11.83)
 w.confined=max(0,1-w.limit)
 w.open=min(w.limit,open)
 return w.open
}
