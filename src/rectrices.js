import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grid,mat} from './geo'
import {rudder} from './tailRig'
import {mantle,covertColour} from './macawTail'

const {sin,cos,abs,sqrt,max}=Math
const {smoothstep}=T.MathUtils
let vanes
// Twelve rectrices. The middle pair overlaps the lateral ones, and the
// two sides rotate independently about their roots rather than scaling.
function surface(){
 const strips=[]
 for(let rank=0;rank<6;rank++)for(let sign of [-1,1]){
  const seed=rank*2+(sign<0?1:0)
  const span=[.658,.567,.496,.425,.365,.316][rank]+.0067*sin(seed*2.613-.712)
  const yaw=(.001+.024*rank)*sign
  const bow=.0032*sin(2.824*seed+1.733)
  const grade=.982+.049*cos(1.913*seed)
  const width=[.0337,.0376,.0381,.0364,.0341,.031][rank]
  const lip=.858+.098*cos(1.784*seed+.94)
  const finish=.0083+.0017*cos(2.35*seed)
  const hollow=rank===0?.0077:rank===1?.00331:.0009
  const set=.0041*sin(1.92+2.145*seed)
  const curve=grid(14,38,(u,v)=>{
   const side=u*2-1,d=abs(side),outer=sign*side
   const edge=(1-.103*smoothstep(v,.51,.933))*sqrt(1-(v-finish*v*v)**(6.08+rank*.64))
   const spread=(.368+.435*smoothstep(v,.006,.284))*grade
   // The outside web wears sooner than the inner one. Keep this
   // variation on the feather, independent of resolution and time.
   const wear=.123*max(0,outer)*max(0,1-34*abs(v-lip))
   const margin=.992-(rank===0?.092:.183)*outer+.016*cos(93*v+44*seed)-wear
   const f=width*edge*spread*margin*side
   // Bend the tip around the end of the shaft; taper the entire cross
   // section, including camber. A tapered width with constant camber
   // used to leave a thin vertical fin down the end of each feather.
   const s=span*v+(.0041*edge*outer-finish*side*side)*v*v
   const drift=sin(Math.PI*v)
   const x=.009*(1-v)+sign*(.00185+.0064*rank)+sin(yaw)*s+cos(yaw)*f
      +sign*(sin(3.92*v)*(.00141+.00124*rank)+hollow*drift)+bow*v*drift
   const arch=.0085*cos(v*3.14)-.0076*v*v-.0052*rank+(rank?.00176:.00054)*sign*(1-.109*rank)
   const camber=rank?.0056*d*d+.0048*outer:.0125*d*d+.00081*outer
   const elev=arch+sin(v*4.18+.81*rank)*v*.0031+(.0024*rank+set)*v*v-camber*edge
   const reach=cos(yaw)*s-sin(yaw)*f
   const y=.177+elev-reach*.6103
   const z=.183+.7921*reach
   return {p:[x,y-.18,z-.112],uv:[u,v]}
  },true)
  const attr=new T.Float32BufferAttribute(new Float32Array(curve.attributes.position.count).fill(seed),1)
  curve.setAttribute('plumeId',attr)
  strips.push(curve)
 }
 return mantle(mergeGeometries(strips))
}
function fan(){
 if(vanes)return vanes
 vanes=surface()
 vanes.userData.shared=true
 return vanes
}
export function rectrices(tail,red){
 const coat=mat(0xffffff,.766,.003,{side:T.DoubleSide})
 coat.customProgramCacheKey=()=>red?'scarlet-tail':'indigo-tail'
 coat.onBeforeCompile=s=>{
   s.vertexShader='attribute float plumeId;attribute vec4 covert;varying vec3 pennant;varying vec4 upperTract;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pennant=vec3(uv,plumeId);upperTract=covert;')
   s.fragmentShader='varying vec3 pennant;varying vec4 upperTract;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     if(pennant.z<0.){${covertColour(red)}}else{
     // Varying floats for integer vane IDs can arrive as n-ulp.
     // Round before assigning a pair or the red-blue seam flickers.
     float x=pennant.x*2.-1.,v=pennant.y,seed=floor(pennant.z+.5);
     float d=abs(x),rank=floor(seed*.5),outer=x*(1.-2.*mod(seed,2.));
     float tone=cos(1.763*seed+.79);
     float dist=v*(478.-27.*rank+18.*tone)+8.5*sin(v*6.28+seed)+sin(44.*v);
     dist-=pow(d,.853)*(29.+2.08*x+1.93*sin(13.*v+seed));
     float sampleWidth=fwidth(dist);
     float grain=1.-smoothstep(1.38,4.26,sampleWidth);
     // At an oblique angle the barbs screen their darker barbules.
     // See Reed et al., Avian Biology Research (2020), figs. 1–3.
     // Track the local grain normal in the bent vane, including torsion.
     vec3 eyeRay=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
     vec3 across=dFdx(dist)*cross(dFdy(vViewPosition),normal)
                +dFdy(dist)*cross(normal,dFdx(vViewPosition));
     float chord=dot(eyeRay,across),headOn=dot(eyeRay,normal);
     float tilt=smoothstep(.058,.574,mix(1.-headOn*headOn,
                           chord*chord/max(dot(across,across),1.e-14),.343));
     // Integrate a tapered shaft through the pixel. On a distant bird
     // a specular hairline would otherwise flash between adjacent pixels.
     float halfPixel=.56*fwidth(x)+.004;
     float width=mix(.061,.012,smoothstep(.03,1.,v));
     float ridge=max(0.,min(x+halfPixel,width)-max(x-halfPixel,-width))/(2.*halfPixel);
     ridge*=1.-smoothstep(.933,.999,v);
     // Filter groups of barbs separately from the occasional dark
     // separation between them, keeping the small detail for close views.
     float comb=1.-smoothstep(.185,.497,sampleWidth);
     float clump=sin(.273*dist+seed+.562*sin(dist*.883))+.673*sin(.529*dist+.37*seed);
     float cut=smoothstep(.979,1.54,clump)*smoothstep(.56,.984,d);
     float line=comb*(.072*sin(dist*9.39+clump)+.033*cos(dist*12.67));
     line+=grain*(.016*sin(dist)+.018*cos(dist*1.711)-.316*cut);
     line+=(1.-smoothstep(3.,9.,sampleWidth))*.024*clump;
     float shadow=mix(.53,1.,smoothstep(.135,.479,v));
     float variance=.913+.106*tone+.044*sin(13.*v+seed)-.194*d*d+.046*outer+line;
     float col=clamp(.104+.836*(1.-v)+.048*rank+.125*outer+line*.83,.0,1.);
     vec3 night=mix(vec3(.003,.013,.068),vec3(.004,.076,.245),col);
     vec3 ocean=mix(vec3(.003,.012,.075),vec3(.002,.077,.277),col);
     vec3 deep=mix(night,ocean,.337+.17*cos(seed*1.41));
     deep*=mix(vec3(1.,.945,.94),vec3(.857,1.249,1.428),tilt);
     // The broader half of each pennant carries the dark inner margin.
     float edge=.133+.863*smoothstep(.082,.934,v)+.047*tone-.372*line;
     float smoky=smoothstep(edge-.164,edge+.121,-outer)*(.476+.487*(1.-v));
     ${red?`
     float wear=grain*(.023*sin(97.*v+33.*seed)+.018*sin(dist*2.91));
     vec3 red=mix(vec3(.27,.005,.014),vec3(.762,.013,.004),col);
     float mask=smoothstep(.867,1.012,v+.068*rank+.043*outer+.081*d*d+wear+.028*tone);
     mask=max(mask,smoothstep(1.038,2.334,rank+.572*outer+.138*tone+.32*wear));
     vec3 sky=mix(deep,vec3(.034,.191,.487),.424*smoothstep(.71,.991,v));
     red*=mix(vec3(.992,1.,1.),vec3(1.122,1.092,.895),tilt);
     vec3 c=mix(red,sky,mask)*(1.-.255*smoky);
     if(!gl_FrontFacing){
       c=mix(red*.791,vec3(.431,.036,.023),.54+.36*v);
       c+=vec3(.217,.147,.019)*tilt*tilt*(.784+.216*tone);
     }
     vec3 shaft=gl_FrontFacing?mix(c*.424,vec3(.037,.017,.024),.29):vec3(.571,.267,.146);
     `:`
     // The central pair overlaps along two more symmetrical webs.
     // Keep the dark field on the broader inner web of the outer pairs.
     deep=mix(deep,vec3(.043,.034,.027),smoky*mix(.418,1.,smoothstep(.0,1.94,rank)));
     vec3 gold=mix(vec3(.387,.243,.059),vec3(.745,.494,.088),col);
     gold*=mix(vec3(.838,.791,1.),vec3(1.431,1.537,.467),tilt);
     gold*=1.-.227*smoky-.351*smoothstep(.733,.997,v);
     gold=mix(gold,vec3(.005,.042,.121),.906*smoothstep(.841,.996,outer+line*.33)*(1.-smoothstep(.196,.622,v)));
     vec3 c=gl_FrontFacing?deep:gold;
     vec3 shaft=gl_FrontFacing?vec3(.006,.011,.024):mix(vec3(.828,.761,.439),vec3(.999,.988,.902),1.-v);
     `}
     c=mix(c,shaft,ridge*.866);
     diffuseColor.rgb*=c*variance*shadow;
     }
   `)
 }
 return rudder(tail,fan(),coat,true)
}
