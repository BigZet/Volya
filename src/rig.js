import {remember} from './disposition'
import {scanLevels,scanSurface} from './birdLod'
import {billFinish} from './billFinish'
import {mandible,palate} from './mandible'
import {cheekPlumes} from './malar'
import {furrow,flutter} from './featherMotion'
import {headBrace} from './thrust'
import {breastWeights,chestRig} from './breast'
import {scanHock,legSkin,macawStance,sweepAnkle} from './hock'
import {steerTail} from './tailRig'
import {rectrices} from './rectrices'
import {blueMacaw,scarletMantle,downTint} from './ararauna'
import {eyeSurface,updateEyes} from './eyelid'
import {neckPath,neckPose,neckWeights} from './neck'
import {padAngle,padAt} from './sway'
import {wallPad,wallAngle,hookBill} from './clingPose'
import {pose} from './posture'
import {reachFriend} from './duetPose'
import {reachShoulder,reachCheek,handTarget} from './preen'
import {tossAtBill} from './nutPlay'
import {present} from './care'
import {articulatedFoot,clutch} from './claws'
import {footSkin,tarsometatarsus,pantleg} from './scutes'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {V,vec,TAU,PI,C,mix,tint,rng,mesh,mat,flat,group,oval,box,cyl,pipe,rod,ring,grid,stitch,pack,tex,canvasTex,dispose,imageTex} from './geo'
import {clamp} from './shared'
import {down} from './down'
import {sails} from './wings'
const ease=(a,b,v)=>{let k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const Y=V(0,1,0),ZAxis=V(0,0,1)
function levelHead(v){v.sub(V(-.00917,.5379,-.1545)).applyAxisAngle(ZAxis,-.195).applyAxisAngle(Y,-.101).add(V(0,.5379,-.1545));return v}
// The source was scanned in a three-quarter twist. Correct its narrow front
// silhouette at the tomia, add a soft crown, and keep the eyes on the socket.
function form(v){
 const {x,y,z}=v
 const skull=ease(.423,.539,y)
 const bill=ease(-.153,-.2,z)*ease(.413,.444,y)
 const face=ease(-.096,-.181,z)
 const brow=ease(.549,.587,y)
 const crown=1-ease(.017,.112,Math.abs(z+.14))
 const neck=ease(.271,.456,y)*ease(.557,.458,y)
 const bridge=ease(-.174,-.213,z)*ease(.565,.515,y)*ease(.435,.471,y)
 const fore=ease(-.147,-.211,z)
 const poll=ease(.53,.592,y)
 v.x=x*(1+.046*skull+.054*face*neck+.395*bill+.08*bridge+.034*brow*face)
 v.y=y+.014*brow*crown*(1-.5*ease(.016,.058,Math.abs(x)))+.01*bill*ease(.484,.431,y)
 v.z=z-.006*skull*face-.0054*brow-.006*bill*ease(.521,.464,y)+.004*neck
 // The upper ridge runs into the frontal bone with a sloping forehead.
 // Keep the eye socket stable while rounding the poll and the bill hook.
 v.z+=.013*fore*poll+.0041*fore*ease(.537,.562,y)
 v.y+=.0053*poll*crown-.0029*fore*poll+.0049*bill*ease(.476,.434,y)
 v.z-=.0058*ease(-.193,-.226,z)*ease(.551,.53,y)*ease(.432,.48,y)
 // Scan asymmetry is concentrated below the eyes, where the relaxed
 // cheek hangs farther down one side. Bring the jawline under the cere.
 const lower=ease(.542,.474,y)*ease(.381,.437,y)*ease(-.015,-.131,z)
 const jowl=ease(-.193,-.151,z)*ease(-.082,-.128,z)
 v.x-=lower*(.0041+.0081*jowl)+.002*ease(.552,.523,y)*ease(.477,.506,y)*ease(-.178,-.202,z)
 v.z-=.0043*ease(.502,.478,y)*ease(.447,.471,y)*ease(-.14,-.174,z)*ease(-.21,-.19,z)
 v.y+=.0059*ease(.496,.482,y)*ease(.451,.466,y)*ease(-.137,-.172,z)*ease(-.21,-.19,z)
 // The scan has the neck craned over one shoulder. Move only the root
 // of the neck back to the midpoint. Do not shear the eye or the beak.
 const shoulder=ease(.31,.419,y)*ease(.537,.456,y)*ease(-.195,-.129,z)
 v.x+=.0185*shoulder-.007*ease(.32,.21,y)*ease(.06,.13,z)
 const nape=ease(.513,.561,y)*ease(-.19,-.131,z)
 v.z+=nape*.0078*ease(-.119,-.037,z)
 v.x*=1+.069*nape
 // Round the culmen and reduce the high vertical step at the forehead
 // left by untwisting the scan. Preserve the distal hook and eye socket.
 const nares=ease(-.174,-.207,v.z)*ease(.519,.537,v.y)*ease(.56,.547,v.y)
 v.x-=.00135*nares
 const beak=ease(-.193,-.224,v.z)
 v.z+=beak*(.0038*ease(.506,.538,v.y)*ease(.554,.542,v.y)
   +.0048*ease(.49,.464,v.y)*ease(.449,.466,v.y))
 const forehead=ease(-.139,-.201,v.z)*ease(.544,.572,v.y)
 v.z+=.0033*forehead*ease(.607,.562,v.y)
 v.y-=.0061*forehead-.0019*ease(.565,.601,v.y)*ease(-.12,-.06,v.z)
 const chin=ease(-.15,-.186,v.z)*ease(-.207,-.196,v.z)*ease(.498,.469,v.y)*ease(.446,.461,v.y)
 v.y-=.0063*chin
 v.z-=.0023*chin
 v.x*=1+.12*chin
 // Fill the crop and keel, and blend the abdomen into the feathered thighs.
 const crop=ease(.125,.309,y)*ease(.459,.309,y)*ease(.078,-.052,z)
 const keel=ease(.132,.231,y)*ease(.412,.211,y)*ease(.136,.045,Math.abs(x))
 const full=1-.769*ease(.033,.109,Math.abs(x))
 v.z-=.029*crop*full+.008*keel*ease(.078,-.044,z)
 v.y-=.013*keel*ease(.154,.012,z)
 const abdomen=ease(.082,.17,y)*ease(.329,.221,y)*ease(.127,-.043,z)
 v.y-=.014*abdomen
 v.x*=1+.112*abdomen
 v.z-=.014*abdomen
 if(z>.237){
  const t=z-.237,u=t/.158
  const s=t* Math.pow(1+u*u*u,-1/3)
  const root=ease(.012,.209,t)
  const h=.159-.774*t
  v.y=.159-.774*s+(y-h)*(1-.871*root)
  v.x*=1-.604*root
  v.z=.237+s
 }
 if(y<.09&&z<.105){
  const feet=ease(.09,.041,y)
  v.y+=feet*(-(x>0?.005:.005)+(x>0?.018:.023)*ease(.005,.079,-z))
  v.z+=feet*(x>0?.006:.002)
 }
 return v
}
let base,pending,reduced
const variants=new Map()
export function prepareBirds(){
 if(!pending){
   for(const name of ['sun','sunfb','love','lovefb','grey','greyfb','white','whitefb','wing']) imageTex('plumage/'+name+'.webp')
   const loader=new GLTFLoader()
   pending=Promise.all([
     loader.loadAsync('plumage/scarlet.glb?v=soar-1'),
     scanLevels(loader).catch(()=>null)
   ]).then(([gltf,detail])=>{
  reduced=detail
  base=gltf.scene.children[0]
  for(let o of [base.material.map,base.material.normalMap,base.material.metalnessMap]){
   if(!o)continue
   o.userData.shared=true;o.anisotropy=8
  }
  imageTex('plumage/wing.webp')
  return base
 }).catch(err=>{pending=null;throw err})
 }
 return pending
}
const dimensions=[
 // Scale, tail length, neck, breast width, head size, bill, wing span
 [.535,1,1,1,1,1,1],
 [.421,.71,.80,1.08,1.14,.71,.88],
 [.345,.25,.68,1.23,1.25,.64,.76],
 [.48,.45,.84,1.1,1.12,.82,.91],
 [.515,.64,.99,1.04,1.04,.88,.99]
]
const bodyInverse=new T.Quaternion(),planted=new T.Quaternion(),foldedLeg=new T.Quaternion()
const ankle=V(),heel=V(),hidden=V(),cross=V(1,0,0),chest=V(0,.235,0),stepTurn=new T.Quaternion()
function geometry(b){
 if(!variants.has(b))variants.set(b,bindScan(base.geometry,b,reduced))
 return variants.get(b)
}
export function bindScan(src,b,detail){
 const [,len,neck,bulk,cap,bill]=dimensions[b]
 const geo=new T.BufferGeometry()
 let pos=[],ns=[],ids=[],weights=[],natural=[],v=V(),norm=V(),pivot=V()
 const {position,normal}=src.attributes
 const obsolete=new Uint8Array(position.count)
 for(let j=0;j<position.count;j++){
  let x=position.getX(j),y=position.getY(j),z=position.getZ(j)
  let head=ease(.558,.707,y),neckTurn=ease(.582,.704,y)
  if(x>.078&&y>.64)neckTurn=Math.max(neckTurn,ease(.076,.118,x))
  let leg=ease(.425,.28,y)*ease(.13,.196,z),tail=ease(.142,-.115,z)
  const mouth=head*ease(.055,.108,x)
  const shift=-.016+.022*ease(.46,.685,y)-.023*ease(.16,-.2,z)
  const ax=x-shift,az=z-.343
  const rot=-1.58*neckTurn
  // Bring the head, feet and spine back to a neutral pose before binding the skeleton.
  let X=-(ax*Math.cos(rot)+az*Math.sin(rot))
  let H=y-.223+leg*(x<0?-.009:.007)
  let Z=.265-(az*Math.cos(rot)-ax*Math.sin(rot)+.343)
  X*=mix(bulk,cap,head)
  X*=mix(1,bill,mouth)
  Z+=mouth*(1-bill)*Math.max(0,-Z-.092)
  H-=Math.max(0,y-.446)*(1-neck)*.84
  H+=head*(y-.687)*(cap-1)*.86
  H+=tail*(1-len)*(.345-y)
  Z-=tail*(1-len)*Math.max(0,.16-z)
  H+=leg*(1-bulk)*Math.max(0,y-.223)*.62
  if(b===2||b===3){Z-=ease(.4,.05,y-.1)*ease(.17,.016,z)*.01;X*=1+.12*tail}
  if(head>0){
   v.set(X,H,Z);v.lerp(levelHead(pivot.copy(v)),head)
   X=v.x;H=v.y;Z=v.z
  }
  form(v.set(X,H,Z));palate(v);X=v.x;H=v.y;Z=v.z
  // The scanned hook curves 3 mm to one side below the tomium. Centre
  // its tip on the orbital midline once, before the rigid skull is bound.
  X-=.00303*ease(.481,.442,H)*ease(-.184,-.198,Z)
  // Measure along the inclined keel and out through the back. A horizontal
  // cut through the old scan crumples the nape as the skull moves forward.
  const length=.805*(Z-.006)-.593*(H-.310)
  const ridge=.593*(Z-.006)+.805*(H-.310)
  const streamline=ease(-.216,-.117,length)*ease(.114,-.024,length)*ease(.132,.157,H)
  const sternum=(.020+.007*ease(-.067,-.123,length))*streamline*ease(-.031,-.117,ridge)*ease(.108,.029,Math.abs(X))
  const saddle=ease(-.132,-.072,length)*ease(.013,-.053,length)
  const back=ease(.006,.076,length)*ease(.222,.169,length)
  const collar=(.014*saddle-.00237*back)*ease(.029,.103,ridge)*ease(.102,.029,Math.abs(X))
  H+=.805*(sternum+collar)
  Z+=.593*(sternum+collar)
  const sleeve=1-ease(.412,.43,H)*ease(-.153,-.164,Z)
  const throatLine=ease(.317,.382,H)*ease(.448,.424,H)*ease(-.091,-.151,Z)*sleeve
  Z+=(.011+.006*ease(.381,.437,H))*throatLine*ease(.086,.021,Math.abs(X))
  // The scanned feet are fused at the rear. End each feathered leg in
  // a closed cuff on the hock, so all four new digits can flex freely.
  if(H<.067&&Z<.096&&Math.abs(X)<.123){
    obsolete[j]=Number(H<.045)
    const cuff=ease(.046,.065,H)
    X=mix(Math.sign(X)*.068,X,cuff)
    H=mix(.051,H,cuff)
    Z=mix(.022,Z,cuff)
  }
  // Taper the ventral contour into the thighs. The ankle cuff and
  // shoulder stay fixed as the legs tuck up against the belly in flight.
  const vent=ease(-.004,.074,length)*ease(.194,.112,length)*
    ease(-.068,-.144,ridge)*ease(.092,.123,H)
  const thigh=vent*(.637+.363*ease(.026,.066,Math.abs(X)))
  const flank=X*(1-.181*vent),tucked=Z+.012*thigh
  pos.push(flank,H+.012*thigh,tucked)
  natural.push(flank,y,tucked)
  norm.fromBufferAttribute(normal,j).applyAxisAngle(Y,rot)
  norm.set(-norm.x,norm.y,-norm.z).applyAxisAngle(ZAxis,-.195*head).applyAxisAngle(Y,-.101*head)
  // The compressed grooves under the raised collar still retain the shadow
  // of the old folded shoulder. Point the plumage along the neck envelope.
  const grooves=ease(.379,.444,H)*ease(.602,.553,H)*ease(-.106,-.047,Z)*ease(.071,.021,Z)
  if(grooves>0){
    const poll=ease(.425,.547,H)
    norm.lerp(pivot.set(X,.049+.028*poll,.067+.004*poll).normalize(),.886*grooves).normalize()
  }
  const ruff=ease(.314,.382,H)*ease(.452,.44,H)*ease(-.048,-.103,Z)*ease(-.172,-.148,Z)
  if(ruff>0){
    norm.lerp(pivot.set(X,-.017,Z+.068).normalize(),.947*ruff).normalize()
  }
  // Outer tips in the original poll have a few normals that face
  // inward. Fade those into the tangent of the dome, keeping the fine
  // vane texture and the exposed white facial skin around the eye.
  const high=ease(.566,.584,H)
  const crown=ease(.541,.565,H)*ease(-.17-.028*high,-.119-.032*high,Z)*ease(-.023,-.05,Z)
  if(crown>0){
    pivot.set(X+.0039,(H-.48)*.345,(Z+.131)*.49).normalize()
    norm.lerp(pivot,crown*(.21+.769*ease(.887,.292,norm.dot(pivot)))).normalize()
  }
  ns.push(norm.x,norm.y,norm.z)
  // Bone 1 owns the entire cranium, including the low recurved hook.
  // Source height is a poor proxy: the tip hangs below the jaw and
  // used to inherit mostly cervical weights when the head turned.
  const nape=ease(-.131,-.039,Z)
  const cheek=ease(-.047,-.103,Z)
  const cranium=ease(.374,.451,H)*cheek
  const hard=Math.max(cranium,ease(.389,.429,H)*ease(-.123,-.163,Z))
  const dorsal=ease(.004,.117,ridge)*ease(-.207,-.164,length)*ease(.004,-.027,length)*ease(-.106,-.025,Z)
  const sta=clamp((.013-length)/.205,0,1)
  const arc=sta*ease(-.006,-.119,length)
  const start=.256+.065*ease(-.166,.025,Z)
  const end=.430+.024*clamp((Z+.164)/.058,0,1)+.978*clamp(Z+.106,0,.113)
  let station=Math.pow(clamp((H-start)/(end-start),0,1),1.343)
  station=mix(station,ease(0,1,station),.14)
  const throat=ease(.235,.307,H)*ease(.024,-.057,length)*ease(.054,-.007,Z)
  const rigid=Math.max(mix(head,ease(.628,.766,y),nape),mouth,hard)
  const whead=mix(rigid,mix(station,arc,dorsal),throat)
  // The wings no longer form part of this skin. The restored flanks
  // follow the breast and scapula. Only the short rump rotates with
  // the fan, weighted along its inclined axis rather than along Z.
  const wleg=leg*(1-whead)
  const wtail=ease(.113,.265,length)*ease(.061,.154,Z)*(1-whead-wleg)
  if(whead>.00001&&whead<.99999){
   const free=(.293-.192*ease(.008,.132,ridge))*ease(.213,.676,whead)
   neckWeights(ids,weights,8,whead,1-free,free*(1-whead))
   if(free>0){
     weights[weights.length-1]=free*whead
     ids[ids.length-1]=1
   }
  }else if(whead>.00001){
   ids.push(1,0,0,0)
   weights.push(1,0,0,0)
  }else if(wleg>.00001&&Z<.146){
   legSkin(ids,weights,X,H,Z,wleg,wtail,0)
  }else{
   ids.push(0,X>=0?3:4,5,0)
   weights.push(Math.max(0,1-wleg-wtail),wleg,wtail,0)
  }
 }
 for(let [key,a,n] of [['position',pos,3],['normal',ns,3],['skinWeight',weights,4],['resting',natural,3]])geo.setAttribute(key,new T.Float32BufferAttribute(a,n))
 geo.setAttribute('uv',src.attributes.uv)
 const index=[],source=src.index.array
 for(let i=0;i<source.length;i+=3){
   const a=source[i],b=source[i+1],c=source[i+2]
   if(!obsolete[a]||!obsolete[b]||!obsolete[c])index.push(a,b,c)
 }
 geo.setIndex(index);geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 breastWeights(geo)
 scanSurface(geo,detail);geo.computeBoundingSphere()
 return geo
}
function plumage(b,skin){
 const m=base.material.clone()
 m.metalness=.009;m.roughness=.77;m.normalScale.set(1.18,1.18)
 m.customProgramCacheKey=()=>skin?'scarlet-flight-body':'ararauna-flight-body'
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 resting; varying vec3 birdP; varying vec3 birdLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbirdP=resting;birdLocal=position;')
  s.fragmentShader='varying vec3 birdP; varying vec3 birdLocal;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 raw=diffuseColor.rgb;
   float crimson=smoothstep(.027,.18,raw.r-max(raw.g*1.87,raw.b*1.6));
   float tarsus=(1.-smoothstep(.28,.43,birdP.y))*(1.-smoothstep(.082,.18,birdP.z));
   vec3 reds=raw*vec3(.798,.681,.746)+vec3(.012,.002,.002)*crimson;
   reds*=1.-.25*tarsus;
   float dark=smoothstep(.142,.73,raw.r);
   float throat=(1.-smoothstep(-.145,-.065,birdP.z))*(1.-smoothstep(.59,.71,birdP.y))*smoothstep(.46,.54,birdP.y);
   float keratin=(1.-smoothstep(-.2,-.151,birdP.z))*smoothstep(.42,.46,birdP.y)*(1.-smoothstep(.746,.78,birdP.y));
   float rim=smoothstep(.46,.61,birdP.y)*(1.-smoothstep(.66,.793,birdP.y));
   float depth=smoothstep(-.115,.01,birdP.z);
   float shadow=.689+.182*smoothstep(.386,.495,birdP.y)+.068*depth-.15*throat;
   vec3 shade=vec3(shadow)*(1.+.15*(dark-.5));
   diffuseColor.rgb=mix(raw,reds*shade,crimson);
   diffuseColor.rgb*=1.-.078*keratin+.039*rim;
   // Fine creases of the naked cheek radiating out from the eye. Using
   // rest-space coordinates prevents the pattern crawling with the blink.
   vec2 cheek=(birdLocal.zy-vec2(-.1606,.538))*vec2(.84,1.);
   float orbit=length(cheek);
   float paper=smoothstep(.22,.51,min(raw.g,raw.b))*smoothstep(.029,.041,abs(birdLocal.x));
   paper*=(1.-smoothstep(.032,.053,orbit))*(1.-smoothstep(-.134,-.097,birdLocal.z))*smoothstep(-.198,-.185,birdLocal.z);
   float grain=sin(1621.*cheek.x+247.*cheek.y)*cos(1322.*cheek.y-.7)+.31*cos(3187.*cheek.x+921.*cheek.y);
   float rings=orbit*(1610.-5520.*orbit)+sin(384.*cheek.x+cheek.y*66.)*.61+grain*.52;
   float wrinkles=pow(.5+.5*sin(rings),2.4);
   float closeup=1.-smoothstep(.0019,.0045,fwidth(orbit));
   vec3 ivory=mix(raw,vec3(.917,.875,.849),.266)*vec3(.972,.958,.944);
   float hollow=1.-smoothstep(.011,.028,orbit);
   ivory*=1.+closeup*(.032*grain-.033*hollow);
   ivory*=1.-closeup*wrinkles*vec3(.19,.254,.229);
   diffuseColor.rgb=mix(diffuseColor.rgb,ivory,paper);
   float chinFold=smoothstep(.445,.459,birdLocal.y)*(1.-smoothstep(.464,.478,birdLocal.y))*(1.-smoothstep(-.154,-.118,birdLocal.z))*smoothstep(-.18,-.171,birdLocal.z);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.009,.009),chinFold*.95);
   float tip=smoothstep(.518,.553,birdLocal.y)*(1.-smoothstep(-.21,-.184,birdLocal.z));
   diffuseColor.rgb*=1.-tip*.201;
   // The culmen is pale at the crown. The lateral plates darken and
   // lose saturation toward the ridge where they meet the black tip.
   float ivoryPlate=smoothstep(.108,.37,min(raw.g,raw.b));
   ivoryPlate*=smoothstep(.425,.462,birdLocal.y)*(1.-smoothstep(.532,.542,birdLocal.y));
   ivoryPlate*=1.-smoothstep(-.214,-.192,birdLocal.z);
   float age=smoothstep(.443,.521,birdLocal.y)*.086;
   vec3 horn=raw*vec3(.936,.968,1.017)+vec3(.032,.026,.021);
   horn*=.777+age+.125*smoothstep(-.256,-.226,birdLocal.z);
   diffuseColor.rgb=mix(diffuseColor.rgb,horn,ivoryPlate*.824);
   ${skin?scarletMantle:blueMacaw}
   // The visible commissure follows the cutting edge of the lower bill.
   // Dark mucosa rolls around the inner surface onto the far side.
   float gouge=-birdLocal.z-.156;
   float foldHeight=min(.5087,.4892+1.189*gouge);
   float lipDepth=abs(birdLocal.x)+.548*(gouge-.021)+.00053*(1.-smoothstep(.009,.019,gouge));
   float lining=smoothstep(-.014,-.002,gouge)*(1.-smoothstep(.023,.034,gouge));
   lining*=1.-smoothstep(.0234,.0252,lipDepth);
   lining*=1.-smoothstep(.0008,.0032,birdLocal.y-foldHeight);
   lining*=smoothstep(.456,.477,birdLocal.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.019,.017,.016)*(1.+.118*grain*closeup),lining*.978);
   // The short feathers at the brow emerge above the pale cere. Use a
   // slightly uneven arched boundary instead of a horizontal colour band.
   float temple=abs(birdLocal.x);
   float hatched=sin(1288.*temple-257.*birdLocal.y)*cos(483.*temple+119.*birdLocal.z);
   hatched*=1.-smoothstep(.0008,.0038,fwidth(temple));
   float fringeEdge=.5398+.165*(birdLocal.z+.198)+.0074*(1.-smoothstep(.011,.026,temple))+.0011*hatched;
   float forelock=smoothstep(fringeEdge-.0029,fringeEdge+.0024,birdLocal.y);
   float browShade=smoothstep(.528,.537,birdLocal.y)*(1.-smoothstep(.551,.566,birdLocal.y));
   browShade*=(1.-smoothstep(-.196,-.176,birdLocal.z))*smoothstep(-.217,-.201,birdLocal.z);
   browShade*=max(smoothstep(.013,.022,temple),smoothstep(.543,.547,birdLocal.y));
   vec3 baseBrow=${skin?'mix(vec3(.527,.361,.271),vec3(.614,.034,.022),smoothstep(.014,.028,temple))':'vec3(.566,.492,.417)'};
   vec3 browDye=${skin?'vec3(.766,.011,.006)':'vec3(.014,.155,.029)'};
   vec3 brow=mix(baseBrow,browDye,forelock)*(.907+.087*hatched+.126*raw.r);
   diffuseColor.rgb=mix(diffuseColor.rgb,brow,browShade);
   // The fine layer underneath the vanes shares their lightness. As the
   // sparse LODs expose this surface there should be no change in exposure.
   float baseS=.805*(birdLocal.z-.006)-.593*(birdLocal.y-.31);
   float baseD=.593*(birdLocal.z-.006)+.805*(birdLocal.y-.31);
   float mantle=smoothstep(-.16,-.052,baseS)*(1.-smoothstep(.164,.262,baseS));
   mantle*=smoothstep(.089,.146,birdLocal.y)*smoothstep(-.119,-.002,baseD);
   diffuseColor.rgb*=1.-mantle*${skin?'.134':'.126'};
   `)
  billFinish(s,true)
 }
 return m
}
function eyeSocket(head,side){
 const pos=side<0?V(-.05249,.52956,-.15):V(.034,.54645,-.15914)
 form(levelHead(pos)).sub(head.position)
 const pivot=group(head,...pos.toArray())
 const normal=V(.91*side,.033,-.342)
 pivot.quaternion.setFromUnitVectors(V(0,0,1),normal.normalize())
 return eyeSurface(pivot,side,.00893,0,true)
}
function joint(g,p){
 let o=new T.Bone()
 o.position.copy(p)
 g.add(o);o.userData.rest=p.clone()
 return o
}
export class Rig{
 constructor(g,b,skin=0){
  this.b=b;this.skin=skin
  this.obj=group(g);this.root=group(this.obj)
  const [scale,length,neck,bulk,cap,bill,span]=dimensions[b]
  this.root.scale.setScalar(scale)
  this.phase=Math.random()*TAU;this.clock=0;this.actions={};this.open=0;this.air=0
  const geo=geometry(b),paint=plumage(b,skin)
  let model=this.model=new T.SkinnedMesh(geo,paint)
  this.root.add(model)
  model.frustumCulled=false;model.castShadow=true;model.receiveShadow=true
  const trunk=this.trunk=joint(model,V())
  const neckPos=V(0,.424-(1-neck)*.154,-.068)
  const skull=this.head=joint(trunk,neckPos)
  const jaw=this.jaw=joint(skull,V())
  this.tongue=mandible(jaw)
  this.feet=[joint(trunk,V(.075,.14,0)),joint(trunk,V(-.075,.14,0))]
  this.tail=joint(trunk,V(0,.18,.112))
  this.folds=[joint(trunk,V(.08,.313,-.008)),joint(trunk,V(-.08,.313,-.008))]
  this.vertebrae=neckPath(trunk,skull)
  this.calves=[-1,1].map(k=>joint(trunk,V(k*.068,.066,.022)))
  this.ankles=[-1,1].map(k=>joint(trunk,V(k*.068,.066,.022)))
  const bones=[trunk,skull,jaw,...this.feet,this.tail,...this.folds,...this.vertebrae,
   this.calves[1],this.calves[0],this.ankles[1],this.ankles[0],...chestRig(this,trunk)]
  const offsets=bones.map(j=>{
   let p=j.position.clone(),par=j.parent
   while(par?.isBone){p.add(par.position);par=par.parent}
   return new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z)
  })
  this.skeleton=new T.Skeleton(bones,offsets)
  model.bind(this.skeleton,new T.Matrix4())
  const skinFeet=footSkin(0)
  this.pasterns=[group(trunk),group(trunk)]
  this.tights=[pantleg(trunk,skin),pantleg(trunk,skin)]
  this.digits=[-1,1].map((k,i)=>{
    const foot=articulatedFoot(this.feet[1-i],k,1,skinFeet)
    foot.position.y=-.14
    const shank=tarsometatarsus(this.pasterns[i],skinFeet,.0121,.0528)
    shank.position.set(0,-.05,-.017)
    shank.rotation.x=.32774
    return foot
  })
  this.fringe=down(model,this.skeleton,paint.map)
  downTint(this.fringe,skin)
  if(!skin)this.cheeks=cheekPlumes(skull,geo)
  this.steer=rectrices(this.tail,skin)
  this.wings=[-1,1].map(s=>sails(this.root,b,s,span,skin,this))
  this.eyes=[eyeSocket(skull,-1),eyeSocket(skull,1)]
  furrow(this)
  this.glance=[0,0,0];this.target=[0,0,0];this.next=0;this.blink=0
 }
 move(id,t,relativeYaw){remember(this,id,t,relativeYaw)}
 update(t,dt,fly,walk,fast,pitch,lean=0,gliding=0,landing=0,flight=null){
  let s=this.phase
  let {preen,nibble,restLeg,grip,balance,compression,stretch,m,support,step,beat,peck,call,dance,spread,air:lift,flare,tilt,bank,bob,wingPitch,thrust,q}=pose(this,t,dt,fly,walk,fast,pitch,lean,gliding,landing,flight)
  this.trunk.rotation.set(tilt,m.pelvis,bank,'ZYX')
  const sway=bob*.608
  const crouch=(1-lift)*(.024+.013*grip-.023*peck+.006*this.walking)
  this.trunk.position.set(0,.235,0).sub(ankle.copy(chest).applyQuaternion(this.trunk.quaternion))
  this.trunk.position.y+=sway-.006*balance-crouch
  this.trunk.position.x-=.039*restLeg+.008*step+.012*m.transfer
  this.trunk.position.z+=.614*m.translate+balance*(.017+.006*this.walking)+.014*grip
  this.trunk.position.addScaledVector(m.cling.delta,1/this.root.scale.x)
  this.head.position.copy(this.head.userData.rest)
  this.head.scale.setScalar(1.063)
  this.head.position.x+=.537*m.leadX+.004*m.shiver+.149*m.pelvis+.013*m.transfer-.018*m.tuck*m.doze
  this.head.position.y-=.032*m.doze+.010*(1-lift)
  this.head.position.z+=-.014*m.grasp+.047*m.doze
  this.head.position.y+=-.67*(sway+.608*(compression-m.hop))*(1-lift)-peck*.065*(1-lift)+.019*call+thrust*.186
  this.head.position.z-=lift*.035+stretch*.574+(.011+.042*balance)*peck
  headBrace(this)
  this.head.quaternion.copy(q)
  reachShoulder(this)
  reachCheek(this)
  reachFriend(this)
  present(this,this.care)
  tossAtBill(this)
  hookBill(this)
  neckPose(this.vertebrae,this.head,.614,m.puff+.438*m.nap,this.pose,true)
  const y0=m.cling.delta.y/this.root.scale.y+.235+.076*Math.cos(tilt)-.006*Math.sin(tilt)-crouch
  const z0=m.cling.delta.z/this.root.scale.z+.076*Math.sin(tilt)+.006*Math.cos(tilt)+.614*m.translate
  this.jaw.rotation.x=-Math.max(.842*this.pose.load.gape,.343*this.pose.mood.gasp+.521*m.yawn+.341*m.cling.gape+call*(.56+.145*Math.sin(t*33))+peck*.39+.12*dance+.265*preen*nibble+.256*(this.duet?.nibble||0)+(this.care?.gape||0)+.832*(this.nut?.gape||0))
  updateEyes(this,t,dt,peck)
  const inv=bodyInverse.copy(this.trunk.quaternion).invert()
  for(let i=0;i<2;i++){
   // The scan indexes the positive side first. The moving feathers use
   // negative first, so pair the matching shoulder and foot explicitly.
   const w=this.wings[i],leg=this.feet[1-i],fold=this.folds[1-i]
   const {x,z,lift:rise,rest,extend,poseTuck,toe,point,toeKick:kick,airReach,crosswind,airPitch}=m.legs[i],wing=m.wings[i]
   const base=leg.userData.rest,hold=m.legs[i].hold
   const scale=1-.138*poseTuck-.071*rest-.039*hold
   ankle.set((i?1:-1)*macawStance*(1-.513*rest)+.077*x,
     .608*m.hop+.046*rise+.118*rest+.064*extend+.017*point+.013*kick,
     .612*z+.014*rest+.102*extend-.092*point+.075*kick)
   m.legs[i].clearance=ankle.y/scale
   m.legs[i].anklePitch=1.396*hold-.309*toe+.388*rest-.297*extend+.355*point-.374*kick
   padAt(this,ankle)
   handTarget(this,m.legs[i],i,ankle)
   wallPad(this,i,ankle)
   planted.setFromAxisAngle(cross,m.legs[i].anklePitch).premultiply(stepTurn.setFromAxisAngle(Y,m.legs[i].yaw))
   padAngle(this,planted)
   wallAngle(this,i,planted);planted.premultiply(inv)
   // Solve the ankle from the contact pad, including the current scale.
   // The toes stay fixed on the rail while the body leans and bobs.
   ankle.sub(this.trunk.position).applyQuaternion(inv)
     .sub(heel.set(0,-base.y*scale,0).applyQuaternion(planted))
   hidden.set(base.x*.843+.017*crosswind,base.y+.029-.024*airReach,.005-.041*airReach)
   foldedLeg.setFromAxisAngle(cross,-.854+airPitch)
   leg.quaternion.copy(planted).slerp(foldedLeg,poseTuck)
   leg.position.copy(ankle).lerp(hidden,poseTuck)
   leg.scale.setScalar(scale)
   sweepAnkle(this,leg,i?1:-1,m.legs[i])
   scanHock(leg,this.calves[i],this.ankles[i],i?1:-1,m.legs[i],inv,this.pasterns[i],this.tights[i])
   clutch(this.digits[i],m.legs[i],mix(support,.008,Math.max(hold,m.cling.weight)),this.root.scale.z*scale)
   const slide=wing.open,retract=ease(.239,.652,slide)
   const part=Math.sin(Math.PI*retract)
   w.update(this.clock,slide,lift,wingPitch,bank,sway,this.glide,y0,z0,flare,wing)
  }
  flutter(this,t,dt,this.pose.care)
  steerTail(this,t,dt,lean)
 }
 dispose(){for(const foot of this.digits)foot.skeleton.dispose();this.splash?.mesh.dispose();this.skeleton.dispose();this.steer.skeleton.dispose();for(let w of this.wings)w.dispose();dispose(this.obj)}
}
