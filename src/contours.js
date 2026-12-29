// The orbit is sampled in the original local frame on both sides. A
// cylindrical colour projection alone would put a second, flattened
// iris under the cornea at the frontal UV seam.
const eyePatch={
 sun:['.649,.584,.527',.721,1.41,1.823,1.002],
 love:['.628,.412,.311',.391,1.16,1.62,1.028],
 grey:['.784,.776,.726',.514,1.31,2.81,.879],
 white:['.21,.304,.394',.617,1.42,2.08,.916]
}
const f=n=>n.toFixed(5)
export function orbitShader(profile){
 const [rgb,strength,inner,outer,stretch]=eyePatch[profile.name]
 const [z,y,r]=profile.eye
 return `
   vec2 localEye=(vec2(contourPos.z,-contourPos.y)-vec2(${f(z)},${f(y)}))/${f(r)};
   float eyeSpan=length(localEye*vec2(${f(stretch)},1.03));
   float nearEye=1.-smoothstep(.097,.464,fwidth(eyeSpan));
   if(eyeSpan<3.12){
     float spin=atan(localEye.y,localEye.x+.0001);
     float ripple=.027*sin(13.*spin+3.1*eyeSpan)+.018*cos(17.*spin-1.6*eyeSpan);
     float radial=eyeSpan+.118*cos(spin*2.-.728)+ripple;
     float extent=1.-smoothstep(${f(inner)},${f(outer)},radial);
     float darkRim=1.-smoothstep(1.026,1.21,eyeSpan);
     float wrinkles=.079*sin(31.*(eyeSpan+.034*localEye.y+ripple));
     wrinkles+=.036*cos(73.*localEye.x+5.*localEye.y)*sin(67.*localEye.y-8.*localEye.x);
     float wetEdge=1.-smoothstep(.033,.115,abs(eyeSpan-1.213));
     float relief=.926-.26*darkRim+.09*wetEdge+wrinkles*nearEye;
     relief-=.114*smoothstep(.126,1.69,-localEye.y);
     vec3 orbitalSkin=vec3(${rgb})*relief;
     melanin=mix(melanin,orbitalSkin,${f(strength)}*extent);
   }
   ${profile.name==='grey'?cinereous:''}`
}

const keel=[null,[.039,.021,.023,.052,.025],[.013,.008,.0,.016,.009],[.046,.029,.021,.071,.089],[.034,.024,.016,.076,.073]]
export function fillContour(point,id,height,co,h,ease){
 const [sternum,belly,lower,width,ruff]=keel[id]
 const q=height/h
 const front=ease(-.303,.891,co)
 const pectoral=ease(.266,.529,q)*(1-ease(.681,.884,q))
 const lowerRibs=ease(.494,.747,q)*(1-ease(.837,.949,q))
 const junction=ease(.179,.353,q)*(1-ease(.394,.536,q))
 point[2]-=front*h*(sternum*pectoral+belly*lowerRibs)
 point[1]-=lower*h*lowerRibs*(.479+.521*front)
 point[0]*=1+width*(.417*pectoral+.682*lowerRibs)*ease(-.46,.63,co)+ruff*junction
}
// A grey parrot's bib is formed of individual short scalloped contour
// feathers rather than continuous bands round the throat. Preserve the
// atlas' fine depth detail while taking down the broad baked shadows.
const cinereous=`
  float flank=-contourPos.y/1343.;
  float breast=smoothstep(.193,.344,flank)*(1.-smoothstep(.798,.961,flank));
  float front=1.-smoothstep(.216,.398,contourPos.z/1343.);
  float coverts=breast*(.36+.64*front);
  float greyValue=dot(melanin,vec3(.269,.626,.105));
  float paleChest=smoothstep(.31,.734,flank);
  vec3 slate=mix(vec3(.146,.162,.191),vec3(.249,.262,.275),paleChest);
  vec3 silver=slate*(.692+.667*sqrt(max(.001,greyValue)));
  melanin=mix(melanin,silver,.816*coverts);
`
const growth=[null,
 [.322,.884,15,34,.961,.014,.134],
 [.326,.848,12,31,.854,.009,.057],
 [.267,.877,21,35,.976,.013,.342],
 [.335,.853,15,31,.922,.013,.071]
]
const {sin,cos,PI}=Math
// Small overlapping rows follow the contour over the keel. Each quill's
// head, rachis and both webs share a single attachment in featherMotion.
export function breastVanes(id,p,detail,sample,noise){
 const [first,end,rows,cols,span,rise,edge]=growth[id]
 const h=p.foot
 const top=p.body[0][0]/h,bottom=p.body.at(-1)[0]/h
 for(let row=0;row<rows;row++){
  const area=(row+.51)/rows
  const factor=1-.296*cos((area-.019)*2*PI)
  const count=Math.floor(cols*(.671+.326*factor))
  const tilt=.0083*sin(row*1.096)
  for(let col=0;col<count;col++){
   const u=(col+(row%2)*.482+(noise()-.5)*.371)/count
   const f=cos(u*2*PI),s=sin(u*2*PI)
   if(f<-.29+.502*area)continue
   const depth=(row+.251+noise()*.682)/rows
   const before=first+(end-first)*depth-.046*(1-f)+.008*sin(12*u+tilt)
   const length=span*(.034+.023*noise())*(.574+.452*factor)
   const angle=s*(.012+.019*noise())+.003*(noise()-.5)+.0036*tilt
   const wide=(.516+.268*noise())/count
   const lift=rise*h*(.712+.317*noise())*(.79+.313*area)
   const mass=.918+.122*noise()
   const arr=[]
   for(let j=0;j<4;j++){
    const t=j/3
    for(let k=-1;k<=1;k++){
      const side=k*k
      const x=u+angle*(.36*t+.64*t*t)+k*wide*[.11,.829,1,.308][j]
      const y=before+length*(t-.135*side*t)
      const raise=lift*([-.243,.231,.668,.744][j]-.271*side)
      const point=sample(x,(y-top)/(bottom-top),raise)
      const glint=(.872+.419*t-.053*side)+edge*(t*t*1.766-.863-.134*side)
      point.c.multiplyScalar(mass*glint)
      arr.push(point)
    }
   }
   detail.push(arr)
  }
 }
}
