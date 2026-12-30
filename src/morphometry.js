// Physical reference dimensions in SI, independent of the hitbox and
// the enlarged display scale of the smaller birds. See FLIGHT.md for
// sources, estimates, time dilation and the deliberately fictional tool.
const {sqrt,PI,min,max}=Math
const rho=1.225,g=9.81
const dims=[ // kg, tip of bill to tip of tail, span, projected lifting area (both wings)
 [1.100,.850,1.115,.1720], // one species slot and skeleton for both macaw liveries
 [ .119,.303, .415,.0279],
 [ .051,.160, .265,.0133],
 [ .404,.333, .520,.0567],
 [ .875,.485, .988,.1560],
 [ .632,.380, .746,.0950]
]
function shape([mass,length,span,area],b){
 const loading=mass*g/area,aspect=span*span/area
 // Pennycuick's reduced-frequency scaling. Keep the uncompressed
 // prediction for inertia & work calculations and derive play time below.
 const nominalHz=mass**(3/8)*sqrt(g)*span**(-23/24)*area**(-1/3)*rho**(-3/8)
 // Reference cockatiel: 87.28 g, 45.5 cm, 5.7 cm chord; I for ONE
 // extended wing including accelerated air is 4.02e-5 kg m² (Hedrick
 // et al., 2004). Solid I scales with m b²; air with rho chord² b³.
 const wingInertia=2*4.02e-5*.742*(mass/.08728)*(span/.455)**2*(b===5?1.32:1)
 const addedInertia=2*4.02e-5*.258*(rho/1.21)*(area/(.455*.057))**2*span/.455
 const trunk=.195*span+.094*length
 const radius=sqrt(mass/(595*PI*2/3*trunk))
 const bodyInertia=.4*.81*mass*radius**2
 const rollInertia=bodyInertia+wingInertia+addedInertia
 const arm=.29*span
 const angularGain=arm*mass*g/rollInertia
 const inertialWork=.5*wingInertia*(2*PI*nominalHz)**2/mass
 return {mass,length,span,area,aspect,loading,nominalHz,radius,arm,bodyInertia,
         wingInertia,addedInertia,rollInertia,angularGain,inertialWork}
}
const shapes=dims.map(shape),ref=shapes[0]
function tune(a,b){
 const short=a.angularGain/ref.angularGain,load=a.loading/ref.loading
 const slim=a.aspect/ref.aspect
 // Game time is deliberately stretched: one downstroke per keypress,
 // including on the lovebird. Leave headroom for sprint and toe-off.
 const period=.319*(ref.nominalHz/a.nominalHz)**.30*(a.mass/ref.mass)**.081*(b===5?.937:1)
 const impulse=1.14*(period/.319)**.218*(slim**.087)*(b===5?1.082:1)
 const ratio=9.68*slim**.334*(b===5?.889:1)
 const inertia=1.218/short**.454
 const stall=1.06*load**.394
 const minSink=.762*load**.19
 const agility=.942*short**.155
 const cost=(.76+.24*(a.inertialWork/ref.inertialWork)**.67)*(period/.319)**.312
 // Mean wing displacement / trunk length. The mass-weighted centre
 // moves over a different arc on a deep-bodied bird and on a long macaw.
 const motionArm=sqrt((a.wingInertia+.46*a.addedInertia)/a.mass)/a.radius
 const pushScale=max(.76,min(1.09,(motionArm/1.294)**.43))*(b===5?.78:1)
 const compression=.179*(period/.319)**.51
 return Object.freeze({...a,period,impulse,ratio,inertia,stall,minSink,agility,cost,compression,pushScale})
}
export const airframes=Object.freeze(shapes.map(tune))
// Positional form remains available to the flight audio & approach modules.
export const planforms=Object.freeze(airframes.map(a=>Object.freeze([
 a.period,a.impulse,a.ratio,a.inertia,a.stall,a.minSink
])))

export function weigh(f){
 const a=airframes[f.b]
 const extra=max(0,f.cargo||0)*.021+max(0,f.toyWeight||0)*.024
 if(f.airframe===a&&f.massProperties?.extra===extra)return
 if(f.airframe!==a||!f.massProperties){
  f.airframe=a
  f.massProperties={scale:1,pressure:0,effectiveArea:a.area,liftCapacity:0,rollInertia:a.rollInertia}
 }
 const m=f.massProperties
 const mass=a.mass+extra
 // Odd-shaped objects carried in the bill add parasite drag as well
 // as weight. Their mass is the same whichever bird is carrying them.
 m.extra=extra
 m.mass=mass
 m.weight=g*mass
 m.loading=m.weight/a.area
 m.supportSpeed=13.365*sqrt(m.loading/ref.loading)
 m.fraction=a.mass/mass
 m.drag=1+.101*min(2,extra/.021)
 m.freedom=max(.688,m.fraction**.535/m.drag)
 m.cost=a.cost*(1+.87*extra/a.mass)*(1+.723*(m.drag-1))
 m.gust=(ref.loading/m.loading)**.436
 m.armLoad=extra*(a.radius*1.14)**2
 m.rollInertia=a.rollInertia+m.armLoad
}

// The apartment, cage and city have different metres per game second.
// Map speeds back to the same full-scale air mass before computing qS/W.
export function liftLimit(f,v,coverage,sweep){
 const m=f.massProperties,a=f.airframe
 const speed=v*m.scale
 m.effectiveArea=a.area*coverage
 m.pressure=.5*rho*speed*speed
 m.liftCapacity=m.pressure*m.effectiveArea*(3.25+.74*sweep)/m.weight
 return m.liftCapacity
}

// Air pressure acts through a shorter lever when either wing draws in.
// The outboard primaries also lose a disproportionate share of inertia.
// Bound the resulting time dilation for stable, playable roll response.
export function rollResponse(f,area){
 const a=f.airframe,m=f.massProperties
 const span=.27+.73*area
 const reach=span**2
 m.rollInertia=a.bodyInertia+m.armLoad+a.wingInertia*(.26+.74*reach)+a.addedInertia*reach*area
 const gain=span*a.rollInertia/m.rollInertia
 return max(.68,min(1.34,gain**.524*m.fraction**.459))
}

// Open broadside, dissipate kinetic energy through both flow drag and
// active feathering. Integrate dv/dt = -a v - b v² exactly each substep.
export function flareSpeed(f,v,dt,braking){
 const m=f.massProperties
 const area=m.effectiveArea
 const cd=1.92+.47*f.flare+.18*f.drive.strokeForce
 const air=.5*rho*m.scale*area*cd/m.mass
 const work=3.715*m.gust*(.715+.285*area/f.airframe.area)
 const decay=Math.exp(-work*braking*dt)
 return v*decay/(1+v*air*(1-decay)/work)
}
