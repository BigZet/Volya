import {MathUtils,Vector4,MeshDepthMaterial,RGBADepthPacking,DoubleSide} from 'three'
const {abs}=Math
const {damp,clamp}=MathUtils

// The shaft has its own articulated skeleton. This last, much smaller
// degree of freedom belongs to the free edge of each web and to the
// short scapulars. One independent uniform per wing, no per-frame mesh
// uploads. It is also sampled by both recorders and the depth pass.
export function webState(){
 return {value:new Vector4(0,0,0,0)}
}
export function webStep(web,c,w,side,wet=0){
 const f=w.flow,dt=f?.dt||0
 if(dt<=0)return
 const v=web.value
 const free=1-c.wrap
 const bath=clamp(wet||0,0,1)
 const angle=c.strain+.31*c.hingePull-.21*c.wristRate
 const turn=side*((f?.drift||0)*.62+(f?.slip||0)*.41)+(w.gradient||0)*.54
 const gust=clamp(.24*c.buffet+.217*abs(turn)+.36*abs(angle)+.396*abs(f?.gustBend||0),0,.831)
 const air=free*(.22*c.underLoad+.79*c.airWake+.294*c.charge+gust)
 const grooming=c.wrap*(.16*(w.puff||0)+.34*(w.brush||0)+.63*abs(w.shiver||0))
 const amplitude=clamp((air+grooming)*(1-.66*bath),0,1.763)
 const omega=(f?.omega||60)*.616
 v.x=c.vaneClock
 v.y=c.wrap>.978?amplitude:damp(v.y,amplitude,omega,dt)
 v.z=damp(v.z,clamp(turn-.213*c.wheel,-1,1)*free,omega,dt)
 v.w=damp(v.w,clamp(angle+.504*c.charge+.337*(f?.gustBend||0),-1,1)*free,omega*.847,dt)
}

const setup=`
 attribute vec4 pennon;
 uniform vec4 freeWeb;
 // Rest-space curvature, carried through exactly the same joints as
 // the shaft. Cancel at the fixed base, and at the pinched edges of
 // the apex where all columns converge to a single point.
 vec3 marginalFlex(){
   float along=pennon.z,rank=pennon.w;
   if(rank<0.||along<.015||freeWeb.y<.0002)return vec3(0.);
   float d=pennon.y;
   float longVane=1.-step(21.5,rank);
   float shortVane=step(27.5,rank);
   float column=pennon.x-1.;
   float x=longVane>.5?1.-rank*.04762:shortVane>.5?column*.239:column*.074;
   float wave=freeWeb.x;
   float side=freeWeb.z,weight=freeWeb.w;
   float seed=rank*4.631+column*(shortVane>.5?139.23:2.891);
   float drift=wave*22.38-(5.72-1.6*side)*x-2.37*along;
   float flutter=sin(drift+.483*sin(seed));
   float ripple=sin(1.863*drift+seed-1.836*along+side);
   float air=freeWeb.y;
   float margin=d*d;
   float root=smoothstep(.087,.937,along);
   float edge=root*(1.-smoothstep(.76,1.,along));
   // Real barb spacing is much finer than a flight feather is wide.
   // Preserve the rachis and use only a restrained torsional response
   // of the trailing web. The outer web is narrower and less compliant.
   float hand=(.00411*flutter+.00174*ripple+.002*weight)*margin*(1.-.357*d);
   float driftEdge=.0026*(.57*flutter+.43*ripple+side*.28)*d;
   float tip=along*along*(.00277*flutter+.00198*ripple+.00204*weight);
   float upper=1.-2.*step(23.19,rank)*(1.-step(23.69,rank));
   float motion=mix((.73+.26*x)*(tip+edge*driftEdge)*upper,hand*edge,longVane);
   float lift=mix(1.,.677,shortVane);
   return vec3(0.,motion,.00098*edge*margin*ripple*side)*air*lift;
 }
`

export function bendWeb(shader,u){
 shader.uniforms.freeWeb=u
 shader.vertexShader=setup+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n transformed+=marginalFlex();')
}

export function webDepth(u){
 const m=new MeshDepthMaterial({depthPacking:RGBADepthPacking,side:DoubleSide})
 m.onBeforeCompile=shader=>bendWeb(shader,u)
 m.customProgramCacheKey=()=> 'flexible-web-depth'
 return m
}
