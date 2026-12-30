import {tiered} from './birdLod'
import * as T from 'three'
import {V,PI,TAU,group,grid,mat,mix,imageTex,tint,dispose} from './geo'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clamp} from './shared'
import {featherRig,plumeWeights} from './remiges'
import {shoulderTravel} from './breast'
import {scapulaPatch} from './scapulars'
import {wingCoat,tissue,relief} from './wingCoat'
import {barbGrain} from './barbGrain'
import {webState,webStep,bendWeb,webDepth} from './webFlow'
import {lip} from './webContact'
import {liftClear} from './groundStroke'

const smooth=(a,b,n)=>{let t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t)}
// Curved shoulder, elbow and wrist profiles. Co-ordinates in the dorsal plumage atlas.
const chord=[
 [0,143,308],[25,116,327],[51,94,377],[114,76,405],[165,67,410],[223,53,419],
 [268,48,403],[315,47,392],[358,52,384],[398,57,342],[457,68,309],
 [496,76,275],[544,81,237],[607,97,199],[669,119,169],[711,136,156],[789,166,169]]
// Root positions and endpoints of the long flight feathers. Separate curved
// ribbons let light pass between the fingers when the wrist bends.
const primaries=[
 [431,75,763,168,24,7],[407,79,787,242,29,36],[402,86,771,301,28,44],
 [397,108,741,361,29,48],[385,113,697,391,29,37],[365,119,641,402,29,31],
 [348,125,588,425,30,25],[341,144,531,438,31,15],[331,152,478,438,30,6],
 [318,153,404,434,31,4],[308,163,348,454,27,-6],[291,168,314,454,27,-4],
 [282,181,272,471,27,0],[268,177,215,486,28,-9],[242,191,174,490,30,-4],
 [210,192,126,485,31,-5],[180,188,104,472,29,-6],[146,187,74,461,27,-4],
 [115,170,47,445,24,-2],[91,149,29,434,23,-1],[68,159,21,407,20,-3],
 [48,141,9,379,15,2]]
function edge(x){
 let i=0
 while(i<chord.length-2&&chord[i+1][0]<x)i++
 let a=chord[i],b=chord[i+1],v=(x-a[0])/(b[0]-a[0])
 return [mix(a[1],b[1],v),mix(a[2],b[2],v)]
}
// All birds share the three arm lengths and the vane topology. Chord,
// sweep, the extra breadth behind the wrist, primary shape and camber
// vary by species. Surface points, feather anchors and the skeleton
// are sampled from this same wing before skinning.
const shape=[
 // chord, sweep, breadth, roundness, slot depth, camber
 [ .00,.000,  0,.22,1.00,1.00],
 [-.063,.041,-13,.12,.87,.94],
 [ .088,.022, 29,.68,.71,1.08],
 [ .062,.021, 26,.51,.85,1.09],
 [ .068,.037, 18,.53,.98,1.06]
]
// Emargination of the outer and inner webs. The leading primary
// has a deep trailing cut and the two innermost fingers notch only
// partway, keeping the arm sealed through a turn.
const emargination=[.322,.046,.026,.162,.024]
const leadingNotch=[.08,.281,.039,.036,.201]
const wings=new Map()
export function airfoil(sign,b=0){
 const key=2*b+Number(sign>0)
 if(wings.has(key))return wings.get(key)
 const [broad,sweep,bow,round,slot,rise]=shape[b]||shape[0]
 const geos=[],vane=[],quills=[]
 quills.coat=[]
 quills.species=b
 // Height of the feather bed at the attachment of its control
 // points, in the same cambered section as the dorsal surface.
 quills.dorsal=(sx,sz)=>{
   const u=clamp(sx/.9164,0,.718)
   const x=u*790,[lead,end]=edge(x)
   const middle=smooth(101,369,x)*(1-smooth(577,774,x))
   const y=144+(sz-(.09+sweep)*u*u)/(.00096*(1+broad*middle))
   const t=clamp((y-lead-2)/((end-lead-2)*tissue(x)),0,1)
   const arc=smooth(0,105,y-lead)*(1-smooth(163,495,y))
   const height=.042*Math.sin(u*PI)-.016*u+.052*arc*(1-u*.79)-.067*(y/533)**2
   return height*rise+relief(x,t)
 }
 function point(x,y,extra=0,dark=1,atlasX=x,atlasY=y,side=1,d=0,q=0,index=-1){
  vane.push(side,d,q,index)
  const u=x/790,v=y/533
  const leading=edge(Math.min(688,x))[0]
  let arc=smooth(0,105,y-leading)*(1-smooth(163,495,y))
  const camber=.042*Math.sin(u*PI)-.016*u+.052*arc*(1-u*.79)-.067*v*v
  const light=0xffffff
  const middle=smooth(101,369,x)*(1-smooth(577,774,x))
  const span=x+bow*middle*smooth(165,398,y)
  const trailing=(y-144)*.00096*(1+broad*middle)
  return {p:[sign*span*.00116,camber*rise+extra,trailing+(.090+sweep)*u*u],
    uv:[clamp(atlasX/800,.038,.986),clamp(1-Math.max(edge(atlasX)[0]+4,atlasY)/533,.002,.992)],
    c:new T.Color(light).multiplyScalar(dark)}
 }
 for(let side of [1,-1])geos.push(grid(64,33,(u,v)=>{
  const x=567*u,[lead,end]=edge(x)
  const width=tissue(x)
  const y=mix(lead+2,mix(lead+2,end,width),v)
  const thickness=relief(x,v)
  return point(x,y,side*thickness,side>0?1:.973,x,y,side)
 },sign===side))
 for(let [i,[sx,sy,ex,ey,width,arc]] of primaries.entries()){
  const rounded=smooth(1,10,i)
  const primary=1-smooth(1,8,i)
  const geo=grid(12,28,(u,v)=>{
   let d=u*2-1
   // Concentrate the last four stations around the rounded end of the
   // shaft. Keep all joint stations (including #23) at their old arc.
   const knot=v
   if(v>23/28)v=1-(1-v)*Math.pow((1-v)*(28/5),.577)
   const l=Math.hypot(ey-sy,ex-sx)
   const f=Math.sin(v*PI)
   const taper=Math.pow(Math.max(.000018,1-v**(7.7+round*3+rounded*6)),.448)
   const breadth=width*(1.466-.123*rounded)*Math.min(1,.63+.84*v)*taper
   // Outer primaries have a narrow, emarginated leading vane. The
   // remaining broad inner web overlaps its neighbour at midspan.
   const notch=primary*smooth(.42+.062*Math.sin(i),.938,v)
   const gap=1-slot*notch*(.142+.221*smooth(-.28,.6,d))
   const reach=smooth(.476,.824,v+.021*Math.sin(i+3))*(1-.64*smooth(.88,.996,v))
   const notchWidth=((d>0?leadingNotch:emargination)[i]||0)*slot*reach
   const radius=breadth*d*gap*(1-notchWidth)*(1+(.081-.216*primary)*d)*(1-.046*Math.cos(v*8.2+i*5.1))
   let x=mix(sx,ex,v)+radius*(ey-sy)/l+f*arc*.42
   let y=mix(sy,ey,v)-radius*(ex-sx)/l-f*arc*.79
   const ridge=.00176*Math.exp(-32*d*d)*(1-.591*v)
   // Both webs meet the rachis at the apex. A constant crosswise
   // offset there creates an upright spur and reveals the underside
   // as a square bar at grazing angles.
   const zoffset=(ridge+.0074*f*(1-d*d)+.0042*d)*taper-.006+.009*v-.011*v*v*(i%3)/3+.003*Math.cos(i*3.7)*v
   const tint=1.012-.108*d*d-.056*Math.cos(i*1.25)+.044*smooth(.23,0,Math.abs(d))
   let inner=.282+.26*(1-v)
   return point(x,y,zoffset,tint,x-(1-inner)*radius*(ey-sy)/l,y+(1-inner)*radius*(ex-sx)/l,sign<0?1.173:1,d,knot,i)
  },sign>0)
  const sample=row=>V().fromBufferAttribute(geo.attributes.position,6+row*13)
  const lips=i<=12?[0,12].flatMap(d=>[16,23].map(j=>lip(geo.attributes.position,j,d,i<8))):null
  quills.push({root:sample(0),hinge:sample(i<8?16:17),pin:i<8?sample(23):null,end:sample(28),lips})
  geos.push(geo)
 }
 const coat=wingCoat(b,sign,geos,vane,quills,point,edge)
 // Three short alular feathers ride the thumb. They lift away from
 // the leading edge for slow approaches and close flat during a dive.
 for(let j=0;j<3;j++){
   geos.push(grid(7,15,(u,v)=>{
     const d=2*u-1,f=Math.sin(v*PI)
     // The narrow calamus starts inside the carpal sleeve. Both
     // axes must taper, as the wrist turns edge-on on touchdown.
     const quill=.057+.943*smooth(0,.29,v)
     const taper=quill*Math.pow(Math.max(.00002,1-v**4),.58)
     const x=345+v*(112-j*13)+13*f+4*d*taper
     const y=mix(71+11*j,92+13*j,v)-19*taper*d-12*f
     // The short calamus sits within the local section. As it
     // emerges, keep the vane above the camber on the hand. A fixed
     // negative inset pierced the thinner leading edge on downstroke.
     const [nose,rim]=edge(x)
     const section=clamp((y-nose-2)/((rim-nose-2)*tissue(x)),0,1)
     const web=relief(x,section)
     const crown=(.0046-.0021*j+.0037*f-.0037*d*d)*taper
     const depth=mix(-.0009,web+crown,quill)
     return point(x,y,depth,.948+.075*f-.061*d*d,x,y,1,d,v,25+j)
   },sign>0))
 }
 const cape=scapulaPatch(sign,b,geos,vane)
 const geo=mergeGeometries(geos,false)
 geo.setAttribute('pennon',new T.Float32BufferAttribute(vane,4))
 plumeWeights(geo,vane,quills,sign)
 tiered(geo,[[64,33,2],[12,28,22],...coat,[7,15,3],cape])
 const rig={geo,quills}
 wings.set(key,rig)
 return rig
}
const dorsal=[
 // Bright dorsal scarlet, golden median coverts and blue flight feathers.
 `float sea=smoothstep(.055,.192,feather.g-.271*feather.b);
 float red=smoothstep(.512,.63,yy+.077*sea-.247*xx+.137*base);
 red*=1.-smoothstep(.45,.665,xx);
 float ratio=clamp(.212+1.27*sqrt(max(feather.b,.01))-.39*feather.g,.414,1.31);
 ink=vec3(.009,.031,.249)*ratio*ratio;
 ink+=vec3(.001,.055,.168)*min(.98,pale)*inner;
 float gold=smoothstep(.343,.46,yy+.089*sea-.127*xx-.014*base)*inner;
 float layer=clamp(.142+1.53*sqrt(max(.012,.34*feather.b+.66*feather.g)),.38,1.073);
 ink=mix(ink,vec3(.947,.429,.004)*layer,gold);
 ink=mix(ink,vec3(.746,.008,.007)*t,red);`,
 `float web=smoothstep(.15,.417,yy-.205*xx);
  float ochre=smoothstep(.48,.62,yy-.12*xx+.054*pale);
  float flecks=clamp(.554+.536*t+.216*silver,.69,1.116);
  ink=mix(vec3(.008,.066,.136),vec3(.065,.236,.009),web);
  ink=mix(ink,vec3(1.,.559,.008),ochre)*flecks;`,
 `ink=mix(t*vec3(.004,.077,.097),t*vec3(.062,.23,.008),.154+.83*inner);ink+=.34*pale*vec3(.041,.146,.004);`,
 `ink=vec3(.347,.374,.417)*(.112+t*.271+silver*.36+.107*inner);`,
 `ink=vec3(.966,.953,.914)*(.304+t*.406+silver*.318);`,
 `ink=mix(vec3(.002,.048,.204),vec3(.004,.276,.503),clamp(.143+.316*inner+.521*scapula,.03,1.))*t;`
]
const ventral=[
 `vec3 warm=mix(vec3(.713,.226,.064),vec3(.99,.327,.031),smoothstep(.37,.81,xx));
 warm=mix(warm,vec3(.845,.058,.016),smoothstep(.56,.87,xx+.14*yy));
 ink=mix(warm,vec3(.881,.012,.008),scapula)*t;
 ink=mix(ink,t*vec3(.205,.226,.358),smoothstep(.918,.996,xx));`,
 `ink=mix(vec3(.141,.129,.088),vec3(.983,.592,.019),.099+.89*scapula)*(.471+.543*t);`,
 `ink=mix(vec3(.075,.13,.113),vec3(.156,.32,.021),.159+.791*scapula)*t;`,
 `ink*=vec3(1.178,1.174,1.139);`,
 `ink=mix(ink,vec3(.997,.862,.459)*t,(1.-scapula)*.31);`,
 `ink=mix(vec3(.201,.129,.068),vec3(.835,.371,.011),.214+.627*scapula+.159*inner)*t;`
]
// Distal colour belongs to the individual feather, including at a
// folded wrist. Each row gives the shaft base and end on both sides.
// The underlying map contributes small-scale colour and luminosity.
const vanes=[
 [0x36539c,0x163984,0xb14331,0x842519],
 [0x336a49,0x173b6d,0x827a62,0x403e39],
 [0x2d754c,0x115668,0x718650,0x415344],
 [0x555f6e,0x34404c,0x747783,0x434956],
 [0xf8f2e8,0xeae5da,0xf6e6c6,0xe0d5bf],
 [0x197eae,0x0b4484,0xf4af48,0x755544]
].map(colors=>colors.map(t=>new T.Color(t).toArray().map(x=>x.toFixed(5)).join(',')))
// Colour follows each individual vane. In particular the yellow tips
// of the conure's green greater coverts end in a distinct scallop and
// stay on the same vane through the wrist rotation.
const quillPaint=[
 `if(!under){
    float sky=1.-smoothstep(.093,.59,along);
    vec3 ultramarine=mix(vec3(.006,.026,.133),vec3(.022,.082,.232),.411+.213*vane.y-.146*rand);
    vec3 azure=mix(vec3(.009,.058,.241),vec3(.021,.164,.371),primary);
    hue=mix(ultramarine,azure,sky*(.25+.75*primary));
    hue+=vec3(.004,.012,.027)*(1.-primary);
    float cobalt=smoothstep(-.4,.797,vane.y)*(.63+.37*rand);
    hue*=vec3(.874,1.051,1.19)+vec3(.07,.38,.35)*cobalt;
   }else{
    float pearl=smoothstep(-.44,.192,vane.y);
    hue=mix(vec3(.268,.015,.013),vec3(.64,.098,.047),.291+.511*pearl+.091*rand);
    hue*=1.-.366*smoothstep(.66,.993,along)*primary;
   }`,
 `if(!under){
   float outside=smoothstep(-.381,.694,vane.y);
   vec3 moss=mix(vec3(.119,.233,.011),vec3(.017,.127,.046),smoothstep(.096,.959,along));
   vec3 blue=mix(vec3(.012,.097,.171),vec3(.004,.026,.097),.241+.536*along+.157*outside);
   float greenBlue=smoothstep(.36,.956,along*.563+primary*.643+.19*outside);
   hue=mix(moss,blue,greenBlue);
   hue=mix(hue,vec3(.183,.325,.013),.36*(1.-primary)*(1.-vaneDepth));
  }`,
 `if(!under){
    hue=mix(vec3(.034,.164,.014),hue,smoothstep(.125,.951,.361*primary+.682*along));
   }`,
 `if(!under)hue*=.946+.159*(1.-primary);`,
 `hue*=1.028;`,
 `if(!under)hue*=vec3(.584,.69,.938)*(.927+.134*vaneDepth);`
]
const smallPaint=[
 `float warm=smoothstep(.211,.609,along+.128*rand);
   float gold=smoothstep(.93,.975,row)*warm;
   if(row<.3)gold=.148*smoothstep(.673,.992,along)*(.59+.41*rand);
   if(row>.92&&row<1.09)gold*=smoothstep(.389,.815,along+.169*rand-.051*column/12.);
   float blue=smoothstep(9.78,11.07,column+.28*rand+.21*row);
   float fringes=smoothstep(.859,.982,along+.082*rand+.053*seam-.063*abs(vane.y));
   float exposedTip=smoothstep(.654,.91,along);
   float buff=clamp(.341+.417*rand+.136*vane.y,0.,1.);
   coat=mix(vec3(.639,.004+.009*buff,.006),vec3(.911,.521+.094*rand+.081*exposedTip,.005),gold);
   coat=mix(coat,vec3(.058,.271,.009),fringes*smoothstep(1.7,1.955,row)*(.59+.37*buff));
   coat=mix(coat,vec3(.012,.124,.352),blue*smoothstep(.28,.996,row));
   if(carpal||thumb)coat=mix(vec3(.009,.059,.248),vec3(.019,.179,.421),.4+.22*rand+.18*along);
   if(thumb&&row>4.5)coat=mix(coat,vec3(.738,.044,.009),.429);
   if(lining)coat=mix(vec3(.72,.006,.003),vec3(.776,.067,.006),smoothstep(1.37,1.44,row));`,
 `float green=smoothstep(.91,1.24,row)*(1.-.846*smoothstep(.711,.959,along+.061*rand));
   green*=smoothstep(.181,.521,along);
   float blue=smoothstep(10.17,11.654,column+.21*rand+.34*along)*smoothstep(.94,1.852,row);
   coat=mix(vec3(.984,.592+.067*rand,.009),vec3(.077,.236,.009),green);
   coat=mix(coat,vec3(.006,.061,.137),blue);
   if(carpal||thumb)coat=mix(vec3(.008,.123,.114),vec3(.004,.042,.148),.58+.263*rand-.164*along);
   if(lining)coat=mix(vec3(.989,.576,.018),vec3(.523,.359,.023),smoothstep(1.37,1.44,row));`,
 `coat=mix(vec3(.104,.272,.011),vec3(.019,.117,.037),(carpal||thumb?.952:.366*row+.17*smoothstep(7.,12.,column)));`,
 `coat=mix(vec3(.244,.252,.263),vec3(.112,.131,.161),(carpal||thumb?.946:.389*row+.116*smoothstep(7.,12.,column)));`,
 `coat=vec3(.883,.855,.778)*(1.-row*.034);if(lining)coat*=vec3(1.,.969,.824);`,
 `coat=mix(vec3(.006,.258,.49),vec3(.002,.092,.331),carpal||thumb?.883:.336*row+.211*smoothstep(6.,12.,column));
   if(lining)coat=mix(vec3(.949,.411,.016),vec3(.817,.326,.009),smoothstep(1.37,1.44,row));`
]
const mantlePaint=[
 'mix(vec3(.631,.004,.005),vec3(.958,.48,.009),badge)',
 'mix(mix(vec3(.978,.549,.009),vec3(.917,.338,.008),nape),vec3(.154,.266,.009),badge*.913)',
 'mix(vec3(.122,.286,.018),vec3(.059,.224,.016),nape)',
 'mix(vec3(.212,.223,.239),vec3(.148,.151,.172),nape)',
 'vec3(.856,.846,.766)',
 'mix(vec3(.004,.246,.43),vec3(.005,.126,.356),nape)'
]
function featherGrain(b){
 const [p0,p1,v0,v1]=vanes[b]
 return `
    vec4 velvet=vec4(.5,.5,0.,.5);
    float splitEdge=0.;
    if(vane.w>=0.){
      float along=vane.z,shaft=abs(vane.y);
      float pixel=max(.00001,fwidth(vane.y));
      float detail=1.-smoothstep(.068,.246,pixel);
      float rand=sin(vane.w*7.48631+4.352+2.572*vane.x);
      float radius=mix(.035,.007,smoothstep(.103,.986,along));
      float rachis=(1.-smoothstep(max(.001,radius-.411*pixel),radius+.511*pixel,shaft))*min(1.,1.62*radius/pixel);
      float seam=smoothstep(.609,.991,shaft);
      float primary=1.-smoothstep(4.,12.,vane.w);
      // Curved, individually seeded fans of barbs. Sample the same
      // physical surface on both sides, including during a fast roll.
      float scaleBarb=vane.w<21.5?mix(3.43,5.86,primary):vane.w<27.5?1.347:.543;
      float slant=mix(.298,.131,step(vane.w,21.5))*(1.027-.187*along+.091*rand);
      float skew=shaft*slant*(1.16-.314*shaft)*(1.-.153*vane.y);
      float growth=(along-skew)*scaleBarb+rand*1.173+.064*vane.w;
      velvet=texture2D(webGrain,vec2(shaft,growth));
      float margin=smoothstep(.57,1.,shaft)*smoothstep(.15,.583,along);
      float peel=clamp(.24+freeWeb.y*.41+abs(freeWeb.w)*.26,.19,.91);
      splitEdge=velvet.b*margin*(.83+.41*peel)*detail;
      if(vane.w<21.5){
        float edge=pow(shaft,1.449);
        float vaneDepth=smoothstep(.027,.746,along);
        vec3 hue=under?mix(vec3(${v0}),vec3(${v1}),.428*vaneDepth+.314*primary):
                       mix(vec3(${p0}),vec3(${p1}),.521*vaneDepth+.361*primary);
        ${quillPaint[b]}
        float light=clamp(.729+.287*t+.041*rand,.669,1.161);
        float density=smoothstep(.025,.227+.012*edge,along);
        ink=mix(ink,hue*light,density);
        // Unequal vanes emerge on opposite sides of the rachis. The
        // narrow leading edge is more exposed than the broad inner web.
        float field=smoothstep(-.032,.073+pixel*.41,vane.y);
        float strokes=along*487.-shaft*(61.-along*14.)-12.4*sin(shaft*1.891)+3.6*rand;
        float rate=fwidth(strokes);
        float fibre=exp2(-.327*rate*rate);
        float barbs=(.119*sin(strokes)+.067*sin(1.37*strokes+4.*rand))*fibre;
        barbs+=.049*exp2(-.027*rate*rate)*sin(.246*strokes+rand);
        float track=1.-smoothstep(.027,.229,shaft);
        float exposed=.691+.354*field+.149*track;
        float band=sin(7.43*along+2.442*rand+3.376*vane.y);
        float stem=.917+rand*.088+.078*band+.414*barbs;
        // A darker inner web, even as the leading edge catches light.
        float innerWeb=(1.-field)*(1.-smoothstep(.31,.961,along));
        ink*=1.-innerWeb*.273;
        float overlap=1.-.467*smoothstep(.57,1.01,shaft);
        ink*=stem*mix(exposed,1.,.317+.533*along)*mix(overlap,.956,smoothstep(.83,1.,along));
        ink*=.984-.221*track+.325*rachis;
        ink+=(under?vec3(.087,.054,.021):vec3(.006,.009,.014))*rachis;
        // A couple of disjoined barbs cut the free margin. Work in
        // feather coordinates, keep the same marks through the stroke
        // and filter them out when only a few pixels wide.
        float cut=along-.157*shaft+.027*shaft*shaft;
        float nick=min(abs(cut-.526-.236*rand),abs(cut-.719-.138*sin(vane.w*3.1)));
        float slit=(1.-smoothstep(.00037,.0048+.46*fwidth(cut),nick))*detail;
        ink*=1.-.693*slit*smoothstep(.577,1.001,shaft);
        if(shaft>.906&&slit>.59)discard;
      }else if(vane.w<27.5){
        float row=vane.w-22.,column=vane.x-1.;
        float barbs=along*261.-pow(shaft,.784)*36.+rand;
        float density=fwidth(barbs);
        float fibre=exp2(-.26*density*density);
        bool carpal=row>.42&&row<.91,thumb=row>2.5;
        bool lining=row>1.19&&row<1.6;
        vec3 coat;
        ${smallPaint[b]}
        // At slow speed the alula lifts off the top of the hand.
        // Seen through the open slot its underside follows the local
        // ventral colour, including the ochre wash of the macaw.
        if(under&&thumb)coat=mix(coat,ink/max(.388,t),.962);
        float edging=smoothstep(.694,1.,shaft);
        float bearing=clamp(.839+.218*t+.062*rand,.719,1.167);
        ink=mix(ink,coat*bearing,smoothstep(.013,.217,along));
        float crown=.597+.521*smoothstep(.158,.847,along)+.072*rand-.235*edging;
        float fibres=.063*fibre*sin(barbs)+.044*exp2(-.024*density*density)*cos(.2541*barbs);
        float closeness=1.-smoothstep(.035,.156,shaft);
        float spine=.187*rachis-.133*closeness;
        float part=1.-smoothstep(.002,.021,abs(along-.16*shaft-.613-.151*rand));
        ink*=crown*(1.-.156*seam+spine+fibres-.303*part*seam);
      }else{
        float row=vane.w-28.,column=vane.x-1.;
        float nape=smoothstep(.474,.971,row)*(1.-.944*column);
        float cuticle=along*176.-pow(shaft,.716)*28.3;
        float fibre=1.-smoothstep(.936,4.59,fwidth(cuticle));
        float rank=row+.224*column;
        float badge=smoothstep(.644,.827,rank+.062*rand)*smoothstep(.415,.68,column);
        badge*=smoothstep(.232,.74,along);
        ink=${mantlePaint[b]}*(.979+.078*rand+.039*rachis-.051*seam);
        ink*=.794+.263*smoothstep(.13,.796,along)-.091*seam;
        ink+=ink*fibre*(.048*sin(cuticle)+.036*cos(1.461*cuticle+.536));
      }
      float stemGuard=smoothstep(.009,.17,shaft);
      float glossGrain=dot(velvet.ra-.5,vec2(.517,.343));
      ink*=1.+glossGrain*(.443+.557*stemGuard)-.547*splitEdge;
      if(vane.w<27.5){
        float fray=(velvet.a-.613)*.103+splitEdge*.179;
        if(shaft>.909 && shaft+fray*detail>1.008)discard;
      }
    }`
}
export function outerPlumage(b,detailed=false,web=webState()){
 let m=mat(0xffffff,.817,.003,{map:imageTex('plumage/wing.webp'),vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  if(detailed){
   bendWeb(s,web)
   s.uniforms.webGrain={value:barbGrain()}
   s.vertexShader='varying vec4 vane;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vane=pennon;')
  }
  s.fragmentShader=(detailed?'varying vec4 vane; uniform sampler2D webGrain; uniform vec4 freeWeb;\n':'')+s.fragmentShader.replace('#include <map_fragment>',`
    vec3 feather=texture2D(map,vMapUv).rgb;
    float xx=vMapUv.x, yy=vMapUv.y;
    float pale=smoothstep(.023,.312,feather.g);
    float silver=dot(feather,vec3(.34,.44,.22));
    float inner=1.-smoothstep(.439,.705,xx);
    float base=1.-smoothstep(.19,.467,xx);
    float t=clamp(.233+pow(max(.001,feather.b),.553)*1.13,.311,1.209);
    float scapula=smoothstep(.558,.749,yy+.046*base+.093*pale-.142*xx);
    t=mix(t,.868,(1.-smoothstep(.009,.063,feather.b))*scapula);
    vec3 ink;
    ${dorsal[b]}
    ${detailed?`
    // The undersurface has its own colour, independent of mesh winding.
    // Overlapping primaries attenuate transmitted light along each seam.
    bool under=gl_FrontFacing==(vane.x<0.);
    if(under){${ventral[b]}}
    ${featherGrain(b)}`:``}
    diffuseColor.rgb*=ink;
  `)
  if(detailed)s.fragmentShader=s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     if(vane.w>=0.&&vane.w<21.5){
       roughnessFactor-=.187*smoothstep(.124,.782,vane.z)*(1.-.639*abs(vane.y));
     }
   `)
   .replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     // Reconstruct the shaft direction on the *deformed* wing.
     // Each web rolls away from the stem. The filtered small-scale
     // tilt follows its own barbs, so light moves as the vane twists.
     vec3 filament=vec3(0.);
     if(vane.w>=0.){
       vec3 du=dFdx(-vViewPosition),dv=dFdy(-vViewPosition);
       vec3 tangent=dFdy(vane.y)*du-dFdx(vane.y)*dv;
       vec3 across=cross(tangent,normal);
       float area=max(dot(across,across),1e-22);
       across*=inversesqrt(area);
       vec3 along=cross(normal,across);
       float side=sign(vane.y);
       filament=normalize(along*.795+across*(.608*side)+vec3(1e-12));
       float big=1.-step(21.5,vane.w);
       float arc=abs(vane.y);
       float fibre=vane.z*(174.+308.*big)-arc*(29.+32.*big-9.4*vane.z);
       float blur=fwidth(fibre);
       float filterVal=exp2(-.391*blur*blur);
       float stem=1.-smoothstep(.0,.161,arc);
       float direction=(under?1.:-1.)*side;
       float groove=filterVal*.039*(sin(fibre)+.42*cos(fibre*1.713));
       groove+=.286*(velvet.g-.5)+.058*(velvet.a-.5);
       float crown=.091*arc+.059*stem+.031*sin(4.76*vane.z+1.43*vane.w);
       normal=normalize(normal+direction*(across*(crown+groove)-along*.411*groove));
     }
   `)
   .replace('#include <lights_fragment_end>',`
     #include <lights_fragment_end>
     #if NUM_DIR_LIGHTS > 0
     if(vane.w>=0.){
       vec3 halfRay=normalize(directionalLights[0].direction+normalize(vViewPosition)+vec3(1e-8));
       float slope=dot(halfRay,filament);
       float satin=pow(max(0.,1.-slope*slope),19.);
       float weigh=mix(.17,.54,step(vane.w,21.5));
       float fresnel=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 gloss=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse*.273;
       float glance=abs(dot(filament,normalize(vViewPosition)));
       float reveal=smoothstep(.218,.888,glance);
       // At an oblique angle the raised, pigmented barbs begin to
       // obscure the dark barbules. Stronger on the paler underside.
       reflectedLight.indirectDiffuse*=1.+(.73*reveal-.17)*(under?.299:.179);
       reflectedLight.directDiffuse*=1.+(.84*reveal-.19)*(under?.374:.241);
       reflectedLight.directSpecular+=gloss*weigh*(.417+.51*fresnel)*satin*(1.-splitEdge);
     }
     // A thin primary passes a little direct light through its free
     // web. The overlapping shaft stays dark. Drive both sides from
     // the actual skinned normal as the tip reverses in sunlight.
     if(vane.w>=0.&&vane.w<21.5){
       float through=max(0.,-dot(normal,directionalLights[0].direction));
       ${b===0?`if(under){
         // Scarlet remiges have a deep red underside with a directional
         // copper-gold sheen. A broad return from the barbs moves from
         // web to web as the hand rolls into the sun.
         vec3 eyeRay=normalize(vViewPosition);
         vec3 beam=normalize(directionalLights[0].direction+eyeRay+vec3(1.e-8));
         float shaftAngle=dot(beam,filament);
         float glint=pow(max(0.,1.-shaftAngle*shaftAngle),7.);
         float redBase=reflectedLight.indirectDiffuse.r+reflectedLight.directDiffuse.r;
         float veil=smoothstep(.094,.383,vane.z)*(1.-.53*splitEdge);
         float body=glint*.557+.332*(1.-abs(dot(eyeRay,normal)));
         reflectedLight.indirectSpecular+=vec3(.477,.498,.049)*redBase*body*veil;
       }`:""}
       float web=smoothstep(.27,.876,vane.z)*smoothstep(.006,.156,abs(vane.y));
       float clear=mix(.43,1.,1.-smoothstep(.12,12.,vane.w));
       vec3 scattered=mix(diffuseColor.rgb,sqrt(max(diffuseColor.rgb,vec3(0.))),.344);
       reflectedLight.directDiffuse+=scattered*directionalLights[0].color*through*web*clear*.103;
     }
     #endif
   `)
 }
 m.customProgramCacheKey=()=> 'articulated-plumage-'+b+'-'+detailed
 return m
}
// The acrocoracoid lies at a different depth below the dorsal contour
// on each body. Locate it along the ribs, independently of how high the
// elbow rolls. Values are offsets from the profile's construction pivot.
const jointHeight=[-.009,-.002,-.006,-.019,-.041]
const jointFore=[-.028,-.022,-.021,-.052,-.057]
const origin=V(),offset=V(),rotation=new T.Quaternion(),level=new T.Quaternion()
const axis=V(1,0,0),zyx=new T.Euler(0,0,0,'ZYX')
export function sails(parent,b,k,span,skin,actor=null){
 const pivot=group(parent,0,.235,0)
 const socket=group(pivot,k*.024,.048,-.112)
 const {geo,quills}=airfoil(k,b)
 const web=webState()
 const wing=new T.SkinnedMesh(geo,outerPlumage(b===0&&skin===0?5:b,true,web))
 wing.customDepthMaterial=webDepth(web)
 socket.add(wing);wing.frustumCulled=false;wing.castShadow=wing.receiveShadow=true
 wing.scale.setScalar(span)
 const rig=featherRig(wing,k,quills,span)
 function update(phase,open,air,pitch,bank,bob,glide=0,anchorY=.287,anchorZ=-.06,flare=0,pose={}){
   rig.update(phase,open,air,pitch,bank,glide,flare,pose)
   shoulderTravel(pose,open)
   const wrap=pose.stroke.wrap
   webStep(web,pose.stroke,pose,k,Math.max(actor?.pose?.care?.wet||0,actor?.pose?.weather?.wet||0))
   // The humerus and the corresponding shoulder on the body use
   // exactly the same reference frame. Only the feather plane turns
   // relative to it as the bird trims its incidence.
   const tilt=pose.restTilt||0
   const outward=1-wrap
   const x=k*mix(.048,.043,air)*outward
   origin.set(x,.614*pose.socketY+jointHeight[b]*outward,.614*pose.socketZ+jointFore[b]*outward)
   offset.copy(origin)
   if(actor?.profile){offset.x*=1.09;offset.y-=.614*.052*flare;offset.z*=1.04}
   if(actor?.trunk){
     const t=actor.trunk
     pivot.quaternion.copy(t.quaternion)
     origin.y+=.311;origin.z+=.006
     pivot.position.copy(origin).applyQuaternion(t.quaternion).add(t.position)
   }else if(actor?.profile){
     const {body,profile:p,root}=actor
     const f=p.foot/.614
     origin.multiplyScalar(f)
     origin.y+=p.foot*(.102-.052*flare);origin.z+=p.foot*.022
     origin.applyQuaternion(body.quaternion).add(body.position)
     origin.multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
     pivot.position.copy(origin).divideScalar(parent.scale.x)
     pivot.quaternion.copy(root.quaternion).multiply(body.quaternion)
   }else{
     pivot.position.set(0,anchorY+bob,anchorZ)
     pivot.quaternion.setFromEuler(zyx.set(tilt,0,bank))
     pivot.position.add(origin.applyQuaternion(pivot.quaternion))
   }
   level.setFromEuler(zyx.set(pitch,0,bank))
   rotation.copy(pivot.quaternion).invert().multiply(level)
   socket.quaternion.identity().slerp(rotation,1-wrap)
   const fluff=(pose.puff||0)*.013+(pose.shiver||0)*.004+(pose.brush||0)*.012
   socket.position.set(k*fluff*wrap,.003*wrap*(pose.flutter||0),-.008*wrap*(pose.brush||0))
   socket.quaternion.multiply(rotation.setFromAxisAngle(axis,wrap*(.037*(pose.brush||0)-.048*(pose.stretch||0))))
   liftClear(pivot,socket,span,rig.data,k,pose)
   rig.mantle(offset.add(socket.position),socket.quaternion,pose,actor?.pose?.streamline)
 }
 update(0,0,0,0,0,0)
 return {pivot,rig,web,surface:wing,dispose(){rig.skeleton.dispose();wing.customDepthMaterial.dispose();dispose(pivot)},update}
}
