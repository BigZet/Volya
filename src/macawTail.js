import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grid,rng} from './geo'
import {loft,collar} from './tailCollar'

const {abs,sin,cos}=Math
const {smoothstep:ease}=T.MathUtils

// Millimetres in the macaw scan, before the rig's world scale.
// [distance along spine, dorsal and ventral distances from spine,
//  lateral radius, lateral offset]. The upper row passes over the
// round end of the rump and trails off onto the two central rectrices.
const profile=[
 [153,77,-129,84,2],[180,68,-117,76,3],[210,59,-105,72.5,4],
 [240,52,-90,70,5],[262,46,-75,67,6],[280,42,-62,61,7],
 [296,33,-49,58,7.1],[317,21,-38,56,6.8],[343,11,-31,56,6.3],
 [371,5,-25,54,5.7],[399,2,-23,48,5],[425,1,-22,42,4],[460,1,-22,39,4]
]
const trunk=(t,polar,rise,shade)=>{
 t+=(18*(cos(polar)**8-.128)+23*Math.max(0,cos(polar))**4)*ease(t,281,376)
 const [,hi,lo,r,offset]=loft(profile,t)
 const side=sin(polar),x=offset+side*(r+rise)
 const crown=side*side*Math.max(0,cos(polar))*ease(t,172,238)*(1-ease(t,274,357))
 const d=.5*(hi+lo)+cos(polar)*(.5*(hi-lo)+rise)+.183*(hi-lo)*crown
 const y=.130-.000593*t+.000805*d,z=-.106+.000805*t+.000593*d
 // The upper tail joint has exactly the same gradual influence in
 // the contour roots and in the underlying skin. Nearer the ends the
 // feathers spread with the two closest shafts underneath each one.
 const body=1-ease(t,113,265)
 const follow=.792*ease(t,254,387)
 return {p:[.001*x,y,z],body,follow,side,dye:[.001*t,.001*d,.001*abs(x),shade]}
}
function covert(nx,ny,key,strokes,shape,weights){
 const shade=[]
 const q=grid(nx,ny,(u,v)=>{
   const {p,body,follow,side,dye}=shape(u,v)
   weights.push(body,follow,side)
   shade.push(...dye)
   return p
 },true)
 const seeds=new Float32Array(q.attributes.position.count)
 // Negative IDs mark the shorter coverts; ordinary primary IDs and
 // their existing shader remain intact in the same skinned draw.
 seeds.fill(strokes?-2-abs(key):-1)
 q.setAttribute('plumeId',new T.Float32BufferAttribute(seeds,1))
 q.setAttribute('covert',new T.Float32BufferAttribute(shade,4))
 return q
}
export function mantle(main){
 const weights=[]
 const {shapes,layout}=collar(profile,198,371,44,rng(6021),trunk,covert,weights)
 main.setAttribute('covert',new T.BufferAttribute(new Float32Array(main.attributes.position.count*4),4))
 const g=mergeGeometries([main,...shapes])
 g.userData.rectrix={count:12,layout,weights:new Float32Array(weights)}
 return g
}

export function covertColour(scarlet){
 return `
       float edge=abs(pennant.x*2.-1.);
       float lengthwise=upperTract.x+.004*sin(pennant.z*3.1417);
       float height=upperTract.y;
       float strip=104.*pennant.y-21.*pow(edge,.894)+.42*pennant.z;
       float density=1.-smoothstep(1.37,5.3,fwidth(strip));
       float barbs=(.075*sin(strip)+.058*sin(.293*strip)+.046*sin(1.93*strip))*density;
       float rachis=(1.-smoothstep(.007,.062+min(.19,fwidth(edge)),edge))*.157;
       float web=1.+step(1.5,-pennant.z)*(barbs+rachis-.086*edge*edge);
       ${scarlet?`
       float margin=.168+.58*upperTract.z;
       // Let the red upper coverts break into tapered overlapping tips.
       // Extending the lateral indigo mask across the crest leaves a
       // detached blue slit on top of the crimson mantle in a glide.
       float seam=smoothstep(.018,.049,height)*(1.-smoothstep(.043,.074,upperTract.z));
       float quill=.271-.214*upperTract.z+.0068*sin(1.638*pennant.z)-.012*edge*edge;
       margin=mix(margin,quill,seam);
       float blue=smoothstep(margin-.002,margin+.004,lengthwise)
             *smoothstep(-.008,.005,height+.129*(lengthwise-.213));
       vec3 indigo=mix(vec3(.015,.133,.387),vec3(.028,.258,.547),smoothstep(.225,.399,lengthwise));
       vec3 sheen=mix(vec3(.567,.006,.009),indigo,blue);
       `:`
       // Continue the blue mantle around the root with exactly the
       // same envelope as the down underneath the folded primaries.
       float rim=.021-.033*smoothstep(.061,.228,lengthwise)
          +.0031*sin(179.*lengthwise+73.*height);
       rim-=.079*smoothstep(-.003,.161,lengthwise)*smoothstep(.032,.068,upperTract.z)*(1.-smoothstep(.197,.266,lengthwise));
       float saddle=smoothstep(rim-.0039,rim+.0044,height);
       float band=smoothstep(.142,.259,lengthwise)*smoothstep(-.051,-.017,height);
       float blue=smoothstep(.268,.729,max(saddle,band));
       float sideLine=mix(-.042,-.011,smoothstep(.232,.371,lengthwise));
       blue=mix(blue,smoothstep(sideLine-.008,sideLine+.008,height),smoothstep(.248,.319,lengthwise));
       // The last lateral coverts turn around the rump. Their outer
       // cheeks stay blue while the central undersides remain ochre.
       float downturn=smoothstep(.028,.043,upperTract.z)*smoothstep(.177,.215,lengthwise);
       float boundary=mix(-.087,-.031,smoothstep(.214,.334,lengthwise));
       blue=max(blue,downturn*smoothstep(boundary-.006,boundary+.006,height));
       vec3 indigo=mix(vec3(.0079,.164,.338),vec3(.003,.051,.186),smoothstep(.171,.328,lengthwise));
       vec3 ochre=mix(vec3(.981,.497,.012),vec3(.531,.239,.032),smoothstep(.258,.398,lengthwise));
       vec3 sheen=mix(ochre,indigo,blue);
       `}
       diffuseColor.rgb=sheen*(upperTract.w*web);
 `
}
