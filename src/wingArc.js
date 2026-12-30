const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const mix=(a,b,t)=>a+(b-a)*t
// One periodic wingbeat. Each row gives phase, upper arm, forearm and
// hand elevation, elbow retraction, pronation and distal bend in radians.
// The carpus gets above the back while the primary tips are still below
// it during recovery. The loaded downstroke coincides with air.integrate.
const beat=[
 [0,    1.019, 1.186, .049,.721, .424,-.326],
 [.101, 1.195, 1.263, .686,.347, .206,-.224],
 [.183, 1.129, 1.242,1.097,.089, .023,-.038],
 [.271,  .784,  .934,1.034,.009,-.092, .112],
 [.394,  .063,  .129, .343,.000,-.029, .247],
 [.529, -.516, -.571,-.277,.000, .085, .212],
 [.631, -.722, -.883,-.852,.026, .199, .107],
 [.692, -.645, -.772,-1.099,.203,.391, .001],
 [.763, -.177, -.143,-1.051,.649,.617,-.162],
 [.862,  .452,  .756, -.737,.997,.771,-.347],
 [.942,  .816, 1.047, -.340,.908,.622,-.371],
 [1,    1.019, 1.186, .049,.721, .424,-.326]
]

// Monotone cubic interpolation through the measured poses. Opposing
// slopes imply a reversal; zero the tangent there to avoid overshoot.
export function slopes(table,periodic){
 const n=table.length-1
 return table.map((v,i)=>{
   const p=i>0?table[i-1]:periodic?table[n-1]:table[0]
   const q=i<n?table[i+1]:periodic?table[1]:table[n]
   const a=v[0]-p[0]+(i===0?1:0),b=q[0]-v[0]+(i===n?1:0)
   return v.map((x,j)=>{
    const l=(x-p[j])/a,r=(q[j]-x)/b
    return l*r>0?2*l*r/(l+r):0
   })
 })
}
const velocity=slopes(beat,true)
export function read(out,t,table,slope){
 let i=0
 while(i<table.length-2&&t>table[i+1][0])i++
 const a=table[i],b=table[i+1],h=b[0]-a[0]
 const u=clamp((t-a[0])/h,0,1),v=1-u,w=u*u*(3-2*u)
 for(let j=1;j<=6;j++)out[j]=mix(a[j],b[j],w)+h*v*u*(v*slope[i][j]-u*slope[i+1][j])
}

export const wingArc=(out,cycle)=>read(out,cycle,beat,velocity)

// First moment of the solid wing along the vertical. Most tissue is
// proximal, so the wrist can still be high while the tips stream behind.
// This is relative to the glenohumeral joint, not to the world horizon.
const angles=[]
export function wingCentre(cycle){
 wingArc(angles,cycle)
 const proximal=.716*Math.sin(angles[1])
 const distal=.217*Math.sin(angles[2])+.067*Math.sin(angles[3])
 return proximal+distal*(1-.41*angles[4])
}
