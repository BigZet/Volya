// The root, shaft and webs are in rest space here, before skinning. The
// underlying neck and shoulder bones carry the entire deformed feather.
export const growth=`
 attribute vec4 shaftBase;
 attribute vec4 shaftAxis;
 attribute vec4 shaftAir;
 attribute vec4 shaftBed;
 attribute vec4 barbST;
 attribute vec4 shaftJoint;
 uniform vec4 featherFrame;
 uniform vec4 plumeWind;
 uniform vec4 eddy;
 uniform vec4 shedding;
 uniform vec4 plumeCrest;
 uniform vec4 plumeBreast;
 uniform vec4 plumeMantle;
 varying vec3 bladeUV;

 // Rodrigues rotation in exponential coordinates. Small, bounded angles
 // permit evaluating sinc and (1 - cos)/a² without normalizing a near-zero
 // axis or taking two extra trig functions per vertex and normal.
 vec3 tipTurn(vec3 v, vec3 w){
   vec3 tangent=cross(w,v);
   float a=dot(w,w);
   return v+(1.-a*(.16666667-.00833333*a))*tangent+
        (.5-a*(.04166667-.00138889*a))*cross(w,tangent);
 }
`

export const motion=`
 vec3 quillOffset;
 {
  vec3 fp=shaftBase.xyz*featherFrame.x+vec3(0.,featherFrame.yz);
  vec3 hinge=shaftAxis.xyz;
  vec3 face=shaftAir.xyz;
  vec3 growthDir=cross(face,hinge);
  float variety=shaftAxis.w;
  float crown=shaftBed.x;
  float keel=shaftBed.y;
  float saddle=max(0.,1.-crown-keel);
  float soft=shaftBed.z;
  float sideOfBird=clamp(fp.x*9.,-1.,1.);
  float air=plumeWind.z;
  float wet=plumeWind.w;

  // A tailwind catches the free edge. A headwind combs it down.
  // Flow crossing the shaft turns it sideways instead of just lifting it.
  float fetchDistance=dot(eddy.xyz,fp-vec3(0.,.476,0.));
  float delay=clamp(.634-.448*soft+.762*fetchDistance+.216*variety,.024,1.18);
  vec3 wake=shedding.xyz-eddy.xyz;
  vec3 flow=mix(eddy.xyz,plumeCrest.xyz,crown)+wake*delay*(1.-.72*crown);
  vec3 recoil=vec3(plumeBreast.w,plumeBreast.z,plumeMantle.z);
  flow+=crown*cross(fp-vec3(0.,.693,-.092),recoil);
  float edge=-dot(flow,growthDir);
  float lateral=dot(flow,hinge);
  float pressure=dot(flow,face);
  float breeze=.063*edge+.092*max(0.,edge)+.092*pressure+.049*abs(lateral);
  float gust=eddy.w;
  float draft=clamp(.441*gust+.242*abs(lateral)+.213*abs(edge),0.,1.24);

  // Three spatial scales. Neighbours move as a small overlapping tuft.
  // Only the finest oscillation is substantially out of step within a row.
  float clock=plumeWind.x;
  float track=fp.z*11.37-fp.y*7.71+fp.x*(4.44+7.61*eddy.x);
  float billow=sin(clock-track+.428*variety);
  float fold=sin(clock*.693-17.79*fp.y-9.17*fp.z-12.14*fp.x+.608*variety+.43*billow);
  float resonance=1.712+.254*soft+.284*variety;
  float tips=sin(resonance*clock-1.773*track+3.217*variety);
  float roll=.624*billow+.376*fold;
  float tremor=tips*(.421+.579*abs(billow));
  float shake=shedding.w;
  float touch=plumeMantle.w;
  float note=plumeBreast.y;
  float jolt=clamp(8.67*plumeCrest.w,0.,1.);
  float rumple=(.049+.023*soft+.115*draft+.119*crown*jolt+.49*touch)*
     (1.-.33*air)*(.891*roll+(.192+.153*draft)*tremor);
  float breath=plumeBreast.x*(.207+.91*keel+.28*saddle);
  float scapula=mix(plumeMantle.x,plumeMantle.y,.5+.5*sideOfBird);
  float shoulder=saddle*scapula;
  float throat=(.17+.54*crown+.68*keel)*(1.-smoothstep(-.136,.064,fp.z));
  float lift=plumeWind.y+breath+note*throat+shoulder+
     crown*(.017+plumeCrest.w)+touch*(.86+.434*keel-.431*crown);
  lift+=shake*(.119*sideOfBird+.077*roll)+breeze-.046*air+rumple;

  float gain=shaftBase.w*shaftBed.w*featherFrame.w*(1.025+.523*soft)*(1.-.728*wet);
  float seal=.019+.058*abs(shaftAir.w);
  float bend=clamp(gain*lift-wet*.039*shaftBed.w,-seal,.327+.166*soft);
  float sway=clamp(gain*(.157*lateral+.082*shake+
      (.019+.054*draft+.026*crown*jolt)*(.75*fold+.39*tremor)),-.227,.227);
  float twist=clamp(gain*(.151*lateral+.091*shake+.063*draft*tremor),-.229,.229);

  // Each segment receives its own rigid rotation, at the mean bend
  // along its span. Accumulate from the fixed follicle instead of turning
  // each row about the same pivot. The three-point tip and two-point web
  // keep their original lengths even if the neutral vane was already bent.
  float u=barbST.y;
  float curve=.363+.194*soft;
  float pitch=shaftAir.w<0. ? .5 : .33333333;
  vec3 bendAxis=hinge*bend-face*sway;
  vec3 torsion=growthDir*twist;
  vec3 normalSpin=bendAxis*(1.-curve+2.*u*curve)+torsion*(u*u);
  vec3 spin=normalSpin-bendAxis*(pitch*curve);
  float unit=.125/featherFrame.x;
  vec3 a=shaftJoint.xyz*unit;
  vec3 b=vec3(barbST.zw,shaftJoint.w)*unit;
  vec3 arm=position-shaftBase.xyz;
  vec3 local=tipTurn(arm-a-b,spin);
  if(u>.51){
   vec3 baseSpin=bendAxis*(1.-curve+pitch*curve);
   local+=tipTurn(a,baseSpin+torsion*(pitch*pitch));
   if(u>.9&&pitch<.4)local+=tipTurn(b,bendAxis+torsion*.44444444);
  }
  quillOffset=min(1.,u*3.1)*(local-arm);
  objectNormal=tipTurn(objectNormal,normalSpin);
  bladeUV=vec3(barbST.xy,variety);
 }
`
export const flexion='transformed+=quillOffset;'
