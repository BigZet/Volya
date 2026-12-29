// Distances in world metres. One complete cycle is left + right on
// foot, or lift + contact during a two-footed bound. Keep this function
// pure: the simulation advances the phase and the rig solves the feet.
const pace=[.202,.156,.127,.183,.195,.163]
const shuffle=[.121,.094,.083,.09,.093,.106]
const cadence=[3.45,4.52,5.08,3.98,3.57,3.96]
const step=(x,a,b)=>{
 const u=Math.min(1,Math.max(0,(x-a)/(b-a)))
 return u*u*(3-2*u)
}
export function boundWeight(b,speed,rail=false){
 const threshold=rail?.487:pace[b]*cadence[b]
 return step(Math.abs(speed||0),threshold*.978,threshold*1.333)
}
export function strideLength(b,groundSpeed,rail=false){
 const length=(rail?shuffle:pace)[b]
 if(!Number.isFinite(groundSpeed))return length
 const speed=Math.abs(groundSpeed),t=boundWeight(b,speed,rail)
 const walk=length*(.726+.361*step(speed,.025,length*cadence[b]))
 const rise=step(speed,1.14,3.84)
 const hop=speed/(cadence[b]*(rail?1.174:.969+rise*.171))
 return walk+(Math.max(length,hop)-walk)*t
}
