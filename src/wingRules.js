// Metres. Higher slot numbers form a shallow V behind the two inside birds.
export const entryRadius=zone=>zone===1?18:12
export const allowed=zone=>zone===1?27:18
export const offsetFor=slot=>[slot*1.257,1.052*Math.abs(slot)+.299]

